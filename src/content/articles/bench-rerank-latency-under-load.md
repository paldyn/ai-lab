---
title: "질의가 몰릴 때의 재순위 지연: 평균 처리량으로 잰 손익분기가 놓친 것 — 동시 요청은 처리량을 1.3~1.5배밖에 못 올렸고, 토큰 요금과 견준 MiniLM의 여유는 다섯 배였다"
description: "cross-encoder 셋에 동시 요청 1~16을 걸었다. 처리량은 동시 4 부근에서 1.3~1.5배로 멈췄고 그 뒤로는 지연만 늘었다. 동적 배칭은 꼬리를 좁혔지만 처리량은 0.68~1.05배였다. p95 200ms를 지키는 처리량으로 손익분기를 다시 적으니 요청당 요금과는 그대로였고, 가장 싼 토큰 요금과는 몰림이 평균의 다섯 배를 넘으면 MiniLM이 못 이겼다."
author: "PALDYN Team"
pubDate: "2026-12-23"
category: "tools"
level: "중급"
tags: ["재순위", "지연 시간", "동시성", "동적 배칭", "손익분기", "CPU"]
featured: false
draft: false
---

[재순위 API와 CPU 자체 호스팅의 손익분기](/articles/cost-rerank-api-vs-cpu)는 질의 하나를 한 번에 하나씩 채점한 처리량으로 손익분기를 냈고, 한계 절에 「질의가 고르게 온다고 놓았다. 몰려 오는 시간에 지연을 지키려면 평균 가동률보다 큰 인스턴스가 필요하다」고 적었습니다. 이 글은 같은 cross-encoder 셋에 동시 요청을 걸어 그 몫을 잽니다. 재순위가 무엇인지는 [RAG 리랭킹](/articles/rag-reranking)이, 서빙에서 요청을 묶어 처리하는 일반론은 [연속 배칭](/articles/serving-continuous-batching)이 맡습니다.

결과를 먼저 적습니다. vCPU 4개에서 동시 요청을 늘리면 처리량은 동시 요청 4 부근에서 한 번에 하나일 때의 1.31~1.49배로 멈췄고, 그 뒤로는 지연만 동시 요청 수에 비례해 늘었습니다. 요청을 모아 한 번에 채점하는 동적 배칭은 p99를 p50 가까이로 좁혔지만 처리량은 따로 부를 때의 0.68~1.05배였습니다. p95를 200ms 아래로 지키는 경우는 TinyBERT 깊이 5에서 동시 8, 깊이 20에서 동시 2~4, MiniLM 깊이 5에서 동시 1까지였고, MiniLM 깊이 20과 ModernBERT는 동시 1에서도 넘었습니다. 그 처리량으로 앞 글의 손익분기를 다시 적으니 요청당 요금과는 경계가 그대로였고, 가장 싼 토큰 요금($0.02/100만 토큰)과는 MiniLM 깊이 5가 몰림을 평균의 다섯 배까지만 버텼습니다.

## 실험 설계

### 두 경로

재순위 서버가 동시에 여러 요청을 받으면 길이 둘입니다.

| 줄 이름 | 하는 일 |
| --- | --- |
| `single` | 요청을 받은 스레드가 각자 `predict`를 부른다. 별다른 장치 없이 서버를 띄우면 이렇게 된다 |
| `batch` | 채점 스레드 하나가 줄 선 요청을 최대 16개까지 모아 쌍을 이어 붙이고 `predict` 한 번으로 채점한다 |

뒤의 것이 **동적 배칭**입니다. 요청이 하나뿐이면 그것만 채점하고, 채점하는 동안 쌓인 요청은 다음 차례에 한꺼번에 가져갑니다. 기다리는 시간 상한을 따로 두지 않았으므로 한산할 때 요청을 붙잡아 두는 지연은 없습니다. `single`은 torch가 스레드마다 계산 스레드 넷을 쓰므로, 동시 요청이 넷이면 4코어 위에 계산 스레드가 열여섯 섭니다.

부하는 **닫힌 고리**로 겁니다. 손님 C명이 각자 요청을 보내고, 답을 받으면 곧바로 다음 요청을 보냅니다. 그러면 서버에는 늘 C개의 요청이 걸려 있고, 그 C가 계획이 말한 「동시 요청」입니다. 처리량은 끝낸 요청 수를 걸린 시간으로 나눈 값이고, 지연은 요청 하나를 보내고 답을 받기까지입니다. 요청은 파이썬 프로세스 안의 스레드로 보냅니다 — 계획대로 외부 서빙 프레임워크나 HTTP를 끼우지 않았으니, 네트워크와 직렬화 시간은 들어 있지 않습니다.

### 조건

| 항목 | 값 |
| --- | --- |
| 모델 | `ms-marco-TinyBERT-L-2-v2` · `ms-marco-MiniLM-L-6-v2` · `gte-reranker-modernbert-base` |
| 깊이 | 5 · 20(질의 하나가 채점하는 후보 문서 수) |
| 동시 요청 | 1 · 2 · 4 · 8 · 16 |
| 요청 수 | 칸마다 TinyBERT 64개, MiniLM 48개, ModernBERT 깊이 5는 12개·깊이 20은 6개 |
| 입력 | 256토큰에서 자름, `torch.set_num_threads(4)`, `predict` 배치 16 |
| 후보 | scifact test 질의 300개마다 `potion-retrieval-32M` 상위 50편(앞 글과 같음) |

ModernBERT는 동시 1에서 이미 질의당 1.2~4.9초라, 깊이 5는 동시 4까지, 깊이 20은 동시 2까지만 쟀습니다. 동시 요청을 늘려 지연이 줄어드는 일은 없으므로, 그 두 칸이 어느 기준선도 못 지키면 더 큰 동시 요청을 잴 까닭이 없습니다.

계획은 p95 기준선을 200ms로 두었습니다. **p95**는 요청 100개 중 느린 쪽 5개를 뺀 가장 느린 지연입니다. 200ms는 설계 단계의 가정이지 근거가 있는 값이 아니어서, 같은 표에 100ms와 500ms에서의 값을 함께 둡니다. 칸마다 요청이 48~64개라 p99는 가장 느린 요청 한둘이 정하는 값이고, 판정에는 쓰지 않습니다.

### 몰림 배수 식

앞 글의 손익분기 가동률은 $$u^{*} = c / (3600\, q\, p)$$였습니다. $$c$$는 인스턴스의 시간당 요금, $$q$$는 초당 질의 처리량, $$p$$는 API의 질의 1건 값입니다. 거기서 $$q$$는 한 번에 하나씩 채점한 평균 처리량이었습니다.

질의가 몰리면 인스턴스는 평균이 아니라 가장 몰린 시간의 도착률을 지연 기준 안에서 받아 내야 합니다. 가장 몰린 시간의 도착률이 평균의 $$B$$배라 하고(이것이 **몰림 배수**입니다), 지연 기준을 지키며 낼 수 있는 처리량을 $$q_{\text{SLO}}$$라 하면, 손익분기 월 질의 수 $$V^{*}$$에서 평균 도착률은 $$\lambda^{*} = c / (3600\, p)$$이므로 인스턴스 한 대가 버티는 몰림 배수는 이렇습니다.

$$\frac{q_{\text{SLO}}}{\lambda^{*}} = \frac{3600\, q_{\text{SLO}}\, p}{c}$$

앞 글의 $$u^{*}$$에서 $$q$$를 $$q_{\text{SLO}}$$로 바꿔 뒤집은 값입니다. 실제 몰림 배수 $$B$$가 이 값보다 작으면 첫 인스턴스가 몰림까지 받아 내므로 손익분기는 앞 글의 $$V^{*}$$ 그대로입니다. $$B$$가 이 값보다 크면 인스턴스를 늘려야 하는데, 질의 수가 늘어도 인스턴스 한 대가 받는 몫의 비율은 같아서 자체 호스팅이 API를 이기는 월 질의 수가 없어집니다. 그래서 이 글의 마지막 표는 이 값 하나로 적습니다.

## 재현과 출력

### 재현 블록

```bash
python3 -m venv v100 && v100/bin/pip install torch sentence-transformers model2vec datasets
P=v100/bin/python
$P rr_load.py cross-encoder/ms-marco-TinyBERT-L-2-v2 5,20 1,2,4,8,16 64
$P rr_load.py cross-encoder/ms-marco-MiniLM-L-6-v2 5,20 1,2,4,8,16 48
$P rr_load.py Alibaba-NLP/gte-reranker-modernbert-base 5 1,2,4 12
$P rr_load.py Alibaba-NLP/gte-reranker-modernbert-base 20 1,2 6
$P rr_be.py
```

`rr_load.py`는 모델 하나를 올리고 깊이·경로·동시 요청마다 요청을 보내 지연과 처리량을 잽니다. 결과를 `load.jsonl`에 한 줄씩 남깁니다.

```python
import sys, json, time, queue, threading, numpy as np, torch
from sentence_transformers import CrossEncoder
from model2vec import StaticModel
from datasets import load_dataset
torch.manual_seed(0); torch.set_num_threads(4)
M, DEPTHS, CS, NREQ = sys.argv[1], [int(x) for x in sys.argv[2].split(",")], [int(x) for x in sys.argv[3].split(",")], int(sys.argv[4])
qtext = {str(q["_id"]): q["text"] for q in load_dataset("BeIR/scifact", "queries")["queries"]}
docs = [(x["title"] + " " + x["text"]).strip() for x in load_dataset("BeIR/scifact", "corpus")["corpus"]]
qs = [qtext[q] for q in sorted({str(r["query-id"]) for r in load_dataset("BeIR/scifact-qrels")["test"]}, key=int)]
emb = StaticModel.from_pretrained("minishlab/potion-retrieval-32M"); nz = lambda x: x / np.linalg.norm(x, axis=1, keepdims=True)
cand = np.argsort(-(nz(emb.encode(qs)) @ nz(emb.encode(docs)).T), axis=1)[:, :50]  # 1차 검색: 후보 50편
order = np.random.default_rng(0).permutation(len(qs)); name = M.split("/")[-1]
ce = CrossEncoder(M, max_length=256); ce.predict([(qs[0], docs[0])] * 4, show_progress_bar=False)
score = lambda pairs: ce.predict(pairs, batch_size=16, show_progress_bar=False)
def run(depth, C, mode):
    reqs, lat, lk = iter([[(qs[i], docs[j]) for j in cand[i, :depth]] for i in order[:NREQ]]), [], threading.Lock()
    if mode == "batch":  # 동적 배칭: 한 스레드가 줄 선 요청을 다 모아 predict 한 번으로 채점한다
        inbox = queue.Queue()
        def batcher():
            while (it := inbox.get()) is not None:
                items = [it]
                while len(items) < 16 and not inbox.empty(): items.append(inbox.get())
                if items[-1] is None: items.pop(); inbox.put(None)
                score([p for r, _ in items for p in r]); [ev.set() for _, ev in items]
        threading.Thread(target=batcher, daemon=True).start()
        def call(r): ev = threading.Event(); inbox.put((r, ev)); ev.wait()
    else: call = score  # 요청마다 따로: 요청 스레드가 각자 predict를 부른다
    def client():  # 닫힌 고리: 답을 받으면 곧바로 다음 요청을 보낸다
        while True:
            with lk: r = next(reqs, None)
            if r is None: return
            t = time.perf_counter(); call(r); lat.append(time.perf_counter() - t)
    t0 = time.perf_counter(); th = [threading.Thread(target=client) for _ in range(C)]
    [t.start() for t in th]; [t.join() for t in th]; wall = time.perf_counter() - t0
    if mode == "batch": inbox.put(None)
    L = np.array(lat) * 1000; p50, p95, p99 = np.percentile(L, [50, 95, 99])
    print(f"{name:<28} depth={depth:2} {mode:<6} C={C:2} n={len(L):3} p50={p50:7.1f} p95={p95:7.1f} p99={p99:7.1f}ms q/s={len(L) / wall:6.2f}", flush=True)
    open("load.jsonl", "a").write(json.dumps({"model": name, "depth": depth, "mode": mode, "C": C, "p95": p95, "qps": len(L) / wall}) + "\n")
for depth in DEPTHS:
    for mode in ["single", "batch"]:
        for C in CS: run(depth, C, mode)
```

`rr_be.py`는 `load.jsonl`에서 기준선마다 지킨 최대 동시 요청과 그 처리량을 고르고, 앞 글의 손익분기 질의 수에서 버티는 몰림 배수를 계산합니다. 시간당 요금 $0.1785(c7i.xlarge)와 깊이별 쌍 토큰 수 1,871·7,464는 앞 글의 실측을 그대로 가져왔습니다.

```python
import json, math
rows = [json.loads(l) for l in open("load.jsonl")]
print("p95 기준선마다: 그 아래를 지킨 가장 큰 동시 요청 C와 그때의 처리량(질의/초)")
cap = {}
for model in dict.fromkeys(r["model"] for r in rows):
    for depth in sorted({r["depth"] for r in rows if r["model"] == model}):
        for mode in ["single", "batch"]:
            out = []
            for thr in [100, 200, 500]:
                ok = [r for r in rows if (r["model"], r["depth"], r["mode"]) == (model, depth, mode) and r["p95"] <= thr]
                best = max(ok, key=lambda r: r["qps"], default=None); cap[model, depth, mode, thr] = best["qps"] if best else 0
                out.append(f"p95<={thr:3}ms: " + (f"C={max(r['C'] for r in ok):2} {best['qps']:6.2f}q/s" if ok else "  없음        "))
            print(f"  {model:<28} depth={depth:2} {mode:<6} " + " | ".join(out))
c, H = 0.1785, 730  # 88번의 c7i.xlarge $/시간, 월 730시간
APIS = {"vertex·bedrock $1/1k건": lambda k: 0.001, "cohere v3.5 $2/1k건": lambda k: 0.002, "cohere v4.0 pro $2.5/1k건": lambda k: 0.0025,
        "토큰 $0.05/1M": lambda k: 5e-8 * {5: 1871, 20: 7464}[k], "토큰 $0.02/1M": lambda k: 2e-8 * {5: 1871, 20: 7464}[k]}  # 쌍 토큰은 88번 실측
print("\n88번 손익분기 V*에서 평균 도착률 λ와, p95<=200ms를 지킨 처리량(두 경로 중 큰 쪽)으로 버티는 몰림 배수(처리량/λ)")
for name, p in APIS.items():
    for k in [5, 20]:
        V = c * H / p(k); lam = V / (H * 3600)
        heads = " ".join(f"{m.split('-')[2]}:" + (f"{x / lam:5.0f}배" if (x := max(cap.get((m, k, md, 200), 0) for md in ["single", "batch"])) else "  불가")
                         for m in ["ms-marco-TinyBERT-L-2-v2", "ms-marco-MiniLM-L-6-v2"])
        print(f"  {name:<24} depth={k:2} V*={V / 1e3:6.0f}K/월 λ={lam:6.3f}q/s | 몰림 배수 {heads}")
```

### 실제 출력

경고 줄(`Warning: You are sending unauthenticated requests …`, 익명 내려받기 한도 안내)과 가중치 로딩 진행 막대는 걷어 냈습니다. 나머지는 패키지를 새로 깐 가상환경에서 돌린 그대로입니다.

```
ms-marco-TinyBERT-L-2-v2     depth= 5 single C= 1 n= 64 p50=   17.9 p95=   21.0 p99=   23.9ms q/s= 55.05
ms-marco-TinyBERT-L-2-v2     depth= 5 single C= 2 n= 64 p50=   33.0 p95=   38.4 p99=   39.7ms q/s= 60.10
ms-marco-TinyBERT-L-2-v2     depth= 5 single C= 4 n= 64 p50=   54.5 p95=   64.8 p99=   66.2ms q/s= 73.53
ms-marco-TinyBERT-L-2-v2     depth= 5 single C= 8 n= 64 p50=  114.0 p95=  143.1 p99=  150.1ms q/s= 67.93
ms-marco-TinyBERT-L-2-v2     depth= 5 single C=16 n= 64 p50=  252.1 p95=  311.5 p99=  329.6ms q/s= 60.47
ms-marco-TinyBERT-L-2-v2     depth= 5 batch  C= 1 n= 64 p50=   18.4 p95=   21.4 p99=   22.8ms q/s= 53.94
ms-marco-TinyBERT-L-2-v2     depth= 5 batch  C= 2 n= 64 p50=   36.2 p95=   39.8 p99=   43.9ms q/s= 55.09
ms-marco-TinyBERT-L-2-v2     depth= 5 batch  C= 4 n= 64 p50=   60.0 p95=   63.3 p99=   64.5ms q/s= 66.89
ms-marco-TinyBERT-L-2-v2     depth= 5 batch  C= 8 n= 64 p50=  116.8 p95=  132.0 p99=  132.2ms q/s= 67.05
ms-marco-TinyBERT-L-2-v2     depth= 5 batch  C=16 n= 64 p50=  202.3 p95=  220.7 p99=  221.6ms q/s= 77.31
ms-marco-TinyBERT-L-2-v2     depth=20 single C= 1 n= 64 p50=   52.9 p95=   58.3 p99=   59.1ms q/s= 18.90
ms-marco-TinyBERT-L-2-v2     depth=20 single C= 2 n= 64 p50=  101.9 p95=  117.3 p99=  121.2ms q/s= 19.38
ms-marco-TinyBERT-L-2-v2     depth=20 single C= 4 n= 64 p50=  162.6 p95=  194.1 p99=  206.9ms q/s= 24.60
ms-marco-TinyBERT-L-2-v2     depth=20 single C= 8 n= 64 p50=  315.9 p95=  394.4 p99=  429.9ms q/s= 24.78
ms-marco-TinyBERT-L-2-v2     depth=20 single C=16 n= 64 p50=  700.0 p95=  879.9 p99=  899.9ms q/s= 22.53
ms-marco-TinyBERT-L-2-v2     depth=20 batch  C= 1 n= 64 p50=   60.2 p95=   64.7 p99=   66.8ms q/s= 16.71
ms-marco-TinyBERT-L-2-v2     depth=20 batch  C= 2 n= 64 p50=  118.0 p95=  127.0 p99=  140.7ms q/s= 17.02
ms-marco-TinyBERT-L-2-v2     depth=20 batch  C= 4 n= 64 p50=  214.5 p95=  233.4 p99=  234.4ms q/s= 18.38
ms-marco-TinyBERT-L-2-v2     depth=20 batch  C= 8 n= 64 p50=  420.6 p95=  442.0 p99=  442.9ms q/s= 18.95
ms-marco-TinyBERT-L-2-v2     depth=20 batch  C=16 n= 64 p50=  848.0 p95=  862.3 p99=  867.2ms q/s= 19.08
ms-marco-MiniLM-L-6-v2       depth= 5 single C= 1 n= 48 p50=  161.2 p95=  171.9 p99=  175.7ms q/s=  6.26
ms-marco-MiniLM-L-6-v2       depth= 5 single C= 2 n= 48 p50=  298.5 p95=  327.1 p99=  329.6ms q/s=  6.62
ms-marco-MiniLM-L-6-v2       depth= 5 single C= 4 n= 48 p50=  445.8 p95=  504.2 p99=  526.4ms q/s=  8.93
ms-marco-MiniLM-L-6-v2       depth= 5 single C= 8 n= 48 p50=  821.1 p95= 1082.2 p99= 1101.0ms q/s=  9.32
ms-marco-MiniLM-L-6-v2       depth= 5 single C=16 n= 48 p50= 1879.8 p95= 2119.5 p99= 2235.4ms q/s=  8.30
ms-marco-MiniLM-L-6-v2       depth= 5 batch  C= 1 n= 48 p50=  159.1 p95=  170.7 p99=  184.9ms q/s=  6.27
ms-marco-MiniLM-L-6-v2       depth= 5 batch  C= 2 n= 48 p50=  311.9 p95=  350.7 p99=  368.5ms q/s=  6.31
ms-marco-MiniLM-L-6-v2       depth= 5 batch  C= 4 n= 48 p50=  480.5 p95=  558.1 p99=  563.0ms q/s=  8.20
ms-marco-MiniLM-L-6-v2       depth= 5 batch  C= 8 n= 48 p50= 1110.5 p95= 1175.7 p99= 1181.3ms q/s=  7.23
ms-marco-MiniLM-L-6-v2       depth= 5 batch  C=16 n= 48 p50= 2187.7 p95= 2195.6 p99= 2195.6ms q/s=  7.39
ms-marco-MiniLM-L-6-v2       depth=20 single C= 1 n= 48 p50=  542.7 p95=  596.4 p99=  627.2ms q/s=  1.82
ms-marco-MiniLM-L-6-v2       depth=20 single C= 2 n= 48 p50= 1007.3 p95= 1092.1 p99= 1136.1ms q/s=  1.99
ms-marco-MiniLM-L-6-v2       depth=20 single C= 4 n= 48 p50= 1600.5 p95= 1835.4 p99= 1892.5ms q/s=  2.45
ms-marco-MiniLM-L-6-v2       depth=20 single C= 8 n= 48 p50= 3009.2 p95= 3369.4 p99= 3670.2ms q/s=  2.70
ms-marco-MiniLM-L-6-v2       depth=20 single C=16 n= 48 p50= 6050.5 p95= 6689.7 p99= 6973.6ms q/s=  2.61
ms-marco-MiniLM-L-6-v2       depth=20 batch  C= 1 n= 48 p50=  566.8 p95=  606.0 p99=  647.0ms q/s=  1.80
ms-marco-MiniLM-L-6-v2       depth=20 batch  C= 2 n= 48 p50= 1017.4 p95= 1129.1 p99= 1137.1ms q/s=  1.96
ms-marco-MiniLM-L-6-v2       depth=20 batch  C= 4 n= 48 p50= 2071.7 p95= 2134.3 p99= 2139.6ms q/s=  1.96
ms-marco-MiniLM-L-6-v2       depth=20 batch  C= 8 n= 48 p50= 3982.0 p95= 4278.3 p99= 4279.5ms q/s=  1.98
ms-marco-MiniLM-L-6-v2       depth=20 batch  C=16 n= 48 p50= 8489.6 p95= 8532.4 p99= 8532.7ms q/s=  1.89
gte-reranker-modernbert-base depth= 5 single C= 1 n= 12 p50= 1299.1 p95= 1379.8 p99= 1383.0ms q/s=  0.76
gte-reranker-modernbert-base depth= 5 single C= 2 n= 12 p50= 2467.6 p95= 2553.6 p99= 2556.8ms q/s=  0.81
gte-reranker-modernbert-base depth= 5 single C= 4 n= 12 p50= 3694.2 p95= 3900.1 p99= 3932.6ms q/s=  1.06
gte-reranker-modernbert-base depth= 5 batch  C= 1 n= 12 p50= 1218.4 p95= 1342.0 p99= 1344.2ms q/s=  0.84
gte-reranker-modernbert-base depth= 5 batch  C= 2 n= 12 p50= 2397.0 p95= 2647.3 p99= 2686.3ms q/s=  0.82
gte-reranker-modernbert-base depth= 5 batch  C= 4 n= 12 p50= 4640.6 p95= 4743.4 p99= 4743.4ms q/s=  0.86
gte-reranker-modernbert-base depth=20 single C= 1 n=  6 p50= 4704.9 p95= 4815.3 p99= 4829.7ms q/s=  0.21
gte-reranker-modernbert-base depth=20 single C= 2 n=  6 p50= 9355.1 p95= 9480.7 p99= 9494.2ms q/s=  0.21
gte-reranker-modernbert-base depth=20 batch  C= 1 n=  6 p50= 4934.8 p95= 5113.5 p99= 5151.2ms q/s=  0.20
gte-reranker-modernbert-base depth=20 batch  C= 2 n=  6 p50= 9881.0 p95= 9940.9 p99= 9943.3ms q/s=  0.20
p95 기준선마다: 그 아래를 지킨 가장 큰 동시 요청 C와 그때의 처리량(질의/초)
  ms-marco-TinyBERT-L-2-v2     depth= 5 single p95<=100ms: C= 4  73.53q/s | p95<=200ms: C= 8  73.53q/s | p95<=500ms: C=16  73.53q/s
  ms-marco-TinyBERT-L-2-v2     depth= 5 batch  p95<=100ms: C= 4  66.89q/s | p95<=200ms: C= 8  67.05q/s | p95<=500ms: C=16  77.31q/s
  ms-marco-TinyBERT-L-2-v2     depth=20 single p95<=100ms: C= 1  18.90q/s | p95<=200ms: C= 4  24.60q/s | p95<=500ms: C= 8  24.78q/s
  ms-marco-TinyBERT-L-2-v2     depth=20 batch  p95<=100ms: C= 1  16.71q/s | p95<=200ms: C= 2  17.02q/s | p95<=500ms: C= 8  18.95q/s
  ms-marco-MiniLM-L-6-v2       depth= 5 single p95<=100ms:   없음         | p95<=200ms: C= 1   6.26q/s | p95<=500ms: C= 2   6.62q/s
  ms-marco-MiniLM-L-6-v2       depth= 5 batch  p95<=100ms:   없음         | p95<=200ms: C= 1   6.27q/s | p95<=500ms: C= 2   6.31q/s
  ms-marco-MiniLM-L-6-v2       depth=20 single p95<=100ms:   없음         | p95<=200ms:   없음         | p95<=500ms:   없음        
  ms-marco-MiniLM-L-6-v2       depth=20 batch  p95<=100ms:   없음         | p95<=200ms:   없음         | p95<=500ms:   없음        
  gte-reranker-modernbert-base depth= 5 single p95<=100ms:   없음         | p95<=200ms:   없음         | p95<=500ms:   없음        
  gte-reranker-modernbert-base depth= 5 batch  p95<=100ms:   없음         | p95<=200ms:   없음         | p95<=500ms:   없음        
  gte-reranker-modernbert-base depth=20 single p95<=100ms:   없음         | p95<=200ms:   없음         | p95<=500ms:   없음        
  gte-reranker-modernbert-base depth=20 batch  p95<=100ms:   없음         | p95<=200ms:   없음         | p95<=500ms:   없음        
88번 손익분기 V*에서 평균 도착률 λ와, p95<=200ms를 지킨 처리량(두 경로 중 큰 쪽)으로 버티는 몰림 배수(처리량/λ)
  vertex·bedrock $1/1k건    depth= 5 V*=   130K/월 λ= 0.050q/s | 몰림 배수 TinyBERT: 1483배 MiniLM:  127배
  vertex·bedrock $1/1k건    depth=20 V*=   130K/월 λ= 0.050q/s | 몰림 배수 TinyBERT:  496배 MiniLM:  불가
  cohere v3.5 $2/1k건       depth= 5 V*=    65K/월 λ= 0.025q/s | 몰림 배수 TinyBERT: 2966배 MiniLM:  253배
  cohere v3.5 $2/1k건       depth=20 V*=    65K/월 λ= 0.025q/s | 몰림 배수 TinyBERT:  992배 MiniLM:  불가
  cohere v4.0 pro $2.5/1k건 depth= 5 V*=    52K/월 λ= 0.020q/s | 몰림 배수 TinyBERT: 3707배 MiniLM:  316배
  cohere v4.0 pro $2.5/1k건 depth=20 V*=    52K/월 λ= 0.020q/s | 몰림 배수 TinyBERT: 1240배 MiniLM:  불가
  토큰 $0.05/1M              depth= 5 V*=  1393K/월 λ= 0.530q/s | 몰림 배수 TinyBERT:  139배 MiniLM:   12배
  토큰 $0.05/1M              depth=20 V*=   349K/월 λ= 0.133q/s | 몰림 배수 TinyBERT:  185배 MiniLM:  불가
  토큰 $0.02/1M              depth= 5 V*=  3482K/월 λ= 1.325q/s | 몰림 배수 TinyBERT:   55배 MiniLM:    5배
  토큰 $0.02/1M              depth=20 V*=   873K/월 λ= 0.332q/s | 몰림 배수 TinyBERT:   74배 MiniLM:  불가
```

네 번의 `rr_load.py` 실행이 9분 58초 걸렸습니다.

### 두 실행의 산포

위 출력은 발행 전 자기검사로 새 가상환경에서 다시 돌린 둘째 실행입니다. 같은 스크립트를 그 전에 한 번 돌렸고, 두 실행의 값을 범위로 적습니다. 동시 1의 p50을 나란히 놓으면 이렇습니다.

| 모델 | 깊이 5 | 깊이 20 | 앞 글(깊이 5·20 중앙값) |
| --- | --- | --- | --- |
| TinyBERT-L-2 | 18.8 · 17.9ms | 61.2 · 52.9ms | 11~12 · 38~47ms |
| MiniLM-L-6 | 140.7 · 161.2ms | 495.2 · 542.7ms | 87~98 · 379~399ms |
| ModernBERT | 1,276.8 · 1,299.1ms | 4,639.1 · 4,704.9ms | 869~992 · 3,581~3,797ms |

두 실행은 서로 16% 안쪽으로 붙었지만, 앞 글이 같은 조건에서 잰 값보다 1.1~1.9배 느렸습니다. 이번 실행은 Python 3.13·torch 2.16이고 앞 글은 Python 3.11·torch 2.15였으며, 요청을 스레드 하나를 거쳐 보낸 몫도 들어 있습니다. 어느 쪽 탓인지는 가르지 않았습니다. 그래서 이 글의 판정은 이 글 안의 값끼리만 냅니다. 기준선에 가까운 칸은 이 차이 때문에 결론이 바뀔 수 있어 아래에서 따로 짚습니다.

## 동시 요청과 지연

### 포화 처리량

`single` 경로에서 처리량이 가장 높았던 칸을 동시 1의 처리량으로 나눈 배수입니다.

| 모델 · 깊이 | 동시 1 | 가장 높은 처리량 | 배수 | 그때의 동시 요청 |
| --- | --- | --- | --- | --- |
| TinyBERT · 5 | 51.3~55.1질의/초 | 70.8~73.5 | 1.34~1.38배 | 4 |
| TinyBERT · 20 | 16.2~18.9 | 22.3~24.8 | 1.31~1.38배 | 8 |
| MiniLM · 5 | 6.3~7.2 | 9.3~10.0 | 1.39~1.49배 | 8 |
| MiniLM · 20 | 1.8~2.1 | 2.7~2.8 | 1.37~1.48배 | 8·16 |
| ModernBERT · 5 | 0.76~0.79 | 1.06~1.08 | 1.37~1.39배 | 4 |

다섯 칸이 모두 1.31~1.49배에서 멈췄습니다. 동시 4와 8의 처리량 차이는 10% 안쪽이었고, 동시 16에서는 오히려 조금 내려간 칸이 많았습니다. 한 번에 하나씩 채점할 때도 이미 코어 넷의 대부분을 쓰고 있었고, 남은 3~4할은 토큰화와 파이썬 쪽 일처럼 계산과 겹칠 수 있는 시간이었다고 짐작할 수 있습니다.

포화 뒤로는 지연이 동시 요청 수에 비례해 늘었습니다. 닫힌 고리에서 처리량이 멈추면 지연은 「동시 요청 ÷ 처리량」이 되기 때문입니다. MiniLM 깊이 5의 p50이 동시 1·4·16에서 141~161ms, 424~446ms, 1,612~1,880ms였습니다. 몰림을 처리량으로 받을 길이 거의 없으니, 이 기계에서 몰림은 곧 기다리는 줄입니다.

### 꼬리 지연

| 모델 · 깊이 · 동시 16 | `single` p50 · p99/p50 | `batch` p50 · p99/p50 | `batch`의 처리량 배수 |
| --- | --- | --- | --- |
| TinyBERT · 5 | 252~260ms · 1.29~1.31 | 202~238ms · 1.06~1.10 | 1.15~1.28배 |
| TinyBERT · 20 | 700~715ms · 1.29~1.34 | 848~917ms · 1.01~1.02 | 0.83~0.85배 |
| MiniLM · 5 | 1,612~1,880ms · 1.19~1.39 | 2,017~2,188ms · 1.00~1.03 | 0.89~0.90배 |
| MiniLM · 20 | 5,600~6,051ms · 1.10~1.15 | 8,392~8,490ms · 1.01 | 0.68~0.72배 |

동적 배칭은 꼬리를 거의 없앴습니다. 모든 요청이 같은 묶음에 실려 같은 시각에 끝나므로 p99가 p50과 0~10% 차이였습니다. 따로 부르면 운영체제가 계산 스레드 열여섯을 코어 넷에 번갈아 올리는 순서에 따라 어떤 요청은 늦게 끝나, p99가 p50보다 10~39% 길었습니다.

대신 처리량은 배칭 쪽이 낮았습니다. 표의 넷 중 셋에서 0.68~0.90배였고, 쌍이 가장 짧고 적은 TinyBERT 깊이 5만 1.15~1.28배였습니다. 동시 요청 전체에서 보면 배칭의 가장 높은 처리량이 `single`의 0.68~1.05배였습니다. 배칭은 토큰화부터 계산까지를 스레드 하나에 줄 세우므로, 따로 부를 때 계산과 겹치던 일이 겹치지 않습니다. GPU에서 배칭이 버는 이유인 「한 번 올린 가중치로 많은 쌍을 계산한다」는 이득이 CPU에서는 작았고, 그 이득보다 겹침을 잃은 손해가 컸습니다.

## 지연 기준선별 최대 동시 요청

### 세 기준선

p95가 기준선 아래였던 가장 큰 동시 요청입니다. 두 실행이 다르면 둘 다 적고, 「—」는 동시 1에서도 넘었다는 뜻입니다.

| 모델 · 깊이 | 경로 | p95 ≤ 100ms | p95 ≤ 200ms | p95 ≤ 500ms |
| --- | --- | --- | --- | --- |
| TinyBERT · 5 | `single` | 4 | 8 | 16 |
| TinyBERT · 5 | `batch` | 4 | 8 | 16 |
| TinyBERT · 20 | `single` | 1 | 2 · 4 | 8 |
| TinyBERT · 20 | `batch` | 1 | 2 | 8 |
| MiniLM · 5 | `single` | — | 1 | 4 · 2 |
| MiniLM · 5 | `batch` | — | 1 | 2 |
| MiniLM · 20 | 둘 다 | — | — | — |
| ModernBERT · 5·20 | 둘 다 | — | — | — |

TinyBERT 깊이 20 `single`의 동시 4는 p95가 211.6ms와 194.1ms로 두 실행이 기준선 양쪽에 섰습니다. 기준선 바로 옆의 칸은 실행마다 갈리므로 표의 그 칸은 「2에서 4 사이」로 읽습니다.

MiniLM 깊이 5의 동시 1은 p95가 160.6~171.9ms로 200ms 안이었지만 동시 2에서 296.8~350.7ms로 넘었습니다. 요청이 둘만 겹쳐도 기준선을 넘는다는 뜻이라, 이 모델을 200ms 기준으로 4코어 한 대에 올리면 동시에 두 요청이 들어오는 순간이 곧 기준 위반입니다. 앞 글의 조건(질의당 87~98ms)이었다면 동시 2까지 들어올 수도 있지만, 그 실행으로 동시 요청을 재지 않았으므로 확인한 것은 아닙니다.

### 깊이 규칙

앞 글의 둘째 규칙은 「MiniLM-L-6이나 TinyBERT를 깊이 20 이하로 CPU에 올린다. 질의당 시간이 0.4초 안쪽」이었습니다. 지연 기준을 p95 200ms로 두면 이 규칙이 좁아집니다. MiniLM 깊이 20은 동시 1의 p95가 535.8~653.1ms라 어떤 동시 요청에서도 200ms는 물론 500ms도 지키지 못했습니다. 깊이 20까지 쓸 수 있는 것은 TinyBERT 하나이고 그마저 동시 2~4까지입니다.

ModernBERT는 앞 글에서 이미 「대화형 검색에서는 비용을 따지기 전에 빠진다」고 적었고, 이 글의 값도 같은 말을 합니다. 깊이 5의 동시 1 p95가 1,308.6~1,379.8ms였습니다. 500ms 기준에서도 남는 칸이 없습니다.

## 손익분기 재계산

### 몰림 배수

p95 200ms를 지킨 칸 가운데 처리량이 가장 높은 값(두 경로 중 큰 쪽)을 $$q_{\text{SLO}}$$로 놓고, 앞 글의 손익분기 질의 수에서 인스턴스 한 대가 버티는 몰림 배수를 계산했습니다.

| API 단가 | 앞 글의 V*(월) | TinyBERT 깊이 5 | TinyBERT 깊이 20 | MiniLM 깊이 5 | MiniLM 깊이 20 |
| --- | --- | --- | --- | --- | --- |
| 요청당 $1/1,000건(Vertex·Bedrock) | 13만 | 1,428~1,483배 | 359~496배 | 127~145배 | 불가 |
| 요청당 $2~2.5/1,000건(Cohere) | 5.2만~6.5만 | 2,856~3,707배 | 718~1,240배 | 253~363배 | 불가 |
| 토큰 $0.05/100만 | 깊이 5 139만 · 20 35만 | 134~139배 | 134~185배 | 12~14배 | 불가 |
| 토큰 $0.02/100만 | 깊이 5 348만 · 20 87만 | 53~55배 | 54~74배 | 5배 | 불가 |

요청당 요금과 견주면 어느 모델도 몰림을 평균의 127배 넘게 버텼습니다. 하루 질의가 특정 한 시간에 다 몰려도 몰림 배수는 24배입니다. 그러니 요청당 요금과의 경계는 앞 글의 월 5.2만~13만 질의 그대로이고, 그 경계를 정한 것은 이번에도 인스턴스를 켜 두는 고정비입니다.

토큰 요금은 손익분기 질의 수가 커서 평균 도착률이 높고, 그만큼 여유가 줄었습니다. MiniLM 깊이 5와 가장 싼 토큰 요금의 조합은 여유가 5배였습니다. 앞 글은 같은 조합의 손익분기 가동률을 0.116~0.136으로 적었는데, 평균 처리량 대신 200ms를 지키는 처리량을 쓰자 0.2가 됐습니다.

### 손익분기 경계

몰림 배수가 표의 값보다 작은 서비스라면 앞 글의 손익분기 질의 수가 그대로 맞습니다. 넘는 서비스라면 그 조합에서는 월 질의 수가 아무리 늘어도 자체 호스팅이 API를 이기지 못합니다. 질의가 늘면 인스턴스를 늘려야 하는데, 늘린 인스턴스도 같은 비율로 쉬고 있어야 하기 때문입니다.

| 조합 | 앞 글의 판정 | 다시 적은 판정 |
| --- | --- | --- |
| 요청당 요금 × TinyBERT·MiniLM 깊이 5 | 월 5.2만~13만 질의부터 자체 호스팅 | 같음(몰림 127배 이상까지) |
| 토큰 $0.02 × MiniLM 깊이 5 | 월 348만 질의부터 자체 호스팅 | 몰림 5배 이하일 때만 같고, 넘으면 API |
| 토큰 $0.05 × MiniLM 깊이 5 | 월 139만 질의부터 | 몰림 12~14배 이하일 때만 |
| MiniLM 깊이 20 전부 | 가동률 0.008~0.132로 자체 호스팅 | p95 200ms를 못 지켜 판정 밖 |

평균 처리량으로 잰 손익분기가 놓친 것은 두 가지였습니다. 하나는 기준선을 지키는 처리량이 평균 처리량보다 작다는 것이고(MiniLM 깊이 5에서 동시 1밖에 못 받아 6.3~7.2질의/초), 다른 하나는 지연 기준을 아예 못 지키는 칸이 있다는 것입니다. 앞의 것은 토큰 요금과의 조합에서만 판정을 바꿨고, 뒤의 것은 MiniLM 깊이 20을 판정에서 뺐습니다.

## 결정 규칙

### 세 규칙

1. 요청당 요금 API와 견주면 몰림은 손익분기를 바꾸지 않는다. TinyBERT·MiniLM 깊이 5의 인스턴스 한 대가 p95 200ms를 지키며 평균의 127배 넘는 몰림을 받았으므로, 앞 글의 경계(월 5.2만~13만 질의)를 그대로 씁니다.
2. 토큰 요금 API와 견줄 때는 가장 몰린 시간의 도착률이 평균의 몇 배인지부터 잰다. 그 값이 MiniLM 깊이 5에서 5배($0.02)·12~14배($0.05)를 넘으면 자체 호스팅하지 않습니다. TinyBERT는 53배 넘게 버텼습니다.
3. 4코어에서 p95 200ms를 지켜야 하면 깊이 20은 TinyBERT만 쓰고, 동적 배칭은 꼬리를 좁혀야 할 때만 켠다. 배칭은 p99/p50을 1.00~1.10으로 줄였지만 처리량을 0.68~1.05배로 냈습니다. 쌍이 짧고 적은 TinyBERT 깊이 5만 배칭이 처리량에서도 1.15~1.28배 벌었습니다.

### 꺾이는 지점

동시 요청은 4까지 공짜에 가깝고(처리량 1.31~1.49배), 그 뒤로는 처리량 없이 지연만 늘어납니다. 그 처리량이 정하는 몰림 배수로 앞 글의 손익분기를 다시 보면, 요청당 요금과는 127배 넘게 남아 경계가 그대로였고 가장 싼 토큰 요금과 MiniLM 깊이 5의 조합에서만 5배에서 꺾였습니다.

## 한계와 측정 환경

### 한계

- 닫힌 고리 부하입니다. 실제 몰림은 답과 상관없이 요청이 들어오는 열린 고리이고, 같은 평균 도착률에서도 도착이 우연히 겹치는 순간 줄이 길어집니다. 열린 고리에서 p95 200ms를 지키는 처리량은 이 글의 $$q_{\text{SLO}}$$보다 작으므로, 표의 몰림 배수는 위쪽 한계로 읽어야 합니다.
- 요청 수가 칸마다 6~64개입니다. p95는 느린 요청 서넛, p99는 한둘이 정하는 값이고, TinyBERT 깊이 20 동시 4처럼 기준선 옆의 칸은 두 실행이 갈렸습니다.
- 동시 1의 지연이 앞 글보다 1.1~1.9배 길었고 그 원인을 가르지 않았습니다. 앞 글의 조건으로 돌아가면 MiniLM 깊이 5의 동시 2가 200ms 안에 들어올 수 있습니다.
- 동적 배칭은 기다리는 시간 상한이 없는 가장 단순한 판 하나입니다. 상한을 두고 묶음을 키우거나, 묶음 안의 쌍을 길이순으로 정렬하는 판은 재지 않았습니다. `single`도 torch 스레드를 요청마다 4로 둔 한 조건이고, 스레드를 1로 줄이고 요청 넷을 동시에 돌리는 판은 재지 않았습니다.
- 몰림 배수의 계산은 앞 글의 인스턴스 요금과 토큰 수를 그대로 가져왔고, 이 컨테이너의 4코어를 4 vCPU 인스턴스와 같다고 놓은 가정도 그대로입니다.
- 코퍼스가 scifact 하나이고, 네트워크·직렬화·로드 밸런서 같은 서버 앞단의 시간은 들어 있지 않습니다.

### 측정 환경

| 항목 | 값 |
| --- | --- |
| OS | Ubuntu 24.04.5 LTS · Linux 6.18 x86_64(컨테이너) |
| CPU | Intel Xeon @ 2.10GHz · vCPU 4개 |
| Python | 3.13.18 |
| 가상환경 | torch 2.16.0(PyPI 기본 휠) · sentence-transformers 6.3.0 · transformers 5.27.1 · model2vec 0.13.0 · datasets 5.2.0 · numpy 2.5.5 |
| 모델 리비전 | `cross-encoder/ms-marco-TinyBERT-L-2-v2` `81d1926f` · `cross-encoder/ms-marco-MiniLM-L-6-v2` `233902d2` · `Alibaba-NLP/gte-reranker-modernbert-base` `f7481e60` · `minishlab/potion-retrieval-32M` `6fc8051f` |
| 가격 | 앞 글의 c7i.xlarge $0.1785/시간과 API 단가·쌍 토큰 수 |
| 측정일 | 2026-12-23(KST), 두 실행 각 9분 44초·9분 58초 |

지연의 절대값은 이 기계의 값입니다. 결론은 같은 실행 안의 배수와, 기준선 아래인지 위인지로만 냈습니다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [fastembed를 끝까지 당기면: 병렬 프로세스·양자화 모델·CPU 전용 torch — 프로세스 넷은 메모리 네댓 배에 처리량 1.0~1.2배였고, 이름에 Q가 붙은 모델 셋 중 int8은 하나였다](/articles/bench-fastembed-parallel-quantized)
