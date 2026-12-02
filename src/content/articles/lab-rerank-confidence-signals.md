---
title: "재순위를 걸 질의는 무엇으로 고르는가: 상위 다섯의 퍼짐은 점수 차와 같은 자리였고, 1위 점수와 질의 길이는 이득을 지키지 못했다"
description: "scifact 질의 300개에 cross-encoder를 거는 비율을 10%씩 올리며, 고르는 기준을 1위·2위 점수 차, 1위 점수, 상위 다섯 점수의 퍼짐, 질의 길이, 섞은 신호로 바꿔 nDCG@10 이득을 쟀다. 이득의 90%를 지키는 가장 작은 비율은 점수 차·퍼짐이 40%, 섞은 신호 50%, 1위 점수 80%, 질의 길이 90%였다."
author: "PALDYN Team"
pubDate: "2026-12-02"
category: "lab-notes"
level: "중급"
tags: ["재순위", "cross-encoder", "nDCG", "검색비용", "scifact"]
featured: false
draft: false
---

[지난 글](/articles/lab-near-duplicate-filtering)은 색인에 들어가기 전에 근사 중복을 걸러 내는 임계값을 쟀습니다. 이번에는 검색 뒤쪽으로 돌아가, 재순위를 어느 질의에 걸지를 고르는 기준을 봅니다.

[재순위는 헷갈리는 질의에만 걸면 얼마를 아끼는가](/articles/lab-selective-reranking)는 1차 검색의 1위·2위 점수 차가 작은 질의부터 cross-encoder를 걸어, scifact에서 질의 40%에만 걸고도 전부 건 이득의 93.6%를 지켰습니다. 그 글은 한계 절에 「1위 점수 자체, 상위 다섯 점수의 퍼짐, 질의 길이 같은 다른 기준은 견주지 않았다」고 남겼습니다. 이 글이 그 자리를 같은 자로 잽니다. 설정은 그 글의 scifact 쪽을 그대로 탑니다 — 질의 300개, 1차 검색 `all-MiniLM-L6-v2`, cross-encoder `ms-marco-MiniLM-L-6-v2`, 깊이 5, 최대 길이 256토큰입니다.

결과를 먼저 적습니다. 점수 차를 넘는 신호는 없었습니다. 상위 다섯 점수의 퍼짐은 점수 차와 같은 40%에서 이득의 90%를 넘었고 비율마다 차이가 ±0.52%p 안이었습니다. 1위 점수는 80%까지 걸어야 했고, 질의 길이는 짧은 것부터 고르든 긴 것부터 고르든 90%까지 걸어야 했습니다. 질의 길이로 50~60%를 고르면 점수 차로 고른 것보다 nDCG@10이 1.65~3.05%p 낮았고 구간이 0 아래에 섰습니다. 점수 차와 1위 점수를 섞은 신호는 50%였습니다.

재순위가 무엇인지는 [재순위](/articles/rag-reranking)가, 깊이를 다섯으로 묶은 근거는 [재순위 후보를 몇 개까지 넘길 것인가](/articles/lab-rerank-depth-tradeoff)가, 모델 선택은 [CPU에서 돌릴 수 있는 재순위 모델](/articles/bench-reranker-models-cpu)이 맡습니다. 여기서는 고르는 기준 하나만 바꿉니다.

## 실험 설계

### 신호 다섯

1차 검색은 질의 벡터와 문서 벡터의 코사인으로 문서를 줄 세웁니다. 그 상위 점수에서 「이 질의는 1차 검색이 헷갈렸다」는 낌새를 읽는 값을 여기서는 **신호**라 부릅니다. 신호를 하나 고르면 질의를 그 값이 작은 것부터 줄 세우고, 앞에서부터 비율 f만큼에만 cross-encoder를 겁니다. 나머지 질의는 1차 순위를 그대로 씁니다. 신호가 다르면 같은 30%라도 고르는 질의가 다르고, 그래서 남는 이득도 다릅니다.

견주는 신호는 다섯입니다.

- 점수 차: 1위 점수에서 2위 점수를 뺀 값. 지난 실험의 기준이고 여기서는 기준선입니다.
- 1위 점수: 1위 문서의 코사인 그 자체. 작으면 질의와 딱 맞는 문서가 없다는 뜻으로 읽습니다.
- 퍼짐: 상위 다섯 점수의 표준편차. 다섯이 고르게 붙어 있으면 작고, 하나가 튀어나와 있으면 큽니다.
- 질의 길이: 1차 검색 모델의 토크나이저로 센 질의 토큰 수. 짧은 질의가 모호하다는 가정으로 짧은 것부터 고르고, 반대 방향(긴 것부터)도 한 줄 더 둡니다.
- 섞은 신호: 점수 차의 순위와 1위 점수의 순위를 더한 값. 두 신호가 서로 다른 질의를 짚는다면 섞어서 버는 몫이 있을 것이라는 가정입니다.

신호는 모두 1차 검색이 이미 낸 숫자나 질의 문자열에서 바로 나오므로 고르는 데 드는 시간은 없다고 봐도 됩니다. 재순위 시간은 거는 비율에 정비례하므로, 같은 비율에서 이득을 더 지키는 신호가 더 싼 신호입니다.

### 대조군과 판정

대조군이 둘 있습니다. 하나는 같은 비율을 무작위로 고르는 것이고, 선택적 재순위 글과 같이 200번 뽑은 평균 몫을 적습니다. 신호가 일을 하는지는 이 줄보다 얼마나 앞서는지로 봅니다.

다른 하나는 **오라클**입니다. 질의마다 재순위가 nDCG@10을 실제로 얼마나 바꾸는지 미리 안다고 치고, 이득이 큰 질의부터 고르는 상한입니다. 운영에서는 쓸 수 없는 기준이지만, 고르는 일 자체에 남은 여지가 얼마인지를 알려 줍니다.

꺾이는 지점은 선택적 재순위 글과 같은 「전부 재순위한 이득의 90%를 지키는 가장 작은 비율」입니다. 신호끼리의 차이는 같은 비율에서 「그 신호로 고른 nDCG@10 − 점수 차로 고른 nDCG@10」을 질의마다 짝지어 1,000번 되뽑는 부트스트랩 95% 구간으로 판정합니다. 선택적 재순위 글은 이웃한 비율 사이를 ±2%p 안팎 구간으로 가르지 못했으므로, 신호 사이 차이가 그 폭 안이면 결론은 「못 가른다」입니다.

## 재현과 출력

### 점수 받기

```bash
pip install torch sentence-transformers datasets numpy
```

```python
import time, numpy as np, torch
from datasets import load_dataset
from sentence_transformers import SentenceTransformer, CrossEncoder
torch.manual_seed(0); torch.set_num_threads(4); t0 = time.perf_counter()
corpus = load_dataset("BeIR/scifact", "corpus")["corpus"]
qtext = {str(q["_id"]): q["text"] for q in load_dataset("BeIR/scifact", "queries")["queries"]}
gold = {}
for r in load_dataset("BeIR/scifact-qrels")["test"]: gold.setdefault(str(r["query-id"]), set()).add(str(r["corpus-id"]))
qids = sorted(gold, key=int); qs = [qtext[q] for q in qids]
docs, dids = [(d["title"] + " " + d["text"]).strip() for d in corpus], [str(d["_id"]) for d in corpus]
REL = np.array([[d in gold[q] for d in dids] for q in qids], dtype=float)
bi = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
E = bi.encode(docs, batch_size=64, normalize_embeddings=True, show_progress_bar=False)
S = bi.encode(qs, batch_size=64, normalize_embeddings=True, show_progress_bar=False) @ E.T
order = np.argsort(-S, axis=1)[:, :10]; top = np.take_along_axis(S, order, 1)
ntok = np.array([len(x) for x in bi.tokenizer(qs, add_special_tokens=False)["input_ids"]])
print(f"docs={len(docs)} queries={len(qs)} bi-encoder {time.perf_counter() - t0:.1f}s")
ce = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2"); ce.max_seq_length = 256
sc = np.array([ce.predict([(q, docs[d]) for d in order[i, :5]], batch_size=16, show_progress_bar=False) for i, q in enumerate(qs)])
np.savez("sig_scifact.npz", rel=np.take_along_axis(REL, order, 1), ngold=REL.sum(1), top=top, ntok=ntok, ce=sc)
print(f"query tokens: min {ntok.min()} median {np.median(ntok):.0f} max {ntok.max()}  elapsed {time.perf_counter() - t0:.1f}s")
```

```bash
python3 sig_scores.py
```

모든 질의에 cross-encoder를 한 번씩 다 걸어 점수를 저장합니다. 신호와 비율을 바꿔도 다시 돌릴 필요가 없습니다 — 어느 질의에 걸었는지는 그 질의의 cross-encoder 점수를 바꾸지 않으므로, 비율 f의 결과는 고른 질의에서는 저장한 점수를, 나머지에서는 1차 순위를 고르기만 하면 나옵니다.

```
docs=5183 queries=300 bi-encoder 108.6s
query tokens: min 5 median 19 max 62  elapsed 137.1s
```

### 신호별 훑기

```python
import numpy as np
DISC = 1.0 / np.log2(np.arange(2, 12))
def ndcg(rel, ngold): return (rel * DISC).sum(1) / np.array([DISC[:int(min(n, 10))].sum() for n in ngold])
z = np.load("sig_scifact.npz"); n = len(z["ngold"]); top = z["top"]; base = ndcg(z["rel"], z["ngold"])
rr = np.argsort(-z["ce"], axis=1, kind="stable")  # 상위 다섯을 cross-encoder 점수로 다시 세우고 6~10위는 그대로
full = ndcg(np.hstack([np.take_along_axis(z["rel"][:, :5], rr, 1), z["rel"][:, 5:]]), z["ngold"]); g = full - base
rk = lambda v: np.argsort(np.lexsort((np.random.default_rng(2).random(n), v)))  # 작은 값부터 0,1,2… (동점은 시드 2로 섞는다)
SIG = {"margin": top[:, 0] - top[:, 1], "top1": top[:, 0], "std5": top[:, :5].std(1), "qlen": z["ntok"].astype(float), "qlong": -z["ntok"].astype(float)}
SIG["combo"] = rk(SIG["margin"]) + rk(SIG["top1"])  # 점수 차 순위와 1위 점수 순위의 평균
SIG["oracle"] = -g  # 질의마다 실제 이득을 안다고 칠 때(상한, 실제로는 쓸 수 없음)
R = {s: rk(v) for s, v in SIG.items()}; F = np.round(np.arange(0.1, 1.01, 0.1), 1)
BS = np.random.default_rng(0).integers(0, n, (1000, n))
print(f"n={n} base {base.mean():.4f} full {full.mean():.4f} gain {g.mean() * 100:+.2f}%p; queries gain>0 {np.sum(g > 0)} =0 {np.sum(g == 0)} <0 {np.sum(g < 0)}")
print("spearman vs margin: " + "  ".join(f"{s} {np.corrcoef(R['margin'], R[s])[0, 1]:+.3f}" for s in SIG if s != "margin"))
print("share of full gain when reranking the lowest fraction by each signal")
print(f"{'frac':>5}" + "".join(f"{s:>9}" for s in SIG) + f"{'random':>9}")
rnd = np.random.default_rng(1)
for f in F:
    k = int(round(f * n)); rs = np.mean([g[rnd.choice(n, k, replace=False)].sum() / n for _ in range(200)]) / g.mean()
    print(f"{f:>5.1f}" + "".join(f"{np.where(R[s] < k, g, 0).mean() / g.mean():>9.1%}" for s in SIG) + f"{rs:>9.1%}")
for s in SIG:
    hit = [f for f in F if np.where(R[s] < int(round(f * n)), g, 0).mean() >= 0.9 * g.mean()]
    print(f"  {s:<7} smallest fraction keeping >= 90%: {hit[0] if hit else 'none'}")
print("paired nDCG@10 difference vs margin at the same fraction, 95% CI (1000 resamples)")
for s in ("top1", "std5", "qlen", "qlong", "combo"):
    row = []
    for f in (0.2, 0.3, 0.4, 0.5, 0.6):
        k = int(round(f * n)); d = np.where(R[s] < k, full, base) - np.where(R["margin"] < k, full, base)
        lo, hi = np.percentile(d[BS].mean(1), [2.5, 97.5]); row.append(f"{f:.1f} {d.mean() * 100:+.2f} [{lo * 100:+.2f},{hi * 100:+.2f}]")
    print(f"  {s:<6} " + " | ".join(row))
```

```bash
python3 sig_stats.py
```

열 이름은 신호입니다. `margin`은 점수 차, `top1`은 1위 점수, `std5`는 퍼짐, `qlen`은 짧은 질의부터, `qlong`은 긴 질의부터, `combo`는 섞은 신호, `oracle`은 상한, `random`은 무작위 200번의 평균입니다. 칸의 값은 그 비율에 걸었을 때 남는 이득이 전부 건 이득의 몇 %인지입니다. 맨 아래 블록이 짝지은 판정이고, 칸마다 「비율 차이 [구간]」을 %p로 적었습니다. 질의 길이는 동점이 많아 시드 2로 섞어 줄 세웠습니다.

### 실제 출력

```
n=300 base 0.6451 full 0.6808 gain +3.58%p; queries gain>0 53 =0 226 <0 21
spearman vs margin: top1 +0.482  std5 +0.741  qlen +0.136  qlong -0.143  combo +0.857  oracle +0.144
share of full gain when reranking the lowest fraction by each signal
 frac   margin     top1     std5     qlen    qlong    combo   oracle   random
  0.1    23.5%    14.5%    26.2%    10.4%     6.1%    21.8%   126.0%    10.4%
  0.2    37.5%    33.1%    40.4%    33.0%    23.2%    39.0%   159.4%    18.9%
  0.3    74.3%    53.2%    68.3%    54.9%    51.3%    54.1%   159.4%    29.1%
  0.4    93.6%    62.8%    94.0%    55.2%    62.2%    81.5%   159.4%    38.6%
  0.5   104.9%    69.6%    99.0%    58.6%    47.1%   101.7%   159.4%    49.0%
  0.6   117.9%    89.4%   103.3%    32.5%    45.1%   108.0%   159.4%    59.3%
  0.7   117.9%    85.1%    81.2%    44.0%    45.1%    99.1%   159.4%    70.6%
  0.8   104.3%    94.0%    94.7%    77.3%    67.0%   106.1%   159.4%    80.2%
  0.9   100.0%    94.8%    98.8%    90.4%    90.8%   100.2%   159.4%    91.0%
  1.0   100.0%   100.0%   100.0%   100.0%   100.0%   100.0%   100.0%   100.0%
  margin  smallest fraction keeping >= 90%: 0.4
  top1    smallest fraction keeping >= 90%: 0.8
  std5    smallest fraction keeping >= 90%: 0.4
  qlen    smallest fraction keeping >= 90%: 0.9
  qlong   smallest fraction keeping >= 90%: 0.9
  combo   smallest fraction keeping >= 90%: 0.5
  oracle  smallest fraction keeping >= 90%: 0.1
paired nDCG@10 difference vs margin at the same fraction, 95% CI (1000 resamples)
  top1   0.2 -0.16 [-1.17,+0.89] | 0.3 -0.75 [-2.07,+0.48] | 0.4 -1.10 [-2.48,+0.31] | 0.5 -1.26 [-2.58,+0.05] | 0.6 -1.02 [-2.17,+0.20]
  std5   0.2 +0.10 [-1.16,+1.40] | 0.3 -0.21 [-1.67,+1.14] | 0.4 +0.02 [-1.05,+1.15] | 0.5 -0.21 [-1.33,+0.80] | 0.6 -0.52 [-1.48,+0.49]
  qlen   0.2 -0.16 [-1.61,+1.28] | 0.3 -0.69 [-2.11,+0.77] | 0.4 -1.37 [-2.76,+0.14] | 0.5 -1.65 [-3.01,-0.16] | 0.6 -3.05 [-4.40,-1.81]
  qlong  0.2 -0.51 [-1.86,+0.75] | 0.3 -0.82 [-2.47,+0.69] | 0.4 -1.12 [-2.83,+0.61] | 0.5 -2.07 [-3.66,-0.61] | 0.6 -2.60 [-4.16,-1.30]
  combo  0.2 +0.05 [-0.84,+0.99] | 0.3 -0.72 [-1.93,+0.31] | 0.4 -0.43 [-1.32,+0.49] | 0.5 -0.11 [-0.89,+0.72] | 0.6 -0.35 [-1.04,+0.25]
```

첫 줄의 재순위 전 0.6451과 전부 재순위 0.6808, 이득 +3.58%p는 선택적 재순위 글의 scifact MiniLM 값과 넷째 자리까지 같고, `margin` 열과 `random` 열도 선택적 재순위 글의 `share`·`random share` 열과 한 칸도 다르지 않습니다. 같은 상태에서 출발해 기준만 바꿨습니다.

## 신호별 결과

### 점수 차와 퍼짐

퍼짐은 점수 차와 거의 같은 일을 했습니다. 40%에서 94.0% 대 93.6%로 둘 다 90%를 넘었고, 짝지은 차이가 20~60% 다섯 칸에서 −0.52~+0.10%p로 구간이 전부 0을 품습니다. 두 신호의 순위 상관이 +0.741이라 같은 질의를 상당 부분 함께 고릅니다. 상위 다섯의 표준편차는 1위가 나머지에서 떨어져 있을수록 커지므로, 결국 「1위가 튀어나와 있는가」를 다른 식으로 재는 값입니다.

다만 모양이 조금 다릅니다. 점수 차는 60~70%에서 117.9%까지 올라 전부 건 것을 넘었지만, 퍼짐은 60%에서 103.3%로 덜 오르고 70%에서 81.2%로 꺼졌습니다. 이 흔들림이 신호의 성질인지 300질의의 잡음인지는 구간이 가르지 못합니다(60% 차이 −0.52%p [−1.48, +0.49]).

### 1위 점수

1위 점수만으로 고르면 이득이 늦게 찹니다. 30%에서 53.2%, 40%에서 62.8%, 50%에서 69.6%이고 90%를 처음 넘는 것은 80%입니다. 점수 차의 40%와 견주면 두 배를 걸어야 같은 몫이 남습니다.

짝지은 판정으로는 그래도 「못 가른다」입니다. 40% −1.10%p [−2.48, +0.31], 50% −1.26%p [−2.58, +0.05]로 점추정은 꾸준히 아래지만 구간이 0에 걸칩니다. 질의 300개, 이득 +3.58%p짜리 실험에서 1%p 남짓한 차이는 이 자로 못 잽니다. 꺾이는 지점으로 읽으면 40%와 80%라는 큰 차이인데, 그 차이가 모양이 아니라 몇 질의의 자리 바꿈에서 올 수 있다는 것이 이 판정의 뜻입니다.

1위 점수와 점수 차의 순위 상관은 +0.482로, 둘이 고르는 질의가 절반쯤만 겹칩니다. 해석은 이렇게 세울 수 있습니다. 1위 점수가 낮은 질의는 「잘 맞는 문서가 하나도 없는」 질의일 수 있고, 정답이 다섯 후보 안에 없으면 cross-encoder가 순서를 바꿔 봐야 버는 것이 없습니다. 재순위가 버는 자리는 정답이 이미 후보 안에 있고 1위와 붙어 있는 질의라, 점수의 높이보다 점수 사이의 간격이 그 자리를 더 잘 짚는다는 것입니다. 정답이 다섯 안에 든 비율을 신호 구간별로 따로 세지는 않았으므로, 이 해석은 출력이 아니라 추론입니다.

### 질의 길이

질의 길이는 어느 방향으로도 신호가 아니었습니다. 질의는 MiniLM 토크나이저로 5~62토큰, 가운데값 19토큰입니다. 짧은 것부터 고르면 90%를 넘는 첫 비율이 90%이고, 긴 것부터 골라도 90%입니다. 무작위가 넘는 자리(90%에서 91.0%)와 같습니다.

중간 비율에서는 무작위보다 못합니다. 짧은 것부터 60%를 고르면 이득의 32.5%만 남는데 무작위는 59.3%이고, 긴 것부터 50%를 고르면 47.1% 대 49.0%입니다. 점수 차와의 짝지은 차이는 짧은 쪽 50% −1.65%p [−3.01, −0.16], 60% −3.05%p [−4.40, −1.81], 긴 쪽 50% −2.07%p [−3.66, −0.61], 60% −2.60%p [−4.16, −1.30]으로 네 칸 모두 구간이 0 아래에 섭니다. 이 글에서 점수 차와 갈린 것은 이 넷뿐입니다.

두 방향이 함께 무작위를 밑도는 것은 이득이 난 질의가 중간 길이에 몰려 있다는 뜻으로 읽을 수 있습니다. 양 끝에서 절반을 채우면 그 무리를 비껴가니까요. 다만 이득이 0이 아닌 질의가 74개라 길이 구간별로 다시 나누면 칸마다 열몇 개뿐이어서, 그 분포를 따로 그리지는 않았습니다.

### 섞은 신호

점수 차와 1위 점수의 순위를 더한 섞은 신호는 50%에서 101.7%로 90%를 넘었습니다. 점수 차보다 한 칸 늦습니다. 순위 상관이 +0.857이라 대부분 점수 차와 같은 질의를 고르고, 다른 질의를 고를 때는 1위 점수의 약점을 함께 끌고 옵니다. 짝지은 차이는 −0.72~+0.05%p로 구간이 전부 0을 품습니다. 섞어서 버는 몫은 이 실험에서 보이지 않았습니다.

## 이득의 분포

### 움직인 질의

출력 첫 줄이 이 실험의 크기를 정합니다. 질의 300개 가운데 재순위로 nDCG@10이 오른 것이 53개, 내린 것이 21개이고, 나머지 226개는 한 자리도 안 바뀌었습니다. 다섯 후보 안에서 순서를 바꿔도 정답의 자리가 그대로이거나, 정답이 다섯 안에 없는 질의입니다. 전부 건 이득 +3.58%p는 사실상 74개 질의가 오르내린 합입니다.

오라클 열이 그 구조를 그대로 보여 줍니다. 이득이 큰 질의부터 고르면 10%(질의 30개)에서 이미 126.0%이고, 20%에서 159.4%에 닿은 뒤 그대로 머뭅니다. 오른 53개를 다 담고 내린 21개를 하나도 안 담으면 전부 건 것보다 1.6배를 법니다. 고르는 일 자체에 이득만큼의 여지가 더 남아 있다는 뜻입니다.

### 신호가 짚는 자리

신호들이 그 여지를 얼마나 짚는지는 오라클과의 순위 상관으로 볼 수 있는데, 점수 차와 오라클의 상관이 +0.144로 낮습니다. 이 값은 이득이 0인 226개 질의의 동점을 무작위로 섞은 순위에서 나와 상관을 깎는 쪽으로 기울어 있으므로, 크기보다 방향만 읽습니다.

방향은 이렇게 정리됩니다. 점수 차가 작은 질의는 cross-encoder가 순위를 바꿀 가능성이 큰 질의이지, 바꿔서 나아질 질의가 아닙니다. 1위와 2위가 붙어 있으면 재순위가 둘을 뒤집기 쉽고, 전체로는 오른 질의(53개)가 내린 질의(21개)보다 많아서 평균이 오릅니다. 선택적 재순위 글이 본 「확신한 질의에서는 재순위가 깎는다」도 같은 그림의 반대편입니다. 점수 차는 「어디서 움직이는가」를 짚고, 「어느 쪽으로 움직이는가」는 1차 검색 점수만으로는 안 보입니다.

## 꺾이는 지점

### 판정

이득의 90%를 지키는 가장 작은 재순위 비율은 점수 차·퍼짐 40%, 섞은 신호 50%, 1위 점수 80%, 질의 길이 90%(두 방향 모두)입니다. 무작위로 고르면 90%에서야 91.0%입니다. 한 줄로 적으면 이렇습니다. 1차 검색 점수 사이의 간격(점수 차·퍼짐)으로 고르면 질의 40%에 걸어 이득의 93.6~94.0%를 지키고, 점수의 높이(1위 점수)로 고르면 같은 몫에 두 배를 걸어야 하며, 질의 길이로 고르면 무작위와 다를 것이 없고 50~60%에서는 점수 차보다 1.65~3.05%p 확실히 낮습니다.

계획이 미리 적어 둔 규칙대로, 점수 차와 퍼짐·섞은 신호·1위 점수 사이는 구간이 0을 품어 「못 가른다」가 결론입니다. 갈린 것은 질의 길이 하나입니다.

### 쓸 자리

선택적 재순위를 이미 점수 차로 걸고 있다면 신호를 바꿀 까닭이 이 실험에서는 나오지 않았습니다. 퍼짐은 같은 일을 하지만 상위 다섯 점수를 다 들고 있어야 하고, 점수 차는 두 숫자의 뺄셈이라 더 쌉니다. 1위 점수 하나로 문턱을 세우는 방식은 「확신이 낮은 질의」를 고르는 것처럼 보여 끌리지만, 이 코퍼스에서는 같은 몫을 지키는 데 두 배를 걸었습니다.

질의 길이처럼 1차 검색 결과를 보지 않고 질의만으로 고르는 기준은 피합니다. 재순위를 걸지 말지를 검색 전에 정하고 싶을 때 쓰고 싶어지는 기준인데, 그 자리에서는 무작위보다 나을 것이 없었습니다. 고르는 기준이 1차 검색 점수를 봐야 일을 한다는 것이 이 글의 실용적인 결론입니다.

## 한계와 측정 환경

### 한계

- scifact 질의 300개, 1차 검색기 하나, cross-encoder 하나입니다. 이득이 0이 아닌 질의가 74개뿐이라 신호 사이의 1%p 남짓한 차이는 가르지 못했고, 1위 점수의 40% 대 80%도 그 폭 안입니다.
- KorQuAD는 재지 않았습니다. 선택적 재순위 글에서 영어 cross-encoder가 KorQuAD에서 전부 걸면 21~24%p를 잃었으므로, 한국어에서 어느 신호가 이득을 지키는지는 다국어 재순위 모델이 있어야 물을 수 있습니다.
- 신호의 방향은 미리 정했습니다(작은 것부터, 질의 길이만 두 방향). 퍼짐이나 1위 점수를 반대 방향으로 고르는 경우는 재지 않았습니다.
- 섞는 방법은 순위의 합 하나입니다. 가중치를 학습하거나 신호 셋 이상을 섞는 것은 하지 않았습니다. 그렇게 하려면 질의를 학습용과 평가용으로 나눠야 하는데, 300개로는 나눌 여유가 없습니다.
- 깊이 5와 256토큰에 묶었습니다. 깊이가 커지면 정답이 후보 안에 들어오는 질의가 늘어 1위 점수의 쓸모가 달라질 수 있습니다.

### 측정 환경

| 항목 | 값 |
|---|---|
| OS | Linux 6.18.44 x86_64, glibc 2.39 |
| CPU / RAM | Intel Xeon @ 2.10GHz, 4 vCPU (`torch.set_num_threads(4)`) / 15GB |
| Python | 3.11.18 |
| 패키지 | torch 2.15.0, sentence-transformers 6.3.0, transformers 5.25.0, datasets 5.2.0, numpy 2.4.6 |
| 1차 검색 | `sentence-transformers/all-MiniLM-L6-v2` (`1110a24`) |
| cross-encoder | `cross-encoder/ms-marco-MiniLM-L-6-v2` (`233902d`) |
| 데이터 | `BeIR/scifact` (`b3b5335`), `BeIR/scifact-qrels` (`2938d17`) test |
| 실행 시간 | 점수 받기 2분 23초, 신호별 훑기 1초 안 |
| 측정일 | 2026-12-02 |

torch는 PyPI 휠(2.15.0)을 GPU 없이 CPU로만 썼습니다. `download.pytorch.org`의 CPU 휠은 이 컨테이너의 프록시에서 막혔습니다(403).

발행 전 자기검사로 가상환경을 새로 만들어 위의 `pip install` 줄로 패키지를 처음부터 다시 깔고, 이 글에서 그대로 떼어 낸 두 스크립트를 다시 돌렸습니다. 위에 실은 출력은 그 재실행의 출력입니다. 처음 실행과 견주면 신호별 훑기의 출력 27줄은 글자 하나 다르지 않았고, 점수 받기에서는 경과 시간 두 값(바이인코더 111.3s → 108.6s, 전체 143.4s → 137.1s)만 달랐습니다. 모델과 데이터는 처음 실행이 받아 둔 Hugging Face 캐시를 다시 읽었습니다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [근사 중복을 색인 전에 거르면: MinHash 0.4~0.5는 원본을 하나도 안 지우고 R@10을 원래대로 돌려놓았고, 0.9에서는 사본 절반이 빠져나갔다](/articles/lab-near-duplicate-filtering)

**다음 글:** [낱말 몇 개만 NFD로 풀렸을 때: 어절 5%부터 R@1이 구간 밖으로 떨어졌고, 바이트 BPE 모델은 토크나이저가 NFC로 되돌려 하나도 안 잃었다](/articles/lab-nfd-partial-mixing)
