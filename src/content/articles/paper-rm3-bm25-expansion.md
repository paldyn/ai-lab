---
title: "RM3 질의 확장: BM25에서는 recall을 사는가 — scifact에서는 확장어 20개로 상위 100개 recall을 2%p 샀고 상위 10개 순위로 그보다 많이 냈다, KorQuAD에서는 모든 칸이 깎였다"
description: "1차 BM25 상위 k문서에서 낱말 n개를 뽑아 질의에 섞는 RM3를 Anserini 구현대로 짜 scifact 300질의와 KorQuAD 5,774질의에 걸었다. scifact는 n=20에서 R@100이 +2.01~+2.51%p로 구간이 0 위였지만 nDCG@10은 여섯 칸 모두 −2.48~−4.60%p였다. KorQuAD는 nDCG@10이 −2.23~−8.21%p로 모든 칸에서 깎였다."
author: "PALDYN Team"
pubDate: "2026-12-16"
category: "paper-notes"
level: "고급"
tags: ["BM25", "RM3", "질의 확장", "의사 적합 피드백", "논문재현", "KorQuAD", "scifact"]
featured: false
draft: false
---

검색어가 짧거나 문서와 다른 말을 쓰면 BM25는 그 문서를 못 찾습니다. 낱말이 겹쳐야 점수가 나는 방식이라, 질의에 없는 말로 쓰인 정답은 아무리 관련이 깊어도 0점입니다. 이 틈을 메우는 오래된 방법이 **질의 확장**입니다. 질의에 낱말을 더 붙여 문서 쪽 어휘에 다가가게 하는 것이고, 생성 모델로 질문을 다시 쓰는 요즘 방식은 [질문을 바꿔 다시 검색하기](/articles/rag-query-rewriting)가 다룹니다.

이 글은 생성 모델 없이 검색 결과만으로 확장하는 고전 하나를 잽니다. 1차 검색 상위 문서를 정답이라고 가정하고 거기서 자주 나온 낱말을 질의에 섞는 RM3입니다. 문헌에서는 recall을 올리는 기법으로 알려져 있고, BM25에 RM3를 얹은 것은 희소 검색 논문들이 기준선으로 쓰는 조합이 됐습니다. [상위 문서로 질의를 고쳐 쓰면 오르는가](/articles/lab-dense-pseudo-relevance-feedback)가 밀집 검색 쪽의 같은 생각을 쟀으니, 이번에는 BM25 쪽을 재 두 경로를 한 표에 놓습니다.

결과를 먼저 적습니다. 영어 scifact에서는 확장어를 20개로 두면 상위 100개 recall이 2.01~2.51%p 올라 구간이 0 위에 섰습니다. 그러나 같은 칸에서 nDCG@10은 2.48~3.15%p 떨어졌고, 여섯 칸 가운데 nDCG@10을 잃지 않은 칸은 없었습니다. 한국어 KorQuAD에서는 계획이 미리 적어 둔 대로 확장이 깎기만 했습니다. 1차 검색의 상위 100개 recall이 이미 0.9981이라 살 것이 남아 있지 않았습니다.

## 재현하려는 주장

### 관련성 모델

출발점은 Lavrenko와 Croft의 「Relevance-Based Language Models」(SIGIR 2001)입니다. 질의와 관련된 문서들이 따르는 낱말 분포가 하나 있다고 보고, 그 분포를 **관련성 모델**이라 부릅니다. 정답 문서를 모르므로 1차 검색 상위 문서로 그 분포를 어림합니다. 상위 문서마다 낱말의 비율 P(w|D)를 구하고, 그 문서가 질의와 얼마나 맞았는지로 가중해 더합니다.

$$P(w \mid R) \propto \sum_{D \in \mathrm{top}\,k} P(w \mid D)\, \mathrm{score}(q, D)$$

이 분포에서 확률이 큰 낱말 n개를 남긴 것이 RM1이고, 그것을 원래 질의의 낱말 분포와 섞은 것이 **RM3**입니다. 섞는 비율 λ가 원래 질의에 주는 몫입니다.

$$P'(w \mid q) = \lambda\, P(w \mid q) + (1 - \lambda)\, P(w \mid R)$$

섞은 분포의 낱말마다 그 확률을 가중치로 달아 다시 검색합니다. 원래 질의 낱말은 무게가 줄어든 채 남고, 상위 문서에서 온 낱말이 새로 들어옵니다. RM3라는 이름과 이 섞기는 Abdul-Jaleel 등의 UMass TREC 2004 참가 보고서에서 왔습니다. 1차 상위 문서를 정답처럼 다루는 이 방식 전체를 **의사 적합 피드백**이라 부르고, RM3는 그 한 갈래입니다.

### 원문과 구현

두 원문 모두 열지 못했습니다. 이 컨테이너에서 `dl.acm.org`·`trec.nist.gov`·UMass와 CMU의 저자 페이지가 프록시에서 403이었고, 두 편 다 arXiv에 없습니다. 그래서 논문이 보고한 수치는 이 글에 싣지 않고, 식은 위의 일반형만 적습니다.

대신 구현은 BM25+RM3를 기준선으로 퍼뜨린 Anserini의 소스를 그대로 따랐습니다. GitHub raw 경로는 열려서 `Rm3Reranker.java`와 기본값을 읽었습니다. 기본값은 상위 문서 10개(`fbDocs`), 확장어 10개(`fbTerms`), 원래 질의 가중치 0.5(`originalQueryWeight`)입니다. 이 글이 옮긴 동작은 넷입니다.

1. 문서 10% 넘게 나오는 낱말은 확장어 후보에서 뺀다(코드 주석이 불용어 목록을 대신하려고 넣은 규칙이라고 적는다)
2. 상위 문서마다 tf가 큰 낱말 n개만 남기고, 남은 tf 합으로 나눠 P(w|D)를 만든다
3. 문서 가중치로 질의 우도가 아니라 1차 검색의 BM25 점수를 그대로 쓴다
4. 합친 분포를 다시 n개로 자르고 합이 1이 되게 맞춘 뒤 원래 질의(합이 1이 되게 맞춘 낱말 개수)와 λ로 섞는다

셋째가 원래의 관련성 모델과 다른 자리입니다. Lavrenko와 Croft는 문서 가중치로 질의 우도를 썼지만, BM25 위에 얹는 실용판은 BM25 점수로 대신합니다. 넷째의 다시 검색하는 단계는 섞은 가중치를 낱말마다 곱한 BM25 점수의 합입니다.

한 가지는 옮기지 않았습니다. Anserini는 확장어 후보를 두 글자 이상 스무 글자 이하로 거르고, 기본 설정에서는 `[a-z0-9]+`에 맞는 낱말만 남깁니다. 이 정규식을 그대로 쓰면 한국어 형태소는 하나도 남지 않으므로 두 규칙 다 빼고 문서 빈도 규칙만 두었습니다. 영어 쪽은 `bm25s` 토큰화가 이미 두 글자 이상만 남깁니다.

### 우리가 재는 것

계획이 걸어 둔 물음은 「BM25에서는 recall을 사는가」입니다. 그래서 상위 100개 recall(R@100)을 첫 지표로 두고, 그 대가를 nDCG@10으로 봅니다. 앞쪽은 뒤에 재순위가 붙는 1차 검색에서 중요한 값이고, 뒤쪽은 1차 검색 결과를 그대로 쓸 때의 값입니다. 둘 사이에 R@10을 한 줄 더 둡니다.

흔드는 축은 상위 문서 수 k(5·10·20)와 확장어 수 n(10·20) 둘이고, λ는 0.5 하나로 묶었습니다. k=10·n=10이 Anserini 기본값과 같은 칸입니다. 판정은 짝지은 부트스트랩이고(1,000회, 시드 0), 구간이 0을 품으면 구별되지 않는다고 적습니다.

## 측정 설계

### 두 코퍼스

코퍼스와 토큰화는 [BM25+의 하한 항](/articles/paper-bm25-plus-long-docs)과 같습니다. scifact는 과학 초록 5,183편에 테스트 질의 300개(정답 쌍 339개)이고 `bm25s.tokenize`의 기본(소문자, 두 글자 이상, 영어 불용어 제거)으로 나눕니다. KorQuAD 1.0은 검증 분할의 위키백과 문단 960개에 질의 5,774개이고 kiwipiepy 형태소로 나눕니다.

1차 검색은 `bm25s` 기본(Lucene 식, k1 1.5, b 0.75)입니다. 확장한 질의는 낱말마다 실수 가중치를 달아야 해서 `bm25s`의 검색 함수를 못 쓰므로, 문서×낱말 점수 행렬을 직접 만들고 질의 가중치 벡터를 곱합니다. 그 행렬이 `bm25s`와 같은 점수를 내는지를 첫 50질의로 대조했고, 최대 차이가 1.79e-06(scifact)·7.56e-06(KorQuAD)으로 float32 반올림 크기였습니다.

문서 빈도 10% 규칙에 걸려 빠지는 낱말은 어휘의 0.3%(scifact)·0.8%(KorQuAD)입니다. 종류로는 적지만 「the」에 해당하는 조사·어미와 흔한 낱말이 전부 여기 들어 있어, 출현 횟수로 따지면 몫이 큽니다.

### 지표

scifact는 질의마다 정답이 여럿일 수 있어, R@10과 R@100은 정답 가운데 상위 10·100개에 든 비율입니다. KorQuAD는 정답이 하나라 두 값이 그 정답이 상위 10·100개에 들었는지 여부와 같습니다. nDCG@10은 두 코퍼스 모두 같은 식입니다.

출력의 `up/down` 열은 nDCG@10이 오른 질의 수와 내린 질의 수입니다. 평균이 같아도 몇 질의가 크게 움직였는지, 많은 질의가 조금씩 움직였는지가 다르므로 함께 적습니다.

`e.g. q0` 줄은 k=10·n=10 칸에서 첫 질의의 확장한 질의를 가중치가 큰 순으로 열두 낱말까지 보여 줍니다. 원래 질의의 낱말도 섞여 있으므로 앞쪽에 원래 낱말이, 뒤쪽에 상위 문서에서 온 낱말이 섭니다.

## 재현과 출력

### 재현 블록

```bash
pip install bm25s kiwipiepy scipy numpy datasets
```

```python
import sys, time, numpy as np, scipy.sparse as sp, bm25s
from datasets import load_dataset
t0, name = time.perf_counter(), sys.argv[1]
if name == "scifact":  # 영어 · 정답 여럿 · bm25s 기본 토큰화(소문자, 2글자 이상, 영어 불용어 제거)
    c, g = load_dataset("BeIR/scifact", "corpus")["corpus"], {}
    qt = {str(q["_id"]): q["text"] for q in load_dataset("BeIR/scifact", "queries")["queries"]}
    ix, docs = {str(d["_id"]): i for i, d in enumerate(c)}, [(d["title"] + " " + d["text"]).strip() for d in c]
    for r in load_dataset("BeIR/scifact-qrels")["test"]: g.setdefault(str(r["query-id"]), []).append(ix[str(r["corpus-id"])])
    qs, gold = [qt[q] for q in sorted(g, key=int)], [g[q] for q in sorted(g, key=int)]
    tok = lambda ts: bm25s.tokenize(ts, stopwords="en", return_ids=False, show_progress=False)
else:  # 한국어 · 정답 문단 하나 · kiwi 형태소
    from kiwipiepy import Kiwi
    kiwi = Kiwi(); tok = lambda ts: [[m.form for m in s] for s in kiwi.tokenize(ts)]
    val = load_dataset("KorQuAD/squad_kor_v1")["validation"]
    docs = sorted({r["context"] for r in val}); pi = {p: i for i, p in enumerate(docs)}
    qs, gold = [r["question"] for r in val], [[pi[r["context"]]] for r in val]
dt, qt_ = tok(docs), tok(qs)
V = {w: i for i, w in enumerate(sorted({w for d in dt for w in d}))}; iV = {i: w for w, i in V.items()}
rows = [i for i, d in enumerate(dt) for w in d]; TF = sp.csr_matrix((np.ones(len(rows)), (rows, [V[w] for d in dt for w in d])), (len(dt), len(V)))
TF.sum_duplicates(); L = np.array([len(d) for d in dt], float); N, df = len(dt), np.bincount(TF.indices, minlength=len(V))
M = TF.tocoo(); k1, b = 1.5, 0.75  # bm25s 기본(Lucene 식) 문서×낱말 점수 행렬
W = sp.csr_matrix((np.log(1 + (N - df[M.col] + .5) / (df[M.col] + .5)) * M.data / (M.data + k1 * (1 - b + b * L[M.row] / L.mean())), (M.row, M.col)), M.shape)
Qv = sp.csr_matrix([np.bincount([V[w] for w in q if w in V], minlength=len(V)) for q in qt_], dtype=float)
ref = bm25s.BM25(); ref.index(bm25s.tokenization.Tokenized([[V[w] for w in d] for d in dt], V), show_progress=False)
S0 = (Qv @ W.T).toarray(); print(f"check vs bm25s: max|diff|={np.abs(np.array([ref.get_scores([V[w] for w in q if w in V]) for q in qt_[:50]]) - S0[:50]).max():.2e}")
G = np.zeros((len(qs), N)); [G.__setitem__((i, gs), 1.0) for i, gs in enumerate(gold)]
disc = 1 / np.log2(np.arange(2, 12)); idcg = np.array([disc[:min(len(gs), 10)].sum() for gs in gold])
def ev(S):
    o = np.argsort(-S, 1, kind="stable"); rel = np.take_along_axis(G, o[:, :100], 1)
    return (rel[:, :10] * disc).sum(1) / idcg, rel[:, :10].sum(1) / G.sum(1), rel.sum(1) / G.sum(1), o
bs = np.random.default_rng(0).integers(0, len(qs), (1000, len(qs)))
def ci(x): return "{:+6.2f} [{:+6.2f},{:+6.2f}]".format(x.mean() * 100, *np.percentile(x[bs].mean(1) * 100, [2.5, 97.5]))
n0, r10, r100, top = ev(S0); keep = df / N <= 0.1  # Anserini RM3: 문서 10% 넘게 나오는 낱말은 확장어에서 뺀다
print(f"[{name}] docs={N} queries={len(qs)} vocab={len(V)} feedback-eligible={keep.mean():.3f} | BM25 nDCG@10={n0.mean():.4f} R@10={r10.mean():.4f} R@100={r100.mean():.4f}")
print(f"{'k':>3}{'n':>4}{'dnDCG@10 %p':>24}{'dR@10 %p':>24}{'dR@100 %p':>24}{'up/down':>10}")
for n in (10, 20):
    P = TF.multiply(keep).tocsr(); P.eliminate_zeros()  # 문서마다 tf 상위 n개만 남기고 L1 정규화 (Anserini의 pruneToSize)
    for i in range(N):
        s, e = P.indptr[i], P.indptr[i + 1]; d = P.data[s:e]; d[np.argsort(-d, kind="stable")[n:]] = 0
    P.eliminate_zeros(); P = sp.diags(1 / np.maximum(P.sum(1).A1, 1e-9)) @ P
    for k in (5, 10, 20):
        X = []
        for i in range(len(qs)):
            rm = (sp.csr_matrix(S0[i, top[i, :k]]) @ P[top[i, :k]]).toarray().ravel()  # 상위 k문서의 BM25 점수로 가중한 P(w|D)의 합
            rm[np.argsort(-rm, kind="stable")[n:]] = 0; q = Qv[i].toarray().ravel()
            X.append(sp.csr_matrix(0.5 * q / max(q.sum(), 1) + 0.5 * rm / max(rm.sum(), 1e-9)))  # 원 질의 가중치 λ=0.5
        a, b10, b100, _ = ev((sp.vstack(X) @ W.T).toarray())
        print(f"{k:>3}{n:>4}{ci(a - n0):>24}{ci(b10 - r10):>24}{ci(b100 - r100):>24}{f'{(a > n0).sum()}/{(a < n0).sum()}':>10}")
        if k == 10 and n == 10: print("     e.g. q0 " + qs[0][:40] + " -> " + " ".join(iV[j] for j in X[0].indices[np.argsort(-X[0].data, kind="stable")][:12]))
print(f"elapsed={time.perf_counter() - t0:.0f}s")
```

```bash
python3 rm3.py scifact
python3 rm3.py korquad
```

### 실제 출력

데이터셋 내려받기 진행 막대와 경고 줄은 걷어 냈습니다. 나머지는 그대로입니다.

```text
check vs bm25s: max|diff|=1.79e-06
[scifact] docs=5183 queries=300 vocab=35868 feedback-eligible=0.997 | BM25 nDCG@10=0.6617 R@10=0.7739 R@100=0.8759
  k   n             dnDCG@10 %p                dR@10 %p               dR@100 %p   up/down
  5  10   -2.69 [ -4.60, -0.65]   +1.24 [ -1.39, +3.89]   +1.51 [ -0.37, +3.50]     41/51
 10  10   -3.98 [ -6.12, -1.88]   +1.68 [ -0.72, +4.33]   +1.84 [ -0.44, +4.00]     38/58
     e.g. q0 0-dimensional biomaterials show inductiv -> properties dimensional biomaterials inductive show us28 signaling stem blood limb bundles brain
 20  10   -4.60 [ -6.77, -2.52]   +0.52 [ -2.13, +3.27]   +1.84 [ -0.27, +4.01]     36/60
  5  20   -2.48 [ -4.16, -0.61]   +1.89 [ -0.66, +4.57]   +2.18 [ +0.40, +4.03]     37/48
 10  20   -3.15 [ -4.93, -1.18]   +1.18 [ -1.32, +3.87]   +2.01 [ +0.30, +3.90]     36/51
 20  20   -3.06 [ -5.10, -1.04]   -0.18 [ -3.00, +2.84]   +2.51 [ +0.64, +4.46]     37/48
elapsed=5s
check vs bm25s: max|diff|=7.56e-06
[korquad] docs=960 queries=5774 vocab=19278 feedback-eligible=0.992 | BM25 nDCG@10=0.9443 R@10=0.9879 R@100=0.9981
  k   n             dnDCG@10 %p                dR@10 %p               dR@100 %p   up/down
  5  10   -3.59 [ -3.96, -3.22]   -0.80 [ -1.07, -0.55]   -0.14 [ -0.26, -0.03]   166/663
 10  10   -5.89 [ -6.36, -5.44]   -1.49 [ -1.82, -1.18]   -0.07 [ -0.17, +0.03]   176/893
     e.g. q0 임종석이 여의도 농민 폭력 시위를 주도한 혐의로 지명수배 된 날은? -> 시위 임종석 반 서울 ᆫ 15 시리아 18 1989 경 분 ?
 20  10   -8.21 [ -8.76, -7.67]   -2.86 [ -3.29, -2.42]   -0.10 [ -0.21, +0.00]  180/1092
  5  20   -2.23 [ -2.55, -1.91]   -0.38 [ -0.61, -0.17]   -0.05 [ -0.14, +0.03]   179/501
 10  20   -4.18 [ -4.60, -3.76]   -0.80 [ -1.06, -0.54]   -0.03 [ -0.12, +0.07]   177/715
 20  20   -5.83 [ -6.33, -5.35]   -1.68 [ -2.04, -1.32]   -0.03 [ -0.10, +0.03]   171/856
elapsed=26s
```

1차 BM25의 scifact nDCG@10 0.6617은 BM25+ 글과 [고정 차원 임베딩은 긴 문서에서 먼저 무너지는가](/articles/paper-dense-capacity-doc-length)의 BM25 값과 넷째 자리까지 같습니다. 계산에 무작위가 들어가는 자리는 부트스트랩뿐이고, 패키지를 새로 깐 가상환경에서 다시 돌려 위 출력과 글자 그대로 같은 것을 확인했습니다.

## 두 코퍼스의 결과

### scifact

| k | n | nDCG@10 | R@10 | R@100 | 오름/내림 |
| --- | --- | --- | --- | --- | --- |
| 5 | 10 | −2.69 [−4.60, −0.65] | +1.24 [−1.39, +3.89] | +1.51 [−0.37, +3.50] | 41/51 |
| 10 | 10 | −3.98 [−6.12, −1.88] | +1.68 [−0.72, +4.33] | +1.84 [−0.44, +4.00] | 38/58 |
| 20 | 10 | −4.60 [−6.77, −2.52] | +0.52 [−2.13, +3.27] | +1.84 [−0.27, +4.01] | 36/60 |
| 5 | 20 | −2.48 [−4.16, −0.61] | +1.89 [−0.66, +4.57] | +2.18 [+0.40, +4.03] | 37/48 |
| 10 | 20 | −3.15 [−4.93, −1.18] | +1.18 [−1.32, +3.87] | +2.01 [+0.30, +3.90] | 36/51 |
| 20 | 20 | −3.06 [−5.10, −1.04] | −0.18 [−3.00, +2.84] | +2.51 [+0.64, +4.46] | 37/48 |

단위는 1차 BM25 대비 %p입니다. 문헌의 주장은 절반만 섰습니다. R@100은 여섯 칸 모두 올랐고, 확장어를 20개로 둔 세 칸은 구간이 0 위에 있습니다. 1차 BM25가 상위 100개 밖으로 놓친 정답 가운데 일부를 RM3가 안으로 끌어들였습니다. 그런데 nDCG@10은 여섯 칸 모두 구간이 0 아래이고, 상위 10개 안의 순위가 나빠졌습니다. R@10이 대체로 플러스인데 nDCG@10이 마이너스라는 것은, 정답이 상위 10개 안에 머물긴 하되 1·2위 자리에서 아래로 밀렸다는 뜻입니다.

Anserini 기본값 칸(k=10·n=10)은 nDCG@10 −3.98%p에 R@100 +1.84%p [−0.44, +4.00]였습니다. 기준선으로 가장 자주 쓰이는 설정이 이 코퍼스에서는 상위 10개를 확실히 잃고 상위 100개는 구별될 만큼 사지 못했습니다.

질의 수로 보면 모든 칸에서 내린 질의가 오른 질의보다 많습니다. 오른 질의는 36~41개로 거의 같고, 상위 문서를 늘릴수록 내린 질의가 늘었습니다(n=10에서 k=5 → 20이 51 → 60).

### KorQuAD

| k | n | nDCG@10 | R@10 | R@100 | 오름/내림 |
| --- | --- | --- | --- | --- | --- |
| 5 | 10 | −3.59 [−3.96, −3.22] | −0.80 [−1.07, −0.55] | −0.14 [−0.26, −0.03] | 166/663 |
| 10 | 10 | −5.89 [−6.36, −5.44] | −1.49 [−1.82, −1.18] | −0.07 [−0.17, +0.03] | 176/893 |
| 20 | 10 | −8.21 [−8.76, −7.67] | −2.86 [−3.29, −2.42] | −0.10 [−0.21, +0.00] | 180/1,092 |
| 5 | 20 | −2.23 [−2.55, −1.91] | −0.38 [−0.61, −0.17] | −0.05 [−0.14, +0.03] | 179/501 |
| 10 | 20 | −4.18 [−4.60, −3.76] | −0.80 [−1.06, −0.54] | −0.03 [−0.12, +0.07] | 177/715 |
| 20 | 20 | −5.83 [−6.33, −5.35] | −1.68 [−2.04, −1.32] | −0.03 [−0.10, +0.03] | 171/856 |

한국어 쪽은 모든 칸이 깎였습니다. nDCG@10은 가장 덜 깎인 k=5·n=20에서도 −2.23%p이고, Anserini 기본값 칸은 −5.89%p입니다. R@100은 살 것이 없었습니다. 1차 BM25의 R@100이 0.9981로, 5,774질의 가운데 정답이 상위 100개 밖에 있는 질의가 열한 개 남짓이었습니다.

KorQuAD 질문은 정답 문단을 보고 만들어져 질의 낱말 대부분이 정답 문단에 이미 있습니다. 1차 검색이 이렇게 높으면 질의를 상위 문서 쪽으로 끌어당기는 일은 정답 하나에 맞춰진 질의를 그 근처 문단들의 평균으로 흐리는 일이 됩니다. 오른 질의는 166~180개로 칸마다 거의 같고, 내린 질의가 501개에서 1,092개까지 늘어났습니다.

두 코퍼스 모두 같은 k에서 확장어를 10개에서 20개로 늘리면 손해가 줄었습니다(KorQuAD k=10에서 −5.89 → −4.18%p). 확장어 가중치의 합은 λ로 묶여 있어 낱말이 많아질수록 낱말 하나의 몫이 작아지고, 상위 문서에서 온 엉뚱한 낱말 하나가 순위를 끌고 갈 힘이 약해집니다.

### 확장어

`e.g. q0` 줄이 확장이 어디로 끌고 가는지를 보여 줍니다. scifact 첫 질의 「0-dimensional biomaterials show inductive properties」는 원래 낱말 다섯 뒤에 `us28 signaling stem blood limb bundles brain`이 붙었습니다. 상위 문서들의 주제인 줄기세포·신호 쪽 낱말이고, 질의의 「차원」·「생체재료」와는 다른 축입니다.

KorQuAD 첫 질의 「임종석이 여의도 농민 폭력 시위를 주도한 혐의로 지명수배 된 날은?」은 원래 낱말 뒤에 `반 서울 ᆫ 15 시리아 18 1989 경 분`이 붙었습니다. 따로 확인해 보니 「1989」·「서울」·「15」·「18」은 정답 문단에 있는 낱말이었습니다. 「시리아」는 정답 문단에 없고, 코퍼스에서 이 낱말이 든 문단 21개는 시리아 반정부 시위를 다룬 글들입니다. 질의의 「시위」가 그 문단들을 상위로 끌어올렸고, 그 문단들의 낱말이 다시 질의로 들어온 셈입니다. 「ᆫ」·「반」·「분」·「경」은 문서 10% 규칙을 빠져나간 형태소 조각입니다. 1차 검색이 정답을 잡고 있어도 상위 k개 안의 다른 문단이 확장어 몇 자리를 가져가고, 그 자리가 정답을 흐립니다.

## 꺾이는 지점

### 판정

한 줄로 적으면 이렇습니다. scifact에서 RM3는 확장어 20개부터 R@100을 2.01~2.51%p 샀지만, 그 칸들에서 nDCG@10을 2.48~3.15%p 냈고, 여섯 칸 가운데 nDCG@10이 공짜인 칸은 없었습니다. KorQuAD에서는 살 R@100이 남아 있지 않았고 nDCG@10이 2.23~8.21%p 깎였습니다.

꺾이는 지점을 확장어 수로 적으면 n=10과 20 사이입니다. n=10에서는 R@100 이득이 세 칸 모두 구간 안이고, n=20에서는 세 칸 모두 구간 밖입니다. 상위 문서 수 k는 R@100을 거의 안 움직였고(n=20에서 +2.18 · +2.01 · +2.51%p), nDCG@10의 손해만 키웠습니다. 그러니 이 코퍼스에서 RM3를 켠다면 k는 작게, n은 크게 두는 쪽이 덜 잃습니다.

### 밀집 쪽 피드백과의 대조

[상위 문서로 질의를 고쳐 쓰면 오르는가](/articles/lab-dense-pseudo-relevance-feedback)는 같은 두 코퍼스에서 MiniLM·e5-small의 질의 벡터에 상위 k문서 벡터의 평균을 섞었습니다. 그 글은 R@100을 재지 않았으므로 R@1·nDCG@10 쪽만 나란히 놓습니다.

| | 밀집 PRF (69번) | BM25+RM3 (이 글) |
| --- | --- | --- |
| 1차 검색 | MiniLM·e5-small | BM25 (Lucene 식) |
| 오른 칸 | 마흔 조합 중 R@1이 오른 칸 0 | scifact R@100만 여섯 중 셋(n=20) |
| KorQuAD nDCG@10 | 스무 칸 중 k=10·비율 0.1의 −0.06%p만 구간 안, 나머지 0 아래 | 여섯 칸 모두 −2.23~−8.21%p |
| scifact nDCG@10 | 비율 0.2~0.5부터 0 아래 | 여섯 칸 모두 −2.48~−4.60%p |

두 경로가 같은 쪽으로 나왔습니다. 1차 상위 문서로 질의를 고치는 일은 두 코퍼스 어디서도 상위 10개를 낫게 만들지 못했습니다. 다른 점은 BM25 쪽이 가장 약한 설정에서도 손해가 크다는 것입니다. 밀집 쪽은 섞는 비율 0.1에서 R@1 손해가 구간 안이었지만, RM3는 λ=0.5로 묶은 이 격자에서 가장 덜 깎는 칸도 2%p 넘게 잃었습니다. 대신 BM25 쪽만 R@100을 샀습니다. 낱말이 겹쳐야 점수가 나는 BM25에는 「새 낱말을 들인다」는 확장이 할 일이 있고, 이미 뜻으로 찾는 밀집 검색에는 그 할 일이 없었다고 읽힙니다.

### 쓸 자리

이 결과로는 BM25+RM3를 최종 순위로 쓸 근거가 없습니다. 쓸 자리가 있다면 재순위 앞의 1차 검색입니다. scifact에서 n=20이면 상위 100개에 정답이 2%p 남짓 더 들어오고, 상위 10개의 순서는 뒤의 재순위가 다시 매기므로 nDCG@10 손해가 그대로 남지 않습니다. 다만 [재순위 후보를 몇 개까지 넘길 것인가](/articles/lab-rerank-depth-tradeoff)는 같은 scifact에서 재순위의 이득이 후보 다섯 개에서 다 났다고 적었습니다. RM3가 상위 100개 안으로 새로 들인 정답은 대개 그보다 아래에 있을 것이라, 그 정답이 재순위의 손에 닿으려면 후보를 다섯보다 훨씬 깊이 넘겨야 하고 시간은 깊이에 비례해 늘어납니다. RM3가 산 R@100이 값을 하는지는 그 깊이를 감당하는 설계에서만 물을 수 있습니다.

1차 검색이 이미 정답을 거의 다 가져오는 한국어 독해형 코퍼스라면 켤 까닭이 없습니다. 이 판단은 1차 R@100이 높은 코퍼스에 한한 것이고, 질의가 짧고 문서와 다른 말을 쓰는 코퍼스에서는 다를 수 있습니다.

## 한계

### 확인되지 않은 것

- 두 원문을 열지 못했습니다. 논문이 보고한 수치와 그들이 쓴 k·n·λ를 확인하지 못했고, 구현은 Anserini 소스를 기준으로 삼았습니다. Anserini도 원문의 질의 우도 대신 BM25 점수를 문서 가중치로 쓰므로, 이 글의 RM3는 원래의 관련성 모델이 아니라 BM25 위의 실용판입니다.
- λ를 0.5 하나로 묶었습니다. λ를 0.7·0.9로 올려 원래 질의를 더 남기면 nDCG@10 손해가 줄어들 수 있고, 그때도 R@100 이득이 남는지는 재지 않았습니다.
- scifact는 질의 300개입니다. R@100 이득의 구간 아래쪽 끝이 +0.30~+0.64%p로 0에 가깝습니다.
- KorQuAD는 질의가 지문을 보고 만들어진 코퍼스라 1차 BM25가 이미 높습니다. 어휘가 덜 겹치는 한국어 질의, 예를 들어 [k1=1.2·b=0.75는 한국어에서도 최적인가](/articles/paper-bm25-parameter-defaults)가 쓴 KLUE-MRC에서는 다른 모양이 나올 수 있습니다.
- 한국어 확장어 후보에서 Anserini의 글자 수 규칙을 뺐습니다. 「ᆫ」·「반」 같은 한 글자 형태소가 확장어로 들어오는 것은 그 탓이고, 품사로 거르면 손해가 줄어들 수 있습니다. 이 글은 그 거르개를 시험하지 않았습니다.

### 측정 환경

- 측정일 2026-12-16, Linux 6.18 x86_64 컨테이너, Intel Xeon 2.30GHz 4코어
- Python 3.13.18, bm25s 0.3.17, kiwipiepy 0.26.0, datasets 5.2.0, numpy 2.5.5, scipy 1.18.1
- 데이터 `BeIR/scifact`(`b3b53356`)·`BeIR/scifact-qrels`(`2938d17d`) test, `KorQuAD/squad_kor_v1`(`01aad238`) validation
- 참조 구현 `castorini/anserini`의 `Rm3Reranker.java`·`BaseSearchArgs.java`(master, 2026-12-16에 읽음)
- 실행 시간은 데이터 적재와 kiwi 토큰화를 넣어 scifact 5초, KorQuAD 26초였습니다. 절대 시간은 이 컨테이너의 값이라 결론에 쓰지 않았습니다

---

읽어주셔서 감사합니다. 😊

**지난 글:** [BM25+의 하한 항: 긴 문서가 과하게 깎인다는 주장 — KorQuAD에서는 이득이 가장 긴 무리에 몰렸고, scifact에서는 어느 무리에서도 갈리지 않았다](/articles/paper-bm25-plus-long-docs)

**다음 글:** [정답 없이 질의 난이도를 맞힐 수 있는가: 논문 설정의 NQC는 거의 못 맞혔고, 1·2위 점수 차가 모든 조건에서 앞섰다](/articles/paper-query-performance-prediction)
