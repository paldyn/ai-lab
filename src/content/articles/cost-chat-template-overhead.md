---
title: "메시지마다 붙는 보이지 않는 토큰: 채팅 템플릿의 고정 비용 — 메시지당 1.5~7토큰은 작았고, 크게 문 것은 템플릿이 몰래 넣는 시스템 프롬프트였다"
description: "공개 모델 12개의 chat_template으로 같은 한국어·영어 대화를 렌더링해 템플릿이 더하는 토큰을 셌다. 메시지당 1.5~7토큰이었고, 기본 시스템 프롬프트를 넣는 셋은 빈 호출에 59~384토큰을 붙여 1,000자 메시지에서도 몫이 10%를 넘었다."
author: "PALDYN Team"
pubDate: "2026-12-22"
category: "tools"
level: "중급"
tags: ["토큰", "채팅 템플릿", "토크나이저", "비용", "한국어"]
featured: false
draft: false
---

[한국어 토큰세](/articles/cost-korean-token-tax)는 입력 본문을, [출력 쪽 한국어 팽창](/articles/cost-korean-output-token-tax)은 답변 본문을 셌다. 둘 다 사용자가 쓴 글자만 셌다. 대화형 호출은 그 글자만 보내지 않는다. 메시지 목록을 모델이 읽는 한 줄의 문자열로 펴는 규칙, 곧 **채팅 템플릿**이 역할 표시와 차례의 끝을 알리는 토큰을 메시지마다 끼워 넣는다. 템플릿이 무엇이고 학습에서 왜 중요한지는 [인스트럭션 튜닝](/articles/llm-instruction-tuning)이 맡으므로 여기서는 반복하지 않는다. 이 글은 그 끼워 넣은 토큰이 몇 개인지만 센다.

물음은 셋이다. 아무 내용도 없는 호출 하나에 템플릿이 몇 토큰을 붙이는가. 메시지가 하나 늘 때마다 몇 토큰이 더 붙는가. 그리고 메시지가 짧을 때 그 몫이 입력의 얼마나 되는가. 계획이 정한 꺾이는 지점은 마지막 물음에서 나온다 — 템플릿 몫이 전체 입력의 10%를 넘는 메시지 길이다.

결과를 먼저 적는다. 메시지 하나가 늘 때 붙는 토큰은 열두 모델에서 1.5~7개였다. 크게 갈린 것은 빈 호출이었다. 시스템 메시지를 안 주면 템플릿이 스스로 시스템 프롬프트를 써 넣는 모델이 셋이고, 그 셋은 빈 호출에만 59·67·384토큰을 붙였다. 그 셋을 빼면 한국어 메시지 하나의 템플릿 몫은 200자 안팎에서 10% 아래로 내려왔다.

## 측정 장치

### 고른 토크나이저

후보는 [토크나이저 접근 탐침](/articles/spec-tokenizer-availability)이 토큰 없이 `tokenizer.json`을 받은 공개 저장소 열셋이다. 그 글의 판별표가 「대화 템플릿까지 쓴다면 미러를 믿지 말고 원본을 받는다」고 적었으므로, 게이트 너머의 Llama·Gemma 미러는 처음부터 넣지 않았다. `tokenizer.json`이 없고 원격 코드로만 도는 Kimi-K2도 같은 판별표를 따라 뺐다.

열셋 가운데 `chat_template`이 없는 것은 `gpt2` 하나였다. 대화용으로 학습된 모델이 아니라 템플릿이 없는 것이 맞다. 나머지 열둘이 표본이다. 미국·중국·프랑스·한국의 공개 모델이 섞여 있고, 한국 모델이 셋(EXAONE 3.5·A.X 4.0 Light·HyperCLOVAX SEED)이다.

### 세는 방법

템플릿을 적용하는 일과 토큰을 세는 일을 갈랐다. 템플릿은 `transformers`의 `apply_chat_template`으로 문자열까지만 렌더링하고, 그 문자열을 저장소의 `tokenizer.json`으로 직접 센다. 렌더링한 문자열에는 이미 `<s>`·`[gMASK]` 같은 시작 토큰이 들어 있으므로 셀 때는 특수 토큰을 따로 더하지 않는다. 렌더링한 문자열을 있는 그대로 토큰으로 바꾸는 셈이다. [토크나이저 속도 실측](/articles/bench-tokenizer-throughput)에서 `AutoTokenizer`가 `tokenizer.json`과 다른 사전 분할을 쓰는 경우를 봤기 때문에, 세는 쪽은 파일을 그대로 읽는 쪽에 맡겼다.

템플릿 몫은 「렌더링한 전체 토큰 수 − 메시지 본문만 따로 센 토큰 수의 합」이다. 이 빼기로 세 값을 낸다.

- 빈 호출 — 내용이 빈 사용자 메시지 하나에 생성 시작 표시까지 붙인 전체 토큰 수. 같은 호출에 빈 시스템 메시지를 하나 더 준 값을 옆에 둔다.
- 메시지당 — 50턴 대화와 10턴 대화의 템플릿 몫 차이를 그 사이 메시지 수(80개)로 나눈 값. 빈 호출의 고정분이 빠진 순수한 증분이다.
- 몫 — 50턴 대화 전체에서 템플릿 몫이 차지하는 비율, 그리고 메시지 하나의 길이를 10자에서 1,000자까지 늘릴 때의 비율.

대화 재료는 사람이 옮긴 병렬 독해 데이터 `facebook/belebele`의 한국어판과 영어판이다. [교차 언어 검색](/articles/lab-cross-lingual-retrieval)이 쓴 리비전 `7899cdfa`의 test 900문항에서 질문을 사용자 메시지로, 정답 보기를 어시스턴트 메시지로 쓴다. 두 언어가 같은 내용이라 언어만 바꾼 비교가 된다. 턴은 시드 0·1·2로 무작위로 뽑아 세 번 재고, 마지막 어시스턴트 답은 빼서 생성 직전에서 끊는다. 길이를 흔드는 한 메시지는 한국어판 첫 지문을 이어 붙여 앞에서 잘랐다.

### 측정 스크립트

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install huggingface_hub==2.8.0 transformers==5.27.1 tokenizers==0.23.3 datasets==5.2.0 jinja2==3.1.6
python template.py
python marks.py
```

```python
import os, random, statistics as st
os.environ.pop("HF_TOKEN", None)
from datasets import load_dataset
from huggingface_hub import hf_hub_download
from tokenizers import Tokenizer
from transformers import AutoTokenizer
R = ["openai/gpt-oss-20b", "Qwen/Qwen3-8B", "deepseek-ai/DeepSeek-V3", "mistralai/Mistral-7B-Instruct-v0.3",
     "mistralai/Mistral-Small-3.1-24B-Instruct-2503", "microsoft/phi-4", "ibm-granite/granite-3.3-2b-instruct",
     "tiiuae/Falcon3-7B-Instruct", "zai-org/GLM-4.5-Air", "LGAI-EXAONE/EXAONE-3.5-2.4B-Instruct", "skt/A.X-4.0-Light",
     "naver-hyperclovax/HyperCLOVAX-SEED-Text-Instruct-0.5B", "openai-community/gpt2"]
BB = {l: load_dataset("facebook/belebele", l, split="test", revision="7899cdfa") for l in ["kor_Hang", "eng_Latn"]}
def qa(lang, i):  # 사람이 옮긴 같은 질문·정답 한 쌍
    r = BB[lang][i]; return r["question"], r[f"mc_answer{r['correct_answer_num']}"]
LENS = [10, 20, 50, 100, 200, 500, 1000]
print(f"{'tokenizer':38s} {'빈 호출':>6s} {'+system':>7s} {'메시지당 ko':>8s} {'메시지당 en':>8s} | 50턴 템플릿 몫 ko / en (시드 셋 범위) | 메시지 하나의 몫 10% 아래로 내려가는 한국어 길이")
for rid in R:
    tok = AutoTokenizer.from_pretrained(rid, cache_dir="cache", **({"fix_mistral_regex": True} if "Small-3.1" in rid else {}))
    if not tok.chat_template:
        print(f"{rid.split('/')[1][:38]:38s} chat_template 없음"); continue
    raw = Tokenizer.from_file(hf_hub_download(rid, "tokenizer.json", cache_dir="cache"))
    n = lambda s: len(raw.encode(s, add_special_tokens=False).ids)
    def total(msgs):  # 서버가 하듯 렌더링한 문자열을 특수 토큰 추가 없이 센다
        return n(tok.apply_chat_template(msgs, tokenize=False, add_generation_prompt=True))
    def conv(lang, turns, seed):
        idx = random.Random(seed).sample(range(900), turns); m = []
        for i in idx:
            q, a = qa(lang, i); m += [{"role": "user", "content": q}, {"role": "assistant", "content": a}]
        return m[:-1]  # 마지막 assistant 답을 빼고 생성 직전에서 끊는다
    empty, sysd = total([{"role": "user", "content": ""}]), total([{"role": "system", "content": ""}, {"role": "user", "content": ""}])
    over = lambda m: total(m) - sum(n(x["content"]) for x in m)
    per, share = {}, {}
    for lang in BB:
        o = [(over(conv(lang, 50, s)) - over(conv(lang, 10, s))) / 80 for s in range(3)]  # 메시지 80개 차이
        per[lang] = st.mean(o)
        sh = [over(m) / total(m) for m in (conv(lang, 50, s) for s in range(3))]
        share[lang] = f"{min(sh):.1%}~{max(sh):.1%}"
    psg = BB["kor_Hang"][0]["flores_passage"] * 5
    one = {L: over([{"role": "user", "content": psg[:L]}]) / total([{"role": "user", "content": psg[:L]}]) for L in LENS}
    knee = next((L for L in LENS if one[L] < 0.10), "1000자 넘음")
    print(f"{rid.split('/')[1][:38]:38s} {empty:6d} {sysd:7d} {per['kor_Hang']:8.2f} {per['eng_Latn']:8.2f} | {share['kor_Hang']:>13s} / {share['eng_Latn']:13s} | "
          f"{knee} ({' '.join(f'{L}:{one[L]:.0%}' for L in (10, 100, 1000))})")
import json, urllib.request  # 닫힌 API 쪽은 벤더가 적어 둔 셈법만 대조한다
nb = json.load(urllib.request.urlopen("https://raw.githubusercontent.com/openai/openai-cookbook/main/examples/How_to_count_tokens_with_tiktoken.ipynb"))
code = "".join(next("".join(c["source"]) for c in nb["cells"] if "tokens_per_message = 3" in "".join(c["source"])))
print("[OpenAI cookbook]", *[l.strip() for l in code.splitlines() if "tokens_per_message = 3" in l or "primed" in l], sep="\n  ")
```

```text
tokenizer                                빈 호출 +system  메시지당 ko  메시지당 en | 50턴 템플릿 몫 ko / en (시드 셋 범위) | 메시지 하나의 몫 10% 아래로 내려가는 한국어 길이
gpt-oss-20b                                67      67     5.00     5.00 |   27.0%~30.0% / 34.3%~35.9%   | 1000자 넘음 (10:92% 100:53% 1000:10%)
Qwen3-8B                                    8      13     5.00     5.00 |   22.8%~25.2% / 31.4%~32.8%   | 200 (10:57% 100:10% 1000:1%)
DeepSeek-V3                                 3       3     1.50     1.50 |     8.1%~9.2% / 12.1%~12.9%   | 50 (10:33% 100:4% 1000:0%)
Mistral-7B-Instruct-v0.3                    4       6     1.48     1.48 |     4.9%~5.5% / 11.2%~11.9%   | 50 (10:21% 100:2% 1000:0%)
Mistral-Small-3.1-24B-Instruct-2503       384       5     1.50     1.50 |   28.4%~30.8% / 32.8%~34.0%   | 1000자 넘음 (10:99% 100:88% 1000:44%)
phi-4                                       7      11     3.98     3.97 |   13.2%~15.1% / 26.8%~28.2%   | 100 (10:41% 100:5% 1000:1%)
granite-3.3-2b-instruct                    59      13     5.00     5.00 |   19.5%~22.0% / 30.0%~31.4%   | 1000 (10:89% 100:39% 1000:6%)
Falcon3-7B-Instruct                        11      17     6.50     6.50 |   13.8%~15.7% / 37.6%~39.4%   | 100 (10:41% 100:7% 1000:1%)
GLM-4.5-Air                                 5       7     3.48     3.48 |   14.3%~15.9% / 24.2%~25.5%   | 100 (10:42% 100:6% 1000:1%)
EXAONE-3.5-2.4B-Instruct                   19      19     7.00     7.00 |   34.4%~37.7% / 39.0%~40.7%   | 500 (10:79% 100:28% 1000:4%)
A.X-4.0-Light                               5       8     3.00     3.00 |   23.4%~26.0% / 20.8%~21.9%   | 200 (10:56% 100:12% 1000:1%)
HyperCLOVAX-SEED-Text-Instruct-0.5B         8      13     5.00     5.00 |   27.4%~29.9% / 31.5%~33.1%   | 200 (10:62% 100:15% 1000:2%)
gpt2                                   chat_template 없음
[OpenAI cookbook]
  tokens_per_message = 3
  num_tokens += 3  # every reply is primed with <|start|>assistant<|message|>
```

표준 오류로는 허깅페이스의 「unauthenticated requests」 경고, PyTorch가 없어 토크나이저만 쓴다는 안내, DeepSeek-V3의 `tokenizer_class` 경고가 나온다. torch는 깔지 않았다. 템플릿 렌더링과 토큰 세기에는 모델 가중치가 필요 없고, 전체가 22초 안팎이다.

## 고정 비용

### 빈 호출

빈 호출 열은 두 무리로 갈린다. 아홉은 3~19토큰이다. DeepSeek-V3가 3으로 가장 적고(시작 토큰과 사용자·어시스턴트 표시) Mistral 7B가 4, GLM-4.5와 A.X가 5다. 이 무리에서는 빈 시스템 메시지를 하나 주면 0~6토큰이 늘어난다. 시스템 칸 하나를 여닫는 표시가 붙는 만큼이다.

나머지 셋은 자릿수가 다르다. gpt-oss-20b가 67, Granite 3.3이 59, Mistral Small 3.1이 384다. 이 셋은 빈 사용자 메시지 하나만 보내도 템플릿이 긴 문장을 써 넣는다.

### 기본 시스템 프롬프트

그 긴 문장이 **기본 시스템 프롬프트**다. 호출하는 쪽이 시스템 메시지를 주지 않으면 템플릿이 대신 넣는 문장이다. 렌더링 결과를 열어 보면 gpt-oss는 「You are ChatGPT, a large language model trained by OpenAI.」로 시작해 지식 시점·오늘 날짜·추론 강도·채널 규칙을 적는다. Granite는 지식 시점과 오늘 날짜, 자기소개 한 줄을 넣는다. Mistral Small은 자기 이름과 Le Chat 소개, 날짜를 다루는 규칙, 웹 검색과 이미지 처리 안내까지 여러 문단을 넣는다. 이 렌더링 결과는 탐색할 때 열어 본 것이고 위 스크립트는 토큰 수만 찍는다.

빈 시스템 메시지를 주면 셋의 길이가 갈린다. Mistral Small은 384에서 5로, Granite는 59에서 13으로 줄었다. 기본 문장을 호출자의 시스템 메시지가 통째로 대신하기 때문이다. gpt-oss는 67 그대로다. 탐색 때 내용이 있는 시스템 메시지로 렌더링해 보니, gpt-oss의 템플릿은 그 내용을 `developer` 칸의 「# Instructions」 아래로 옮기고 모델 소개·날짜·채널 규칙이 든 첫 `system` 칸은 그대로 남겼다. 이 모델에서는 기본 문장을 끌 수 없다.

셋 모두 렌더링할 때마다 그날 날짜를 써 넣는다. 날짜가 바뀌면 문장이 바뀌므로 프롬프트 캐시의 접두사도 날마다 갈린다. [프롬프트 캐시 손익분기](/articles/cost-prompt-cache-breakeven)가 셈한 캐시 이득은 같은 접두사가 되풀이된다는 전제 위에 있는데, 날짜가 든 시스템 문장은 그 전제를 하루 단위로 끊는다.

## 메시지당 비용

### 역할 표시

메시지당 열은 1.48~7.00이다. DeepSeek-V3·Mistral 둘이 1.5 안팎으로 가장 적고, A.X가 3, GLM-4.5가 3.5, phi-4가 4, Qwen3·gpt-oss·Granite·HyperCLOVAX가 5, Falcon3가 6.5, EXAONE이 7이다. 같은 모델에서는 한국어와 영어가 같았고, phi-4 하나가 0.01 달랐다. 이 값은 내용과 상관없는 역할 표시의 크기라 언어를 타지 않는다.

EXAONE이 가장 큰 까닭은 `marks.py`에서 나왔다. 역할 표시를 각 모델의 `tokenizer.json`으로 따로 잘라 본 것이다. Qwen3와 gpt-oss는 `<|im_start|>`·`<|start|>` 같은 표시가 토큰 하나다. EXAONE은 차례 끝 표시 `[|endofturn|]`만 토큰 하나이고, 역할 표시 `[|user|]`·`[|assistant|]`는 특수 토큰으로 등록되지 않아 대괄호와 세로줄과 낱말 조각으로 5~6토큰씩 잘린다. `AutoTokenizer`로 잘라도 같았다(탐색 때 확인). 모델이 이 꼴로 학습했다면 틀린 것은 아니지만, 메시지마다 그만큼을 낸다.

```python
import os; os.environ.pop("HF_TOKEN", None)
from huggingface_hub import hf_hub_download
from tokenizers import Tokenizer
for rid, marks in [("LGAI-EXAONE/EXAONE-3.5-2.4B-Instruct", ["[|user|]", "[|assistant|]", "[|endofturn|]"]),
                   ("Qwen/Qwen3-8B", ["<|im_start|>", "<|im_end|>"]), ("openai/gpt-oss-20b", ["<|start|>", "<|message|>", "<|end|>"])]:
    t = Tokenizer.from_file(hf_hub_download(rid, "tokenizer.json", cache_dir="cache"))
    print(rid.split("/")[1], {m: t.encode(m, add_special_tokens=False).tokens for m in marks})
from transformers import AutoTokenizer
tok = AutoTokenizer.from_pretrained("openai/gpt-oss-20b", cache_dir="cache")
m = [{"role": "user", "content": "Q"}, {"role": "assistant", "content": "A"}, {"role": "user", "content": "Q2"}]
print(tok.apply_chat_template(m, tokenize=False, add_generation_prompt=True).split("<|end|>", 1)[1])
```

```text
EXAONE-3.5-2.4B-Instruct {'[|user|]': ['[', '|', 'user', '|', ']'], '[|assistant|]': ['[', '|', 'ass', 'istant', '|', ']'], '[|endofturn|]': ['[|endofturn|]']}
Qwen3-8B {'<|im_start|>': ['<|im_start|>'], '<|im_end|>': ['<|im_end|>']}
gpt-oss-20b {'<|start|>': ['<|start|>'], '<|message|>': ['<|message|>'], '<|end|>': ['<|end|>']}
<|start|>user<|message|>Q<|end|><|start|>assistant<|channel|>final<|message|>A<|end|><|start|>user<|message|>Q2<|end|><|start|>assistant
```

### 벤더 셈법

닫힌 API의 템플릿은 공개되지 않아 잴 수 없다. 대신 벤더가 셈법을 적어 둔 곳이 하나 있다. OpenAI cookbook의 토큰 세기 예제는 메시지마다 3토큰을 더하고, 답을 시작하는 `<|start|>assistant<|message|>`에 3토큰을 더한다(측정 출력의 마지막 두 줄). 다른 벤더의 문서는 이 글에서 대조하지 않았다.

같은 회사의 공개 모델 gpt-oss는 메시지당 5토큰이다. `marks.py`의 마지막 줄이 이유를 보여 준다. 사용자 메시지는 `<|start|>user<|message|>…<|end|>`인데 어시스턴트 메시지에는 `<|channel|>final`이 더 붙는다. 두 종류의 평균이 5가 된다. 생성 시작 표시도 cookbook의 셈과 달리 `<|start|>assistant`에서 끝나, 채널을 고르는 일이 모델 쪽으로 넘어가 있다. cookbook의 셈법은 예제에 적힌 GPT-4 시기 모델 이름들에 대한 것이고, 같은 회사의 다른 모델 형식에는 그대로 맞지 않았다.

### 경계 효과

Mistral 7B의 1.48, GLM-4.5의 3.48, phi-4의 3.98·3.97은 정수가 아니다. 템플릿 몫을 빼기로 구했기 때문이다. 템플릿이 본문 앞에 공백을 붙이면(`[INST] ` 뒤의 본문처럼) 그 공백이 본문 첫 조각과 합쳐져, 따로 센 본문과 템플릿 안의 본문이 한두 토큰 다르게 잘린다. 그 차이가 메시지 80개에 고르게 퍼져 소수가 됐다. 크기는 메시지당 0.02~0.03토큰으로, 아래 결론을 바꾸지 않는다.

## 템플릿 몫

### 메시지 길이

마지막 열이 꺾이는 지점이다. 메시지 하나의 템플릿 몫은 길이가 짧을수록 커진다. 한국어 10자 메시지에서는 기본 시스템 프롬프트가 없는 모델도 몫이 21~79%였다. 템플릿이 메시지 본문보다 많은 토큰을 내는 모델이 여럿이라는 뜻이다.

몫이 10% 아래로 내려가는 길이는 세 무리로 갈렸다. DeepSeek-V3와 Mistral 7B는 50자, phi-4·Falcon3·GLM-4.5는 100자, Qwen3·A.X·HyperCLOVAX는 200자다. EXAONE은 쪼개진 역할 표시 때문에 500자까지 갔다. 기본 시스템 프롬프트를 넣는 셋은 다른 자리에 섰다. Granite는 1,000자에서야 6%였고, gpt-oss는 1,000자에서 10%로 아직 경계에 붙어 있었으며, Mistral Small은 1,000자에서도 44%였다.

### 한국어와 영어

같은 내용의 50턴 대화에서 템플릿 몫은 열두 모델 중 열하나가 한국어 쪽이 작았다. Mistral 7B가 한국어 4.9~5.5%, 영어 11.2~11.9%로 차이가 가장 컸고, Falcon3도 13.8~15.7% 대 37.6~39.4%였다. 메시지당 템플릿 토큰은 두 언어가 같은데, 한국어 본문이 같은 내용에 토큰을 더 많이 쓰니 분모가 커진 것이다. 계획은 「짧은 한국어 메시지일수록 비율이 커지는지」를 물었는데, 길이를 줄이면 커지는 것은 맞지만 같은 내용을 영어로 보낼 때보다는 작았다.

예외가 A.X 하나다. 한국어 23.4~26.0%, 영어 20.8~21.9%로 방향이 반대다. 한국어 토큰세 글의 표에서 A.X는 한국어를 토큰당 2.67자로 잘라 가장 효율적이었고, 한국어와 영어의 차이가 가장 컸던 Mistral 7B는 0.89자로 가장 비쌌다. 본문을 싸게 자르는 토크나이저일수록 같은 템플릿이 차지하는 비율은 커진다. 템플릿이 고정비라서 생기는 일이다.

### 긴 대화

50턴 대화 전체로 보면 몫은 한국어 기준 4.9%(Mistral 7B)에서 37.7%(EXAONE)까지 흩어졌다. 시드 세 개 사이의 폭은 모델마다 3.3%p 안이었다. belebele의 질문과 정답 보기는 짧아서, 이 대화는 메시지가 짧을 때의 상한에 가깝다. 질문은 한 문장이고 정답 보기는 낱말 몇 개인 경우가 많다.

## 결정 규칙

### 꺾이는 지점

꺾이는 지점은 둘로 적는다. 기본 시스템 프롬프트가 없는 아홉 모델에서는 템플릿 몫이 10%를 넘기 시작하는 한국어 메시지 길이가 50~200자다(EXAONE만 500자). 그보다 긴 메시지에서는 템플릿을 비용 계산에서 빼도 오차가 10% 안이다. 기본 시스템 프롬프트를 넣는 세 모델에서는 그 지점이 1,000자 근처나 그 너머로 밀린다. 이 셋에서 템플릿 비용의 대부분은 메시지가 아니라 호출 한 번에 붙는다.

그러니 고정 비용을 줄이는 손잡이는 메시지당 표시가 아니라 시스템 칸이다. 빈 시스템 메시지 하나가 Mistral Small의 빈 호출을 384에서 5토큰으로 줄였다. 직접 서빙할 때 그 칸을 비워 두면 템플릿이 그 자리를 채운다.

### 판별표

| 상황 | 할 일 | 근거 |
| --- | --- | --- |
| 공개 모델을 직접 서빙한다 | 시스템 메시지를 늘 명시해 기본 문장을 끈다 | Mistral Small 384 → 5, Granite 59 → 13 |
| 기본 문장이 날짜를 넣는다 | 캐시 접두사에서 날짜 칸을 빼거나 날짜를 고정한다 | gpt-oss·Mistral Small·Granite의 렌더링 |
| 짧은 메시지가 많은 대화형 서비스다 | 토큰 예산에 메시지당 표시를 따로 잡는다 | 한국어 10자에 몫 21~79% |
| 메시지가 한국어 200자를 넘는다 | 본문 토큰만으로 비용을 어림해도 된다 | 기본 문장이 없는 아홉 중 여덟에서 몫 10% 아래 |
| 모델을 바꾼다 | 역할 표시가 특수 토큰인지 먼저 잘라 본다 | EXAONE의 `[|user|]` 5토큰 |
| 닫힌 API의 토큰을 어림한다 | 벤더 셈법은 그 예제의 모델에만 쓴다 | cookbook 3토큰 대 gpt-oss 5토큰 |

## 한계

### 닫힌 API

닫힌 API 모델의 템플릿은 재지 못했다. 공개되지 않았고, 서버가 프롬프트를 어떻게 펴는지는 응답의 사용량 숫자로만 거꾸로 볼 수 있는데 그러려면 키가 필요하다. 이 글의 숫자는 공개 가중치 모델을 직접 서빙할 때의 값이다. OpenAI의 셈법은 cookbook 예제 한 곳의 문장과만 대조했다.

도구 호출·이미지·추론 칸처럼 템플릿이 메시지 밖에 더 붙이는 것들도 재지 않았다. 도구 정의를 넣는 템플릿은 그 정의를 통째로 시스템 칸에 펴므로, 도구를 쓰는 서비스에서는 고정 비용이 이 표보다 훨씬 클 수 있다. Qwen3처럼 추론 모드를 켜고 끄는 템플릿의 그 스위치도 기본값 그대로 두었다.

### 표본과 시점

모델은 토큰 없이 받히는 열두 개로 정해졌다. Llama·Gemma처럼 게이트 너머의 템플릿은 원본을 못 받아 넣지 않았다. 대화 재료는 belebele의 짧은 질문과 보기 한 종류이고, 실제 서비스의 메시지 길이 분포와는 다르다. 길이를 흔든 메시지도 지문 하나를 자른 것이라 내용에 따라 본문 토큰 수가 조금 달라질 수 있다.

날짜를 넣는 템플릿은 렌더링한 날의 날짜를 쓴다. 위 출력은 2026-12-21(UTC) 날짜가 들어간 값이고, 날짜 문자열의 길이가 달라지면 빈 호출이 한두 토큰 움직일 수 있다. 템플릿 자체도 저장소가 고치면 바뀐다. 시드 세 개 사이의 폭은 대화 재료의 흔들림만 보여 주며, 템플릿의 판이 바뀌는 흔들림은 담지 않는다.

### 측정 환경

| 항목 | 값 |
| --- | --- |
| 측정 날짜 | 2026-12-22 (KST) |
| OS | Ubuntu 24.04.5 LTS (리눅스 컨테이너, x86_64) |
| CPU | Intel Xeon @ 2.10GHz, 4코어 |
| Python | 3.13.18 |
| 패키지 | `transformers` 5.27.1, `tokenizers` 0.23.3, `huggingface_hub` 2.8.0, `datasets` 5.2.0, `jinja2` 3.1.6 (torch 없음) |
| 데이터 | `facebook/belebele` 리비전 `7899cdfa`, `kor_Hang`·`eng_Latn` test 900문항 |
| 실행 시간 | `template.py` 22초, `marks.py` 수 초 (토크나이저 내려받기 포함) |

발행 전에 가상환경을 새로 만들어 위 pip 줄을 그대로 깔고 두 스크립트를 다시 돌렸다. 위에 실은 출력이 그 재실행의 출력이다. 자기검사 전에 고친 것이 둘이다. 첫 판은 50턴과 10턴의 차이를 「턴당」으로 적었는데 나눈 것이 메시지 80개라 「메시지당」으로 고쳤다. 그리고 시스템 메시지를 줬을 때 기본 문장이 꺼지는지를 보려고 빈 호출 옆에 「+system」 열을 더했다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [평가 데이터셋의 약관: 우리가 쓴 데이터로 점수를 내걸어도 되는가 — BeIR 저장소 열넷이 모두 CC BY-SA 4.0이라 적었고, 원 출처와 같은 값은 HotpotQA 하나였다](/articles/spec-eval-dataset-licenses)

**다음 글:** [fastembed를 끝까지 당기면: 병렬 프로세스·양자화 모델·CPU 전용 torch — 프로세스 넷은 메모리 네댓 배에 처리량 1.0~1.2배였고, 이름에 Q가 붙은 모델 셋 중 int8은 하나였다](/articles/bench-fastembed-parallel-quantized)
