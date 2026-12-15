---
title: "BM25+의 하한 항: 긴 문서가 과하게 깎인다는 주장 — KorQuAD에서는 이득이 가장 긴 무리에 몰렸고, scifact에서는 어느 무리에서도 갈리지 않았다"
description: "Lv & Zhai(CIKM 2011)의 BM25+는 tf 항에 하한 δ를 더해 긴 문서의 한 번 나온 낱말을 지킨다. 두 코퍼스를 정답 길이 사분위로 나눠 δ만 흔들었다. KorQuAD는 δ=1에서 가장 긴 무리가 +1.73%p, 가장 짧은 무리는 구별되지 않았고, scifact는 네 무리 모두 0을 품었다. bm25s의 bm25+는 δ를 모든 문서에 더해 순위가 δ=0과 같았다."
author: "PALDYN Team"
pubDate: "2026-12-16"
category: "paper-notes"
level: "고급"
tags: ["BM25", "BM25+", "문서길이", "논문재현", "KorQuAD", "scifact", "bm25s"]
featured: false
draft: false
---

BM25는 같은 낱말이 같은 횟수로 나와도 문서가 길면 점수를 깎습니다. 긴 문서는 낱말이 우연히 들어갈 기회가 많으니 한 번 나온 것의 무게를 덜어 주자는 장치이고, 그 덕분에 짧고 정확한 문서가 길고 산만한 문서에 묻히지 않습니다. 이 깎기가 어떤 식으로 생겼는지는 [BM25의 k1·b를 한국어에서 다시 쟀다](/articles/paper-bm25-saturation)에서 그림으로 그렸고, 희소 검색 전체의 자리는 [RAG 검색 전략](/articles/rag-retrieval-strategies)이 맡습니다.

이 글은 그 깎기가 지나치다는 논문 하나를 잽니다. 문서가 아주 길면 낱말이 한 번 나온 값이 0 가까이 내려가, 그 낱말이 아예 없는 짧은 문서와 거의 구별되지 않는다는 주장입니다. 논문은 tf 항 아래에 바닥을 깔아 고쳤고, 그 바닥이 실제로 긴 문서에서 이득을 내는지를 두 코퍼스의 길이 무리마다 봅니다.

결과를 먼저 적습니다. 한국어 KorQuAD에서는 주장대로 나왔습니다. 바닥 δ=1.0을 깔면 정답 문단이 가장 긴 무리의 nDCG@10이 1.73%p 오르고, 가장 짧은 무리는 구별되지 않았습니다. 영어 scifact에서는 네 무리 어디서도 0과 갈리지 않았습니다. 그리고 실험대를 세우다가 한 가지를 따로 확인했습니다. `bm25s`의 `method="bm25+"`는 δ를 문서마다가 아니라 모든 문서에 똑같이 더하므로, δ를 몇으로 두어도 순위가 δ=0과 같습니다.

## 재현하려는 주장

### 하한 항

Yuanhua Lv와 ChengXiang Zhai의 「Lower-Bounding Term Frequency Normalization」(CIKM 2011)입니다. BM25의 tf 항은 낱말이 문서에 몇 번 나왔는지(tf)를 문서 길이로 나눠 포화시킨 값입니다. 길이를 반영하는 부분이 $$k_1(1 - b + b\,|D|/\mathrm{avgdl})$$ 이고, 문서 길이 |D|가 평균 길이 avgdl보다 클수록 이 값이 커져 tf 항이 작아집니다. 논문의 관찰은 이 항이 |D|를 따라 끝없이 커지므로, 아주 긴 문서에서는 tf=1의 값이 0으로 다가간다는 것입니다. 그러면 「질의 낱말을 한 번 담은 긴 문서」와 「그 낱말을 아예 안 담은 문서」 사이의 간격이 사라집니다.

고친 방법이 **하한 항**입니다. 문서에 나온 질의 낱말마다 tf 항에 상수 δ를 더해, 한 번이라도 나왔으면 적어도 δ만큼은 받게 합니다. 식으로 적으면 이렇습니다.

$$\mathrm{BM25+}(q, D) = \sum_{w \in q \cap D} \log\frac{N+1}{df_w}\left(\frac{(k_1+1)\,tf_{w,D}}{k_1(1-b+b\,|D|/\mathrm{avgdl}) + tf_{w,D}} + \delta\right)$$

N은 문서 수, df는 그 낱말이 든 문서 수입니다. 합이 질의와 문서에 함께 있는 낱말(q ∩ D) 위에서만 돈다는 점이 이 식의 전부입니다. 나온 낱말만 δ를 받고 안 나온 낱말은 0이라, δ는 「나왔다」와 「안 나왔다」 사이에 최소 간격을 세웁니다. 이 하한 항을 더한 BM25를 BM25+라고 부릅니다.

### 원문과 식의 출처

계획대로 원문부터 열려고 했지만 닿지 못했습니다. 이 컨테이너에서 `dl.acm.org`, 저자 사본이 있을 법한 대학 호스트, 학술 검색 사이트가 전부 프록시에서 403이었고, 이 논문은 arXiv에 없습니다. 그래서 논문이 보고한 수치와 권장 δ는 원문으로 확인하지 못했고, 이 글에는 논문 수치를 싣지 않습니다.

식은 `bm25s` 0.3.17의 `_score_tfc_bm25plus`·`_score_idf_bm25plus`가 구현한 것을 따랐습니다. 그 함수의 주석은 BM25 변형들을 한자리에서 견준 Kamphuis 등(ECIR 2020)의 정리를 출처로 적습니다. idf는 $$\log((N+1)/df)$$, tf 항은 $$(k_1+1)\,tf / (\cdots + tf) + \delta$$ 로 위 식과 같습니다. 다만 합을 어느 낱말 위에서 도는지는 라이브러리와 위 식이 다르고, 그 차이가 아래 측정 설계의 셋째 소절입니다.

### 우리가 재는 것

논문의 주장을 한 문장으로 줄이면 「δ의 이득은 긴 문서에서 나온다」입니다. 그래서 전체 평균 하나가 아니라 **길이 무리**마다 이득을 봅니다. [고정 차원 임베딩은 긴 문서에서 먼저 무너지는가](/articles/paper-dense-capacity-doc-length)가 쓴 무리 설계를 그대로 가져와, 질의를 정답 문서의 길이로 네 무리로 나눕니다.

물음은 셋입니다.

1. δ를 깔면 전체 nDCG@10이 오르는가
2. 오른다면 그 이득이 정답이 가장 긴 무리에 몰리는가
3. δ를 키우면 어디서부터 짧은 무리가 손해를 보는가

판정은 nDCG@10의 짝지은 부트스트랩입니다. 같은 질의에서 두 조건의 점수를 빼고 그 차이를 1,000번 복원 추출해 95% 구간을 냅니다. 구간이 0을 품으면 구별되지 않는다고 적습니다. 근거는 [Recall@k·MRR·nDCG는 언제 서로 다른 결론을 내는가](/articles/bench-retrieval-eval-metrics)에 있습니다.

## 측정 설계

### 두 코퍼스와 길이 무리

코퍼스는 둘입니다. scifact는 과학 초록 5,183편에 테스트 질의 300개이고, 토큰은 `bm25s.tokenize`의 기본(소문자, 두 글자 이상, 영어 불용어 제거)입니다. KorQuAD 1.0은 검증 분할의 위키백과 문단 960개에 질의 5,774개이고, 토큰은 kiwipiepy 형태소입니다. 두 설정 모두 앞의 BM25 글들이 쓴 실험대와 같아, scifact의 Lucene 식 기준선이 84번 글의 BM25 값과 맞는지가 첫 검산입니다.

문서 길이는 84번 글과 달리 임베딩 토크나이저가 아니라 BM25가 보는 토큰 수로 셉니다. 길이 정규화 항의 |D|가 바로 이 값이라, 하한 항의 주장을 재는 자로는 이쪽이 맞습니다. 질의마다 정답 문서의 길이를 구하고(정답이 여럿이면 평균) 사분위로 네 무리를 만듭니다. scifact는 경계가 121·140·205토큰이고 가장 긴 정답이 742토큰, KorQuAD는 197·233·296토큰이고 가장 긴 정답이 1,396토큰입니다.

### δ만 흔드는 비교

`bm25s`의 기본(Lucene 식)에서 BM25+로 넘어가면 바뀌는 것이 셋입니다. idf가 $$\log(1 + (N-df+0.5)/(df+0.5))$$ 에서 $$\log((N+1)/df)$$ 로 바뀌고, tf 항에 $$(k_1+1)$$ 배율이 붙고, δ가 더해집니다. 이 셋을 한꺼번에 바꾸면 이득이 δ에서 왔는지 알 수 없습니다. 그래서 BM25+ 식에 δ=0을 넣은 것을 기준선으로 두고, 거기에 δ만 0.25·0.5·1.0·2.0으로 얹어 짝지은 차이를 냅니다. idf와 배율이 바꾼 몫은 「δ=0인 BM25+ − Lucene」 한 줄로 따로 봅니다.

k1과 b는 `bm25s` 기본값 1.5·0.75로 묶었습니다. δ가 k1·b와 어떻게 얽히는지는 이 글이 흔들지 않습니다.

점수는 문서×낱말 점수 행렬을 직접 만들어 냅니다. tf가 0이 아닌 칸에만 값을 넣고, 질의는 낱말 개수 벡터로 곱합니다. 직접 짠 행렬이 `bm25s`와 같은 점수를 내는지는 첫 50질의로 대조했습니다. Lucene 식과 δ=0인 BM25+에서 최대 차이가 1.79e-06~8.12e-06으로 float32 반올림 크기였습니다.

### bm25s의 δ

δ를 얹자 대조가 깨졌습니다. δ=1.0에서 `bm25s`와 직접 짠 행렬의 최대 차이가 scifact 68.2, KorQuAD 79.4였습니다. 원인은 `bm25s`의 `_build_nonoccurrence_array`였습니다. BM25+와 BM25L에서는 낱말마다 「tf=0일 때의 점수」 $$\mathrm{idf}_w \cdot \delta$$ 를 미리 계산해 두고, 질의를 받으면 그 질의 낱말들의 값을 더해 모든 문서의 점수에 얹습니다. 합이 q ∩ D가 아니라 q 전체 위에서 도는 셈입니다.

그렇게 되면 δ가 만드는 몫이 문서마다 같습니다. 낱말이 있는 문서는 그 칸에서 δ를 받고, 없는 문서는 nonoccurrence 배열에서 같은 δ를 받으니, 문서마다 $$\sum_{w \in q} \mathrm{idf}_w\,\delta$$ 라는 질의별 상수가 더해질 뿐입니다. 순위는 상수를 더해도 안 바뀝니다. 출력의 `per-query spread`가 그것을 잰 열입니다. `bm25s`의 δ=1.0 점수에서 직접 짠 δ=0 점수를 빼면, 한 질의 안에서 문서마다 남는 차이의 폭이 가장 커도 1.28e-05(scifact)·1.58e-05(KorQuAD)였습니다. 질의마다 상수 하나만 다르다는 뜻이고, 그래서 `bm25s`에서 `delta`를 바꿔 보는 것은 순위로는 아무 일도 안 합니다.

논문이 δ로 성능을 올렸다고 보고했다면 δ는 나온 낱말에만 붙어야 합니다. 모든 문서에 똑같이 붙는 δ는 순위를 못 바꾸므로 어떤 이득도 낼 수 없기 때문입니다. 이 글의 BM25+는 그래서 직접 짠 행렬, 곧 tf가 0이 아닌 칸에만 δ를 넣은 쪽입니다.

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
V = {w: i for i, w in enumerate(sorted({w for d in dt for w in d}))}
rows = [i for i, d in enumerate(dt) for w in d]; TF = sp.csr_matrix((np.ones(len(rows)), (rows, [V[w] for d in dt for w in d])), (len(dt), len(V)))
TF.sum_duplicates(); L = np.array([len(d) for d in dt], float); N, df = len(dt), np.bincount(TF.indices, minlength=len(V))
Qv = sp.csr_matrix([np.bincount([V[w] for w in q if w in V], minlength=len(V)) for q in qt_], dtype=float)
def W(method, delta=0.0, k1=1.5, b=0.75):  # 문서×낱말 점수 행렬 (tf>0인 칸만)
    M = TF.tocoo(); n = k1 * (1 - b + b * L[M.row] / L.mean())
    if method == "lucene": v = np.log(1 + (N - df[M.col] + .5) / (df[M.col] + .5)) * M.data / (M.data + n)
    else: v = np.log((N + 1) / df[M.col]) * ((k1 + 1) * M.data / (M.data + n) + delta)
    return sp.csr_matrix((v, (M.row, M.col)), M.shape)
G = np.zeros((len(qs), N)); [G.__setitem__((i, gs), 1.0) for i, gs in enumerate(gold)]
disc = 1 / np.log2(np.arange(2, 12)); idcg = np.array([disc[:min(len(gs), 10)].sum() for gs in gold])
def ndcg(S): return (np.take_along_axis(G, np.argsort(-S, 1, kind="stable")[:, :10], 1) * disc).sum(1) / idcg
def ci(x):  # 짝지은 차이의 평균과 부트스트랩 95% 구간 (1,000회, 시드 0)
    return "{:+6.2f}%p [{:+6.2f}, {:+6.2f}]".format(x.mean() * 100, *np.percentile(x[np.random.default_rng(0).integers(0, len(x), (1000, len(x)))].mean(1) * 100, [2.5, 97.5]))
for meth, dl in (("lucene", 0.0), ("bm25+", 0.0), ("bm25+", 1.0)):  # bm25s 점수와 대조 (첫 50질의)
    r = bm25s.BM25(method=meth, delta=dl); r.index(bm25s.tokenization.Tokenized([[V[w] for w in d] for d in dt], V), show_progress=False)
    ref = np.array([r.get_scores([V[w] for w in q if w in V]) for q in qt_[:50]]); gap = ref - (Qv[:50] @ W(meth, 0.0).T).toarray()
    print(f"check bm25s {meth:<6} delta={dl}: vs mine(delta) max|diff|={np.abs(ref - (Qv[:50] @ W(meth, dl).T).toarray()).max():.2e}"
          f" | vs mine(delta=0) per-query spread={np.ptp(gap, 1).max():.2e}")
glen = np.array([L[gs].mean() for gs in gold]); qb = np.quantile(glen, [.25, .5, .75]); grp = np.digitize(glen, qb, right=True)
print(f"[{name}] docs={N} queries={len(qs)} tok/doc mean={L.mean():.1f} max={L.max():.0f} | gold-length edges={qb.round(0)} max={glen.max():.0f}")
k1, b = 1.5, 0.75; f1 = lambda l: (k1 + 1) / (1 + k1 * (1 - b + b * l / L.mean()))  # tf=1의 tf 항(δ 전)
print("tf=1 term at length " + " ".join(f"{l:.0f}:{f1(l):.3f}" for l in [L.min(), L.mean(), *qb, L.max()]))
S = {"lucene": ndcg((Qv @ W("lucene").T).toarray()), **{d: ndcg((Qv @ W("bm25+", d).T).toarray()) for d in (0.0, 0.25, 0.5, 1.0, 2.0)}}
print(f"nDCG@10 lucene={S['lucene'].mean():.4f} " + " ".join(f"d={d}:{S[d].mean():.4f}" for d in (0.0, 0.25, 0.5, 1.0, 2.0)))
print(f"plus(d=0)-lucene  all {ci(S[0.0] - S['lucene'])}")
for d in (0.25, 0.5, 1.0, 2.0):
    print(f"delta={d:<4}-d0  all {ci(S[d] - S[0.0])}")
    for q in range(4): m = grp == q; print(f"   Q{q + 1} n={m.sum():4d} len<={[*qb, glen.max()][q]:5.0f} d0={S[0.0][m].mean():.4f} {ci((S[d] - S[0.0])[m])}")
print(f"elapsed={time.perf_counter() - t0:.0f}s")
```

```bash
python3 bp.py scifact
python3 bp.py korquad
```

### 실제 출력

데이터셋 내려받기 진행 막대와 경고 줄은 걷어 냈습니다. 나머지는 그대로입니다.

```text
check bm25s lucene delta=0.0: vs mine(delta) max|diff|=1.79e-06 | vs mine(delta=0) per-query spread=2.25e-06
check bm25s bm25+  delta=0.0: vs mine(delta) max|diff|=4.30e-06 | vs mine(delta=0) per-query spread=7.28e-06
check bm25s bm25+  delta=1.0: vs mine(delta) max|diff|=6.82e+01 | vs mine(delta=0) per-query spread=1.28e-05
[scifact] docs=5183 queries=300 tok/doc mean=156.7 max=1090 | gold-length edges=[121. 140. 205.] max=742
tf=1 term at length 30:1.572 157:1.000 121:1.115 140:1.050 205:0.878 1090:0.272
nDCG@10 lucene=0.6617 d=0.0:0.6649 d=0.25:0.6627 d=0.5:0.6645 d=1.0:0.6641 d=2.0:0.6536
plus(d=0)-lucene  all  +0.32%p [ -0.01,  +0.74]
delta=0.25-d0  all  -0.22%p [ -0.76,  +0.25]
   Q1 n=  75 len<=  121 d0=0.6242  -0.46%p [ -1.26,  +0.00]
   Q2 n=  77 len<=  140 d0=0.6382  -0.98%p [ -2.59,  +0.46]
   Q3 n=  74 len<=  205 d0=0.6602  +0.20%p [ -0.12,  +0.73]
   Q4 n=  74 len<=  742 d0=0.7385  +0.40%p [ +0.00,  +1.16]
delta=0.5 -d0  all  -0.03%p [ -0.67,  +0.57]
   Q1 n=  75 len<=  121 d0=0.6242  -0.30%p [ -1.26,  +0.32]
   Q2 n=  77 len<=  140 d0=0.6382  -0.59%p [ -2.70,  +1.26]
   Q3 n=  74 len<=  205 d0=0.6602  +0.42%p [ -0.40,  +1.47]
   Q4 n=  74 len<=  742 d0=0.7385  +0.37%p [ -0.07,  +1.15]
delta=1.0 -d0  all  -0.08%p [ -1.08,  +1.06]
   Q1 n=  75 len<=  121 d0=0.6242  -0.03%p [ -1.61,  +1.65]
   Q2 n=  77 len<=  140 d0=0.6382  -0.58%p [ -3.05,  +1.74]
   Q3 n=  74 len<=  205 d0=0.6602  +1.67%p [ -0.09,  +3.79]
   Q4 n=  74 len<=  742 d0=0.7385  -1.34%p [ -3.55,  +1.03]
delta=2.0 -d0  all  -1.12%p [ -2.47,  +0.28]
   Q1 n=  75 len<=  121 d0=0.6242  -1.56%p [ -3.88,  +0.57]
   Q2 n=  77 len<=  140 d0=0.6382  -1.24%p [ -4.38,  +1.81]
   Q3 n=  74 len<=  205 d0=0.6602  +0.77%p [ -1.53,  +3.29]
   Q4 n=  74 len<=  742 d0=0.7385  -2.46%p [ -5.26,  +0.45]
elapsed=5s
check bm25s lucene delta=0.0: vs mine(delta) max|diff|=7.56e-06 | vs mine(delta=0) per-query spread=8.74e-06
check bm25s bm25+  delta=0.0: vs mine(delta) max|diff|=8.12e-06 | vs mine(delta=0) per-query spread=1.42e-05
check bm25s bm25+  delta=1.0: vs mine(delta) max|diff|=7.94e+01 | vs mine(delta=0) per-query spread=1.58e-05
[korquad] docs=960 queries=5774 tok/doc mean=270.5 max=1396 | gold-length edges=[197. 233. 296.] max=1396
tf=1 term at length 124:1.322 270:1.000 197:1.139 233:1.067 296:0.959 1396:0.348
nDCG@10 lucene=0.9443 d=0.0:0.9445 d=0.25:0.9488 d=0.5:0.9497 d=1.0:0.9500 d=2.0:0.9492
plus(d=0)-lucene  all  +0.02%p [ -0.03,  +0.07]
delta=0.25-d0  all  +0.43%p [ +0.31,  +0.56]
   Q1 n=1461 len<=  197 d0=0.9596  +0.03%p [ -0.15,  +0.21]
   Q2 n=1452 len<=  233 d0=0.9395  +0.21%p [ +0.02,  +0.42]
   Q3 n=1428 len<=  296 d0=0.9517  +0.44%p [ +0.19,  +0.69]
   Q4 n=1433 len<= 1396 d0=0.9272  +1.05%p [ +0.74,  +1.36]
delta=0.5 -d0  all  +0.51%p [ +0.36,  +0.67]
   Q1 n=1461 len<=  197 d0=0.9596  +0.04%p [ -0.19,  +0.29]
   Q2 n=1452 len<=  233 d0=0.9395  +0.24%p [ -0.03,  +0.53]
   Q3 n=1428 len<=  296 d0=0.9517  +0.43%p [ +0.14,  +0.75]
   Q4 n=1433 len<= 1396 d0=0.9272  +1.35%p [ +0.99,  +1.71]
delta=1.0 -d0  all  +0.54%p [ +0.37,  +0.74]
   Q1 n=1461 len<=  197 d0=0.9596  -0.18%p [ -0.47,  +0.10]
   Q2 n=1452 len<=  233 d0=0.9395  +0.14%p [ -0.17,  +0.46]
   Q3 n=1428 len<=  296 d0=0.9517  +0.51%p [ +0.12,  +0.89]
   Q4 n=1433 len<= 1396 d0=0.9272  +1.73%p [ +1.26,  +2.19]
delta=2.0 -d0  all  +0.46%p [ +0.25,  +0.70]
   Q1 n=1461 len<=  197 d0=0.9596  -0.39%p [ -0.74,  -0.05]
   Q2 n=1452 len<=  233 d0=0.9395  +0.05%p [ -0.35,  +0.44]
   Q3 n=1428 len<=  296 d0=0.9517  +0.41%p [ -0.03,  +0.83]
   Q4 n=1433 len<= 1396 d0=0.9272  +1.82%p [ +1.27,  +2.39]
elapsed=10s
```

Lucene 식 기준선 nDCG@10은 scifact 0.6617로, 84번 글이 같은 `bm25s` 기본값으로 낸 원본 조건의 BM25 값과 넷째 자리까지 같습니다. 계산에 무작위가 들어가는 자리가 부트스트랩뿐이라 같은 명령은 같은 숫자를 냅니다. 패키지를 새로 깐 가상환경에서 다시 돌려, 마지막 `elapsed` 줄(KorQuAD 10초 대 11초)을 빼고는 위 출력과 글자 그대로 같은 것을 확인했습니다. 결론의 흔들림은 실행이 아니라 질의를 다시 뽑는 부트스트랩 구간이 말합니다.

## 길이 무리별 이득

### KorQuAD

δ=0인 BM25+에서 Lucene 식으로 돌아가는 차이는 +0.02%p [−0.03, +0.07]로 없습니다. idf와 배율을 바꾼 것은 이 코퍼스에서 순위를 거의 안 건드렸고, 아래의 이득은 모두 δ에서 온 것입니다.

| δ | 전체 | 무리 1 (~197) | 무리 2 (~233) | 무리 3 (~296) | 무리 4 (~1,396) |
| --- | --- | --- | --- | --- | --- |
| 0.25 | +0.43 [+0.31, +0.56] | +0.03 [−0.15, +0.21] | +0.21 [+0.02, +0.42] | +0.44 [+0.19, +0.69] | +1.05 [+0.74, +1.36] |
| 0.5 | +0.51 [+0.36, +0.67] | +0.04 [−0.19, +0.29] | +0.24 [−0.03, +0.53] | +0.43 [+0.14, +0.75] | +1.35 [+0.99, +1.71] |
| 1.0 | +0.54 [+0.37, +0.74] | −0.18 [−0.47, +0.10] | +0.14 [−0.17, +0.46] | +0.51 [+0.12, +0.89] | +1.73 [+1.26, +2.19] |
| 2.0 | +0.46 [+0.25, +0.70] | −0.39 [−0.74, −0.05] | +0.05 [−0.35, +0.44] | +0.41 [−0.03, +0.83] | +1.82 [+1.27, +2.39] |

단위는 δ=0 대비 nDCG@10 %p이고 괄호 안이 95% 구간입니다. 주장한 모양이 그대로 나왔습니다. 어느 δ에서나 이득이 무리 번호를 따라 커지고, 가장 긴 넷째 무리가 1.05~1.82%p로 가장 큽니다. 가장 짧은 첫째 무리는 δ=1.0까지 구간이 0을 품습니다. δ=1.0의 전체 이득 +0.54%p 가운데 넷째 무리가 차지하는 몫을 무리 크기로 가중해 셈하면 약 8할입니다. 전체 평균으로 보면 반 %p짜리 작은 개선이지만, 그 개선은 긴 문단을 정답으로 가진 질의에 몰려 있습니다.

δ=0일 때의 무리별 값도 볼 만합니다. 넷째 무리의 nDCG@10이 0.9272로 네 무리 중 가장 낮고, 첫째 무리가 0.9596으로 가장 높습니다. KorQuAD에서는 긴 정답 문단이 실제로 찾기 어려운 쪽이었고, δ는 바로 그 무리를 끌어올렸습니다.

### scifact

영어 쪽은 아무것도 갈리지 않았습니다. 전체 차이가 δ=0.25·0.5·1.0에서 −0.22·−0.03·−0.08%p로 0 근처이고, 무리별로도 구간이 전부 0을 품습니다. δ=0.25의 첫째 무리(−0.46%p [−1.26, +0.00])와 넷째 무리(+0.40%p [+0.00, +1.16])가 구간 끝이 0에 닿아 있어 방향만 보면 주장과 같지만, δ=1.0에서는 넷째 무리가 −1.34%p로 뒤집힙니다. 질의가 300개라 무리 하나가 74~77개이고, 이 크기에서 보이는 무리별 차이는 부호까지 흔들립니다.

KorQuAD와 반대로 scifact에서는 δ=0의 넷째 무리가 0.7385로 가장 높습니다. 84번 글이 본 것과 같습니다. 이 코퍼스에서는 긴 초록이 질의와 맞을 낱말을 더 많이 품은 쉬운 표적이고, 그래서 길이가 깎아 먹을 몫이 처음부터 작았습니다. 바로잡을 손해가 없으니 하한 항이 벌 것도 없습니다.

idf와 배율을 바꾼 몫은 scifact에서 +0.32%p [−0.01, +0.74]로 δ의 어느 칸보다 컸습니다. 구간 아래쪽 끝이 0에 닿아 구별된다고는 못 하지만, `bm25s`로 `method="bm25+"`를 켜 본 사람이 보는 차이는 실은 δ가 아니라 이 몫입니다.

### tf=1 항의 크기

두 코퍼스가 갈린 까닭을 하한 항이 겨누는 양 자체에서 찾아봤습니다. 출력의 `tf=1 term at length` 줄은 낱말이 한 번 나왔을 때의 tf 항($$(k_1+1)/(1+k_1(1-b+b\,|D|/\mathrm{avgdl}))$$, δ를 더하기 전)을 길이마다 계산한 것입니다. 평균 길이 문서에서 정확히 1이 되는 값입니다.

| | 가장 짧은 문서 | 평균 | 정답 Q3 경계 | 가장 긴 문서 |
| --- | ---: | ---: | ---: | ---: |
| scifact | 1.572 (30토큰) | 1.000 (157) | 0.878 (205) | 0.272 (1,090) |
| KorQuAD | 1.322 (124토큰) | 1.000 (270) | 0.959 (296) | 0.348 (1,396) |

논문이 걱정한 「0 가까이」는 두 코퍼스 어디에도 없습니다. 가장 긴 문서도 평균의 4~7배라 tf=1 항이 0.27~0.35에서 멈춥니다. 그런데도 KorQuAD에서는 δ가 넷째 무리에서 분명히 벌었습니다. 0에 닿지 않아도, 긴 문단의 한 번 나온 낱말이 짧은 문단의 같은 낱말보다 3분의 1 남짓으로 깎이는 것만으로 순위가 뒤틀릴 수 있었다는 뜻입니다.

두 코퍼스가 갈린 것은 길이 분포보다 질의 쪽으로 설명하는 편이 맞아 보입니다. δ는 나온 질의 낱말마다 같은 몫을 더하므로, 결국 질의 낱말을 몇 종류나 담았는지에 점수를 더 주는 장치입니다. [BM25의 k1·b를 한국어에서 다시 쟀다](/articles/paper-bm25-saturation)는 KorQuAD의 최적 k1이 0.3이라고 적었습니다. 작은 k1 역시 되풀이 횟수보다 담은 종류 수를 보는 설정이고, 질문이 지문을 보고 만들어져 질의 낱말을 골고루 담은 문단이 정답인 KorQuAD에서 그쪽이 이겼습니다. scifact에서는 [k1=1.2·b=0.75는 한국어에서도 최적인가](/articles/paper-bm25-parameter-defaults)의 격자 최적이 k1=1.5·b=0.8로 `bm25s` 기본값 근처였습니다. δ가 이긴 자리와 작은 k1이 이긴 자리가 같다는 것은 우리 두 실험을 나란히 놓은 짐작이고, k1을 바꿔 가며 δ를 다시 재는 실험은 이 글이 돌리지 않았습니다.

## 꺾이는 지점

### δ 격자

KorQuAD에서 δ는 1.0까지 공짜였고 2.0에서 짧은 무리가 값을 치르기 시작했습니다. δ=1.0까지는 네 무리 어디서도 구간이 0 아래로 나가지 않고, δ=2.0에서 첫째 무리가 −0.39%p [−0.74, −0.05]로 처음 0 아래에 섰습니다. 전체 이득은 δ=0.25에서 +0.43%p를 거의 다 내고 0.5·1.0에서 +0.51·+0.54%p로 더디게 붙다가 2.0에서 +0.46%p로 꺾였습니다. 넷째 무리는 δ=2.0에서도 +1.82%p로 계속 오르지만, 그만큼을 첫째 무리가 내주기 시작한 자리입니다.

한 줄로 적으면 이렇습니다. 이 한국어 코퍼스에서 δ는 0.25에서 이미 가장 큰 전체 이득(+0.54%p)의 8할을 내고 1.0까지는 어느 무리에도 손해가 없으며, 2.0부터 가장 짧은 정답 무리가 0.39%p를 잃습니다.

scifact에서는 꺾일 곡선 자체가 없었습니다. δ=2.0에서 전체가 −1.12%p [−2.47, +0.28]로 내려가는 쪽으로 기울지만 아직 구간 안이고, 그 아래 δ는 전부 0 근처입니다. 이 영어 코퍼스에서는 δ를 어디에 두어도 구별되는 이득이 없고, 2.0은 손해 쪽으로 기우는 첫 칸입니다.

### 논문 주장과의 대조

| 주장 | KorQuAD (kiwi 형태소) | scifact (영어 공백 토큰) |
| --- | --- | --- |
| δ를 깔면 BM25가 오른다 | δ=0.25~2.0 모두 +0.43~+0.54%p, 구간이 0 위 | δ=0.25~1.0이 −0.22~−0.03%p, 전부 0을 품음 |
| 이득은 긴 문서에서 나온다 | 넷째 무리 +1.05~+1.82%p, 첫째 무리 −0.39~+0.04%p | 무리별 부호가 δ마다 바뀜, 전부 0을 품음 |
| 긴 문서에서 tf=1 항이 0에 다가간다 | 가장 긴 문단(평균의 5.2배)에서 0.348 | 가장 긴 초록(평균의 7.0배)에서 0.272 |

주장의 방향은 KorQuAD에서 재현됐고 scifact에서는 재현되지 않았습니다. 재현되지 않은 쪽은 주장과 반대로 나온 것이 아니라 갈릴 만큼 크지 않았습니다. 논문 수치와는 나란히 놓지 못했습니다. 원문을 열지 못해 논문이 어떤 컬렉션에서 몇 점을 냈는지 확인할 길이 없었습니다.

실무로 옮기면, 문단 길이가 고르지 않은 한국어 코퍼스에서 BM25+를 시험할 값어치는 있고 δ는 0.25~1.0 사이면 충분합니다. 다만 `bm25s`에서는 `method="bm25+"`와 `delta`만으로는 그 시험이 안 됩니다. δ가 순위에 닿으려면 tf가 0이 아닌 칸에만 δ를 넣는 점수를 따로 만들어야 하고, 위 재현 블록의 `W` 함수가 그 한 가지 방법입니다. 같은 식이라도 구현마다 다르게 굴 수 있다는 것은 [BM25 구현 셋](/articles/bench-bm25-implementations)이 idf 바닥값으로 이미 한 번 본 일입니다.

## 한계

### 확인되지 않은 것

- 원문을 열지 못했습니다. 논문의 수치와 권장 δ, 합이 q ∩ D 위에서 도는지를 원문 문장으로 확인하지 못했고, 마지막 것은 「모든 문서에 같은 δ는 순위를 못 바꾼다」는 산술로 갈음했습니다.
- k1·b를 `bm25s` 기본값 1.5·0.75에 묶었습니다. KorQuAD의 최적 k1이 0.3이라는 앞 글의 결과를 생각하면, 최적 k1에서 δ의 이득은 더 작을 수 있습니다. δ와 작은 k1이 같은 것을 고치는지는 재지 않았습니다.
- 길이 무리는 문서의 길이만이 아니라 문서의 성격도 함께 가릅니다. 84번 글처럼 같은 문서를 잘라 길이만 바꾸는 대조군은 이 글에 없습니다.
- 두 코퍼스 모두 가장 긴 문서가 평균의 5~7배입니다. 웹 문서처럼 길이의 폭이 수십 배인 코퍼스에서 논문이 그린 「0 가까이」가 실제로 생기는지는 이 글로는 말할 수 없습니다.
- scifact는 질의 300개라 무리 하나가 75개 안팎입니다. 「갈리지 않았다」는 효과가 없다는 뜻이 아니라 이 크기로는 구별되지 않는다는 뜻입니다.
- KorQuAD 토큰에는 조사·어미 형태소가 그대로 들어 있습니다. δ는 이런 낱말에도 붙으므로, 불용어를 거른 토큰에서 이득의 크기가 달라질 수 있습니다.

### 측정 환경

- 측정일 2026-12-16, Linux 6.18 x86_64 컨테이너, Intel Xeon 2.30GHz 4코어
- Python 3.13.18, bm25s 0.3.17, kiwipiepy 0.26.0, datasets 5.2.0, numpy 2.5.5, scipy 1.18.1
- 데이터 `BeIR/scifact`(`b3b53356`)·`BeIR/scifact-qrels`(`2938d17d`) test, `KorQuAD/squad_kor_v1`(`01aad238`) validation
- 실행 시간은 데이터 적재와 kiwi 토큰화를 넣어 scifact 5초, KorQuAD 10초였습니다. 절대 시간은 이 컨테이너의 값이라 결론에 쓰지 않았습니다

---

읽어주셔서 감사합니다. 😊

**지난 글:** [평균·CLS·최댓값 풀링: Sentence-BERT의 순서는 검색에서도 서는가 — 평균이 이긴 것은 평균으로 학습한 모델에서였고, 최댓값은 어디서나 꼴찌였다](/articles/paper-sbert-pooling-strategies)

**다음 글:** [RM3 질의 확장: BM25에서는 recall을 사는가 — scifact에서는 확장어 20개로 상위 100개 recall을 2%p 샀고 상위 10개 순위로 그보다 많이 냈다, KorQuAD에서는 모든 칸이 깎였다](/articles/paper-rm3-bm25-expansion)
