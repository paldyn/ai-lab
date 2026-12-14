---
title: "512토큰을 받는 모델로 다시 재면: Luan 등의 길이 주장 — 상한을 256에서 508로 풀자 0.68%p가 돌아왔고, 같은 본문으로 BM25는 2.68%p를 얻었다"
description: "앞 글이 남긴 물음, 곧 밀집 검색이 긴 문서에서 줄어드는 것이 256토큰 상한 탓인지를 multilingual-e5-small(512토큰) 한 모델 안에서 길이만 바꿔 쟀다. 상한을 풀자 nDCG@10이 0.68%p 올랐고 가장 긴 무리에서만 2.76%p였으며 둘 다 구간이 0을 품었다. 같은 256 → 508토큰에서 BM25는 2.68%p를 더 얻었다."
author: "PALDYN Team"
pubDate: "2026-12-15"
category: "paper-notes"
level: "고급"
tags: ["밀집검색", "BM25", "문서길이", "최대길이", "논문재현", "scifact"]
featured: false
draft: false
---

밀집 검색 모델에는 **최대 길이**가 있습니다. 모델이 한 번에 읽는 토큰 수의 상한이고, 그보다 긴 문서는 뒤가 잘린 채 벡터 하나가 됩니다. [고정 차원 임베딩은 긴 문서에서 먼저 무너지는가](/articles/paper-dense-capacity-doc-length)는 상한이 256토큰인 `all-MiniLM-L6-v2`로 Luan 등의 길이 주장을 쟀고, 같은 문서를 늘려 갈수록 BM25 대비 우위가 사라진다는 것을 찾았습니다. 그런데 그 모델은 254토큰 뒤를 아예 보지 못하므로, 줄어듦이 상한 탓인지 벡터 용량 탓인지를 가르지 못했다고 한계에 적었습니다. 이 글은 상한이 512토큰인 모델 하나 안에서 그 둘을 가릅니다.

결과를 먼저 적습니다. `multilingual-e5-small`을 같은 문서의 앞 256토큰과 앞 508토큰으로 나눠 재면, 상한을 푼 값은 nDCG@10 +0.68%p였고 구간이 0을 품었습니다. 정답이 가장 긴 무리에서만 +2.76%p로 컸지만 이것도 구간이 0을 품었습니다. 같은 구간에서 BM25는 2.68%p를 더 얻었고 이쪽은 구간이 0에서 떨어져 있습니다. 모델이 늘어난 본문을 다 볼 수 있게 되어도 그 본문의 몫은 BM25가 점추정으로 네 배쯤 더 가져갔고, 두 증가분의 차이(−2.00%p)는 구간이 0을 살짝 품었습니다. 상한이 앞 글의 줄어듦을 설명하는 몫은 작았습니다.

## 재현하려는 주장

### 앞 글이 남긴 물음

Luan, Eisenstein, Toutanova, Collins의 「Sparse, Dense, and Attentional Representations for Text Retrieval」(arXiv 2005.00181, TACL 2021)은 문서 길이와 상관없이 크기가 정해진 벡터 하나로 문서를 나타내는 방식이 긴 문서를 정밀하게 찾는 데 용량의 한계가 있다고 주장합니다. 표 3에서 768차원 밀집 검색은 문단 길이 50토큰일 때 BM25에 1.9점 뒤지다가 400토큰일 때 18.8점 뒤집니다(MRR@10). 표의 전문과 우리가 재는 세 방향은 앞 글에 있어 되풀이하지 않습니다.

앞 글은 그 방향 가운데 하나를 재현했습니다. 같은 문서를 앞 64·128·256토큰으로 자르자 MiniLM의 BM25 대비 우위가 +11.85 → +6.68 → +1.31%p로 줄었습니다. 그리고 두 가지를 못 가렸다고 적었습니다. 하나는 512토큰이나 그 이상을 받는 모델이라면 긴 무리에서 다른 모양이 나올 수 있다는 것, 다른 하나는 줄어듦이 벡터 용량 때문인지 짧은 글 위주로 학습된 탓인지라는 것입니다. 이 글은 앞쪽을 풀고, 뒤쪽은 여전히 남습니다.

### 판정 기준

상한 탓이라면 상한을 풀었을 때 밀집 쪽이 늘어난 본문을 받아 점수를 되찾아야 합니다. 특히 정답 문서가 긴 무리에서 그래야 합니다. 상한 탓이 아니라면 상한을 풀어도 점수가 거의 그대로이고, 늘어난 본문의 몫은 여전히 BM25 쪽이 더 크게 가져갑니다.

그래서 판정의 중심은 같은 모델 안의 비교입니다. e5-small에 앞 256토큰을 넣은 점수와 앞 508토큰을 넣은 점수를 질의마다 빼고, 그 차이를 **짝지은 부트스트랩**으로 1,000번 다시 뽑아 95% 구간을 냅니다. 모델을 바꿔 MiniLM과 e5를 견주면 학습 데이터가 다른 것이 섞이므로, 그 비교는 곁가지로만 둡니다. 구간이 0을 품으면 구별되지 않는다고 적습니다.

## 측정 설계

### 모델과 상한

밀집 쪽은 `intfloat/multilingual-e5-small`입니다. MiniLM과 같은 384차원이고 상한이 512토큰입니다. 질의에는 `query: `, 문서에는 `passage: `를 붙입니다. 특수 토큰 둘과 `passage: `가 차지하는 두 토큰을 빼면 본문이 들어갈 자리는 508토큰이고, 그래서 「상한을 푼 조건」은 앞 508토큰입니다. 이 모델을 고른 까닭과 접두사를 빼면 무엇이 달라지는지는 [검색 실험대](/articles/lab-retrieval-testbed)에 있습니다.

길이는 e5의 토크나이저로 셉니다. 앞 글은 MiniLM 토크나이저로 셌는데, e5는 다국어 어휘라 같은 영어 문장을 조금 더 잘게 쪼갭니다. 그래서 「256토큰」이 두 글에서 같은 글자 수가 아닙니다. 이 글 안에서는 모든 자르기와 무리 나누기가 e5 토큰 하나로 됩니다.

BM25는 앞 글과 같은 `bm25s` 기본값(k1 1.5, b 0.75)에 영어 불용어를 뺀 토큰화입니다. 비교의 기준선은 원문 전체를 색인한 BM25이고, 길이만 바꾼 조건에서는 같은 잘린 글을 색인한 BM25도 함께 잽니다.

### 코퍼스와 길이 무리

scifact 전체 5,183편을 e5-small로 네 번 인코딩하면 이 컨테이너에서 5분을 넘습니다. 그래서 [Contriever 축소 재현](/articles/paper-contriever-unsupervised)부터 써 온 1,000편(정답 283편 + 시드 0 무작위 717편)과 테스트 질의 300개를 씁니다. 코퍼스가 작아 점수가 앞 글보다 전반적으로 높고, 수치를 앞 글과 나란히 두지 않습니다.

질의마다 정답 문서의 e5 토큰 길이를 구해(정답이 여럿이면 평균) 300개를 네 무리로 나눕니다. 출력에 찍힌 경계는 294·338·464토큰입니다. 첫째 무리부터 정답이 254토큰을 넘는 비율이 0.57이고 둘째 무리부터는 1.00이라, 상한 256이 거의 모든 질의의 정답을 자르고 있었다는 뜻입니다. 반면 508토큰을 넘는 문서는 코퍼스의 16.9%뿐입니다. 상한을 풀면 대부분의 문서가 처음으로 통째로 들어갑니다.

### 길이만 바꾼 조건

앞 글의 대조군에 칸 하나를 더합니다. 모든 문서를 e5 토큰으로 앞 64·128·256·508개에서 자르고 글자로 되돌려 네 벌의 코퍼스를 만든 뒤, 각 벌을 BM25와 e5에 같이 넣습니다. 바뀌는 것은 두 갈래가 볼 수 있는 본문의 양뿐이고 질의와 정답은 그대로입니다.

256과 508 사이가 이 글의 새 칸입니다. 앞 글의 MiniLM은 256토큰 뒤를 못 봐서 그 구간에서 BM25만 혼자 움직였습니다. e5는 그 구간을 봅니다. 그러니 거기서 밀집 쪽이 BM25만큼 오르면 앞 글의 줄어듦은 상한 탓이었고, 덜 오르면 상한을 풀어도 남는 무언가 탓입니다.

## 재현과 출력

### 재현 블록

```bash
pip install torch transformers sentence-transformers datasets numpy bm25s
```

```python
import sys, time, numpy as np, torch, bm25s
from datasets import load_dataset
from sentence_transformers import SentenceTransformer
torch.manual_seed(0); torch.set_num_threads(4); t0 = time.perf_counter()
N = int(sys.argv[1])  # 코퍼스 크기: 정답 전부 + 시드 0 무작위 나머지
corpus = load_dataset("BeIR/scifact", "corpus")["corpus"]
qtext = {str(q["_id"]): q["text"] for q in load_dataset("BeIR/scifact", "queries")["queries"]}
gold = {}
for r in load_dataset("BeIR/scifact-qrels")["test"]: gold.setdefault(str(r["query-id"]), set()).add(str(r["corpus-id"]))
qids = sorted(gold, key=int); qs = [qtext[q] for q in qids]; need = set().union(*gold.values())
rest = [i for i, d in enumerate(corpus) if str(d["_id"]) not in need]
keep = sorted([i for i, d in enumerate(corpus) if str(d["_id"]) in need] + list(np.random.default_rng(0).choice(rest, N - len(need), replace=False)))
docs = [(corpus[int(i)]["title"] + " " + corpus[int(i)]["text"]).strip() for i in keep]; dids = [str(corpus[int(i)]["_id"]) for i in keep]
R = np.array([[1.0 if d in gold[q] else 0.0 for d in dids] for q in qids])
DISC = 1.0 / np.log2(np.arange(2, 12)); IDCG = np.array([DISC[:int(min(n, 10))].sum() for n in R.sum(1)])
def ndcg(S): return (np.take_along_axis(R, np.argsort(-S, 1, kind="stable")[:, :10], 1) * DISC).sum(1) / IDCG
def ci(x): return "{:+.4f} [{:+.4f}, {:+.4f}]".format(x.mean(), *np.percentile(x[np.random.default_rng(0).integers(0, len(x), (1000, len(x)))].mean(1), [2.5, 97.5]))
e5 = SentenceTransformer("intfloat/multilingual-e5-small", device="cpu"); e5.max_seq_length = 512; tok = e5.tokenizer
ids = tok(docs, add_special_tokens=False)["input_ids"]; L = np.array([len(x) for x in ids])
glen = np.array([L[R[i] > 0].mean() for i in range(len(qids))]); qb = np.quantile(glen, [0.25, 0.5, 0.75]); grp = np.digitize(glen, qb, right=True)
print(f"docs={len(docs)} e5 tokens median={np.median(L):.0f} p90={np.percentile(L, 90):.0f} over254={np.mean(L > 254):.3f} over508={np.mean(L > 508):.3f}")
print(f"gold-length quartile edges={qb.round(0)} | over254 by quartile=" + " ".join(f"{np.mean(glen[grp == g] > 254):.2f}" for g in range(4)))
qtok = bm25s.tokenize(qs, stopwords="en", return_ids=False, show_progress=False)
bm = bm25s.BM25(); bm.index(bm25s.tokenize(docs, stopwords="en", show_progress=False), show_progress=False)
B = ndcg(np.array([bm.get_scores(q) for q in qtok])); print(f"bm25 full={B.mean():.4f}")
mini = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2", device="cpu")  # 84번의 모델, 상한 256
M = ndcg(mini.encode(qs, normalize_embeddings=True) @ mini.encode(docs, batch_size=32, normalize_embeddings=True).T)
print(f"minilm cap256 dense={M.mean():.4f} dense-bm25={ci(M - B)}")
Qe = e5.encode(["query: " + q for q in qs], normalize_embeddings=True); D, BC = {}, {}
for cut in [64, 128, 256, 508]:  # 508 = 512에서 특수 토큰 둘과 "passage: " 두 토큰을 뺀 본문 상한
    tx = [tok.decode(x[:cut]) for x in ids]; te = time.perf_counter()
    d = ndcg(Qe @ e5.encode(["passage: " + t for t in tx], batch_size=32, normalize_embeddings=True).T); D[cut] = d
    bc = bm25s.BM25(); bc.index(bm25s.tokenize(tx, stopwords="en", show_progress=False), show_progress=False)
    b = ndcg(np.array([bc.get_scores(q) for q in qtok])); BC[cut] = b
    print(f"e5 first{cut:<3} bm25={b.mean():.4f} dense={d.mean():.4f} dense-bm25(same text)={ci(d - b)} dense-bm25(full)={ci(d - B)} enc {time.perf_counter() - te:.0f}s")
for g in range(4):
    m = grp == g
    print(f"Q{g + 1} n={m.sum():2d} len<={[qb[0], qb[1], qb[2], glen.max()][g]:4.0f} bm25={B[m].mean():.4f} minilm-bm25={ci((M - B)[m])} e5@256-bm25={ci((D[256] - B)[m])} e5@508-bm25={ci((D[508] - B)[m])} 508-256={ci((D[508] - D[256])[m])}")
print(f"all  e5 508-256={ci(D[508] - D[256])} bm25 508-256={ci(BC[508] - BC[256])} gap change(same text)={ci((D[508] - BC[508]) - (D[256] - BC[256]))} | total {time.perf_counter() - t0:.0f}s")
```

```bash
python3 dc512.py 1000
```

### 실제 출력

경고와 진행 막대 줄은 걷어 냈습니다. 나머지는 그대로입니다.

```text
docs=1000 e5 tokens median=354 p90=567 over254=0.829 over508=0.169
gold-length quartile edges=[294. 338. 464.] | over254 by quartile=0.57 1.00 1.00 1.00
bm25 full=0.7773
minilm cap256 dense=0.7976 dense-bm25=+0.0203 [-0.0154, +0.0583]
e5 first64  bm25=0.5788 dense=0.6653 dense-bm25(same text)=+0.0866 [+0.0455, +0.1247] dense-bm25(full)=-0.1119 [-0.1559, -0.0611] enc 8s
e5 first128 bm25=0.6609 dense=0.7457 dense-bm25(same text)=+0.0848 [+0.0481, +0.1219] dense-bm25(full)=-0.0316 [-0.0692, +0.0091] enc 19s
e5 first256 bm25=0.7515 dense=0.7875 dense-bm25(same text)=+0.0361 [-0.0008, +0.0709] dense-bm25(full)=+0.0103 [-0.0254, +0.0477] enc 41s
e5 first508 bm25=0.7783 dense=0.7943 dense-bm25(same text)=+0.0160 [-0.0209, +0.0525] dense-bm25(full)=+0.0171 [-0.0196, +0.0534] enc 68s
Q1 n=75 len<= 294 bm25=0.6769 minilm-bm25=+0.1078 [+0.0048, +0.2195] e5@256-bm25=+0.1049 [+0.0062, +0.1958] e5@508-bm25=+0.1007 [+0.0055, +0.1950] 508-256=-0.0042 [-0.0205, +0.0109]
Q2 n=76 len<= 338 bm25=0.8178 minilm-bm25=+0.0006 [-0.0703, +0.0682] e5@256-bm25=-0.0002 [-0.0615, +0.0665] e5@508-bm25=+0.0011 [-0.0622, +0.0678] 508-256=+0.0013 [-0.0334, +0.0337]
Q3 n=76 len<= 464 bm25=0.7928 minilm-bm25=-0.0038 [-0.0627, +0.0544] e5@256-bm25=-0.0442 [-0.1112, +0.0221] e5@508-bm25=-0.0410 [-0.1035, +0.0191] 508-256=+0.0032 [-0.0260, +0.0374]
Q4 n=73 len<=1497 bm25=0.8220 minilm-bm25=-0.0238 [-0.0910, +0.0504] e5@256-bm25=-0.0193 [-0.0873, +0.0534] e5@508-bm25=+0.0083 [-0.0584, +0.0769] 508-256=+0.0276 [-0.0108, +0.0708]
all  e5 508-256=+0.0068 [-0.0086, +0.0240] bm25 508-256=+0.0268 [+0.0107, +0.0441] gap change(same text)=-0.0200 [-0.0418, +0.0016] | total 164s
```

전체 실행은 모델과 데이터 적재를 넣어 164초였습니다. 검산이 하나 있습니다. MiniLM 줄의 0.7976은 같은 1,000편에서 [평균·CLS·최댓값 풀링](/articles/paper-sbert-pooling-strategies)이 따로 짠 풀링으로 잰 값과 넷째 자리까지 같습니다. 스크립트는 처음 짠 가상환경에서 한 번, 패키지를 새로 깐 가상환경에서 한 번 돌렸고 두 실행에 함께 있는 숫자는 넷째 자리까지 같았습니다. 결론의 흔들림은 질의 300개를 다시 뽑는 부트스트랩 구간이 말합니다.

## 상한을 푼 값

### 무리별 격차

원문 BM25(0.7773)를 기준으로 무리마다 밀집 쪽의 격차를 놓으면 이렇습니다.

| 정답 길이 무리 | e5 토큰 | BM25 | e5 앞 256 − BM25 | e5 앞 508 − BM25 | 508 − 256 |
| --- | --- | ---: | --- | --- | --- |
| 1 | ~294 | 0.6769 | +10.49%p | +10.07%p | −0.42%p [−2.05, +1.09] |
| 2 | 295~338 | 0.8178 | −0.02%p | +0.11%p | +0.13%p [−3.34, +3.37] |
| 3 | 339~464 | 0.7928 | −4.42%p | −4.10%p | +0.32%p [−2.60, +3.74] |
| 4 | 465~1,497 | 0.8220 | −1.93%p | +0.83%p | +2.76%p [−1.08, +7.08] |
| 전체 | | 0.7773 | +1.03%p | +1.71%p | +0.68%p [−0.86, +2.40] |

상한을 풀어 움직인 것은 넷째 무리뿐입니다. 정답이 465토큰을 넘는 질의에서 밀집 쪽은 BM25에 1.93%p 뒤지다가 0.83%p 앞서게 됐습니다. 판정 기준이 상한 탓일 때 기대한 바로 그 자리이고 방향도 맞습니다. 그러나 그 2.76%p의 구간이 [−1.08, +7.08]로 0을 품고, 나머지 세 무리는 1%p 안쪽에서 오르내립니다. 전체로는 +0.68%p입니다.

첫째 무리가 0.42%p 내려간 것은 짧은 정답 탓이 아닙니다. 그 무리에도 정답이 254토큰을 넘는 질의가 절반 남짓 있고, 그 정답과 겨루는 오답 문서들도 함께 길어져 순위가 오르내립니다. 구간이 [−2.05, +1.09]라 구별되지 않습니다.

### 같은 모델 안의 256과 508

모델을 바꾼 비교도 같은 말을 합니다. 원문을 넣은 MiniLM(상한 256)은 BM25보다 2.03%p 높고 구간이 [−1.54, +5.83]이라 구별되지 않았습니다. 상한이 두 배인 e5의 앞 508은 +1.71%p로 거의 같은 자리입니다. 상한이 두 배인 모델로 바꿔도 BM25와의 관계가 달라지지 않았습니다.

정리하면 앞 글이 걱정한 「512토큰을 받는 모델이라면 긴 무리에서 다른 모양이 나올 수 있다」는, 방향으로는 맞았고 크기로는 300질의 안에서 가려지지 않았습니다. 상한이 가리던 몫은 많아야 가장 긴 무리에서 몇 %p였습니다.

## 늘어난 본문의 몫

### BM25와 밀집의 증가분

길이만 바꾼 조건에서 같은 잘린 글을 두 갈래에 넣은 점수입니다.

| 조건 | BM25 | e5 | e5 − BM25(같은 글) |
| --- | ---: | ---: | --- |
| 앞 64토큰 | 0.5788 | 0.6653 | +8.66%p [+4.55, +12.47] |
| 앞 128토큰 | 0.6609 | 0.7457 | +8.48%p [+4.81, +12.19] |
| 앞 256토큰 | 0.7515 | 0.7875 | +3.61%p [−0.08, +7.09] |
| 앞 508토큰 | 0.7783 | 0.7943 | +1.60%p [−2.09, +5.25] |

모양은 앞 글의 MiniLM과 같습니다. 짧을 때 밀집이 크게 앞서고, 본문이 늘수록 그 우위가 줄어 256토큰부터 구간이 0을 품습니다. 새로운 것은 마지막 줄입니다. e5는 256에서 508로 가는 구간을 볼 수 있는데도 우위가 +3.61에서 +1.60%p로 계속 줄었습니다. 그 구간에서 BM25는 2.68%p [+1.07, +4.41] 올라 구간이 0에서 떨어져 있고, e5는 0.68%p [−0.86, +2.40] 올라 0을 품습니다. 다만 둘의 차이, 곧 같은 글 위의 격차가 바뀐 크기는 −2.00%p [−4.18, +0.16]로 구간이 0을 살짝 품습니다. 「BM25가 더 많이 가져갔다」는 점추정으로 네 배이고, 300질의로는 경계에 걸려 있습니다.

같은 글이 늘어날 때 BM25는 늘어난 낱말을 역색인에 전부 적고 그 낱말이 질의와 맞으면 그대로 점수에 씁니다. 밀집 쪽은 늘어난 글을 같은 384칸에 다시 눌러 담습니다. 이번에는 모델이 그 글을 읽지 못한 것이 아니라 읽고도 덜 받았습니다(차이의 구간이 0을 살짝 품는다는 단서는 그대로입니다). 이것이 Luan 등이 말한 고정 길이 인코딩의 용량 쪽 설명과 같은 방향입니다. 다만 같은 방향을 「e5가 짧은 글 위주로 학습되어 긴 입력을 덜 잘 쓴다」로도 설명할 수 있고, 이 실험은 그 둘을 가르지 못합니다.

### 꺾이는 지점

한 줄로 적으면 이렇습니다. 이 1,000편에서 e5-small의 BM25 대비 우위는 앞 128토큰까지 구간이 0에서 떨어져 있고(+8.48%p), 앞 256토큰부터 0을 품습니다(+3.61%p [−0.08, +7.09]). 상한을 256에서 508로 푸는 값은 전체 +0.68%p, 가장 긴 무리에서 +2.76%p이고 둘 다 구별되지 않습니다. 문서를 128토큰 안쪽 조각으로 자르는 데까지는 밀집이 공짜로 앞서고, 256토큰을 넘는 조각부터는 상한이 512인 모델을 골라도 BM25와 같은 자리에 섭니다.

실무로 옮기면, 긴 문서를 다루려고 상한이 큰 모델로 갈아타는 것보다 문서를 짧게 자르는 쪽이 이 코퍼스에서는 값이 컸습니다. 앞 64토큰에서 앞 508토큰으로 갈 때 바뀐 우위(+8.66 → +1.60%p)가 상한을 푼 값(+0.68%p)보다 열 배쯤 큽니다. 조각 크기와 검색 성능의 곡선은 [청크 크기와 recall](/articles/lab-chunk-size-recall-curve)이, 잘린 문서가 잃는 것은 [512토큰에서 잘리는 문서는 얼마를 잃는가](/articles/lab-long-document-truncation)가 따로 쟀습니다.

## 한계

### 확인되지 않은 것

- 모델은 e5-small 하나이고 상한은 512입니다. 8,192토큰처럼 훨씬 긴 상한을 가진 모델은 재지 않았습니다. 그런 모델은 대개 크기가 커서 이 컨테이너의 5분 안에 들지 않습니다.
- 코퍼스는 scifact 1,000편입니다. 508토큰을 넘는 문서가 16.9%뿐이라, 상한을 풀어 새로 들어오는 본문의 양 자체가 많지 않습니다. 본문이 수천 토큰인 코퍼스라면 상한의 몫이 더 클 수 있습니다.
- 무리 하나가 75개 안팎이라 넷째 무리의 +2.76%p 같은 값도 구간이 0을 품습니다. 「상한 탓이 아니다」는 상한의 몫이 없다는 뜻이 아니라 300질의로 가를 만큼 크지 않다는 뜻입니다.
- 늘어난 본문을 밀집 쪽이 덜 받는 까닭이 벡터 용량인지 학습 데이터의 길이 분포인지는 가르지 못했습니다. e5의 학습 데이터 길이 분포는 모델 카드에 적혀 있지 않습니다.
- MiniLM과 e5의 비교는 학습 데이터와 어휘가 함께 다릅니다. 판정은 e5 안의 비교로만 했습니다.

### 측정 환경

- 측정일 2026-12-15, Linux 6.18 x86_64 컨테이너, Intel Xeon 2.10GHz 4코어, `torch.set_num_threads(4)`
- Python 3.13.18, torch 2.15.0, transformers 5.27.1, sentence-transformers 6.3.0, datasets 5.2.0, numpy 2.5.5, bm25s 0.3.17
- `intfloat/multilingual-e5-small` 리비전 `614241f6`, `sentence-transformers/all-MiniLM-L6-v2` `1110a243`, 데이터 `BeIR/scifact` `b3b53356`·`BeIR/scifact-qrels` `2938d17d`
- 이 컨테이너에서 `download.pytorch.org`가 프록시 403이라 torch는 PyPI 기본 휠로 깔았습니다
- 인코딩 시간은 출력의 `enc` 칸에 있습니다(앞 508토큰 1,000편에 1분 남짓). 절대 시간은 이 컨테이너의 값이라 결론에 쓰지 않았습니다

---

읽어주셔서 감사합니다. 😊

**지난 글:** [문단 대신 문장으로 색인하면: Dense X의 단위 주장 축소 재현 — 문단 recall은 샀고, 1위 조각에 든 답은 잃었다](/articles/paper-retrieval-granularity)

**다음 글:** [평균·CLS·최댓값 풀링: Sentence-BERT의 순서는 검색에서도 서는가 — 평균이 이긴 것은 평균으로 학습한 모델에서였고, 최댓값은 어디서나 꼴찌였다](/articles/paper-sbert-pooling-strategies)
