---
title: "질의가 문단을 안 닮은 한국어 코퍼스: BM25와 임베딩의 순위가 뒤집혔고, 둘을 합쳐도 임베딩 하나를 넘지 못했다"
description: "KorQuAD에서 형태소 BM25는 e5-small을 nDCG@10 6.37%p 이겼다. 질의와 정답 문단의 형태소 겹침이 0.768에서 0.470으로 낮은 Ko-StrategyQA에서는 18.37%p 졌고, RRF의 최적 BM25 가중치도 0.9에서 0으로 내려갔다. 3,000편 기준으로 뒤집힘의 넷 중 셋은 겹침 구성만으로 설명됐다."
author: "PALDYN Team"
pubDate: "2026-12-24"
category: "lab-notes"
level: "중급"
tags: ["BM25", "임베딩검색", "하이브리드검색", "RRF", "Ko-StrategyQA", "KorQuAD"]
featured: false
draft: false
---

[지난 글](/articles/lab-sentence-splitter-error-cost)까지 이 실험대의 한국어 쪽은 거의 전부 KorQuAD 하나였습니다. KorQuAD의 질문은 사람이 문단을 읽고 만든 것이라 질문의 낱말이 정답 문단에 그대로 나옵니다. 낱말이 겹쳐야 점수를 주는 BM25에 유리한 자리이고, 그 사실은 여러 글의 한계 절에 같은 문장으로 되풀이해 적혀 있습니다.

[한국어에서 BM25가 임베딩을 이기는 질의](/articles/lab-bm25-vs-dense-korean)는 형태소로 자른 BM25가 `multilingual-e5-small`을 R@1 11.3%p 이긴다고 했고, [RRF의 k를 흔들어 보기](/articles/lab-hybrid-rrf-sweep)는 둘을 합칠 때 BM25에 0.9를 주는 것이 R@1에서 가장 좋다고 했습니다. 이 글은 코퍼스를 바꿔 두 결론을 다시 잽니다. 새 코퍼스는 질문이 문단을 보고 만들어지지 않은 Ko-StrategyQA입니다.

결과를 먼저 적습니다. 두 결론 모두 뒤집혔습니다. 질의 형태소가 정답 문단에도 나오는 비율이 0.768에서 0.470으로 내려가자 BM25는 임베딩에 nDCG@10 18.37%p를 졌습니다. RRF에서 가장 좋은 BM25 가중치는 0이었고, 어떤 가중치로 합쳐도 임베딩 하나를 구별되게 넘지 못했습니다. 흔한 기본값인 반반 섞기는 임베딩만 쓸 때보다 3.91%p 나빴습니다.

BM25와 임베딩 검색이 무엇이고 왜 합치는지는 [검색 전략](/articles/rag-retrieval-strategies)이, 가중치를 맞추는 순서는 [하이브리드 검색 튜닝](/articles/rag-hybrid-search-tuning)이 맡습니다.

## 실험 설계

### 두 코퍼스

KorQuAD는 [CPU만으로 세우는 검색 실험대](/articles/lab-retrieval-testbed)의 것을 그대로 씁니다. 검증 분할의 문단 960개와 질의 5,774개이고, 정답 문단은 질의마다 하나입니다.

Ko-StrategyQA는 `mteb/Ko-StrategyQA`의 dev 분할입니다. 문단 9,251개와 질의 592개가 들어 있고 토큰 없이 받아집니다. StrategyQA는 여러 단계를 거쳐야 답이 나오는 질문을 모은 영어 데이터셋입니다. 그런데 이 저장소의 질의 식별자는 전부 `_0`, `_1` 같은 번호로 끝나고, 번호를 떼면 592개가 375개 묶음으로 줄어듭니다. 여러 단계 질문을 통째로 던지는 것이 아니라 단계마다 쪼갠 짧은 질문을 던지는 셈입니다. 질의 길이도 평균 22.8자로 KorQuAD의 33.8자보다 짧습니다.

다른 점이 하나 더 있습니다. 정답 문단이 질의마다 평균 1.93개입니다. 그래서 R@1은 정답 가운데 1위로 찾은 비율이 되고, 완벽한 검색기라도 이 질의 구성에서는 0.6347이 천장입니다. 두 코퍼스의 R@1을 서로 견주면 안 되고, 정답 수로 나눠 1이 만점이 되는 nDCG@10을 주된 자로 씁니다. 저장소에 라이선스 표시가 없어 질의와 문단의 원문은 싣지 않습니다.

### 문서 줄이기

9,251편을 전부 인코딩하면 이 환경에서 5분이 넘습니다. 그래서 정답 문단 1,077편은 하나도 빼지 않고, 나머지에서 시드 0으로 1,923편을 뽑아 3,000편으로 줄인 것을 기본으로 삼았습니다. 문서를 줄이면 두 검색기의 점수가 모두 높아지므로, 전체 9,251편은 한 번 따로 돌려 방향이 같은지 확인했습니다.

정답 문단만 남긴 1,077편짜리도 함께 잽니다. KorQuAD의 960편은 전부 어느 질의의 정답 문단이라 크기와 구성이 이쪽과 가장 비슷합니다. 두 코퍼스의 차이가 문서 수에서 온 것인지 가르는 대조입니다.

### 겹침과 융합

질의를 kiwipiepy로 나눈 형태소 종류 가운데 정답 문단에도 나오는 비율을 **겹침**이라 부릅니다. 앞서 BM25와 임베딩을 견준 글이 쓴 정의 그대로이고, 정답이 여럿이면 문단마다 잰 값을 평균합니다. 조사와 어미도 세기 때문에 아무 문단이나 골라도 0이 되지 않습니다. 그래서 무작위 문단과의 겹침을 바닥값으로 함께 적습니다.

BM25는 bm25s 기본값(k1=1.5, b=0.75)에 kiwipiepy 형태소이고, 임베딩은 `multilingual-e5-small`에 `query: `와 `passage: `를 붙인 것입니다. 둘을 합치는 방법은 순위의 역수를 가중해 더하는 가중 RRF입니다. BM25의 몫을 $$w$$, 임베딩의 몫을 $$1-w$$로 두고 $$k$$는 60, 후보는 각 100개로 고정한 채 $$w$$만 0에서 1까지 0.1씩 옮깁니다. 구간은 질의를 되뽑은 짝지은 부트스트랩 2,000회의 95%입니다.

## 재현과 출력

### 점수 만들기

```bash
pip install torch sentence-transformers datasets bm25s kiwipiepy numpy
python3 scores.py strategy 3000
python3 scores.py korquad 960
python3 fuse.py
```

`scores.py`:

```python
import sys, time, pickle, numpy as np, torch, bm25s
from datasets import load_dataset; from kiwipiepy import Kiwi
from sentence_transformers import SentenceTransformer
torch.manual_seed(0); torch.set_num_threads(4); t0 = time.perf_counter(); name, size = sys.argv[1], int(sys.argv[2])
if name == "korquad":
    val = load_dataset("KorQuAD/squad_kor_v1")["validation"]; docs = sorted({r["context"] for r in val})
    pid = {p: i for i, p in enumerate(docs)}; qs = [r["question"] for r in val]; G = [{pid[r["context"]]} for r in val]
else:
    C, Q, R = [load_dataset("mteb/Ko-StrategyQA", c)["dev"] for c in ("corpus", "queries", "qrels")]
    gold = {}
    for r in R:
        if r["score"] > 0: gold.setdefault(r["query-id"], set()).add(r["corpus-id"])
    need = {d for g in gold.values() for d in g}; rest = [i for i, d in enumerate(C["_id"]) if d not in need]   # 정답 문단은 전부 남긴다
    pick = np.random.default_rng(0).choice(rest, max(0, size - len(need)), replace=False).tolist() if size > len(need) else []
    keep = [i for i, d in enumerate(C["_id"]) if d in need] + pick; docs = [C[i]["text"] for i in keep]   # 정답 문단이 앞, 무관 문단이 뒤
    pid = {C[i]["_id"]: k for k, i in enumerate(keep)}; use = [(t, {pid[d] for d in gold[q]}) for q, t in zip(Q["_id"], Q["text"]) if q in gold]
    qs, G = [t for t, _ in use], [g for _, g in use]
kiwi = Kiwi(); dt, qt = [[[x.form for x in s] for s in kiwi.tokenize(t)] for t in (docs, qs)]; ds = [set(d) for d in dt]
share = lambda q, i: len(set(q) & ds[i]) / len(set(q))
ov = np.array([np.mean([share(q, i) for i in g]) for q, g in zip(qt, G)])   # 8번과 같은 정의: 질의 형태소 종류 중 정답 문단에도 있는 비율
ro = np.mean([share(q, i) for q, i in zip(qt, np.random.default_rng(0).integers(0, len(docs), len(qt)))])
def bm25(n):   # 앞에서 n편만으로 색인을 새로 세운다
    V = {w: i for i, w in enumerate(sorted(set().union(*ds[:n])))}; idx = bm25s.BM25()
    idx.index(bm25s.tokenization.Tokenized([[V[w] for w in d] for d in dt[:n]], V), show_progress=False)
    return np.stack([idx.get_scores_from_ids([V[w] for w in q if w in V]) for q in qt])
ng = len(set().union(*G)); sizes = sorted({ng, len(docs)}); Sb = {n: bm25(n) for n in sizes}; t = time.perf_counter()
m = SentenceTransformer("intfloat/multilingual-e5-small", device="cpu")
D = m.encode(["passage: " + d for d in docs], batch_size=32, normalize_embeddings=True); E = m.encode(["query: " + q for q in qs], batch_size=64, normalize_embeddings=True)
pickle.dump(dict(G=G, ov=ov, Sb=Sb, Sd={n: E @ D[:n].T for n in sizes}), open(f"{name}.pkl", "wb"))
print(f"{name}: docs={len(docs)} (gold {ng}) queries={len(qs)} gold/query={np.mean([len(g) for g in G]):.2f}"
      f" chars/doc={np.mean([len(d) for d in docs]):.0f} chars/query={np.mean([len(q) for q in qs]):.1f}")
print(f"  query morphemes also in gold {ov.mean():.3f} (p25 {np.percentile(ov, 25):.3f}, p75 {np.percentile(ov, 75):.3f}), in a random doc {ro:.3f}")
print(f"  encode {time.perf_counter() - t:.0f}s, elapsed {time.perf_counter() - t0:.0f}s")
```

```text
strategy: docs=3000 (gold 1077) queries=592 gold/query=1.93 chars/doc=304 chars/query=22.8
  query morphemes also in gold 0.470 (p25 0.395, p75 0.556), in a random doc 0.288
  encode 110s, elapsed 120s
korquad: docs=960 (gold 960) queries=5774 gold/query=1.00 chars/doc=538 chars/query=33.8
  query morphemes also in gold 0.768 (p25 0.706, p75 0.846), in a random doc 0.380
  encode 96s, elapsed 135s
```

### 융합과 채점

`fuse.py`:

```python
import sys, pickle, numpy as np
WS = [round(.1 * i, 1) for i in range(11)]; M = ("R@1", "R@5", "nDCG@10")
def pos(S): o = np.argsort(-S, 1, kind="stable"); r = np.empty_like(o); np.put_along_axis(r, o, np.arange(S.shape[1])[None], 1); return r
def score(S, G):   # 질의마다 R@1, R@5, nDCG@10 (정답이 여럿이면 R은 정답 가운데 찾은 비율)
    top = np.argsort(-S, 1, kind="stable")[:, :10]; dc = 1 / np.log2(np.arange(2, 12)); out = []
    for t, g in zip(top, G):
        h = np.array([d in g for d in t]); out.append((h[0] / len(g), h[:5].sum() / len(g), h @ dc / dc[:len(g)].sum()))
    return np.array(out)
def ci(d, bs): lo, hi = np.percentile(d[bs].mean(1), [2.5, 97.5]); return f"{d.mean():+.4f} [{lo:+.4f}, {hi:+.4f}]"
by = {}
for name in ("korquad", "strategy"):
    z = pickle.load(open(f"{name}.pkl", "rb")); G, ov = z["G"], z["ov"]; bs = np.random.default_rng(0).integers(0, len(G), (2000, len(G)))
    for n in z["Sb"]:
        a, b = pos(z["Sb"][n]), pos(z["Sd"][n]); lex, den = score(-a, G), score(-b, G)
        R = {w: score(w * np.where(a < 100, 1 / (61 + a), 0) + (1 - w) * np.where(b < 100, 1 / (61 + b), 0), G) for w in WS}   # k=60, 후보 100
        print(f"\n[{name}] docs={n} queries={len(G)}   w = BM25 weight\n{'':8}{'BM25':>8}{'dense':>8} |" + "".join(f"{w:>7.1f}" for w in WS))
        for j, k in enumerate(M): print(f"{k:8}{lex[:, j].mean():8.4f}{den[:, j].mean():8.4f} |" + "".join(f"{R[w][:, j].mean():7.4f}" for w in WS))
        for j, k in enumerate(M):
            best = max(WS, key=lambda w: R[w][:, j].mean()); near = [w for w in WS if np.percentile((R[best] - R[w])[:, j][bs].mean(1), 2.5) <= 0]
            print(f"  {k:8} BM25-dense {ci((lex - den)[:, j], bs)}  best w={best} (not separable {min(near)}-{max(near)})"
                  f"  best-dense {ci((R[best] - den)[:, j], bs)}  w0.5-dense {ci((R[.5] - den)[:, j], bs)}")
    print(f"  by overlap (docs={n}, nDCG@10)")
    for lo, hi in ((0, .4), (.4, .5), (.5, .6), (.6, .7), (.7, 1.01)):
        s = np.where((ov >= lo) & (ov < hi))[0]; d = (lex - den)[s, 2]; by.setdefault(name, []).append((len(s) / len(G), d.mean())); b2 = np.random.default_rng(0).integers(0, len(s), (2000, len(s)))
        print(f"    {lo:.1f}-{min(hi, 1):.1f} n={len(s):4d} ({len(s) / len(G) * 100:4.1f}%)  BM25 {lex[s, 2].mean():.4f}  dense {den[s, 2].mean():.4f}  diff {ci(d, b2)}")
(sk, dk), (ss, ds) = (np.array(by[n]).T for n in ("korquad", "strategy"))   # 구간별 격차는 두고 질의 구성만 바꿔 본다
print(f"\nBM25-dense nDCG@10: korquad {sk @ dk:+.4f}, korquad gaps with strategy mix {ss @ dk:+.4f}, strategy {ss @ ds:+.4f}")
```

```text
[korquad] docs=960 queries=5774   w = BM25 weight
            BM25   dense |    0.0    0.1    0.2    0.3    0.4    0.5    0.6    0.7    0.8    0.9    1.0
R@1       0.8914  0.7785 | 0.7785 0.8003 0.8149 0.8296 0.8415 0.8640 0.8814 0.8897 0.8966 0.9020 0.8914
R@5       0.9766  0.9409 | 0.9409 0.9567 0.9661 0.9707 0.9770 0.9813 0.9837 0.9834 0.9846 0.9825 0.9766
nDCG@10   0.9443  0.8806 | 0.8806 0.8969 0.9074 0.9163 0.9242 0.9350 0.9426 0.9468 0.9497 0.9513 0.9443
  R@1      BM25-dense +0.1129 [+0.1013, +0.1240]  best w=0.9 (not separable 0.9-0.9)  best-dense +0.1235 [+0.1119, +0.1341]  w0.5-dense +0.0856 [+0.0769, +0.0940]
  R@5      BM25-dense +0.0357 [+0.0287, +0.0424]  best w=0.8 (not separable 0.6-0.8)  best-dense +0.0436 [+0.0372, +0.0499]  w0.5-dense +0.0404 [+0.0348, +0.0457]
  nDCG@10  BM25-dense +0.0637 [+0.0573, +0.0702]  best w=0.9 (not separable 0.9-0.9)  best-dense +0.0707 [+0.0646, +0.0766]  w0.5-dense +0.0544 [+0.0500, +0.0587]
  by overlap (docs=960, nDCG@10)
    0.0-0.4 n=  27 ( 0.5%)  BM25 0.1737  dense 0.4363  diff -0.2625 [-0.4306, -0.0959]
    0.4-0.5 n=  42 ( 0.7%)  BM25 0.5037  dense 0.6743  diff -0.1706 [-0.3398, -0.0050]
    0.5-0.6 n= 309 ( 5.4%)  BM25 0.7267  dense 0.7808  diff -0.0541 [-0.0948, -0.0117]
    0.6-0.7 n= 928 (16.1%)  BM25 0.9032  dense 0.8362  diff +0.0670 [+0.0483, +0.0841]
    0.7-1.0 n=4468 (77.4%)  BM25 0.9767  dense 0.9013  diff +0.0754 [+0.0692, +0.0816]

[strategy] docs=1077 queries=592   w = BM25 weight
            BM25   dense |    0.0    0.1    0.2    0.3    0.4    0.5    0.6    0.7    0.8    0.9    1.0
R@1       0.3756  0.5325 | 0.5325 0.5234 0.5181 0.5187 0.5121 0.5017 0.4890 0.4817 0.4755 0.4569 0.3756
R@5       0.6993  0.8358 | 0.8358 0.8384 0.8320 0.8267 0.8118 0.8094 0.8013 0.7925 0.7819 0.7545 0.6993
nDCG@10   0.6702  0.8328 | 0.8328 0.8309 0.8265 0.8189 0.8088 0.7996 0.7882 0.7767 0.7655 0.7422 0.6702
  R@1      BM25-dense -0.1569 [-0.1859, -0.1287]  best w=0.0 (not separable 0.0-0.3)  best-dense +0.0000 [+0.0000, +0.0000]  w0.5-dense -0.0308 [-0.0503, -0.0120]
  R@5      BM25-dense -0.1366 [-0.1645, -0.1082]  best w=0.1 (not separable 0.0-0.2)  best-dense +0.0026 [-0.0067, +0.0128]  w0.5-dense -0.0264 [-0.0440, -0.0086]
  nDCG@10  BM25-dense -0.1626 [-0.1856, -0.1398]  best w=0.0 (not separable 0.0-0.2)  best-dense +0.0000 [+0.0000, +0.0000]  w0.5-dense -0.0332 [-0.0488, -0.0179]

[strategy] docs=3000 queries=592   w = BM25 weight
            BM25   dense |    0.0    0.1    0.2    0.3    0.4    0.5    0.6    0.7    0.8    0.9    1.0
R@1       0.3443  0.5049 | 0.5049 0.5001 0.4908 0.4789 0.4680 0.4621 0.4438 0.4382 0.4243 0.4092 0.3443
R@5       0.6328  0.8052 | 0.8052 0.8066 0.7961 0.7873 0.7769 0.7635 0.7558 0.7427 0.7335 0.7087 0.6328
nDCG@10   0.6102  0.7938 | 0.7938 0.7931 0.7859 0.7746 0.7656 0.7547 0.7376 0.7256 0.7073 0.6809 0.6102
  R@1      BM25-dense -0.1606 [-0.1881, -0.1320]  best w=0.0 (not separable 0.0-0.2)  best-dense +0.0000 [+0.0000, +0.0000]  w0.5-dense -0.0428 [-0.0642, -0.0210]
  R@5      BM25-dense -0.1724 [-0.2003, -0.1441]  best w=0.1 (not separable 0.0-0.1)  best-dense +0.0014 [-0.0059, +0.0086]  w0.5-dense -0.0417 [-0.0604, -0.0222]
  nDCG@10  BM25-dense -0.1837 [-0.2080, -0.1590]  best w=0.0 (not separable 0.0-0.2)  best-dense +0.0000 [+0.0000, +0.0000]  w0.5-dense -0.0391 [-0.0562, -0.0217]
  by overlap (docs=3000, nDCG@10)
    0.0-0.4 n= 151 (25.5%)  BM25 0.3480  dense 0.5978  diff -0.2497 [-0.3027, -0.1988]
    0.4-0.5 n= 168 (28.4%)  BM25 0.5224  dense 0.7593  diff -0.2369 [-0.2886, -0.1844]
    0.5-0.6 n= 173 (29.2%)  BM25 0.7561  dense 0.9183  diff -0.1621 [-0.2049, -0.1187]
    0.6-0.7 n=  85 (14.4%)  BM25 0.8839  dense 0.9225  diff -0.0386 [-0.0870, +0.0084]
    0.7-1.0 n=  15 ( 2.5%)  BM25 0.9965  dense 0.9897  diff +0.0068 [+0.0000, +0.0203]

BM25-dense nDCG@10: korquad +0.0637, korquad gaps with strategy mix -0.1197, strategy -0.1837
```

첫 표의 `0.0`부터 `1.0`까지가 BM25 가중치입니다. `not separable`은 가장 좋은 가중치와 구간으로 구별되지 않는 가중치의 범위입니다. 모델을 내려받을 때 찍히는 경고와 진행 표시줄은 뺐습니다.

KorQuAD 쪽은 앞 글들과 맞습니다. 임베딩의 R@1 0.7785·R@5 0.9409와 BM25의 R@1 0.8914가 넷째 자리까지 같습니다. BM25의 R@5만 0.9773에서 0.9766으로, 겹침 평균은 0.770에서 0.768로 조금 달라졌습니다. 그 사이 kiwipiepy의 판이 올라가 형태소를 나누는 자리가 몇 군데 바뀐 탓으로 보이지만, 옛 판으로 되돌려 확인하지는 않았습니다.

## 전제 확인

### 겹침의 차이

이 실험은 새 코퍼스의 겹침이 실제로 더 낮아야 성립합니다. 낮지 않으면 「이 코퍼스로는 못 가른다」가 결론이 될 자리였습니다.

| | KorQuAD | Ko-StrategyQA |
| --- | ---: | ---: |
| 정답 문단과의 겹침 | 0.768 | 0.470 |
| 가운데 절반의 범위 | 0.706~0.846 | 0.395~0.556 |
| 무작위 문단과의 겹침 | 0.380 | 0.288 |
| 바닥값을 뺀 차이 | 0.388 | 0.182 |

전제는 섰습니다. KorQuAD의 아래쪽 4분의 1 지점(0.706)이 Ko-StrategyQA의 위쪽 4분의 1 지점(0.556)보다 높아 두 분포의 가운데 절반끼리는 만나지 않습니다. 조사와 어미가 만드는 바닥값을 빼고 비율로 보면 차이가 더 큽니다. 겹침 자체는 KorQuAD의 6할인데, 정답 문단이라서 더 겹치는 몫은 0.388 대 0.182로 절반이 안 됩니다. BM25가 정답을 알아볼 근거가 그만큼 적다는 뜻입니다.

### 문서 수의 몫

두 코퍼스는 겹침 말고도 문서 수가 다릅니다. 그 차이가 결과를 만든 것이 아닌지는 정답 문단만 남긴 1,077편이 답합니다. KorQuAD의 960편과 크기가 비슷한 이 칸에서도 BM25는 임베딩에 nDCG@10 16.26%p [13.98, 18.56]를 졌습니다. 3,000편에서는 18.37%p로 조금 더 벌어졌습니다. 문서를 늘리면 BM25가 더 밀리기는 하지만, 승패는 문서 수가 비슷한 자리에서 이미 갈려 있었습니다.

## BM25와 임베딩의 승패

### 코퍼스별 점수

| nDCG@10 | BM25 | 임베딩 | 차이 (95% 구간) |
| --- | ---: | ---: | --- |
| KorQuAD 960편 | 0.9443 | 0.8806 | +6.37%p [+5.73, +7.02] |
| Ko-StrategyQA 1,077편 | 0.6702 | 0.8328 | −16.26%p [−18.56, −13.98] |
| Ko-StrategyQA 3,000편 | 0.6102 | 0.7938 | −18.37%p [−20.80, −15.90] |

모델도 토큰화도 BM25 설정도 그대로 두고 코퍼스만 바꿨는데 부호가 바뀌었습니다. 움직인 폭도 한쪽으로 쏠려 있습니다. 문서 수가 비슷한 두 줄을 견주면 임베딩은 0.8806에서 0.8328로 4.78%p 내려갔고, BM25는 0.9443에서 0.6702로 27.41%p 내려갔습니다. 임베딩이 이 코퍼스에서 특별히 잘한 것이 아니라 BM25가 무너졌습니다.

「한국어에서는 형태소 BM25가 임베딩보다 낫다」는 문장은 코퍼스를 가립니다. KorQuAD에서는 맞고 Ko-StrategyQA에서는 틀립니다. 앞 글이 보인 것 가운데 다른 코퍼스로 옮겨지는 것은 그 결론이 아니라, 승패를 가르는 것이 겹침이라는 관찰 쪽이었습니다.

### 겹침 구간별 승패

앞 글은 KorQuAD 안에서 겹침 0.6을 경계로 적었습니다. 그 아래에서는 임베딩이, 위에서는 BM25가 이겼습니다. 같은 눈금으로 두 코퍼스를 나란히 놓으면 이렇습니다.

| 겹침 | KorQuAD 질의 비율 | BM25 − 임베딩 | Ko-StrategyQA 질의 비율 | BM25 − 임베딩 |
| --- | ---: | ---: | ---: | ---: |
| 0.4 미만 | 0.5% | −26.25%p | 25.5% | −24.97%p |
| 0.4~0.5 | 0.7% | −17.06%p | 28.4% | −23.69%p |
| 0.5~0.6 | 5.4% | −5.41%p | 29.2% | −16.21%p |
| 0.6~0.7 | 16.1% | +6.70%p | 14.4% | −3.86%p |
| 0.7 이상 | 77.4% | +7.54%p | 2.5% | +0.68%p |

두 가지가 보입니다. 하나는 어느 코퍼스에서나 겹침이 낮을수록 BM25가 불리하다는 모양이 같다는 것입니다. 다른 하나는 질의가 놓인 자리가 정반대라는 것입니다. KorQuAD는 질의의 93.5%가 0.6 위에 있고, Ko-StrategyQA는 83.1%가 0.6 아래에 있습니다.

### 구성의 몫

그러면 뒤집힘은 질의가 낮은 구간으로 옮겨 간 것만으로 설명될까요. 출력의 마지막 줄이 그것을 셉니다. 구간마다의 격차는 KorQuAD 값을 그대로 두고 구간별 질의 비율만 Ko-StrategyQA 것으로 바꾸면, BM25와 임베딩의 차이가 +6.37%p에서 −11.97%p가 됩니다. 실제 값은 −18.37%p입니다. 두 코퍼스 사이에서 움직인 24.74%p 가운데 18.34%p, 곧 74%가 겹침 구성의 차이로 설명됩니다. KorQuAD의 낮은 두 구간은 질의가 27개와 42개뿐이라 이 비율은 넓게 읽어야 합니다.

남은 26%는 같은 겹침에서도 Ko-StrategyQA의 BM25가 더 불리하기 때문입니다. 0.6~0.7 구간에서 KorQuAD의 BM25는 이겼는데 여기서는 구별되지 않았습니다. 그래서 경계도 옮겨 갔습니다. 이 코퍼스에서 BM25가 임베딩과 비기는 자리는 0.6이 아니라 0.6~0.7이고, 구별되게 이기는 구간은 없었습니다. 질의가 짧아 같은 비율이라도 겹치는 형태소의 개수가 적은 것, 번역 투의 글이라 고유명사 표기가 질의와 문단에서 갈릴 수 있는 것을 후보로 들 수 있지만 둘 다 따로 재지 않았습니다.

## 융합 가중치

### 최적 가중치의 이동

![BM25 가중치를 0에서 1까지 옮길 때 임베딩 단독 대비 nDCG@10의 변화. KorQuAD는 0.9에서 +7.07%p로 꼭대기를 찍고, Ko-StrategyQA는 0에서 시작해 계속 내려가 1.0에서 −18.37%p가 된다](/assets/posts/lab-low-overlap-korean-queries-weight.svg)

RRF를 k로 흔들어 본 글은 이 자리를 예상만 했습니다. 겹침이 낮은 코퍼스에서는 임베딩 쪽이 강해져 최적 가중치가 0.5 아래로 내려갈 것이라고 했습니다. 방향은 맞았고, 폭은 예상보다 컸습니다.

| 지표 | KorQuAD 최적 w (구별 안 되는 범위) | Ko-StrategyQA 3,000편 최적 w (구별 안 되는 범위) |
| --- | --- | --- |
| R@1 | 0.9 (0.9) | 0.0 (0.0~0.2) |
| R@5 | 0.8 (0.6~0.8) | 0.1 (0.0~0.1) |
| nDCG@10 | 0.9 (0.9) | 0.0 (0.0~0.2) |

0.5의 아래쪽으로 내려간 정도가 아니라 0에 닿았습니다. R@5의 0.1도 임베딩 하나보다 +0.14%p [−0.59, +0.86]로 구별되지 않습니다. 세 지표 어디에서도 BM25를 섞어 구별되게 얻은 것이 없습니다. KorQuAD에서는 같은 융합이 임베딩 하나보다 7.07%p, BM25 하나보다 0.70%p 높았습니다.

### 동등 가중

가중치를 맞추지 않고 반반으로 두면 두 코퍼스가 다른 값을 치릅니다. KorQuAD에서 $$w = 0.5$$는 임베딩 하나보다 5.44%p 높지만 BM25 하나보다 0.93%p 낮습니다. Ko-StrategyQA에서는 임베딩 하나보다 3.91%p [2.17, 5.62] 낮고 BM25 하나보다 14.45%p 높습니다.

두 코퍼스 모두 반반은 강한 쪽 하나보다 못했습니다. 하이브리드가 늘 단독보다 낫다는 말은 가중치를 맞춘 뒤에만 성립했고, 이 코퍼스에서는 맞춰도 비기는 데서 끝났습니다. 다만 잘못 고를 때의 값은 비대칭입니다. 어느 쪽이 강한지 모르고 하나만 골랐다가 틀리면 KorQuAD에서 6.37%p, Ko-StrategyQA에서 18.37%p를 잃는데, 반반은 0.93%p와 3.91%p에서 멈춥니다. 모를 때의 보험으로는 여전히 쓸 만합니다.

### 임베딩의 작은 몫

반대쪽 끝에는 눈에 띄는 계단이 하나 있습니다. Ko-StrategyQA에서 $$w$$를 1.0에서 0.9로 한 칸만 내려도 nDCG@10이 0.6102에서 0.6809로 7.07%p 오릅니다. 그다음 칸들은 한 칸에 2.64%p 이하입니다. 이미 BM25만 돌리고 있는 한국어 검색이라면, 가중치를 정하기 전에 임베딩을 조금이라도 얹는 것이 가장 큰 한 걸음입니다.

## 결정 규칙

### 꺾이는 지점

한 줄로 적으면 이렇습니다. 질의와 정답 문단의 형태소 겹침이 평균 0.77인 코퍼스에서는 BM25가 6.37%p 이기고 최적 가중치가 0.9이고, 0.47인 코퍼스에서는 18.37%p 지고 최적 가중치가 0입니다. 질의 하나하나로 보면 BM25가 임베딩을 이기는 자리는 KorQuAD에서 0.6부터였고 Ko-StrategyQA에서는 0.7까지도 오지 않았습니다.

그래서 규칙은 셋입니다.

1. 검색기를 고르기 전에 겹침부터 잽니다. 정답 문단이 표시된 질의와 형태소 분석기만 있으면 되고, 임베딩은 필요 없습니다. 절반 넘는 질의가 0.6 아래면 임베딩을 기본으로 둡니다.
2. 반반 가중치는 임시값으로만 씁니다. 두 코퍼스 모두 강한 쪽 하나보다 낮았습니다. 정답이 표시된 질의가 생기면 $$w$$부터 맞추고, 맞춘 값이 0이나 1에 붙으면 약한 쪽을 내리는 것도 답입니다.
3. KorQuAD에서 맞춘 가중치를 옮겨 쓰지 않습니다. 0.9를 이 코퍼스에 그대로 걸면 nDCG@10이 0.6809로, 임베딩 하나보다 11.29%p 낮습니다.

### 전체 코퍼스 확인

3,000편으로 줄인 것이 결론을 만들지 않았는지 전체 9,251편을 같은 스크립트로 한 번 돌렸습니다(`python3 scores.py strategy 9251` 다음 `python3 fuse.py`). 전체 코퍼스 칸의 출력입니다.

```text
strategy: docs=9251 (gold 1077) queries=592 gold/query=1.93 chars/doc=305 chars/query=22.8
  query morphemes also in gold 0.470 (p25 0.395, p75 0.556), in a random doc 0.279
  encode 443s, elapsed 460s

[strategy] docs=9251 queries=592   w = BM25 weight
            BM25   dense |    0.0    0.1    0.2    0.3    0.4    0.5    0.6    0.7    0.8    0.9    1.0
R@1       0.2316  0.4547 | 0.4547 0.4441 0.4358 0.4226 0.4101 0.4084 0.3876 0.3780 0.3645 0.3484 0.2316
R@5       0.5100  0.7453 | 0.7453 0.7439 0.7298 0.7172 0.7176 0.7052 0.6855 0.6710 0.6549 0.5943 0.5100
nDCG@10   0.4748  0.7286 | 0.7286 0.7285 0.7202 0.7091 0.6954 0.6847 0.6639 0.6476 0.6219 0.5828 0.4748
  R@1      BM25-dense -0.2231 [-0.2551, -0.1906]  best w=0.0 (not separable 0.0-0.2)  best-dense +0.0000 [+0.0000, +0.0000]  w0.5-dense -0.0462 [-0.0695, -0.0216]
  R@5      BM25-dense -0.2353 [-0.2670, -0.2045]  best w=0.0 (not separable 0.0-0.2)  best-dense +0.0000 [+0.0000, +0.0000]  w0.5-dense -0.0401 [-0.0605, -0.0204]
  nDCG@10  BM25-dense -0.2539 [-0.2807, -0.2270]  best w=0.0 (not separable 0.0-0.2)  best-dense +0.0000 [+0.0000, +0.0000]  w0.5-dense -0.0439 [-0.0609, -0.0259]
  by overlap (docs=9251, nDCG@10)
    0.0-0.4 n= 151 (25.5%)  BM25 0.2426  dense 0.5195  diff -0.2770 [-0.3288, -0.2252]
    0.4-0.5 n= 168 (28.4%)  BM25 0.3650  dense 0.6891  diff -0.3241 [-0.3858, -0.2648]
    0.5-0.6 n= 173 (29.2%)  BM25 0.6067  dense 0.8625  diff -0.2558 [-0.3029, -0.2067]
    0.6-0.7 n=  85 (14.4%)  BM25 0.7565  dense 0.8637  diff -0.1072 [-0.1639, -0.0508]
    0.7-1.0 n=  15 ( 2.5%)  BM25 0.9238  dense 0.9665  diff -0.0427 [-0.1177, +0.0184]
```

방향이 같고 격차는 더 큽니다. BM25가 25.39%p를 지고, 최적 가중치는 세 지표 모두 0입니다. 1,077편에서 16.26%p, 3,000편에서 18.37%p, 9,251편에서 25.39%p로 문서가 늘수록 벌어졌습니다. 겹침이 낮은 코퍼스에서 문서가 늘면 질의와 우연히 낱말이 겹치는 무관 문단도 늘고, BM25가 그것을 정답과 가를 근거는 그대로이기 때문으로 보입니다. 그만큼 겹침 구성으로 설명되는 몫은 줄어듭니다. 3,000편에서 74%이던 것이 전체에서는 31.76%p 가운데 18.34%p로 58%입니다. 경계도 더 올라가, 0.6~0.7 구간에서도 BM25가 10.72%p [5.08, 16.39] 졌습니다.

## 한계와 측정 환경

### 한계

- 코퍼스 둘의 비교입니다. 겹침 말고도 질의 길이, 문단 길이(304자 대 538자), 정답 수, 글의 출처가 함께 다릅니다. 구성의 몫 74%는 이 두 코퍼스를 3,000편 기준으로 구간 다섯으로 나눴을 때의 값이고 문서 수에 따라 달라지며, 겹침이 원인이라는 증명은 아닙니다.
- Ko-StrategyQA는 문단의 제목이 전부 영문이고 본문은 번역 투의 한국어입니다. 저장소에 만든 방법이 적혀 있지 않아 번역 과정은 확인하지 못했습니다. 처음부터 한국어로 쓴 글과 질문에서 같은 크기로 뒤집힌다는 보장은 없습니다.
- 정답으로 표시되지 않았지만 실제로는 답이 되는 문단이 있을 수 있습니다. 그런 문단을 찾은 검색기는 틀린 것으로 세였습니다.
- 임베딩 모델은 하나입니다. 이 모델의 학습 자료에 이 코퍼스와 닮은 것이 들어 있었는지는 확인하지 않았습니다.
- BM25의 k1과 b, 형태소 토큰화는 고정했습니다. 조사와 어미를 빼거나 문자 2-gram으로 자르면 BM25 쪽이 얼마를 되찾는지는 재지 않았습니다.
- 3,000편으로 줄일 때 무관 문단을 뽑은 시드는 하나입니다.

### 측정 환경

| 항목 | 값 |
| --- | --- |
| OS | Linux 6.18.44 x86_64 (컨테이너) |
| CPU | Intel Xeon @ 2.10GHz, 4 vCPU, `torch.set_num_threads(4)` |
| Python | 3.13.18 |
| 패키지 | torch 2.16.0, sentence-transformers 6.3.0, transformers 5.27.1, datasets 5.2.0, numpy 2.5.5, bm25s 0.3.17, kiwipiepy 0.26.0 |
| 모델 | `intfloat/multilingual-e5-small` (`614241f6`) |
| 데이터 | `mteb/Ko-StrategyQA` (`315b000d`) dev, `KorQuAD/squad_kor_v1` (`01aad238`) 검증 분할 |
| 실행 시간 | 4분 23초 (Ko-StrategyQA 3,000편 2분 0초, KorQuAD 2분 15초, 융합과 채점 8초). 전체 9,251편은 따로 인코딩만 7분 23초(같은 환경의 다른 실행에서는 4분 51초) |
| 측정일 | 2026-12-24 |

`download.pytorch.org`의 CPU 휠이 이 컨테이너의 프록시에서 막혀 torch는 PyPI 기본 휠로 깔았고, GPU 없이 CPU로만 돌았습니다. 발행 전 자기검사로 가상환경을 새로 만들어 위의 `pip install` 줄로 다시 깔고, 이 글에 실은 스크립트를 위의 명령대로 다시 돌렸습니다. `fuse.py`의 출력은 글자 그대로 같았고, `scores.py`는 인코딩과 경과 시간만 달랐습니다. 이 컨테이너에서는 같은 인코딩이 110초였다가 158초가 되기도 해 절대 시간은 읽지 않습니다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [문장 단위 색인에서 분리기 오류가 검색 점수에 남기는 몫: 한국어 분리기 넷은 서로 구간 안이었고, 영어 초록에서 경계 6.8%를 놓친 kiwipiepy만 R@1 2.08%p를 잃었다](/articles/lab-sentence-splitter-error-cost)

**다음 글:** [코퍼스가 커지면 「답 없음」 임계값은 얼마나 밀리는가: 같은 주제의 문단이 남아 있으면 여섯 배에도 제자리였고, 주제째 없으면 1,400편에서 거짓 응답이 두 배가 됐다](/articles/lab-threshold-vs-corpus-size)
