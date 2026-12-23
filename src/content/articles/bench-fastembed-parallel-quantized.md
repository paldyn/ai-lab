---
title: "fastembed를 끝까지 당기면: 병렬 프로세스·양자화 모델·CPU 전용 torch — 프로세스 넷은 메모리 네댓 배에 처리량 1.0~1.2배였고, 이름에 Q가 붙은 모델 셋 중 int8은 하나였다"
description: "fastembed의 parallel 인자, 지원 목록의 양자화 모델, CPU 전용 torch 휠을 같은 자로 쟀다. 4코어에서 프로세스 넷은 메모리를 3.8~5.0배 쓰고 처리량을 0.99~1.21배 냈다. 진짜 int8인 nomic -Q는 2.6배 빠르고 품질 차이가 구별되지 않았지만, 기본 모델을 포함한 -onnx-Q 둘은 FP16이라 메모리만 4분의 1 줄고 빨라지지 않았다."
author: "PALDYN Team"
pubDate: "2026-12-23"
category: "tools"
level: "중급"
tags: ["임베딩", "fastembed", "ONNX", "양자화", "병렬 처리", "CPU", "메모리"]
featured: false
draft: false
---

[torch 없이 임베딩 돌리기](/articles/bench-lightweight-embedding-runtimes)는 fastembed를 기본 설정 그대로 재고, 한계 절에 세 칸을 비워 두었습니다. `parallel` 인자로 프로세스를 여럿 띄우는 경로, fastembed가 지원 목록에 올려 둔 양자화 모델, 그리고 CPU 전용 PyTorch 휠로 깐 sentence-transformers의 설치 크기입니다. 이 글은 그 세 칸을 같은 실험대에서 채웁니다. 양자화가 무엇인지는 [양자화 기초](/articles/quantization-basics)가, ONNX Runtime과 PyTorch를 견준 앞선 측정은 [임베딩 인코더 런타임 실측](/articles/bench-encoder-runtimes-cpu)이 맡습니다.

결과를 먼저 적습니다. vCPU 4개에서 `parallel=4`는 처리량을 0.99~1.21배 냈고, 그 값으로 메모리를 RSS 기준 4.8~5.0배, 공유 몫을 나눈 PSS 기준으로도 3.8~4.5배 썼습니다. `parallel=2`는 0.58~0.67배로 오히려 느렸습니다. 양자화 쪽은 이름이 같은 말을 하지 않았습니다. 지원 목록에서 이름에 Q가 붙은 모델 가운데 가중치가 실제로 int8인 것은 `nomic-embed-text-v1.5-Q` 하나였고, 그 모델은 처리량 2.55~2.62배·메모리 0.67배에 nDCG@10 −0.30%p(구간이 0을 품음)였습니다. fastembed의 기본 모델 `BAAI/bge-small-en-v1.5`를 포함한 Qdrant의 `-onnx-Q` 둘은 가중치가 FP16이었고, 이 CPU에서 메모리를 23~25% 줄였지만 처리량은 FP32의 0.69~1.07배로 한 번도 뚜렷이 앞서지 못했습니다. CPU 전용 휠은 이번에도 받지 못했습니다.

## 실험 설계

### 세 칸

| 칸 | 앞 글이 남긴 말 | 이 글이 재는 것 |
| --- | --- | --- |
| 병렬 프로세스 | `parallel` 경로는 재지 않았다 | 기본·2·4 프로세스의 처리량과 최대 메모리 |
| 양자화 모델 | 양자화 모델은 재지 않았다 | 목록의 양자화 모델과 그 원본의 nDCG@10 차이·처리량·메모리 |
| CPU 휠 | 받지 못해 GPU 라이브러리 4GB가 들어 있다 | CPU 휠로 깐 sentence-transformers의 크기 |

fastembed의 **데이터 병렬**은 `embed(..., parallel=N)`로 켭니다. 문서 목록을 배치로 잘라 워커 프로세스 N개에 나눠 주고, 워커마다 모델을 따로 올려 계산한 뒤 결과를 원래 순서로 모아 돌려줍니다. 기본값 `None`은 프로세스 하나 안에서 ONNX Runtime의 스레드로 나눠 계산하는 경로입니다. 앞 글은 이 기본 경로에 `threads=4`를 줬고, 이 글도 그것을 기준선으로 둡니다.

소스를 열어 보면 두 가지가 미리 보입니다. 워커는 `forkserver`로 띄워지고, 워커의 ONNX 세션은 `threads=1`로 고정됩니다(`OnnxTextEmbeddingWorker.init_embedding`). 그러니 `parallel=2`는 4코어 가운데 둘만 쓰고, `parallel=4`가 되어야 기준선과 같은 코어 수를 씁니다. 같은 코어를 스레드 넷으로 쓰느냐 프로세스 넷으로 쓰느냐의 차이가 이 칸의 질문입니다.

### 양자화 모델 목록

계획은 「fastembed 목록에 있는 것만 쓰고, 없으면 없다고 적는다」고 정했습니다. fastembed 0.10.0의 `TextEmbedding.list_supported_models()`에서 이름이 `-Q`로 끝나는 것은 셋입니다 — `nomic-ai/nomic-embed-text-v1.5-Q`, `Qwen/Qwen3-Embedding-0.6B-Q`, `papr-ai/papr-embed-code-1-0.6b-Q`. 뒤의 둘은 0.6B 파라미터라 이 컨테이너의 5분 예산에 코퍼스를 다 인코딩할 수 없어 뺐습니다.

이름 대신 파일을 받아 오는 저장소를 보면 Q가 더 있습니다. 목록의 `BAAI/bge-small-en-v1.5`는 `Qdrant/bge-small-en-v1.5-onnx-Q`에서, `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2`는 `Qdrant/paraphrase-multilingual-MiniLM-L12-v2-onnx-Q`에서 `model_optimized.onnx`를 받습니다. 앞의 것은 fastembed에 모델 이름을 안 주면 쓰는 기본 모델이기도 합니다(`TextEmbedding.__init__`의 `model_name: str = "BAAI/bge-small-en-v1.5"`). 그런데 파일 크기가 원본 ONNX의 정확히 절반이었습니다 — bge-small이 133.1MB 대 66.5MB, 다국어 MiniLM이 470.3MB 대 235.1MB입니다. int8이면 4분의 1이 되어야 합니다. 그래서 가중치의 자료형을 직접 셌습니다(재현 블록의 `insp.py`).

```
Qdrant/bge-small-en-v1.5-onnx-Q/model_optimized.onnx: weights {'FLOAT16': 33212160} ops {'MatMul': 36, 'Attention': 12}
BAAI/bge-small-en-v1.5/onnx/model.onnx: weights {'FLOAT': 33212160} ops {'MatMul': 96}
Qdrant/paraphrase-multilingual-MiniLM-L12-v2-onnx-Q/model_optimized.onnx: weights {'FLOAT16': 117505920} ops {'MatMul': 36, 'Attention': 12}
nomic-ai/nomic-embed-text-v1.5/onnx/model_quantized.onnx: weights {'INT8': 113246268, 'UINT8': 23447042} ops {'MatMul': 24, 'MatMulInteger': 60}
```

Qdrant의 `-onnx-Q` 둘은 가중치가 전부 FP16이고, 어텐션을 연산자 하나(`Attention`)로 합친 최적화 그래프입니다. 정수 연산은 하나도 없습니다. int8로 곱하는 `MatMulInteger`가 있는 것은 nomic 하나였습니다. nomic의 `model_quantized.onnx`는 실행할 때 입력을 int8로 바꾸는 **동적 양자화** 모델로, 가중치는 미리 int8로 저장하고 활성값의 눈금은 배치마다 그 자리에서 정합니다. 그래서 짝을 셋으로 놓았습니다.

| 짝 | 원본 | 목록의 Q | Q의 자료형 | 코퍼스 |
| --- | --- | --- | --- | --- |
| bge-small | `BAAI/bge-small-en-v1.5`의 `onnx/model.onnx` | 기본 모델(`-onnx-Q`) | FP16 | scifact 1,000편 |
| nomic | `nomic-embed-text-v1.5` | `nomic-embed-text-v1.5-Q` | int8 | scifact 1,000편 |
| 다국어 MiniLM | 원본 저장소의 `onnx/model.onnx` | 목록 모델(`-onnx-Q`) | FP16 | KorQuAD 960문단 |

원본 ONNX는 `add_custom_model`로 등록했습니다. 다국어 MiniLM은 등록하면 최대 길이가 512토큰으로 잡히는데, 목록 모델은 128토큰이고 원본 저장소의 sentence-transformers 설정도 128이라 원본 쪽 토크나이저를 128에서 자르게 맞췄습니다. 처음 등록한 그대로 쟀을 때는 원본이 4분의 1 속도로 나와 FP16이 네 배 빠른 것처럼 보였는데, 그 차이는 자료형이 아니라 읽는 길이였습니다.

### 판정

| 축 | 재는 법 |
| --- | --- |
| 처리량 | 병렬은 코퍼스 전체를 한 번 인코딩한 문서/초, 양자화는 시드 0으로 뽑은 문서 256개를 세 번 인코딩한 문서/초 |
| 메모리 | 병렬은 0.25초마다 이 프로세스와 자식 프로세스 전부의 RSS·PSS를 더한 최고값, 양자화는 `ru_maxrss` |
| 품질 | nDCG@10 · R@1, 원본과의 짝지은 부트스트랩(1,000번, 시드 0), 상위 10편 일치율 |
| 설치 크기 | 빈 가상환경에 `pip install` 한 줄을 깔고 `site-packages`를 `du -sm` |

병렬의 메모리를 RSS만으로 세면 부풀려집니다. **RSS**는 프로세스가 지금 물리 메모리에 올려 둔 쪽 전부라, 여러 프로세스가 함께 쓰는 공유 라이브러리 쪽이 프로세스마다 한 번씩 세어집니다. **PSS**는 공유 쪽을 나눠 쓰는 프로세스 수로 나눠 더한 값이라, 프로세스들의 PSS를 더하면 실제로 차지한 물리 메모리에 가깝습니다. 둘을 함께 적습니다.

병렬 칸은 처리량을 코퍼스 전체로 잽니다. 워커를 띄우고 각자 모델을 올리는 시간이 `embed`를 부를 때마다 들기 때문에, 문서 256개짜리 표본으로 재면 그 시작 비용이 처리량을 지나치게 깎습니다. 시작 비용은 첫 배치가 돌아오기까지의 시간(`first_batch`)으로 따로 적습니다.

양자화 짝의 영어 쪽은 [Contriever 축소 재현](/articles/paper-contriever-unsupervised)이 쓴 scifact 1,000편(정답 283편과 시드 0으로 뽑은 717편)입니다. nomic은 최대 8,192토큰까지 읽는 BERT-base급 모델이라 FP32로 초당 3.4편이었고, 5,183편 전부를 두 벌 인코딩하면 한 시간 가까이 걸립니다. 문서를 줄이면 오답 후보도 줄어 nDCG@10의 절대값이 앞 글보다 높게 나오지만, 판정은 같은 코퍼스 위의 원본과 Q의 차이로만 냅니다.

## 재현과 출력

### 재현 블록

```bash
python3 -m venv v_data && v_data/bin/pip install datasets
python3 -m venv v_fe   && v_fe/bin/pip install fastembed psutil
python3 -m venv v_onnx && v_onnx/bin/pip install onnx huggingface_hub
```

데이터는 [torch 없이 임베딩 돌리기](/articles/bench-lightweight-embedding-runtimes)의 `prep.py`로 `scifact.json`·`korquad.json`을 내리고, `sub.py`로 1,000편짜리를 만듭니다.

```python
import json, random
d = json.load(open("scifact.json")); g = sorted({i for x in d["gold"] for i in x})
rest = random.Random(0).sample(sorted(set(range(len(d["docs"]))) - set(g)), 1000 - len(g)); keep = sorted(g + rest)
new = {o: n for n, o in enumerate(keep)}
json.dump({"docs": [d["docs"][i] for i in keep], "qs": d["qs"], "gold": [[new[i] for i in x] for x in d["gold"]]}, open("scifact1k.json", "w"), ensure_ascii=False)
print("scifact1k", len(keep), "gold docs", len(g), "queries", len(d["qs"]))
```

`fe_par.py`는 `parallel` 값 하나로 코퍼스를 인코딩하고 처리량과 프로세스 묶음의 메모리를 잽니다.

```python
import time; T0 = time.perf_counter()
import sys, json, threading, numpy as np, psutil
from fastembed import TextEmbedding
from fastembed.common.model_description import PoolingType, ModelSource
CORPUS, MODEL, PAR = sys.argv[1], sys.argv[2], None if sys.argv[3] == "none" else int(sys.argv[3])
d = json.load(open(f"{CORPUS}.json")); docs, qs, gold = d["docs"], d["qs"], d["gold"]
QP, DP = ("query: ", "passage: ") if "e5" in MODEL else ("", "")
if "e5-small" in MODEL:
    TextEmbedding.add_custom_model(model=MODEL, pooling=PoolingType.MEAN, normalization=True,
                                   sources=ModelSource(hf=MODEL), dim=384, model_file="onnx/model.onnx")
me, peak, procs = psutil.Process(), [0, 0], [0]
def watch():  # 0.25초마다 이 프로세스와 자식 프로세스 전부의 상주 메모리(RSS)와 공유 몫을 나눈 PSS를 더한다
    while True:
        rss = pss = 0; kids = me.children(recursive=True)
        for p in [me] + kids:
            try: i = p.memory_full_info(); rss += i.rss; pss += i.pss
            except psutil.Error: pass
        peak[0], peak[1], procs[0] = max(peak[0], rss), max(peak[1], pss), max(procs[0], len(kids)); time.sleep(0.25)
if __name__ == "__main__":  # parallel은 forkserver로 워커를 띄우며 이 파일을 다시 import한다
    threading.Thread(target=watch, daemon=True).start()
    m = TextEmbedding(MODEL, threads=4)
    def enc(xs, timing):  # 길이순으로 묶어 넣고 원래 순서로 되돌린다
        o = np.argsort([len(x) for x in xs], kind="stable"); t = time.perf_counter(); v = []
        for e in m.embed([xs[i] for i in o], batch_size=8, parallel=PAR):
            if not v: timing.append(time.perf_counter() - t)
            v.append(e)
        timing.append(time.perf_counter() - t); v = np.array(v); out = np.empty_like(v); out[o] = v
        return out / np.linalg.norm(out, axis=1, keepdims=True)
    td = []; D = enc([DP + x for x in docs], td); Q = enc([QP + q for q in qs], [])
    top = np.argsort(-(Q @ D.T), axis=1)[:, :10]; DISC = 1.0 / np.log2(np.arange(2, 12))
    nd = np.mean([sum(DISC[j] for j, x in enumerate(r) if x in g) / DISC[:min(len(g), 10)].sum() for r, g in zip(top, gold)])
    print(f"{CORPUS} {MODEL.split('/')[-1]:<22} parallel={str(PAR):<4} child_procs={procs[0]} first_batch={td[0]:5.1f}s "
          f"docs={td[1]:5.1f}s docs/s={len(docs) / td[1]:6.1f} rss={peak[0] / 2**20:5.0f}MB pss={peak[1] / 2**20:5.0f}MB nDCG@10={nd:.4f}")
```

`fe_quant.py`는 모델 하나의 처리량·메모리·품질을 재고, `compare`로 두 모델을 짝짓습니다.

```python
import time; T0 = time.perf_counter()
import sys, json, random, resource, numpy as np
from fastembed import TextEmbedding
from fastembed.common.model_description import PoolingType, ModelSource
CORPUS, MODEL = sys.argv[1], sys.argv[2]
d = json.load(open(f"{CORPUS}.json")); docs, qs, gold = d["docs"], d["qs"], d["gold"]
name = MODEL.split("/")[-1]
if MODEL == "compare":  # python3 fe_quant.py <corpus> compare <기준> <비교>
    a, b = (np.load(f"q_{CORPUS}__{t}.npy") for t in sys.argv[3:5]); ta, tb = (np.load(f"q_{CORPUS}__{t}_top.npy") for t in sys.argv[3:5])
    dd = b[0] - a[0]; lo, hi = np.percentile(dd[np.random.default_rng(0).integers(0, len(qs), (1000, len(qs)))].mean(1), [2.5, 97.5])
    same = np.mean([len(set(x) & set(y)) / 10 for x, y in zip(ta, tb)])
    print(f"{CORPUS} {sys.argv[4]} - {sys.argv[3]}: nDCG@10 {dd.mean():+.4f} [{lo:+.4f}, {hi:+.4f}] R@1 {(b[1] - a[1]).mean():+.4f} top10 overlap={same:.3f}")
    sys.exit()
CUSTOM = {"bge-small-en-v1.5-fp32": ("BAAI/bge-small-en-v1.5", PoolingType.CLS),
          "paraphrase-multilingual-MiniLM-L12-v2-fp32": ("sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2", PoolingType.MEAN)}
if name in CUSTOM:
    TextEmbedding.add_custom_model(model=MODEL, pooling=CUSTOM[name][1], normalization=True, sources=ModelSource(hf=CUSTOM[name][0]),
                                   dim=384, model_file="onnx/model.onnx")
QP, DP = {"bge": ("Represent this sentence for searching relevant passages: ", ""), "nom": ("search_query: ", "search_document: ")}.get(name[:3], ("", ""))
m = TextEmbedding(MODEL, threads=4)
if name.startswith("paraphrase"): m.model.tokenizer.enable_truncation(max_length=128)  # 저장소 설정(max_seq_length 128)에 맞춘다
maxlen = m.model.tokenizer.truncation["max_length"]
def enc(xs):  # 길이순으로 묶어 넣고 원래 순서로 되돌린다
    o = np.argsort([len(x) for x in xs], kind="stable"); v = np.array(list(m.embed([xs[i] for i in o], batch_size=8)))
    out = np.empty_like(v); out[o] = v; return out / np.linalg.norm(out, axis=1, keepdims=True)
enc([DP + docs[0]]); T1 = time.perf_counter()
sample = random.Random(0).sample([DP + x for x in docs], 256); sp = []
for _ in range(3):
    t = time.perf_counter(); enc(sample); sp.append(256 / (time.perf_counter() - t))
D = enc([DP + x for x in docs]); Q = enc([QP + q for q in qs])
top = np.argsort(-(Q @ D.T), axis=1)[:, :10]; DISC = 1.0 / np.log2(np.arange(2, 12))
nd = np.array([sum(DISC[j] for j, x in enumerate(r) if x in g) / DISC[:min(len(g), 10)].sum() for r, g in zip(top, gold)])
r1 = np.array([r[0] in g for r, g in zip(top, gold)], float)
np.save(f"q_{CORPUS}__{name}.npy", np.stack([nd, r1])); np.save(f"q_{CORPUS}__{name}_top.npy", top)
print(f"{CORPUS} {name:<44} max_len={maxlen:5} first={T1 - T0:4.1f}s peak_rss={resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024:5.0f}MB "
      f"docs/s={np.mean(sp):6.1f} [{min(sp):.1f}-{max(sp):.1f}] nDCG@10={nd.mean():.4f} R@1={r1.mean():.4f}")
```

`insp.py`는 위에서 본 가중치 자료형을 셉니다.

```python
import onnx, collections
from huggingface_hub import hf_hub_download
for repo, f in [("Qdrant/bge-small-en-v1.5-onnx-Q", "model_optimized.onnx"), ("BAAI/bge-small-en-v1.5", "onnx/model.onnx"),
                ("Qdrant/paraphrase-multilingual-MiniLM-L12-v2-onnx-Q", "model_optimized.onnx"), ("nomic-ai/nomic-embed-text-v1.5", "onnx/model_quantized.onnx")]:
    g = onnx.load(hf_hub_download(repo, f)).graph; w = collections.Counter()
    for t in g.initializer: w[onnx.TensorProto.DataType.Name(t.data_type)] += int(__import__("math").prod(t.dims))
    ops = collections.Counter(n.op_type for n in g.node)
    print(f"{repo}/{f}: weights {dict(w.most_common(2))} ops " + str({k: ops[k] for k in ["MatMul", "MatMulInteger", "Attention"] if ops[k]}))
```

실행은 이렇습니다.

```bash
v_data/bin/python prep.py && python3 sub.py
v_onnx/bin/python insp.py
P=v_fe/bin/python; S=sentence-transformers/all-MiniLM-L6-v2; E=intfloat/multilingual-e5-small
for p in none 2 4; do $P fe_par.py scifact1k $S $p; done
for p in none 2 4; do $P fe_par.py korquad $E $p; done
$P fe_quant.py scifact1k BAAI/bge-small-en-v1.5-fp32
$P fe_quant.py scifact1k BAAI/bge-small-en-v1.5
$P fe_quant.py scifact1k nomic-ai/nomic-embed-text-v1.5
$P fe_quant.py scifact1k nomic-ai/nomic-embed-text-v1.5-Q
$P fe_quant.py korquad sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2-fp32
$P fe_quant.py korquad sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2
$P fe_quant.py scifact1k compare bge-small-en-v1.5-fp32 bge-small-en-v1.5
$P fe_quant.py scifact1k compare nomic-embed-text-v1.5 nomic-embed-text-v1.5-Q
$P fe_quant.py korquad compare paraphrase-multilingual-MiniLM-L12-v2-fp32 paraphrase-multilingual-MiniLM-L12-v2
```

### 실제 출력

경고 줄(`Warning: You are sending unauthenticated requests …`)과 내려받기 진행 막대는 걷어 냈습니다. 나머지는 돌린 그대로입니다.

```
scifact1k all-MiniLM-L6-v2       parallel=None child_procs=0 first_batch=  1.1s docs= 27.1s docs/s=  36.9 rss=  311MB pss=  309MB nDCG@10=0.7971
scifact1k all-MiniLM-L6-v2       parallel=2    child_procs=4 first_batch=  2.4s docs= 44.0s docs/s=  22.7 rss=  940MB pss=  756MB nDCG@10=0.7971
scifact1k all-MiniLM-L6-v2       parallel=4    child_procs=6 first_batch=  2.0s docs= 24.3s docs/s=  41.1 rss= 1531MB pss= 1204MB nDCG@10=0.7971
korquad multilingual-e5-small  parallel=None child_procs=0 first_batch=  1.2s docs= 60.3s docs/s=  15.9 rss= 1035MB pss= 1034MB nDCG@10=0.8877
korquad multilingual-e5-small  parallel=2    child_procs=4 first_batch=  4.7s docs=104.0s docs/s=   9.2 rss= 2970MB pss= 2788MB nDCG@10=0.8877
korquad multilingual-e5-small  parallel=4    child_procs=6 first_batch=  3.9s docs= 58.3s docs/s=  16.5 rss= 4980MB pss= 4656MB nDCG@10=0.8877
scifact1k bge-small-en-v1.5-fp32                       max_len=  512 first= 0.9s peak_rss=  497MB docs/s=  14.0 [13.7-14.3] nDCG@10=0.8315 R@1=0.7433
scifact1k bge-small-en-v1.5                            max_len=  512 first= 0.8s peak_rss=  379MB docs/s=  14.1 [13.6-14.8] nDCG@10=0.8315 R@1=0.7433
scifact1k nomic-embed-text-v1.5                        max_len= 8192 first= 2.2s peak_rss= 1675MB docs/s=   3.3 [3.1-3.7] nDCG@10=0.8170 R@1=0.7300
scifact1k nomic-embed-text-v1.5-Q                      max_len= 8192 first= 1.1s peak_rss= 1122MB docs/s=   8.4 [8.2-8.7] nDCG@10=0.8141 R@1=0.7267
korquad paraphrase-multilingual-MiniLM-L12-v2-fp32   max_len=  128 first= 2.4s peak_rss=  906MB docs/s=  44.3 [43.9-44.7] nDCG@10=0.4850 R@1=0.3467
korquad paraphrase-multilingual-MiniLM-L12-v2        max_len=  128 first= 1.8s peak_rss=  691MB docs/s=  41.3 [39.6-43.3] nDCG@10=0.4854 R@1=0.3467
scifact1k bge-small-en-v1.5 - bge-small-en-v1.5-fp32: nDCG@10 +0.0000 [+0.0000, +0.0000] R@1 +0.0000 top10 overlap=0.998
scifact1k nomic-embed-text-v1.5-Q - nomic-embed-text-v1.5: nDCG@10 -0.0030 [-0.0170, +0.0112] R@1 -0.0033 top10 overlap=0.781
korquad paraphrase-multilingual-MiniLM-L12-v2 - paraphrase-multilingual-MiniLM-L12-v2-fp32: nDCG@10 +0.0004 [-0.0002, +0.0013] R@1 +0.0000 top10 overlap=0.997
```

`fe_par.py`의 MiniLM 기준선 nDCG@10 0.7971은 1,000편 코퍼스의 값이고, e5-small의 0.8877은 앞 글의 KorQuAD 값과 소수점 넷째 자리까지 같습니다. 병렬 여섯 줄은 같은 스크립트로 세 번 돌렸고(위 출력은 발행 전 자기검사로 새 가상환경에서 돌린 셋째), 아래 표에 세 실행의 범위를 적습니다. 양자화 아홉 줄도 자기검사가 둘째 실행이고, 품질 값과 상위 10편은 두 실행이 글자 하나까지 같았습니다. 처리량과 메모리는 두 실행의 범위로 적습니다. 병렬 쪽은 그보다 앞서 메모리를 RSS만 0.02초마다 세던 판으로 한 번 돌렸는데, `parallel=4`의 처리량 배수가 1.18·1.05로 이 범위 안이었습니다. 반대로 RSS와 PSS를 0.02초마다 세던 판에서는 기준선만 느려져 배수가 1.17~1.38로 부풀었습니다. PSS를 읽으려면 프로세스마다 메모리 지도(`smaps`)를 훑어야 하는데, 기준선은 그 일을 계산과 같은 프로세스에서 하기 때문입니다. 그래서 간격을 0.25초로 늘렸습니다.

## 병렬 프로세스

### 처리량

기준선(`parallel=None`, `threads=4`)으로 나눈 배수입니다. 세 실행의 범위이고, 기준선은 MiniLM 36.9~42.1문서/초, e5-small 13.8~16.5문서/초였습니다.

| 설정 | 쓰는 코어 | scifact 1,000편(MiniLM) | KorQuAD 960문단(e5-small) |
| --- | --- | --- | --- |
| 기준선 | 스레드 4 | 1 | 1 |
| `parallel=2` | 프로세스 2 × 스레드 1 | 0.61~0.66배 | 0.58~0.67배 |
| `parallel=4` | 프로세스 4 × 스레드 1 | 1.04~1.12배 | 0.99~1.21배 |

`parallel=2`는 두 코퍼스 모두 3분의 2 안팎으로 느렸습니다. 워커가 스레드 하나로 묶이니 코어 넷 중 둘이 놀기 때문입니다. `parallel=4`는 코어를 다 쓰고 나서야 기준선과 비슷해졌고, 세 실행에서 MiniLM 4~12%, e5-small −1~+21%를 벌었습니다. e5-small 쪽 범위가 넓은 것은 같은 조건의 기준선이 실행마다 13.8~16.5로 갈렸기 때문이라, 이 실험으로 말할 수 있는 것은 「프로세스 넷이 스레드 넷과 비슷하거나 조금 빠르다」까지입니다.

ONNX Runtime은 행렬 곱 하나를 스레드 여럿이 나눠 계산하는데, 배치 8에 문장이 짧으면 나눌 일감이 작아 스레드끼리 기다리는 시간이 생깁니다. 프로세스로 나누면 배치마다 통째로 한 코어가 맡으니 그 기다림이 없습니다. 그래서 짧은 문서의 MiniLM 쪽에서 조금 더 벌 것이라고 짐작할 수 있는데, 이 측정의 산포로는 두 코퍼스를 가르지 못합니다.

### 메모리

| 설정 | MiniLM RSS | MiniLM PSS | e5-small RSS | e5-small PSS |
| --- | --- | --- | --- | --- |
| 기준선 | 311~326MB · 1 | 309~324MB · 1 | 1,035~1,052MB · 1 | 1,034~1,050MB · 1 |
| `parallel=2` | 3.02~3.09배 | 2.39~2.45배 | 2.87~2.88배 | 2.67~2.70배 |
| `parallel=4` | 4.92~5.00배 | 3.76~3.90배 | 4.81~4.83배 | 4.45~4.50배 |

메모리는 세 실행이 8% 안쪽으로 붙었고 배수로는 더 가까웠습니다. `parallel=4`는 PSS로 세어도 기준선의 3.8~4.5배를 썼습니다. 모델과 ONNX 세션이 워커마다 한 벌씩 올라가기 때문입니다. `forkserver`로 띄운 워커는 부모의 메모리를 물려받지 않고 모델 파일을 처음부터 읽습니다. e5-small은 PSS로 4,656~4,675MB라 메모리 8GB짜리 인스턴스에서는 이것만으로 절반을 넘습니다.

`parallel=4`에서 공유 몫을 빼면 줄어드는 폭이 MiniLM 21~25%, e5-small 6~8%였습니다. 모델이 작을수록 라이브러리처럼 프로세스끼리 나눠 쓰는 쪽이 차지하는 비율이 크기 때문입니다. 반대로 모델이 클수록 프로세스 수에 거의 비례해 늘어납니다.

### 워커 시작

| 설정 | MiniLM 첫 배치 | e5-small 첫 배치 |
| --- | --- | --- |
| 기준선 | 0.8~1.1초 | 1.0~1.2초 |
| `parallel=2` · `4` | 1.7~2.4초 | 3.7~4.7초 |

`parallel`은 `embed`를 부를 때마다 워커를 새로 띄웁니다. 첫 배치가 돌아오기까지 MiniLM에서 1초 안팎, e5-small에서 3초 안팎이 더 들었습니다. 워커가 각자 모델 파일을 읽는 시간입니다. 질의 하나를 인코딩할 때 이 경로를 쓰면 매번 그 몇 초를 냅니다. 이 경로가 「큰 데이터를 오프라인으로 인코딩할 때 권장」이라고 설명서에 적혀 있는 이유가 이것입니다.

출력의 `child_procs`는 워커 수보다 둘 많습니다. `parallel=2`로 돌리며 자식 프로세스의 명령줄을 따로 찍어 보니 `multiprocessing.resource_tracker` 하나와 `multiprocessing.forkserver` 셋이 나왔습니다 — 자원 추적 프로세스, forkserver 자신, 거기서 갈라진 워커 둘입니다. 메모리 합에도 그 둘이 들어 있습니다. 그리고 `parallel`을 쓰는 스크립트에는 `if __name__ == "__main__":` 가드가 있어야 합니다. 가드 없이 처음 돌렸을 때 워커마다 스크립트를 다시 불러와 그 안의 `embed`를 또 부르면서 `forkserver.py`의 `import_main_path`에서 죽었습니다.

## 양자화 모델

### int8

| 짝 | nDCG@10 차이 · 95% 구간 | R@1 차이 | 상위 10편 일치율 | 처리량 | 메모리 | 모델 파일 |
| --- | --- | --- | --- | --- | --- | --- |
| nomic −Q − 원본 | −0.30%p [−1.70, +1.12] | −0.33%p | 0.781 | 2.55~2.62배 | 0.67배 | 547.3 → 137.3MB |

int8 모델은 처리량 2.55~2.62배(두 실행)에 메모리 0.67배를 샀고, nDCG@10 차이는 구간이 0을 품어 구별되지 않았습니다. 상위 10편은 78%가 겹쳤으니 순위는 꽤 움직였습니다. 1위에서 정답을 맞힌 질의 수는 300개 중 한 개 차이였습니다. 원본이 nDCG@10 0.8170으로 bge-small(0.8315)보다 낮은 것은 이 짝의 판정과 무관합니다 — 모델이 다릅니다.

nomic은 FP32로 이 글에서 가장 느린 모델이었습니다(초당 3.3~3.4편). 여기서 2.6배는 「한 시간짜리 인코딩이 23분이 된다」는 크기라, 큰 모델일수록 int8의 값이 큽니다. [임베딩 인코더 런타임 실측](/articles/bench-encoder-runtimes-cpu)은 int8을 다른 모델·다른 경로로 쟀으므로 그 값을 여기 대신 쓰지 않습니다.

### FP16 최적화 그래프

| 짝 | nDCG@10 차이 · 95% 구간 | R@1 차이 | 상위 10편 일치율 | 처리량 | 메모리 | 모델 파일 |
| --- | --- | --- | --- | --- | --- | --- |
| bge-small 기본 모델 − FP32 | +0.00%p [+0.00, +0.00] | +0.00%p | 0.998 | 0.69~1.07배(중앙값 0.90) | 0.75~0.77배 | 133.1 → 66.5MB |
| 다국어 MiniLM 목록 모델 − FP32 | +0.04%p [−0.02, +0.13] | +0.00%p | 0.997 | 0.74~0.99배(중앙값 0.86) | 0.76~0.77배 | 470.3 → 235.1MB |

FP16 두 모델은 품질이 FP32와 사실상 같았습니다. 상위 10편 3,000칸 가운데 6~9칸만 바뀌었습니다. 처리량은 실행마다 크게 흔들렸습니다. 첫 실행에서 bge-small이 0.69배로 나왔는데 자기검사에서는 1.01배였습니다. 그래서 같은 짝을 번갈아 세 번 더 돌렸고, 다섯 번의 배수가 0.69·1.01·1.07·0.89·0.90이었습니다. 흔들린 쪽은 FP32였습니다(12.6~20.1문서/초, FP16은 12.4~14.1문서/초). 다국어 MiniLM은 0.86·0.93·0.85·0.99·0.74로 다섯 번 다 FP32보다 느리거나 같았습니다. 덧붙인 세 번의 출력은 이렇습니다.

```
scifact1k bge-small-en-v1.5-fp32                       max_len=  512 first= 0.8s peak_rss=  507MB docs/s=  12.6 [12.2-13.4] nDCG@10=0.8315 R@1=0.7433
scifact1k bge-small-en-v1.5                            max_len=  512 first= 0.8s peak_rss=  379MB docs/s=  13.5 [13.1-14.0] nDCG@10=0.8315 R@1=0.7433
korquad paraphrase-multilingual-MiniLM-L12-v2-fp32   max_len=  128 first= 2.4s peak_rss=  906MB docs/s=  44.1 [43.7-44.8] nDCG@10=0.4850 R@1=0.3467
korquad paraphrase-multilingual-MiniLM-L12-v2        max_len=  128 first= 1.9s peak_rss=  692MB docs/s=  37.3 [35.6-38.7] nDCG@10=0.4854 R@1=0.3467
scifact1k bge-small-en-v1.5-fp32                       max_len=  512 first= 0.9s peak_rss=  500MB docs/s=  14.0 [13.3-14.4] nDCG@10=0.8315 R@1=0.7433
scifact1k bge-small-en-v1.5                            max_len=  512 first= 0.7s peak_rss=  379MB docs/s=  12.4 [11.9-12.9] nDCG@10=0.8315 R@1=0.7433
korquad paraphrase-multilingual-MiniLM-L12-v2-fp32   max_len=  128 first= 2.4s peak_rss=  906MB docs/s=  39.7 [38.1-42.4] nDCG@10=0.4850 R@1=0.3467
korquad paraphrase-multilingual-MiniLM-L12-v2        max_len=  128 first= 1.8s peak_rss=  692MB docs/s=  39.4 [38.8-40.1] nDCG@10=0.4854 R@1=0.3467
scifact1k bge-small-en-v1.5-fp32                       max_len=  512 first= 0.9s peak_rss=  504MB docs/s=  14.1 [13.8-14.4] nDCG@10=0.8315 R@1=0.7433
scifact1k bge-small-en-v1.5                            max_len=  512 first= 0.8s peak_rss=  379MB docs/s=  12.7 [12.6-12.9] nDCG@10=0.8315 R@1=0.7433
korquad paraphrase-multilingual-MiniLM-L12-v2-fp32   max_len=  128 first= 2.3s peak_rss=  907MB docs/s=  46.2 [44.6-48.2] nDCG@10=0.4850 R@1=0.3467
korquad paraphrase-multilingual-MiniLM-L12-v2        max_len=  128 first= 1.6s peak_rss=  692MB docs/s=  34.3 [33.3-35.8] nDCG@10=0.4854 R@1=0.3467
```

이 CPU는 FP16 행렬 곱을 그대로 돌리는 명령이 아니라 FP32로 바꿔 계산하는 길을 타는 것으로 보이며, 어텐션을 합친 최적화가 그 손해를 메우고 남는 정도는 아니었습니다. 확실히 얻은 것은 메모리 0.75~0.77배와 파일 크기 절반이고, 처리량은 bge-small에서 FP32와 구별되지 않고 다국어 MiniLM에서 손해(중앙값 0.86배)입니다.

fastembed를 모델 이름 없이 부르면 이 FP16 bge-small을 받습니다. 그러니 기본값을 그대로 쓰는 사람은 이미 「메모리를 4분의 1 아끼고 속도는 얻지 못하는」 쪽을 고른 것입니다. 이 저장소들에서 이름의 Q는 int8 양자화가 아니라 FP16 최적화 판을 가리켰습니다.

## 설치 크기

### CPU 전용 휠

계획대로 CPU 전용 휠의 저장소를 가리켜 깔았습니다.

```bash
python3 -m venv v_stcpu && v_stcpu/bin/pip install --index-url https://download.pytorch.org/whl/cpu torch
```

```
WARNING: Retrying (Retry(total=1, connect=None, read=None, redirect=None, status=None)) after connection broken by 'OSError('Tunnel connection failed: 403 Forbidden (agent proxy: no rule or network setting allows this host)')': /whl/cpu/torch-2.16.0%2Bcpu-cp313-cp313-manylinux_2_28_x86_64.whl.metadata
WARNING: Retrying (Retry(total=0, connect=None, read=None, redirect=None, status=None)) after connection broken by 'OSError('Tunnel connection failed: 403 Forbidden (agent proxy: no rule or network setting allows this host)')': /whl/cpu/torch-2.16.0%2Bcpu-cp313-cp313-manylinux_2_28_x86_64.whl.metadata
error: proxy-connection-failed
× Failed to connect to proxy http://127.0.0.1:37523 while fetching https://download-r2.pytorch.org/whl/cpu/torch-2.16.0%2Bcpu-cp313-cp313-manylinux_2_28_x86_64.whl.metadata
╰─> ('Unable to connect to proxy', OSError('Tunnel connection failed: 403 Forbidden (agent proxy: no rule or network setting allows this host)'))
hint: This is likely a proxy configuration issue.
```

색인 페이지(`download.pytorch.org/whl/cpu/torch/`)는 열리지만 휠 파일이 실제로 있는 `download-r2.pytorch.org`가 이 컨테이너의 네트워크 설정에서 막혀 있습니다. 앞 글과 같은 자리에서 같은 이유로 막혔고, 이 칸은 이번에도 비워 둡니다. 비교를 위해 PyPI 기본 휠로 깐 크기만 다시 쟀습니다.

### 런타임별 크기

재현 블록과 같은 줄로 자기검사 때 새로 깐 fastembed 가상환경(`v_fe2`)과, PyPI 기본 torch로 깐 sentence-transformers를 쟀습니다.

```bash
python3 -m venv v_st && v_st/bin/pip install torch sentence-transformers
du -sm v_st/lib/python3.13/site-packages v_fe2/lib/python3.13/site-packages
```

```
5849	v_st/lib/python3.13/site-packages
202	v_fe2/lib/python3.13/site-packages
```

| 설치 | 크기 | 비고 |
| --- | --- | --- |
| sentence-transformers(PyPI 기본 torch) | 5,849MB | nvidia 3,272MB · torch 1,154MB · triton 996MB |
| sentence-transformers(CPU 전용 torch) | — | 휠 호스트가 막혀 재지 못함 |
| fastembed(+psutil) | 202MB | 병렬·양자화 모두 이 설치로 돈다 |

병렬과 양자화는 설치를 한 바이트도 늘리지 않습니다. `parallel`은 표준 라이브러리 multiprocessing이고, 양자화 모델은 받는 파일이 바뀔 뿐입니다. 이 글의 메모리 측정을 위해 넣은 `psutil`은 1MB 남짓입니다.

## 결정 규칙

### 손익 표

기본 설정(`parallel=None`, `threads=4`, 원본 모델) 대비입니다.

| 선택 | 처리량 | 메모리 | 품질 | 설치 |
| --- | --- | --- | --- | --- |
| `parallel=2`(4코어) | 0.58~0.67배 | RSS 2.9~3.1배 · PSS 2.4~2.7배 | 같음 | 같음 |
| `parallel=4`(4코어) | 0.99~1.21배 | RSS 4.8~5.0배 · PSS 3.8~4.5배 | 같음 | 같음 |
| int8(`nomic -Q`) | 2.55~2.62배 | 0.67배 | −0.30%p, 구간이 0을 품음 | 같음 |
| FP16 최적화(`-onnx-Q`) | 0.69~1.07배 | 0.75~0.77배 | +0.00~+0.04%p | 같음 |

1. 코어 수만큼 `threads`를 준 기본 경로가 이미 코어를 다 쓰므로, 한 대 안에서 `parallel`을 켜지 않는다. 4코어에서 `parallel=4`는 메모리 3.8~5.0배를 내고 처리량 −1~+21%를 샀고, 코어보다 적게 주면 오히려 잃습니다. 켜는 자리는 같은 프로세스의 스레드가 코어를 다 못 쓰는 것이 측정으로 확인됐고 메모리가 남는 오프라인 일괄 인코딩뿐이며, 질의 경로에는 워커 시작에 드는 1~3초 때문에 쓰지 않습니다.
2. 목록에 int8판이 있는 모델이면 int8을 쓴다. nomic에서 처리량 2.55~2.62배·메모리 0.67배에 nDCG@10 차이가 ±1.4%p 구간 안에서 구별되지 않았습니다. 다만 쓰기 전에 그 파일에 `MatMulInteger`가 있는지 확인합니다. 이름의 Q는 int8을 보장하지 않습니다.
3. FP16 `-onnx-Q`는 메모리를 줄이는 선택으로만 쓴다. 이 CPU에서 메모리 23~25%를 아꼈지만 처리량은 다섯 번 짝지어 0.69~1.07배로 한 번도 뚜렷이 앞서지 못했고, 다국어 MiniLM에서는 중앙값 0.86배였습니다. 처리량이 귀하면 원본 FP32를 `add_custom_model`로 등록해 쓰되 최대 길이를 원본 설정에 맞춥니다.

### 꺾이는 지점

fastembed를 더 당기는 세 길 가운데 공짜에 가까운 것은 진짜 int8 하나였습니다. 프로세스는 코어 수와 같아질 때까지는 손해(0.58~0.67배)이고, 같아지면 메모리를 네댓 배로 내고 처리량은 제자리(0.99~1.21배)라 4코어 한 대에서는 어느 칸에서도 남는 것이 없었습니다. FP16은 메모리 23~25%를 주고 처리량은 같거나 잃습니다.

## 한계와 측정 환경

### 한계

- 코어가 넷인 기계 하나입니다. 코어가 많은 기계에서는 스레드 하나가 나눌 일감이 더 작아져 프로세스 쪽이 유리해질 수 있는데, 이 실험은 그 방향을 재지 않았습니다.
- 병렬의 처리량은 코퍼스 전체를 한 번씩, 세 실행만 쟀습니다. e5-small 기준선이 실행마다 16%까지 갈렸으니 10% 안쪽의 차이는 이 실험으로 말할 수 없습니다.
- int8은 nomic 한 모델입니다. 목록의 다른 int8판(0.6B 둘)은 크기 때문에 재지 못했고, MiniLM·e5-small의 int8판은 목록에 없습니다. 2.55~2.62배가 BERT-base급 모델 일반의 값인지는 모릅니다.
- 양자화의 영어 쪽은 scifact 1,000편·질의 300개라 nDCG@10 차이의 95% 구간 반폭이 1.4%p입니다. 그보다 작은 손해는 이 실험이 가려내지 못합니다.
- FP32의 처리량이 실행마다 12.6~20.1문서/초로 흔들린 까닭과 FP16이 빨라지지 않는 까닭을 연산자 단위로 재지 않았습니다. AVX-512 FP16을 지원하는 CPU라면 결과가 달라질 수 있습니다.
- CPU 전용 PyTorch 휠은 휠 호스트가 막혀 이번에도 재지 못했습니다.

### 측정 환경

| 항목 | 값 |
| --- | --- |
| OS | Ubuntu 24.04.5 LTS · Linux 6.18 x86_64(컨테이너) |
| CPU | Intel Xeon @ 2.10GHz · vCPU 4개 |
| Python | 3.13.18 |
| fastembed 가상환경 | fastembed 0.10.0 · onnxruntime 1.32.0 · tokenizers 0.23.3 · huggingface_hub 2.8.0 · numpy 2.5.5 · psutil 7.2.2 |
| 그 밖 | datasets 5.2.0 · onnx(`insp.py` 전용 가상환경) |
| 모델 리비전 | `Qdrant/all-MiniLM-L6-v2-onnx` `d1395466` · `intfloat/multilingual-e5-small` `614241f6` · `BAAI/bge-small-en-v1.5` `5c38ec7c` · `Qdrant/bge-small-en-v1.5-onnx-Q` `aa8f8b06` · `nomic-ai/nomic-embed-text-v1.5` `e9b67630` · `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2` `e8f8c211` · `Qdrant/paraphrase-multilingual-MiniLM-L12-v2-onnx-Q` `faf4aa42` |
| 측정일 | 2026-12-23(KST) |
| 실행 시간 | 병렬 여섯 줄 한 벌 5분 16초~5분 42초, 양자화 아홉 줄 한 벌 17분 44초·18분 28초, 덧붙인 FP16 짝 네 줄 세 벌 18분 49초 |

절대값은 이 기계의 값입니다. 결론은 기본 설정 대비 배수와 품질 차이로만 냈습니다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [메시지마다 붙는 보이지 않는 토큰: 채팅 템플릿의 고정 비용 — 메시지당 1.5~7토큰은 작았고, 크게 문 것은 템플릿이 몰래 넣는 시스템 프롬프트였다](/articles/cost-chat-template-overhead)

**다음 글:** [질의가 몰릴 때의 재순위 지연: 평균 처리량으로 잰 손익분기가 놓친 것 — 동시 요청은 처리량을 1.3~1.5배밖에 못 올렸고, 토큰 요금과 견준 MiniLM의 여유는 다섯 배였다](/articles/bench-rerank-latency-under-load)
