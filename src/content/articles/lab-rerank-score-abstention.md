---
title: "재순위 점수로 「답 없음」을 가르면: 거짓 응답 5%에서 버리는 질의가 59%에서 28%로 줄었다"
description: "KorQuAD에서 답 없는 질의를 만들고 임베딩 점수와 재순위 점수에 같은 임계값 잣대를 댔다. 거짓 응답 5%에서 잘못 거절되는 답할 질의가 59%에서 28%로, 주제째 없는 질의에서는 18%에서 5%로 줄었다. 두 점수를 섞으면 오히려 나빠졌다."
author: "PALDYN Team"
pubDate: "2026-12-29"
category: "lab-notes"
level: "중급"
tags: ["재순위", "cross-encoder", "임계값", "답 없음", "RAG", "KorQuAD"]
featured: false
draft: false
---

[지난 글](/articles/lab-threshold-vs-corpus-size)은 1위 유사도 점수에 걸어 둔 「답 없음」 임계값이 코퍼스가 커질 때 얼마나 밀리는지 쟀습니다. 이번에는 임계값이 아니라 그 임계값을 거는 점수를 바꿉니다.

출발점은 [「답 없음」을 내는 유사도 임계값은 어디인가](/articles/lab-score-threshold-cutoff)의 결론입니다. 임베딩 점수로 거짓 응답을 5%까지 누르면 답할 수 있는 질의의 63%도 함께 거절됐습니다. 임베딩 점수는 질문과 문단의 주제가 같은지를 재지, 그 문단에 답이 있는지를 재지 않는다는 것이 까닭이었습니다. 그 글은 한계 절에 「cross-encoder 점수는 다르게 갈릴 수 있다」고 남겼습니다.

**cross-encoder**는 질의와 문단을 한 입력으로 이어 붙여 함께 읽고 점수 하나를 내는 모델입니다. 둘을 따로 벡터로 만들어 비교하는 임베딩과 달리 질문의 낱말과 문단의 문장을 맞대어 볼 수 있고, 그래서 1차 검색이 뽑은 후보의 순서를 다시 매기는 재순위에 씁니다. 재순위 자체는 [재순위](/articles/rag-reranking)가 맡습니다. 여기서는 그 점수를 순서가 아니라 「답할지 말지」를 정하는 데 씁니다.

결과를 먼저 적습니다. 거짓 응답률 5%에서 잘못 거절되는 질의가 59.46%에서 27.94%로 줄었습니다. 엉뚱한 주제를 묻는 질의라면 18.47%에서 5.14%였습니다. 두 점수를 섞은 신호는 재순위 점수 하나보다 못했습니다. 다만 임계값을 다른 종류의 질의로 맞추면 무너지는 약점은 재순위 점수도 그대로 물려받았습니다.

## 실험 설계

### 답 없는 질의

만드는 법은 앞의 두 임계값 글과 같습니다. KorQuAD 검증 분할의 문단 960개 가운데 절반을 코퍼스에서 빼면, 정답 문단이 빠진 질의는 답이 코퍼스에 없는 질의가 됩니다. 이것을 답 없는 질의, 정답 문단이 남은 질의를 답 있는 질의라 부릅니다. 빼는 법은 둘입니다.

- 문단 단위: 960개 중 480개를 무작위로 뺍니다. 같은 위키백과 글의 다른 문단은 남아 있기 쉽습니다. 「우리 문서에 그 주제는 있는데 그 답은 없다」에 가깝습니다.
- 글 단위: 글 140편 중 70편을 골라 그 문단을 통째로 뺍니다. 「아예 다른 주제를 물었다」에 가깝습니다.

어느 문단을 빼느냐는 시드 0~9로 열 번 바꿉니다. cross-encoder는 질의와 문단의 쌍마다 모델을 한 번씩 돌려야 해서 질의 5,774개를 다 쓸 수 없습니다. 시드 0으로 500개를 뽑았고, 이 규모에서 빼는 법 하나가 5분 안에 끝납니다.

### 신호 넷

1차 검색은 `multilingual-e5-small`의 코사인이고, 거기서 상위 다섯 문단을 받습니다. 재순위 모델은 `cross-encoder/mmarco-mMiniLMv2-L12-H384-v1`입니다. 파라미터가 약 1억 1,800만 개이고 토큰 없이 받아집니다. MS MARCO를 14개 언어로 기계번역한 데이터로 학습했는데 모델 카드의 언어 목록에 한국어는 없습니다. 바탕이 된 모델이 다국어라 돌아가기는 합니다.

임계값을 거는 값을 **신호**라 부르겠습니다. 견주는 신호는 넷입니다.

- 임베딩 점수: 1차 검색 1위 문단의 코사인. 앞 글의 방식이고 기준선입니다.
- 재순위 점수: 후보 다섯에 매긴 재순위 점수 중 가장 높은 것. 답할 때는 그 문단을 내놓습니다.
- 순위 평균: 위 두 점수를 각각 0~1 사이의 순위로 바꿔 평균한 것. 척도가 다른 두 값을 섞는 가장 단순한 방법입니다.
- 1위만 채점: 임베딩의 1위 문단 하나에만 매긴 재순위 점수. 답할 때도 그 문단을 그대로 냅니다. 계획에는 없던 칸인데, 비용이 5분의 1이라 더했습니다.

### 판정 지표

셋을 셉니다.

- **거짓 응답률**: 답 없는 질의 가운데 임계값을 넘어 답해 버린 비율입니다. 출력에서는 `FAR`입니다.
- **거절률**: 답 있는 질의 가운데 임계값 아래로 떨어져 「답 없음」이 나간 비율입니다. 버리는 질의가 이것이고, 출력에서는 `refused`입니다.
- 정답 응답률: 답 있는 질의 가운데 답했고 내놓은 문단이 정답이기까지 한 비율입니다. 출력에서는 `correct`입니다.

판정은 거짓 응답률 5%에서의 거절률 하나로 합니다. 임계값을 정한 질의에서 그대로 재면 후한 값이 나오므로, 질의를 반으로 갈라 한쪽에서 임계값을 정하고 다른 쪽에서 셉니다. 그래서 표의 거짓 응답률은 목표와 조금씩 다릅니다. 가르기는 200번 되풀이해 평균합니다. 신호 사이의 차이에는 질의를 다시 뽑은 부트스트랩 1,000회의 95% 구간을 붙입니다. 한 번 뽑을 때마다 가르기와 임계값부터 새로 하므로, 임계값을 잘못 잡는 흔들림까지 구간에 들어갑니다.

## 재현과 출력

### 점수 만들기

```bash
pip install torch sentence-transformers datasets numpy
python3 pair_scores.py paragraph 500
python3 pair_scores.py title 500
python3 judge.py paragraph title
```

`pair_scores.py`:

```python
import sys, time, numpy as np, torch
from datasets import load_dataset
from sentence_transformers import CrossEncoder, SentenceTransformer
split, NQ, K, SEEDS = sys.argv[1], int(sys.argv[2]), 5, 10
torch.manual_seed(0); torch.set_num_threads(4); t0 = time.perf_counter()
val = load_dataset("KorQuAD/squad_kor_v1")["validation"]
paras = sorted(set(val["context"])); pidx = {p: i for i, p in enumerate(paras)}
t_of = dict(zip(val["context"], val["title"])); title = np.array([t_of[p] for p in paras]); titles = sorted(set(title))
pick = np.sort(np.random.default_rng(0).choice(len(val), NQ, replace=False))
qs = [val[int(i)]["question"] for i in pick]; gold = np.array([pidx[val[int(i)]["context"]] for i in pick])
m = SentenceTransformer("intfloat/multilingual-e5-small", device="cpu")
P = m.encode(["passage: " + p for p in paras], batch_size=32, normalize_embeddings=True)
Q = m.encode(["query: " + q for q in qs], batch_size=64, normalize_embeddings=True); S = Q @ P.T
print(f"split={split} paragraphs={len(paras)} queries={NQ} full-corpus R@1={(S.argmax(1) == gold).mean():.4f}")
keep, top = np.ones((SEEDS, len(paras)), bool), np.empty((SEEDS, NQ, K), int)
for s in range(SEEDS):
    rng = np.random.default_rng(s)
    if split == "title": keep[s] = ~np.isin(title, rng.permutation(titles)[: len(titles) // 2])
    else: keep[s, rng.permutation(len(paras))[: len(paras) // 2]] = False
    top[s] = np.argsort(-np.where(keep[s], S, -9), 1, kind="stable")[:, :K]
pairs = sorted({(q, int(d)) for s in range(SEEDS) for q in range(NQ) for d in top[s, q]})
ce = CrossEncoder("cross-encoder/mmarco-mMiniLMv2-L12-H384-v1", device="cpu", max_length=512, model_kwargs={"dtype": "bfloat16"})
ce.model.classifier.float().register_forward_pre_hook(lambda mod, a: (a[0].float(),))   # 점수가 1/16 칸으로 뭉치지 않게 마지막 층만 fp32
t1 = time.perf_counter()
sc = ce.predict([(qs[q], paras[d]) for q, d in pairs], batch_size=8, show_progress_bar=False)
R = np.full(S.shape, np.nan, np.float32); R[tuple(np.array(pairs).T)] = sc
print(f"pairs={len(pairs)} rerank={time.perf_counter() - t1:.0f}s distinct scores={len(np.unique(sc))} elapsed={time.perf_counter() - t0:.0f}s")
np.savez(f"abst_{split}.npz", S=S, R=R, top=top, keep=keep, gold=gold, title=title)
```

시드마다 상위 다섯이 다르므로 열 번에 걸쳐 나온 쌍의 합집합을 한 번만 채점합니다. 모델은 bfloat16으로 돌렸습니다. 이 CPU에서 두 배 넘게 빨라지는 대신 숫자가 성기어서, 그대로 두면 10점 근처의 점수가 1/16 간격으로 뭉칩니다. 임계값을 거는 실험에서는 뭉친 점수가 곧 오차라, 점수를 내는 마지막 층만 fp32로 되돌렸습니다. 출력의 `distinct scores`가 그 확인입니다.

```text
split=paragraph paragraphs=960 queries=500 full-corpus R@1=0.7920
pairs=7010 rerank=143s distinct scores=7009 elapsed=206s
split=title paragraphs=960 queries=500 full-corpus R@1=0.7920
pairs=8095 rerank=182s distinct scores=8094 elapsed=243s
```

### 판정 스크립트

`judge.py`:

```python
import sys, numpy as np
from datasets import load_dataset
val = load_dataset("KorQuAD/squad_kor_v1")["validation"]; paras = sorted(set(val["context"]))
rng = np.random.default_rng(0); NAME = ["embed top1", "rerank top5", "rank mean", "rerank top1"]; SD = range(10); FA = {}
def rank01(tune, x): return np.searchsorted(np.sort(tune), x, side="right") / len(tune)
def judge(tu, te, far=5):   # tu에서 임계값을 정하고 te에서 잰다
    out = []
    for s in SD:
        a, na, tna = te[ans[s, te]], te[non[s, te]], tu[non[s, tu]]
        mix = (rank01(e1[s, tu], e1[s]) + rank01(rm[s, tu], rm[s])) / 2
        for x, d in ((e1[s], de[s]), (rm[s], dr[s]), (mix, dr[s]), (r1[s], de[s])):
            ok = x > np.percentile(x[tna], 100 - far)
            out.append((ok[na].mean(), 1 - ok[a].mean(), (ok & (d == gold))[a].mean()))
    return np.array(out).reshape(len(SD), len(NAME), 3)
def halves(): return np.split(rng.permutation(N), 2)
def compare(M):
    B = np.array([judge(rng.choice(a, len(a)), rng.choice(b, len(b))).mean(0) for a, b in (halves() for _ in range(1000))])
    for i in (1, 2, 3):
        line = [f"{NAME[i]:>11} - embed top1 at 5%:"]
        for j, c in ((1, "refused"), (2, "correct")):
            lo, hi = np.percentile(100 * (B[:, i, j] - B[:, 0, j]), [2.5, 97.5])
            line.append(f"{c} {100 * (M[:, i, j] - M[:, 0, j]).mean():+.2f}%p [{lo:+.2f}, {hi:+.2f}]")
        print("  ".join(line))
for split in sys.argv[1:]:
    z = np.load(f"abst_{split}.npz"); S, R, top, keep, gold, title = (z[k] for k in ("S", "R", "top", "keep", "gold", "title"))
    N = len(gold); n = np.arange(N); pick = np.sort(np.random.default_rng(0).choice(len(val), N, replace=False))
    has = np.array([[val[int(i)]["answers"]["text"][0] in p for p in paras] for i in pick])
    r = np.array([R[n[:, None], t] for t in top]); e1 = np.array([S[n, t[:, 0]] for t in top]); rm, r1 = r.max(2), r[:, :, 0]
    de, dr = top[:, :, 0], np.take_along_axis(top, r.argmax(2)[..., None], 2)[..., 0]
    ans = keep[:, gold]; non = ~ans; hit = lambda d: np.mean([(d[s] == gold)[ans[s]].mean() for s in SD])
    print(f"\nsplit={split}  queries={N} answerable per seed={ans.sum(1).mean():.0f}   R@1 of answerable: embed {hit(de):.4f} rerank {hit(dr):.4f}")
    auc = [[(x[s][ans[s]][:, None] > x[s][non[s]]).mean() for s in SD] for x in (e1, rm, r1)]
    print("AUC  " + "   ".join(f"{k} {np.mean(v):.4f} (std {np.std(v):.4f})" for k, v in zip(("embed top1", "rerank top5", "rerank top1"), auc)))
    H = [halves() for _ in range(200)]; M = {f: np.mean([judge(a, b, f) for a, b in H], 0) for f in (20, 10, 5, 2)}
    print(" target " + " ".join(f"{k:>28}" for k in NAME) + "\n        " + " ".join(f"{'FAR':>10}{'refused':>9}{'correct':>9}" for _ in NAME))
    for f, v in M.items(): print(f"{f:>6}% " + " ".join("{:10.4f}{:9.4f}{:9.4f}".format(*x) for x in v.mean(0)))
    print("refused at 5%, min-max over seeds: " + "  ".join(f"{k} {M[5][:, i, 1].min():.3f}-{M[5][:, i, 1].max():.3f}" for i, k in enumerate(NAME)))
    compare(M[5])
    print("no-answer queries above the 5% threshold / all no-answer queries")
    for k, x, d in (("embed top1", e1, de), ("rerank top5", rm, dr)):
        up = [non[s] & (x[s] > np.percentile(x[s][non[s]], 95)) for s in SD]; same = [title[d[s]] == title[gold] for s in SD]; h = [has[n, d[s]] for s in SD]
        f = lambda m, w: np.mean([m[s][w[s]].mean() for s in SD])
        print(f"{k:>12}: winner from same article {f(same, up):.4f} / {f(same, non):.4f}   winner holds the answer string {f(h, up):.4f} / {f(h, non):.4f}")
    non = ~ans & ~np.array([has[n[:, None], t].any(1) for t in top])   # 후보 다섯 중에 답 문자열이 있으면 뺀다
    M5 = np.mean([judge(a, b) for a, b in H], 0); print(f"dropping no-answer queries with the answer string in the top five: {non.sum(1).mean():.0f} left\n  refused at 5%: " + "  ".join(f"{k} {v:.4f}" for k, v in zip(NAME, M5.mean(0)[:, 1])))
    compare(M5)
    FA[split] = {"embed top1": [e1[s][~ans[s]] for s in SD], "rerank top5": [rm[s][~ans[s]] for s in SD]}
if len(FA) == 2:
    print("\nthreshold tuned to FAR 5% on one split, applied to the other (all queries, mean over seeds)")
    for a, b in (("paragraph", "title"), ("title", "paragraph")):
        for k in ("embed top1", "rerank top5"):
            th = [np.percentile(x, 95) for x in FA[a][k]]
            print(f"  {k:>11}: threshold from {a:<9} {np.mean(th):7.4f} (std {np.std(th):.4f})   FAR on {b} {np.mean([(y > t).mean() for y, t in zip(FA[b][k], th)]):.4f}")
```

### 실제 출력

```text
split=paragraph  queries=500 answerable per seed=253   R@1 of answerable: embed 0.8463 rerank 0.9349
AUC  embed top1 0.8046 (std 0.0130)   rerank top5 0.9334 (std 0.0052)   rerank top1 0.9110 (std 0.0086)
 target                   embed top1                  rerank top5                    rank mean                  rerank top1
               FAR  refused  correct        FAR  refused  correct        FAR  refused  correct        FAR  refused  correct
    20%     0.2053   0.3321   0.5999     0.2036   0.0942   0.8732     0.2007   0.1709   0.7952     0.2023   0.1350   0.8058
    10%     0.1070   0.4910   0.4680     0.1047   0.1708   0.8089     0.1048   0.3018   0.6789     0.1046   0.1997   0.7620
     5%     0.0562   0.5946   0.3783     0.0553   0.2794   0.7044     0.0548   0.4132   0.5714     0.0553   0.3066   0.6688
     2%     0.0267   0.7081   0.2749     0.0263   0.4403   0.5484     0.0258   0.5558   0.4328     0.0262   0.4624   0.5261
refused at 5%, min-max over seeds: embed top1 0.549-0.646  rerank top5 0.226-0.330  rank mean 0.348-0.453  rerank top1 0.264-0.371
rerank top5 - embed top1 at 5%:  refused -31.52%p [-43.42, -19.76]  correct +32.62%p [+21.17, +44.12]
  rank mean - embed top1 at 5%:  refused -18.14%p [-26.06, -9.34]  correct +19.31%p [+11.16, +27.32]
rerank top1 - embed top1 at 5%:  refused -28.80%p [-40.63, -16.99]  correct +29.06%p [+18.07, +40.28]
no-answer queries above the 5% threshold / all no-answer queries
  embed top1: winner from same article 0.9526 / 0.6395   winner holds the answer string 0.2910 / 0.1101
 rerank top5: winner from same article 0.9615 / 0.6167   winner holds the answer string 0.4365 / 0.1177
dropping no-answer queries with the answer string in the top five: 199 left
  refused at 5%: embed top1 0.5518  rerank top5 0.2091  rank mean 0.3556  rerank top1 0.2393
rerank top5 - embed top1 at 5%:  refused -34.27%p [-44.53, -21.32]  correct +35.67%p [+23.46, +45.23]
  rank mean - embed top1 at 5%:  refused -19.61%p [-27.01, -10.99]  correct +21.14%p [+12.68, +28.19]
rerank top1 - embed top1 at 5%:  refused -31.25%p [-41.13, -19.77]  correct +31.29%p [+21.06, +40.42]

split=title  queries=500 answerable per seed=271   R@1 of answerable: embed 0.7952 rerank 0.9008
AUC  embed top1 0.9475 (std 0.0067)   rerank top5 0.9877 (std 0.0029)   rerank top1 0.9756 (std 0.0061)
 target                   embed top1                  rerank top5                    rank mean                  rerank top1
               FAR  refused  correct        FAR  refused  correct        FAR  refused  correct        FAR  refused  correct
    20%     0.2039   0.0856   0.7371     0.2057   0.0146   0.8964     0.1997   0.0304   0.8817     0.2053   0.0346   0.7935
    10%     0.1047   0.1334   0.7053     0.1083   0.0265   0.8935     0.1029   0.0534   0.8657     0.1074   0.0653   0.7851
     5%     0.0565   0.1847   0.6710     0.0579   0.0514   0.8814     0.0560   0.0867   0.8427     0.0577   0.0978   0.7771
     2%     0.0273   0.2816   0.5957     0.0282   0.0963   0.8513     0.0268   0.1457   0.7938     0.0277   0.1413   0.7586
refused at 5%, min-max over seeds: embed top1 0.138-0.254  rerank top5 0.034-0.074  rank mean 0.065-0.113  rerank top1 0.066-0.131
rerank top5 - embed top1 at 5%:  refused -13.33%p [-21.34, -6.47]  correct +21.04%p [+13.34, +29.22]
  rank mean - embed top1 at 5%:  refused -9.81%p [-15.22, -5.18]  correct +17.17%p [+10.77, +24.33]
rerank top1 - embed top1 at 5%:  refused -8.69%p [-16.09, -1.94]  correct +10.61%p [+5.51, +16.95]
no-answer queries above the 5% threshold / all no-answer queries
  embed top1: winner from same article 0.0000 / 0.0000   winner holds the answer string 0.1017 / 0.0197
 rerank top5: winner from same article 0.0000 / 0.0000   winner holds the answer string 0.0998 / 0.0266
dropping no-answer queries with the answer string in the top five: 214 left
  refused at 5%: embed top1 0.1733  rerank top5 0.0450  rank mean 0.0776  rerank top1 0.0907
rerank top5 - embed top1 at 5%:  refused -12.83%p [-20.58, -6.37]  correct +20.52%p [+13.05, +29.05]
  rank mean - embed top1 at 5%:  refused -9.57%p [-15.14, -4.79]  correct +16.99%p [+10.40, +23.88]
rerank top1 - embed top1 at 5%:  refused -8.26%p [-15.92, -2.15]  correct +9.94%p [+4.72, +16.46]

threshold tuned to FAR 5% on one split, applied to the other (all queries, mean over seeds)
   embed top1: threshold from paragraph  0.8788 (std 0.0017)   FAR on title 0.0031
  rerank top5: threshold from paragraph  4.0383 (std 0.3998)   FAR on title 0.0038
   embed top1: threshold from title      0.8514 (std 0.0035)   FAR on paragraph 0.3553
  rerank top5: threshold from title     -0.6846 (std 0.2847)   FAR on paragraph 0.3290
```

`embed top1`이 임베딩 점수, `rerank top5`가 재순위 점수, `rank mean`이 순위 평균, `rerank top1`이 1위만 채점입니다. 모델을 불러올 때 찍히는 경고와 진행 표시줄은 뺐습니다. 임베딩 점수의 거절률 59.46%가 앞 글의 63.23%와 조금 다른 것은 질의가 5,774개에서 500개로 줄었고, 임계값을 다른 질의에서 정했기 때문입니다.

## 주제가 남은 질의

### 거절률

문단 단위로 뺀 쪽, 곧 같은 글의 이웃 문단이 코퍼스에 남아 있는 어려운 쪽부터 봅니다.

| 거짓 응답률 목표 | 임베딩 점수 | 순위 평균 | 1위만 채점 | 재순위 점수 |
| ---: | ---: | ---: | ---: | ---: |
| 20% | 33.21% | 17.09% | 13.50% | 9.42% |
| 10% | 49.10% | 30.18% | 19.97% | 17.08% |
| 5% | 59.46% | 41.32% | 30.66% | 27.94% |
| 2% | 70.81% | 55.58% | 46.24% | 44.03% |

칸의 값은 거절률이고 낮을수록 좋습니다. 5%에서 재순위 점수는 임베딩 점수보다 31.52%p 덜 버립니다. 구간은 [−43.42, −19.76]입니다. 질의 500개를 반으로 갈라 임계값을 정하는 탓에 폭이 넓지만 0에서는 멉니다. 시드 열 개 가운데 가장 나쁜 재순위 점수(33.0%)도 가장 좋은 임베딩 점수(54.9%)보다 낮았습니다.

![거짓 응답률 목표를 20%에서 2%로 조일 때 잘못 거절되는 답할 질의의 비율. 재순위 점수는 9%에서 44%로, 임베딩 점수는 33%에서 71%로 올라간다](/assets/posts/lab-rerank-score-abstention-curve.svg)

두 무리가 갈리는 정도도 같은 말을 합니다. 답 있는 질의 하나와 답 없는 질의 하나를 뽑았을 때 앞쪽 점수가 더 높을 확률인 AUC가 0.8046에서 0.9334로 올랐습니다. 다섯 번에 한 번 뒤집히던 것이 열다섯 번에 한 번이 됐습니다.

정답 응답률은 더 크게 벌어집니다. 5%에서 37.83% 대 70.44%입니다. 덜 거절한 몫에 더해, 재순위가 다섯 후보 가운데 정답을 더 자주 골라낸 몫이 함께 들어 있습니다. 임계값이 없을 때 답 있는 질의의 R@1이 임베딩 순서로 0.8463, 재순위 순서로 0.9349입니다.

### 한 쌍의 몫

그렇다면 이득은 다섯을 다시 줄 세운 데서 왔을까요, 점수를 바꾼 데서 왔을까요. 1위만 채점한 칸이 답합니다. 문단 순서를 하나도 안 바꾸고 임베딩의 1위에 재순위 점수만 새로 매겼는데, 5%의 거절률이 30.66%입니다. 임베딩 점수와의 차이 28.80%p는 다섯을 다 채점했을 때의 차이 31.52%p의 91%입니다.

모델을 질의당 한 번 돌리는 것으로 거의 다 얻는 셈입니다. 나머지 네 번이 사는 것은 거절률 2.72%p와, 더 나은 문단을 고르는 몫 3.56%p(정답 응답률 66.88% 대 70.44%)입니다.

### 순위 평균의 손해

두 신호를 섞으면 서로의 빈 곳을 메우리라 기대하기 쉽지만 그렇지 않았습니다. 순위 평균의 거절률은 41.32%로 재순위 점수 하나보다 13.38%p 높습니다. 재순위 점수만 못할 뿐 아니라, 목표 넷 모두에서 한 쌍만 채점한 신호보다도 나빴습니다.

약한 신호에 절반의 발언권을 준 것이 문제입니다. 답 없는 질의가 이웃 문단에서 받은 높은 임베딩 점수가 평균에 그대로 실려 올라옵니다. 검색기의 순위를 반반 섞을 때 약한 쪽이 강한 쪽을 끌어내리는 것과 [같은 모양](/articles/lab-hybrid-rrf-sweep)입니다. 가중치를 재순위 쪽으로 기울이면 나아질 수는 있지만 여기서는 재지 않았습니다.

## 주제째 없는 질의

### 거절률

글 단위로 뺀 쪽은 임베딩 점수로도 제법 갈리던 자리입니다. 그래도 차이가 남습니다.

| 거짓 응답률 목표 | 임베딩 점수 | 순위 평균 | 1위만 채점 | 재순위 점수 |
| ---: | ---: | ---: | ---: | ---: |
| 20% | 8.56% | 3.04% | 3.46% | 1.46% |
| 10% | 13.34% | 5.34% | 6.53% | 2.65% |
| 5% | 18.47% | 8.67% | 9.78% | 5.14% |
| 2% | 28.16% | 14.57% | 14.13% | 9.63% |

5%에서 거절률이 18.47%에서 5.14%로 13.33%p 줄었고 구간은 [−21.34, −6.47]입니다. 정답 응답률은 67.10%에서 88.14%가 됐습니다. 임계값이 없을 때의 R@1이 0.9008이니, 거짓 응답을 스무 번에 한 번으로 누르면서 잃은 정답이 2%p가 안 됩니다. 이쪽에서는 「답 없음」 판정이 거의 공짜가 됩니다.

### 후보 다섯의 몫

1위만 채점한 신호의 처지는 앞 절과 다릅니다. 거절률 9.78%는 임베딩보다 8.69%p 낮지만, 다섯을 다 채점한 5.14%의 두 배 가까이 됩니다. 정답 응답률은 77.71%로 10%p 넘게 처집니다.

글 단위로 빼면 남은 글의 문단은 하나도 안 빠지므로 답 있는 질의마다 같은 글의 형제 문단이 경쟁자로 다 서 있습니다. 임베딩이 형제 문단을 1위로 세운 질의가 그만큼 많고, 그 문단만 채점하면 답이 없다고 나옵니다. 정답이 2위나 3위에 있는데도 거절하는 것입니다. 후보를 여럿 채점하면 이 질의들이 돌아옵니다.

## 남은 거짓 응답

### 이웃 문단

재순위 점수가 임계값을 넘긴 답 없는 질의는 누구일까요. 문단 단위로 뺀 쪽에서 그 96.15%가 같은 글의 이웃 문단을 내놓고 있었습니다. 답 없는 질의 전체에서는 그 비율이 61.67%입니다. 임베딩 점수에서도 95.26%로 비슷합니다. 재순위 점수는 이웃 문단에 속는 횟수를 크게 줄였을 뿐, 마지막까지 속는 상대가 이웃 문단이라는 사실은 바꾸지 못했습니다.

### 우연한 정답

그런데 이 거짓 응답 가운데 일부는 거짓이 아닐 수 있습니다. KorQuAD는 문단마다 질문을 따로 만들었으므로, 정답 문단을 빼도 같은 글의 다른 문단에 같은 답이 적혀 있는 일이 생깁니다. 재순위 점수가 임계값 위로 올린 답 없는 질의의 43.65%에서, 내놓은 문단에 정답 문자열이 그대로 들어 있었습니다. 임베딩 점수에서는 29.10%, 답 없는 질의 전체에서는 11%대입니다.

이 값은 재순위 점수가 답이 있는 문단을 짚어 올린다는 방증이면서, 거짓 응답률이 실제보다 높게 세어지고 있다는 경고이기도 합니다. 그래서 후보 다섯 가운데 하나라도 정답 문자열이 든 답 없는 질의를 전부 빼고 다시 쟀습니다. 시드마다 평균 199개가 남습니다. 5%의 거절률은 임베딩 점수 55.18%, 재순위 점수 20.91%였고 차이는 −34.27%p [−44.53, −21.32]로 조금 더 벌어졌습니다. 연도나 짧은 낱말은 답이 아닌 채로도 문단에 들어 있을 수 있으니 실제 값은 27.94%와 20.91% 사이로 보는 것이 맞습니다.

### 임계값 이식

앞 글에서 가장 위험했던 자리는 임계값을 다른 종류의 질의로 맞추는 것이었습니다. 재순위 점수는 그 약점을 고치지 못했습니다.

| 임계값을 맞춘 질의 | 신호 | 임계값 | 다른 쪽에 걸었을 때 거짓 응답률 |
| --- | --- | ---: | ---: |
| 글 단위 | 임베딩 점수 | 0.8514 | 35.53% |
| 글 단위 | 재순위 점수 | −0.68 | 32.90% |
| 문단 단위 | 임베딩 점수 | 0.8788 | 0.31% |
| 문단 단위 | 재순위 점수 | 4.04 | 0.38% |

엉뚱한 주제의 질문으로만 임계값을 맞추면 −0.68이 나오고, 그 값을 같은 주제의 답 없는 질문에 걸면 셋 중 하나에 답해 버립니다. 임베딩 점수와 사실상 같은 실패입니다. 두 무리를 가르는 힘은 커졌지만, 어떤 답 없는 질문이 들어오느냐에 따라 맞는 임계값이 옮겨 다니는 성질은 그대로입니다.

## 결정 규칙

### 꺾이는 지점

거짓 응답 1%p를 줄이려고 답할 질의 몇 %p를 더 버리는지를 구간마다 나눠 보면 이렇습니다.

| 거짓 응답률 목표 | 임베딩, 주제 있음 | 재순위, 주제 있음 | 임베딩, 주제 없음 | 재순위, 주제 없음 |
| --- | ---: | ---: | ---: | ---: |
| 20% → 10% | 1.62%p | 0.77%p | 0.48%p | 0.12%p |
| 10% → 5% | 2.04%p | 2.20%p | 1.06%p | 0.49%p |
| 5% → 2% | 3.85%p | 5.55%p | 3.32%p | 1.51%p |

값이 1을 넘는 자리가 본전입니다. 같은 주제의 답 없는 질문이 주된 걱정이라면 재순위 점수는 거짓 응답 10%까지가 싸고, 거기서부터는 1%p를 줄일 때마다 답할 질의를 두 배 넘게 버립니다. 엉뚱한 주제라면 5%까지 싸게 내려갑니다. 임베딩 점수는 같은 주제의 질문에서 20%부터 이미 1을 넘었습니다.

재순위 점수의 값이 10% 아래에서 임베딩보다 커 보이는 것은 출발점이 낮아서입니다. 버리는 총량은 모든 목표에서 재순위 쪽이 적습니다.

### 운영 규칙

1. 이미 재순위를 쓰고 있다면 「답 없음」 임계값을 임베딩 점수에서 재순위 점수로 옮깁니다. 점수는 이미 계산돼 있으므로 더 드는 비용이 없습니다.
2. 재순위를 안 쓰고 있다면 1위 한 쌍만 채점하는 것부터 시작합니다. 같은 주제의 답 없는 질문에서 거절률 이득의 91%가 거기서 났습니다. 정답 문단이 2위 아래로 밀리는 일이 잦으면 후보를 늘립니다.
3. 두 점수를 반반 섞지 않습니다. 이 실험의 두 조건과 네 목표 모두에서 재순위 점수 하나보다 나빴습니다.
4. 임계값은 같은 주제의 답 없는 질문을 넣어 맞춥니다. 엉뚱한 주제로만 맞춘 임계값은 재순위 점수에서도 거짓 응답을 33%까지 풀어 줬습니다.

## 한계와 측정 환경

### 한계

- 답 없는 질의를 인위로 만들었습니다. 사람이 실제로 던지는 「우리 문서에 없는 질문」이 두 방식 가운데 어디에 가까운지는 이 실험이 말하지 못합니다.
- KorQuAD 질문은 문단을 읽고 만든 것이라 정답 문단과 낱말이 많이 겹칩니다. 질문과 문단을 맞대어 읽는 모델에 유리한 조건이고, 겹침이 적은 질의에서는 이득이 줄 수 있습니다.
- 재순위 모델과 임베딩 모델이 하나씩입니다. 다른 모델의 점수는 퍼지는 모양이 다르고, 임계값 4.04나 −0.68은 이 모델 밖으로 옮길 수 없습니다.
- 질의가 500개라 구간이 넓습니다. 「31.52%p」보다 「20%p 넘게」로 읽는 편이 안전합니다. 순위 평균과 1위만 채점한 신호 사이처럼 작은 차이는 구간을 따로 재지 않았습니다.
- 코퍼스가 문단 480개 안팎입니다. 코퍼스가 커질 때 재순위 점수의 임계값도 밀리는지는 재지 않았습니다.
- 문단과 질의를 합쳐 512토큰에서 자릅니다. 짧게 재 본 96쌍의 중앙값이 288토큰이고 95번째 백분위가 552토큰이라, 긴 문단 몇은 뒷부분에 있는 답이 잘렸을 수 있습니다.
- 생성 모델에게 문단을 읽히고 답이 있는지 묻는 방법과는 견주지 않았습니다.

### 측정 환경

| 항목 | 값 |
| --- | --- |
| OS | Linux 6.18.44 x86_64 (컨테이너) |
| CPU | Intel Xeon @ 2.10GHz, 4 vCPU (AMX·AVX512-BF16), `torch.set_num_threads(4)` |
| Python | 3.13.18 |
| 패키지 | torch 2.16.0, sentence-transformers 6.3.0, transformers 5.27.1, datasets 5.2.0, numpy 2.6.0 |
| 모델 | `intfloat/multilingual-e5-small` (`614241f6`), `cross-encoder/mmarco-mMiniLMv2-L12-H384-v1` (`1427fd65`, bfloat16) |
| 데이터 | `KorQuAD/squad_kor_v1` (`01aad238`) 검증 분할, 문단 960개, 질의 5,774개 중 500개 (시드 0) |
| 분할 | 문단 단위·글 단위 각 10회 (시드 0~9) |
| 실행 시간 | 206초(문단 단위), 243초(글 단위), 판정 1분 안쪽 |
| 측정일 | 2026-12-29 |

`download.pytorch.org`의 CPU 휠이 이 컨테이너의 프록시에서 막혀 torch는 PyPI 기본 휠로 깔았고, GPU 없이 CPU로만 돌았습니다. 위의 출력은 가상환경을 새로 만들어 이 글의 스크립트를 그대로 돌려 받은 것입니다. bfloat16 연산을 하드웨어로 지원하지 않는 CPU에서는 훨씬 느릴 수 있습니다. 그때는 `model_kwargs`를 빼고 fp32로 돌리면 되고, 점수의 끝자리는 달라집니다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [코퍼스가 커지면 「답 없음」 임계값은 얼마나 밀리는가: 같은 주제의 문단이 남아 있으면 여섯 배에도 제자리였고, 주제째 없으면 1,400편에서 거짓 응답이 두 배가 됐다](/articles/lab-threshold-vs-corpus-size)

**다음 글:** [검색기 셋을 합치면 둘보다 나은가: 학습한 희소 벡터의 몫은 0이었고, 문자 2-gram을 넣자 R@1이 0.55%p 올랐다](/articles/lab-three-way-fusion)
