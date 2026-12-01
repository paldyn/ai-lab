---
title: "torch 없이 임베딩 돌리기: sentence-transformers·fastembed·model2vec — fastembed는 순위를 하나도 안 바꾸고 설치를 25분의 1로 줄였고, model2vec은 영어에서만 공짜였다"
description: "같은 검색 과제에 sentence-transformers, fastembed, model2vec을 걸었다. fastembed는 순위가 완전히 같고 설치가 219MB였지만 길이순으로 넣지 않으면 한국어에서 0.56배로 느렸다. model2vec은 1,000배 넘게 빨랐고 영어에서는 구별되지 않았지만 한국어에서 nDCG@10을 20.2%p 잃었다."
author: "PALDYN Team"
pubDate: "2026-12-01"
category: "tools"
level: "중급"
tags: ["임베딩", "ONNX", "fastembed", "model2vec", "CPU", "설치 크기"]
featured: false
draft: false
---

[임베딩 인코더 런타임 실측](/articles/bench-encoder-runtimes-cpu)은 한계 절에 「sentence-transformers를 거친 값이고, ONNX Runtime을 직접 부르면 torch를 아예 안 깔 수도 있다 — 그 경로의 메모리와 속도는 따로 재야 한다」고 남겼습니다. 그 글에서 확인했듯 sentence-transformers는 ONNX로 돌려도 처음부터 torch를 불러오기 때문에 torch를 뺄 수 없습니다. 이 글은 torch를 아예 안 까는 두 길을 같은 자로 잽니다. 임베딩 모델을 무엇으로 고를지는 [RAG 임베딩 모델 고르기](/articles/rag-embedding-models)가, ONNX라는 형식이 무엇인지는 [온디바이스 추론 기초](/articles/ondevice-inference-basics)가 맡습니다.

결과를 먼저 적습니다. fastembed는 같은 모델에서 sentence-transformers와 상위 10편이 하나도 다르지 않았고, 설치는 219MB로 5,599MB의 25분의 1이었습니다. 다만 문서를 길이순으로 넣어 주지 않으면 한국어에서 0.56~0.58배로 느렸고, 길이순으로 넣자 0.93~1.11배로 따라왔습니다. model2vec은 처리량이 1,000배를 넘었습니다. 영어에서는 `potion-retrieval-32M`이 MiniLM과 구별되지 않았지만(−1.20%p, 구간이 0을 품음), 한국어에서는 `potion-multilingual-128M`이 nDCG@10을 20.18%p 잃었습니다.

## 실험 설계

### 후보 셋

| 줄 이름 | 패키지 | 계산하는 것 | 모델 |
| --- | --- | --- | --- |
| `st` | sentence-transformers 6.3 | PyTorch로 트랜스포머를 돌린다 | MiniLM · e5-small |
| `fastembed` | fastembed 0.9 | ONNX Runtime으로 같은 트랜스포머를 돌린다 | MiniLM · e5-small |
| `m2v` | model2vec 0.11 | 토큰마다 벡터를 표에서 꺼내 평균한다 | potion 셋 |

앞의 둘은 같은 모델을 다른 프로그램으로 돌리는 것이라 순위가 같아야 정상입니다. 셋째는 모델 자체가 다릅니다. model2vec의 **정적 임베딩**은 큰 문장 임베딩 모델을 미리 한 번 돌려 어휘의 토큰마다 벡터를 하나씩 뽑아 둔 표이고, 문장의 벡터는 그 문장에 든 토큰 벡터의 평균입니다. 추론할 때 트랜스포머를 한 겹도 거치지 않으니 곱셈이 거의 없어 빠르지만, 토큰이 문장 안에서 어떤 문맥에 놓였는지는 버립니다. 그 버린 몫이 품질로 얼마인지가 이 비교의 절반입니다.

fastembed는 자기가 지원하는 모델 목록을 들고 있습니다. `sentence-transformers/all-MiniLM-L6-v2`는 목록에 있고 실제 파일은 `Qdrant/all-MiniLM-L6-v2-onnx` 저장소에서 받습니다. 계획이 「되면」이라고 적은 `intfloat/multilingual-e5-small`은 목록에 없었습니다.

```
ValueError Model intfloat/multilingual-e5-small is not supported in TextEmbedding. Please check the supported models using `TextEmbedding.list_supported_models()`
```

그래서 이 모델은 `TextEmbedding.add_custom_model`로 등록했습니다. e5 저장소에 이미 올라와 있는 `onnx/model.onnx`를 가리키고, 평균 풀링과 정규화를 켭니다. 목록 밖의 모델도 이 한 번의 등록으로 같은 런타임에 올릴 수 있다는 것이 확인된 셈이라, 후보에서 빼지 않았습니다.

model2vec은 `minishlab`이 올린 potion 셋을 썼습니다. 영어에 가장 작은 `potion-base-8M`과 검색용으로 따로 학습한 `potion-retrieval-32M`, 한국어에 다국어판 `potion-multilingual-128M`입니다. 이름의 숫자는 파라미터 수이고, 정적 임베딩에서 파라미터는 곧 「어휘 크기 × 벡터 차원」의 표 크기입니다.

### 같은 과제

[CPU만으로 세우는 검색 실험대](/articles/lab-retrieval-testbed)의 두 짝을 그대로 씁니다. 영어는 scifact 문서 5,183편과 test 질의 300개, 한국어는 KorQuAD 검증셋 문단 960개와 시드 0으로 뽑은 질문 300개입니다. e5에는 `query: `·`passage: `를 붙입니다. 데이터는 `datasets`가 든 별도 가상환경에서 JSON으로 한 번 내려 두고, 세 런타임은 각자 자기 패키지만 깐 가상환경에서 그 JSON을 읽습니다. 데이터를 읽는 라이브러리가 런타임의 설치 크기와 메모리에 섞이지 않게 하려는 것입니다.

조건은 [인코딩 배치 크기의 무릎](/articles/lab-encoding-batch-throughput)을 이어 배치 8·4스레드입니다. torch는 `set_num_threads(4)`, fastembed는 `threads=4`로 묶었고 model2vec은 기본값입니다.

fastembed에는 줄이 하나 더 있습니다. sentence-transformers는 `encode` 안에서 문장을 길이순으로 줄 세운 뒤 배치로 묶고 결과를 원래 순서로 되돌립니다. 비슷한 길이끼리 묶이면 배치 안에서 짧은 문장을 긴 문장 길이까지 채우는 패딩이 줄어듭니다. 이 **길이순 정렬**을 fastembed는 하지 않습니다. 첫 측정에서 한국어 처리량이 절반으로 나와 원인을 찾다 확인한 것이라, 정렬을 밖에서 해 주는 `fastembed+sort` 줄을 두었습니다.

### 판정

| 축 | 재는 법 |
| --- | --- |
| 설치 크기 | 빈 가상환경에 `pip install` 한 줄을 깔고 `site-packages`를 `du -sm` |
| 첫 벡터 시간 | 스크립트 첫 줄부터 문서 하나의 벡터가 나올 때까지(`first`) |
| 상주 메모리 | 프로세스가 끝날 때의 최고 상주 메모리(`ru_maxrss`) |
| 처리량 | 시드 0으로 뽑은 문서 256개를 세 번 인코딩한 문서/초 |
| 품질 | nDCG@10 · R@1, 기준 줄과의 짝지은 부트스트랩(1,000번, 시드 0) |

**첫 벡터 시간**은 서버리스 함수처럼 요청이 올 때마다 프로세스를 새로 띄우는 자리에서 사용자가 기다리는 시간입니다. 라이브러리를 불러오고 모델 파일을 읽고 첫 계산을 하는 시간이 다 들어 있습니다. 모델 파일은 미리 받아 둔 상태에서 쟀습니다. 상주 메모리는 이번에는 최고값을 씁니다. 앞 글과 달리 각 런타임이 자기 패키지만 깐 프로세스라, 인터프리터부터 끝까지 그 프로세스가 차지한 양이 곧 그 런타임을 쓰는 값입니다.

품질은 [재순위 모델 글](/articles/bench-reranker-models-cpu)과 같이 짝지은 부트스트랩으로 판정하고, 평균이 같아도 순위가 다를 수 있으므로 상위 10편 일치율을 함께 냅니다.

## 재현과 출력

### 재현 블록

가상환경을 넷 만듭니다. 데이터용과 런타임 셋입니다.

```bash
python3 -m venv v_data && v_data/bin/pip install datasets
python3 -m venv v_st   && v_st/bin/pip install torch sentence-transformers
python3 -m venv v_fe   && v_fe/bin/pip install fastembed
python3 -m venv v_m2v  && v_m2v/bin/pip install model2vec
```

`prep.py`는 두 코퍼스를 JSON으로 내립니다.

```python
import json, random
from datasets import load_dataset
corpus = load_dataset("BeIR/scifact", "corpus")["corpus"]
qtext = {str(q["_id"]): q["text"] for q in load_dataset("BeIR/scifact", "queries")["queries"]}
gold = {}
for r in load_dataset("BeIR/scifact-qrels")["test"]: gold.setdefault(str(r["query-id"]), set()).add(str(r["corpus-id"]))
qids = sorted(gold, key=int); dids = [str(d["_id"]) for d in corpus]; pos = {d: i for i, d in enumerate(dids)}
json.dump({"docs": [(d["title"] + " " + d["text"]).strip() for d in corpus], "qs": [qtext[q] for q in qids],
           "gold": [sorted(pos[d] for d in gold[q]) for q in qids]}, open("scifact.json", "w"), ensure_ascii=False)
random.seed(0); val = load_dataset("KorQuAD/squad_kor_v1")["validation"]
docs = sorted({r["context"] for r in val}); pidx = {p: i for i, p in enumerate(docs)}
pairs = random.sample([(r["question"], pidx[r["context"]]) for r in val], 300)
json.dump({"docs": docs, "qs": [p[0] for p in pairs], "gold": [[p[1]] for p in pairs]}, open("korquad.json", "w"), ensure_ascii=False)
for n in ["scifact", "korquad"]:
    d = json.load(open(f"{n}.json")); print(n, len(d["docs"]), len(d["qs"]), sum(map(len, d["gold"])))
```

`runtimes.py`는 런타임 하나를 맡아 재고, 마지막에 `compare`로 저장해 둔 질의별 값을 기준 줄과 짝짓습니다.

```python
import time; T0 = time.perf_counter()
import sys, json, random, resource, numpy as np
CORPUS, RT, MODEL = sys.argv[1], sys.argv[2], sys.argv[3]
d = json.load(open(f"{CORPUS}.json")); docs, qs, gold = d["docs"], d["qs"], d["gold"]
QP, DP = ("query: ", "passage: ") if "e5" in MODEL else ("", "")
mb = lambda kb: kb / 1024
if RT == "compare":  # python3 runtimes.py <corpus> compare <기준 태그> <태그>...
    ref = np.load(f"{CORPUS}__{MODEL}.npy"); rtop = np.load(f"{CORPUS}__{MODEL}_top.npy")
    BS = np.random.default_rng(0).integers(0, len(qs), size=(1000, len(qs)))
    for t in sys.argv[4:]:
        x, top = np.load(f"{CORPUS}__{t}.npy"), np.load(f"{CORPUS}__{t}_top.npy"); dd = x[0] - ref[0]
        lo, hi = np.percentile(dd[BS].mean(1), [2.5, 97.5]); same = np.mean([len(set(a) & set(b)) / 10 for a, b in zip(top, rtop)])
        print(f"{CORPUS} {t:<46} nDCG@10 {dd.mean():+.4f} [{lo:+.4f}, {hi:+.4f}] R@1 {(x[1] - ref[1]).mean():+.4f} top10 overlap={same:.3f}")
    sys.exit()
if RT == "st":
    import torch; torch.set_num_threads(4)
    from sentence_transformers import SentenceTransformer
    T1 = time.perf_counter(); m = SentenceTransformer(MODEL)
    enc = lambda xs: m.encode(xs, batch_size=8, show_progress_bar=False)
elif RT.startswith("fastembed"):
    from fastembed import TextEmbedding
    if "e5-small" in MODEL:
        from fastembed.common.model_description import PoolingType, ModelSource
        TextEmbedding.add_custom_model(model=MODEL, pooling=PoolingType.MEAN, normalization=True,
                                       sources=ModelSource(hf=MODEL), dim=384, model_file="onnx/model.onnx")
    T1 = time.perf_counter(); m = TextEmbedding(MODEL, threads=4)
    raw = lambda xs: np.array(list(m.embed(xs, batch_size=8)))
    def enc(xs):  # fastembed+sort: 길이순으로 묶어 넣고 원래 순서로 되돌린다
        if RT == "fastembed": return raw(xs)
        o = np.argsort([len(x) for x in xs], kind="stable"); out = np.empty((len(xs), 384), np.float32)
        out[o] = raw([xs[i] for i in o]); return out
else:
    from model2vec import StaticModel
    T1 = time.perf_counter(); m = StaticModel.from_pretrained(MODEL)
    enc = lambda xs: m.encode(xs)
first = enc([DP + docs[0]]); T2 = time.perf_counter()
sample = random.Random(0).sample([DP + x for x in docs], 256); sp = []
for _ in range(3):
    t = time.perf_counter(); enc(sample); sp.append(256 / (time.perf_counter() - t))
norm = lambda x: x / np.linalg.norm(x, axis=1, keepdims=True)
t = time.perf_counter(); D = norm(enc([DP + x for x in docs])); Q = norm(enc([QP + q for q in qs])); full = time.perf_counter() - t
top = np.argsort(-(Q @ D.T), axis=1)[:, :10]
DISC = 1.0 / np.log2(np.arange(2, 12))
nd = np.array([sum(DISC[j] for j, x in enumerate(r) if x in g) / DISC[:min(len(g), 10)].sum() for r, g in zip(top, gold)])
r1 = np.array([r[0] in g for r, g in zip(top, gold)], float)
tag = f"{CORPUS}__{RT}__{MODEL.split('/')[-1]}"; np.save(tag + ".npy", np.stack([nd, r1])); np.save(tag + "_top.npy", top)
print(f"{CORPUS} {RT:<9} {MODEL.split('/')[-1]:<38} dim={D.shape[1]:4} import={T1 - T0:4.1f}s first={T2 - T0:4.1f}s "
      f"peak_rss={mb(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss):5.0f}MB docs/s={np.mean(sp):7.1f} "
      f"[{min(sp):.1f}-{max(sp):.1f}] full={full:5.1f}s nDCG@10={nd.mean():.4f} R@1={r1.mean():.4f}")
```

`import`는 스크립트 첫 줄부터 런타임 라이브러리를 다 불러올 때까지, `first`는 첫 벡터가 나올 때까지입니다. 실행은 이렇습니다.

```bash
v_data/bin/python prep.py
S=sentence-transformers/all-MiniLM-L6-v2; E=intfloat/multilingual-e5-small
v_st/bin/python runtimes.py scifact st $S
v_fe/bin/python runtimes.py scifact fastembed $S
v_fe/bin/python runtimes.py scifact fastembed+sort $S
v_m2v/bin/python runtimes.py scifact m2v minishlab/potion-base-8M
v_m2v/bin/python runtimes.py scifact m2v minishlab/potion-retrieval-32M
v_st/bin/python runtimes.py korquad st $E
v_fe/bin/python runtimes.py korquad fastembed $E
v_fe/bin/python runtimes.py korquad fastembed+sort $E
v_m2v/bin/python runtimes.py korquad m2v minishlab/potion-multilingual-128M
v_m2v/bin/python runtimes.py scifact compare st__all-MiniLM-L6-v2 fastembed__all-MiniLM-L6-v2 \
  fastembed+sort__all-MiniLM-L6-v2 m2v__potion-base-8M m2v__potion-retrieval-32M
v_m2v/bin/python runtimes.py korquad compare st__multilingual-e5-small fastembed__multilingual-e5-small \
  fastembed+sort__multilingual-e5-small m2v__potion-multilingual-128M
```

### 실제 출력

경고 줄(`Warning: You are sending unauthenticated requests …`)과 가중치 로딩 진행 막대는 걷어 냈습니다. 나머지는 패키지를 새로 깐 빈 가상환경 넷에서 돌린 그대로입니다.

```
scifact 5183 300 339
korquad 960 300 300
scifact st        all-MiniLM-L6-v2                       dim= 384 import=10.7s first=11.5s peak_rss= 1014MB docs/s=   48.8 [48.6-49.0] full=105.5s nDCG@10=0.6451 R@1=0.5033
scifact fastembed all-MiniLM-L6-v2                       dim= 384 import= 1.1s first= 1.4s peak_rss=  355MB docs/s=   45.7 [45.0-46.1] full=109.0s nDCG@10=0.6451 R@1=0.5033
scifact fastembed+sort all-MiniLM-L6-v2                       dim= 384 import= 0.4s first= 0.6s peak_rss=  380MB docs/s=   52.6 [50.3-54.8] full=103.5s nDCG@10=0.6451 R@1=0.5033
scifact m2v       potion-base-8M                         dim= 256 import= 0.3s first= 1.5s peak_rss=  166MB docs/s=85761.5 [64630.6-101478.4] full=  0.1s nDCG@10=0.5064 R@1=0.3767
scifact m2v       potion-retrieval-32M                   dim= 512 import= 0.1s first= 1.3s peak_rss=  380MB docs/s=61635.3 [51555.4-70240.4] full=  0.1s nDCG@10=0.6331 R@1=0.4900
korquad st        multilingual-e5-small                  dim= 384 import= 4.6s first= 8.5s peak_rss= 1737MB docs/s=   18.5 [18.2-19.0] full= 53.5s nDCG@10=0.8877 R@1=0.7900
korquad fastembed multilingual-e5-small                  dim= 384 import= 0.3s first= 2.0s peak_rss= 1358MB docs/s=   10.7 [10.0-11.0] full= 88.0s nDCG@10=0.8877 R@1=0.7900
korquad fastembed+sort multilingual-e5-small                  dim= 384 import= 0.4s first= 2.1s peak_rss= 1388MB docs/s=   18.5 [18.0-19.3] full= 52.3s nDCG@10=0.8877 R@1=0.7900
korquad m2v       potion-multilingual-128M               dim= 256 import= 0.1s first=10.4s peak_rss= 2373MB docs/s=11031.3 [10532.0-11444.5] full=  0.1s nDCG@10=0.6859 R@1=0.5100
scifact fastembed__all-MiniLM-L6-v2                    nDCG@10 +0.0000 [+0.0000, +0.0000] R@1 +0.0000 top10 overlap=1.000
scifact fastembed+sort__all-MiniLM-L6-v2               nDCG@10 +0.0000 [+0.0000, +0.0000] R@1 +0.0000 top10 overlap=1.000
scifact m2v__potion-base-8M                            nDCG@10 -0.1387 [-0.1793, -0.0934] R@1 -0.1267 top10 overlap=0.308
scifact m2v__potion-retrieval-32M                      nDCG@10 -0.0120 [-0.0486, +0.0232] R@1 -0.0133 top10 overlap=0.389
korquad fastembed__multilingual-e5-small               nDCG@10 +0.0000 [+0.0000, +0.0000] R@1 +0.0000 top10 overlap=1.000
korquad fastembed+sort__multilingual-e5-small          nDCG@10 +0.0000 [+0.0000, +0.0000] R@1 +0.0000 top10 overlap=1.000
korquad m2v__potion-multilingual-128M                  nDCG@10 -0.2018 [-0.2437, -0.1623] R@1 -0.2800 top10 overlap=0.370
```

첫 줄 둘의 nDCG@10 0.6451과 0.8877이 실험대와 앞 글의 값과 소수점 넷째 자리까지 같습니다. 같은 아홉 줄을 이 출력 전에 두 번 더 돌렸습니다(모델 파일을 처음 받은 실행과 그다음 실행). 품질과 상위 10편은 세 실행이 글자 하나까지 같았고, 처리량·메모리·시간은 아래 표에 세 실행의 범위로 적습니다. 세 번째 실행인 위 출력의 sentence-transformers scifact 줄은 `import`가 10.7초인데, 새 가상환경에서 torch를 처음 불러와 파일 캐시가 비어 있던 몫입니다. 앞의 두 실행에서는 4.1~4.7초였습니다.

## 설치와 첫 벡터

### 설치 크기

빈 가상환경에 재현 블록의 `pip install` 한 줄씩을 깔고 바로 쟀습니다.

```bash
du -sm v_st/lib/python3.11/site-packages v_fe/lib/python3.11/site-packages v_m2v/lib/python3.11/site-packages
v_fe/bin/python -c "import torch"
```

```
5599	v_st/lib/python3.11/site-packages
219	v_fe/lib/python3.11/site-packages
134	v_m2v/lib/python3.11/site-packages
ModuleNotFoundError: No module named 'torch'
```

model2vec 가상환경도 `import torch`가 같은 오류로 죽습니다. 두 패키지 모두 torch 없이 깔리고 돕니다.

| 런타임 | 설치 크기 | sentence-transformers 대비 | 큰 덩어리 |
| --- | --- | --- | --- |
| sentence-transformers | 5,599MB | 1 | nvidia 3,055MB · torch 1,120MB · triton 996MB |
| fastembed | 219MB | 1/25.6 | onnxruntime 74MB · numpy 61MB |
| model2vec | 134MB | 1/41.8 | numpy 59MB · tokenizers 12MB · model2vec-rs 11MB |

sentence-transformers 쪽의 5.6GB 가운데 4GB가 GPU 라이브러리(nvidia·triton)입니다. 이 컨테이너에서 CPU 전용 PyTorch 휠을 받는 `download.pytorch.org`가 막혀(목록 페이지는 열리지만 휠 파일 요청이 `Tunnel connection failed: 403`) PyPI의 기본 휠을 받았기 때문입니다. CPU 휠을 받을 수 있는 곳이면 그 4GB는 빠지지만, torch 자체 1.1GB와 transformers·scipy가 남아 fastembed와의 차이는 여전히 한 자릿수 배를 넘습니다. 그 CPU 휠 경로는 이 컨테이너에서 재지 못했습니다.

설치 시간은 fastembed 6초, model2vec 3초, sentence-transformers 57초였는데 pip 캐시가 찬 상태라 내려받기 시간이 빠져 있습니다. 앞 글에서 처음 받을 때 30분을 넘긴 것처럼 이 값은 네트워크가 정하므로 결론에는 크기만 씁니다.

모델 파일은 런타임마다 다른 것을 받습니다. `model_info`로 읽은 크기는 이렇습니다.

| 런타임 | 받는 파일 | 크기 |
| --- | --- | --- |
| st · MiniLM | `model.safetensors` | 90.9MB |
| fastembed · MiniLM | `Qdrant/all-MiniLM-L6-v2-onnx`의 `model.onnx` | 90.4MB |
| st · e5-small | `model.safetensors` | 470.6MB |
| fastembed · e5-small | 같은 저장소의 `onnx/model.onnx` | 470.3MB |
| potion-base-8M | `model.safetensors` | 30.2MB |
| potion-retrieval-32M | `model.safetensors` | 129.2MB |
| potion-multilingual-128M | `model.safetensors` | 512.4MB |

같은 모델이면 형식이 달라도 크기가 같습니다. 정적 임베딩은 영어판이 MiniLM의 3분의 1에서 1.4배이고, 다국어판은 e5-small보다 큽니다. 표의 모양을 읽어 보면 까닭이 보입니다.

```python
from model2vec import StaticModel
for r in ["minishlab/potion-base-8M", "minishlab/potion-retrieval-32M", "minishlab/potion-multilingual-128M"]:
    m = StaticModel.from_pretrained(r); print(r, m.embedding.shape, m.tokenizer.get_vocab_size())
```

```
minishlab/potion-base-8M (29528, 256) 29528
minishlab/potion-retrieval-32M (63091, 512) 63091
minishlab/potion-multilingual-128M (500353, 256) 500353
```

행 수가 어휘 크기이고 열 수가 벡터 차원이라, 두 수를 곱하면 이름의 숫자(8M·32M·128M)가 나옵니다. 다국어판은 어휘가 50만 토큰이라 같은 256차원이어도 표가 영어판의 17배입니다.

### 첫 벡터까지

| 런타임 · 모델 | 첫 벡터 시간(세 실행) |
| --- | --- |
| st · MiniLM | 5.0~11.5초 |
| fastembed · MiniLM | 0.6~4.5초 |
| potion-base-8M · potion-retrieval-32M | 0.9~1.5초 |
| st · e5-small | 8.0~8.5초 |
| fastembed · e5-small | 2.0~2.1초 |
| potion-multilingual-128M | 9.3~10.4초 |

sentence-transformers의 몫은 대부분 torch를 불러오는 시간입니다. `import`만으로 4.1~10.7초였고 fastembed는 0.3~1.1초였습니다. fastembed의 MiniLM 4.5초는 모델 파일을 처음 받은 실행이라 내려받기가 들어 있습니다. 요청마다 프로세스를 새로 띄우는 자리라면 fastembed가 한 자릿수 초를 덜어 줍니다.

예외가 하나 있습니다. `potion-multilingual-128M`은 import가 0.1초인데 첫 벡터가 9~10초였고, 이 표에서 가장 느렸습니다. 불러오기가 아니라 512MB 표와 50만 토큰짜리 토크나이저를 읽는 데 그 시간이 들었습니다. 정적 임베딩이 가볍다는 말은 계산에 대한 말이지 모델을 올리는 일에 대한 말이 아닙니다.

## 처리량과 메모리

### 길이순 정렬

처리량은 같은 실행 안의 sentence-transformers 줄로 나눈 배수로 봅니다. 세 실행의 범위입니다.

| 런타임 | scifact(MiniLM) | KorQuAD(e5-small) |
| --- | --- | --- |
| st | 46.7~50.7문서/초 · 1 | 18.5~20.6문서/초 · 1 |
| fastembed | 0.94~1.03배 | 0.56~0.58배 |
| fastembed+sort | 1.08~1.11배 | 0.93~1.00배 |
| model2vec | 1,263~2,110배 | 468~616배 |

fastembed를 그대로 쓰면 영어에서는 거의 같았는데 한국어에서는 절반 남짓이었습니다. 길이순으로 줄 세워 넣자 한국어도 0.93~1.00배로 올라왔습니다. 두 코퍼스가 갈린 까닭은 재지 않았지만, 문서 길이 분포를 의심할 만합니다. MiniLM은 256토큰에서 자르므로 긴 초록이 전부 같은 길이로 잘리고, e5는 512토큰까지 읽어 길이가 제각각인 KorQuAD 문단을 섞어 묶으면 짧은 문단이 긴 문단 길이만큼 채워진 채 계산됩니다.

이 차이를 처음 찾을 때 배치 크기도 함께 흔들어 봤습니다. `korquad.json`이 있는 자리에서 fastembed 가상환경으로 돌립니다.

```python
import json, random, time, numpy as np
from fastembed import TextEmbedding
from fastembed.common.model_description import PoolingType, ModelSource
M = "intfloat/multilingual-e5-small"
TextEmbedding.add_custom_model(model=M, pooling=PoolingType.MEAN, normalization=True, sources=ModelSource(hf=M), dim=384, model_file="onnx/model.onnx")
m = TextEmbedding(M, threads=4)
docs = json.load(open("korquad.json"))["docs"]
s = random.Random(0).sample(["passage: " + x for x in docs], 256)
for name, xs in [("as-is", s), ("len-sorted", sorted(s, key=len))]:
    for bs in [8, 32]:
        t = time.perf_counter(); list(m.embed(xs, batch_size=bs)); print(name, bs, f"{256 / (time.perf_counter() - t):.1f} docs/s")
```

```
as-is 8 10.3 docs/s
as-is 32 8.1 docs/s
len-sorted 8 16.3 docs/s
len-sorted 32 14.8 docs/s
```

정렬이 배치 8에서 1.58배, 배치 32에서 1.83배를 벌었습니다(처음 돌렸을 때는 1.72·1.82배). 정렬하지 않은 채 배치를 키우면 오히려 느려져서, 본 측정은 배치 8로 했습니다. 한 번씩만 잰 값이라 배수는 위 표의 세 실행 쪽을 근거로 씁니다.

model2vec의 배수는 표에서 가장 크게 흔들렸습니다. 문서 256개를 인코딩하는 데 3~23밀리초가 걸리는 일이라 운영체제가 한 번 끼어들기만 해도 값이 움직입니다. 코퍼스 전체(5,183편과 질의 300개)도 0.1초 안에 끝났습니다. 그래서 결론에는 「1,000배 안팎, 적어도 468배」로만 씁니다.

### 상주 메모리

| 런타임 · 모델 | 최고 상주 메모리(세 실행) | st 대비 |
| --- | --- | --- |
| st · MiniLM | 1,014~1,065MB | 1 |
| fastembed · MiniLM | 355~398MB | 0.35~0.37배 |
| potion-base-8M | 163~166MB | 0.15~0.16배 |
| potion-retrieval-32M | 380~382MB | 0.36~0.37배 |
| st · e5-small | 1,737~1,781MB | 1 |
| fastembed · e5-small | 1,358~1,391MB | 0.76~0.80배 |
| potion-multilingual-128M | 2,373~2,375MB | 1.33~1.37배 |

MiniLM에서 fastembed는 sentence-transformers의 3분의 1을 먹었습니다. 그 차이의 대부분은 torch를 올리는 몫이라, 모델이 커지면 비율이 줄어듭니다. e5-small에서는 0.76~0.80배였습니다.

`potion-multilingual-128M`은 여기서도 예외입니다. 계산은 가장 가벼운데 메모리는 표에서 가장 많이 먹었습니다. 2.4GB는 512MB 파일의 네 배가 넘는데, 이 실험은 그 몫이 표를 읽으며 생긴 사본인지 토크나이저인지 가르지 않았습니다. 확인한 것은 이 모델을 올린 프로세스가 e5-small을 torch로 돌린 프로세스보다 메모리를 더 먹는다는 것까지입니다.

## 품질

### 같은 모델

| 비교 | scifact nDCG@10 | KorQuAD nDCG@10 | 상위 10편 일치율 |
| --- | --- | --- | --- |
| fastembed − st | +0.00%p | +0.00%p | 1.000 · 1.000 |
| fastembed+sort − st | +0.00%p | +0.00%p | 1.000 · 1.000 |

fastembed는 두 모델 모두에서 sentence-transformers와 순위가 한 칸도 다르지 않았습니다. 앞 글에서 ONNX Runtime fp32가 PyTorch와 완전히 같았던 것과 같은 결과입니다. 정렬해서 넣은 줄도 같습니다. 정렬은 배치를 어떻게 묶느냐만 바꾸고, 한 문장의 벡터는 같은 배치의 다른 문장과 무관하게 계산되기 때문입니다. 그러니 이미 sentence-transformers로 만든 색인을 두고 질의 쪽만 fastembed로 바꿔도 결과가 어제와 같습니다.

### 정적 임베딩

| 비교 | nDCG@10 차이 · 95% 구간 | R@1 차이 | 상위 10편 일치율 |
| --- | --- | --- | --- |
| potion-base-8M − MiniLM(scifact) | −13.87%p [−17.93, −9.34] | −12.67%p | 0.308 |
| potion-retrieval-32M − MiniLM(scifact) | −1.20%p [−4.86, +2.32] | −1.33%p | 0.389 |
| potion-multilingual-128M − e5-small(KorQuAD) | −20.18%p [−24.37, −16.23] | −28.00%p | 0.370 |

영어에서는 어느 potion을 고르느냐가 결과를 갈랐습니다. 일반판 `potion-base-8M`은 13.87%p를 잃었지만, 검색용으로 따로 학습한 `potion-retrieval-32M`은 −1.20%p에 구간이 0을 품어 MiniLM과 구별되지 않았습니다. 상위 10편은 39%만 겹쳤으니 다른 문서를 가져오면서 정답을 맞히는 양이 비슷했던 것입니다. 이미 MiniLM으로 만든 색인과는 벡터 공간이 다르므로 섞어 쓸 수 없고, 옮겨 가려면 색인을 통째로 다시 만들어야 합니다.

한국어에서는 무너졌습니다. `potion-multilingual-128M`은 nDCG@10을 20.18%p, R@1을 28.00%p 잃었습니다. 질문 100개 중 28개가 1위에서 정답을 놓친다는 뜻입니다. KorQuAD 질문은 문단과 같은 낱말을 다른 순서·다른 조사로 쓰는 일이 많은데, 토큰 벡터를 평균하는 방식은 순서와 문맥을 버리므로 그 자리에서 약할 것이라고 짐작할 수는 있습니다. 다만 이 실험은 한국어 탓과 다국어판 탓을 가르지 못합니다. 영어 다국어판이나 한국어 전용 정적 모델을 재지 않았기 때문입니다.

## 결정 규칙

### 세 규칙

1. 같은 모델을 torch 없이 돌려야 하면 fastembed를 쓰고, 문서를 길이순으로 정렬해서 넣는다. 품질 손실 0%p(상위 10편 일치율 1.000)에 설치 크기가 1/25.6, 메모리가 0.35~0.80배, 첫 벡터가 한 자릿수 초 빠릅니다. 정렬을 안 하면 한국어 처리량이 0.56~0.58배로 떨어지고, 정렬하면 0.93~1.11배입니다. 모델이 목록에 없으면 `add_custom_model`로 저장소의 `onnx/model.onnx`를 등록합니다.
2. 영어 검색에서 nDCG@10 1.2%p(구간 −4.86~+2.32%p)를 받아들일 수 있으면 `potion-retrieval-32M`을 쓴다. 처리량 1,263배 이상, 설치 134MB, 메모리 0.36배를 삽니다. 일반판 `potion-base-8M`은 13.87%p를 잃으므로 검색에 쓰지 않습니다.
3. 한국어에는 정적 임베딩을 쓰지 않는다. `potion-multilingual-128M`은 nDCG@10 20.18%p를 잃었고, 그 대가로 산 것도 처리량뿐입니다. 메모리는 e5-small의 1.33~1.37배, 첫 벡터는 9~10초로 오히려 무거웠습니다.

### 꺾이는 지점

런타임을 바꾸는 데까지는 공짜이고, 모델을 정적 임베딩으로 바꾸는 데서 언어가 갈립니다. 같은 모델을 fastembed로 돌리면 품질 0%p에 설치가 25분의 1이 되고, 속도는 길이순으로 넣어야 제자리입니다. 정적 임베딩은 영어에서 −1.20%p로 1,000배 넘는 처리량을 샀지만, 한국어에서는 −20.18%p를 내고도 메모리까지 더 먹었습니다.

## 한계와 측정 환경

### 한계

- 모델이 언어마다 하나이고, 모델과 언어가 함께 바뀝니다. 한국어의 −20.18%p가 정적 임베딩 방식 때문인지 다국어판 하나의 성질인지는 이 실험으로 가를 수 없습니다.
- fastembed는 기본 설정 그대로입니다. `parallel` 인자로 프로세스를 여럿 띄우는 경로와 fastembed가 제공하는 양자화 모델은 재지 않았습니다. sentence-transformers 쪽도 앞 글의 OpenVINO·int8 경로를 여기서는 쓰지 않았습니다.
- CPU 전용 PyTorch 휠을 받지 못해 sentence-transformers의 설치 크기에 GPU 라이브러리 4GB가 들어 있습니다. CPU 휠이면 그 칸이 작아지지만 이 컨테이너에서 재지 못했습니다.
- model2vec의 처리량은 밀리초 아래의 일이라 실행마다 크게 흔들렸습니다(468~616배, 1,263~2,110배). 배수의 자릿수만 근거로 씁니다.
- `potion-multilingual-128M`의 메모리 2.4GB가 무엇의 몫인지는 나누지 않았습니다.
- 처리량은 문서 256개 표본, 배치 8·4스레드 한 조건입니다. 질의 300개라 정적 임베딩 비교의 95% 구간 반폭이 3.6~4.3%p이고, 그보다 작은 차이는 이 실험으로 말할 수 없습니다.

### 측정 환경

- OS: Ubuntu 24.04.5 LTS(리눅스 컨테이너), 커널 6.18
- CPU: Intel Xeon @ 2.10GHz, vCPU 4개(AVX-512 VNNI·AMX 지원)
- Python 3.11.18
- sentence-transformers 가상환경: torch 2.15.0(PyPI 기본 휠, `+cu132`), sentence-transformers 6.3.0, transformers 5.24.1, tokenizers 0.23.3, numpy 2.4.6
- fastembed 가상환경: fastembed 0.9.1, onnxruntime 1.32.0, tokenizers 0.23.3, huggingface_hub 1.33.0, numpy 2.4.6
- model2vec 가상환경: model2vec 0.11.0, model2vec-rs 0.5.1, tokenizers 0.23.3, numpy 2.4.6
- 데이터 가상환경: datasets 5.2.0
- 모델 리비전: `sentence-transformers/all-MiniLM-L6-v2` `1110a243`, `Qdrant/all-MiniLM-L6-v2-onnx` `d1395466`, `intfloat/multilingual-e5-small` `614241f6`, `minishlab/potion-base-8M` `bf8b0566`, `minishlab/potion-retrieval-32M` `6fc8051f`, `minishlab/potion-multilingual-128M` `73908c34`
- 측정일: 2026-12-01(KST). 아홉 줄 한 벌의 실행 시간 합이 약 12분이고, 같은 벌을 세 번 돌렸습니다.

절대값은 이 기계의 값입니다. 결론은 sentence-transformers 대비 배수, 설치 크기 비, 품질 차이로만 냈습니다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [토크나이저 속도 실측: 같은 한국어를 자르는 데 몇 배가 갈리는가 — 33배가 갈렸지만 병목은 아니었고, 먼저 갈린 것은 토큰 열이었다](/articles/bench-tokenizer-throughput)

**다음 글:** [재순위 API와 CPU 자체 호스팅의 손익분기 — 처리량이 아니라 월 질의 수가 갈랐고, 요청당 요금이면 월 5만~13만 건이 경계였다](/articles/cost-rerank-api-vs-cpu)
