---
title: "질의가 불규칙하게 몰릴 때의 재순위 지연: p95 200ms를 지키는 도착률은 최대 처리량의 50%였고, MiniLM은 15%였다"
description: "답을 기다리지 않고 무작위 간격으로 들어오는 요청으로 cross-encoder 둘을 다시 쟀다. p95 200ms를 지킨 가장 높은 도착률은 닫힌 고리 최대 처리량의 TinyBERT 50%, MiniLM 15%였다. 가장 싼 토큰 요금과 견준 MiniLM의 여유는 다섯 배에서 1.06배로 줄었다."
author: "PALDYN Team"
pubDate: "2026-12-30"
category: "lab-notes"
level: "중급"
tags: ["재순위", "지연 시간", "열린 고리", "동적 배칭", "손익분기", "CPU"]
featured: false
draft: false
---

[지난 글](/articles/lab-three-way-fusion)까지는 무엇을 합치면 더 맞히는지를 봤습니다. 이번에는 맞히는 정도가 아니라 버티는 정도입니다. [질의가 몰릴 때의 재순위 지연](/articles/bench-rerank-latency-under-load)은 cross-encoder에 동시 요청을 걸어 p95 200ms를 지키는 처리량을 냈습니다. 그런데 그 실험의 손님은 답을 받아야 다음 요청을 보냈습니다. 한계 절에 「실제로는 답과 상관없이 요청이 들어오므로, 이 표의 몰림 배수는 위쪽 한계로 읽어야 한다」고 적었습니다. 이 글이 그 한계를 숫자로 바꿉니다.

결과를 먼저 적습니다. 요청이 무작위 간격으로 들어오면 TinyBERT는 닫힌 고리에서 낸 최대 처리량의 50%까지만 p95 200ms를 지켰고 70%에서 넘었습니다. MiniLM은 15%에서 요청을 한 줄로 세웠을 때만 지켰고 30%에서는 어떻게 해도 넘었습니다. 이 비율로 앞 글의 손익분기를 다시 적으면, 가장 싼 토큰 요금과 견준 MiniLM의 여유가 평균 도착률의 다섯 배에서 1.06배로 줄어듭니다. 평균만 겨우 받고 몰림은 못 받는다는 뜻입니다. 동적 배칭을 말리던 앞 글의 규칙도 TinyBERT에서는 뒤집혔습니다.

재순위가 무엇인지는 [RAG 리랭킹](/articles/rag-reranking)이 맡습니다.

## 실험 설계

### 열린 고리

앞 글의 부하는 **닫힌 고리**였습니다. 손님 수를 정해 두고 각자 답을 받으면 곧바로 다음 요청을 보냅니다. 서버가 느려지면 손님도 느리게 보내므로, 서버에 쌓이는 요청은 손님 수를 넘지 못합니다. 느린 서버를 손님이 봐주는 셈입니다.

**열린 고리**에서는 요청이 서버의 사정과 상관없이 정해진 시각에 들어옵니다. 검색창에 질의를 치는 사람은 앞사람의 답이 나왔는지 모릅니다. 그래서 서버가 잠깐 밀리면 그동안에도 요청이 계속 쌓입니다.

요청 사이의 간격은 지수분포로 뽑았습니다. 서로 모르는 많은 사람이 제각기 보내는 요청을 흉내 낼 때 쓰는 **푸아송 도착**입니다. 평균 도착률은 같아도 어떤 순간에는 셋이 겹치고 어떤 순간에는 비어 있습니다. 겹침의 몫만 떼어 보려고, TinyBERT에서는 같은 도착률을 똑같은 간격으로 보낸 대조군도 두었습니다.

### 조건

| 항목 | 값 |
| --- | --- |
| 모델 | `ms-marco-TinyBERT-L-2-v2`, `ms-marco-MiniLM-L-6-v2` |
| 요청 하나 | 질의 하나와 후보 5편, 쌍마다 최대 256토큰 |
| 질의와 문서 | scifact 시험 질의 300개, 1차 검색은 앞 글과 같은 `potion-retrieval-32M` |
| 도착률 | 이 실행에서 잰 닫힌 고리 최대 처리량의 30·50·70·90% (MiniLM은 15·30·50·70%) |
| 요청 수 | 칸마다 시드 셋을 합쳐 TinyBERT 1,200개, MiniLM 201개 |
| `single` | 요청마다 스레드를 하나 띄워 각자 채점 |
| `batch` | 채점 스레드 하나가 줄 선 요청을 16개까지 묶어 채점 (**동적 배칭**) |

도착률을 초당 몇 건이 아니라 비율로 두는 까닭은 이 컨테이너의 CPU가 실행마다 다르기 때문입니다. 기준이 되는 닫힌 고리 최대 처리량을 같은 실행 안에서 먼저 재고, 거기에 비율을 곱해 보냅니다. MiniLM의 90%는 5분을 넘지 않으려고 뺐고, 30%에서 이미 200ms를 넘어 그 아래인 15%를 나중에 더했습니다.

### 지연의 시작점

지연은 요청을 보내기로 한 시각부터 잽니다. 서버가 밀리면 보내는 쪽도 함께 밀리는데, 실제로 채점을 시작한 시각부터 재면 그 기다린 시간이 통째로 사라집니다. 사용자는 그 시간을 기다렸는데 표에는 안 남는 것입니다. 얼마나 숨는지 보려고 채점을 시작한 시각부터 잰 p95도 출력 맨 끝에 함께 찍었습니다. **p95**는 가장 느린 5%를 뺀 나머지 중 가장 느린 지연입니다.

판정 기준은 앞 글과 같은 200ms입니다. 근거가 있는 값이 아니라 가정이므로 100ms와 500ms에서의 답도 함께 적습니다.

## 재현과 출력

### 재현 블록

```bash
pip install torch sentence-transformers model2vec datasets
python3 open_load.py cross-encoder/ms-marco-TinyBERT-L-2-v2 30,50,70,90 30,50,70,90 400 even
python3 open_load.py cross-encoder/ms-marco-MiniLM-L-6-v2 15 15 67
python3 open_load.py cross-encoder/ms-marco-MiniLM-L-6-v2 30,50,70 30,50,70 67
python3 queue_sim.py
```

`open_load.py`는 요청을 묶었을 때의 채점 시간, 닫힌 고리 최대 처리량, 열린 고리 지연을 차례로 잽니다. 인자는 모델, `single`의 도착률, `batch`의 도착률, 시드마다의 요청 수입니다.

```python
import sys, json, time, queue, threading, numpy as np, torch
from sentence_transformers import CrossEncoder
from model2vec import StaticModel
from datasets import load_dataset
torch.manual_seed(0); torch.set_num_threads(4)
ints = lambda s: [int(x) for x in s.split(",")]
M, FR, N, EVEN = sys.argv[1], {"single": ints(sys.argv[2]), "batch": ints(sys.argv[3])}, int(sys.argv[4]), len(sys.argv) > 5; name = M.split("/")[-1]
qtext = {str(q["_id"]): q["text"] for q in load_dataset("BeIR/scifact", "queries")["queries"]}
docs = [(x["title"] + " " + x["text"]).strip() for x in load_dataset("BeIR/scifact", "corpus")["corpus"]]
qs = [qtext[q] for q in sorted({str(r["query-id"]) for r in load_dataset("BeIR/scifact-qrels")["test"]}, key=int)]
emb = StaticModel.from_pretrained("minishlab/potion-retrieval-32M"); nz = lambda x: x / np.linalg.norm(x, axis=1, keepdims=True)
cand = np.argsort(-(nz(emb.encode(qs)) @ nz(emb.encode(docs)).T), axis=1)[:, :5]  # 1차 검색: 후보 5편
REQ = [[(q, docs[j]) for j in c] for q, c in zip(qs, cand)]; pc = time.perf_counter
ce = CrossEncoder(M, max_length=256); score = lambda p: ce.predict(p, batch_size=16, show_progress_bar=False)
[score(r) for r in REQ[:20]]
def closed(C, n):  # 닫힌 고리: 앞 글의 최대 처리량을 이 실행에서 다시 잰다
    it, lk = iter(REQ[i % 300] for i in range(n)), threading.Lock()
    def client():
        while True:
            with lk: r = next(it, None)
            if r is None: return
            score(r)
    t0 = pc(); th = [threading.Thread(target=client) for _ in range(C)]; [t.start() for t in th]; [t.join() for t in th]
    return n / (pc() - t0)
def opened(rate, mode, seed, even=False):  # 열린 고리: 답과 상관없이 정해 둔 시각에 보낸다
    rng = np.random.default_rng(seed); gap = np.full(N, 1 / rate) if even else rng.exponential(1 / rate, N)
    due, pick = np.cumsum(gap), rng.integers(0, 300, N); beg, end, inbox = np.zeros(N), np.zeros(N), queue.Queue()
    def one(i): beg[i] = pc(); score(REQ[pick[i]]); end[i] = pc()
    def batcher():
        left = N
        while left:
            it = [inbox.get()]
            while len(it) < 16 and not inbox.empty(): it.append(inbox.get())
            beg[it] = pc(); score([p for i in it for p in REQ[pick[i]]]); end[it] = pc(); left -= len(it)
    th = [threading.Thread(target=batcher)] if mode == "batch" else [threading.Thread(target=one, args=(i,)) for i in range(N)]
    if mode == "batch": th[0].start()
    t0 = pc() + .05
    for i in range(N):
        time.sleep(max(0, t0 + due[i] - pc())); inbox.put(i) if mode == "batch" else th[i].start()
    [t.join() for t in th]
    return (end - t0 - due) * 1e3, (end - beg) * 1e3  # 보내기로 한 시각부터 / 채점을 시작한 시각부터
svc = {}
for k in [1, 2, 4, 8, 16]:
    t = []
    for r in range(24 if k == 1 else 5): b = [p for i in range(k) for p in REQ[(r * k + i) % 300]]; t0 = pc(); score(b); t.append((pc() - t0) * 1e3)
    svc[k] = t
print(f"{name}  one predict call, requests merged -> median ms: " + "  ".join(f"{k}:{np.median(v):.0f}" for k, v in svc.items()))
cl = {C: closed(C, 32 if "MiniLM" in M else 160) for C in [1, 4, 8]}; cap = max(cl.values())
print("closed loop q/s: " + "  ".join(f"C={C}:{v:.2f}" for C, v in cl.items()) + f"  -> max {cap:.2f}", flush=True)
out = {"svc": svc, "cap": cap, "cells": []}
for mode in ["single", "batch"]:
    for f in FR[mode]:
        for even in ([False, True] if EVEN and mode == "single" else [False]):
            runs = [opened(cap * f / 100, mode, s, even) for s in range(1 if even else 3)]; L = np.concatenate([r[0] for r in runs]); S = np.concatenate([r[1] for r in runs])
            p = np.percentile(L, [50, 95, 99]); ps = [np.percentile(r[0], 95) for r in runs]
            print(f"{mode:<6} {'even   ' if even else 'poisson'} {f:3}% ({cap * f / 100:5.2f} q/s) n={len(L)} p50={p[0]:7.1f} p95={p[1]:7.1f} p99={p[2]:7.1f}  seed p95 {min(ps):.0f}..{max(ps):.0f}  p95 from start of scoring {np.percentile(S, 95):6.1f}", flush=True)
            out["cells"].append(dict(mode=mode, n=N, even=even, f=f, rate=cap * f / 100, p50=p[0], p95=p[1], p99=p[2]))
json.dump(out, open(name + ".json", "w"))
```

`queue_sim.py`는 재지 않은 도착률을 메우는 모의입니다. 채점 스레드가 하나인 `batch`의 줄을, 앞에서 잰 채점 시간을 다시 뽑아 가며 흉내 냅니다. 마지막 줄에서 앞 글의 닫힌 고리 최대 처리량(73.53·9.32질의/초)에 비율을 곱해 몰림 배수로 바꿉니다.

```python
import json, numpy as np
KS = [1, 2, 4, 8, 16]; H = 730
def sim(rate, svc, n=20000, seed=0):  # 채점 스레드 하나, 줄 선 요청을 16개까지 묶는다. 채점 시간은 잰 값에서 뽑는다
    rng = np.random.default_rng(seed); due = np.cumsum(rng.exponential(1000 / rate, n)); one = np.array(svc["1"])
    med = np.interp(np.arange(17), KS, [np.median(svc[str(k)]) for k in KS]); noise = one / np.median(one)
    lat, t, i = np.empty(n), 0.0, 0
    while i < n:
        t = max(t, due[i]); j = min(max(int(np.searchsorted(due, t, "right")), i + 1), i + 16)
        t += med[j - i] * noise[rng.integers(len(noise))]; lat[i:j] = t - due[i:j]; i = j
    return lat
for name, qmax in [("ms-marco-TinyBERT-L-2-v2", 73.53), ("ms-marco-MiniLM-L-6-v2", 9.32)]:  # qmax: 앞 글의 닫힌 고리 최대 처리량(깊이 5)
    d = json.load(open(name + ".json")); cap = d["cap"]; print(f"{name}  closed-loop max {cap:.2f} q/s, one alone p95 {np.percentile(d['svc']['1'], 95):.0f}ms")
    for c in d["cells"]:
        if c["mode"] == "batch": print(f"  batch {c['f']}%: p95 measured {c['p95']:.0f}  simulated same length {np.percentile([sim(c['rate'], d['svc'], c['n'], s) for s in range(200)], 95):.0f}  simulated long run {np.percentile(sim(c['rate'], d['svc']), 95):.0f}")
    for thr in [100, 200, 500]:
        best = 0.0
        for f in np.arange(.5, 150, .5):  # 0.5% 간격
            if np.percentile(sim(cap * f / 100, d["svc"]), 95) <= thr: best = f
            else: break
        q = qmax * best / 100
        print(f"  p95<={thr}ms: up to {best:.1f}% of closed-loop max -> {q:.2f} q/s on the earlier machine; peak/average it can take: " +
              "  ".join(f"{n} {q / lam:.1f}x" for n, lam in [("$1/1k req", .050), ("$0.05/1M tok", .530), ("$0.02/1M tok", 1.325)]))
```

### 실제 출력

경고와 내려받기 안내, 진행 막대만 걷어 냈습니다.

```text
ms-marco-TinyBERT-L-2-v2  one predict call, requests merged -> median ms: 1:13  2:20  4:46  8:87  16:156
closed loop q/s: C=1:64.87  C=4:91.91  C=8:90.53  -> max 91.91
single poisson  30% (27.57 q/s) n=1200 p50=   26.5 p95=   51.7 p99=   70.4  seed p95 43..60  p95 from start of scoring   50.4
single even     30% (27.57 q/s) n=400 p50=   20.4 p95=   24.5 p99=   28.6  seed p95 25..25  p95 from start of scoring   24.1
single poisson  50% (45.96 q/s) n=1200 p50=   34.8 p95=   84.7 p99=  118.2  seed p95 56..98  p95 from start of scoring   82.9
single even     50% (45.96 q/s) n=400 p50=   18.1 p95=   27.0 p99=   29.2  seed p95 27..27  p95 from start of scoring   26.6
single poisson  70% (64.34 q/s) n=1200 p50=   51.9 p95=  438.0 p99=  518.1  seed p95 104..510  p95 from start of scoring  379.3
single even     70% (64.34 q/s) n=400 p50=   24.9 p95=   38.8 p99=   46.2  seed p95 39..39  p95 from start of scoring   38.3
single poisson  90% (82.72 q/s) n=1200 p50=  539.6 p95= 1736.0 p99= 1820.0  seed p95 518..1806  p95 from start of scoring  516.9
single even     90% (82.72 q/s) n=400 p50= 1029.5 p95= 1516.0 p99= 1577.5  seed p95 1516..1516  p95 from start of scoring  588.6
batch  poisson  30% (27.57 q/s) n=1200 p50=   21.7 p95=   47.9 p99=   63.4  seed p95 38..57  p95 from start of scoring   33.6
batch  poisson  50% (45.96 q/s) n=1200 p50=   22.4 p95=   49.7 p99=   64.7  seed p95 42..59  p95 from start of scoring   36.3
batch  poisson  70% (64.34 q/s) n=1200 p50=   40.8 p95=  255.9 p99=  336.3  seed p95 90..319  p95 from start of scoring  174.8
batch  poisson  90% (82.72 q/s) n=1200 p50=  112.3 p95=  272.4 p99=  334.8  seed p95 167..329  p95 from start of scoring  173.8
ms-marco-MiniLM-L-6-v2  one predict call, requests merged -> median ms: 1:97  2:191  4:354  8:704  16:1470
closed loop q/s: C=1:10.48  C=4:12.74  C=8:12.61  -> max 12.74
single poisson  15% ( 1.91 q/s) n=201 p50=  100.9 p95=  230.9 p99=  280.0  seed p95 196..241  p95 from start of scoring  230.6
batch  poisson  15% ( 1.91 q/s) n=201 p50=   97.9 p95=  183.2 p99=  268.3  seed p95 162..195  p95 from start of scoring  118.8
ms-marco-MiniLM-L-6-v2  one predict call, requests merged -> median ms: 1:87  2:221  4:405  8:863  16:1423
closed loop q/s: C=1:9.10  C=4:12.37  C=8:12.60  -> max 12.60
single poisson  30% ( 3.78 q/s) n=201 p50=  145.3 p95=  324.3 p99=  362.8  seed p95 280..353  p95 from start of scoring  323.1
single poisson  50% ( 6.30 q/s) n=201 p50=  232.9 p95=  424.4 p99=  484.7  seed p95 402..441  p95 from start of scoring  424.1
single poisson  70% ( 8.82 q/s) n=201 p50=  397.1 p95=  768.6 p99=  844.2  seed p95 681..830  p95 from start of scoring  765.7
batch  poisson  30% ( 3.78 q/s) n=201 p50=  164.5 p95=  428.0 p99=  507.6  seed p95 384..434  p95 from start of scoring  336.6
batch  poisson  50% ( 6.30 q/s) n=201 p50=  303.0 p95=  863.4 p99= 1090.1  seed p95 736..965  p95 from start of scoring  601.7
batch  poisson  70% ( 8.82 q/s) n=201 p50=  832.8 p95= 2284.3 p99= 2481.3  seed p95 1468..2443  p95 from start of scoring 1446.1
ms-marco-TinyBERT-L-2-v2  closed-loop max 91.91 q/s, one alone p95 29ms
  batch 30%: p95 measured 48  simulated same length 53  simulated long run 55
  batch 50%: p95 measured 50  simulated same length 99  simulated long run 109
  batch 70%: p95 measured 256  simulated same length 263  simulated long run 352
  batch 90%: p95 measured 272  simulated same length 741  simulated long run 2887
  p95<=100ms: up to 48.0% of closed-loop max -> 35.29 q/s on the earlier machine; peak/average it can take: $1/1k req 705.9x  $0.05/1M tok 66.6x  $0.02/1M tok 26.6x
  p95<=200ms: up to 58.5% of closed-loop max -> 43.02 q/s on the earlier machine; peak/average it can take: $1/1k req 860.3x  $0.05/1M tok 81.2x  $0.02/1M tok 32.5x
  p95<=500ms: up to 73.0% of closed-loop max -> 53.68 q/s on the earlier machine; peak/average it can take: $1/1k req 1073.5x  $0.05/1M tok 101.3x  $0.02/1M tok 40.5x
ms-marco-MiniLM-L-6-v2  closed-loop max 12.60 q/s, one alone p95 140ms
  batch 30%: p95 measured 428  simulated same length 327  simulated long run 335
  batch 50%: p95 measured 863  simulated same length 707  simulated long run 799
  batch 70%: p95 measured 2284  simulated same length 1732  simulated long run 2705
  p95<=100ms: up to 0.0% of closed-loop max -> 0.00 q/s on the earlier machine; peak/average it can take: $1/1k req 0.0x  $0.05/1M tok 0.0x  $0.02/1M tok 0.0x
  p95<=200ms: up to 16.5% of closed-loop max -> 1.54 q/s on the earlier machine; peak/average it can take: $1/1k req 30.8x  $0.05/1M tok 2.9x  $0.02/1M tok 1.2x
  p95<=500ms: up to 40.5% of closed-loop max -> 3.77 q/s on the earlier machine; peak/average it can take: $1/1k req 75.5x  $0.05/1M tok 7.1x  $0.02/1M tok 2.8x
```

`poisson`이 불규칙한 도착, `even`이 고른 도착입니다. `seed p95`는 시드 셋이 따로 낸 p95의 범위이고, 맨 끝이 채점을 시작한 시각부터 잰 값입니다.

### 실행 사이의 산포

위 출력 전에 요청 수를 시드마다 200개로 두고 TinyBERT를 두 번, MiniLM은 같은 67개로 한 번 더 돌렸습니다. p95를 나란히 놓으면 이렇습니다.

| 모델 · 경로 | 30% | 50% | 70% | 90% |
| --- | --- | --- | --- | --- |
| TinyBERT `single` | 47 · 52 · 52 | 79 · 57 · 85 | 90 · 426 · 438 | 673 · 782 · 1,736 |
| TinyBERT `batch` | 38 · 33 · 48 | 52 · 58 · 50 | 65 · 76 · 256 | 65 · 227 · 272 |
| MiniLM `single` | 336 · 324 | 468 · 424 | 769 | 재지 않음 |
| MiniLM `batch` | 386 · 428 | 692 · 863 | 2,284 | 재지 않음 |

맨 끝 값이 위의 출력입니다. TinyBERT는 50%까지 세 번 모두 85ms 안이었고, 70%부터는 실행마다 200ms의 양쪽에 섰습니다. 요청을 400개로 늘린 마지막 실행이 가장 나빴는데, 과부하에서는 오래 보낼수록 줄이 길어지기 때문입니다. 그래서 판정은 가장 길게 잰 마지막 실행으로 하고, 세 번이 갈린 칸은 못 지킨 것으로 칩니다.

## 도착률과 지연

### 기준선별 도착률

![도착률이 닫힌 고리 최대 처리량의 몇 퍼센트인지에 따른 p95 지연. TinyBERT는 불규칙한 도착에서 50%와 70% 사이에 200ms를 넘고, 고른 도착은 70%까지 40ms 아래다. MiniLM은 동적 배칭의 15%만 200ms 아래이고 30%부터 모두 넘는다](/assets/posts/lab-open-loop-rerank-latency-p95.svg)

p95가 기준선 아래였던 가장 높은 도착률입니다. 비율은 닫힌 고리 최대 처리량에 대한 것입니다.

| 모델 | 경로 | 100ms | 200ms | 500ms |
| --- | --- | ---: | ---: | ---: |
| TinyBERT | `single` | 50% | 50% | 70% |
| TinyBERT | `batch` | 50% | 50% | 90% |
| MiniLM | `single` | 없음 | 없음 | 50% |
| MiniLM | `batch` | 없음 | 15% | 30% |

앞 글은 최대 처리량을 낸 동시 요청 4에서 TinyBERT의 p95가 65ms라고 적었습니다. 그 숫자만 보면 최대 처리량까지 200ms를 넉넉히 지키는 것처럼 보입니다. 요청이 제멋대로 들어오자 그 절반까지만 안전했습니다.

MiniLM은 요청 하나를 채점하는 데 87~97ms가 듭니다. 둘이 겹치면 `single`은 둘 다 느려지고 `batch`는 뒤의 것이 기다립니다. 어느 쪽이든 두 번 겹치면 200ms에 닿으므로, 겹칠 확률 자체를 낮춰야 기준을 지킬 수 있습니다. 15%가 그 자리이고 거기서도 183ms로 아슬아슬합니다.

### 고른 도착

같은 평균 도착률을 똑같은 간격으로 보내면 TinyBERT의 p95가 이렇게 바뀝니다.

| 도착률 | 불규칙한 도착 | 고른 도착 |
| ---: | ---: | ---: |
| 30% | 52ms | 25ms |
| 50% | 85ms | 27ms |
| 70% | 438ms | 39ms |
| 90% | 1,736ms | 1,516ms |

70%에서 열한 배 차이가 납니다. 서버가 할 일의 양은 같고 도착하는 모양만 다릅니다. 즉 70%에서 무너진 것은 처리량이 모자라서가 아니라 몇 개가 우연히 겹쳐서입니다. 90%에서는 고르게 보내도 무너집니다. `single`은 겹친 요청이 많아질수록 계산 스레드끼리 자리를 다투느라 처리량까지 떨어집니다. 앞 글에서도 동시 16의 처리량은 동시 4보다 낮았습니다. 한 번 밀리면 느려지고, 느려지면 더 밀립니다.

부하 시험에서 요청을 일정한 간격으로 쏘았다면 70%까지 멀쩡하다는 결론을 얻었을 것입니다.

### 숨은 대기

채점을 시작한 시각부터 재면 표가 훨씬 착해 보입니다. TinyBERT `single` 90%는 보내기로 한 시각부터 1,736ms인데 채점을 시작한 시각부터는 517ms입니다. 셋 중 둘이 사라졌습니다. MiniLM `batch` 15%도 183ms가 119ms로 줄어 보입니다. 기준선 근처에서는 이 차이로 합격과 불합격이 바뀝니다. 서버 로그의 처리 시간만 보고 지연을 말하면 정확히 이만큼을 놓칩니다.

## 동적 배칭

### TinyBERT

앞 글은 배칭의 처리량이 따로 부를 때의 0.68~1.05배라며 꼬리를 좁힐 때만 켜라고 적었습니다. 열린 고리에서는 TinyBERT의 배칭이 30%부터 90%까지 모두 p95가 낮았습니다(앞선 실행의 50% 한 칸만 58 대 57ms로 비겼습니다). 50%에서 85ms가 50ms로, 90%에서 1,736ms가 272ms로 줄었습니다.

까닭은 묶었을 때의 채점 시간에 있습니다. 요청 하나가 13ms인데 열여섯을 묶으면 156ms입니다. 하나씩 열여섯 번이면 208ms이니 25%를 아낍니다. 줄이 길어질수록 묶음이 커지고, 묶음이 커질수록 요청 하나에 드는 시간이 줄어 밀린 것을 따라잡습니다. 닫힌 고리에서는 손님 수가 줄의 길이를 묶어 두어 이 성질이 드러날 자리가 없었습니다.

### MiniLM

MiniLM에서는 반대입니다. 15%에서만 배칭이 낮았고(231 대 183ms) 30%부터는 계속 졌습니다. 70%에서는 769ms 대 2,284ms입니다. 요청 하나가 87ms, 열여섯을 묶으면 1,423ms로 정확히 열여섯 배 남짓이라 묶어서 아끼는 시간이 없습니다. 아끼는 것 없이 묶기만 하면, 먼저 온 요청이 함께 묶인 나머지가 끝날 때까지 붙들려 있게 됩니다.

두 모델이 갈린 자리는 처리량 표가 아니라 「열여섯을 묶은 시간이 하나의 열여섯 배보다 짧은가」였습니다. 재는 데 몇 초면 되는 값입니다.

### 모의와의 대조

모의는 채점 시간만 알고 나머지는 모르는 단순한 모형입니다. 같은 길이로 돌렸을 때 실측과 이만큼 어긋납니다.

| 모델 · 도착률 | 실측 p95 | 모의 p95 |
| --- | ---: | ---: |
| TinyBERT 50% | 50ms | 99ms |
| TinyBERT 70% | 256ms | 263ms |
| TinyBERT 90% | 272ms | 741ms |
| MiniLM 30% | 428ms | 327ms |
| MiniLM 50% | 863ms | 707ms |

두 배 넘게 어긋난 칸도 있어 지연을 예측하는 데는 못 씁니다. 다만 200ms를 넘는 자리는 TinyBERT 58.5%, MiniLM 16.5%로, 실측이 말한 50%와 70% 사이, 15%와 30% 사이에 각각 들어갑니다. 하나 더 읽을 것은 길이입니다. TinyBERT 90%를 요청 2만 개로 길게 돌리면 모의 p95가 741ms에서 2,887ms로 커집니다. 그러니 90%의 실측 272ms는 버틴 값이 아니라 무너지기 전에 측정을 끝낸 값입니다.

## 손익분기

### 몰림 배수

앞 글은 인스턴스 한 대가 가장 바쁜 시간에 평균의 몇 배까지 받아 내는지를 **몰림 배수**로 적었습니다. 자체 호스팅이 API와 본전이 되는 월 질의 수에서, 지연 기준을 지키는 처리량을 평균 도착률로 나눈 값입니다. 그 처리량 자리에 닫힌 고리의 값 대신 「최대 처리량 × 이 글의 비율」을 넣습니다. TinyBERT는 73.53 × 50% = 36.8질의/초, MiniLM은 9.32 × 15% = 1.40질의/초입니다.

| API 단가 | TinyBERT, 앞 글 | TinyBERT, 이 글 | MiniLM, 앞 글 | MiniLM, 이 글 |
| --- | ---: | ---: | ---: | ---: |
| 요청당 $1/1,000건 | 1,483배 | 742배 | 127배 | 28배 |
| 토큰 $0.05/100만 | 139배 | 69배 | 12배 | 2.6배 |
| 토큰 $0.02/100만 | 55배 | 28배 | 5배 | 1.06배 |

앞 글의 값은 위쪽 한계가 맞았고, TinyBERT는 절반, MiniLM은 5분의 1 남짓으로 내려왔습니다. MiniLM이 더 많이 깎인 까닭은 앞 글이 동시 요청 1에서 잰 값을 썼기 때문입니다. 손님이 한 명이면 겹칠 일이 없습니다.

### 결정 규칙

1. 요청당 요금 API와 견주는 판정은 그대로입니다. 하루 질의가 한 시간에 다 몰려도 24배인데, 가장 나쁜 MiniLM도 28배를 받습니다.
2. 토큰 요금 API와 견줄 때 MiniLM은 후보에서 뺍니다. $0.02에서는 평균 도착률만으로 한 대가 차고, $0.05에서도 바쁜 시간이 평균의 2.6배를 넘으면 집니다. TinyBERT는 28배까지 버팁니다.
3. 용량은 닫힌 고리 최대 처리량의 절반으로 잡습니다. 요청 하나의 채점 시간이 기준선의 15분의 1쯤인 모델일 때의 이야기이고, 절반에 가까운 모델이라면 15% 아래입니다.
4. 배칭을 켤지는 묶음 시간을 재서 정합니다. 열여섯을 묶은 시간이 하나의 열여섯 배보다 뚜렷이 짧으면 켜고, 아니면 끕니다.
5. 부하 시험은 무작위 간격으로 보내고, 보내기로 한 시각부터 잽니다.

### 꺾이는 지점

한 줄로 적으면 이렇습니다. p95 200ms는 TinyBERT가 최대 처리량의 50%까지 공짜였고 70%에서 무너졌으며, MiniLM은 15%까지만 지키고 30%에서 이미 넘었습니다.

## 한계와 측정 환경

### 한계

- 도착률의 격자가 성깁니다. TinyBERT의 경계는 50%와 70% 사이, MiniLM은 15%와 30% 사이라는 것까지가 실측이고, 58.5%와 16.5%는 모의가 준 값입니다.
- MiniLM은 칸마다 요청이 201개라 p95를 느린 요청 열 개가 정합니다. 15%의 183ms는 시드에 따라 162~195ms로, 기준선과의 거리가 산포보다 크지 않습니다.
- 푸아송 도착은 서로 상관없는 요청을 가정합니다. 실제로는 한 사람이 연달아 고쳐 묻거나 행사로 다 함께 몰리므로 더 나쁠 수 있습니다.
- 요청을 보내는 스레드가 채점과 같은 프로세스 안에 있습니다. 90%처럼 CPU가 꽉 찬 칸에서는 보내는 쪽도 밀렸습니다. 그 밀림은 지연에 들어 있지만, 요청을 밖에서 보냈다면 채점이 조금 달라졌을 수 있습니다.
- `single`은 겹친 요청 수에 상한이 없습니다. 동시에 넷까지만 채점하고 나머지를 줄 세우는 구성은 재지 않았고, TinyBERT의 90%는 그것만으로도 나아질 수 있습니다.
- 앞 글의 몰림 배수에는 그 글의 기계에서 잰 처리량을 그대로 두고 비율만 곱했습니다. 이번 기계는 TinyBERT의 최대 처리량이 91.9질의/초로 더 빨랐습니다. 비율이 기계를 넘어 그대로라는 것은 가정입니다.

### 측정 환경

| 항목 | 값 |
| --- | --- |
| OS | Linux 6.18.44 x86_64 (컨테이너) |
| CPU | Intel Xeon @ 2.10GHz, 4 vCPU, `torch.set_num_threads(4)` |
| Python | 3.13.18 |
| 패키지 | torch 2.16.0, sentence-transformers 6.3.0, transformers 5.27.1, model2vec 0.13.0, datasets 5.2.0, numpy 2.6.0 |
| 모델 | `cross-encoder/ms-marco-TinyBERT-L-2-v2` (`81d1926f`), `cross-encoder/ms-marco-MiniLM-L-6-v2` (`233902d2`), `minishlab/potion-retrieval-32M` (`6fc8051f`) |
| 데이터 | `BeIR/scifact` (`b3b53356`), `BeIR/scifact-qrels` (`2938d17d`) |
| 실행 시간 | TinyBERT 4분 25초, MiniLM 15% 약 4분, MiniLM 30~70% 4분 17초, 모의 27초 |
| 측정일 | 2026-12-30 |

실행 시간 셋을 합치면 리서치 글 한 편의 상한으로 잡은 5분을 넘습니다. 도착률이 낮은 칸은 요청이 올 때까지 기다리는 시간이 대부분이라 더 줄이면 요청 수가 200개 밑으로 내려갑니다. 위의 출력은 새 가상환경에 이 글의 `pip install` 줄로 깐 뒤 돌린 것입니다. 네 줄 가운데 MiniLM 30~70%를 가장 먼저 돌렸고, 그 뒤 스크립트에서 바뀐 것은 요청 수를 JSON에 함께 적는 칸 하나입니다. CPU가 다르면 밀리초는 달라지므로, 가져갈 것은 비율입니다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [검색기 셋을 합치면 둘보다 나은가: 학습한 희소 벡터의 몫은 0이었고, 문자 2-gram을 넣자 R@1이 0.55%p 올랐다](/articles/lab-three-way-fusion)
