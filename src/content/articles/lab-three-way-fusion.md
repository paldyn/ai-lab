---
title: "검색기 셋을 합치면 둘보다 나은가: 학습한 희소 벡터의 몫은 0이었고, 문자 2-gram을 넣자 R@1이 0.55%p 올랐다"
description: "KorQuAD에서 BM25와 임베딩에 셋째 검색기를 더해 RRF 가중치 66조합을 훑었다. 다국어 희소 모델은 가장 좋은 가중치가 0이었고 2%만 섞어도 손해였다. 같은 자리에 문자 2-gram BM25를 넣자 R@1이 가장 나은 둘보다 0.55%p 올랐다."
author: "PALDYN Team"
pubDate: "2026-12-29"
category: "lab-notes"
level: "중급"
tags: ["RRF", "하이브리드검색", "희소검색", "BM25", "임베딩검색", "KorQuAD"]
featured: false
draft: false
---

[지난 글](/articles/lab-rerank-score-abstention)은 임베딩 점수와 재순위 점수를 반반 섞었더니 좋은 쪽 하나만 쓰는 것보다 나빠지는 것을 봤습니다. 이번에는 점수가 아니라 검색기를 섞습니다. 그리고 둘이 아니라 셋입니다.

[RRF의 k를 흔들어 보기](/articles/lab-hybrid-rrf-sweep)는 KorQuAD에서 형태소 BM25와 임베딩을 합쳐, BM25에 0.9를 주면 R@1이 BM25 하나보다 0.92%p 오른다는 것을 쟀습니다. 한계 절의 첫 줄은 「팔이 둘뿐이다」였습니다. 거기서 한 걸음 더 가면 낱말을 세는 검색, 뜻을 보는 검색, 그리고 언어 모델이 낱말의 무게를 정해 주는 학습한 희소 검색까지 셋을 함께 쓰는 구성이 됩니다. 그 셋째가 정말 버는지를 잽니다.

결과를 먼저 적습니다. 셋째로 넣은 다국어 희소 모델은 아무것도 벌지 못했습니다. 가중치를 질의 절반에서 고르게 하자 R@1 기준으로 마흔 번 모두 희소 모델에 0을 줬고, 억지로 2%만 섞어도 R@1이 구간 밖으로 내려갔습니다. 같은 자리에 문자 2-gram BM25를 넣자 이야기가 달라졌습니다. 가장 나은 두 팔 조합보다 R@1이 0.55%p 높았습니다. 셋째가 버는지는 방식이 새로운지가 아니라 그 검색기가 이 코퍼스에서 혼자 얼마나 맞히는지로 갈렸습니다.

검색 방식의 갈래와 융합의 개념은 [검색 전략](/articles/rag-retrieval-strategies)이 맡습니다.

## 실험 설계

### 팔 넷

합칠 검색기 하나하나를 **팔**이라 부르겠습니다. 코퍼스는 [CPU만으로 세우는 검색 실험대](/articles/lab-retrieval-testbed)의 KorQuAD 그대로이고, 문단 960개에 질의 5,774개, 정답 문단은 질의마다 하나입니다. 앞의 둘은 늘 들어가고, 뒤의 둘은 셋째 자리에 번갈아 들어갑니다.

- 형태소 BM25: kiwipiepy로 자른 형태소를 `bm25s` 기본값(k1=1.5, b=0.75)으로 셉니다.
- 임베딩: `multilingual-e5-small`에 `query: `와 `passage: `를 붙인 코사인입니다.
- 학습한 희소 벡터: `opensearch-project/opensearch-neural-sparse-encoding-multilingual-v1`입니다. **학습한 희소 벡터**는 언어 모델이 문단을 읽고 어휘 사전의 어느 토큰에 얼마의 무게를 둘지 정한 것으로, 대부분이 0이라 역색인에 들어갑니다. 원리와 영어에서의 성적은 [SPLADE 축소 재현](/articles/paper-splade-learned-sparse)이 맡습니다. 이 모델은 질의 쪽에서 모델을 돌리지 않습니다. 질의를 토큰으로 자른 뒤 토큰마다 정해 둔 가중치를 표에서 찾기만 합니다. 모델 카드의 언어 목록에 한국어가 있습니다.
- 문자 2-gram BM25: 두 글자씩 겹쳐 자른 것을 같은 BM25로 셉니다. 계획에서는 희소 모델이 5분 안에 안 돌 때의 대타였는데, 둘 다 넣어 셋째의 종류를 견주는 대조군으로 썼습니다.

### 가중치 격자

합치는 방법은 **RRF**입니다. 점수 대신 순위의 역수를 더하는 방식이고, 문단이 받는 점수는 팔마다 $$w_i / (60 + r_i)$$를 더한 값입니다. $$r_i$$는 그 팔에서의 순위, $$w_i$$는 그 팔의 몫이며 후보는 팔마다 100개까지입니다. 상수 60은 앞서 k를 흔든 글에서 건드릴 이유가 없다고 나온 값입니다.

팔이 셋이면 몫 셋의 합이 1이 되도록 0.1 간격으로 나누는 방법이 66가지입니다. 삼각형 하나를 촘촘한 격자로 채운 모양이고, 어느 한 팔의 몫이 0인 변 위의 점은 두 팔 조합, 꼭짓점은 팔 하나만 쓴 것입니다. 그래서 이 격자 하나에 「둘」과 「셋」이 함께 들어 있습니다.

### 판정

66가지 중 가장 좋은 것을 고르고 같은 질의로 점수를 매기면 고를 것이 많은 쪽이 늘 이깁니다. 세 팔의 격자는 두 팔의 격자를 통째로 품고 있으므로 질 수가 없습니다. 그래서 질의를 반으로 갈라 한쪽에서 고르고 다른 쪽에서 잰 뒤, 두 쪽의 역할을 바꿔 한 번 더 합니다. 이 가르기를 스무 번 되풀이하므로 고르는 일은 마흔 번입니다.

- 둘: 변 위의 점 가운데 가장 나은 것. 어느 두 팔인지도 그때 고릅니다.
- 셋: 66가지 전부에서 가장 나은 것. 셋째가 쓸모없으면 몫 0을 고를 자유가 있습니다.

판정은 처음 보는 질의에서 「셋」이 「둘」보다 높은가입니다. 같은 질의에서 두 결과를 빼 짝을 짓고, 질의를 2,000번 다시 뽑은 95% 구간이 0을 넘으면 벌었다고 적습니다.

## 재현과 출력

### 점수 만들기

```bash
pip install torch sentence-transformers datasets numpy bm25s kiwipiepy
python3 base.py
python3 sparse.py
python3 fuse.py
```

`base.py`는 BM25 둘과 임베딩의 점수를 만듭니다.

```python
import time, numpy as np, torch, bm25s
from datasets import load_dataset
from kiwipiepy import Kiwi
from sentence_transformers import SentenceTransformer
torch.manual_seed(0); torch.set_num_threads(4); t0 = time.perf_counter()
val = load_dataset("KorQuAD/squad_kor_v1")["validation"]; qs = val["question"]
paras = sorted(set(val["context"])); pidx = {p: i for i, p in enumerate(paras)}
gold = np.array([pidx[c] for c in val["context"]]); out = {}
kiwi = Kiwi()
TOK = {"bm25": lambda ts: [[x.form for x in s] for s in kiwi.tokenize(ts)],
       "char2": lambda ts: [[t[i:i + 2] for i in range(len(t) - 1)] for t in ts]}
for name, fn in TOK.items():
    dt = fn(paras); vocab = {w: i for i, w in enumerate(sorted({w for d in dt for w in d}))}
    idx = bm25s.BM25(); idx.index(bm25s.tokenization.Tokenized([[vocab[w] for w in d] for d in dt], vocab), show_progress=False)
    out[name] = np.stack([idx.get_scores_from_ids([vocab[w] for w in q if w in vocab]) for q in fn(list(qs))])
m = SentenceTransformer("intfloat/multilingual-e5-small", device="cpu"); t = time.perf_counter()
P = m.encode(["passage: " + p for p in paras], batch_size=32, normalize_embeddings=True); td = time.perf_counter() - t
Q = m.encode(["query: " + q for q in qs], batch_size=64, normalize_embeddings=True); out["dense"] = Q @ P.T
np.savez("base.npz", gold=gold, **out)
print(f"paragraphs={len(paras)} queries={len(qs)} dense paragraphs {td:.0f}s elapsed {time.perf_counter() - t0:.0f}s")
```

`sparse.py`는 희소 모델의 점수를 만들고, 구현이 맞는지 모델 카드의 예제로 확인합니다.

```python
import time, numpy as np, torch
from datasets import load_dataset
from sentence_transformers import SparseEncoder
torch.manual_seed(0); torch.set_num_threads(4); t0 = time.perf_counter()
val = load_dataset("KorQuAD/squad_kor_v1")["validation"]; paras = sorted(set(val["context"]))
m = SparseEncoder("opensearch-project/opensearch-neural-sparse-encoding-multilingual-v1", device="cpu", model_kwargs={"dtype": "bfloat16"})
tok = m.tokenizer; n = np.array([len(x) for x in tok(paras)["input_ids"]])
print(f"tokens per paragraph: median={np.median(n):.0f} max={n.max()} over 512: {(n > 512).mean():.4f}")
print("tokens:", tok.tokenize(val[0]["question"])[:12])
t = time.perf_counter(); D = m.encode_document(paras, batch_size=4).to_dense().float(); td = time.perf_counter() - t
Q = m.encode_query(list(val["question"])).to_dense().float()
nd, nq = (D > 0).sum(1).float(), (Q > 0).sum(1).float()
print(f"paragraph encode {td:.0f}s  nonzero per paragraph={nd.mean():.0f} per query={nq.mean():.1f}")
S = (Q @ D.T).numpy(); np.save("sparse.npy", S)
gold = np.array([paras.index(c) for c in val["context"]]); hit, cut = S.argmax(1) == gold, n[gold] > 512
print(f"R@1 gold paragraph cut at 512: {hit[cut].mean():.4f} ({cut.sum()} queries)  not cut: {hit[~cut].mean():.4f} ({(~cut).sum()})")
ex = m.similarity(m.encode_query("What's the weather in ny now?"), m.encode_document("Currently New York is rainy."))
print(f"model card example: {float(ex):.4f} (card says 7.7400)"); print(f"elapsed {time.perf_counter() - t0:.0f}s")
```

```text
paragraphs=960 queries=5774 dense paragraphs 87s elapsed 135s
tokens per paragraph: median=353 max=2226 over 512: 0.1510
tokens: ['이', '##ᆷ', '##종', '##석', '##이', 'ᄋ', '##ᅧ', '##의', '##도', 'ᄂ', '##ᅩᆼ', '##민']
paragraph encode 231s  nonzero per paragraph=179 per query=25.6
R@1 gold paragraph cut at 512: 0.5689 (856 queries)  not cut: 0.6501 (4918)
model card example: 7.7376 (card says 7.7400)
elapsed 242s
```

### 융합과 채점

`fuse.py`:

```python
import numpy as np
z = np.load("base.npz"); gold = z["gold"]; nq = len(gold); qi = np.arange(nq); rng = np.random.default_rng(0)
A = {"bm25": z["bm25"], "dense": z["dense"], "sparse": np.load("sparse.npy"), "char2": z["char2"]}
def pos(s):
    p = np.empty(s.shape, np.int32); p[qi[:, None], np.argsort(-s, 1, kind="stable")] = np.arange(s.shape[1]); return p
P = {k: pos(v) for k, v in A.items()}; RR = {k: np.where(p < 100, 1 / (61 + p), 0) for k, p in P.items()}
def gold_rank(s):   # 동점은 문서 번호가 앞선 쪽이 위 (안정 정렬과 같다)
    g = s[qi, gold][:, None]; return ((s > g) | ((s == g) & (np.arange(s.shape[1]) < gold[:, None]))).sum(1)
W = [(a, b, 10 - a - b) for a in range(11) for b in range(11 - a)]; two = np.array([min(w) == 0 for w in W])
MET = {"R@1": lambda r: (r < 1) * 1., "MRR@10": lambda r: np.where(r < 10, 1 / (r + 1), 0), "R@5": lambda r: (r < 5) * 1.}
print("alone   " + "  ".join(f"{k} " + " ".join(f"{f(P[k][qi, gold]).mean():.4f}" for f in MET.values()) for k in A) + "   (" + " ".join(MET) + ")")
halves = [np.split(rng.permutation(nq), 2) for _ in range(20)]; bs = rng.integers(0, nq, (2000, nq))
ci = lambda d: "[{:+.2f}, {:+.2f}]".format(*np.percentile(100 * d[bs].mean(1), [2.5, 97.5]))
for third in ("sparse", "char2"):
    arms = ("bm25", "dense", third)
    G = np.array([gold_rank(sum(w[i] * RR[a] for i, a in enumerate(arms) if w[i])) for w in W])
    top1 = {a: P[a][qi, gold] == 0 for a in arms}; miss = ~(top1["bm25"] | top1["dense"])
    print(f"\narms={arms}  gold is top-1 in: any of bm25,dense {(top1['bm25'] | top1['dense']).mean():.4f}  any of three {(~miss | top1[third]).mean():.4f}   both miss {miss.sum()}, {third} right in {(miss & top1[third]).sum()}")
    for name, f in MET.items():
        H = f(G); m = H.mean(1); eq = W.index((3, 3, 4))
        for tag, ok in (("two", two), ("three", ~two)):
            b = max(np.where(ok)[0], key=lambda i: m[i]); print(f"  {name:<7}best in sample {tag:<6}{m[b]:.4f} weights {W[b]}", end="")
        print(f"   near-equal (3,3,4) {m[eq]:.4f}")
        held, pick = {"two": np.zeros(nq), "bm25+dense": np.zeros(nq), "all": np.zeros(nq)}, {"two": [], "all": []}; gains = []
        bd = np.array([w[2] == 0 for w in W])
        for a, b in halves:
            g = np.zeros(nq)
            for tune, test in ((a, b), (b, a)):
                mt = H[:, tune].mean(1); c = {t: max(np.where(ok)[0], key=lambda i: mt[i]) for t, ok in (("two", two), ("bm25+dense", bd), ("all", two | True))}
                for t, i in c.items(): held[t][test] += H[i, test] / 20
                for t in pick: pick[t].append(W[c[t]])
                g[test] = H[c["all"], test] - H[c["two"], test]
            gains.append(100 * g.mean())
        d, d2 = held["all"] - held["two"], held["all"] - held["bm25+dense"]; mode = lambda v: max(set(v), key=v.count)
        print(f"         held-out: bm25+dense {held['bm25+dense'].mean():.4f}  best two {held['two'].mean():.4f}  three {held['all'].mean():.4f}   three-two {100 * d.mean():+.2f}%p {ci(d)}  splits {min(gains):+.2f}..{max(gains):+.2f}"
              f"   three-(bm25+dense) {100 * d2.mean():+.2f}%p {ci(d2)}\n         most picked two {mode(pick['two'])} x{pick['two'].count(mode(pick['two']))}/40  three {mode(pick['all'])} x{pick['all'].count(mode(pick['all']))}/40  picked an edge {np.mean([min(w) == 0 for w in pick['all']]):.2f}")
    base = np.array([.9, .1]); r0 = gold_rank(base[0] * RR["bm25"] + base[1] * RR["dense"]); line = []
    for e in (0, .01, .02, .03, .05, .1, .2):
        r = gold_rank((1 - e) * (base[0] * RR["bm25"] + base[1] * RR["dense"]) + e * RR[third]); d = MET["R@1"](r) - MET["R@1"](r0)
        line.append(f"    share {e:.2f}  R@1 {(r < 1).mean():.4f}  {100 * d.mean():+.2f}%p {ci(d)}  gained {(d > 0).sum()} lost {(d < 0).sum()}")
    print(f"  adding {third} to bm25 0.9 + dense 0.1\n" + "\n".join(line))
```

```text
alone   bm25 0.8914 0.9298 0.9766  dense 0.7785 0.8507 0.9409  sparse 0.6380 0.7274 0.8474  char2 0.8961 0.9350 0.9837   (R@1 MRR@10 R@5)

arms=('bm25', 'dense', 'sparse')  gold is top-1 in: any of bm25,dense 0.9363  any of three 0.9461   both miss 368, sparse right in 57
  R@1    best in sample two   0.9020 weights (9, 1, 0)  R@1    best in sample three 0.8767 weights (8, 1, 1)   near-equal (3,3,4) 0.8038
         held-out: bm25+dense 0.9020  best two 0.9020  three 0.9020   three-two +0.00%p [+0.00, +0.00]  splits +0.00..+0.00   three-(bm25+dense) +0.00%p [+0.00, +0.00]
         most picked two (9, 1, 0) x40/40  three (9, 1, 0) x40/40  picked an edge 1.00
  MRR@10 best in sample two   0.9382 weights (9, 1, 0)  MRR@10 best in sample three 0.9235 weights (8, 1, 1)   near-equal (3,3,4) 0.8713
         held-out: bm25+dense 0.9382  best two 0.9382  three 0.9382   three-two +0.00%p [+0.00, +0.00]  splits +0.00..+0.00   three-(bm25+dense) +0.00%p [+0.00, +0.00]
         most picked two (9, 1, 0) x40/40  three (9, 1, 0) x40/40  picked an edge 1.00
  R@5    best in sample two   0.9846 weights (8, 2, 0)  R@5    best in sample three 0.9832 weights (7, 2, 1)   near-equal (3,3,4) 0.9562
         held-out: bm25+dense 0.9836  best two 0.9836  three 0.9833   three-two -0.02%p [-0.04, -0.00]  splits -0.16..+0.00   three-(bm25+dense) -0.02%p [-0.04, -0.00]
         most picked two (8, 2, 0) x24/40  three (8, 2, 0) x22/40  picked an edge 0.90
  adding sparse to bm25 0.9 + dense 0.1
    share 0.00  R@1 0.9020  +0.00%p [+0.00, +0.00]  gained 0 lost 0
    share 0.01  R@1 0.9015  -0.05%p [-0.17, +0.05]  gained 4 lost 7
    share 0.02  R@1 0.8995  -0.24%p [-0.45, -0.03]  gained 11 lost 25
    share 0.03  R@1 0.8973  -0.47%p [-0.73, -0.21]  gained 17 lost 44
    share 0.05  R@1 0.8888  -1.32%p [-1.71, -0.97]  gained 23 lost 99
    share 0.10  R@1 0.8767  -2.53%p [-3.03, -2.06]  gained 36 lost 182
    share 0.20  R@1 0.8569  -4.50%p [-5.18, -3.88]  gained 67 lost 327

arms=('bm25', 'dense', 'char2')  gold is top-1 in: any of bm25,dense 0.9363  any of three 0.9545   both miss 368, char2 right in 105
  R@1    best in sample two   0.9028 weights (6, 0, 4)  R@1    best in sample three 0.9070 weights (5, 1, 4)   near-equal (3,3,4) 0.8985
         held-out: bm25+dense 0.9020  best two 0.9004  three 0.9059   three-two +0.55%p [+0.24, +0.88]  splits +0.26..+0.92   three-(bm25+dense) +0.39%p [+0.02, +0.77]
         most picked two (6, 0, 4) x18/40  three (5, 1, 4) x28/40  picked an edge 0.00
  MRR@10 best in sample two   0.9393 weights (6, 0, 4)  MRR@10 best in sample three 0.9429 weights (5, 1, 4)   near-equal (3,3,4) 0.9375
         held-out: bm25+dense 0.9382  best two 0.9379  three 0.9422   three-two +0.43%p [+0.25, +0.62]  splits +0.23..+0.58   three-(bm25+dense) +0.41%p [+0.19, +0.63]
         most picked two (6, 0, 4) x16/40  three (5, 1, 4) x28/40  picked an edge 0.00
  R@5    best in sample two   0.9861 weights (0, 2, 8)  R@5    best in sample three 0.9874 weights (1, 2, 7)   near-equal (3,3,4) 0.9868
         held-out: bm25+dense 0.9836  best two 0.9848  three 0.9859   three-two +0.11%p [+0.02, +0.21]  splits +0.00..+0.35   three-(bm25+dense) +0.24%p [+0.06, +0.42]
         most picked two (0, 2, 8) x21/40  three (1, 2, 7) x10/40  picked an edge 0.05
  adding char2 to bm25 0.9 + dense 0.1
    share 0.00  R@1 0.9020  +0.00%p [+0.00, +0.00]  gained 0 lost 0
    share 0.01  R@1 0.9021  +0.02%p [+0.00, +0.05]  gained 1 lost 0
    share 0.02  R@1 0.9027  +0.07%p [+0.02, +0.14]  gained 4 lost 0
    share 0.03  R@1 0.9032  +0.12%p [+0.03, +0.23]  gained 7 lost 0
    share 0.05  R@1 0.9037  +0.17%p [+0.07, +0.29]  gained 10 lost 0
    share 0.10  R@1 0.9042  +0.23%p [+0.07, +0.40]  gained 18 lost 5
    share 0.20  R@1 0.9061  +0.42%p [+0.17, +0.64]  gained 36 lost 12
```

`weights`의 세 숫자는 차례로 형태소 BM25, 임베딩, 셋째의 몫을 10으로 나누기 전 값입니다. `held-out`이 처음 보는 질의에서 잰 값이고 `three-two`가 판정입니다. 모델을 불러올 때의 경고와 진행 표시줄은 뺐습니다. 형태소 BM25 0.8914와 임베딩 0.7785는 앞서 k를 흔든 글과 같고, 그 둘만 합쳤을 때 (9, 1)이 0.9020으로 가장 좋다는 것도 그 글의 0.9006과 거의 같습니다.

## 희소 벡터

### 단독 성적

| 팔 | R@1 | MRR@10 | R@5 |
| --- | ---: | ---: | ---: |
| 문자 2-gram BM25 | 0.8961 | 0.9350 | 0.9837 |
| 형태소 BM25 | 0.8914 | 0.9298 | 0.9766 |
| 임베딩 | 0.7785 | 0.8507 | 0.9409 |
| 학습한 희소 벡터 | 0.6380 | 0.7274 | 0.8474 |

희소 모델이 넷 가운데 가장 약합니다. 형태소 BM25보다 R@1이 25%p 넘게 낮고 임베딩에도 14%p 집니다.

### 셋째의 몫

이 약한 팔에 가중치를 고르는 절차가 내린 답은 0이었습니다. R@1과 MRR@10에서는 마흔 번 모두 (9, 1, 0)을 골랐습니다. 66가지를 다 열어 줘도 두 팔짜리를 고르므로 「셋」과 「둘」의 차이가 정확히 0입니다. R@5에서는 열 번에 한 번꼴로 희소 모델에 몫을 줬는데, 처음 보는 질의에서는 0.02%p 손해였습니다.

세 팔에 모두 몫이 있어야 한다고 못 박으면 손해가 드러납니다. 그 조건에서 같은 질의로 고른 가장 좋은 점이 (8, 1, 1)의 0.8767이고, 두 팔의 0.9020보다 2.53%p 낮습니다. 셋을 거의 똑같이 나눈 (3, 3, 4)는 0.8038입니다. 형태소 BM25 하나만 쓸 때보다 8.76%p 나쁩니다. 셋을 켜고 가중치를 안 만지는 설정이 바로 이 자리입니다.

### 구현 검산

이만큼 약하면 모델이 아니라 제 코드를 먼저 의심해야 합니다. 셋을 확인했습니다.

- 모델 카드의 예제 문장으로 낸 점수가 7.7376입니다. 카드에 적힌 값은 7.7400입니다.
- 계산을 bfloat16으로 했으므로 fp32로도 960문단을 다시 인코딩했습니다. R@1은 0.6384로 사실상 같았습니다(이 검산은 10분 가까이 걸려 스크립트에는 넣지 않았습니다).
- 512토큰을 넘어 뒤가 잘린 문단은 15.10%입니다. 정답이 그런 문단인 질의의 R@1은 0.5689, 잘리지 않은 쪽은 0.6501입니다. 잘린 쪽이 8%p 낮지만, 안 잘린 쪽도 임베딩보다 13%p 가까이 낮으니 잘림으로는 설명되지 않습니다.

짚이는 까닭은 토큰입니다. 출력의 `tokens` 줄을 보면 「임종석」의 「임」이 `이`와 `##ᆷ`으로, 「여」가 `ᄋ`과 `##ᅧ`로 잘려 있습니다. 바탕 모델이 대소문자와 함께 악센트 부호를 떼는 어휘를 쓰면서 한글 음절을 자모로 풀어 버리기 때문입니다. 사람 이름이나 지명 같은 드문 낱말이 자모 조각으로 흩어지면 다른 낱말의 같은 조각과도 맞아떨어지게 됩니다. KorQuAD처럼 질문의 낱말이 정답 문단에 그대로 나오는 코퍼스에서는 불리할 만한 조건입니다. 다만 이것은 짐작입니다. 토큰화만 바꾼 모델이 없어 원인의 얼마인지는 재지 못했습니다.

## 문자 2-gram

### 셋째의 이득

셋째 자리에 문자 2-gram BM25를 넣으면 결과가 뒤집힙니다. 격자 전체를 그려 보면 모양부터 다릅니다.

![가중치 66조합의 R@1을 삼각형으로 그린 것. 희소 모델을 넣은 쪽은 희소 꼭짓점으로 갈수록 0.64까지 떨어지고 가장 좋은 점이 희소의 몫이 0인 변에 있다. 문자 2-gram을 넣은 쪽은 BM25 쪽 넓은 면이 0.90 안팎이고 가장 좋은 점이 삼각형 안쪽에 있다](/assets/posts/lab-three-way-fusion-simplex.svg)

왼쪽은 희소의 몫이 0인 변에서만 높고, 오른쪽은 삼각형 안쪽에 꼭대기가 있습니다. 처음 보는 질의에서 잰 값은 이렇습니다.

| 지표 | 가장 나은 둘 | 셋 | 차이 | 95% 구간 |
| --- | ---: | ---: | ---: | --- |
| R@1 | 0.9004 | 0.9059 | +0.55%p | [+0.24, +0.88] |
| MRR@10 | 0.9379 | 0.9422 | +0.43%p | [+0.25, +0.62] |
| R@5 | 0.9848 | 0.9859 | +0.11%p | [+0.02, +0.21] |

세 지표 모두 구간이 0 위에 있습니다. R@1에서는 마흔 번 가운데 한 번도 변 위의 점을 고르지 않았고, 스무 번의 가르기에서 이득이 +0.26~+0.92%p로 모두 양수였습니다. 가장 자주 뽑힌 몫은 (5, 1, 4)입니다. 낱말을 세는 두 팔이 반씩 나눠 갖고 임베딩은 0.1에 머뭅니다.

형태소와 문자 2-gram은 둘 다 BM25라 같은 말을 두 번 하는 것처럼 보이지만 틀리는 자리가 다릅니다. 형태소 BM25와 임베딩이 모두 1위를 틀린 질의 368개 가운데 105개를 2-gram이 맞혔습니다. 같은 식으로 세어도 무엇으로 자르느냐가 다르면 서로 다른 질의를 틀리고, 융합은 그 차이를 먹고 삽니다.

### 두 팔의 대안

이득의 크기도 봐야 합니다. 형태소 BM25와 임베딩만 가중치를 맞춰 합치면 0.9020입니다. 셋으로 늘린 값과의 차이는 0.39%p이고 구간은 [+0.02, +0.77]로 0에 거의 닿습니다. 질의 1,000개에 네 개꼴입니다. 앞서 BM25 하나에서 둘로 갈 때 번 것이 1%p 남짓이었으니, 셋째는 둘째의 절반도 못 법니다.

임베딩 없이 형태소와 2-gram만 합친 (6, 0, 4)도 같은 질의로 재면 0.9028입니다. 이 코퍼스에서는 모델을 하나도 안 돌리고 색인 둘만으로 임베딩을 섞은 조합과 같은 자리에 섭니다.

## 셋째가 버는 조건

### 새로 맞히는 질의

셋째가 벌 수 있는 상한은 앞의 둘이 모두 1위를 틀린 질의에서 나옵니다. 그런 질의가 368개입니다.

| 셋째 | 그중 1위로 맞힌 질의 | 셋 중 하나라도 맞히는 비율 | 실제 이득 (R@1) |
| --- | ---: | ---: | ---: |
| 학습한 희소 벡터 | 57개 | 0.9461 | 0.00%p |
| 문자 2-gram BM25 | 105개 | 0.9545 | +0.55%p |

둘만 있을 때 하나라도 맞히는 비율이 0.9363이므로 상한은 각각 0.98%p와 1.82%p 오릅니다. 희소 모델도 남들이 못 맞히는 57개를 쥐고 있었습니다. 그런데 하나도 현금으로 바꾸지 못했습니다. RRF는 셋째가 언제 맞는지를 모르므로, 57개에서 셋째의 말을 듣게 하려면 셋째가 틀린 2,090개에서도 같은 무게로 들어야 합니다. 상한만 보고 셋째를 고르면 이 값을 놓칩니다.

### 적은 몫의 손해

그래서 「조금만 섞으면 손해는 없겠지」도 재 봤습니다. 형태소 0.9, 임베딩 0.1로 고정해 두고 셋째의 몫만 1%부터 20%까지 올린 것입니다. 표의 숫자는 R@1의 변화이고 괄호는 새로 맞힌 질의와 잃은 질의입니다.

| 셋째의 몫 | 학습한 희소 벡터 | 문자 2-gram BM25 |
| ---: | --- | --- |
| 1% | −0.05%p (4 대 7) | +0.02%p (1 대 0) |
| 2% | −0.24%p (11 대 25) | +0.07%p (4 대 0) |
| 5% | −1.32%p (23 대 99) | +0.17%p (10 대 0) |
| 10% | −2.53%p (36 대 182) | +0.23%p (18 대 5) |
| 20% | −4.50%p (67 대 327) | +0.42%p (36 대 12) |

희소 모델은 2%에서 이미 구간이 0 아래로 내려갑니다([−0.45, −0.03]). 몫이 작아도 힘이 센 까닭은 RRF의 점수가 원래 평평해서입니다. $$k=60$$에서 1위와 2위의 차이는 1.6%뿐이라, 앞의 두 팔이 비슷하게 매긴 문단 사이에서는 2%의 몫으로도 순서가 바뀝니다. 그때 바뀐 것 가운데 잃는 쪽이 더 많으면 손해입니다. 희소 모델은 2%부터 하나를 얻는 동안 둘에서 다섯을 잃었고, 문자 2-gram은 5%까지 하나도 잃지 않았습니다.

## 결정 규칙

### 꺾이는 지점

한 줄로 적으면 이렇습니다. BM25(R@1 0.89)와 임베딩(0.78) 위에 셋째를 얹을 때, 셋째가 혼자 0.90이면 몫 20%까지 올려도 계속 벌었고, 혼자 0.64면 몫 2%에서부터 손해였습니다.

### 운영 규칙

1. 셋째를 고를 때는 방식의 이름보다 단독 성적을 먼저 봅니다. 「뜻도 보고 낱말도 보는 검색기」라는 설명은 이 코퍼스에서 아무것도 보장하지 않았습니다.
2. 셋을 켰으면 똑같이 나누지 않습니다. 희소 모델을 넣은 균등에 가까운 몫은 BM25 하나보다 8.76%p 나빴습니다. 가중치를 맞출 라벨이 없다면 셋째를 켜지 않는 편이 낫습니다.
3. 상한으로 셋째를 정당화하지 않습니다. 셋 중 하나라도 맞히는 비율은 약한 팔을 넣어도 오릅니다. 처음 보는 질의에서 잰 융합 점수만 근거가 됩니다.
4. 한국어에서 셋째가 필요하다면 문자 2-gram 색인부터 넣어 봅니다. 모델도 GPU도 필요 없고, 이 실험에서 번 유일한 셋째였습니다. 대신 기대는 R@1 0.4~0.6%p 안에 둡니다.

## 한계와 측정 환경

### 한계

- 코퍼스가 낱말 검색에 유리합니다. KorQuAD 질문은 문단을 읽고 만든 것이라 낱말이 많이 겹치고, 그래서 BM25 계열의 팔이 이긴 것일 수 있습니다. [질의가 문단을 안 닮은 한국어 코퍼스](/articles/lab-low-overlap-korean-queries)에서는 BM25와 임베딩의 순위부터 뒤집혔으므로, 셋째의 순위도 바뀔 수 있습니다.
- 희소 모델은 하나이고, 질의 쪽에서 모델을 돌리지 않는 종류입니다. 「학습한 희소 벡터는 한국어에서 쓸모없다」가 아니라 「이 모델은 이 코퍼스에서 몫을 못 받았다」까지가 이 글의 말입니다.
- 가중치는 0.1 간격입니다. 작은 몫은 형태소와 임베딩을 9 대 1로 고정한 한 줄에서만 봤습니다.
- 셋째 자리의 두 후보를 함께 넣은 네 팔은 재지 않았습니다.
- 한 문단에서 질의가 평균 여섯 개 나오므로 질의끼리 완전히 독립이 아닙니다. 질의를 다시 뽑은 구간은 실제보다 조금 좁을 수 있고, 0에 가까이 닿은 +0.39%p [+0.02, +0.77]은 그만큼 약하게 읽어야 합니다.
- 색인이 하나 늘면서 드는 저장 공간과 지연은 재지 않았습니다.

### 측정 환경

| 항목 | 값 |
| --- | --- |
| OS | Linux 6.18.44 x86_64 (컨테이너) |
| CPU | Intel Xeon @ 2.10GHz, 4 vCPU (AMX·AVX512-BF16), `torch.set_num_threads(4)` |
| Python | 3.13.18 |
| 패키지 | torch 2.16.0, sentence-transformers 6.3.0, transformers 5.27.1, bm25s 0.3.18, kiwipiepy 0.26.0, datasets 5.2.0, numpy 2.6.0 |
| 모델 | `intfloat/multilingual-e5-small` (`614241f6`), `opensearch-project/opensearch-neural-sparse-encoding-multilingual-v1` (`1e0f096c`, bfloat16) |
| 데이터 | `KorQuAD/squad_kor_v1` (`01aad238`) 검증 분할, 문단 960개, 질의 5,774개 |
| 실행 시간 | `base.py` 135초, `sparse.py` 242초, `fuse.py` 1분 안쪽 |
| 측정일 | 2026-12-29 |

`download.pytorch.org`의 CPU 휠이 이 컨테이너의 프록시에서 막혀 torch는 PyPI 기본 휠로 깔았고, GPU 없이 CPU로만 돌았습니다. 위의 출력은 가상환경을 새로 만들어 이 글의 `pip install` 줄로 깐 뒤, 실은 스크립트를 그대로 돌려 받은 것입니다. 희소 모델은 fp32로 돌리면 이 CPU에서 5분을 넘어 bfloat16으로 돌렸습니다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [재순위 점수로 「답 없음」을 가르면: 거짓 응답 5%에서 버리는 질의가 59%에서 28%로 줄었다](/articles/lab-rerank-score-abstention)

**다음 글:** [질의가 불규칙하게 몰릴 때의 재순위 지연: p95 200ms를 지키는 도착률은 최대 처리량의 50%였고, MiniLM은 15%였다](/articles/lab-open-loop-rerank-latency)
