---
title: "평균·CLS·최댓값 풀링: Sentence-BERT의 순서는 검색에서도 서는가 — 평균이 이긴 것은 평균으로 학습한 모델에서였고, 최댓값은 어디서나 꼴찌였다"
description: "Sentence-BERT(arXiv 1908.10084) 표 6의 「평균 > CLS > 최댓값」을 풀링 층만 바꿔 scifact·KorQuAD 검색에서 쟀다. 평균으로 학습한 두 모델은 CLS로 바꾸면 3.41~4.44%p, 최댓값으로 바꾸면 20%p를 잃었고, CLS로 학습한 bge-small은 세 풀링이 1.43%p 안에서 구별되지 않았다."
author: "PALDYN Team"
pubDate: "2026-12-15"
category: "paper-notes"
level: "고급"
tags: ["풀링", "Sentence-BERT", "문장임베딩", "논문재현", "scifact", "KorQuAD"]
featured: false
draft: false
---

문장 임베딩 모델 안의 Transformer는 문장 하나를 받아 토큰마다 벡터를 하나씩 돌려줍니다. 검색에 쓰려면 이 벡터 여럿을 하나로 접어야 하고, 그 접는 단계를 **풀링**이라 부릅니다. 접는 방법은 셋이 흔합니다. 모든 토큰 벡터를 평균 내는 **평균 풀링**, 맨 앞 특수 토큰 `[CLS]` 자리의 벡터만 쓰는 **CLS 풀링**, 차원마다 토큰들 중 가장 큰 값을 고르는 **최댓값 풀링**입니다. 풀링이 문장 벡터를 어떻게 만드는지는 [문장 임베딩: SBERT와 의미 검색](/articles/embedding-sentence)이 설명하고, 이 글은 그 세 방법의 순서를 적은 논문 한 편의 표를 검색에서 다시 잽니다.

결과를 먼저 적습니다. 평균으로 학습한 두 모델(`all-MiniLM-L6-v2`·`multilingual-e5-small`)에서는 논문과 같은 순서가 섰습니다. CLS로 바꾸면 scifact nDCG@10이 3.41~4.44%p, 최댓값으로 바꾸면 20%p 남짓 빠졌습니다. 그러나 CLS로 학습한 `bge-small-en-v1.5`에서는 세 풀링이 1.43%p 안에 모였고 구간이 전부 0을 품었습니다. 「평균이 가장 낫다」는 검색에서 「학습 때 쓴 풀링이 가장 낫거나 같다」로 읽어야 했고, 최댓값이 꼴찌라는 것만 세 모델 모두에서 그대로였습니다.

## 재현하려는 주장

### 논문의 표

Reimers와 Gurevych의 「Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks」(arXiv 1908.10084, EMNLP 2019)입니다. 논문은 BERT 위에 풀링 하나를 얹어 문장 벡터를 만들고, 그 풀링으로 평균·CLS·최댓값 셋을 시험했다고 적은 뒤 평균을 기본값으로 삼습니다. 근거는 6절 절제 실험의 표 6입니다. 풀링마다 모델을 따로 학습하고(시드 10개 평균) STS 벤치마크 개발 세트에서 코사인 유사도와 사람 점수의 스피어만 순위 상관(×100)을 적었습니다.

| 풀링 | NLI로 학습(분류 목적) | STSb로 학습(회귀 목적) |
| --- | ---: | ---: |
| 평균 | 80.78 | 87.44 |
| 최댓값 | 79.07 | 69.92 |
| CLS | 79.80 | 86.62 |

논문의 해설도 두 갈래입니다. NLI 분류 목적으로 학습하면 풀링의 영향은 작고, STSb 회귀 목적으로 학습하면 영향이 커서 최댓값이 평균·CLS보다 크게 떨어진다는 것입니다. 어느 열에서나 순서는 평균 > CLS > 최댓값입니다.

### 우리가 재는 것

표 6은 STS, 곧 문장 두 개의 유사도 점수가 사람 판단과 얼마나 같은 순서로 서는가를 잽니다. 검색은 다른 과제입니다. 짧은 질의 하나와 긴 문서 수백 편을 같은 공간에 놓고 정답이 위로 오는지를 봅니다. 그래서 수치를 나란히 둘 자리는 없고, 우리가 재는 것은 **순서의 방향**입니다.

여기서 하나를 먼저 밝혀 둡니다. 논문은 풀링마다 모델을 새로 학습했고, 우리는 이미 학습된 체크포인트에서 풀링 층만 바꿉니다. 평균으로 학습한 모델에 CLS를 걸면 모델이 한 번도 그 자리에 문장 뜻을 모으도록 훈련받지 않은 벡터를 읽는 셈입니다. 그러니 평균이 이기더라도 「평균이 원래 낫다」와 「학습 때 쓴 풀링이 낫다」가 섞입니다. 둘을 가르려고 CLS로 학습한 모델을 하나 함께 둡니다. 그 모델에서도 평균이 이기면 앞쪽, CLS가 이기면 뒤쪽입니다.

판정은 같은 질의에서 두 풀링의 점수를 빼는 **짝지은 부트스트랩**입니다. 차이를 1,000번 복원 추출해 95% 구간을 내고, 구간이 0을 품으면 구별되지 않는다고 적습니다.

## 측정 설계

### 세 모델

| 모델 | 학습 때의 풀링 | 최대 길이 | 질의 접두사 |
| --- | --- | ---: | --- |
| `sentence-transformers/all-MiniLM-L6-v2` | 평균 | 256 | 없음 |
| `intfloat/multilingual-e5-small` | 평균 | 512 | `query: ` · 문서 `passage: ` |
| `BAAI/bge-small-en-v1.5` | CLS | 512 | `Represent this sentence for searching relevant passages: ` |

학습 때의 풀링은 우리가 적은 값이 아니라 저장소의 `1_Pooling/config.json`을 sentence-transformers가 읽어 들인 값이고, 스크립트가 첫 줄에 그대로 찍습니다. 셋 다 384차원이라 차원이 결과에 섞이지 않습니다. 접두사는 [정렬과 균일성](/articles/paper-alignment-uniformity)에서 쓴 것과 같습니다.

### 풀링 세 가지

풀링만 바꾸고 나머지는 하나도 건드리지 않으려고, Transformer를 한 번 돌린 토큰 벡터에서 세 풀링을 함께 뽑습니다. 평균은 패딩을 뺀 모든 토큰의 평균이고, sentence-transformers의 기본 동작대로 `[CLS]`·`[SEP]`와 접두사 토큰도 평균에 들어갑니다. CLS는 0번 자리 벡터입니다. 최댓값은 패딩 자리를 아주 작은 수로 덮은 뒤 차원마다 최댓값을 고릅니다. 셋 다 마지막에 단위 길이로 정규화하고 내적으로 순위를 매깁니다. 정규화를 빼먹으면 무엇이 어긋나는지는 [정규화를 빠뜨리면 얼마나 손해인가](/articles/lab-normalization-bug-cost)가 쟀고, 거기서 센 「Transformer → Pooling → Normalize」 세 칸 가운데 이 글은 가운데 칸 하나만 흔드는 셈입니다.

이렇게 하면 모델을 다시 받거나 저장소 설정을 고칠 필요가 없습니다. 첫 검산도 생깁니다. 저장소의 풀링과 같은 줄은 `SentenceTransformer.encode`가 내는 값과 같아야 하고, 그 값은 앞 글들이 이미 적어 두었습니다.

### 두 코퍼스

scifact는 [Contriever 축소 재현](/articles/paper-contriever-unsupervised)에서 정한 1,000편(정답 283편 + 시드 0 무작위 717편)과 테스트 질의 300개이고, 지표는 nDCG@10입니다. KorQuAD는 [검색 실험대](/articles/lab-retrieval-testbed)의 검증 문단 960개와 질의 5,774개이고, 지표는 R@1과 MRR@10입니다.

KorQuAD에서 읽을 수 있는 모델은 e5-small 하나뿐입니다. MiniLM과 bge-small은 영어 어휘로 학습한 모델이라 한국어 문장을 거의 알아보지 못하고, R@1이 바닥에 붙습니다. 그 두 줄은 풀링의 순서를 말하는 근거로 쓰지 않고 바닥이 어디인지만 보여 줍니다.

## 재현과 출력

### 재현 블록

```bash
pip install torch transformers sentence-transformers datasets numpy
```

`pool.py` — 모델 하나로 두 코퍼스를 인코딩하고 세 풀링의 점수와 짝지은 차이를 냅니다.

```python
import sys, time, numpy as np, torch
from datasets import load_dataset
from sentence_transformers import SentenceTransformer
torch.manual_seed(0); torch.set_num_threads(4); t0 = time.perf_counter()
mid = sys.argv[1]; QP = {"BAAI/bge-small-en-v1.5": "Represent this sentence for searching relevant passages: ", "intfloat/multilingual-e5-small": "query: "}
DP = {"intfloat/multilingual-e5-small": "passage: "}; qp, dp = QP.get(mid, ""), DP.get(mid, "")
st = SentenceTransformer(mid, device="cpu"); print(mid.split("/")[-1], "| 저장소의 풀링:", st[1].pooling_mode, "| max_seq", st.max_seq_length)
def enc(texts, bs=32):  # Transformer 한 번 돌려 세 풀링을 같은 토큰 벡터에서 뽑는다
    order = np.argsort([-len(t) for t in texts]); out = {"mean": [], "cls": [], "max": []}
    for i in range(0, len(texts), bs):
        f = st.preprocess([texts[j] for j in order[i:i + bs]])
        with torch.no_grad(): t = st[0](dict(f))["token_embeddings"]
        m = f["attention_mask"].unsqueeze(-1).float()
        out["mean"].append((t * m).sum(1) / m.sum(1)); out["cls"].append(t[:, 0]); out["max"].append(t.masked_fill(m == 0, -1e9).max(1).values)
    inv = np.argsort(order)
    return {k: torch.nn.functional.normalize(torch.cat(v), dim=1).numpy()[inv] for k, v in out.items()}
def ci(x): return "{:+.4f} [{:+.4f}, {:+.4f}]".format(x.mean(), *np.percentile(x[np.random.default_rng(0).integers(0, len(x), (1000, len(x)))].mean(1), [2.5, 97.5]))
corpus = load_dataset("BeIR/scifact", "corpus")["corpus"]
qtext = {str(q["_id"]): q["text"] for q in load_dataset("BeIR/scifact", "queries")["queries"]}
gold = {}
for r in load_dataset("BeIR/scifact-qrels")["test"]: gold.setdefault(str(r["query-id"]), set()).add(str(r["corpus-id"]))
qids = sorted(gold, key=int); need = set().union(*gold.values())  # 83번과 같은 1,000편: 정답 283편 + 시드 0 무작위 717편
rest = [i for i, d in enumerate(corpus) if str(d["_id"]) not in need]
keep = sorted([i for i, d in enumerate(corpus) if str(d["_id"]) in need] + list(np.random.default_rng(0).choice(rest, 1000 - len(need), replace=False)))
G = np.array([[str(corpus[int(i)]["_id"]) in gold[q] for i in keep] for q in qids]); disc = 1 / np.log2(np.arange(2, 12))
idcg = np.array([disc[:min(g, 10)].sum() for g in G.sum(1)])
D = enc([dp + (corpus[int(i)]["title"] + " " + corpus[int(i)]["text"]).strip() for i in keep]); Q = enc([qp + qtext[q] for q in qids])
val = load_dataset("KorQuAD/squad_kor_v1")["validation"]
paras = sorted({r["context"] for r in val}); pidx = {p: i for i, p in enumerate(paras)}; kg = np.array([pidx[r["context"]] for r in val])
P = enc([dp + p for p in paras]); KQ = enc([qp + r["question"] for r in val], bs=64)
res = {}
for k in ["mean", "cls", "max"]:
    top = np.argsort(-(Q[k] @ D[k].T), 1)[:, :10]; n = (np.take_along_axis(G, top, 1) * disc).sum(1) / idcg
    rank = (-(KQ[k] @ P[k].T)).argsort(1, kind="stable"); pos = (rank == kg[:, None]).argmax(1)
    r1 = (pos == 0).astype(float); mrr = np.where(pos < 10, 1 / (pos + 1), 0.0); res[k] = (n, r1, mrr)
    print(f"  {k:<4} scifact nDCG@10={n.mean():.4f} | KorQuAD R@1={r1.mean():.4f} MRR@10={mrr.mean():.4f}")
base = st[1].pooling_mode
for k in [x for x in res if x != base]:
    print(f"  {k}-{base}: scifact nDCG@10 {ci(res[k][0] - res[base][0])} | KorQuAD R@1 {ci(res[k][1] - res[base][1])}")
print(f"  docs={len(keep)} queries={len(qids)} | paras={len(paras)} kq={len(kg)} | {time.perf_counter() - t0:.0f}s")
```

실행은 모델마다 따로 합니다. bge-small 하나가 4코어에서 3~4분 걸려 한 프로세스에 셋을 넣으면 5분 상한을 넘습니다.

```bash
for m in sentence-transformers/all-MiniLM-L6-v2 intfloat/multilingual-e5-small BAAI/bge-small-en-v1.5; do python pool.py $m; done
```

### 실제 출력

경고와 진행 막대 줄은 걷어 냈습니다. 나머지는 그대로입니다.

```text
all-MiniLM-L6-v2 | 저장소의 풀링: mean | max_seq 256
  mean scifact nDCG@10=0.7976 | KorQuAD R@1=0.0319 MRR@10=0.0480
  cls  scifact nDCG@10=0.7532 | KorQuAD R@1=0.0511 MRR@10=0.0773
  max  scifact nDCG@10=0.5967 | KorQuAD R@1=0.0346 MRR@10=0.0482
  cls-mean: scifact nDCG@10 -0.0444 [-0.0664, -0.0235] | KorQuAD R@1 +0.0192 [+0.0145, +0.0239]
  max-mean: scifact nDCG@10 -0.2009 [-0.2368, -0.1620] | KorQuAD R@1 +0.0028 [-0.0019, +0.0074]
  docs=1000 queries=300 | paras=960 kq=5774 | 75s
multilingual-e5-small | 저장소의 풀링: mean | max_seq 512
  mean scifact nDCG@10=0.7939 | KorQuAD R@1=0.7785 MRR@10=0.8507
  cls  scifact nDCG@10=0.7598 | KorQuAD R@1=0.6692 MRR@10=0.7639
  max  scifact nDCG@10=0.5929 | KorQuAD R@1=0.5947 MRR@10=0.6931
  cls-mean: scifact nDCG@10 -0.0341 [-0.0592, -0.0110] | KorQuAD R@1 -0.1093 [-0.1197, -0.0991]
  max-mean: scifact nDCG@10 -0.2010 [-0.2398, -0.1615] | KorQuAD R@1 -0.1838 [-0.1955, -0.1722]
  docs=1000 queries=300 | paras=960 kq=5774 | 152s
bge-small-en-v1.5 | 저장소의 풀링: cls | max_seq 512
  mean scifact nDCG@10=0.8285 | KorQuAD R@1=0.0908 MRR@10=0.1286
  cls  scifact nDCG@10=0.8322 | KorQuAD R@1=0.0824 MRR@10=0.1201
  max  scifact nDCG@10=0.8180 | KorQuAD R@1=0.0878 MRR@10=0.1237
  mean-cls: scifact nDCG@10 -0.0037 [-0.0134, +0.0049] | KorQuAD R@1 +0.0083 [+0.0031, +0.0128]
  max-cls: scifact nDCG@10 -0.0143 [-0.0308, +0.0005] | KorQuAD R@1 +0.0054 [+0.0000, +0.0107]
  docs=1000 queries=300 | paras=960 kq=5774 | 200s
```

검산 둘이 맞았습니다. MiniLM 평균 줄의 0.7976은 같은 1,000편에서 `encode`로 잰 값과 같고, e5-small 평균 줄의 KorQuAD R@1 0.7785와 MRR@10 0.8507은 실험대 기준선과 넷째 자리까지 같습니다. 직접 짠 풀링이 sentence-transformers의 풀링과 같은 벡터를 낸다는 뜻이라, 나머지 두 줄은 정말 풀링 한 칸만 다른 비교입니다. 스크립트는 처음 짠 가상환경에서 한 번, 패키지를 새로 깐 가상환경에서 한 번 돌렸고 두 실행의 숫자는 넷째 자리까지 같았습니다.

## 풀링별 점수

### 평균으로 학습한 모델

scifact nDCG@10을 모델마다 세 풀링으로 놓으면 이렇습니다.

| 모델(학습 풀링) | 평균 | CLS | 최댓값 |
| --- | ---: | ---: | ---: |
| MiniLM(평균) | 0.7976 | 0.7532 | 0.5967 |
| e5-small(평균) | 0.7939 | 0.7598 | 0.5929 |
| bge-small(CLS) | 0.8285 | 0.8322 | 0.8180 |

평균으로 학습한 두 모델은 논문 표와 같은 순서로 섭니다. 학습 풀링 대비 차이를 짝지은 구간으로 쓰면 MiniLM은 CLS −4.44%p [−6.64, −2.35], 최댓값 −20.09%p [−23.68, −16.20]이고, e5-small은 CLS −3.41%p [−5.92, −1.10], 최댓값 −20.10%p [−23.98, −16.15]입니다. 네 구간 모두 0에서 떨어져 있습니다.

모양까지 논문의 회귀 목적 열과 닮았습니다. 표 6에서 STSb로 학습한 모델은 CLS로 0.82점, 최댓값으로 17.52점을 잃었습니다. 우리 쪽도 CLS는 몇 %p, 최댓값은 20%p로, 하나는 작고 하나는 큽니다. 다만 우리 CLS 손실이 논문보다 큰 것은 당연합니다. 논문은 CLS로 학습한 모델의 CLS를 쟀고, 우리는 평균으로 학습한 모델에서 CLS 자리를 빌려 읽었습니다.

### CLS로 학습한 모델

bge-small에서는 그림이 달라집니다. CLS 0.8322가 가장 높지만 평균이 0.37%p, 최댓값이 1.43%p 낮을 뿐이고 구간이 각각 [−1.34, +0.49], [−3.08, +0.05]로 0을 품습니다. 세 풀링이 구별되지 않습니다.

이 줄이 앞 절에서 세운 물음의 답입니다. 「평균이 원래 낫다」였다면 CLS 모델에서도 평균이 CLS를 넘었어야 하는데 넘지 못했습니다. 「학습 때 쓴 풀링이 낫다」였다면 CLS가 이겨야 하는데, 이기기는 했지만 구별될 만큼은 아니었습니다. 그러니 검색에서 정확히 말할 수 있는 것은 이것입니다. 학습 풀링에서 벗어나서 이득을 본 자리는 한 곳도 없었고, 벗어난 값을 치르는 크기는 모델이 무엇으로 학습했는가에 따라 달랐습니다.

크기가 다른 까닭은 이 실험이 가르지 못합니다. 짐작할 수 있는 것은 하나입니다. bge 계열은 CLS 벡터로 대조 학습을 하지만, 그 위의 Transformer가 문장 뜻을 토큰 벡터 전체에 고르게 퍼뜨려 놓아서 평균을 내도 비슷한 방향이 나올 수 있습니다. 거꾸로 평균으로 학습한 모델은 CLS 자리에 뜻을 모을 이유가 없었습니다. 이것은 짐작이고 잰 것이 아닙니다.

### 한국어 코퍼스

KorQuAD에서 읽을 수 있는 e5-small은 scifact보다 더 크게 흔들렸습니다. 평균 R@1 0.7785가 CLS에서 0.6692로 10.93%p [−11.97, −9.91], 최댓값에서 0.5947로 18.38%p [−19.55, −17.22] 떨어졌습니다. 질의가 5,774개라 구간이 좁고, 순서는 scifact와 같습니다. CLS 손실이 scifact의 세 배 남짓인 것은 KorQuAD 문단이 길고 한국어라 첫 토큰 자리 하나에 담기는 정보가 더 적기 때문일 수 있으나, 이것도 이 글이 가르지 않았습니다.

영어 모델 두 줄은 바닥입니다. MiniLM의 KorQuAD R@1은 세 풀링이 0.0319·0.0511·0.0346이고, bge-small은 0.0908·0.0824·0.0878입니다. 그 사이의 차이(MiniLM의 CLS +1.92%p 같은)는 구간이 0에서 떨어져 있어도 거의 못 찾는 모델끼리의 차이라 풀링의 순서를 말해 주지 않습니다.

## 논문과의 대조

### 순서 대조

| 비교 | 논문(표 6, STSb 스피어만) | 우리(검색, 학습 풀링 대비) |
| --- | --- | --- |
| 평균 학습 · CLS로 바꿈 | 회귀 −0.82 · 분류 −0.98(CLS로 학습한 모델) | scifact −3.41 ~ −4.44%p, KorQuAD −10.93%p |
| 평균 학습 · 최댓값으로 바꿈 | 회귀 −17.52 · 분류 −1.71(최댓값으로 학습한 모델) | scifact −20.09 ~ −20.10%p, KorQuAD −18.38%p |
| CLS 학습 · 평균으로 바꿈 | 해당 없음 | scifact −0.37%p, 구간이 0을 품음 |
| CLS 학습 · 최댓값으로 바꿈 | 해당 없음 | scifact −1.43%p, 구간이 0을 품음 |

논문의 순서 평균 > CLS > 최댓값은 평균으로 학습한 모델에서 검색으로 옮겨도 그대로 섰습니다. 최댓값이 꼴찌라는 것은 셋 모두에서 섰고, 평균으로 학습한 모델에서는 20%p로 가장 큰 손실이었습니다. 서지 않은 것은 「평균이 풀링 자체로 가장 낫다」는 읽기입니다. CLS로 학습한 모델에서 평균은 CLS를 넘지 못했습니다.

두 과제를 나란히 놓을 때 조심할 것이 있습니다. 논문의 숫자는 풀링마다 새로 학습한 모델의 점수이고, 우리 숫자는 학습이 끝난 모델의 풀링을 갈아 끼운 점수입니다. 앞쪽은 「어느 풀링으로 학습할 것인가」에 답하고, 뒤쪽은 「받아 온 모델의 풀링을 바꿔도 되는가」에 답합니다. 같은 표의 행 이름을 빌렸지만 물음이 다릅니다.

### 꺾이는 지점

실무로 옮기면 한 줄입니다. 평균으로 학습한 모델에서 풀링을 바꾸는 순간 CLS로는 scifact 3.41%p부터, 최댓값으로는 20%p를 잃고, 이득을 보는 경우는 없었습니다. CLS로 학습한 모델은 1.43%p 안쪽이라 실수로 바꿔도 이 코퍼스에서는 구별되지 않습니다. 공짜 구간은 「학습 풀링 그대로」 하나이고, 그 밖은 모델에 따라 거의 공짜이거나 크게 비쌉니다.

그래서 풀링을 고를 일은 사실상 없습니다. 고를 일이 생기는 것은 저장소에 `1_Pooling` 설정이 없는 모델을 sentence-transformers로 불러올 때입니다. 그때는 라이브러리가 평균 풀링을 기본으로 달고, 그 모델이 CLS로 학습됐다면 위의 bge처럼 크게 안 다칠 수도, 평균 모델에 CLS를 건 것처럼 다칠 수도 있습니다. 어느 쪽인지는 모델 카드를 읽어야 압니다. 카드가 그 칸을 얼마나 채우는지는 [모델 카드는 학습 데이터를 밝히는가](/articles/spec-embedding-model-cards)이 셌습니다.

## 한계

### 확인되지 않은 것

- 모델은 셋이고 CLS로 학습한 모델은 하나입니다. 「CLS 모델은 풀링에 둔하다」를 bge 계열 밖으로 넓히지 못합니다.
- 풀링마다 새로 학습한 비교는 하지 않았습니다. 논문 표 6이 답한 물음(어느 풀링으로 학습할 것인가)은 이 글이 다시 재지 않았습니다.
- scifact는 300질의라 모델 하나의 nDCG@10 차이 구간이 4~8%p 폭입니다. bge의 「구별되지 않는다」는 차이가 없다는 뜻이 아니라 300질의로 가를 만큼 크지 않다는 뜻입니다.
- KorQuAD에서 읽을 수 있는 것은 e5-small 하나입니다. 한국어에서 CLS 손실이 더 큰 까닭(길이인지 언어인지)은 가르지 못했습니다.
- 평균에 `[CLS]`·`[SEP]`와 접두사 토큰을 넣은 sentence-transformers 기본값만 썼습니다. 접두사를 평균에서 빼는 설정(`include_prompt=False`)은 재지 않았습니다.

### 측정 환경

- 측정일 2026-12-15, Linux 6.18 x86_64 컨테이너, Intel Xeon 2.10GHz 4코어, `torch.set_num_threads(4)`
- Python 3.13.18, torch 2.15.0, transformers 5.27.1, sentence-transformers 6.3.0, datasets 5.2.0, numpy 2.5.5
- `sentence-transformers/all-MiniLM-L6-v2` 리비전 `1110a243`, `intfloat/multilingual-e5-small` `614241f6`, `BAAI/bge-small-en-v1.5` `5c38ec7c`
- 데이터 `BeIR/scifact` `b3b53356`, `BeIR/scifact-qrels` `2938d17d`, `KorQuAD/squad_kor_v1` `01aad238`
- 이 컨테이너에서 `download.pytorch.org`가 프록시 403이라 torch는 PyPI 기본 휠로 깔았습니다
- 실행 시간은 모델마다 1~4분이었고 위 출력의 마지막 줄에 있습니다. 절대 시간은 이 컨테이너의 값이라 결론에 쓰지 않았습니다

---

읽어주셔서 감사합니다. 😊

**지난 글:** [512토큰을 받는 모델로 다시 재면: Luan 등의 길이 주장 — 상한을 256에서 508로 풀자 0.68%p가 돌아왔고, 같은 본문으로 BM25는 2.68%p를 얻었다](/articles/paper-dense-capacity-512-tokens)

**다음 글:** [BM25+의 하한 항: 긴 문서가 과하게 깎인다는 주장 — KorQuAD에서는 이득이 가장 긴 무리에 몰렸고, scifact에서는 어느 무리에서도 갈리지 않았다](/articles/paper-bm25-plus-long-docs)
