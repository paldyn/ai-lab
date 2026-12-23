---
title: "문장 단위 색인에서 분리기 오류가 검색 점수에 남기는 몫: 한국어 분리기 넷은 서로 구간 안이었고, 영어 초록에서 경계 6.8%를 놓친 kiwipiepy만 R@1 2.08%p를 잃었다"
description: "KorQuAD 960문단에 분리기 넷, scifact 1,000편에 셋을 걸어 같은 문장 단위 색인을 세우고 문단으로 접은 R@1·R@5를 짝지어 견줬다. 한국어는 kss fast 말고는 구별되지 않았고, 영어는 초록 100편 손 판정에서 경계 6.8%를 놓친 kiwipiepy가 정규식·punkt보다 R@1 2.08%p 낮았다."
author: "PALDYN Team"
pubDate: "2026-12-08"
category: "lab-notes"
level: "중급"
tags: ["문장 분리", "청크 분할", "kiwipiepy", "kss", "nltk", "KorQuAD", "scifact"]
featured: false
draft: false
---

[지난 글](/articles/lab-paraphrase-duplicates)은 문서를 통째로 견줬습니다. 이번에는 문서를 쪼개는 칼 쪽으로 내려가, 두 글이 남긴 빈자리를 잇습니다.

[문장 단위 색인 글](/articles/paper-retrieval-granularity)은 KorQuAD와 scifact를 문장으로 쪼개 색인하고 문단으로 되돌려 재면서 한계 절에 「문장 분리기의 오류가 결과에 섞인다」·「scifact 초록에 같은 분리기를 걸었을 때의 오류율은 재지 않았다」고 적었습니다. [한국어 문장 분리기 실측](/articles/bench-sentence-splitters-korean)은 분리기마다 경계를 어디서 틀리는지는 셌지만, 그 오류가 검색에 얼마를 남기는지는 재지 않았습니다. 이 글은 분리기만 바꿔 같은 문장 단위 색인을 세우고 검색 점수가 얼마나 갈리는지 봅니다.

결과를 먼저 적습니다. 한국어 KorQuAD에서는 kiwipiepy·정규식·kss punct가 R@1·R@5 모두 서로 구별되지 않았고(차이 0.09%p 안), 「~다고」 앞을 수백 번 자르는 kss fast만 R@5에서 0.21%p를 잃었습니다. 문장 단위가 문단보다 R@1을 6.67~7.03%p 사는 것에 비하면, 가장 크게 잃은 kss fast의 0.36%p도 그 몫의 5% 남짓입니다. 영어 scifact에서는 달랐습니다. 문장 단위 색인 글이 쓴 kiwipiepy가 영어 초록의 문장 경계를 6.8% 놓쳤고(초록 100편 손 판정), 그 색인의 R@1이 정규식·punkt보다 2.08%p 낮았습니다. 정규식이 「E. coli」 같은 자리에서 경계를 잘못 넣은 2.0%는 R@1을 하나도 깎지 않았습니다. 이 코퍼스에서 손해를 낸 것은 잘못 자른 경계가 아니라 놓친 경계였습니다.

청크를 나누는 전략은 [청크 분할 전략](/articles/rag-chunking-strategies)이, 전처리 전반은 [텍스트 전처리](/articles/nlp-text-preprocessing)가 맡습니다.

## 실험 설계

### 분리기

분리기는 계획대로 문장 분리기 글이 돌린 계열에서 골랐습니다.

- kiwipiepy: 문장 단위 색인 글의 기본입니다. 줄을 먼저 가르고 줄마다 `split_into_sents`를 겁니다. 문장 분리기 글이 목록 유형에서 찾은 「줄 먼저 가르기」입니다.
- 정규식: 마침표·물음표·느낌표 뒤의 공백에서 자릅니다(`(?<=[.!?])\s+`). 약어를 모르는 가장 단순한 규칙이고, 근사 중복 글들이 영어 초록을 가를 때 쓴 것과 같습니다.
- kss punct·kss fast(한국어만): kss 6.0.6의 두 백엔드입니다. punct는 문장부호 위주 규칙이고, fast는 문장 분리기 글에서 「~다는」·「~다고」의 「다」 뒤를 653번 잘랐던 백엔드입니다. 계획은 kss가 안 깔리면 그 칸을 비우라고 했는데, 이번에는 pip 하나로 깔렸습니다. 형태소를 보는 mecab·pecab 백엔드는 넣지 않았습니다.
- nltk punkt(영어만): 계획이 영어 쪽 후보로 적은 것입니다. 약어 목록을 학습한 비지도 분리기이고, `punkt_tab` 자료를 따로 받아야 돕니다.

모든 분리기에 줄을 먼저 가르는 단계를 똑같이 붙였습니다. 줄바꿈을 경계로 보느냐는 문장 분리기 글이 이미 갈랐으므로, 여기서는 줄 안에서의 판단만 견줍니다.

### 색인과 채점

측정은 문장 단위 색인 글의 설계를 그대로 씁니다. KorQuAD는 검증 분할 문단 960개와 질의 5,774개를 `multilingual-e5-small`로, scifact는 `all-MiniLM-L6-v2`로 잽니다. 문장마다 벡터를 만들고, 질의와 문장의 코사인을 그 문장이 나온 문단으로 접어 최댓값을 문단 점수로 씁니다. 그다음 문단 순위에서 R@1·R@5를 셉니다.

scifact는 전체 5,183편이 아니라 ColBERT·Contriever 글들이 써 온 1,000편(정답 283편 + 시드 0 무작위 717편)입니다. 분리기 셋에 쪼개지 않은 문단까지 넷을 5분 안에 넣으려고 줄였습니다. 대신 인코딩을 한 번으로 줄이는 장치를 하나 넣었습니다. 분리기들이 내놓은 문장의 합집합을 한 번만 인코딩하고 분리기마다 필요한 벡터를 꺼내 씁니다. 분리기끼리 대부분의 문장이 같으므로 KorQuAD에서는 분리기 넷의 문장 26,265개와 문단 960개가 고유 문자열 9,310개로 줄었습니다.

판정은 질의마다 두 분리기의 차이를 짝지어 2,000번 되뽑는 부트스트랩 95% 구간입니다. 기준은 둘입니다. 문장 단위 색인 글의 기본인 kiwipiepy와 견줘 분리기의 몫을 재고, 쪼개지 않은 문단과 견줘 문장 단위가 사는 몫을 잽니다. 분리기 몫이 앞의 구간 안이면 계획의 문장대로 「분리기는 고를 이유가 아니다」가 결론입니다.

### 손 판정

계획은 scifact 초록 표본 100편의 경계를 손으로 판정하라고 했습니다. 시드 1로 초록 100편을 뽑아 영어 분리기 셋이 문장을 시작한 글자 위치를 모두 모았습니다. 셋이 다 자른 경계가 700개, 하나 이상이 다르게 판단한 경계가 66개였습니다.

분리기가 넣어야 할 경계를 안 넣은 것을 **놓친 경계**, 경계가 아닌 자리에 넣은 것을 **잘못 넣은 경계**라 부릅니다. 손으로 본 것은 다툰 66개 전부입니다. 셋이 다 자른 700개는 맞는 경계로 보고, 그중 40개를 무작위로 뽑아 앞뒤를 읽었더니 40개 모두 실제 문장 경계였습니다. 다툰 경계는 「여기서 새 문장이 시작하는가」 하나로 판정했습니다. 「E. coli」의 「E.」 뒤, 「vs.」·「i.e.」·「e.g.」·「viz.」 뒤, 「(ref. ).」처럼 인용 자리표시가 남은 곳은 경계가 아니고, 문장 끝의 약어나 숫자(「…as H3/H2A NCPs.」·「…February 28, 2017.」) 뒤는 경계입니다.

## 재현과 출력

### 검색 측정

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install torch sentence-transformers datasets kiwipiepy kss nltk
NLTK_ALLOW_PROXIED_URLOPEN=1 python3 -c "import nltk; nltk.download('punkt_tab')"   # 프록시 뒤가 아니면 앞의 변수는 없어도 된다
python3 split_index.py korquad
python3 split_index.py scifact
```

`split_index.py`:

```python
import re, sys, time, numpy as np, torch
from datasets import load_dataset; from kiwipiepy import Kiwi
from sentence_transformers import SentenceTransformer
torch.manual_seed(0); torch.set_num_threads(4); t0 = time.perf_counter(); name = sys.argv[1]   # korquad | scifact
kiwi = Kiwi()
def kiwi_lines(p): return [s.text for l in p.splitlines() if l.strip() for s in kiwi.split_into_sents(l)]   # 86번의 기본
def regex(p): return [s for l in p.splitlines() for s in re.split(r"(?<=[.!?])\s+", l.strip()) if s]
if name == "korquad":
    from kss import split_sentences as kss
    mid, qp, dp = "intfloat/multilingual-e5-small", "query: ", "passage: "
    val = load_dataset("KorQuAD/squad_kor_v1")["validation"]; paras = sorted({r["context"] for r in val})
    pid = {p: i for i, p in enumerate(paras)}; qs = [r["question"] for r in val]; G = [{pid[r["context"]]} for r in val]
    SPL = {"kiwipiepy": kiwi_lines, "regex": regex, **{f"kss {b}": (lambda b: lambda p: [s for l in p.splitlines()
           if l.strip() for s in kss(l, backend=b, num_workers=1)])(b) for b in ("punct", "fast")}}
else:
    import nltk; from nltk.tokenize import sent_tokenize
    mid, qp, dp = "sentence-transformers/all-MiniLM-L6-v2", "", ""
    corpus = load_dataset("BeIR/scifact", "corpus")["corpus"]; gold = {}
    for r in load_dataset("BeIR/scifact-qrels")["test"]: gold.setdefault(str(r["query-id"]), set()).add(str(r["corpus-id"]))
    qt = {str(q["_id"]): q["text"] for q in load_dataset("BeIR/scifact", "queries")["queries"]}; qids = sorted(gold, key=int)
    dids = [str(d["_id"]) for d in corpus]; need = {d for q in qids for d in gold[q]}   # 71·83번의 1,000편: 정답 + 시드 0 무작위
    rest = [i for i, d in enumerate(dids) if d not in need]; keep = sorted([dids.index(d) for d in need] +
           list(np.random.default_rng(0).choice(rest, 1000 - len(need), replace=False)))
    paras = [(corpus[i]["title"] + "\n" + corpus[i]["text"]).strip() for i in keep]; pos = {dids[i]: k for k, i in enumerate(keep)}
    qs = [qt[q] for q in qids]; G = [{pos[d] for d in gold[q]} for q in qids]
    SPL = {"kiwipiepy": kiwi_lines, "regex": regex, "nltk punkt": lambda p: [s for l in p.splitlines() if l.strip() for s in sent_tokenize(l)]}
SPL["para"] = lambda p: [p.replace("\n", " ")]   # 대조: 쪼개지 않은 문단 하나
units, tsplit = {}, {}
for k, f in SPL.items():
    t = time.perf_counter(); units[k] = [(i, s.strip()) for i, p in enumerate(paras) for s in f(p) if s.strip()]; tsplit[k] = time.perf_counter() - t
uniq = sorted({s for u in units.values() for _, s in u}); m = SentenceTransformer(mid, device="cpu")
V = dict(zip(uniq, m.encode([dp + s for s in uniq], batch_size=64, normalize_embeddings=True)))   # 같은 문장은 한 번만 인코딩
Q = m.encode([qp + q for q in qs], batch_size=64, normalize_embeddings=True)
print(f"{name}: paras={len(paras)} queries={len(qs)} unique sentences={len(uniq)} encode done {time.perf_counter() - t0:.0f}s")
base = {i: [s for j, s in units["kiwipiepy"] if j == i] for i in range(len(paras))}
res = {}
for k, u in units.items():
    own = np.array([i for i, _ in u]); U = np.stack([V[s] for _, s in u]); P = np.full((len(qs), len(paras)), -9.0, np.float32)
    for b in range(0, len(qs), 1024):
        S = Q[b:b + 1024] @ U.T
        for j in range(len(S)): np.maximum.at(P[b + j], own, S[j])    # 문장 점수를 원문단으로 접는다(최댓값)
    top = np.argsort(-P, 1)[:, :5]; res[k] = {f"R@{n}": np.array([len(G[q] & set(top[q, :n])) / len(G[q]) for q in range(len(qs))]) for n in (1, 5)}
    diff = sum([s for j, s in u if j == i] != base[i] for i in range(len(paras)))
    print(f"{k:11s} sents={len(u):6d} per para {len(u)/len(paras):5.2f} paras differing from kiwipiepy {diff/len(paras)*100:5.1f}%"
          f"  split {tsplit[k]:6.1f}s  R@1={res[k]['R@1'].mean():.4f} R@5={res[k]['R@5'].mean():.4f}")
bs = np.random.default_rng(0).integers(0, len(qs), (2000, len(qs)))
for ref, k in [(r, k) for r in ("kiwipiepy", "para") for k in units if k not in (r, "para")]:   # 짝지은 부트스트랩 2,000회
    print(f"  {k:11s} - {ref:9s} " + "  ".join(f"{n} {d.mean()*100:+6.2f}%p [{np.quantile(d[bs].mean(1)*100, .025):+6.2f}, "
          f"{np.quantile(d[bs].mean(1)*100, .975):+6.2f}]" for n in ("R@1", "R@5") for d in [res[k][n] - res[ref][n]]))
print(f"elapsed {time.perf_counter() - t0:.0f}s")
```

```text
korquad: paras=960 queries=5774 unique sentences=9310 encode done 157s
kiwipiepy   sents=  6445 per para  6.71 paras differing from kiwipiepy   0.0%  split    7.5s  R@1=0.8488 R@5=0.9728
regex       sents=  6559 per para  6.83 paras differing from kiwipiepy  22.1%  split    0.0s  R@1=0.8479 R@5=0.9723
kss punct   sents=  6361 per para  6.63 paras differing from kiwipiepy  17.9%  split    9.1s  R@1=0.8488 R@5=0.9721
kss fast    sents=  6900 per para  7.19 paras differing from kiwipiepy  54.7%  split    4.6s  R@1=0.8452 R@5=0.9707
para        sents=   960 per para  1.00 paras differing from kiwipiepy  99.6%  split    0.0s  R@1=0.7785 R@5=0.9409
  regex       - kiwipiepy R@1  -0.09%p [ -0.38,  +0.21]  R@5  -0.05%p [ -0.16,  +0.05]
  kss punct   - kiwipiepy R@1  +0.00%p [ -0.28,  +0.29]  R@5  -0.07%p [ -0.17,  +0.03]
  kss fast    - kiwipiepy R@1  -0.36%p [ -0.74,  +0.00]  R@5  -0.21%p [ -0.40,  -0.02]
  kiwipiepy   - para      R@1  +7.03%p [ +5.94,  +8.11]  R@5  +3.19%p [ +2.60,  +3.83]
  regex       - para      R@1  +6.94%p [ +5.85,  +8.07]  R@5  +3.13%p [ +2.53,  +3.78]
  kss punct   - para      R@1  +7.03%p [ +5.94,  +8.12]  R@5  +3.12%p [ +2.53,  +3.74]
  kss fast    - para      R@1  +6.67%p [ +5.58,  +7.78]  R@5  +2.98%p [ +2.37,  +3.60]
elapsed 159s
```

```text
scifact: paras=1000 queries=300 unique sentences=11665 encode done 63s
kiwipiepy   sents=  9601 per para  9.60 paras differing from kiwipiepy   0.0%  split    1.6s  R@1=0.6680 R@5=0.8630
regex       sents= 10810 per para 10.81 paras differing from kiwipiepy  43.2%  split    0.0s  R@1=0.6888 R@5=0.8703
nltk punkt  sents= 10629 per para 10.63 paras differing from kiwipiepy  36.9%  split    0.2s  R@1=0.6888 R@5=0.8737
para        sents=  1000 per para  1.00 paras differing from kiwipiepy 100.0%  split    0.0s  R@1=0.6699 R@5=0.8507
  regex       - kiwipiepy R@1  +2.08%p [ +0.67,  +3.83]  R@5  +0.73%p [ -0.33,  +2.07]
  nltk punkt  - kiwipiepy R@1  +2.08%p [ +0.67,  +3.83]  R@5  +1.07%p [ +0.13,  +2.33]
  kiwipiepy   - para      R@1  -0.19%p [ -4.28,  +3.75]  R@5  +1.23%p [ -1.60,  +4.07]
  regex       - para      R@1  +1.89%p [ -2.44,  +6.17]  R@5  +1.97%p [ -1.12,  +5.12]
  nltk punkt  - para      R@1  +1.89%p [ -2.44,  +6.17]  R@5  +2.30%p [ -0.75,  +5.43]
elapsed 64s
```

데이터 내려받기 진행 표시줄과 kss·의존 패키지가 import 때 찍는 `SyntaxWarning` 줄은 뺐습니다.

### 경계 판정

```bash
python3 bounds.py
```

`bounds.py`(`WRONG`이 손 판정 결과입니다 — 다툰 경계를 글자 위치 순으로 늘어놓은 차례에서 경계가 아니라고 본 번호):

```python
import re, sys, numpy as np
from datasets import load_dataset; from kiwipiepy import Kiwi; from nltk.tokenize import sent_tokenize
kiwi = Kiwi(); corpus = load_dataset("BeIR/scifact", "corpus")["corpus"]
SPL = {"kiwipiepy": lambda l: [s.text for s in kiwi.split_into_sents(l)], "regex": lambda l: re.split(r"(?<=[.!?])\s+", l),
       "nltk punkt": sent_tokenize}
def starts(text, f):  # 문장이 시작하는 글자 위치(첫 문장 제외)
    out, pos = set(), 0
    for s in f(text):
        if not s.strip(): continue
        k = text.find(s.strip(), pos); out.add(k); pos = k + len(s.strip())
    return out - {0}
# 손 판정: 아래 번호(다툰 경계의 차례)는 문장 경계가 아니다 — 나머지 다툰 경계와 셋이 다 자른 경계는 맞는 경계로 본다
WRONG = {10, 23, 28, 30, 31, 33, 39, 43, 47, 48, 49, 51, 55, 57, 60}
sample = np.random.default_rng(1).choice(len(corpus), 100, replace=False); agreed, disputed = [], []
for i in sample:
    t = corpus[int(i)]["text"].strip(); b = {k: starts(t, f) for k, f in SPL.items()}
    for p in sorted(set().union(*b.values())):
        row = (t, p, {k for k in SPL if p in b[k]})
        (agreed if len(row[2]) == len(SPL) else disputed).append(row)
gold = agreed + [r for n, r in enumerate(disputed, 1) if n not in WRONG]
print(f"abstracts=100 boundaries: all three agree {len(agreed)}, disputed {len(disputed)} -> judged true {len(disputed) - len(WRONG)}"
      f", not a boundary {len(WRONG)} | gold total {len(gold)}")
for k in SPL:
    prop = sum(k in r[2] for r in agreed + disputed); fp = sum(k in r[2] for n, r in enumerate(disputed, 1) if n in WRONG)
    miss = sum(k not in r[2] for r in gold)
    print(f"{k:11s} proposed {prop:4d}  wrong splits {fp:3d} ({fp / prop * 100:4.1f}%)  missed {miss:3d} ({miss / len(gold) * 100:4.1f}%)")
prev = lambda r: r[0][:r[1]].split()[-1]   # 경계 바로 앞 낱말
caps = lambda rows: np.mean([bool(re.search(r"[0-9]|[A-Z].*[A-Z]", prev(r))) for r in rows])   # 약어·숫자 꼴
km = [r for r in gold if "kiwipiepy" not in r[2]]
print(f"word before boundary has 2+ capitals or a digit: kiwipiepy-missed {caps(km) * 100:.0f}% vs agreed {caps(agreed) * 100:.0f}%")
print("not a boundary:")
for n, r in enumerate(disputed, 1):
    if n in WRONG: print(f"  {n:2d} {'/'.join(sorted(r[2])):17s} {r[0][max(0, r[1] - 34):r[1]].strip()} ‖ {r[0][r[1]:r[1] + 18]}")
```

```text
abstracts=100 boundaries: all three agree 700, disputed 66 -> judged true 51, not a boundary 15 | gold total 751
kiwipiepy   proposed  700  wrong splits   0 ( 0.0%)  missed  51 ( 6.8%)
regex       proposed  765  wrong splits  15 ( 2.0%)  missed   1 ( 0.1%)
nltk punkt  proposed  754  wrong splits   5 ( 0.7%)  missed   2 ( 0.3%)
word before boundary has 2+ capitals or a digit: kiwipiepy-missed 65% vs agreed 9%
not a boundary:
  10 regex             enzymatic 'servers'. Using the E. ‖ coli ClpXP degrada
  23 regex             lomiphene citrate (CC) (16.7% vs. ‖ 5.6%). The additio
  28 regex             ylated HBHA can be obtained in M. ‖ smegmatis only whe
  30 regex             . We constructed a recombinant M. ‖ smegmatis strain (
  31 regex             use of fast-growing strains of M. ‖ smegmatis to obtai
  33 regex             tioning in the early embryo of C. ‖ elegans, and encod
  39 regex             t dynamic projections of the U.S. ‖ population. RESULT
  43 nltk punkt/regex  arger progenitor stem cells, viz. ‖ HSCs or MSCs, whic
  47 regex             at the total absence of SOD in E. ‖ coli creates a con
  48 nltk punkt/regex  ials lifestyle modification (i.e. ‖ weight loss and ex
  49 nltk punkt/regex  effect. Various medications (e.g. ‖ metformin, thiazol
  51 nltk punkt/regex  g Zhou City, Henan Province, P.R. ‖ China, during the 
  55 regex             , we have termed the “focal zone. ‖ ”
  57 regex             namometer (NexGen Ergonomics Inc. ‖ Quebec, Canada). R
  60 nltk punkt/regex  generating functional WAT (ref. ‖ ). Here, we employ
```

## 한국어

### 분리기 차이

KorQuAD에서는 분리기가 내놓은 문장 수부터 비슷했습니다. 문단당 kiwipiepy 6.71개, 정규식 6.83개, kss punct 6.63개이고, kiwipiepy와 문장 열이 하나라도 다른 문단이 정규식 22.1%, kss punct 17.9%였습니다. 다섯 문단 가운데 하나꼴로 자르는 자리가 다른데도 검색 점수는 움직이지 않았습니다. 정규식이 kiwipiepy보다 R@1 −0.09%p [−0.38, +0.21], kss punct가 +0.00%p [−0.28, +0.29]로 두 구간 모두 0을 품었고, R@5도 0.07%p 안이었습니다.

검산 둘이 맞았습니다. kiwipiepy 문장 단위의 R@1 0.8488과 문단 단위의 0.7785는 문장 단위 색인 글의 값과 넷째 자리까지 같고, 문장 단위가 문단보다 R@1을 7.03%p 사는 것도 같습니다. 그 7.03%p 앞에서 세 분리기 사이의 차이는 0.09%p 안에 있습니다. 이 코퍼스에서는 분리기를 바꿔도 문장 단위 색인의 이득이 그대로 남습니다.

### kss fast

kss fast는 다른 셋과 모양이 달랐습니다. 문단당 7.19개로 문장을 가장 많이 만들었고, kiwipiepy와 문장 열이 다른 문단이 54.7%로 절반을 넘었습니다. 문장 분리기 글이 이 백엔드가 「~다는」·「~다고」의 「다」 뒤에서 인용절을 끊는다고 적은 자리가 여기서 문단 절반에 걸쳐 있습니다.

그래도 검색이 잃은 것은 작았습니다. R@1이 kiwipiepy보다 −0.36%p로 구간의 위쪽 끝이 +0.00%p에 붙었고, R@5는 −0.21%p [−0.40, −0.02]로 구간이 0 아래에 섰습니다. 네 분리기 가운데 구간 밖으로 나간 것은 이 한 칸뿐입니다. 인용절이 잘려 「~고 말했다」 같은 꼬리 조각이 따로 서도, 문단으로 접을 때 최댓값을 쓰므로 그 조각이 문단 점수를 깎지는 않습니다. 잃은 몫은 인용절을 둘로 나눠 각 조각이 질의와 덜 닮게 된 자리에서 나왔다고 보는 것이 자연스럽지만, 그 해석은 질의별로 갈라 확인하지 않았습니다.

## 영어 초록

### 놓친 경계

영어 scifact에서 kiwipiepy는 초록당 9.60문장을 만들어 정규식(10.81)·punkt(10.63)보다 적었습니다. 손 판정이 그 까닭을 보여 줍니다. 경계 751개 가운데 kiwipiepy가 51개(6.8%)를 놓쳤고, 잘못 넣은 경계는 0개였습니다. 놓친 경계는 바로 앞 낱말이 대문자 둘 이상이나 숫자를 지닌 꼴(「NCPs.」·「KSHV.」·「2017.」·「IVF.」)이 65%였는데, 셋이 다 자른 경계에서는 그 비율이 9%였습니다. 한국어 형태소 분석기가 영어 약어나 숫자로 끝나는 문장에서 마침표를 문장 끝으로 덜 읽는 것으로 보입니다.

그 차이가 검색에 그대로 남았습니다. 정규식과 punkt가 kiwipiepy보다 R@1 +2.08%p [+0.67, +3.83]로 둘 다 구간이 0 위에 섰고, R@5는 punkt만 +1.07%p [+0.13, +2.33]로 0 위였습니다. 정규식과 punkt의 R@1은 0.6888로 같았습니다. 두 문장이 한 덩어리로 묶이면 그 조각의 벡터가 두 문장의 평균 쪽으로 끌려 질의와 덜 닮게 되고, 문장 단위로 쪼갠 이득의 일부가 그만큼 사라집니다.

### 잘못 넣은 경계

정규식은 반대로 놓친 경계가 1개(0.1%)뿐이고 잘못 넣은 경계가 15개(2.0%)였습니다. 그중 열은 「E. coli」·「M. smegmatis」·「C. elegans」처럼 종명 약어 뒤, 「vs.」·「U.S.」·「Inc.」 뒤, 닫는 따옴표만 남긴 자리였습니다. punkt는 그 가운데 다섯(「i.e.」·「e.g.」·「viz.」·「P.R.」·「(ref. ).」)에서만 같이 틀렸고, 경계 둘을 놓쳤습니다(「…inherit the MR.」·「…downstream of vitamin C.」 — 끝 낱말을 약어로 읽었습니다).

잘못 넣은 경계는 검색을 깎지 않았습니다. 정규식이 punkt보다 세 배 많이 잘못 잘랐는데 R@1은 0.6888로 같았고 R@5만 0.0034 낮았습니다. 「E.」 같은 짧은 조각이 따로 서도 그 벡터가 질의와 가장 닮은 조각이 될 일이 드물고, 문단으로 접을 때 최댓값만 남으니 아무 일도 안 일어납니다. 남은 쪽 조각(「coli ClpXP degradation machine …」)도 원래 문장의 대부분을 지니고 있습니다.

### 크기 비교

이 1,000편 코퍼스에서 문장 단위가 문단보다 사는 R@1은 분리기에 따라 갈렸습니다. kiwipiepy는 −0.19%p [−4.28, +3.75]로 문단과 거의 같았고, 정규식·punkt는 +1.89%p [−2.44, +6.17]였습니다. 질의가 300개라 셋 다 구간이 0을 품어 문장 단위의 이득 자체를 판정하지는 못합니다. 그래도 크기를 견주면 분리기 사이의 차이(2.08%p, 구간이 0 위)가 문장 단위와 문단 사이의 점추정 차이만큼 컸습니다. 한국어에서 분리기 몫이 문장 단위 이득의 5% 남짓에 그쳤던 것과 정반대입니다.

## 꺾이는 지점

### 판정

계획은 「분리기 사이의 검색 차이가 짝지은 구간 안이면 분리기는 고를 이유가 아니다」 쪽으로도 결론을 열어 두라고 했습니다. 한 줄로 적으면 이렇습니다. 경계를 잘못 넣는 오류는 문단 절반에 걸쳐도(kss fast) R@5 0.21%p, 초록 경계의 2.0%여도(정규식) 0이었고, 경계를 놓치는 오류는 6.8%에서 R@1 2.08%p였습니다. 여기까지가 공짜이고 여기서부터 손해인 축은 오류의 양이 아니라 방향이었습니다.

그래서 고르는 규칙은 이렇게 섭니다. 한국어 문단에서는 kiwipiepy·정규식·kss punct 가운데 무엇을 써도 검색 점수로는 구별되지 않으니, 속도와 설치 비용으로 고르면 됩니다(960문단을 정규식 0.0초, kss fast 4.6초, kiwipiepy 7.5초, kss punct 9.1초에 갈랐습니다). 영어 문서에 한국어 형태소 분석기의 분리기를 그대로 걸지 않습니다. 이 코퍼스에서는 약어를 모르는 정규식도 kiwipiepy보다 나았습니다.

### 문장 단위 색인 재검토

문장 단위 색인 글의 scifact 결과는 kiwipiepy로 가른 것이었습니다. 그 글의 코퍼스는 전체 5,183편이고 이 글은 1,000편이라 값을 바로 옮길 수는 없지만, 같은 분리기가 이 글의 1,000편에서 경계 6.8%를 놓쳐 R@1을 2.08%p 잃었으므로 그 글의 scifact 문장 단위 이득은 덜 잡혔을 가능성이 큽니다. KorQuAD 쪽 결과(R@1 +7.03%p)는 분리기를 바꿔도 6.67~7.03%p로 남아 그대로 섭니다.

## 한계와 측정 환경

### 한계

- 손 판정은 영어 초록 100편, 다툰 경계 66개에 한 사람이 내렸습니다. 셋이 다 자른 700개는 맞는 것으로 봤고 그중 40개만 확인했으며, 셋이 다 놓친 경계는 이 방법으로는 보이지 않습니다. 놓친 비율은 그만큼 낮게 잡혔을 수 있습니다.
- 한국어의 경계 오류율은 다시 세지 않고 문장 분리기 글의 값을 인용했습니다. 이 글이 KorQuAD에서 잰 것은 분리기 사이의 문장 열 차이와 검색 점수뿐입니다.
- scifact는 1,000편·질의 300개라 문장 단위와 문단 사이의 차이는 판정하지 못했습니다. 분리기 사이의 R@1 차이 2.08%p는 구간이 0 위에 섰지만 아래쪽 끝이 0.67%p라 크기는 넓게 읽어야 합니다.
- 모델은 코퍼스마다 하나입니다. MiniLM의 256토큰 창, e5의 512토큰 창 안에서 문장 하나는 대부분 잘리지 않으므로 분리기 차이가 창 때문에 생기지는 않았지만, 다른 모델에서 묶인 문장의 손해가 같은 크기라는 보장은 없습니다.
- 검색에서 잰 것은 문단으로 접은 R@1·R@5뿐입니다. 1위 조각을 그대로 생성 모델에 넘기는 쓰임에서는 잘린 인용절이나 「coli …」로 시작하는 조각이 답의 질에 다른 몫을 남길 수 있고, 그것은 재지 않았습니다.
- kss mecab·pecab, spaCy 같은 다른 영어 분리기는 넣지 않았습니다.

### 측정 환경

| 항목 | 값 |
|---|---|
| OS | Linux 6.18.44 x86_64 (컨테이너) |
| CPU | Intel Xeon @ 2.30GHz, 4 vCPU, `torch.set_num_threads(4)` |
| Python | 3.13.18 |
| 패키지 | torch 2.15.0, sentence-transformers 6.3.0, transformers 5.27.0, datasets 5.2.0, numpy 2.5.5, kiwipiepy 0.25.1, kss 6.0.6, nltk 3.10.4 (`punkt_tab`) |
| 모델 | `intfloat/multilingual-e5-small` (`614241f6`), `sentence-transformers/all-MiniLM-L6-v2` (`1110a243`) |
| 데이터 | `KorQuAD/squad_kor_v1` (`01aad238`), `BeIR/scifact` (`b3b53356`), `BeIR/scifact-qrels` (`2938d17d`) test |
| 실행 시간 | KorQuAD 2분 39초, scifact 1분 4초, 손 판정 집계 5초 |
| 측정일 | 2026-12-08 |

`download.pytorch.org`의 CPU 휠이 이 컨테이너의 프록시에서 막혀 torch는 PyPI 기본 휠로 깔았고, GPU 없이 CPU로만 돌았습니다. `nltk.download`는 프록시를 거치는 내려받기를 기본으로 막아 `NLTK_ALLOW_PROXIED_URLOPEN=1`을 주었습니다.

발행 전 자기검사로 가상환경을 새로 만들어 위의 `pip install` 줄로 다시 깔고, 이 글에서 그대로 떼어 낸 스크립트 둘을 위의 명령대로 다시 돌렸습니다. 손 판정 집계는 글자 그대로 같았고, 검색 측정은 시간 값(인코딩·분리·경과 초)만 1~2초씩 달랐을 뿐 문장 수·R@1·R@5·구간은 모두 같았습니다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [뜻만 같은 중복을 임베딩 유사도로 거를 때: 뉴스에서는 같은 발표 쌍보다 다른 발표 쌍이 더 닮았고, 문장을 섞은 사본은 MinHash가 더 잘 갈랐다](/articles/lab-paraphrase-duplicates)

**다음 글:** [질의가 문단을 안 닮은 한국어 코퍼스: BM25와 임베딩의 순위가 뒤집혔고, 둘을 합쳐도 임베딩 하나를 넘지 못했다](/articles/lab-low-overlap-korean-queries)
