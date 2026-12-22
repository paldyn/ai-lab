---
title: "파인튜닝 파이프라인 구축: 데이터부터 배포까지"
description: "QLoRA 기반 파인튜닝 파이프라인을 처음부터 구축한다. 데이터 준비, 학습 루프, 체크포인트, 평가, GGUF 변환, Ollama 배포까지 엔드-투-엔드 실전 가이드."
author: "PALDYN Team"
pubDate: "2026-05-29"
category: "ml-ops"
level: "중급"
tags: ["파인튜닝", "QLoRA", "LoRA", "파이프라인", "프로젝트", "Ollama", "GGUF"]
featured: false
draft: false
---
[지난 글](/articles/gpu-memory-tuning)에서 제한된 VRAM으로 더 큰 모델을 훈련하는 방법을 다뤘다. 파라미터·그래디언트·옵티마이저 상태·액티베이션이 메모리를 어떻게 나눠 쓰는지 따져 보고, gradient checkpointing과 mixed precision으로 어디를 줄일 수 있는지 확인했다. 이번에는 그 위에서 모델 자체를 바꾸는 작업, 즉 **파인튜닝 파이프라인**을 처음부터 구축한다. 파인튜닝은 이미 학습된 베이스 모델의 가중치를 우리 데이터로 조금 더 옮기는 일이고, 파이프라인은 그 일을 데이터 수집부터 배포까지 끊김 없이 다시 돌릴 수 있게 이어 놓은 단계들의 사슬이다. QLoRA로 베이스 모델을 학습하고, 평가하고, GGUF로 변환해서 Ollama로 배포하는 과정을 단계별로 직접 구현한다.

이 글은 코드 조각을 늘어놓는 대신 각 단계가 무엇을 파일로 남기는지, 그 파일이 몇 건·몇 GB인지를 숫자로 따라간다. 예로 드는 설정은 한국어 instruction 데이터 1만 건, 베이스 모델 Qwen2.5-7B-Instruct, VRAM 24GB GPU 한 장이다. 숫자는 이 조건에서의 어림이므로 모델과 데이터가 바뀌면 같은 계산을 다시 하면 된다.

## 단계별 산출물

### 여덟 단계와 파일

파인튜닝 파이프라인은 여덟 단계로 이루어진다. 각 단계의 산출물이 다음 단계의 입력이 되는 선형 흐름이다.

![파인튜닝 파이프라인 단계](/assets/posts/project-finetune-pipeline-stages.svg)

단계를 이름이 아니라 남기는 파일로 적으면 흐름이 더 분명해진다.

1. 수집 → `raw.jsonl` (모은 그대로의 원시 데이터)
2. 정제 → `clean.jsonl` (걸러 낸 데이터)
3. 포맷팅 → `train.jsonl`·`eval.jsonl` (대화 형식으로 바꾸고 나눈 데이터)
4. 학습 → `checkpoint-*` 폴더와 최종 어댑터
5. 평가 → loss 곡선 그림과 생성 비교 기록
6. 병합 → `merged/` (어댑터를 흡수한 safetensors 모델)
7. 변환 → `f16.gguf`와 `q4km.gguf`
8. 배포 → `Modelfile`과 Ollama에 등록된 모델

여기서 **어댑터**는 베이스 모델의 가중치를 건드리지 않고 옆에 붙여 학습하는 작은 행렬 묶음이다. 학습 단계가 바꾸는 것은 이 어댑터뿐이고, 병합 단계에서 비로소 어댑터가 베이스 가중치 안으로 들어간다. 그래서 4단계의 산출물은 수십~수백 MB인데 6단계의 산출물은 베이스 모델과 같은 크기, 7B면 15GB 안팎이 된다.

### 다시 도는 지점

파이프라인을 파일로 나눠 두는 가장 큰 이득은 실패했을 때 처음부터 돌지 않아도 된다는 데 있다. 각 단계는 앞 단계의 파일만 읽으므로, 어느 단계가 깨졌는지에 따라 다시 시작할 자리가 정해진다.

- 변환이 실패하면 `merged/`에서 7단계만 다시 돈다. 학습은 건드릴 필요가 없다.
- 병합한 모델의 답이 이상하면 어댑터가 문제인지 병합이 문제인지부터 가른다. 어댑터를 베이스에 얹은 채로 같은 질문을 던져 보면 된다.
- 평가에서 과적합이 보이면 학습만 다시 도는 것이 아니라 대개 데이터로 돌아간다. 같은 데이터로 에포크만 줄이는 것은 증상을 늦출 뿐이다.

가장 비싼 재시작은 학습이다. 7B를 24GB에서 1만 건 3에포크 돌리면 GPU에 따라 몇 시간이 걸리므로, 학습 앞 단계의 파일을 확정해 두고 학습 뒤 단계를 여러 번 도는 구조가 시간을 아낀다.

### 보존할 중간 산출물

지우면 안 되는 파일이 셋 있다. 첫째는 `clean.jsonl`이다. 정제 규칙을 바꿨을 때 무엇이 달라졌는지 견주려면 이전 결과가 있어야 하고, 학습한 모델이 어떤 데이터에서 나왔는지 거슬러 올라갈 유일한 기록이기도 하다. 둘째는 최종 어댑터다. 병합본은 어댑터와 베이스만 있으면 언제든 다시 만들 수 있지만 그 반대는 안 된다. 셋째는 `f16.gguf`다. 양자화 레벨을 Q4에서 Q5로 바꾸고 싶을 때 병합부터 다시 하지 않고 이 파일에서 바로 내리면 된다. 반대로 병합본 `merged/`는 크고 언제든 다시 만들 수 있으니 변환을 마친 뒤 지워도 된다.

## 데이터 수집과 정제

### 수집 경로 세 갈래

파인튜닝의 결과는 학습 코드보다 데이터가 훨씬 크게 좌우한다. 데이터를 모으는 길은 크게 세 가지다.

- 공개 데이터셋: Hugging Face Hub에서 과제에 맞는 데이터를 내려받는다.
- LLM 합성: 사람이 쓴 시드 예시 몇 개를 보여 주고 비슷한 쌍을 LLM이 만들게 한다.
- 도메인 수집: 우리 서비스의 문서·상담 기록을 모아 질문과 답의 쌍으로 다듬는다.

세 길은 서로 다른 결함을 들고 온다. 공개 데이터는 우리 도메인과 말투가 어긋나고, 합성 데이터는 표현이 몇 가지 틀로 몰리며 형식이 깨진 응답이 섞이고, 도메인 수집은 양이 적고 개인정보가 섞인다. 그래서 정제 규칙은 출처마다 다르게 걸리는 경우가 많고, 원시 파일에 출처를 한 칸 남겨 두면 나중에 어느 출처가 몇 건 빠졌는지 셀 수 있다.

```python
from datasets import load_dataset
import json
from pathlib import Path

RAW_DIR = Path("data/raw")
RAW_DIR.mkdir(parents=True, exist_ok=True)

def collect_from_hub(dataset_name: str, split: str = "train") -> list[dict]:
    """Hugging Face Hub에서 데이터셋을 수집한다."""
    ds = load_dataset(dataset_name, split=split)
    samples = [dict(row) for row in ds]
    out_path = RAW_DIR / f"{dataset_name.replace('/', '_')}_{split}.jsonl"
    with open(out_path, "w", encoding="utf-8") as f:
        for s in samples:
            f.write(json.dumps(s, ensure_ascii=False) + "\n")
    print(f"수집 완료: {len(samples)}개 → {out_path}")
    return samples

# 예시: 실제로 쓸 한국어 instruction 데이터셋 이름으로 바꾼다
collect_from_hub("your-org/ko-instructions")

def synthesize_with_llm(seed_examples: list[dict], n: int = 100) -> list[dict]:
    """LLM으로 데이터를 합성한다 (Self-Instruct 방식)."""
    import anthropic
    client = anthropic.Anthropic()
    results = []

    for seed in seed_examples[:n]:
        prompt = f"""다음 예시와 유사한 instruction-response 쌍을 한 개 새로 생성해 주세요.
예시: {json.dumps(seed, ensure_ascii=False)}

JSON 형식으로만 출력: {{"instruction": "...", "response": "..."}}"""
        msg = client.messages.create(
            model="claude-haiku-4-5",
            max_tokens=1024,
            messages=[{"role": "user", "content": prompt}],
        )
        try:
            results.append(json.loads(msg.content[0].text))
        except json.JSONDecodeError:
            pass  # 파싱 실패는 버리고 개수만 센다

    return results
```

### 정제 규칙

수집한 원시 데이터에서 노이즈, 중복, 저품질 샘플을 걷어 낸다. 아래 함수가 거는 규칙은 세 가지다 — 길이가 너무 짧거나 긴 것, instruction이 글자까지 같은 것, 그리고 응답에 남은 특수 토큰 조각이다. 앞의 둘은 샘플을 버리고 마지막 것은 샘플을 고쳐서 남긴다.

```python
import re

def clean_dataset(
    samples: list[dict],
    min_instruction_len: int = 10,
    min_response_len: int = 20,
    max_response_len: int = 4096,
) -> list[dict]:
    """기본 품질 필터링."""
    cleaned = []
    seen = set()

    for s in samples:
        inst = s.get("instruction", "").strip()
        resp = s.get("response", s.get("output", "")).strip()

        # 길이 필터
        if not (min_instruction_len <= len(inst) and min_response_len <= len(resp) <= max_response_len):
            continue

        # 완전 중복 제거 (instruction 기준)
        key = hash(inst)
        if key in seen:
            continue
        seen.add(key)

        # 특수문자 노이즈 제거
        resp = re.sub(r"<\|.*?\|>", "", resp)  # 특수 토큰 제거
        resp = re.sub(r"\n{3,}", "\n\n", resp)  # 과도한 줄바꿈 정리

        cleaned.append({"instruction": inst, "response": resp})

    print(f"정제 전: {len(samples)} → 정제 후: {len(cleaned)} ({len(samples)-len(cleaned)}개 제거)")
    return cleaned
```

이 중복 제거는 글자 하나라도 다르면 다른 샘플로 본다. 「서울의 인구는?」과 「서울의 인구는 몇 명인가요?」는 그대로 통과한다. 이런 것을 **근접 중복**이라 부르는데, 공백·문장부호를 지운 뒤 비교하거나 MinHash처럼 글자 조각의 겹침으로 비슷한 정도를 재는 방법을 한 번 더 건다. 합성 데이터에서는 근접 중복이 완전 중복보다 흔하다. 같은 시드에서 나온 응답이 단어 몇 개만 바꿔 되풀이되기 때문이다.

### 빠지는 비율

원시 1만 건 — 공개 데이터 7,000건과 합성 3,000건 — 을 위 규칙에 차례로 통과시킨 어림을 따라가 보자.

![정제 단계마다 남는 샘플 수](/assets/posts/project-finetune-pipeline-cleaning-funnel.svg)

합성 3,000건 가운데 180건(6%)은 JSON으로 읽히지 않아 수집 단계에서 이미 빠진다. 남은 9,820건 중 410건이 길이 필터에 걸리고, 640건이 완전 중복, 520건이 근접 중복으로 더 빠진다. 끝에 남는 것은 8,250건, 원시의 82.5%다. 여섯 건 중 하나 가까이가 사라지는 셈이고, 이 비율이 정제를 파이프라인의 병목으로 만든다. 학습 코드는 한 번 맞추면 그대로 쓰지만 정제는 출처가 바뀔 때마다 규칙을 다시 봐야 한다.

중요한 것은 이 숫자를 단계마다 따로 기록하는 것이다. 최종 건수만 남기면 어느 규칙이 얼마나 걸렀는지 알 수 없고, 다음에 출처를 바꿨을 때 82.5%가 60%로 떨어져도 원인을 못 찾는다. 출처별로도 나눠 세면 합성 데이터의 중복 비율이 공개 데이터의 몇 배인지 같은, 수집 방식을 고칠 근거가 나온다.

얼마나 남아야 학습할 만한가에 대한 경험칙도 있다. 정제 후 1,000건이 안 되면 파인튜닝보다 같은 예시를 프롬프트에 넣는 few-shot 쪽이 대개 싸고 낫다. 그 정도 양으로는 말투 정도는 옮겨도 새로운 지식이나 형식이 안정적으로 자리 잡지 않고, 평가 세트를 떼어 내면 남는 것이 더 적다.

### 분포로 정한 기준

위 코드의 10·20·4096 같은 문턱은 손으로 정한 값이다. 이런 값은 데이터의 분포를 보고 정하는 편이 안전하다. 응답 길이를 전부 세어 하위 1%와 상위 1%를 확인하고, 그 경계 근처의 샘플을 스무 개쯤 직접 읽어 본다. 하위 1%가 「네.」「모르겠습니다.」 같은 응답이면 잘라 내고, 상위 1%가 문서를 통째로 붙여 넣은 것이면 역시 잘라 낸다. 반대로 긴 응답이 실제로 좋은 설명이라면 문턱을 올린다.

길이 상한은 학습 설정과도 묶여 있다. 뒤에서 최대 시퀀스 길이를 2,048 토큰으로 둘 텐데, 그보다 긴 샘플은 잘려서 들어가 응답의 끝, 곧 모델이 멈추는 법을 배울 자리가 사라진다. 한국어는 토크나이저에 따라 한 글자가 한 토큰을 넘기도 하므로, 글자 수가 아니라 토큰 수로 상한을 확인해야 한다.

## 대화 포맷

### 세 가지 포맷

정제한 쌍은 학습 프레임워크가 기대하는 형식으로 바꾼다. 널리 쓰이는 것은 셋이다.

- Alpaca: `instruction`·`input`·`output` 세 칸. 한 번 묻고 한 번 답하는 구조만 담는다.
- ShareGPT: `conversations` 목록에 `from`·`value`를 번갈아 적는다. 여러 턴을 담을 수 있다.
- ChatML 계열: `messages` 목록에 `role`·`content`를 적는다. 시스템 메시지와 여러 턴을 담고, 지금 Hugging Face 생태계의 학습 도구가 기본으로 받는 형식이다.

Alpaca는 멀티턴과 시스템 프롬프트를 버리므로, 배포 후에 대화를 이어 갈 모델이라면 처음부터 `messages` 형식으로 두는 것이 낫다. 아래 코드는 두 형식을 모두 만들 수 있게 하고 학습·평가를 90:10으로 나눈다. 앞의 8,250건이면 학습 7,425건, 평가 825건이다.

```python
from datasets import Dataset

def to_alpaca_format(samples: list[dict]) -> list[dict]:
    """Alpaca 포맷: instruction + input + output."""
    return [
        {"instruction": s["instruction"], "input": "", "output": s["response"]}
        for s in samples
    ]

def to_chatml_format(samples: list[dict]) -> list[dict]:
    """messages 포맷: 대화형 데이터셋으로 SFTTrainer가 바로 받는다."""
    return [
        {
            "messages": [
                {"role": "user", "content": s["instruction"]},
                {"role": "assistant", "content": s["response"]},
            ]
        }
        for s in samples
    ]

def prepare_dataset(samples: list[dict], format: str = "chatml") -> Dataset:
    """정제된 샘플을 HF Dataset으로 변환."""
    if format == "alpaca":
        formatted = to_alpaca_format(samples)
    elif format == "chatml":
        formatted = to_chatml_format(samples)
    else:
        raise ValueError(f"지원하지 않는 포맷: {format}")

    ds = Dataset.from_list(formatted)
    # train/eval 분리 (90/10)
    split = ds.train_test_split(test_size=0.1, seed=42)
    split["train"].to_json("data/train.jsonl", orient="records", lines=True, force_ascii=False)
    split["test"].to_json("data/eval.jsonl", orient="records", lines=True, force_ascii=False)
    print(f"Train: {len(split['train'])} / Eval: {len(split['test'])}")
    return split
```

평가 세트를 떼는 시점도 중요하다. 근접 중복을 걸러 내기 전에 나누면 거의 같은 문장이 학습과 평가 양쪽에 들어가 eval loss가 실제보다 낮게 나온다. 중복 제거를 끝낸 뒤에 나누는 것이 순서다.

### 채팅 템플릿

`messages` 목록은 그대로 모델에 들어가지 않는다. 토크나이저에 저장된 **채팅 템플릿**이 이것을 특수 토큰이 박힌 한 줄의 문자열로 펼친다. Qwen2.5라면 `<|im_start|>user`로 시작해 `<|im_end|>`로 닫는 ChatML 꼴이다. 모델은 사전 학습과 instruction 튜닝 동안 바로 이 꼴을 보고 「여기서부터 내가 답할 차례」를 배웠다.

문제는 템플릿이 어긋나도 에러가 나지 않는다는 데 있다. Llama 계열 템플릿으로 펼친 데이터를 Qwen에 넣으면 학습은 멀쩡히 돌고 loss도 내려가지만, 모델은 자기가 모르는 구분자를 새로 외우느라 용량을 쓰고 배포 때 원래 템플릿으로 물으면 엉뚱하게 답한다. 그래서 템플릿은 손으로 적지 않고 베이스 모델의 토크나이저가 가진 것을 쓰고, 학습 전에 펼친 문자열 한두 개를 눈으로 확인한다. 이 템플릿은 8단계의 Modelfile에서 한 번 더 만나는데, 거기서도 한 글자까지 같아야 한다.

### 답 토큰 손실

대화 한 건에는 사용자 질문과 어시스턴트 답이 함께 들어 있다. 손실을 전체 토큰에 걸면 모델은 답뿐 아니라 질문을 만들어 내는 법까지 배운다. 질문이 답보다 길고 반복적인 데이터라면 학습 신호의 상당 부분이 질문을 외우는 데 쓰인다. 그래서 질문 토큰의 레이블을 가리고 답 토큰에만 손실을 거는 설정을 흔히 쓴다.

TRL의 SFTTrainer는 이 기능을 설정 하나로 켜게 해 두었지만, 이름과 조건은 버전에 따라 바뀌어 왔다. 대화형 데이터에서 어시스턴트 답만 골라내려면 채팅 템플릿이 그 구간을 표시할 수 있어야 하는 경우도 있다. 쓰는 버전의 문서를 확인하고, 켠 뒤에는 한 배치의 레이블을 직접 찍어 질문 구간이 `-100`(손실 계산에서 빠지는 값)으로 채워졌는지 확인하는 것이 확실하다.

## QLoRA 학습

### 양자화와 어댑터

**QLoRA**는 베이스 모델을 4비트로 눌러 GPU에 올리고, 그 위에 16비트 어댑터를 붙여 어댑터만 학습하는 방법이다. 베이스 가중치는 얼어 있어 그래디언트도 옵티마이저 상태도 필요 없으므로, 메모리를 먹는 것은 4비트 베이스와 작은 어댑터, 그리고 액티베이션뿐이다.

![QLoRA 메모리 구조](/assets/posts/project-finetune-pipeline-qlora.svg)

```python
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training, TaskType

# ── 양자화 설정 ──────────────────────────────────────────────
bnb_config = BitsAndBytesConfig(
    load_in_4bit=True,
    bnb_4bit_quant_type="nf4",            # Normal Float 4
    bnb_4bit_use_double_quant=True,       # 양자화 상수까지 한 번 더 양자화
    bnb_4bit_compute_dtype=torch.bfloat16,  # 연산은 bfloat16
)

# ── 모델 로드 ────────────────────────────────────────────────
MODEL_ID = "Qwen/Qwen2.5-7B-Instruct"   # 원하는 베이스 모델로 교체
OUTPUT_DIR = "output/qwen2.5-7b-ko-lora"

model = AutoModelForCausalLM.from_pretrained(
    MODEL_ID,
    quantization_config=bnb_config,
    device_map="auto",
)
model.config.use_cache = False           # 학습 시 KV 캐시 비활성화

tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)
if tokenizer.pad_token is None:          # 이미 있으면 덮어쓰지 않는다
    tokenizer.pad_token = tokenizer.eos_token

# ── 4비트 학습 준비 + LoRA 부착 ──────────────────────────────
model = prepare_model_for_kbit_training(model)

lora_config = LoraConfig(
    r=16,                    # rank: 4~64 범위, 16이 무난한 시작점
    lora_alpha=32,           # 스케일링: alpha/r = 2
    target_modules=[         # Qwen2.5 기준 Attention + MLP 모두
        "q_proj", "k_proj", "v_proj", "o_proj",
        "gate_proj", "up_proj", "down_proj",
    ],
    lora_dropout=0.05,
    bias="none",
    task_type=TaskType.CAUSAL_LM,
)

model = get_peft_model(model, lora_config)
model.print_trainable_parameters()
# trainable params: 40,370,176 || all params: 7,655,986,688 || trainable%: 0.5273
```

마지막 줄의 4,037만이 어디서 나오는지 손으로 따라가 보면 설정의 무게가 보인다. LoRA는 크기 $$d_{in} \times d_{out}$$ 인 선형층 하나에 $$r(d_{in} + d_{out})$$ 개의 파라미터를 더한다. Qwen2.5-7B는 은닉 차원이 3,584, MLP 중간 차원이 18,944이고, K·V 투영은 GQA 때문에 출력이 512다. r=16이면 한 층에서 q·o가 각각 114,688개, k·v가 각각 65,536개, gate·up·down이 각각 360,448개로 합 1,441,792개이고, 28층을 곱하면 40,370,176개다. 셋 중 MLP가 4분의 3을 차지하므로, 어댑터를 어텐션에만 붙이면 학습 파라미터가 1,000만 개 남짓으로 줄어든다. 어느 쪽이 나은지는 과제에 따라 다르지만, 형식이나 말투를 바꾸는 정도라면 어텐션만으로도 충분한 경우가 많다.

`prepare_model_for_kbit_training`은 4비트로 로드한 모델을 학습할 수 있는 상태로 만든다. 베이스 파라미터를 얼리고, 수치가 민감한 층을 높은 정밀도로 돌려 두고, gradient checkpointing과 함께 쓸 때 입력 쪽에서 그래디언트가 흐르도록 연결해 준다. 이 준비 없이 checkpointing을 켜면 학습 첫 스텝에서 「grad를 요구하지 않는 텐서」 오류로 멈추는 경우가 흔하다.

### 학습 설정

모델이 준비되면 SFTTrainer에 데이터와 설정을 넘긴다. 위에서 이미 `get_peft_model`로 어댑터를 붙였으므로 트레이너에 `peft_config`를 다시 넘기지 않는다. 두 번 넘기면 어댑터가 겹으로 붙는다.

```python
from datasets import load_dataset as hf_load
from trl import SFTTrainer, SFTConfig

train_ds = hf_load("json", data_files="data/train.jsonl", split="train")
eval_ds  = hf_load("json", data_files="data/eval.jsonl",  split="train")

sft_config = SFTConfig(
    output_dir=OUTPUT_DIR,
    num_train_epochs=3,
    per_device_train_batch_size=2,
    per_device_eval_batch_size=2,
    gradient_accumulation_steps=8,       # 유효 배치 크기 = 2×8 = 16
    gradient_checkpointing=True,          # 메모리 절약 (속도 희생)
    optim="paged_adamw_32bit",           # 메모리 급증 시 CPU로 페이징
    learning_rate=2e-4,
    lr_scheduler_type="cosine",
    warmup_ratio=0.03,
    weight_decay=0.001,
    bf16=True,                            # bf16을 지원하는 GPU 기준
    max_grad_norm=0.3,
    logging_steps=10,
    eval_strategy="steps",
    eval_steps=50,
    save_strategy="steps",
    save_steps=100,                       # eval_steps의 배수여야 한다
    save_total_limit=3,
    load_best_model_at_end=True,
    metric_for_best_model="eval_loss",
    report_to="none",                     # 또는 "wandb"
    max_length=2048,                      # 예전 버전에서는 max_seq_length
    packing=False,
)

trainer = SFTTrainer(
    model=model,
    args=sft_config,
    train_dataset=train_ds,               # messages 형식이면 채팅 템플릿을 알아서 적용
    eval_dataset=eval_ds,
    processing_class=tokenizer,
)

train_result = trainer.train()
print(f"학습 완료: {train_result.metrics}")

trainer.save_model(OUTPUT_DIR)            # 어댑터만 저장된다
tokenizer.save_pretrained(OUTPUT_DIR)
```

학습 7,425건에 유효 배치 16이면 한 에포크가 465스텝이고, 3에포크면 1,395스텝 안팎이다. 50스텝마다 평가하므로 eval loss가 스물여덟 번쯤 찍히고, 100스텝마다 저장하므로 체크포인트가 열세 번쯤 생겼다가 셋만 남는다. 학습률 2e-4는 LoRA에서 흔한 출발점인데, 전체 파인튜닝에서 쓰는 1e-5 언저리보다 한 자리 이상 크다. 바뀌는 파라미터가 적은 만큼 한 번에 크게 움직여야 하기 때문이다. 웜업 3%는 첫 42스텝쯤 학습률을 0에서 올리는 구간이다.

### 24GB 메모리 계산

24GB에서 이 설정이 도는지 어림으로 확인해 보자. 7.6B 파라미터를 NF4로 누르면 파라미터당 0.5바이트라 3.8GB이고, 양자화 상수와 4비트로 안 누르는 임베딩·출력층까지 더하면 5GB 안팎이다. 어댑터 4,037만 개는 bf16으로 80MB, AdamW가 들고 있는 두 상태를 fp32로 두면 320MB다. 여기까지 6GB가 안 된다.

나머지는 액티베이션이다. 배치 2 × 2,048토큰의 시퀀스가 28층을 지나며 남기는 중간값은 checkpointing이 없으면 수십 GB에 이르지만, checkpointing을 켜면 층 경계의 값만 남기고 역전파 때 다시 계산하므로 몇 GB로 내려간다. 출력층의 로짓도 무시할 수 없다. 어휘가 15만 개 남짓이라 4,096토큰 × 15만 × 4바이트면 로짓 한 벌이 2GB를 넘는다. 이 모두를 더해 24GB 안에 들어가는 것이 배치 2이고, 배치를 늘리는 대신 누적 스텝 8로 유효 배치를 맞춘 이유다. 메모리가 빠듯하면 시퀀스 길이를 1,024로 줄이는 것이 배치를 1로 줄이는 것보다 효과가 크다 — 길이는 액티베이션과 로짓 양쪽에 곱해지기 때문이다.

## 체크포인트와 평가

### 체크포인트 보존

체크포인트 하나에는 어댑터 가중치만 있는 것이 아니다. 학습을 이어 가기 위한 옵티마이저 상태, 스케줄러, 난수 상태가 함께 저장된다. 이 설정에서는 어댑터 80MB에 옵티마이저 상태 320MB가 붙어 하나에 0.4GB 남짓이다. 열세 개를 다 남기면 5GB를 넘으니 `save_total_limit`으로 셋만 남긴다.

`load_best_model_at_end=True`와 `save_total_limit`은 함께 움직인다. 앞의 것을 켜면 트레이너가 eval loss가 가장 낮은 체크포인트를 기억해 두고, 오래된 것을 지울 때도 그것만은 남긴다. 그래서 실제로는 최근 체크포인트에 최선의 체크포인트가 하나 더 얹힐 수 있다. 저장 간격이 평가 간격의 배수여야 하는 것도 이 때문이다 — 최선을 고르려면 평가한 스텝에 저장본이 있어야 한다.

트레이너 밖에서 정리해야 할 때를 위한 함수를 하나 둔다. 학습이 끝난 뒤 `trainer_state.json`에 적힌 최선 체크포인트를 남기고 나머지를 지운다.

```python
import json
import shutil
from pathlib import Path

def keep_best_checkpoints(output_dir: str, keep_n: int = 3) -> None:
    """최근 N개와 최선 체크포인트만 보존."""
    ckpt_dir = Path(output_dir)
    checkpoints = sorted(
        [d for d in ckpt_dir.iterdir() if d.name.startswith("checkpoint-")],
        key=lambda d: int(d.name.split("-")[-1]),
    )
    state_path = checkpoints[-1] / "trainer_state.json" if checkpoints else None
    best_step = None
    if state_path and state_path.exists():
        state = json.loads(state_path.read_text())
        best = state.get("best_model_checkpoint") or ""
        best_step = best.split("-")[-1] or None

    for ckpt in checkpoints[:-keep_n]:
        step = ckpt.name.split("-")[-1]
        if step != best_step:
            shutil.rmtree(ckpt)
            print(f"삭제: {ckpt.name}")
```

### loss 곡선 읽기

학습 중 지켜볼 것은 두 곡선이다. train loss는 학습 데이터에 얼마나 맞춰 가는지, eval loss는 처음 보는 데이터에서도 그런지를 보여 준다.

```python
import matplotlib.pyplot as plt

def plot_loss_curves(log_history: list[dict]) -> None:
    """trainer.state.log_history에서 loss 곡선을 그린다."""
    train_steps, train_loss = [], []
    eval_steps, eval_loss = [], []

    for entry in log_history:
        if "loss" in entry:
            train_steps.append(entry["step"])
            train_loss.append(entry["loss"])
        if "eval_loss" in entry:
            eval_steps.append(entry["step"])
            eval_loss.append(entry["eval_loss"])

    plt.figure(figsize=(10, 4))
    plt.plot(train_steps, train_loss, label="Train Loss", alpha=0.7)
    plt.plot(eval_steps, eval_loss, label="Eval Loss", linewidth=2)
    plt.xlabel("Step"); plt.ylabel("Loss")
    plt.title("Training Loss Curves")
    plt.legend(); plt.tight_layout()
    plt.savefig("output/loss_curves.png", dpi=150)
    plt.close()

plot_loss_curves(trainer.state.log_history)
```

두 곡선이 함께 내려가다가 어느 스텝부터 train loss는 계속 내려가는데 eval loss가 평평해지거나 올라가면 **과적합**이 시작된 것이다. 모델이 일반적인 규칙 대신 학습 샘플 자체를 외우기 시작했다는 뜻이다. instruction 데이터에서는 이 갈림이 에포크 경계에서 자주 보인다. 둘째 에포크 첫 스텝에서 train loss가 계단처럼 뚝 떨어지는데, 같은 샘플을 두 번째로 보기 때문이다. 이때 eval loss가 따라 내려가지 않으면 에포크를 줄이거나 데이터를 늘릴 자리다.

갈림을 찾았으면 그 스텝 근처의 체크포인트로 되돌린다. `load_best_model_at_end`가 이 일을 자동으로 하지만, eval loss 한 숫자만 보고 고르는 것이므로 생성 품질로 한 번 더 확인하는 것이 좋다. eval loss가 0.01 낮은 체크포인트가 실제 답은 더 나쁠 수 있다.

### 생성 점검

loss는 다음 토큰을 얼마나 잘 맞히는지를 재는 값이라 답이 실제로 쓸 만한지는 말해 주지 않는다. 그래서 학습 데이터에 없는 질문 열에서 스무 개를 고정해 두고, 체크포인트마다 그리디 생성으로 답을 뽑아 나란히 읽는다. 그리디로 뽑는 이유는 샘플링의 우연을 빼서 체크포인트 간 차이만 보기 위해서다.

```python
def quick_eval(model, tokenizer, prompts: list[str]) -> None:
    model.eval()
    with torch.no_grad():
        for prompt in prompts:
            messages = [{"role": "user", "content": prompt}]
            text = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
            inputs = tokenizer(text, return_tensors="pt").to(model.device)
            outputs = model.generate(**inputs, max_new_tokens=256, do_sample=False)
            answer = outputs[0][inputs["input_ids"].shape[1]:]
            print("PROMPT:", prompt)
            print("OUTPUT:", tokenizer.decode(answer, skip_special_tokens=True))
            print("---")

quick_eval(model, tokenizer, [
    "한국의 수도는 어디인가요?",
    "파이썬에서 리스트 컴프리헨션의 장점을 설명해주세요.",
])
```

질문은 학습 때와 같은 채팅 템플릿으로 감싸고 `add_generation_prompt=True`로 어시스턴트 차례를 열어 준다. 템플릿 없이 맨 문장을 넣으면 모델이 질문을 이어 쓰는 쪽으로 가서, 학습이 잘됐는데도 답이 이상해 보인다. 읽을 때는 정답 여부만이 아니라 답이 멈춰야 할 자리에서 멈추는지, 베이스 모델이 원래 잘하던 일반 질문의 답이 망가지지 않았는지를 함께 본다. 도메인 데이터로만 학습하면 일반 능력이 떨어지는 일이 흔하다.

## 병합과 GGUF 변환

### 어댑터 병합

학습이 끝난 어댑터를 베이스 모델에 더해 독립된 모델 하나로 만든다. **병합**은 어댑터의 두 행렬을 곱해 베이스 가중치에 더하는 일이고, 그 뒤에는 PEFT 없이 일반 `transformers` 코드로 로드할 수 있다.

$$
W_{merged} = W_{base} + \frac{\alpha}{r} B A
$$

r=16, α=32이면 스케일 2가 곱해진다. 병합에서 가장 중요한 결정은 베이스를 어떤 정밀도로 불러오느냐다. 아래 코드는 학습 때처럼 4비트로 부르지 않고 원래의 bf16 가중치를 CPU 메모리에 올린다. 7B를 bf16으로 부르면 15GB가 필요하므로, 병합하는 기계에 RAM이 그보다 넉넉해야 한다.

```python
from peft import PeftModel
from transformers import AutoModelForCausalLM, AutoTokenizer
import torch

MERGED_DIR = "output/qwen2.5-7b-ko-merged"

def merge_lora_into_base(base_model_id: str, adapter_dir: str, output_dir: str) -> None:
    # 병합 시에는 양자화 없이 bf16으로 로드
    base = AutoModelForCausalLM.from_pretrained(
        base_model_id,
        torch_dtype=torch.bfloat16,
        device_map="cpu",  # GPU 메모리를 쓰지 않는다
    )
    tokenizer = AutoTokenizer.from_pretrained(adapter_dir)

    model = PeftModel.from_pretrained(base, adapter_dir)
    model = model.merge_and_unload()  # W + (alpha/r)·B·A를 실제로 더한다

    model.save_pretrained(output_dir, safe_serialization=True)
    tokenizer.save_pretrained(output_dir)
    print(f"병합 완료 → {output_dir}")

merge_lora_into_base(MODEL_ID, OUTPUT_DIR, MERGED_DIR)
```

토크나이저는 어댑터 폴더에서 불러온다. 학습 중에 패딩 토큰이나 템플릿을 바꿨다면 그 변경이 어댑터 폴더에만 저장되어 있기 때문이다.

### 정밀도 누수

어댑터는 학습 내내 4비트 베이스, 정확히는 NF4에서 bf16으로 되살린 근사값 위에서 학습됐다. 그런데 병합은 원래의 bf16 가중치에 한다. 둘의 차이, 곧 양자화 오차만큼 어댑터가 「보정해 두었던」 대상이 달라지는 셈이다. 실무에서는 이 차이가 대개 작지만, 0이라고 단정할 수는 없다.

반대로 4비트 베이스에 바로 병합하면 더 나쁘다. 더한 결과를 다시 4비트로 눌러야 하므로, 어댑터가 만든 작은 변화가 양자화 눈금보다 작으면 반올림에 묻혀 사라진다. 그래서 순서는 bf16으로 병합 → 필요하면 그다음에 GGUF 단계에서 다시 누르기다.

누수는 확인할 수 있다. 앞의 고정 질문 스무 개를 세 번 돌리면 된다 — 4비트 베이스 + 어댑터, bf16 병합본, 그리고 뒤에서 만들 Q4_K_M GGUF. 셋의 답이 거의 같으면 병합과 양자화에서 새는 것이 없다는 뜻이고, 병합본에서 이미 답이 달라졌다면 병합 정밀도를, GGUF에서만 달라졌다면 양자화 레벨을 의심한다. 평가 세트의 loss를 병합본에서 다시 재 보는 것도 같은 확인이다.

### GGUF 변환과 양자화 레벨

**GGUF**는 llama.cpp가 쓰는 단일 파일 모델 형식으로, 가중치와 함께 토크나이저·채팅 템플릿 같은 메타데이터를 한 파일에 담는다. Ollama는 이 형식을 그대로 받는다. 변환은 두 걸음이다. safetensors를 F16 GGUF로 옮기고, 그것을 원하는 레벨로 양자화한다.

```bash
# llama.cpp 클론 및 빌드 (CMake)
git clone https://github.com/ggml-org/llama.cpp
cd llama.cpp
cmake -B build
cmake --build build --config Release -j
pip install -r requirements.txt

# HF 포맷 → F16 GGUF 변환
python convert_hf_to_gguf.py \
    ../output/qwen2.5-7b-ko-merged \
    --outfile ../output/qwen2.5-7b-ko-f16.gguf \
    --outtype f16

# Q4_K_M 양자화
./build/bin/llama-quantize \
    ../output/qwen2.5-7b-ko-f16.gguf \
    ../output/qwen2.5-7b-ko-q4km.gguf \
    Q4_K_M

ls -lh ../output/*.gguf
```

변환 스크립트는 모델 구조를 이름으로 알아보고 텐서를 옮기므로, llama.cpp가 아직 모르는 새 구조나 스크립트가 기대하는 것과 다른 설정 파일을 만나면 실패한다. 이때는 llama.cpp를 최신으로 받는 것이 첫 대응이다.

레벨별 크기는 파라미터 수 × 가중치당 비트 수로 어림한다. Qwen2.5-7B(7.6B)라면 아래와 같다.

| 수준 | 크기(어림) | 품질 손실 | 쓰는 자리 |
|------|---------|---------|---------|
| F16 | ~15.2 GB | 없음 | 양자화의 원본, 보관용 |
| Q8_0 | ~8.1 GB | 거의 없음 | VRAM 여유 있을 때 |
| Q5_K_M | ~5.4 GB | 매우 낮음 | 품질 우선 |
| Q4_K_M | ~4.7 GB | 낮음 | 일반 배포, 균형 |

이 표의 「품질 손실」은 베이스 모델에서 잰 경험치다. 파인튜닝한 모델에서는 다시 재야 한다. 어댑터가 만든 변화는 원래 가중치에 비해 작아서, 그 변화가 양자화 눈금에 묻히면 Q4에서 파인튜닝 효과가 먼저 깎일 수 있다. 앞의 고정 질문을 Q4_K_M과 Q5_K_M에서 돌려 보고, 우리 도메인 질문의 답이 Q4에서만 무너지면 한 단계 올린다. K-quant 레벨이 각각 무엇을 하는지는 [GGUF 글](/articles/quantization-gguf)에서 따로 다룬다.

## 배포와 함정

### Modelfile과 템플릿

Ollama는 **Modelfile**에 적힌 대로 모델을 등록한다. GGUF 경로, 생성 파라미터, 시스템 프롬프트, 그리고 채팅 템플릿이 들어간다.

```bash
cat > Modelfile << 'EOF'
FROM ./output/qwen2.5-7b-ko-q4km.gguf

TEMPLATE """{{ if .System }}<|im_start|>system
{{ .System }}<|im_end|>
{{ end }}<|im_start|>user
{{ .Prompt }}<|im_end|>
<|im_start|>assistant
"""

PARAMETER stop "<|im_end|>"
PARAMETER temperature 0.7
PARAMETER top_p 0.9
PARAMETER num_ctx 4096

SYSTEM """당신은 한국어를 유창하게 구사하는 AI 어시스턴트입니다. 정확하고 친절하게 답변하세요."""
EOF

ollama create qwen2.5-7b-ko -f Modelfile
ollama run qwen2.5-7b-ko "안녕하세요, 자기소개를 해주세요."

curl http://localhost:11434/api/generate -d '{
  "model": "qwen2.5-7b-ko",
  "prompt": "파인튜닝의 장점은 무엇인가요?",
  "stream": false
}'
```

Ollama는 GGUF에 담긴 채팅 템플릿을 보고 알맞은 템플릿을 고르려 하지만, 늘 맞히는 것은 아니다. 못 맞히면 질문을 구분자 없이 그대로 넘기고, 모델은 대화가 아니라 글을 이어 쓰듯 답한다. 그래서 위처럼 학습 때 쓴 ChatML 꼴을 직접 적어 둔다. 이것은 Go 템플릿 문법이지만 펼쳐 놓은 결과는 학습 때 토크나이저가 만든 문자열과 한 글자까지 같아야 한다. 줄바꿈 하나가 달라도 모델이 본 적 없는 입력이 된다. `stop`에 `<|im_end|>`를 적는 것도 같은 이유다. 이것이 없으면 모델이 답을 닫는 토큰을 내고도 다음 턴을 지어내며 계속 쓴다.

배포 후에는 파인튜닝 전 모델과 나란히 비교한다. 아래 코드의 베이스 모델은 Ollama 라이브러리의 `qwen2.5:7b-instruct`다.

```python
import httpx

def ask_ollama(prompt: str, model: str = "qwen2.5-7b-ko") -> str:
    resp = httpx.post(
        "http://localhost:11434/api/generate",
        json={"model": model, "prompt": prompt, "stream": False},
        timeout=120,
    )
    return resp.json()["response"]

base_answer = ask_ollama("한국 전통 음식 3가지를 설명해줘.", "qwen2.5:7b-instruct")
ft_answer   = ask_ollama("한국 전통 음식 3가지를 설명해줘.", "qwen2.5-7b-ko")

print("=== Base Model ===")
print(base_answer)
print("\n=== Fine-tuned Model ===")
print(ft_answer)
```

### 자동화 스크립트

단계마다 스크립트를 하나씩 두고 셸 스크립트로 잇는다. `set -e`가 있어 어느 단계든 실패하면 거기서 멈추고, 앞 단계의 파일은 그대로 남으므로 고친 뒤 실패한 단계부터 다시 돌리면 된다. 실제 운영에서는 각 스크립트가 입력 파일이 이미 있고 바뀌지 않았으면 건너뛰게 만들어 두는 것이 좋다. 그래야 변환만 다시 하고 싶을 때 학습이 다시 돌지 않는다.

```bash
#!/bin/bash
# scripts/run_pipeline.sh
set -e  # 오류 시 즉시 중단

echo "[1/8] 데이터 수집...";   python scripts/collect.py
echo "[2/8] 데이터 정제...";   python scripts/clean.py
echo "[3/8] 데이터셋 포맷팅..."; python scripts/format_dataset.py
echo "[4/8] QLoRA 학습...";    python scripts/train.py
echo "[5/8] 평가...";          python scripts/evaluate.py
echo "[6/8] 모델 병합...";     python scripts/merge_lora.py
echo "[7/8] GGUF 변환...";     bash scripts/convert_gguf.sh
echo "[8/8] Ollama 배포...";   ollama create qwen2.5-7b-ko -f Modelfile

echo "파이프라인 완료! → ollama run qwen2.5-7b-ko"
```

평가 스크립트는 사람이 읽을 기록만 남기는 데서 끝내지 말고 멈춤 조건을 하나 갖는 편이 좋다. 예컨대 고정 질문에서 베이스보다 나빠진 답이 일정 수를 넘으면 0이 아닌 값으로 끝나게 해 두면, `set -e`가 병합과 배포를 막아 준다.

### 막히는 자리 넷

파이프라인을 처음 돌릴 때 거의 반드시 한 번은 만나는 문제가 넷 있다.

1. OOM. 배치를 1로 줄이고 누적 스텝을 늘리기 전에, 시퀀스 길이와 checkpointing부터 본다. 앞의 계산대로 길이가 액티베이션과 로짓 양쪽에 곱해진다. `nvidia-smi`로 학습 시작 직후와 첫 평가 때의 메모리를 따로 본다 — 평가에서 처음 터지는 경우가 많다.
2. 학습이 안 되는 것. `print_trainable_parameters()`의 학습 파라미터가 0이면 `target_modules`의 이름이 모델과 안 맞아 어댑터가 붙지 않은 것이다. 모델의 층 이름은 `print(model)`로 확인한다. 첫 스텝에서 「grad를 요구하지 않는다」는 오류가 나면 `prepare_model_for_kbit_training`이 빠진 경우가 많다.
3. 병합 후 성능 저하. 앞의 정밀도 누수 확인 세 번으로 어디서 새는지 가른다. 4비트 베이스에 병합했다면 bf16으로 다시 병합한다.
4. 변환 오류. `convert_hf_to_gguf.py`가 모델 구조를 모르거나 설정 파일을 못 읽는 경우다. llama.cpp를 최신으로 받고, 병합본 폴더에 `config.json`과 토크나이저 파일이 다 있는지 본다.

넷 중 셋은 학습을 시작하기 전에 잡을 수 있다. 학습 파라미터 수는 모델을 만든 직후에, 메모리는 스텝 몇 개만 돌려서, 변환 가능 여부는 학습 안 한 베이스 모델로 변환을 한 번 미리 돌려 보면 확인된다. 몇 시간짜리 학습을 마친 뒤에 변환이 안 된다는 것을 아는 것이 가장 비싼 실패다.

마지막으로 이 파이프라인을 돌리고 나면 남는 감각이 있다. 학습 코드는 한 번 맞추면 거의 손댈 일이 없고, 시간은 대부분 데이터 정제와 평가 질문을 고르는 데 들어간다. 7B QLoRA가 24GB 한 장에서 도는 것은 놀랍지만, 그 결과가 쓸 만한지는 정제 규칙과 고정 질문 스무 개가 정한다. 이렇게 만든 모델을 실제 서비스로 내보내려면 API 서버와 모니터링이 필요한데, 그것이 다음 글의 주제다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [GPU 메모리 최적화: OOM 없이 더 크게 훈련하는 법](/articles/gpu-memory-tuning)

**다음 글:** [LLM 서비스 배포: API 서버부터 모니터링까지](/articles/project-deploying-llm)
