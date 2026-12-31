---
title: "곱 양자화(PQ): 같은 바이트면 int8과 1비트보다 나은가 — 48바이트에서 1비트를 크게 이긴 것은 KorQuAD뿐이었고, 평균을 빼 주자 그 차이의 9할이 사라졌다"
description: "384차원 임베딩을 48바이트로 줄이는 방법을 scifact와 KorQuAD에서 견줬다. PQ는 1비트를 24.7%p 앞섰지만 부호를 재기 전에 평균을 빼면 2.2%p로 줄었다. 코드북 393KB까지 세면 960문단에서는 int8보다 컸다."
author: "PALDYN Team"
pubDate: "2026-12-31"
category: "paper-notes"
level: "고급"
tags: ["곱양자화", "PQ", "양자화", "이진임베딩", "faiss", "벡터검색"]
featured: false
draft: false
---

임베딩을 줄여 담는 방법을 이 실험대에서 두 번 쟀습니다. [int8은 순위를 거의 안 건드렸고 1비트는 크게 흔들었습니다](/articles/lab-int8-quantization-ranking). 둘 다 숫자 하나하나를 거칠게 적는 방식입니다. **곱 양자화**(product quantization, PQ)는 다르게 줄입니다. 벡터를 짧은 토막으로 자르고, 토막마다 미리 만들어 둔 대표 벡터 가운데 가장 가까운 것의 번호만 적습니다. 벡터 검색 라이브러리에 거의 다 들어 있는 방식인데 그동안 비교에서 빠져 있었습니다.

그래서 벡터당 바이트 수를 맞춰 놓고 물었습니다. 48바이트를 쓸 때 PQ가 1비트 부호보다 순위를 덜 흔드는가?

결과를 먼저 적습니다. 영어 코퍼스 scifact에서는 PQ와 1비트가 구별되지 않았습니다(+0.45%p, 구간이 0에 걸침). 한국어 KorQuAD에서는 PQ가 24.71%p 앞섰습니다. 그런데 그 차이는 대부분 PQ가 잘해서가 아니라 1비트가 못해서 난 것이었습니다. 부호를 재기 전에 문서들의 평균을 빼 주는 한 줄을 더하자 PQ의 우위가 2.18%p로 줄었습니다. 그리고 대표 벡터를 담은 표가 393KB라, 960문단짜리 코퍼스에서는 PQ가 int8보다 더 많은 바이트를 썼습니다.

## 재현하는 주장

### 논문

원 논문은 Jégou, Douze, Schmid의 「Product Quantization for Nearest Neighbor Search」(IEEE TPAMI, 2011)입니다. 저자 페이지(`lear.inrialpes.fr`)와 HAL이 모두 이 환경의 프록시에서 막혀(CONNECT 403) 원문을 열지 못했고, arXiv에도 없습니다. 그래서 같은 저자들이 만든 라이브러리의 논문 「The Faiss library」(arXiv 2401.08281)가 전하는 주장으로 대신합니다. 이 글에는 원 논문의 수치가 없습니다.

그 논문에서 가져온 주장은 둘입니다.

1. 양자화 기반 검색은 곱 양자화가 나온 뒤로 이진 부호의 강력한 대안이 되었다.
2. 질의는 압축하지 않고 문서만 압축해서 재는 쪽이 더 정확하다. Faiss의 색인 대부분이 그렇게 한다.

첫 주장을 「벡터당 바이트 수가 같으면 PQ가 1비트보다 순위를 덜 흔든다」로 좁혀 재고, 둘째는 그대로 잽니다.

### 곱 양자화

384차원 벡터를 48토막으로 자르면 토막 하나가 8차원입니다. 토막 자리마다 코퍼스의 8차원 조각들을 k-평균으로 256무리로 묶고, 무리의 중심 256개를 표로 남깁니다. 이 표가 **코드북**입니다. 문서 벡터에는 토막마다 가장 가까운 중심의 번호만 적습니다. 번호가 256가지라 1바이트이므로 벡터 하나가 48바이트가 됩니다. 원래의 fp32 벡터는 1,536바이트입니다.

검색할 때는 번호를 중심으로 되돌려 벡터를 되살리고 질의와의 거리를 잽니다. 질의를 원본 그대로 쓰면 비대칭, 질의도 같은 코드북으로 압축해서 쓰면 대칭이라고 부릅니다. 바깥에서 보는 결과는 되살린 벡터와 직접 재는 것과 같으므로, 여기서는 되살려서 쟀습니다. 실제 라이브러리는 거리표를 미리 만들어 더 빨리 셉니다.

### 판정

잣대는 원본 fp32 전수 검색의 nDCG@10입니다. 같은 질의에 두 조건을 다 걸어 질의별로 빼고, 질의를 1,000번 다시 뽑아 평균 차이의 95% 구간을 냅니다. 구간이 0을 품으면 구별되지 않는다고 적습니다. 원본의 상위 10편을 몇 편이나 지켰는지(`keep10`)도 함께 냅니다.

## 실험 설계

### 코퍼스와 학습 표본

| 코퍼스 | 문서 | 질의 | 모델 | fp32 nDCG@10 |
| --- | ---: | ---: | --- | ---: |
| scifact (영어) | 5,183 | 300 | `all-MiniLM-L6-v2` | 0.6451 |
| KorQuAD (한국어) | 960 | 5,774 | `multilingual-e5-small` | 0.8806 |

두 모델 모두 384차원입니다. PQ는 다른 방식과 달리 코드북을 학습해야 하는데 두 코퍼스 모두 표본이 모자랍니다. faiss는 중심 하나에 39개, 곧 9,984개를 권하고 그보다 적으면 경고를 냅니다. scifact는 중심 하나에 20개, KorQuAD는 네 개가 채 안 됩니다. 그래서 KorQuAD에서는 학습 분할에서 검증 문단과 겹치지 않는 문단 2,000개를 따로 뽑아, 남의 문단으로 배운 코드북도 하나 만들었습니다.

### 비교 갈래

48바이트를 쓰는 방법을 다섯 가지 두고, 위아래로 바이트를 넓혔습니다.

- 부호(`sign`): 차원마다 양수인지 음수인지만 1비트로 남깁니다. 384차원이 48바이트입니다. 질의도 부호로 바꾸는 쪽이 `hamming`, 질의는 원본으로 두는 쪽이 `asym`입니다.
- 평균 뺀 부호(`sign-mean`): 문서 벡터의 평균을 먼저 빼고 부호를 냅니다. 계획에는 없던 갈래입니다.
- 앞 48차원 int8(`first 48d`): 뒤를 버리고 차원당 1바이트를 씁니다. 두 모델 다 앞에서 잘라 쓰도록 학습한 모델이 아닙니다.
- 주성분 48차원 int8(`PCA 48d`): 가장 많이 퍼진 방향 48개로 돌려서 남깁니다.
- PQ 48토막(`PQ48`): 위에 적은 방식입니다. 토막 수를 24·96·192로 바꾼 줄도 둡니다.

기준으로 int8 384차원(384바이트)을 함께 놓았습니다. 마지막 열 `rescore20`은 압축한 점수로 20편을 뽑고 fp32로 다시 채점한 nDCG@10입니다. [후보를 넓게 뽑고 원본으로 다시 채점하는 방식](/articles/lab-binary-embedding-rescoring)이 실제로 쓰이는 모양이기 때문입니다.

## 재현과 출력

### 벡터 만들기

```bash
pip install torch sentence-transformers datasets numpy faiss-cpu
python3 emb.py scifact
python3 emb.py korquad
python3 pq.py scifact
python3 pq.py korquad
```

`emb.py`는 문서·질의·학습용 문단의 벡터와 정답표를 저장합니다.

```python
import sys, time, numpy as np, torch
from datasets import load_dataset
from sentence_transformers import SentenceTransformer
torch.manual_seed(0); torch.set_num_threads(4); t0, name = time.perf_counter(), sys.argv[1]
def run(M, docs, qs, extra, pd="", pq=""):
    m = SentenceTransformer(M, device="cpu"); enc = lambda x: m.encode(x, batch_size=32, normalize_embeddings=True)
    return enc([pd + d for d in docs]), enc([pq + q for q in qs]), enc([pd + d for d in extra]) if extra else np.zeros((0, 384), "f4")
if name == "scifact":
    c = load_dataset("BeIR/scifact", "corpus")["corpus"]; ix = {str(d["_id"]): i for i, d in enumerate(c)}; g = {}
    qt = {str(q["_id"]): q["text"] for q in load_dataset("BeIR/scifact", "queries")["queries"]}
    for r in load_dataset("BeIR/scifact-qrels")["test"]: g.setdefault(str(r["query-id"]), []).append(ix[str(r["corpus-id"])])
    ids = sorted(g, key=int); gold = [g[q] for q in ids]
    D, Q, X = run("sentence-transformers/all-MiniLM-L6-v2", [(d["title"] + " " + d["text"]).strip() for d in c], [qt[q] for q in ids], [])
else:  # 학습용 문단 X는 KorQuAD 학습 분할에서 뽑는다(검증 문단과 겹치지 않는다)
    ds = load_dataset("KorQuAD/squad_kor_v1"); v = ds["validation"]; docs = sorted(set(v["context"])); pi = {p: i for i, p in enumerate(docs)}
    pool = sorted(set(ds["train"]["context"]) - set(docs)); extra = [pool[i] for i in np.random.default_rng(0).permutation(len(pool))[:2000]]
    gold = [[pi[c]] for c in v["context"]]; D, Q, X = run("intfloat/multilingual-e5-small", docs, list(v["question"]), extra, "passage: ", "query: ")
R = np.zeros((len(Q), len(D)), bool)
for i, x in enumerate(gold): R[i, x] = True
np.savez(name + ".npz", D=D, Q=Q, X=X, R=R); print(f"[{name}] docs={len(D)} queries={len(Q)} extra={len(X)} elapsed {time.perf_counter() - t0:.0f}s")
```

### 압축과 채점

`pq.py`:

```python
import sys, time, numpy as np, faiss
t0, name, SEED = time.perf_counter(), sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 1; faiss.omp_set_num_threads(4); z = np.load(name + ".npz"); D, Q, X, R = (z[k] for k in "DQXR"); N, d = D.shape
disc = 1 / np.log2(np.arange(2, 12)); ideal = np.array([disc[:min(n, 10)].sum() for n in R.sum(1)]); bs = np.random.default_rng(0).integers(0, len(Q), (1000, len(Q)))
top = lambda S, k=10: np.argsort(-S, 1, kind="stable")[:, :k]; ndcg = lambda o: (np.take_along_axis(R, o, 1) * disc).sum(1) / ideal
ci = lambda x: "{:+6.2f} [{:+6.2f}, {:+6.2f}]".format(*(100 * np.r_[x.mean(), np.percentile(x[bs].mean(1), [2.5, 97.5])]))
S0 = Q @ D.T; base = top(S0); y0 = ndcg(base); Y = {}
def report(n, S, B, table=0):  # S: 압축한 벡터로 낸 점수, B: 벡터당 바이트, table: 코드북처럼 한 번만 두는 바이트
    o = top(S); Y[n] = ndcg(o); c = top(S, 20); r = np.take_along_axis(c, top(np.take_along_axis(S0, c, 1)), 1); Y[n, 20] = ndcg(r)
    keep = np.mean([len(set(a) & set(b)) / 10 for a, b in zip(base, o)])
    print(f"{n:<24}{B:>5}{B + table / N:>7.0f}{keep:>8.4f}{Y[n].mean():>8.4f}  {ci(Y[n] - y0)}{Y[n, 20].mean():>9.4f}", flush=True)
l2 = lambda q, r: 2 * q @ r.T - (r ** 2).sum(1)  # 유클리드 거리의 순서(질의 쪽 상수는 순서를 안 바꾼다)
int8 = lambda A: np.round(A * 127 / np.abs(A).max()).astype(np.int8).astype(np.float32); sign = lambda A: np.where(A > 0, 1, -1).astype(np.float32)
def pq(train, M, seed=SEED):
    ix = faiss.IndexPQ(d, M, 8); ix.pq.cp.seed = seed; ix.pq.cp.min_points_per_centroid = 1; ix.train(train)
    return ix.sa_decode(ix.sa_encode(D)), ix.sa_decode(ix.sa_encode(Q))
print(f"[{name}] docs={N} queries={len(Q)} dim={d} fp32 nDCG@10={y0.mean():.4f}  |mean vector|={np.linalg.norm(D.mean(0)):.3f}  dims where 90% of docs share a sign: {np.mean(np.abs((D > 0).mean(0) - .5) >= .4):.1%}")
print(f"{'scheme':<24}{'B':>5}{'B+tbl':>7}{'keep10':>8}{'nDCG':>8}  {'diff vs fp32, %p':<24}{'rescore20':>9}")
report("int8 384d", Q @ int8(D).T, d); mu = D.mean(0); book = 256 * d * 4
report("sign hamming", sign(Q) @ sign(D).T, 48); report("sign asym", Q @ sign(D).T, 48)
report("sign-mean hamming", sign(Q - mu) @ sign(D - mu).T, 48, d * 4); report("sign-mean asym", (Q - mu) @ sign(D - mu).T, 48, d * 4)
cut = lambda A: A[:, :48] / np.linalg.norm(A[:, :48], axis=1, keepdims=True); report("first 48d int8", cut(Q) @ int8(cut(D)).T, 48)
P = np.linalg.svd(D - mu, full_matrices=False)[2][:48].T; report("PCA 48d int8", (Q - mu) @ P @ int8((D - mu) @ P).T, 48, 49 * d * 4)
for M in (24, 48, 96, 192):
    rec, qrec = pq(D, M); report(f"PQ{M}", l2(Q, rec), M, book)
    if M == 48: n2 = (rec ** 2).sum(1); print(f"  (PQ48 decoded squared length: mean {n2.mean():.3f}, sd {n2.std():.3f}; sd of fp32 score within a query: {S0.std(1).mean():.3f})")
    if M == 48: report("PQ48 both sides", l2(qrec, rec), M, book); report("PQ48 inner product", Q @ rec.T, M, book)
print("PQ48 nDCG by k-means seed:", " ".join(f"{ndcg(top(l2(Q, pq(D, 48, s)[0]))).mean():.4f}" for s in (1, 2, 3)))
if len(X): report("PQ48 other passages", l2(Q, pq(X, 48)[0]), 48, book); print("PQ48 - PQ48 other passages:", ci(Y["PQ48"] - Y["PQ48 other passages"]))
for n in ("sign hamming", "sign asym", "sign-mean hamming", "sign-mean asym", "PCA 48d int8", "PQ48 both sides", "PQ48 inner product"): print(f"PQ48 - {n:<20}{ci(Y['PQ48'] - Y[n])}")
print(f"PQ48 both sides - sign-mean hamming {ci(Y['PQ48 both sides'] - Y['sign-mean hamming'])}\nafter rescoring 20: PQ48 - sign-mean asym {ci(Y['PQ48', 20] - Y['sign-mean asym', 20])}   PQ48 - fp32 {ci(Y['PQ48', 20] - y0)}\nelapsed {time.perf_counter() - t0:.0f}s")
```

### 실제 출력

경고와 내려받기 안내, 진행 막대만 걷어 냈습니다. `B`는 벡터당 바이트, `B+tbl`은 코드북 같은 표를 문서 수로 나눠 더한 바이트입니다.

```text
[scifact] docs=5183 queries=300 extra=0 elapsed 91s
[korquad] docs=960 queries=5774 extra=2000 elapsed 167s

[scifact] docs=5183 queries=300 dim=384 fp32 nDCG@10=0.6451  |mean vector|=0.362  dims where 90% of docs share a sign: 0.8%
scheme                      B  B+tbl  keep10    nDCG  diff vs fp32, %p        rescore20
int8 384d                 384    384  0.9903  0.6448   -0.03 [ -0.36,  +0.30]   0.6451
sign hamming               48     48  0.5660  0.5881   -5.69 [ -8.10,  -3.39]   0.6335
sign asym                  48     48  0.6900  0.6228   -2.22 [ -4.19,  -0.35]   0.6453
sign-mean hamming          48     48  0.5583  0.5758   -6.93 [ -9.62,  -4.40]   0.6276
sign-mean asym             48     48  0.6767  0.6120   -3.31 [ -5.65,  -0.93]   0.6397
first 48d int8             48     48  0.3297  0.4397  -20.54 [-24.08, -16.82]   0.5568
PCA 48d int8               48     63  0.4923  0.4649  -18.02 [-21.99, -13.59]   0.5411
PQ24                       24    100  0.6410  0.5658   -7.93 [-10.47,  -5.52]   0.6363
PQ48                       48    124  0.7363  0.6273   -1.77 [ -3.46,  -0.11]   0.6447
  (PQ48 decoded squared length: mean 0.788, sd 0.047; sd of fp32 score within a query: 0.101)
PQ48 both sides            48    124  0.6333  0.5953   -4.98 [ -7.33,  -2.71]   0.6322
PQ48 inner product         48    124  0.7410  0.6145   -3.06 [ -4.58,  -1.41]   0.6400
PQ96                       96    172  0.8503  0.6437   -0.14 [ -1.22,  +0.95]   0.6451
PQ192                     192    268  0.9397  0.6481   +0.30 [ -0.29,  +0.91]   0.6451
PQ48 nDCG by k-means seed: 0.6273 0.6232 0.6173
PQ48 - sign hamming         +3.92 [ +1.62,  +6.36]
PQ48 - sign asym            +0.45 [ -1.58,  +2.52]
PQ48 - sign-mean hamming    +5.16 [ +2.71,  +7.64]
PQ48 - sign-mean asym       +1.54 [ -0.79,  +3.63]
PQ48 - PCA 48d int8        +16.25 [+11.90, +20.17]
PQ48 - PQ48 both sides      +3.21 [ +1.50,  +5.02]
PQ48 - PQ48 inner product   +1.29 [ -0.23,  +2.74]
PQ48 both sides - sign-mean hamming  +1.95 [ -0.78,  +4.50]
after rescoring 20: PQ48 - sign-mean asym  +0.50 [ -0.58,  +1.77]   PQ48 - fp32  -0.03 [ -0.53,  +0.41]
elapsed 16s

[korquad] docs=960 queries=5774 dim=384 fp32 nDCG@10=0.8806  |mean vector|=0.892  dims where 90% of docs share a sign: 69.8%
scheme                      B  B+tbl  keep10    nDCG  diff vs fp32, %p        rescore20
int8 384d                 384    384  0.9809  0.8802   -0.04 [ -0.14,  +0.06]   0.8806
sign hamming               48     48  0.2420  0.4316  -44.89 [-45.96, -43.83]   0.6625
sign asym                  48     48  0.3448  0.6029  -27.76 [-28.70, -26.81]   0.7870
sign-mean hamming          48     50  0.5323  0.7783  -10.23 [-10.89,  -9.65]   0.8681
sign-mean asym             48     50  0.6229  0.8282   -5.24 [ -5.72,  -4.79]   0.8782
first 48d int8             48     48  0.2630  0.5011  -37.94 [-38.99, -36.94]   0.7136
PCA 48d int8               48    126  0.4881  0.5738  -30.68 [-31.65, -29.80]   0.8280
PQ24                       24    434  0.6233  0.8152   -6.53 [ -7.02,  -6.01]   0.8745
PQ48                       48    458  0.7079  0.8500   -3.05 [ -3.45,  -2.65]   0.8784
  (PQ48 decoded squared length: mean 0.965, sd 0.025; sd of fp32 score within a query: 0.022)
PQ48 both sides            48    458  0.5857  0.7905   -9.01 [ -9.63,  -8.38]   0.8634
PQ48 inner product         48    458  0.6547  0.8058   -7.48 [ -8.03,  -6.95]   0.8763
PQ96                       96    506  0.8280  0.8738   -0.68 [ -0.93,  -0.42]   0.8803
PQ192                     192    602  0.9442  0.8805   -0.00 [ -0.14,  +0.14]   0.8806
PQ48 nDCG by k-means seed: 0.8500 0.8500 0.8496
PQ48 other passages        48    458  0.6758  0.8372   -4.33 [ -4.75,  -3.90]   0.8788
PQ48 - PQ48 other passages:  +1.28 [ +0.79,  +1.78]
PQ48 - sign hamming        +41.84 [+40.80, +42.90]
PQ48 - sign asym           +24.71 [+23.78, +25.64]
PQ48 - sign-mean hamming    +7.17 [ +6.61,  +7.78]
PQ48 - sign-mean asym       +2.18 [ +1.66,  +2.69]
PQ48 - PCA 48d int8        +27.62 [+26.77, +28.50]
PQ48 - PQ48 both sides      +5.96 [ +5.45,  +6.46]
PQ48 - PQ48 inner product   +4.42 [ +3.86,  +5.06]
PQ48 both sides - sign-mean hamming  +1.22 [ +0.50,  +2.01]
after rescoring 20: PQ48 - sign-mean asym  +0.02 [ -0.13,  +0.18]   PQ48 - fp32  -0.21 [ -0.33,  -0.11]
elapsed 11s
```

int8은 두 코퍼스 모두 원본과 구별되지 않습니다. 앞 글의 결과와 같습니다. 1비트 해밍의 scifact nDCG@10이 0.5881로 앞 글의 0.5844와 조금 다른 것은 해밍 거리에 동점이 많아서입니다. 이번에는 동점을 문서 번호 순으로 끊었습니다.

## 같은 48바이트

### 1비트와의 승부

질의를 원본으로 둔 조건끼리 견줍니다. 값은 원본과의 nDCG@10 차이입니다.

| 방식 | scifact | KorQuAD |
| --- | ---: | ---: |
| PQ48 | −1.77 | −3.05 |
| 부호 | −2.22 | −27.76 |
| 평균 뺀 부호 | −3.31 | −5.24 |
| PCA 48차원 int8 | −18.02 | −30.68 |
| 앞 48차원 int8 | −20.54 | −37.94 |

scifact에서 PQ48과 부호의 차이는 +0.45%p [−1.58, +2.52]로 구별되지 않습니다. k-평균의 시드를 바꾸면 PQ48이 0.6273, 0.6232, 0.6173으로 움직이는데, 부호의 0.6228이 그 안에 들어갑니다. KorQuAD에서는 24.71%p 차이로 PQ가 이깁니다. 질의까지 압축한 조건끼리 평균 뺀 부호와 견주면 KorQuAD에서 PQ가 1.22%p [+0.50, +2.01] 앞서고, scifact에서는 구별되지 않습니다.

### 평균 빼기

KorQuAD에서 부호가 무너진 까닭은 벡터의 모양에 있습니다. e5의 문서 벡터는 길이가 1인데 960개의 평균 벡터 길이가 0.892입니다. 문서들이 거의 한 방향에 몰려 있다는 뜻입니다. 그래서 384차원 가운데 69.8%에서 문서의 90% 이상이 같은 부호를 가집니다. 모두가 같은 값을 적는 비트는 아무것도 가르지 못하니, 48바이트를 들고도 쓸모 있는 비트는 훨씬 적은 셈입니다. scifact의 MiniLM은 평균 벡터 길이가 0.362이고 그런 차원이 0.8%뿐입니다.

평균을 빼면 부호가 고르게 갈립니다. KorQuAD의 비대칭 부호가 0.6029에서 0.8282로 오르고, PQ48과의 차이는 24.71%p에서 2.18%p [+1.66, +2.69]로 줄었습니다. 24.71 가운데 22.53, 약 91%가 평균 한 줄의 몫입니다. 코드북은 토막마다 실제 조각들이 모인 자리에 중심을 놓으므로 평균이 어디 있든 알아서 맞춥니다. PQ가 이긴 까닭의 대부분은 토막 내기가 아니라 이 자리 맞추기였습니다.

scifact에서는 평균을 빼는 것이 도움이 되지 않았습니다. 0.6228에서 0.6120으로 오히려 낮아졌습니다. 몰려 있지 않은 벡터에는 고칠 것이 없습니다. [평균과 공분산을 함께 펴는 화이트닝](/articles/paper-embedding-whitening)이 MiniLM의 검색을 내렸던 것과 같은 방향입니다.

### 줄인 차원

차원을 버리는 두 방법은 같은 48바이트로 훨씬 많이 잃었습니다. 앞 48차원만 남기면 scifact에서 20.54%p, 가장 좋은 방향 48개를 골라도 18.02%p입니다. 48개의 방향을 정밀하게 적는 것보다 384개의 방향을 거칠게 적는 편이 나았습니다. 앞에서 자르는 쪽은 [그렇게 자르도록 학습한 모델](/articles/paper-matryoshka-representation)이라면 달라질 수 있습니다.

## PQ 설정

### 토막 수

![PQ의 토막 수(벡터당 코드 바이트)에 따른 원본 대비 nDCG@10 차이. 24바이트에서 scifact −7.93, KorQuAD −6.53%p이고 48바이트에서 −1.77과 −3.05, 96바이트에서 −0.14와 −0.68, 192바이트에서 +0.30과 0.00으로 원본에 붙는다](/assets/posts/paper-product-quantization-bytes.svg)

scifact는 96바이트에서, KorQuAD는 192바이트에서 원본과 구별되지 않게 됐습니다. KorQuAD의 96바이트는 −0.68%p로 작지만 질의가 5,774개라 구간이 [−0.93, −0.42]로 0에서 떨어져 있습니다. 24바이트로 내려가면 둘 다 6%p 안팎이나 그 이상을 잃습니다.

코드북은 k-평균의 시드에 따라 달라지므로 시드를 2와 3으로 바꿔 한 번씩 더 돌렸습니다(`python3 pq.py scifact 2`). 원본과의 nDCG@10 차이(%p)입니다.

| 토막 수 | scifact 시드 1 · 2 · 3 | KorQuAD 시드 1 · 2 · 3 |
| --- | --- | --- |
| 24 | −7.93 · −9.20 · −10.26 | −6.53 · −5.95 · −6.28 |
| 48 | −1.77 · −2.19 · −2.78 | −3.05 · −3.06 · −3.10 |
| 96 | −0.14 · −0.17 · −0.53 | −0.68 · −0.82 · −1.05 |
| 192 | +0.30 · +0.14 · +0.09 | −0.00 · +0.05 · −0.17 |

판정이 바뀐 칸은 하나입니다. KorQuAD의 192바이트가 시드 3에서 −0.17%p [−0.31, −0.03]으로 간신히 0을 벗어났습니다. 나머지는 세 시드 모두 같은 판정이고, scifact에서 PQ48과 부호가 구별되지 않는 것(+0.45, +0.03, −0.55)도 KorQuAD에서 평균 뺀 부호를 2.1~2.2%p 앞서는 것도 그대로였습니다.

int8의 384바이트와 견주면 코드만으로는 절반에서 4분의 1로 같은 순위를 지켰습니다. 1비트가 갈 수 없는 자리이기도 합니다. 부호는 차원당 1비트가 끝이라 48바이트에 못박혀 있지만, PQ는 토막 수로 바이트와 품질을 바꿔 가며 고를 수 있습니다.

### 질의 압축

둘째 주장은 두 코퍼스에서 모두 재현됐습니다. 질의까지 압축하면 PQ48이 scifact에서 3.21%p [+1.50, +5.02], KorQuAD에서 5.96%p [+5.45, +6.46] 낮아집니다. 시드를 바꿔도 같은 판정입니다. 저장 바이트는 똑같습니다. 질의는 한 번 쓰고 버리는 벡터라 줄여서 얻는 저장 공간이 없으니, 거리표를 미리 만들어 둘 이유가 없다면 압축하지 않는 쪽이 맞습니다.

부호에서도 같습니다. `asym`이 `hamming`보다 네 조건 모두에서 높았습니다.

### 거리와 내적

길이가 1인 벡터끼리는 유클리드 거리로 줄을 세우나 내적으로 세우나 순서가 같습니다. 되살린 벡터에서는 그렇지 않았습니다. 같은 코드를 내적으로 채점하자 KorQuAD가 0.8500에서 0.8058로 4.42%p [+3.86, +5.06] 떨어졌습니다. 시드를 바꿔도 3.8~4.7%p였습니다. scifact에서는 세 시드 모두 구간이 0에 걸쳐 구별되지 않았습니다.

되살린 벡터는 중심들을 이어 붙인 것이라 길이가 1이 아니고, 문서마다 다릅니다. 중심에서 먼 조각이 많은 문서일수록 짧아집니다. KorQuAD에서 되살린 벡터의 길이 제곱은 표준편차가 0.025인데, 한 질의에서 문서들의 원본 점수가 퍼진 정도가 0.022입니다. 점수 차이만 한 잡음이 문서마다 하나씩 얹히는 셈입니다. 유클리드 거리는 식 안에서 그 길이를 되돌려 뺍니다. scifact는 점수가 0.101로 넓게 퍼져 있어 0.047의 길이 차이를 견뎠습니다.

faiss에서 PQ 색인을 만들 때 `METRIC_INNER_PRODUCT`를 고르면 이 자리에 섭니다. 정규화한 임베딩이라면 `METRIC_L2`가 이 두 코퍼스에서는 나았습니다.

## 코드북

### 실제 바이트

코드북은 토막 수와 상관없이 256 × 384 × 4 = 393,216바이트입니다. 토막을 잘게 내면 중심 하나는 짧아지고 표의 수는 늘어 곱이 그대로입니다. 작은 코퍼스에서는 이 표가 코드보다 큽니다.

| 방식 | 코드 | scifact 5,183편 | KorQuAD 960문단 |
| --- | ---: | ---: | ---: |
| 부호 | 48 | 48 | 48 |
| PQ48 | 48 | 124 | 458 |
| PQ96 | 96 | 172 | 506 |
| PQ192 | 192 | 268 | 602 |
| int8 | 384 | 384 | 384 |

KorQuAD에서는 PQ의 모든 줄이 int8보다 큽니다. 게다가 int8은 순위를 거의 안 건드렸으니 이 크기에서 PQ를 쓸 이유가 없습니다. scifact에서는 PQ96이 172바이트로 int8의 절반 아래이고 원본과 구별되지 않습니다.

아래는 잰 값이 아니라 나눗셈입니다. PQ192가 int8보다 작아지는 것은 문서가 2,048편을 넘을 때이고, 코드북이 PQ48 코드의 10% 아래로 묻히는 것은 81,920편부터입니다. 이 방식이 백만 벡터에서 쓰이는 까닭이 여기 있습니다.

### 학습 표본

KorQuAD에서 남의 문단 2,000개로 배운 코드북은 nDCG@10이 0.8372였습니다. 자기 960문단으로 배운 쪽보다 1.28%p [+0.79, +1.78] 낮습니다. 표본이 두 배인데도 그렇습니다. 중심 256개로 960조각을 묶으면 중심 하나가 네 조각도 안 맡으니, 자기 문단으로 배운 코드북은 그 문단들을 얼마쯤 외운 것입니다.

그 외움이 부정행위는 아닙니다. 색인할 문서로 코드북을 배우는 것이 보통의 쓰임이기 때문입니다. 다만 색인을 만든 뒤에 들어오는 새 문서는 남의 문단 쪽 처지에 놓입니다. 색인 직후의 품질을 재고 끝내면 그만큼 후하게 재는 것입니다.

## 결정 규칙

### 꺾이는 지점

한 줄로 적으면 이렇습니다. 벡터당 코드 96바이트까지는 scifact에서 공짜였고 KorQuAD에서도 1%p 안팎만 잃었으며, 48바이트로 내려가면 두 코퍼스 모두 원본과 갈라졌습니다.

### 쓸 자리

1. 문서가 수천 편이면 int8에서 멈춥니다. 코드북 값을 못 뽑고, 순위도 int8이 더 안전합니다.
2. 1비트를 쓰려면 평균 벡터의 길이부터 봅니다. 0.9 가까이 나오면 평균을 빼고 부호를 냅니다. 이 실험에서 가장 싼 개선이었습니다. 추가로 드는 것은 평균 벡터 하나, 1,536바이트입니다.
3. 원본을 디스크에 두고 다시 채점할 수 있으면 48바이트 안에서 PQ를 고집할 까닭이 적습니다. 상위 20편을 다시 채점하면 KorQuAD에서 PQ48이 0.8784, 평균 뺀 부호가 0.8782로 차이의 구간이 [−0.13, +0.18]입니다. scifact에서는 그 구간이 [−0.58, +1.77]입니다. 부호는 코드북을 배우지 않고 비트 연산으로 셀 수 있습니다.
4. 원본을 둘 수 없고 int8은 크다면 PQ를 96바이트 이상으로 씁니다. 그 사이를 고를 수 있다는 것이 1비트에 없는 PQ의 값입니다.

### 논문의 주장

「같은 바이트면 PQ가 낫다」는 조건을 달아야 섭니다. 코드 바이트만 세고 한쪽으로 몰린 임베딩에 평균 보정 없이 걸면 크게 맞고, 고르게 퍼진 임베딩에서는 1비트와 갈리지 않았습니다. 「질의는 압축하지 않는다」는 조건 없이 섰습니다.

## 한계와 측정 환경

### 한계

- 원 논문을 열지 못했습니다. 논문의 수치와는 대조하지 않았고, 주장도 저자들의 뒤 논문에서 옮겼습니다.
- PQ는 백만에서 십억 벡터를 겨냥한 방식입니다. 5,183편과 960문단은 코드북을 배우기에도 모자란 크기라, 큰 코퍼스에서의 품질은 이 글로 말할 수 없습니다. 표본이 넉넉하면 PQ가 지금보다 나을 수도 있고, 외움이 사라져 못할 수도 있습니다.
- 속도를 재지 않았습니다. 거리표와 비트 연산은 속도가 크게 다릅니다.
- 토막을 자르기 전에 벡터를 돌려 주는 변형(OPQ)과 역색인을 얹은 IVF-PQ는 재지 않았습니다. 역색인 쪽은 [ANN 알고리즘 글](/articles/vector-ann-algorithms)에 있습니다.
- 코퍼스마다 모델이 다릅니다. 부호가 무너진 것이 e5의 탓인지 한국어 탓인지는 가르지 않았고, 평균 벡터의 길이라는 성질까지만 말합니다.
- KorQuAD는 한 문단에서 질의가 여섯 개쯤 나와 질의끼리 독립이 아닙니다. 구간은 실제보다 조금 좁을 수 있습니다.

### 측정 환경

| 항목 | 값 |
| --- | --- |
| OS | Linux 6.18.44 x86_64 (컨테이너) |
| CPU | Intel Xeon @ 2.10GHz, 4 vCPU |
| Python | 3.13.18 |
| 패키지 | torch 2.16.0, sentence-transformers 6.3.0, faiss-cpu 1.16.1, datasets 5.2.0, numpy 2.6.0 |
| 모델 | `sentence-transformers/all-MiniLM-L6-v2` (`1110a243`), `intfloat/multilingual-e5-small` (`614241f6`) |
| 데이터 | `BeIR/scifact` (`b3b53356`), `BeIR/scifact-qrels` (`2938d17d`), `KorQuAD/squad_kor_v1` (`01aad238`) |
| 실행 시간 | 출력의 `elapsed` 줄 |
| 측정일 | 2026-12-31 |

위의 출력은 새 가상환경에 이 글의 `pip install` 줄로 깐 뒤, 실은 스크립트를 그대로 돌려 받은 것입니다. 앞서 한 번 더 돌린 실행과 견주면 시간을 빼고 모두 같았습니다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [정답 없이 질의 난이도를 맞힐 수 있는가: 논문 설정의 NQC는 거의 못 맞혔고, 1·2위 점수 차가 모든 조건에서 앞섰다](/articles/paper-query-performance-prediction)

**다음 글:** [ColBERTv2의 잔차 압축: 벡터를 20바이트로 줄이면 품질은 얼마나 깎이는가 — 1%p 안팎이었고, 중심 없이 부호만 남긴 16바이트보다 낫지 않았다](/articles/paper-colbert-residual-compression)
