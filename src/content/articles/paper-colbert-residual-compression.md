---
title: "ColBERTv2의 잔차 압축: 벡터를 20바이트로 줄이면 품질은 얼마나 깎이는가 — 1%p 안팎이었고, 중심 없이 부호만 남긴 16바이트보다 낫지 않았다"
description: "ColBERTv2의 잔차 압축을 직접 구현해 scifact에서 쟀다. 토큰 벡터를 256바이트에서 20바이트로 줄이면 nDCG@10이 전체 코퍼스에서 0.3~1.0%p, 1,000편에서 0.9~1.8%p 내려갔다. 중심을 쓰지 않고 부호만 남긴 16바이트는 어느 쪽에서도 손실이 보이지 않았다."
author: "PALDYN Team"
pubDate: "2026-12-31"
category: "paper-notes"
level: "고급"
tags: ["ColBERT", "잔차압축", "양자화", "늦은상호작용", "scifact", "논문재현"]
featured: false
draft: false
---

[지난 글](/articles/paper-product-quantization)은 문서 하나를 벡터 하나로 두고 그 벡터를 줄였습니다. ColBERT는 문서를 토큰마다 벡터 하나씩으로 남깁니다. [ColBERT를 직접 재 본 글](/articles/paper-colbert-late-interaction)에서 그 인덱스는 MiniLM의 39배였습니다. 그 글의 한계 절에는 숙제가 하나 적혀 있습니다. 압축한 뒤의 크기는 논문의 바이트 수로 한 계산이고, 압축이 품질에 주는 손실은 재지 않았다는 것입니다. 이 글이 그 숙제입니다.

ColBERTv2의 압축은 토큰 벡터마다 가장 가까운 대표 벡터를 찾아 번호를 적고, 대표와의 차이를 차원당 1비트나 2비트로 남깁니다. 이 차이를 **잔차**(residual)라고 부릅니다. 256바이트가 20바이트나 36바이트가 됩니다.

결과를 먼저 적습니다. 20바이트로 줄이면 nDCG@10이 전체 5,183편에서 0.26~1.01%p 내려갔고 k-평균의 시드 셋 모두 구간이 0에 걸쳤습니다. 손실이 작다는 논문의 주장과 같은 자리입니다. 1,000편에서는 0.92~1.80%p이고 시드 셋 중 둘에서 손실이 뚜렷했습니다.

그런데 대조군으로 넣은 가장 단순한 방식, 곧 대표 벡터 없이 차원마다 부호만 남긴 16바이트는 어느 쪽에서도 원본과 구별되지 않았습니다. 1,000편에서는 시드 셋 중 둘에서 잔차 1비트를 2%p 가까이 앞섰습니다. 논문은 반대로 잔차 쪽이 덜 잃는다고 보고했습니다. 이 코퍼스에서는 그 순서가 재현되지 않았습니다.

## 재현하는 주장

### 논문의 수

Santhanam 등의 「ColBERTv2: Effective and Efficient Retrieval via Lightweight Late Interaction」(2021, arXiv 2112.01488)입니다. 재현하려는 주장은 한 문장입니다. 잔차 압축은 인덱스를 6~10분의 1로 줄이면서 품질을 거의 그대로 지킨다.

부록 B에 근거가 있습니다. MS MARCO에서 원래의 ColBERT에 압축만 걸어 본 값입니다.

| 방식 | MRR@10 | Recall@50 |
| --- | ---: | ---: |
| 압축 없음 | 36.2 | 82.1 |
| 잔차 2비트 | 36.2 | 82.3 |
| 잔차 1비트 | 35.5 | 81.6 |
| 중심 없이 2비트 | 35.7 | 81.8 |
| 중심 없이 1비트 | 34.8 | 80.5 |

아래 두 줄은 논문이 초기 구현이라며 견준 단순한 이진화입니다. 논문의 논지는 이 둘보다 잔차 쪽이 덜 잃는다는 데 있습니다. 같은 1비트에서 0.7 대 1.4입니다.

### 잔차 압축

절차는 네 걸음입니다.

1. 토큰 벡터 전부를 k-평균으로 묶어 중심을 구합니다. 중심의 수는 토큰 벡터 수의 제곱근에 16을 곱하고 2의 거듭제곱으로 내린 값입니다.
2. 토큰 벡터마다 가장 가까운 중심의 번호를 적습니다. 4바이트입니다.
3. 벡터에서 중심을 뺀 잔차를 차원마다 1비트나 2비트로 적습니다. 128차원이라 16바이트나 32바이트입니다.
4. 검색할 때는 중심에 잔차를 더해 벡터를 되살리고, 길이를 1로 맞춥니다.

합쳐서 20바이트나 36바이트입니다. 중심은 인덱스에 한 벌만 둡니다.

### 판정

fp16 원본의 nDCG@10과 견줍니다. 같은 질의에 두 조건을 다 걸어 빼고, 질의 300개를 1,000번 다시 뽑아 평균 차이의 95% 구간을 냅니다. 구간이 0을 품으면 구별되지 않는다고 적습니다. 원본의 상위 10편을 지킨 비율(`keep10`)과, 되살린 벡터가 원본과 얼마나 같은 방향인지(`cosine`)도 함께 냅니다.

## 실험 설계

### 코퍼스

앞 글과 같습니다. scifact에서 정답 문서 283편에 무작위 717편을 더한 1,000편과 질의 300개입니다. 문서는 300토큰, 질의는 32토큰까지 씁니다. 토큰 벡터는 237,188개입니다. 앞 글에서 코퍼스를 줄이면 갈래끼리의 차이도 줄어든다는 것을 봤으므로, 전체 5,183편(토큰 벡터 1,221,388개)에서도 같은 채점을 돌렸습니다. 전체를 인코딩하는 데 15분 넘게 걸려 한 실행 5분의 상한을 넘으므로, 이쪽은 검산으로 씁니다.

### 비교 갈래

| 이름 | 남기는 것 | 토큰당 바이트 |
| --- | --- | ---: |
| `fp16` | 원본 | 256 |
| `C=K + 2-bit` | 중심 번호와 잔차 2비트 | 36 |
| `C=K + 1-bit` | 중심 번호와 잔차 1비트 | 20 |
| `C=K only` | 중심 번호 | 4 |
| `no centroid, 2-bit` | 중심을 안 빼고 바로 2비트 | 32 |
| `no centroid, 1-bit` | 중심을 안 빼고 바로 1비트 | 16 |

중심 수 K는 논문의 규칙이 주는 4,096(1,000편)과, 일부러 줄인 256 둘입니다. 전체 코퍼스에서는 규칙이 16,384를 줍니다.

`C=K only`는 시험지가 너무 쉬운지를 보는 대조군입니다. 번호만 남겨도 순위가 그대로라면 이 코퍼스로는 압축을 시험할 수 없습니다. `no centroid`는 논문이 견준 단순한 이진화를 흉내 낸 것으로, 중심이 정말 일을 하는지를 봅니다.

### 구현

공식 저장소의 색인 코드(`collection_indexer.py`, `residual.py`)를 읽고 그 방식을 numpy로 옮겼습니다. 비트로 줄일 때는 모든 차원의 잔차를 한데 모아 1비트면 두 칸, 2비트면 네 칸으로 개수가 같게 나누고, 칸마다 가운데 값을 대푯값으로 씁니다. k-평균은 공식 기본값대로 네 번 돌립니다. 다른 점은 셋입니다. 공식 코드는 표본의 5%를 떼어 칸의 경계를 정하는데 여기서는 전체에서 뽑은 5만 벡터를 썼습니다. 중심은 묶는 도중에도 길이를 1로 맞추는 구면 k-평균으로 구했습니다. 그리고 후보를 먼저 추리는 빠른 탐색을 쓰지 않고 모든 문서를 전수로 채점했습니다. 압축의 손실만 떼어 보려는 것입니다.

## 재현과 출력

### 벡터 만들기

```bash
pip install torch transformers datasets numpy safetensors faiss-cpu
python3 enc.py 1000
python3 res.py 1000
```

`enc.py`는 앞 글의 인코딩 코드를 그대로 가져와 토큰 벡터를 저장합니다.

```python
import sys, time, string, numpy as np, torch; from datasets import load_dataset
from huggingface_hub import hf_hub_download; from safetensors.torch import load_file; from transformers import AutoTokenizer, BertModel
torch.manual_seed(0); torch.set_num_threads(4); N, M, t0 = int(sys.argv[1]), "colbert-ir/colbertv2.0", time.perf_counter()
corpus = load_dataset("BeIR/scifact", "corpus")["corpus"]; qt = {str(q["_id"]): q["text"] for q in load_dataset("BeIR/scifact", "queries")["queries"]}
gold = {}; [gold.setdefault(str(r["query-id"]), set()).add(str(r["corpus-id"])) for r in load_dataset("BeIR/scifact-qrels")["test"]]
qids = sorted(gold, key=int); need = set().union(*gold.values()); rest = [i for i, d in enumerate(corpus) if str(d["_id"]) not in need]
keep = sorted([i for i, d in enumerate(corpus) if str(d["_id"]) in need] + list(np.random.default_rng(0).choice(rest, min(N, len(corpus)) - len(need), replace=False)))
docs = [(corpus[int(i)]["title"] + " " + corpus[int(i)]["text"]).strip() for i in keep]; R = np.array([[str(corpus[int(i)]["_id"]) in gold[q] for i in keep] for q in qids])
tok = AutoTokenizer.from_pretrained(M); bert = BertModel.from_pretrained(M).eval(); lin = torch.nn.Linear(768, 128, bias=False)
lin.weight.data = load_file(hf_hub_download(M, "model.safetensors"))["linear.weight"]; skip = {tok.pad_token_id} | {tok.convert_tokens_to_ids(c) for c in string.punctuation}
@torch.no_grad()
def enc(texts, marker, ml, query):  # [CLS] 뒤에 표지 토큰([unused0]=질의, [unused1]=문서)을 끼운다
    b = tok(texts, padding="max_length" if query else "longest", truncation=True, max_length=ml - 1, return_tensors="pt"); n = len(texts)
    ids = torch.cat([b.input_ids[:, :1], torch.full((n, 1), marker), b.input_ids[:, 1:]], 1); am = torch.cat([b.attention_mask[:, :1], torch.ones(n, 1, dtype=torch.long), b.attention_mask[:, 1:]], 1)
    if query: ids[ids == tok.pad_token_id] = tok.mask_token_id  # 질의는 [MASK]로 32칸을 채운다
    V = torch.nn.functional.normalize(lin(bert(ids, attention_mask=am).last_hidden_state), dim=-1)
    return [V[j] if query else V[j][torch.tensor([t not in skip for t in ids[j].tolist()]) & am[j].bool()] for j in range(n)]
D = [v for i in range(0, len(docs), 32) for v in enc(docs[i:i + 32], 2, 300, False)]; Q = torch.stack([enc([qt[q]], 1, 32, True)[0] for q in qids])
np.savez(f"tok{len(docs)}.npz", D=torch.cat(D).numpy().astype(np.float16), L=[len(v) for v in D], Q=Q.numpy(), R=R)
print(f"docs={len(docs)} queries={len(qids)} token vectors={sum(map(len, D)):,} elapsed {time.perf_counter() - t0:.0f}s")
```

### 압축과 채점

`res.py`:

```python
import sys, time, numpy as np, faiss
t0 = time.perf_counter(); faiss.omp_set_num_threads(4); z = np.load(f"tok{sys.argv[1]}.npz"); D, L, Q, R = z["D"].astype(np.float32), z["L"], z["Q"], z["R"]
n, N, start = len(D), len(L), np.r_[0, np.cumsum(L)[:-1]]; rng = np.random.default_rng(0); disc = 1 / np.log2(np.arange(2, 12)); ideal = np.array([disc[:min(x, 10)].sum() for x in R.sum(1)])
bs = np.random.default_rng(0).integers(0, len(Q), (1000, len(Q))); ci = lambda x: "{:+6.2f} [{:+6.2f}, {:+6.2f}]".format(*(100 * np.r_[x.mean(), np.percentile(x[bs].mean(1), [2.5, 97.5])]))
norm = lambda A: A / np.linalg.norm(A, axis=1, keepdims=True).clip(1e-9); Y, base = {}, None
def report(name, V, B, table=0):  # V: 되살린 토큰 벡터, B: 벡터당 바이트, table: 중심 표의 바이트
    global base
    S = np.stack([np.maximum.reduceat(V @ q.T, start, axis=0).sum(1) for q in Q]); o = np.argsort(-S, 1, kind="stable")[:, :10]; base = o if base is None else base
    Y[name] = (np.take_along_axis(R, o, 1) * disc).sum(1) / ideal; keep = np.mean([len(set(a) & set(b)) / 10 for a, b in zip(base, o)])
    print(f"{name:<24}{B:>6}{(B * n + table) / 1e6:>9.2f}{np.einsum('ij,ij->i', V, D).mean():>8.4f}{keep:>8.4f}{Y[name].mean():>8.4f}  {ci(Y[name] - Y['fp16'])}", flush=True)
def buckets(A, bits):  # 공식 구현과 같다: 모든 차원을 한데 모은 분위수로 칸을 나누고, 칸마다 대푯값 하나
    s, k = A[rng.choice(n, min(n, 50000), replace=False)].ravel(), 2 ** bits
    return np.quantile(s, np.arange(1, k) / k), np.quantile(s, (np.arange(k) + .5) / k).astype(np.float32)
def quant(A, bits): cut, w = buckets(A, bits); return w[np.searchsorted(cut, A)]
print(f"docs={N} queries={len(Q)} token vectors={n:,} ({n / N:.1f}/doc)\n{'scheme':<24}{'B/vec':>6}{'MB':>9}{'cosine':>8}{'keep10':>8}{'nDCG':>8}  diff vs fp16, %p"); D = norm(D)
report("fp16", D, 256); report("no centroid, 1-bit", norm(quant(D, 1)), 16); report("no centroid, 2-bit", norm(quant(D, 2)), 32)
rule = int(2 ** np.floor(np.log2(16 * np.sqrt(n))))  # 논문의 중심 수 규칙
Ks, seed = ((256, rule), 1) if len(sys.argv) < 3 else ((rule,), int(sys.argv[2]))  # 시드를 주면 규칙대로의 중심 수만 돈다
for K in Ks:
    km = faiss.Kmeans(128, K, niter=4, seed=seed, spherical=True, max_points_per_centroid=100, min_points_per_centroid=1); km.train(D)
    C = km.centroids; near = C[km.index.search(D, 1)[1][:, 0]]; res = D - near
    report(f"C={K} only", norm(near), 4, K * 256)
    for b in (1, 2): report(f"C={K} + {b}-bit", norm(near + quant(res, b)), 4 + 16 * b, K * 256)
print("\npaired differences, %p"); last = f"C={K}"
for a, b in ((f"{last} + 1-bit", "no centroid, 1-bit"), (f"{last} + 2-bit", "no centroid, 2-bit"), (f"{last} + 1-bit", f"{last} only"), (f"{last} + 2-bit", f"{last} + 1-bit")): print(f"{a + ' - ' + b:<44}{ci(Y[a] - Y[b])}")
np.savez(f"y{N}.npz", **Y); print(f"elapsed {time.perf_counter() - t0:.0f}s")
```

### 실제 출력

경고와 내려받기 안내, 진행 막대만 걷어 냈습니다. `MB`에는 중심 표(중심 하나에 256바이트)가 들어 있습니다.

```text
docs=1000 queries=300 token vectors=237,188 elapsed 193s

docs=1000 queries=300 token vectors=237,188 (237.2/doc)
scheme                   B/vec       MB  cosine  keep10    nDCG  diff vs fp16, %p
fp16                       256    60.72  1.0000  1.0000  0.7977   +0.00 [ +0.00,  +0.00]
no centroid, 1-bit          16     3.80  0.7993  0.8067  0.7994   +0.17 [ -0.80,  +1.16]
no centroid, 2-bit          32     7.59  0.9290  0.8983  0.7984   +0.08 [ -0.32,  +0.50]
C=256 only                   4     1.01  0.6860  0.2517  0.4297  -36.79 [-41.08, -32.34]
C=256 + 1-bit               20     4.81  0.8652  0.7383  0.7790   -1.87 [ -3.39,  -0.29]
C=256 + 2-bit               36     8.60  0.9433  0.8687  0.7999   +0.22 [ -0.69,  +1.17]
C=4096 only                  4     2.00  0.8617  0.6323  0.7447   -5.29 [ -7.59,  -2.94]
C=4096 + 1-bit              20     5.79  0.9371  0.7997  0.7885   -0.92 [ -2.25,  +0.34]
C=4096 + 2-bit              36     9.59  0.9709  0.8847  0.7902   -0.75 [ -1.63,  +0.04]

paired differences, %p
C=4096 + 1-bit - no centroid, 1-bit          -1.09 [ -2.54,  +0.27]
C=4096 + 2-bit - no centroid, 2-bit          -0.83 [ -1.89,  +0.07]
C=4096 + 1-bit - C=4096 only                 +4.37 [ +2.57,  +6.19]
C=4096 + 2-bit - C=4096 + 1-bit              +0.17 [ -0.69,  +0.95]
elapsed 144s
```

fp16의 0.7977은 앞 글의 값과 넷째 자리까지 같습니다. k-평균은 시드에 따라 달라지므로 시드 2와 3으로 규칙대로의 중심 수만 다시 돌렸습니다(`python3 res.py 1000 2`). 시드와 무관한 줄은 첫 출력과 같아 뺐습니다.

```text
seed 2
scheme                   B/vec       MB  cosine  keep10    nDCG  diff vs fp16, %p
C=4096 only                  4     2.00  0.8613  0.6313  0.7525   -4.52 [ -6.70,  -2.54]
C=4096 + 1-bit              20     5.79  0.9369  0.8070  0.7804   -1.72 [ -2.98,  -0.64]
C=4096 + 2-bit              36     9.59  0.9708  0.8843  0.7909   -0.68 [ -1.52,  -0.00]
C=4096 + 1-bit - no centroid, 1-bit          -1.90 [ -3.37,  -0.47]
C=4096 + 2-bit - no centroid, 2-bit          -0.76 [ -1.64,  -0.01]

seed 3
scheme                   B/vec       MB  cosine  keep10    nDCG  diff vs fp16, %p
C=4096 only                  4     2.00  0.8610  0.6337  0.7575   -4.02 [ -6.13,  -1.96]
C=4096 + 1-bit              20     5.79  0.9368  0.8033  0.7797   -1.80 [ -3.04,  -0.53]
C=4096 + 2-bit              36     9.59  0.9708  0.8810  0.7952   -0.25 [ -1.15,  +0.71]
C=4096 + 1-bit - no centroid, 1-bit          -1.97 [ -3.23,  -0.69]
C=4096 + 2-bit - no centroid, 2-bit          -0.33 [ -1.26,  +0.64]
```

### 전체 코퍼스

`python3 enc.py 5183`과 `python3 res.py 5183 1`의 출력입니다.

```text
docs=5183 queries=300 token vectors=1,221,388 elapsed 996s

docs=5183 queries=300 token vectors=1,221,388 (235.7/doc)
scheme                   B/vec       MB  cosine  keep10    nDCG  diff vs fp16, %p
fp16                       256   312.68  1.0000  1.0000  0.6917   +0.00 [ +0.00,  +0.00]
no centroid, 1-bit          16    19.54  0.7994  0.7973  0.6883   -0.34 [ -1.35,  +0.74]
no centroid, 2-bit          32    39.08  0.9290  0.8913  0.6924   +0.07 [ -0.69,  +0.77]
C=16384 only                 4     9.08  0.8943  0.7043  0.6785   -1.32 [ -3.24,  +0.68]
C=16384 + 1-bit             20    28.62  0.9536  0.8437  0.6890   -0.26 [ -1.32,  +0.72]
C=16384 + 2-bit             36    48.16  0.9791  0.9110  0.6911   -0.05 [ -0.79,  +0.66]

paired differences, %p
C=16384 + 1-bit - no centroid, 1-bit         +0.08 [ -1.38,  +1.35]
C=16384 + 2-bit - no centroid, 2-bit         -0.12 [ -0.92,  +0.65]
C=16384 + 1-bit - C=16384 only               +1.06 [ -0.32,  +2.56]
C=16384 + 2-bit - C=16384 + 1-bit            +0.21 [ -0.53,  +0.92]
elapsed 748s
```

fp16의 0.6917도 앞 글의 전체 코퍼스 값과 같습니다. 시드 2와 3의 줄은 아래와 같습니다.

```text
seed 2
scheme                   B/vec       MB  cosine  keep10    nDCG  diff vs fp16, %p
C=16384 only                 4     9.08  0.8942  0.7013  0.6711   -2.06 [ -4.14,  +0.03]
C=16384 + 1-bit             20    28.62  0.9535  0.8400  0.6816   -1.01 [ -2.25,  +0.22]
C=16384 + 2-bit             36    48.16  0.9790  0.9063  0.6870   -0.47 [ -1.32,  +0.43]
C=16384 + 1-bit - no centroid, 1-bit         -0.67 [ -2.09,  +0.71]
C=16384 + 2-bit - no centroid, 2-bit         -0.54 [ -1.36,  +0.34]

seed 3
scheme                   B/vec       MB  cosine  keep10    nDCG  diff vs fp16, %p
C=16384 only                 4     9.08  0.8942  0.7033  0.6710   -2.06 [ -4.26,  -0.08]
C=16384 + 1-bit             20    28.62  0.9535  0.8423  0.6821   -0.96 [ -2.04,  +0.08]
C=16384 + 2-bit             36    48.16  0.9790  0.9013  0.6886   -0.31 [ -1.10,  +0.40]
C=16384 + 1-bit - no centroid, 1-bit         -0.61 [ -2.00,  +0.66]
C=16384 + 2-bit - no centroid, 2-bit         -0.38 [ -1.19,  +0.43]
```

이 실행들의 토큰 벡터는 질의 배열의 모양만 다른 앞 판의 `enc.py`로 만들었고, 채점하기 전에 모양만 맞췄습니다.

## 품질

### 잔차 압축

논문의 규칙대로 중심을 둔 두 방식을 시드 셋으로 잰 값입니다. 중심 없는 쪽은 시드를 타지 않습니다. 단위는 %p이고, 별표는 95% 구간이 0을 벗어난 칸입니다.

| 방식 | 논문 (MRR@10, MS MARCO) | 1,000편, 시드 1 · 2 · 3 | 5,183편, 시드 1 · 2 · 3 |
| --- | ---: | --- | --- |
| 잔차 2비트, 36바이트 | 0.0 | −0.75 · −0.68★ · −0.25 | −0.05 · −0.47 · −0.31 |
| 잔차 1비트, 20바이트 | −0.7 | −0.92 · −1.72★ · −1.80★ | −0.26 · −1.01 · −0.96 |
| 중심 없이 2비트, 32바이트 | −0.5 | +0.08 | +0.07 |
| 중심 없이 1비트, 16바이트 | −1.4 | +0.17 | −0.34 |

잔차 쪽의 값은 논문과 크기가 비슷합니다. 2비트는 거의 안 잃고 1비트는 1%p 안팎을 잃습니다. 「품질을 거의 지킨다」는 이 범위에서 재현됐습니다.

다만 시드 하나로 읽었으면 틀릴 뻔했습니다. 처음 돌린 시드 1에서는 두 코퍼스의 잔차가 모두 원본과 구별되지 않아 「손실을 찾지 못했다」고 적을 참이었습니다. 시드를 바꾸자 1,000편의 1비트가 −1.72%p [−2.98, −0.64]와 −1.80%p [−3.04, −0.53]으로 0을 벗어났습니다. 전체 코퍼스에서 구별되지 않은 것도 손실이 없다는 뜻이 아닙니다. 구간의 폭이 위아래로 1%p 남짓이라, 논문이 보고한 0.7만 한 손실은 이 질의 300개로는 보이지 않습니다. 시드 셋이 모두 아래쪽을 가리켰으니 작은 손실은 있다고 보는 편이 맞습니다.

### 중심의 대조군

시험지가 너무 쉬웠던 것은 아닙니다. 1,000편에서 중심 번호만 남기면 4,096개로는 5.29%p [−7.59, −2.94](시드를 바꾸면 4.52와 4.02), 256개로는 36.79%p를 잃습니다. 뭉개면 순위가 무너지는 코퍼스입니다. 중심이 256개뿐이면 잔차 1비트를 얹어도 1.87%p [−3.39, −0.29]가 남았습니다. 잔차가 메워야 할 거리가 멀수록 1비트로는 모자랍니다.

전체 코퍼스는 모양이 다릅니다. 중심이 16,384개로 늘자 번호만 남겨도 시드 셋에서 −1.32, −2.06, −2.06%p였습니다. 앞의 둘은 구간이 0에 걸치고 셋째는 [−4.26, −0.08]로 살짝 벗어납니다. 토큰 하나를 번호 하나로만 적어도 순위의 대부분이 남는다는 뜻이고, 중심이 토큰의 뜻을 잘 요약한다는 논문의 설명과 맞는 방향입니다.

### 중심 없는 부호

여기서 계획에 없던 결과가 나왔습니다. 중심을 아예 쓰지 않고 차원마다 중앙값보다 큰지만 남긴 16바이트가 1,000편에서 +0.17%p [−0.80, +1.16], 전체에서 −0.34%p [−1.35, +0.74]로 원본과 구별되지 않았습니다. 잔차 1비트에서 이것을 뺀 차이는 아래와 같습니다.

| 시드 | 1,000편 | 5,183편 |
| --- | --- | --- |
| 1 | −1.09 [−2.54, +0.27] | +0.08 [−1.38, +1.35] |
| 2 | −1.90 [−3.37, −0.47] | −0.67 [−2.09, +0.71] |
| 3 | −1.97 [−3.23, −0.69] | −0.61 [−2.00, +0.66] |

여섯 칸 가운데 다섯에서 중심을 쓴 쪽이 낮고, 1,000편의 둘은 구간까지 0 아래입니다. 4바이트를 더 쓰고 k-평균까지 돌린 쪽이 구간 밖으로 앞선 칸은 없습니다.

논문의 표에서는 잔차가 0.7 앞섰습니다. 전체 코퍼스에서는 시드 셋 중 둘의 구간이 그 0.7을 품고 있으니 논문이 틀렸다는 말은 아닙니다. 조건도 다릅니다. 논문의 이진화는 후보를 추리는 색인을 따로 두었고, 칸을 나누는 법이 우리와 같은지 확인하지 못했습니다. 말할 수 있는 것은 이 코퍼스에서 품질을 지킨 것이 중심 덕분은 아니었다는 데까지입니다.

단일 벡터에서는 이야기가 달랐습니다. 지난 글에서 384차원 MiniLM의 부호는 같은 scifact에서 5.69%p, 질의를 원본으로 두어도 2.22%p를 잃었습니다. 이 글의 부호도 질의는 원본입니다. ColBERT의 점수는 질의 토큰 32개가 저마다 고른 짝의 합이라, 토큰마다 생긴 오차가 더해지면서 얼마쯤 서로 지워진다고 봅니다. 이 설명을 따로 떼어 시험하지는 않았습니다.

### 복원 정확도

![1,000편에서 되살린 벡터와 원본의 코사인(가로)과 상위 10편 유지율(세로). 중심만 남긴 4,096개는 코사인 0.862에 유지율 0.632이고, 중심 없는 1비트는 코사인이 0.799로 더 낮은데 유지율은 0.807로 더 높다](/assets/posts/paper-colbert-residual-compression-cosine.svg)

되살린 벡터가 원본과 얼마나 닮았는지는 순위를 예측하지 못했습니다. 중심 4,096개만 남기면 코사인이 0.862이고 중심 없는 1비트는 0.799입니다. 벡터만 보면 앞쪽이 더 잘 되살렸는데, 원본의 상위 10편은 0.632 대 0.807로 뒤쪽이 훨씬 많이 지켰습니다. 잔차 1비트는 코사인을 0.937까지 올리고도 유지율이 0.800(시드 2와 3은 0.807과 0.803)으로 중심 없는 1비트와 같은 자리입니다.

까닭은 오차의 모양에 있다고 봅니다. 중심만 남기면 비슷한 토큰들이 한 점으로 합쳐져 서로 다른 문서의 토큰이 똑같아집니다. 점수를 가르던 차이가 통째로 사라집니다. 부호는 토큰마다 다르게 틀리므로 차이가 흐려질 뿐 남습니다. 압축 방식을 고를 때 복원 오차가 작은 쪽을 고르면 여기서는 거꾸로 골랐을 것입니다.

## 크기

### 인덱스

| 방식 | 1,000편 | 줄어든 배수 | 5,183편 | 줄어든 배수 |
| --- | ---: | ---: | ---: | ---: |
| fp16 | 60.72MB | 1 | 312.68MB | 1 |
| 잔차 2비트 | 9.59MB | 6.3 | 48.16MB | 6.5 |
| 잔차 1비트 | 5.79MB | 10.5 | 28.62MB | 10.9 |
| 중심 없이 1비트 | 3.80MB | 16.0 | 19.54MB | 16.0 |
| MiniLM 단일 벡터(fp32) | 1.54MB | 39.4 | 7.96MB | 39.3 |

논문의 6~10배와 맞습니다. 논문의 크기에는 빠른 탐색에 쓰는 역목록이 들어 있고 우리 것에는 없으니 우리 쪽이 조금 후합니다. MiniLM의 두 값은 앞 글에서 잰 것입니다. 39배였던 인덱스가 잔차 1비트로는 MiniLM의 3.6~3.8배가 됩니다. 토큰마다 벡터를 남기는 값이 자릿수 하나만큼 내려왔지만 없어지지는 않았습니다. 물론 MiniLM도 int8로 줄이면 다시 4분의 1이 됩니다.

### 중심 표

1,000편에서 중심 4,096개의 표는 1.05MB로 잔차 1비트 인덱스 5.79MB의 18%입니다. 전체 코퍼스에서도 4.19MB로 15%입니다. 중심 수가 토큰 수의 제곱근으로 느니 코퍼스가 커질수록 이 몫은 줄어듭니다. 번호에 쓰는 4바이트도 이 크기에서는 넉넉합니다. 16,384개까지는 2바이트로 적을 수 있습니다.

## 결정 규칙

### 꺾이는 지점

한 줄로 적으면 이렇습니다. 잔차는 36바이트까지 0.8%p 안쪽만 잃었고, 20바이트에서 1,000편의 시드 셋 중 둘이 1.7%p 넘게 잃기 시작했으며, 번호 4바이트만 남기면 1,000편에서 4.0~5.3%p를 잃었습니다. 중심 없는 부호는 16바이트까지 손실이 보이지 않았습니다.

### 쓸 자리

1. ColBERT를 쓴다면 fp16으로 두지 않습니다. 2비트 잔차로도 인덱스가 6분의 1이 되고 잃은 것은 1%p가 안 됐습니다. 1비트는 10분의 1이 되는 대신 1%p 안팎을 냅니다.
2. 전수로 채점하거나 다른 검색기의 후보만 다시 줄 세운다면 중심 없는 부호부터 시험합니다. k-평균이 필요 없고 더 작습니다. 새 문서가 들어와도 중심을 다시 배울 일이 없습니다.
3. 여러 시드로 잽니다. k-평균이 끼는 압축은 시드에 따라 판정이 바뀌었습니다.
4. 큰 코퍼스에서 ColBERT로 1차 검색을 한다면 중심이 어차피 필요합니다. 가까운 중심의 문서만 추리는 데 쓰기 때문입니다. 그때는 잔차 쪽이 자연스럽습니다. 중심의 값은 품질보다 탐색에 있다고 읽는 편이 이 결과와 맞습니다.
5. 압축을 고를 때 복원 오차로 고르지 않습니다. 원본의 상위 10편을 몇 편 지키는지를 직접 셉니다. 정답표가 없어도 잴 수 있는 값입니다.

늦은 상호작용이 어떤 방식인지는 [문서를 벡터 하나로 뭉개지 않는 검색](/articles/rag-late-interaction)에 있습니다.

## 한계와 측정 환경

### 한계

- 질의 300개, 코퍼스 하나입니다. 1%p보다 작은 손실은 이 표본으로 볼 수 없고, 논문이 보고한 차이가 바로 그 크기입니다. 시드도 셋뿐입니다.
- 논문의 표는 원래의 ColBERT를 학습에 쓴 MS MARCO에서 잰 것이고, 우리는 ColBERTv2 체크포인트를 학습에 쓰지 않은 scifact에서 쟀습니다. 값을 나란히 놓은 표는 크기의 자릿수를 보려는 것입니다.
- 가장 큰 코퍼스가 5,183편입니다. 비슷한 문서가 많아지는 백만 편에서는 부호의 거친 오차가 드러날 수 있습니다. 「중심이 필요 없다」를 그쪽으로 넓히지 않습니다.
- 중심으로 후보를 추리는 단계를 뺐습니다. 실제 색인은 거기서 한 번 더 잃을 수 있습니다.
- 검색 속도는 재지 않았습니다.
- 토큰 벡터는 한 번 fp16으로 줄인 것이 원본입니다. fp32와의 차이는 재지 않았습니다.

### 측정 환경

| 항목 | 값 |
| --- | --- |
| OS | Linux 6.18.44 x86_64 (컨테이너) |
| CPU | Intel Xeon @ 2.10GHz, 4 vCPU, `torch.set_num_threads(4)` |
| Python | 3.13.18 |
| 패키지 | torch 2.16.0, transformers 5.27.1, faiss-cpu 1.16.1, datasets 5.2.0, numpy 2.6.0, safetensors 0.8.0 |
| 모델 | `colbert-ir/colbertv2.0` (`c1e84128`) |
| 데이터 | `BeIR/scifact` (`b3b53356`), `BeIR/scifact-qrels` (`2938d17d`) |
| 실행 시간 | `enc.py` 193초와 `res.py` 144초(1,000편), 996초와 748초(5,183편) |
| 측정일 | 2026-12-31 |

1,000편의 출력은 새 가상환경에 이 글의 `pip install` 줄로 깐 뒤, 실은 스크립트를 그대로 돌려 받은 것입니다. 앞서 한 번 더 돌린 실행과 견주면 시간을 빼고 모두 같았습니다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [곱 양자화(PQ): 같은 바이트면 int8과 1비트보다 나은가 — 48바이트에서 1비트를 크게 이긴 것은 KorQuAD뿐이었고, 평균을 빼 주자 그 차이의 9할이 사라졌다](/articles/paper-product-quantization)
