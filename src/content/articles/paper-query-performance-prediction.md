---
title: "정답 없이 질의 난이도를 맞힐 수 있는가: 논문 설정의 NQC는 거의 못 맞혔고, 1·2위 점수 차가 모든 조건에서 앞섰다"
description: "검색 점수만 보고 그 질의가 잘 풀렸는지 맞히는 예측값 넷을 scifact와 KorQuAD에서 쟀다. 논문 설정(상위 100편)의 NQC는 켄달 타우가 넷 중 셋에서 0.09 이하였다. 보는 깊이를 줄일수록 상관이 올랐고, 끝에는 1·2위 점수 차(0.36~0.41)가 있었다."
author: "PALDYN Team"
pubDate: "2026-12-30"
category: "paper-notes"
level: "중급"
tags: ["질의성능예측", "QPP", "NQC", "BM25", "임베딩검색", "켄달타우"]
featured: false
draft: false
---

[지난 글](/articles/paper-rm3-bm25-expansion)은 1차 검색의 상위 문서가 대체로 맞다고 믿고 질의를 늘렸습니다. 그 믿음은 잘 풀린 질의에서만 맞습니다. 그러면 어느 질의가 잘 풀렸는지를 정답 없이 알 수 있을까요? 운영에는 정답표가 없으니, 알 수 있다면 재순위를 걸 질의를 고르거나 「답을 못 찾았다」고 말할 때 쓸 수 있습니다.

이 일에는 **질의 성능 예측**(query performance prediction, QPP)이라는 이름이 있고 이십 년 넘게 연구됐습니다. 그중 널리 쓰이는 NQC를 비롯한 예측값 넷을, BM25와 임베딩에 똑같이 걸어 다시 쟀습니다.

결과를 먼저 적습니다. 논문들이 쓰는 대로 상위 100편을 보면 NQC는 scifact의 BM25에서만 약하게 맞았고(켄달 타우 +0.27), 나머지 세 조건에서는 우연과 거의 구별되지 않았습니다. 그런데 보는 깊이를 100편에서 2편으로 줄여 가자 네 조건 모두에서 상관이 0.33~0.41까지 올랐습니다. 두 편만 보는 NQC는 1위와 2위의 점수 차를 나눗셈으로 비튼 것입니다. 나눗셈을 뺀 점수 차 자체가 0.36~0.41로 예측값 넷 중 가장 잘 맞혔습니다.

## 재현하는 주장

### 논문

- NQC: Shtok, Kurland, Carmel, 「Predicting Query Performance by Query-Drift Estimation」. ICTIR 2009에 처음 나왔고 2012년에 학술지 판이 나왔습니다.
- WIG: Zhou, Croft, 2007.
- 대조한 논문: Meng 등, 「Query Performance Prediction: From Ad-hoc to Conversational Search」, 2023, arXiv 2305.10923.

앞의 둘은 `dl.acm.org`가 이 환경의 프록시에서 막혀(CONNECT 403) 원문을 못 열었습니다. arXiv에도 없어, 식과 설정과 비교할 숫자는 두 방법을 그대로 구현해 다시 잰 셋째 논문에서 가져왔습니다. 그래서 이 글은 원 논문의 표가 아니라 그 논문이 전하는 주장을 재현합니다.

주장을 한 문장으로 적으면 이렇습니다. 상위 문서의 점수가 많이 퍼져 있을수록 그 질의의 검색 결과가 좋다.

### 예측값 넷

질의 $$q$$에 대한 상위 k편의 점수를 $$s_1 \ge s_2 \ge \dots \ge s_k$$, 그 평균을 $$\mu$$, 코퍼스 전체의 점수를 $$S_D$$라 하겠습니다.

$$\text{NQC} = \frac{1}{S_D}\sqrt{\frac{1}{k}\sum_{i=1}^{k}(s_i-\mu)^2} \qquad \text{WIG} = \frac{1}{k}\sum_{i=1}^{k}\frac{1}{\sqrt{|q|}}(s_i - S_D)$$

- **NQC**는 상위 점수의 표준편차를 코퍼스 점수로 나눈 값입니다. 나누는 까닭은 낱말이 많은 질의처럼 점수가 통째로 큰 질의를 같은 자에 올리기 위해서입니다.
- **WIG**는 상위 점수가 코퍼스 점수보다 평균 얼마나 높은지입니다. $$|q|$$는 질의 길이입니다.
- 1위 점수는 $$s_1$$ 그대로입니다.
- 점수 차는 $$s_1 - s_2$$입니다. [재순위를 걸 질의를 고를 때](/articles/lab-selective-reranking) 쓴 바로 그 신호입니다.

여기에 나눗셈을 뺀 표준편차(`SD`)를 대조군으로 둡니다. NQC와 `SD`의 차이가 나눗셈의 몫입니다.

### 코퍼스 점수

$$S_D$$는 어휘 검색에서 나온 개념이라 정하기 나름입니다. 두 가지로 쟀습니다. 하나는 코퍼스 전체를 이어 붙인 문서 하나로 보고 같은 BM25 식에 넣은 값이고, 임베딩에서는 문서 벡터의 평균과 질의의 내적으로 대신했습니다. 다른 하나는 대조한 논문이 쓴 방식으로, 상위 1,000편의 평균 점수입니다(출력의 `-1000` 줄). 임베딩은 질의 길이라는 것이 점수에 없으므로 $$|q|$$를 1로 뒀습니다.

## 실험 설계

### 코퍼스와 검색기

| 코퍼스 | 문서 | 질의 | BM25 | 임베딩 |
| --- | ---: | ---: | --- | --- |
| scifact (영어) | 5,183 | 300 | `bm25s`, 불용어 제거 | `all-MiniLM-L6-v2` |
| KorQuAD (한국어) | 960 | 5,774 | `bm25s`, kiwi 형태소 | `multilingual-e5-small` |

BM25는 k1 1.5, b 0.75입니다. 실험대의 구성은 [CPU만으로 세우는 검색 실험대](/articles/lab-retrieval-testbed)와 같습니다.

### 판정

질의마다 예측값 하나와 실제 nDCG@10 하나가 나옵니다. 둘의 순서가 얼마나 같은지를 **켄달 타우**로 잽니다. 질의 둘을 뽑았을 때 예측한 순서와 실제 순서가 맞는 쌍의 비율에서 어긋난 쌍의 비율을 뺀 값이라, 1이면 순서가 완전히 같고 0이면 무관하고 음수면 거꾸로입니다. nDCG@10이 1이나 0으로 같은 질의가 많아 동점을 보정하는 판(타우-b)을 씁니다.

구간은 질의를 500번 다시 뽑아 냈습니다. 우연의 크기는 nDCG를 무작위로 섞은 200번의 95% 자리입니다. 타우만으로는 쓸모가 안 와닿으므로, 예측값으로 질의를 다섯 무리로 나눠 무리마다의 실제 nDCG@10도 적습니다.

보는 깊이 k는 계획의 10·50·100에 2·3·5·20을 더했습니다. 10이 100보다 훨씬 나아서, 어디까지 줄이면 좋아지는지를 볼 필요가 생겼기 때문입니다.

## 재현과 출력

### 점수 만들기

```bash
pip install torch sentence-transformers datasets bm25s kiwipiepy scipy
python3 scores.py scifact
python3 scores.py korquad
python3 qpp.py
```

`scores.py`는 두 검색기의 상위 100편 점수와 코퍼스 점수, 질의마다의 nDCG@10을 저장합니다.

```python
import sys, time, numpy as np, torch, bm25s
from datasets import load_dataset
from sentence_transformers import SentenceTransformer
torch.manual_seed(0); torch.set_num_threads(4); t0, name = time.perf_counter(), sys.argv[1]
if name == "scifact":
    c, g = load_dataset("BeIR/scifact", "corpus")["corpus"], {}; ix = {str(d["_id"]): i for i, d in enumerate(c)}
    docs = [(d["title"] + " " + d["text"]).strip() for d in c]; qt = {str(q["_id"]): q["text"] for q in load_dataset("BeIR/scifact", "queries")["queries"]}
    for r in load_dataset("BeIR/scifact-qrels")["test"]: g.setdefault(str(r["query-id"]), []).append(ix[str(r["corpus-id"])])
    ids = sorted(g, key=int); qs, gold = [qt[q] for q in ids], [g[q] for q in ids]
    tok = lambda ts: bm25s.tokenize(ts, stopwords="en", return_ids=False, show_progress=False); M, pq, pd = "sentence-transformers/all-MiniLM-L6-v2", "", ""
else:
    from kiwipiepy import Kiwi
    kiwi = Kiwi(); tok = lambda ts: [[m.form for m in s] for s in kiwi.tokenize(ts)]; val = load_dataset("KorQuAD/squad_kor_v1")["validation"]
    docs = sorted(set(val["context"])); pi = {p: i for i, p in enumerate(docs)}; qs, gold = list(val["question"]), [[pi[c]] for c in val["context"]]
    M, pq, pd = "intfloat/multilingual-e5-small", "query: ", "passage: "
dt, qk = tok(docs), tok(qs); V = {w: i for i, w in enumerate(sorted({w for d in dt for w in d}))}; T = [[V[w] for w in d] for d in dt]
bm = bm25s.BM25(k1=1.5, b=0.75); N, nv = len(dt), len(V); df = np.bincount([w for d in T for w in set(d)], minlength=nv); cf = np.bincount([w for d in T for w in d], minlength=nv)
bm.index(bm25s.tokenization.Tokenized(T, V), show_progress=False); Q = [[V[w] for w in q if w in V] for q in qk]
S = {"bm25": np.stack([bm.get_scores(q) for q in Q])}
# Score(q;D): 코퍼스 전체를 문서 하나로 보고 같은 BM25 식에 넣는다(길이는 평균 문서의 N배)
wD = np.log(1 + (N - df + .5) / (df + .5)) * cf / (cf + 1.5 * (.25 + .75 * N)); D = {"bm25": np.array([wD[q].sum() for q in Q])}
m = SentenceTransformer(M, device="cpu"); enc = lambda x: m.encode(x, batch_size=32, normalize_embeddings=True)
E, F = enc([pd + d for d in docs]), enc([pq + q for q in qs]); S["dense"] = F @ E.T; D["dense"] = F @ E.mean(0)  # 코퍼스 벡터 = 문서 벡터의 평균
disc, out = 1 / np.log2(np.arange(2, 12)), {}; print(f"[{name}] docs={N} queries={len(qs)}")
for a in S:
    o = np.argsort(-S[a], 1, kind="stable")[:, :100]; rel = np.array([np.isin(r, x) for r, x in zip(o[:, :10], gold)])
    out[a + "_y"] = (rel * disc).sum(1) / np.array([disc[:min(len(x), 10)].sum() for x in gold]); out[a + "_s"] = np.take_along_axis(S[a], o, 1); out[a + "_D"] = D[a]; out[a + "_A"] = -np.sort(-S[a], 1)[:, :1000].mean(1)
    y = out[a + "_y"]; print(f"  {a:<6}nDCG@10={y.mean():.4f}  zero {np.mean(y == 0):.3f}  one {np.mean(y == 1):.3f}")
np.savez(name + ".npz", nq=[max(len(q), 1) for q in qk], **out); print(f"elapsed {time.perf_counter() - t0:.0f}s")
```

### 상관 재기

`qpp.py`:

```python
import numpy as np
from scipy.stats import kendalltau
KS = (2, 3, 5, 10, 20, 50, 100); tau = lambda a, b: kendalltau(a, b)[0]
def table(s, D, A, L):  # s: 상위 100편 점수, D: 코퍼스를 문서 하나로 본 점수, A: 상위 1,000편의 평균 점수
    sd, mu, out = {k: s[:, :k].std(1) for k in KS}, {k: s[:, :k].mean(1) for k in KS}, {}
    for k in KS: out |= {("NQC", k): sd[k] / np.abs(D), ("WIG", k): (mu[k] - D) / np.sqrt(L), ("SD", k): sd[k], ("NQC-1000", k): sd[k] / np.abs(A), ("WIG-1000", k): (mu[k] - A) / np.sqrt(L)}
    return out | {("top1", 1): s[:, 0], ("gap", 1): s[:, 0] - s[:, 1]}
for name in ("scifact", "korquad"):
    z = np.load(name + ".npz")
    for arm in ("bm25", "dense"):
        y, s, D, A = z[arm + "_y"], *(z[arm + x].astype(float) for x in ("_s", "_D", "_A")); n = len(y); rng = np.random.default_rng(0)
        X = table(s, D, A, z["nq"].astype(float) if arm == "bm25" else np.ones(n)); T = {k: tau(v, y) for k, v in X.items()}
        null = np.percentile([abs(tau(s[:, 0], rng.permutation(y))) for _ in range(200)], 95); bs = rng.integers(0, n, (500, n)); m = n // 5
        print(f"\n[{name} · {arm}] n={n} nDCG@10={y.mean():.4f} (zero {np.mean(y == 0):.3f}, one {np.mean(y == 1):.3f})  |tau| by chance (95%) {null:.3f}\n  tau, k =  " + "".join(f"{k:>8}" for k in KS))
        for p in ("NQC", "WIG", "SD", "NQC-1000", "WIG-1000"): print(f"  {p:<10}" + "".join(f"{T[p, k]:>+8.3f}" for k in KS))
        B = {}
        for p, k in (("NQC", 100), ("NQC", 10), ("WIG", 10), ("top1", 1), ("gap", 1)):
            x = X[p, k]; B[p, k] = np.array([tau(x[i], y[i]) for i in bs]); lo, hi = np.percentile(B[p, k], [2.5, 97.5]); o = np.argsort(x, kind="stable")
            q = [y[o[j * m:(j + 1) * m if j < 4 else n]].mean() for j in range(5)]
            print(f"  {p + (f' k={k}' if k > 1 else ''):<10} tau {T[p, k]:+.3f} [{lo:+.3f}, {hi:+.3f}]   nDCG@10 by predicted fifth, hard to easy: " + " ".join(f"{v:.3f}" for v in q))
        d = B["gap", 1] - B["NQC", 10]; print(f"  gap - NQC k=10: {T['gap', 1] - T['NQC', 10]:+.3f} [{np.percentile(d, 2.5):+.3f}, {np.percentile(d, 97.5):+.3f}]")
```

### 실제 출력

경고와 내려받기 안내, 진행 막대만 걷어 냈습니다.

```text
[scifact] docs=5183 queries=300
  bm25  nDCG@10=0.6617  zero 0.203  one 0.523
  dense nDCG@10=0.6451  zero 0.207  one 0.473
elapsed 87s

[korquad] docs=960 queries=5774
  bm25  nDCG@10=0.9443  zero 0.012  one 0.891
  dense nDCG@10=0.8806  zero 0.028  one 0.778
elapsed 74s

[scifact · bm25] n=300 nDCG@10=0.6617 (zero 0.203, one 0.523)  |tau| by chance (95%) 0.083
  tau, k =         2       3       5      10      20      50     100
  NQC         +0.396  +0.400  +0.387  +0.359  +0.320  +0.254  +0.211
  WIG         +0.338  +0.295  +0.251  +0.186  +0.133  +0.082  +0.029
  SD          +0.414  +0.433  +0.442  +0.414  +0.370  +0.315  +0.274
  NQC-1000    +0.416  +0.431  +0.421  +0.400  +0.366  +0.308  +0.267
  WIG-1000    +0.347  +0.303  +0.257  +0.201  +0.152  +0.102  +0.054
  NQC k=100  tau +0.211 [+0.128, +0.292]   nDCG@10 by predicted fifth, hard to easy: 0.456 0.626 0.640 0.773 0.813
  NQC k=10   tau +0.359 [+0.285, +0.424]   nDCG@10 by predicted fifth, hard to easy: 0.340 0.544 0.715 0.810 0.899
  WIG k=10   tau +0.186 [+0.088, +0.270]   nDCG@10 by predicted fifth, hard to easy: 0.429 0.653 0.725 0.799 0.702
  top1       tau +0.349 [+0.264, +0.422]   nDCG@10 by predicted fifth, hard to easy: 0.317 0.629 0.681 0.811 0.870
  gap        tau +0.414 [+0.342, +0.472]   nDCG@10 by predicted fifth, hard to easy: 0.390 0.481 0.622 0.867 0.948
  gap - NQC k=10: +0.055 [-0.014, +0.129]

[scifact · dense] n=300 nDCG@10=0.6451 (zero 0.207, one 0.473)  |tau| by chance (95%) 0.079
  tau, k =         2       3       5      10      20      50     100
  NQC         +0.385  +0.386  +0.335  +0.257  +0.194  +0.117  +0.080
  WIG         +0.163  +0.112  +0.070  +0.023  -0.009  -0.026  -0.026
  SD          +0.410  +0.432  +0.414  +0.345  +0.272  +0.163  +0.107
  NQC-1000    +0.403  +0.419  +0.379  +0.311  +0.238  +0.137  +0.089
  WIG-1000    +0.178  +0.133  +0.087  +0.041  +0.010  -0.014  -0.019
  NQC k=100  tau +0.080 [-0.001, +0.158]   nDCG@10 by predicted fifth, hard to easy: 0.508 0.700 0.652 0.611 0.754
  NQC k=10   tau +0.257 [+0.183, +0.342]   nDCG@10 by predicted fifth, hard to easy: 0.375 0.631 0.675 0.736 0.809
  WIG k=10   tau +0.023 [-0.050, +0.097]   nDCG@10 by predicted fifth, hard to easy: 0.605 0.569 0.675 0.708 0.668
  top1       tau +0.259 [+0.188, +0.328]   nDCG@10 by predicted fifth, hard to easy: 0.477 0.488 0.672 0.740 0.849
  gap        tau +0.410 [+0.344, +0.480]   nDCG@10 by predicted fifth, hard to easy: 0.410 0.459 0.616 0.807 0.933
  gap - NQC k=10: +0.154 [+0.074, +0.234]

[korquad · bm25] n=5774 nDCG@10=0.9443 (zero 0.012, one 0.891)  |tau| by chance (95%) 0.020
  tau, k =         2       3       5      10      20      50     100
  NQC         +0.327  +0.282  +0.243  +0.191  +0.135  +0.066  +0.012
  WIG         +0.179  +0.130  +0.072  +0.004  -0.053  -0.107  -0.120
  SD          +0.363  +0.335  +0.306  +0.272  +0.238  +0.200  +0.171
  NQC-1000    +0.323  +0.275  +0.234  +0.177  +0.116  +0.043  -0.009
  WIG-1000    +0.179  +0.132  +0.080  +0.022  -0.021  -0.062  -0.060
  NQC k=100  tau +0.012 [-0.010, +0.036]   nDCG@10 by predicted fifth, hard to easy: 0.929 0.951 0.954 0.953 0.935
  NQC k=10   tau +0.191 [+0.170, +0.213]   nDCG@10 by predicted fifth, hard to easy: 0.849 0.955 0.969 0.971 0.978
  WIG k=10   tau +0.004 [-0.017, +0.025]   nDCG@10 by predicted fifth, hard to easy: 0.930 0.939 0.956 0.953 0.943
  top1       tau +0.273 [+0.255, +0.292]   nDCG@10 by predicted fifth, hard to easy: 0.809 0.957 0.979 0.983 0.993
  gap        tau +0.363 [+0.350, +0.376]   nDCG@10 by predicted fifth, hard to easy: 0.776 0.951 0.995 1.000 1.000
  gap - NQC k=10: +0.172 [+0.151, +0.192]

[korquad · dense] n=5774 nDCG@10=0.8806 (zero 0.028, one 0.778)  |tau| by chance (95%) 0.019
  tau, k =         2       3       5      10      20      50     100
  NQC         +0.407  +0.388  +0.347  +0.265  +0.180  +0.072  +0.014
  WIG         +0.095  +0.040  -0.014  -0.059  -0.082  -0.095  -0.096
  SD          +0.407  +0.388  +0.348  +0.266  +0.182  +0.073  +0.013
  NQC-1000    +0.407  +0.388  +0.347  +0.265  +0.180  +0.072  +0.014
  WIG-1000    +0.095  +0.040  -0.014  -0.059  -0.082  -0.095  -0.096
  NQC k=100  tau +0.014 [-0.007, +0.037]   nDCG@10 by predicted fifth, hard to easy: 0.831 0.897 0.910 0.908 0.857
  NQC k=10   tau +0.265 [+0.246, +0.284]   nDCG@10 by predicted fifth, hard to easy: 0.684 0.889 0.929 0.947 0.953
  WIG k=10   tau -0.059 [-0.080, -0.037]   nDCG@10 by predicted fifth, hard to easy: 0.866 0.911 0.902 0.888 0.836
  top1       tau +0.223 [+0.205, +0.241]   nDCG@10 by predicted fifth, hard to easy: 0.749 0.873 0.894 0.921 0.965
  gap        tau +0.407 [+0.395, +0.420]   nDCG@10 by predicted fifth, hard to easy: 0.667 0.823 0.934 0.981 0.997
  gap - NQC k=10: +0.142 [+0.123, +0.161]
```

검색 성적은 앞서 쓴 글들과 같습니다. scifact의 BM25 0.6617과 임베딩 0.6451이 그대로 다시 나왔습니다.

## 예측값의 성적

### 논문 설정

대조한 논문은 앞선 연구의 권장이라며 NQC에 k=100, WIG에 k=5를 쓰고, 코퍼스 점수는 상위 1,000편의 평균으로 둡니다. 우리 쪽도 그 설정(출력의 `-1000` 줄)으로 맞춰 나란히 놓습니다. 논문 값은 질의를 T5로 고쳐 쓴 BM25와 ConvDR(임베딩)의 것으로, nDCG@3과의 켄달 타우이고, 대화형 검색 데이터 셋(CAsT-19 · CAsT-20 · OR-QuAC)의 값입니다.

| 예측값 | 검색기 | 논문 (세 데이터) | scifact | KorQuAD |
| --- | --- | --- | ---: | ---: |
| NQC, k=100 | BM25 | 0.246 · 0.235 · 0.274 | +0.267 | −0.009 |
| NQC, k=100 | 임베딩 | 0.307 · 0.261 · 0.163 | +0.089 | +0.014 |
| WIG, k=5 | BM25 | 0.232 · 0.251 · 0.235 | +0.257 | +0.080 |
| WIG, k=5 | 임베딩 | 0.274 · 0.277 · 0.107 | +0.087 | −0.014 |

scifact의 BM25는 논문과 같은 자리에 섭니다. 나머지 조건에서는 0.09를 넘은 값이 없습니다. KorQuAD에서 NQC는 우연의 경계(0.02 안팎) 아래이고, scifact 임베딩의 +0.089도 우연의 경계 0.079를 간신히 넘습니다. 코퍼스 점수를 문서 하나로 셈한 쪽(+0.080)은 구간이 [−0.001, +0.158]로 0에 걸칩니다.

「어휘 검색용 식이라 임베딩에서는 안 선다」로 정리하고 싶어지지만 그렇지도 않습니다. KorQuAD에서는 BM25도 똑같이 무너졌고, 논문에서는 임베딩의 NQC가 세 데이터 중 둘에서 BM25보다 높습니다. 검색기의 종류로는 갈리지 않았습니다.

### 네 신호 비교

NQC와 WIG에 유리하도록 k를 10으로 줄이고 다시 견줍니다. 코퍼스 점수는 문서 하나로 셈한 쪽입니다.

| 신호 | scifact BM25 | scifact 임베딩 | KorQuAD BM25 | KorQuAD 임베딩 |
| --- | ---: | ---: | ---: | ---: |
| 점수 차 | +0.414 | +0.410 | +0.363 | +0.407 |
| NQC, k=10 | +0.359 | +0.257 | +0.191 | +0.265 |
| 1위 점수 | +0.349 | +0.259 | +0.273 | +0.223 |
| WIG, k=10 | +0.186 | +0.023 | +0.004 | −0.059 |

점수 차가 네 조건 모두에서 맨 위입니다. NQC와의 차이를 짝지어 재면 scifact BM25에서만 구간이 0에 걸치고(+0.055 [−0.014, +0.129]), 나머지 셋은 +0.142~+0.172로 0 위에 있습니다. 네 조건에서 값이 0.36~0.41로 모여 있는 것도 이 신호뿐입니다. WIG는 KorQuAD 임베딩에서 방향이 거꾸로였습니다. 코퍼스 점수를 상위 1,000편 평균으로 바꾸면 scifact의 NQC가 +0.400과 +0.311로 오르지만 순위는 그대로입니다.

### 무리별 정확도

타우 0.4가 어느 정도인지는 무리로 나눠 보면 보입니다. 쉬워 보이는 순서로 다섯 무리를 만들었을 때 가장 어려운 무리와 가장 쉬운 무리의 실제 nDCG@10입니다.

| 조건 | 점수 차로 나눔 | NQC(k=100)로 나눔 |
| --- | --- | --- |
| scifact BM25 | 0.390 → 0.948 | 0.456 → 0.813 |
| scifact 임베딩 | 0.410 → 0.933 | 0.508 → 0.754 |
| KorQuAD BM25 | 0.776 → 1.000 | 0.929 → 0.935 |
| KorQuAD 임베딩 | 0.667 → 0.997 | 0.831 → 0.857 |

KorQuAD BM25에서 점수 차가 큰 쪽 5분의 1은 천 개가 넘는데 nDCG@10이 1.000입니다. 거의 다 맞았다고 믿어도 되는 무리를 정답 없이 골라낸 것입니다. NQC(k=100)로 나누면 두 끝이 0.929와 0.935로 사실상 같습니다. 어려운 질의도 쉬운 질의도 못 골랐다는 뜻입니다.

## 깊이의 몫

### 깊이별 상관

![상위 몇 편의 점수로 NQC를 계산하는지에 따른 켄달 타우. scifact와 KorQuAD, BM25와 임베딩 네 조건 모두 상위 2~3편에서 0.33~0.41로 가장 높고 깊이가 늘수록 내려가 100편에서는 scifact BM25만 0.21로 남고 나머지는 0.08 이하가 된다](/assets/posts/paper-query-performance-prediction-depth.svg)

네 조건이 모두 오른쪽으로 갈수록 내려갑니다. scifact에서는 2편과 3편이 비슷하고, KorQuAD에서는 2편이 가장 높습니다. 나눗셈을 뺀 `SD`로는 scifact BM25의 k=5가 +0.442로 점수 차(+0.414)보다 조금 높으니, 꼭 두 편이어야 한다기보다 다섯 편 안쪽이면 된다는 쪽이 맞습니다. 두 코퍼스 모두 정답 문서가 질의마다 하나 남짓입니다. 그러니 잘 풀렸다는 것은 하나가 튀어나왔다는 뜻이고, 그 소식은 맨 위 두세 편의 간격에 들어 있습니다. 100편의 표준편차에는 정답과 상관없는 아래쪽 90여 편의 모양이 섞여 듭니다.

상위 두 편의 표준편차는 정확히 두 점수 차의 절반입니다. 출력에서 `SD`의 k=2 칸과 `gap`의 타우가 같은 까닭입니다. 그러니 이 그림의 왼쪽 끝은 점수 차를 코퍼스 점수로 나눈 값이고, NQC와 점수 차는 다른 신호가 아니라 같은 신호를 다른 깊이에서 읽은 것입니다.

### 나눗셈의 몫

NQC라는 이름의 첫 글자는 나눗셈(normalized)에서 왔습니다. 그 나눗셈은 여기서 버는 것이 거의 없었습니다. BM25에서는 나누지 않은 `SD`가 일곱 깊이 모두에서 NQC보다 높았습니다. scifact의 k=100에서 +0.274 대 +0.211, KorQuAD의 k=10에서 +0.272 대 +0.191입니다. KorQuAD의 k=100에서는 +0.171 대 +0.012로, 깊이가 남겨 둔 신호까지 나눗셈이 마저 지웠습니다. 코퍼스 점수를 상위 1,000편의 평균으로 바꾸면 scifact에서는 손해가 0.02 안팎으로 줄어들 뿐 k=2 한 칸(+0.416 대 +0.414)을 빼고는 `SD`를 넘지 못했고, KorQuAD에서는 오히려 더 나빠졌습니다.

KorQuAD 임베딩에서는 나누든 안 나누든 같습니다. e5의 코사인은 어떤 질의에서든 코퍼스 평균이 비슷해, 거의 같은 수로 나누는 셈이기 때문입니다. 순서만 보는 켄달 타우에는 남는 것이 없습니다.

### WIG의 역전

WIG는 얕게 봐도 +0.35를 넘지 못했고 깊어지면 KorQuAD에서 음수로 내려갔습니다. WIG가 큰 질의는 상위 문서들의 점수가 고루 높은 질의입니다. 흔한 낱말로 물어 비슷한 문단 여럿이 높은 점수를 받으면 그렇게 됩니다. 한 문단만 정답인 코퍼스에서는 그것이 헷갈리는 질의입니다. 정답이 여럿인 코퍼스에서라면 같은 모양이 좋은 신호일 수 있으므로, WIG가 틀렸다기보다 이 과제와 안 맞는다고 읽습니다.

## 결정 규칙

### 꺾이는 지점

한 줄로 적으면 이렇습니다. 질의마다 정답이 하나 남짓인 검색에서는 상위 5편 안쪽의 점수 간격까지가 쓸모 있는 신호였고, NQC를 100편까지 넓히면 네 조건 중 셋이 우연 수준으로 떨어졌습니다.

### 쓸 자리

1. 난이도 신호가 필요하면 1위와 2위의 점수 차부터 씁니다. 코퍼스 점수도 질의 길이도 필요 없고, 예측값 넷 중에서는 네 조건 모두 가장 높았습니다.
2. 남의 논문에서 NQC를 가져올 때 k=100을 그대로 옮기지 않습니다. 그 값은 정답이 여럿인 과제에서 온 것입니다. 정답이 적으면 k부터 줄입니다.
3. 점수 차로는 쉬운 쪽을 고르는 데 씁니다. 가장 쉬운 무리는 0.93~1.00으로 믿을 만하지만, 가장 어려운 무리도 0.39~0.78이라 잘 풀린 질의가 많이 섞여 있습니다. 「답 없음」을 내는 근거로는 약합니다. 그 일은 [재순위 점수로 가르는 쪽](/articles/lab-rerank-score-abstention)이 낫습니다.
4. 1위 점수의 높이보다 간격입니다. [재순위를 걸 질의를 고르는 신호](/articles/lab-rerank-confidence-signals)를 견줬을 때도 같은 순서였습니다. 그때는 재순위의 이득으로, 이번에는 검색 정확도로 쟀는데 답이 같습니다.

## 한계와 측정 환경

### 한계

- 원 논문을 열지 못해 식과 설정을 다른 논문의 정리로 구현했습니다. 원 논문이 보고한 상관과는 대조하지 못했습니다.
- 두 코퍼스 모두 정답이 질의마다 하나 남짓입니다. NQC는 정답이 많고 깊은 순위까지 재는 과제에서 나왔으므로, 이 글은 「NQC가 틀렸다」가 아니라 「정답이 적은 검색에 k=100까지 함께 옮기면 안 맞는다」까지만 말합니다.
- 켄달 타우의 크기는 동점의 양에 따라 달라집니다. KorQuAD BM25는 nDCG@10이 1인 질의가 89.1%라 0.363이 scifact의 0.414보다 약하다고 단정할 수 없습니다. 같은 조건 안에서 신호끼리 견주는 것이 이 표의 쓰임입니다.
- 논문 값은 nDCG@3, 우리 값은 nDCG@10과의 상관이고 데이터도 다릅니다. 나란히 놓은 표는 크기의 자릿수를 보려는 것입니다.
- KorQuAD는 한 문단에서 질의가 여섯 개쯤 나와 질의끼리 완전히 독립이 아닙니다. 구간은 실제보다 조금 좁을 수 있습니다.
- 언어 모델에 질의와 문서를 읽혀 난이도를 맞히는 학습된 예측기는 재지 않았습니다.

### 측정 환경

| 항목 | 값 |
| --- | --- |
| OS | Linux 6.18.44 x86_64 (컨테이너) |
| CPU | Intel Xeon @ 2.10GHz, 4 vCPU, `torch.set_num_threads(4)` |
| Python | 3.13.18 |
| 패키지 | torch 2.16.0, sentence-transformers 6.3.0, bm25s 0.3.18, kiwipiepy 0.26.0, datasets 5.2.0, scipy 1.18.1, numpy 2.6.0 |
| 모델 | `sentence-transformers/all-MiniLM-L6-v2` (`1110a243`), `intfloat/multilingual-e5-small` (`614241f6`) |
| 데이터 | `BeIR/scifact` (`b3b53356`), `BeIR/scifact-qrels` (`2938d17d`), `KorQuAD/squad_kor_v1` (`01aad238`) 검증 분할 |
| 실행 시간 | `scores.py` 87초(scifact)와 74초(KorQuAD), `qpp.py` 10초 안쪽 |
| 측정일 | 2026-12-30 |

위의 출력은 새 가상환경에 이 글의 `pip install` 줄로 깐 뒤, 실은 스크립트를 그대로 돌려 받은 것입니다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [RM3 질의 확장: BM25에서는 recall을 사는가 — scifact에서는 확장어 20개로 상위 100개 recall을 2%p 샀고 상위 10개 순위로 그보다 많이 냈다, KorQuAD에서는 모든 칸이 깎였다](/articles/paper-rm3-bm25-expansion)

**다음 글:** [곱 양자화(PQ): 같은 바이트면 int8과 1비트보다 나은가 — 48바이트에서 1비트를 크게 이긴 것은 KorQuAD뿐이었고, 평균을 빼 주자 그 차이의 9할이 사라졌다](/articles/paper-product-quantization)
