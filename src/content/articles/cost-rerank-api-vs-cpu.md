---
title: "재순위 API와 CPU 자체 호스팅의 손익분기 — 처리량이 아니라 월 질의 수가 갈랐고, 요청당 요금이면 월 5만~13만 건이 경계였다"
description: "cross-encoder 셋의 처리량을 깊이 5·20·50에서 재고 AWS 인스턴스 요금과 재순위 API 여덟 줄의 단가를 같은 식에 넣었다. 요청당 요금과는 인스턴스가 절반 이하만 일해도 본전이라 경계는 월 5만~13만 질의였고, 토큰 요금의 가벼운 API는 ModernBERT로는 쉬지 않고 돌려도 못 따라갔다."
author: "PALDYN Team"
pubDate: "2026-12-01"
category: "tools"
level: "중급"
tags: ["재순위", "비용", "손익분기", "자체 호스팅", "CPU", "가격 정책"]
featured: false
draft: false
---

[재순위를 붙일 것인가, 큰 임베딩을 쓸 것인가](/articles/cost-rerank-vs-bigger-embedding)가 「재순위를 붙일 것인가」를 물었다면 이 글은 「붙인다면 어디서 돌릴 것인가」를 묻습니다. 재순위 모델을 우리 CPU 인스턴스에 올릴지, 요청마다 돈을 내는 API를 부를지입니다. 식은 [임베딩 API와 CPU 자체 호스팅의 손익분기](/articles/cost-embedding-selfhost-breakeven)에서 세운 것을 그대로 옮기고, 그 사이를 이 컨테이너에서 다시 잰 cross-encoder 처리량으로 잇습니다. 재순위가 무엇이고 왜 쌍을 함께 읽는 모델이 더 정확한지는 [RAG 리랭킹](/articles/rag-reranking)이 맡습니다.

결과를 먼저 적습니다. 요청당 요금을 받는 API(Vertex·Bedrock $1, Cohere $2~2.5 / 1,000건)와 견주면 CPU 쪽 질의 1건의 값이 API의 절반을 넘지 않았습니다. 인스턴스가 그 비율만큼만 일해도 본전이라는 뜻이라, 경계를 정한 것은 처리량이 아니라 인스턴스를 켜 두는 월 $130.31이었고 그 돈이 API로 월 5.2만~13만 질의였습니다. 토큰 단위로 받는 API와는 깊이에 따라 경계가 월 14만~348만 질의로 움직였고, 가장 싼 토큰 요금($0.02/100만 토큰)과는 ModernBERT 재순위가 인스턴스를 쉬지 않고 돌려도 1.22~1.41배 비쌌습니다.

## 손익분기 식

### 질의 1건의 값

자체 호스팅에서 질의 1건의 값은 인스턴스의 시간당 요금 $$c$$를 그 인스턴스가 1초에 처리하는 질의 수 $$q$$로 나눈 것입니다.

$$\text{자체 단가} = \frac{c}{3600\, q}$$

임베딩 글은 처리량을 토큰으로 셌지만 재순위는 질의로 셉니다. 재순위 API 가운데 절반이 질의 단위로 값을 매기기 때문입니다. 그리고 재순위의 질의 1건은 깊이 $$k$$, 곧 1차 검색이 넘긴 후보 문서 $$k$$개를 질의와 한 쌍씩 채점하는 일이라 $$q$$는 깊이에 거의 반비례합니다.

### 두 가지 과금 단위

재순위 API의 값은 단위가 둘로 갈립니다.

| 단위 | 질의 1건의 값 | 깊이의 영향 |
| --- | --- | --- |
| 질의당 | $$p_q$$ | 없음(정해진 문서 수까지) |
| 토큰당 | $$p_t \times T(k)$$ | $$T(k)$$가 깊이에 비례 |

$$T(k)$$는 깊이 $$k$$에서 질의 1건이 API에 넘기는 토큰 수입니다. 질의와 문서 $$k$$편을 쌍으로 묶어 넣으므로 질의 토큰이 $$k$$번, 문서 토큰이 한 번씩 들어갑니다. 이 글은 그 값을 쌍 $$k$$개를 cross-encoder 토크나이저로 자르지 않고 센 합으로 잽니다. 벤더가 쓰는 토크나이저와 세는 규칙은 확인하지 못했으므로, 토큰 단가 칸은 이 환산식을 거친 근사입니다.

### 손익분기 가동률

실시간 검색에 붙는 재순위는 질의가 언제 올지 몰라 인스턴스를 켜 두어야 합니다. 한 달 요금이 $$Hc$$로 고정되고($$H$$ = 730시간), API는 한 달 질의 수 $$V$$에 비례합니다. 둘이 같아지는 **월 손익분기 질의 수**는 $$V^{*} = Hc / p$$입니다. 이것을 인스턴스가 한 달에 처리할 수 있는 최대 질의 수 $$3600 qH$$로 나누면 임베딩 글과 같은 식이 나옵니다.

$$u^{*} = \frac{V^{*}}{3600\, q H} = \frac{\text{자체 단가}}{p}$$

$$u^{*}$$는 손익분기에서 인스턴스가 실제로 일하는 시간의 비율, 곧 **손익분기 가동률**입니다. 이 값이 1보다 작으면 월 질의가 $$V^{*}$$를 넘는 순간부터 자체 호스팅이 싸고, 1보다 크면 인스턴스를 쉬지 않고 돌려도 API가 쌉니다. 그래서 이 글의 표는 전부 $$u^{*}$$로 적습니다.

## 재료

### 처리량 측정

재순위 모델 셋은 [CPU에서 돌릴 수 있는 재순위 모델](/articles/bench-reranker-models-cpu)이 잰 여섯 중 양 끝과 기준입니다. 가장 가벼운 `ms-marco-TinyBERT-L-2-v2`(4.4M 파라미터), 앞 글들의 기준인 `ms-marco-MiniLM-L-6-v2`(22.7M), 혼자 품질이 갈렸던 `gte-reranker-modernbert-base`(149.6M)입니다. 그 글에서 셋의 nDCG@10 이득은 +3.21%p·+3.58%p·+5.94%p였습니다. 입력은 그 글처럼 256토큰에서 자르고 4스레드·배치 16으로 채점합니다.

계획대로 처리량은 계획서나 앞 글의 값을 쓰지 않고 이 컨테이너에서 다시 쟀습니다. 재순위가 채점할 후보는 scifact 질의 300개마다 1차 검색 상위 50편입니다. 1차 검색은 [torch 없이 임베딩 돌리기](/articles/bench-lightweight-embedding-runtimes)에서 scifact에서 MiniLM과 구별되지 않았던 정적 임베딩 `potion-retrieval-32M`으로 뽑았습니다. 5,183편을 1초 안에 인코딩해서 측정 시간을 재순위에 다 쓸 수 있기 때문입니다. 재순위의 시간은 쌍의 길이에 달려 있고, 후보가 scifact 초록인 한 1차 검색이 무엇이든 그 길이는 비슷합니다.

깊이 5·20·50마다 시드 0으로 섞은 질의를 차례로 채점하며 20초를 채웁니다. 가장 느린 칸에서도 질의 10개는 채우도록 했습니다. 질의마다 `predict` 한 번을 감싸 재고 중앙값을 처리량으로 씁니다. 앞 절반과 뒤 절반의 중앙값을 따로 찍어 측정 도중에 기계가 흔들렸는지 봅니다.

### 단가와 요금

재순위 API의 단가는 [출력 쪽의 한국어 팽창](/articles/cost-korean-output-token-tax)이 쓴 `litellm` 패키지의 단가표에서 받았습니다. 그 표의 `mode`가 `rerank`인 행이 41개이고, 단가 칸은 `input_cost_per_query`와 `input_cost_per_token` 둘입니다. 그중 벤더 다섯의 여덟 줄을 골랐습니다.

이 단가표는 벤더가 쓴 문서가 아니라 커뮤니티가 옮겨 적은 2차 출처입니다. 그래서 벤더 문서를 직접 열어 대조하려 했는데, 다섯 중 하나만 열렸습니다.

```
https://cohere.com/pricing  curl: (56) CONNECT tunnel failed, response 403
https://docs.voyageai.com/docs/pricing  curl: (56) CONNECT tunnel failed, response 403
https://jina.ai/reranker/  curl: (56) CONNECT tunnel failed, response 403
https://aws.amazon.com/bedrock/pricing/  curl: (56) CONNECT tunnel failed, response 403
```

열린 것은 Google의 Vertex AI Search 가격표입니다. 「Ranking $1.00 / 1,000 count」와 「A query is defined as having up to 100 documents」를 적고 있어, 단가표의 `vertex_ai/semantic-ranker-default-004` 행 `input_cost_per_query=0.001`과 맞습니다. 대조할 수 있는 한 줄이 맞았다는 것까지가 이 글이 2차 출처에 대해 말할 수 있는 것입니다. 나머지 일곱 줄은 출처를 필드 이름으로 밝히고 패키지 버전을 박아 둡니다.

인스턴스 요금은 임베딩 글과 같이 AWS가 공개하는 EC2 us-east-1 가격 목록 CSV에서 받았고, 이번 판은 `20261124231417`입니다. 4 vCPU짜리 셋 가운데 계산은 c7i.xlarge($0.1785/시간)로 합니다. 이 컨테이너의 4스레드를 4 vCPU 인스턴스로 놓는 가정은 임베딩 글과 같습니다.

## 재현과 출력

### 재현 블록

```bash
python3 -m venv v88  && v88/bin/pip install torch sentence-transformers model2vec datasets
python3 -m venv v88c && v88c/bin/pip install litellm
for m in cross-encoder/ms-marco-TinyBERT-L-2-v2 cross-encoder/ms-marco-MiniLM-L-6-v2 \
         Alibaba-NLP/gte-reranker-modernbert-base; do v88/bin/python rr_speed.py "$m"; done
v88c/bin/python rr_cost.py
```

`rr_speed.py`는 모델 하나의 처리량을 깊이 셋에서 재고 `speed.jsonl`에 한 줄씩 남깁니다.

```python
import sys, json, time, numpy as np, torch
from sentence_transformers import CrossEncoder
from model2vec import StaticModel
torch.manual_seed(0); torch.set_num_threads(4); ML, BUDGET = 256, float(sys.argv[2]) if len(sys.argv) > 2 else 20.0
from datasets import load_dataset
qtext = {str(q["_id"]): q["text"] for q in load_dataset("BeIR/scifact", "queries")["queries"]}
docs = [(x["title"] + " " + x["text"]).strip() for x in load_dataset("BeIR/scifact", "corpus")["corpus"]]
qs = [qtext[q] for q in sorted({str(r["query-id"]) for r in load_dataset("BeIR/scifact-qrels")["test"]}, key=int)]
emb = StaticModel.from_pretrained("minishlab/potion-retrieval-32M")  # 1차 검색: 후보 50편
nz = lambda x: x / np.linalg.norm(x, axis=1, keepdims=True)
cand = np.argsort(-(nz(emb.encode(qs)) @ nz(emb.encode(docs)).T), axis=1)[:, :50]
order = np.random.default_rng(0).permutation(len(qs))
m = sys.argv[1]; ce = CrossEncoder(m, max_length=ML); tok = ce.tokenizer
ce.predict([(qs[0], docs[0])] * 4, show_progress_bar=False)
for depth in [5, 20, 50]:
    T, toks, t0 = [], [], time.perf_counter()
    while time.perf_counter() - t0 < BUDGET or len(T) < 10:
        i = order[len(T) % len(qs)]; pairs = [(qs[i], docs[j]) for j in cand[i, :depth]]
        t = time.perf_counter(); ce.predict(pairs, batch_size=16, show_progress_bar=False); T.append(time.perf_counter() - t)
        toks.append(sum(len(tok(q, p)["input_ids"]) for q, p in pairs))
    T = np.array(T) * 1000; half = len(T) // 2
    print(f"{m.split('/')[-1]:<28} depth={depth:2} queries={len(T):4} ms/query={np.median(T):7.1f} "
          f"[1st half {np.median(T[:half]):.1f} · 2nd half {np.median(T[half:]):.1f}] p95={np.percentile(T, 95):7.1f} "
          f"queries/s={1000 / np.median(T):6.2f} pair_tokens/query={np.mean(toks):6.0f}")
    open("speed.jsonl", "a").write(json.dumps({"model": m.split("/")[-1], "depth": depth, "qps": 1000 / np.median(T), "tokens": np.mean(toks)}) + "\n")
```

`rr_cost.py`는 단가와 요금을 받아 `speed.jsonl`의 각 줄에 손익분기 가동률을 매깁니다.

```python
import csv, io, re, os, json, html, urllib.request, litellm, importlib.metadata as md
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=300)
page = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", get("https://cloud.google.com/generative-ai-app-builder/pricing").read().decode())))
m = re.search(r"Ranking \$([\d.]+) / 1,000 count .*?(A query is defined as having up to \d+ documents)", page)
print(f"Vertex AI Search 문서: Ranking ${m[1]} / 1,000 count — '{m[2]}'")
J = json.load(open(os.path.join(os.path.dirname(litellm.__file__), "model_prices_and_context_window_backup.json")))
API = ["vertex_ai/semantic-ranker-default-004", "amazon.rerank-v1:0", "rerank-v3.5", "rerank-v4.0-pro",
       "rerank-v5.0-fast", "voyage/rerank-2.5-lite", "voyage/rerank-2.5", "jina-reranker-v3.5"]
print(f"litellm {md.version('litellm')} rerank 행:")
for k in API:
    r = J[k]; print(f"  {k:<38} {r['litellm_provider']:<10} per_query={r.get('input_cost_per_query', '-')} per_token={r.get('input_cost_per_token')}")
f = io.TextIOWrapper(get("https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonEC2/current/us-east-1/index.csv"), "utf-8")
meta = [next(f) for _ in range(5)]; print("AWS EC2 us-east-1", meta[3].strip().replace('"', ''))
EC2 = {}
for x in csv.DictReader(f):
    if (x["Instance Type"] in {"c6i.xlarge", "c7i.xlarge", "m7i.xlarge"} and x["TermType"] == "OnDemand" and x["Operating System"] == "Linux"
            and x["Tenancy"] == "Shared" and x["Pre Installed S/W"] == "NA" and x["CapacityStatus"] == "Used" and x["Unit"] == "Hrs"):
        EC2[x["Instance Type"]] = float(x["PricePerUnit"])
print("  " + "  ".join(f"{k}=${v:.4f}/h" for k, v in sorted(EC2.items(), key=lambda kv: kv[1])))
c, H = EC2["c7i.xlarge"], 730
api = lambda k, tokens: J[k].get("input_cost_per_query") or J[k]["input_cost_per_token"] * tokens  # 질의 1건의 달러
short = {k: k.split("/")[-1].replace("semantic-ranker-default-004", "vertex").replace("amazon.rerank-v1:0", "bedrock-amazon") for k in API}
print(f"\nc7i.xlarge 상시 가동 월 ${c * H:.2f}. 칸 = 자체 단가 / API 단가 = 손익분기 가동률 (1 미만이면 그 가동률부터 자체 호스팅이 싸다)")
print(f"{'model':<28}{'depth':>5}{'q/s':>7}{'$/1k자체':>10} " + " ".join(f"{short[k][:14]:>14}" for k in API))
for s in map(json.loads, open("speed.jsonl")):
    own = c / (3600 * s["qps"])
    print(f"{s['model']:<28}{s['depth']:>5}{s['qps']:7.2f}{own * 1000:10.4f} " + " ".join(f"{own / api(k, s['tokens']):14.3f}" for k in API))
print("\n월 손익분기 질의 수 V* = 730·c / API 단가 (토큰 과금은 MiniLM-L-6 토크나이저로 센 쌍 토큰)")
for s in [x for x in map(json.loads, open("speed.jsonl")) if x["model"] == "ms-marco-MiniLM-L-6-v2"]:
    print(f"  depth={s['depth']:2} tokens/query={s['tokens']:6.0f} | " + " ".join(f"{short[k][:14]}={c * H / api(k, s['tokens']) / 1e3:5.0f}K" for k in API))
```

### 실제 출력

경고 줄(`Warning: You are sending unauthenticated requests …`)과 가중치 로딩 진행 막대는 걷어 냈습니다. 토크나이저가 256토큰을 넘는 쌍이 있다고 알리는 경고(`Token indices sequence length is longer than …`)는 모델마다 한 줄씩 남겼습니다 — 토큰 수를 자르지 않고 세서 나는 것이고, 채점할 때는 256토큰에서 자릅니다. 나머지는 패키지를 새로 깐 가상환경 둘에서 돌린 그대로입니다.

```
[transformers] Token indices sequence length is longer than the specified maximum sequence length for this model (473 > 256). Running this sequence through the model will result in indexing errors
ms-marco-TinyBERT-L-2-v2     depth= 5 queries=1109 ms/query=   12.0 [1st half 11.8 · 2nd half 12.1] p95=   20.0 queries/s= 83.63 pair_tokens/query=  1855
ms-marco-TinyBERT-L-2-v2     depth=20 queries= 290 ms/query=   47.2 [1st half 47.2 · 2nd half 47.7] p95=   72.2 queries/s= 21.17 pair_tokens/query=  7411
ms-marco-TinyBERT-L-2-v2     depth=50 queries= 132 ms/query=  108.4 [1st half 113.2 · 2nd half 102.8] p95=  141.5 queries/s=  9.23 pair_tokens/query= 18567
[transformers] Token indices sequence length is longer than the specified maximum sequence length for this model (473 > 256). Running this sequence through the model will result in indexing errors
ms-marco-MiniLM-L-6-v2       depth= 5 queries= 186 ms/query=   97.6 [1st half 100.3 · 2nd half 95.2] p95=  142.6 queries/s= 10.25 pair_tokens/query=  1871
ms-marco-MiniLM-L-6-v2       depth=20 queries=  47 ms/query=  398.8 [1st half 412.0 · 2nd half 393.8] p95=  494.0 queries/s=  2.51 pair_tokens/query=  7464
ms-marco-MiniLM-L-6-v2       depth=50 queries=  19 ms/query= 1018.2 [1st half 1015.8 · 2nd half 1021.4] p95= 1196.0 queries/s=  0.98 pair_tokens/query= 18564
[transformers] Token indices sequence length is longer than the specified maximum sequence length for this model (454 > 256). Running this sequence through the model will result in indexing errors
gte-reranker-modernbert-base depth= 5 queries=  19 ms/query=  991.7 [1st half 1059.0 · 2nd half 987.1] p95= 1277.1 queries/s=  1.01 pair_tokens/query=  1770
gte-reranker-modernbert-base depth=20 queries=  10 ms/query= 3796.7 [1st half 3730.7 · 2nd half 3832.2] p95= 4001.6 queries/s=  0.26 pair_tokens/query=  7009
gte-reranker-modernbert-base depth=50 queries=  10 ms/query=10022.2 [1st half 10030.0 · 2nd half 9832.6] p95=10106.6 queries/s=  0.10 pair_tokens/query= 17578
Vertex AI Search 문서: Ranking $1.00 / 1,000 count — 'A query is defined as having up to 100 documents'
litellm 1.111.1 rerank 행:
  vertex_ai/semantic-ranker-default-004  vertex_ai  per_query=0.001 per_token=0.0
  amazon.rerank-v1:0                     bedrock    per_query=0.001 per_token=0.0
  rerank-v3.5                            cohere     per_query=0.002 per_token=0.0
  rerank-v4.0-pro                        cohere     per_query=0.0025 per_token=0.0
  rerank-v5.0-fast                       cohere     per_query=- per_token=2e-08
  voyage/rerank-2.5-lite                 voyage     per_query=- per_token=2e-08
  voyage/rerank-2.5                      voyage     per_query=- per_token=5e-08
  jina-reranker-v3.5                     jina_ai    per_query=- per_token=5e-08
AWS EC2 us-east-1 Version,20261124231417
  c6i.xlarge=$0.1700/h  c7i.xlarge=$0.1785/h  m7i.xlarge=$0.2016/h

c7i.xlarge 상시 가동 월 $130.31. 칸 = 자체 단가 / API 단가 = 손익분기 가동률 (1 미만이면 그 가동률부터 자체 호스팅이 싸다)
model                       depth    q/s    $/1k자체         vertex bedrock-amazon    rerank-v3.5 rerank-v4.0-pr rerank-v5.0-fa rerank-2.5-lit     rerank-2.5 jina-reranker-
ms-marco-TinyBERT-L-2-v2        5  83.63    0.0006          0.001          0.001          0.000          0.000          0.016          0.016          0.006          0.006
ms-marco-TinyBERT-L-2-v2       20  21.17    0.0023          0.002          0.002          0.001          0.001          0.016          0.016          0.006          0.006
ms-marco-TinyBERT-L-2-v2       50   9.23    0.0054          0.005          0.005          0.003          0.002          0.014          0.014          0.006          0.006
ms-marco-MiniLM-L-6-v2          5  10.25    0.0048          0.005          0.005          0.002          0.002          0.129          0.129          0.052          0.052
ms-marco-MiniLM-L-6-v2         20   2.51    0.0198          0.020          0.020          0.010          0.008          0.132          0.132          0.053          0.053
ms-marco-MiniLM-L-6-v2         50   0.98    0.0505          0.050          0.050          0.025          0.020          0.136          0.136          0.054          0.054
gte-reranker-modernbert-base    5   1.01    0.0492          0.049          0.049          0.025          0.020          1.389          1.389          0.556          0.556
gte-reranker-modernbert-base   20   0.26    0.1883          0.188          0.188          0.094          0.075          1.343          1.343          0.537          0.537
gte-reranker-modernbert-base   50   0.10    0.4969          0.497          0.497          0.248          0.199          1.414          1.414          0.565          0.565

월 손익분기 질의 수 V* = 730·c / API 단가 (토큰 과금은 MiniLM-L-6 토크나이저로 센 쌍 토큰)
  depth= 5 tokens/query=  1871 | vertex=  130K bedrock-amazon=  130K rerank-v3.5=   65K rerank-v4.0-pr=   52K rerank-v5.0-fa= 3482K rerank-2.5-lit= 3482K rerank-2.5= 1393K jina-reranker-= 1393K
  depth=20 tokens/query=  7464 | vertex=  130K bedrock-amazon=  130K rerank-v3.5=   65K rerank-v4.0-pr=   52K rerank-v5.0-fa=  873K rerank-2.5-lit=  873K rerank-2.5=  349K jina-reranker-=  349K
  depth=50 tokens/query= 18564 | vertex=  130K bedrock-amazon=  130K rerank-v3.5=   65K rerank-v4.0-pr=   52K rerank-v5.0-fa=  351K rerank-2.5-lit=  351K rerank-2.5=  140K jina-reranker-=  140K
```

첫 실행에서 `rr_cost.py`는 303MB짜리 CSV를 받는 것까지 8.7초, `rr_speed.py` 세 번은 5분 4초였습니다.

### 두 실행의 산포

위 출력은 발행 전 자기검사로 패키지를 새로 깐 가상환경에서 다시 돌린 것입니다. 그 전에 같은 스크립트를 먼저 한 번 돌렸습니다. 두 실행의 질의당 시간 중앙값을 나란히 놓으면 이렇습니다.

| 모델 | 깊이 5 | 깊이 20 | 깊이 50 |
| --- | --- | --- | --- |
| TinyBERT-L-2 | 11.2 · 12.0ms | 38.1 · 47.2ms | 89.0 · 108.4ms |
| MiniLM-L-6 | 87.4 · 97.6ms | 378.8 · 398.8ms | 979.9 · 1,018.2ms |
| ModernBERT | 869.3 · 991.7ms | 3,581.1 · 3,796.7ms | 9,407.6 · 10,022.2ms |

나중 실행이 4~24% 느렸습니다. 한 실행 안에서 앞 절반과 뒤 절반은 대부분 5% 안쪽(가장 크게 벌어진 칸이 10%)으로 붙어 있었으니, 흔들린 것은 측정 도중이 아니라 실행과 실행 사이의 기계 상태입니다. 앞의 실행으로 계산한 손익분기 가동률은 위 출력보다 같은 비율만큼 낮았고, 1을 넘느냐 아니냐가 갈린 칸은 하나도 없었습니다. 아래에서는 두 실행을 범위로 적습니다. MiniLM-L-6 깊이 5의 87~98ms는 재순위 모델 글이 같은 조건에서 잰 97.2ms와 맞습니다.

## 결과

### 요청당 요금

질의당 값을 받는 넷과 견주면 표의 모든 칸이 0.5를 넘지 않습니다. 가장 높은 칸이 ModernBERT 깊이 50과 Vertex·Bedrock의 0.466~0.497이고, 기준인 MiniLM-L-6은 깊이 5에서 0.004~0.005, 깊이 20에서 0.019~0.020입니다. 인스턴스가 하루의 2%만 일해도 본전이라는 뜻입니다.

그러니 이 칸들에서 경계를 정하는 것은 처리량이 아니라 인스턴스를 켜 두는 고정비입니다. c7i.xlarge의 월 $130.31이 Vertex·Bedrock으로 13만 질의, Cohere v3.5로 6.5만, Cohere v4.0 Pro로 5.2만 질의입니다. 하루로 나누면 1,700~4,300건이고, 그보다 적게 재순위를 부르는 서비스는 인스턴스가 대부분 놀면서 돈을 내게 됩니다. 넘는 순간부터는 자체 호스팅이 싸고, MiniLM-L-6 깊이 20의 인스턴스 한 대가 한 달에 처리할 수 있는 양은 그 값의 50배가 넘는 약 660만 질의입니다.

깊이는 질의당 요금에서 API 쪽 편을 듭니다. Vertex 가격표는 문서 100편까지를 질의 1건으로 셉니다. 깊이를 5에서 50으로 늘려도 API 값은 그대로인데 CPU 시간은 10배 남짓 늘어, MiniLM-L-6의 가동률 칸이 0.005에서 0.050으로 올라갑니다. 그래도 월 손익분기 질의 수는 고정비가 정하므로 13만 그대로입니다. 깊이가 바꾸는 것은 그 질의를 감당할 인스턴스 수입니다.

### 토큰 요금

토큰 단위로 받는 넷은 깊이를 따라 값이 늘어서 CPU와 같은 방향으로 움직입니다. 그래서 가동률 칸이 깊이에 거의 안 흔들립니다. MiniLM-L-6은 가벼운 쪽($0.02/100만 토큰)과 0.116~0.136, 표준 쪽($0.05)과 0.046~0.054였습니다.

대신 월 손익분기 질의 수가 깊이를 따라 크게 움직입니다. 깊이 5에서는 질의 1건이 1,871토큰이라 $0.02 단가로 $0.0000374이고, 월 $130.31을 채우려면 348만 질의가 필요합니다. 깊이 50에서는 같은 단가에 35만 질의입니다. 표준 단가($0.05)는 깊이 5·20·50에서 139만·35만·14만 질의입니다. 질의당 요금의 경계(5.2만~13만)보다 한 자릿수 가까이 높은 자리에 섭니다.

ModernBERT는 여기서 처음으로 1을 넘었습니다. 가벼운 토큰 요금($0.02)과 1.22~1.41로, 인스턴스를 한순간도 쉬지 않고 돌려도 API보다 비쌉니다. 표준 토큰 요금과는 0.49~0.57이라 본전 자리는 있지만, 그 자리에서 인스턴스가 절반 넘게 일해야 하고 질의 1건이 깊이 5에서도 1초 가까이 걸립니다.

### 지연 시간

손익분기는 돈만 셉니다. 그런데 재순위는 사용자가 결과를 기다리는 길 위에 있으므로, 질의당 시간이 쓸 수 있는 깊이를 먼저 자릅니다.

| 모델 | 깊이 5 | 깊이 20 | 깊이 50 |
| --- | --- | --- | --- |
| TinyBERT-L-2 | 11~12ms | 38~47ms | 89~108ms |
| MiniLM-L-6 | 87~98ms | 379~399ms | 980~1,018ms |
| ModernBERT | 869~992ms | 3.6~3.8초 | 9.4~10.0초 |

ModernBERT는 이 4코어에서 깊이 5부터 1초 가까이 걸려, 대화형 검색에서는 깊이와 상관없이 비용을 따지기 전에 빠집니다. MiniLM-L-6은 깊이 20까지 0.4초, TinyBERT는 깊이 50까지 0.11초 안쪽입니다. 재순위 깊이의 무릎을 찾은 [재순위 후보를 몇 개까지 넘길 것인가](/articles/lab-rerank-depth-tradeoff)에서 MiniLM-L-6의 이득은 깊이 5에서 다 났으므로, 지연과 비용이 둘 다 깊이 5를 가리킵니다.

## 결정 규칙

### 세 규칙

1. 재순위를 부르는 질의가 월 5.2만~13만 건(하루 1,700~4,300건) 아래면 요청당 요금의 API를 쓴다. 그 수가 c7i.xlarge 상시 가동비 $130.31과 같아지는 자리이고, 그 아래에서는 인스턴스가 대부분 놉니다. 토큰 요금 API면 이 경계가 깊이 5에서 139만~348만, 깊이 50에서 14만~35만 질의로 올라갑니다.
2. 그 위면 MiniLM-L-6이나 TinyBERT를 깊이 20 이하로 CPU에 올린다. 손익분기에서 인스턴스가 일하는 비율이 요청당 요금 대비 2% 이하, 토큰 요금 대비 0.5~13%라 한 대로 넉넉하고, 질의당 시간이 0.4초 안쪽입니다.
3. ModernBERT급 재순위는 가벼운 토큰 요금($0.02/100만 토큰)과 견주면 자체 호스팅하지 않는다. 가동률 1.22~1.41이라 쉬지 않고 돌려도 비싸고, 4코어에서 질의당 1초 가까이 걸립니다.

### 꺾이는 지점

재순위의 손익분기는 처리량이 아니라 월 질의 수에서 꺾입니다. 요청당 요금과는 인스턴스가 하루의 절반 이하만 일해도 본전이라, 고정비 $130.31이 사는 5.2만~13만 질의까지는 API가 싸고 그 위부터 CPU가 쌉니다. 처리량이 경계를 정하는 자리는 무거운 모델을 가장 싼 토큰 요금과 견줄 때 하나뿐이었고, 그 자리에서는 CPU가 끝내 따라가지 못했습니다.

## 한계와 측정 환경

### 한계

- 품질을 같다고 놓았습니다. API 재순위 모델들의 품질은 키가 필요해 재지 못했고, 이 글의 세 모델과 같은 이득을 낸다는 근거가 없습니다. API가 더 정확하면 그 차이만큼 자체 호스팅 쪽에 손해를 얹어야 합니다.
- 벤더 단가는 Vertex 한 줄만 벤더 문서와 대조했습니다. 나머지 일곱 줄은 `litellm` 단가표의 필드 값이고, 벤더 문서 넷이 이 실행 환경에서 403으로 막혔습니다. 요청당 요금이 문서 몇 편까지, 문서 하나가 몇 토큰까지를 한 건으로 치는지도 Vertex 말고는 확인하지 못했습니다.
- 토큰 요금은 우리 cross-encoder 토크나이저로 센 쌍 토큰에 단가를 곱한 근사입니다. 벤더 토크나이저가 같은 글을 더 많이 또는 적게 세면 그 비율만큼 경계가 움직입니다.
- 처리량은 이 컨테이너의 4코어를 AWS 4 vCPU와 같다고 놓은 값이고, 두 실행이 4~24% 갈렸습니다. 배치 16·256토큰 한 조건이며 ONNX·OpenVINO처럼 더 빠른 런타임은 쓰지 않았습니다. [임베딩 인코더 런타임 실측](/articles/bench-encoder-runtimes-cpu)에서 OpenVINO가 2.5배를 냈으므로, 그 경로를 쓰면 가동률 칸이 그만큼 내려갑니다.
- 질의가 고르게 온다고 놓았습니다. 몰려 오는 시간에 지연을 지키려면 평균 가동률보다 큰 인스턴스가 필요하고, 그 몫은 넣지 않았습니다. 저장소·네트워크·운영 인력도 넣지 않았는데, 전부 자체 호스팅 쪽에 붙는 값입니다.
- 코퍼스가 scifact 하나입니다. 쌍의 토큰 수가 질의 1건당 깊이 5에서 1,770~1,871이었고, 문서가 더 긴 코퍼스에서는 토큰 요금의 값과 CPU 시간이 함께 늘어납니다.

### 측정 환경

| 항목 | 값 |
| --- | --- |
| OS | Ubuntu 24.04.5 LTS · Linux 6.18 x86_64(컨테이너) |
| CPU | Intel Xeon @ 2.10GHz · vCPU 4개 |
| Python | 3.11.18 |
| 처리량 가상환경 | torch 2.15.0(PyPI 기본 휠) · sentence-transformers 6.3.0 · transformers 5.24.1 · model2vec 0.11.0 · datasets 5.2.0 · numpy 2.4.6 |
| 단가 가상환경 | litellm 1.111.1 |
| 모델 리비전 | `cross-encoder/ms-marco-TinyBERT-L-2-v2` `81d1926f` · `cross-encoder/ms-marco-MiniLM-L-6-v2` `233902d2` · `Alibaba-NLP/gte-reranker-modernbert-base` `f7481e60` · `minishlab/potion-retrieval-32M` `6fc8051f` |
| 가격 출처 | Vertex AI Search 가격표(Ranking API) · `litellm` 단가표 rerank 행 · AWS EC2 가격 목록 CSV us-east-1 버전 `20261124231417` |
| 측정일 | 2026-12-01(KST) |

질의당 시간의 절대값은 이 기계의 값입니다. 결론은 손익분기 가동률과 그것이 1을 넘는지, 그리고 고정비로 정해지는 월 질의 수로만 냈습니다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [torch 없이 임베딩 돌리기: sentence-transformers·fastembed·model2vec — fastembed는 순위를 하나도 안 바꾸고 설치를 25분의 1로 줄였고, model2vec은 영어에서만 공짜였다](/articles/bench-lightweight-embedding-runtimes)

**다음 글:** [평가 데이터셋의 약관: 우리가 쓴 데이터로 점수를 내걸어도 되는가 — BeIR 저장소 열넷이 모두 CC BY-SA 4.0이라 적었고, 원 출처와 같은 값은 HotpotQA 하나였다](/articles/spec-eval-dataset-licenses)
