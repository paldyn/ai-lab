---
title: "낱말 몇 개만 NFD로 풀렸을 때: 어절 5%부터 R@1이 구간 밖으로 떨어졌고, 바이트 BPE 모델은 토크나이저가 NFC로 되돌려 하나도 안 잃었다"
description: "KorQuAD 문단 960개의 어절을 1·5·20·50% 비율로 NFD로 풀고 NFC 질의 5,774개로 dense·형태소 BM25의 R@1을 시드 셋으로 쟀다. 5%에서 둘 다 1.3~1.4%p를 잃어 세 시드 모두 구간 밖이었고, 50%에서는 18~21%p였다. 바이트 BPE인 Qwen3-Embedding은 토크나이저의 NFC 정규화기 덕에 토큰 id가 그대로였다."
author: "PALDYN Team"
pubDate: "2026-12-02"
category: "lab-notes"
level: "중급"
tags: ["유니코드", "정규화", "NFD", "토크나이저", "BM25", "임베딩검색", "KorQuAD"]
featured: false
draft: false
---

[지난 글](/articles/lab-rerank-confidence-signals)은 재순위를 걸 질의를 고르는 기준을 견줬습니다. 이번에는 다시 글자로 내려가, [같은 한글이 다른 바이트일 때](/articles/lab-unicode-normalization-korean)가 남긴 물음 둘을 잽니다.

그 글은 NFD를 문단 통째로 넣었습니다. 완성형 음절을 조합용 자모로 풀어 적는 NFD가 질의와 어긋나면 dense·형태소 BM25·문자 2-gram BM25 셋 다 R@1의 8할 안팎을 잃었습니다. 그런데 실제로 풀린 한글이 들어오는 길은 대개 그보다 좁습니다. macOS에서 만든 파일 이름이 본문에 인용되거나, 한 문서 안에서 일부 조각만 다른 경로로 붙어 들어오는 식입니다. 그래서 첫 물음은 한 문단 안의 일부 낱말만 NFD일 때 섞인 비율에 따라 얼마를 잃는가입니다. 둘째 물음은 그 글의 dense 모델이 SentencePiece 토크나이저 하나였다는 데서 옵니다. 바이트 단위로 쪼개는 토크나이저를 쓰는 모델은 다르게 무너지는가입니다.

결과를 먼저 적습니다. 어절 5%만 NFD로 풀어도 dense와 형태소 BM25 모두 R@1을 1.33·1.44%p 잃었고, 시드 셋 모두에서 구간이 0 아래였습니다. 1%에서는 시드에 따라 갈렸습니다. 20%까지는 비율에 거의 비례해 5.3~5.5%p였고, 50%에서는 그보다 빠르게 커져 18~21%p였습니다. 바이트 BPE 모델인 `Qwen/Qwen3-Embedding-0.6B`는 하나도 안 잃었습니다 — 토크나이저가 입력을 NFC로 먼저 되돌려 토큰 id가 NFC 문단과 똑같았습니다. 그 정규화를 떼어 내면 20%에서 9.10%p를 잃어, 무너지는 크기를 가른 것은 토크나이저의 쪼개는 방식이 아니라 앞단의 정규화였습니다.

NFC·NFD가 무엇인지와 문단 통째의 값은 정규화 글이 맡습니다. 토크나이저 방식은 [BPE](/articles/tokenizer-bpe)와 [SentencePiece](/articles/tokenizer-sentencepiece)가, 형태소 분석은 [한국어 처리](/articles/nlp-korean-processing)가 맡습니다. 여기서는 섞는 비율과 토크나이저 하나씩만 흔듭니다.

## 실험 설계

### 섞는 규칙

코퍼스는 [CPU 검색 실험대](/articles/lab-retrieval-testbed)의 KorQuAD 검증 분할 문단 960개와 질의 5,774개입니다. 질의는 원문 그대로 NFC로 두고 문단만 바꿉니다.

바꾸는 단위는 **어절**, 곧 띄어쓰기로 갈린 덩어리입니다. 한글 음절이 하나라도 든 어절마다 확률 p로 동전을 던져 앞면이면 그 어절 전체를 NFD로 풉니다. 공백과 한글이 없는 어절(숫자·영문)은 그대로 둡니다. p는 계획대로 1·5·20·50%이고, 어느 어절이 풀리는지는 시드 0·1·2 셋으로 바꿔 흔들림을 봅니다. 문단 통째(100%)는 다시 재지 않고 정규화 글의 값을 끌어옵니다.

판정은 모든 문단이 NFC인 기준선과의 R@1 차이를 질의마다 짝지어 1,000번 되뽑는 부트스트랩 95% 구간으로 하고, 시드마다 따로 냅니다. 꺾이는 지점은 계획이 잡은 「R@1이 NFC 기준에서 짝지은 구간 밖으로 떨어지는 가장 작은 비율」이고, 시드 셋이 모두 구간 밖일 때만 떨어졌다고 칩니다.

### 검색기와 토크나이저

검색기는 둘입니다. dense는 정규화 글과 같은 `intfloat/multilingual-e5-small`(접두사 `query: `·`passage: `, 최대 512토큰)이고, 형태소 BM25는 kiwipiepy 형태소 표면형을 `bm25s` 기본값으로 색인합니다. 문자 2-gram BM25는 계획에 없어 뺐습니다.

나란히 둘 모델은 계획이 「게이트 없이 받히고 한국어를 받는 바이트 BPE 임베딩 모델 가운데 5분 안에 960문단을 인코딩하는 것」을 고르라고 했습니다. **바이트 BPE**는 글자를 UTF-8 바이트로 먼저 바꾼 뒤 자주 붙어 나오는 바이트 쌍을 합쳐 어휘를 만드는 방식이라, 어떤 글자든 모르는 토큰(UNK) 없이 받습니다. 후보로 찾은 것은 Qwen3 토크나이저를 쓰는 `Qwen/Qwen3-Embedding-0.6B`(Apache-2.0, 게이트 없음) 하나였습니다. 이 컨테이너에서 960문단을 512토큰으로 인코딩하는 데 4분 가까이 걸려(따로 잰 예비 측정에서 32문단에 7.9초), 최대 길이를 256토큰으로 줄이고 질의도 시드 0으로 뽑은 1,000개로 줄였습니다. 그래서 이 모델은 20% 한 칸만 잽니다.

토크나이저에는 쪼개기 전에 문자열을 손보는 단계가 있는데, 여기서는 그 단계를 **정규화기**라 부르겠습니다. Qwen3 토크나이저의 정규화기는 NFC 하나이고, e5의 정규화기는 SentencePiece가 미리 컴파일해 둔 문자 대응표(`Precompiled`)입니다. 두 모델의 차이가 쪼개는 방식에서 오는지 정규화기에서 오는지를 가르려고, Qwen3에서 정규화기를 떼어 낸 판(순수 바이트 BPE)을 하나 더 둡니다.

## 재현과 출력

### 토큰

```bash
pip install torch sentence-transformers datasets numpy bm25s kiwipiepy
```

리눅스에서 CUDA 의존까지 받고 싶지 않으면 torch를 `--index-url https://download.pytorch.org/whl/cpu`로 먼저 깝니다. 이 컨테이너에서는 그 주소가 프록시에서 막혀(403) PyPI 기본 휠을 깔고 CPU로만 돌렸습니다.

```python
import re, unicodedata as ud, numpy as np
from datasets import load_dataset
from transformers import AutoTokenizer
from tokenizers import normalizers
val = load_dataset("KorQuAD/squad_kor_v1")["validation"]; paras = sorted({r["context"] for r in val})
def mix(xs, p, seed):  # 어절마다 확률 p로 NFD로 푼다 (한글 음절이 든 어절만, 공백은 그대로)
    rng = np.random.default_rng(seed); HG = re.compile("[가-힣]")
    return ["".join(ud.normalize("NFD", w) if HG.search(w) and rng.random() < p else w for w in re.split(r"(\s+)", x)) for x in xs]
e5 = AutoTokenizer.from_pretrained("intfloat/multilingual-e5-small")
qw = AutoTokenizer.from_pretrained("Qwen/Qwen3-Embedding-0.6B")
print("Qwen3 normalizer as shipped:", qw.backend_tokenizer.normalizer.__class__.__name__)
qraw = AutoTokenizer.from_pretrained("Qwen/Qwen3-Embedding-0.6B"); qraw.backend_tokenizer.normalizer = normalizers.Sequence([])
TK = {"e5 SentencePiece": e5, "Qwen3 byte-BPE": qw, "Qwen3 no-normalizer": qraw}
ids = lambda t, xs: t(xs, add_special_tokens=False)["input_ids"]
base = {k: ids(t, paras) for k, t in TK.items()}
print("NFC tokens: " + "  ".join(f"{k} {sum(map(len, v)):,}" for k, v in base.items()))
print("columns per tokenizer: tokens vs NFC (x) / share of paragraphs with ids identical to NFC")
print(f"{'p':>5}{'words NFD':>10}{'paras touched':>14}" + "".join(f"{k:>22}" for k in TK))
for p in (0.01, 0.05, 0.2, 0.5, 1.0):
    m = mix(paras, p, 0); words = [w for x in m for w in x.split()]
    nfd = np.mean([w != ud.normalize("NFC", w) for w in words]); touched = np.mean([a != b for a, b in zip(m, paras)])
    row = ""
    for k, t in TK.items():
        b = ids(t, m); row += f"{sum(map(len, b)) / sum(map(len, base[k])):>14.3f} / {np.mean([x == y for x, y in zip(b, base[k])]):.3f}"
    print(f"{p:>5}{nfd:>10.4f}{touched:>14.4f}{row}")
w = "대통령은"; print("e.g.", w, "| e5 NFD:", e5.tokenize(ud.normalize("NFD", w)), "| Qwen3 no-norm NFD:", len(qraw.tokenize(ud.normalize("NFD", w))), "tokens vs NFC", len(qraw.tokenize(w)))
n = e5.backend_tokenizer.normalizer; x = ud.normalize("NFD", "한국")
print(f"e5 normalizer {type(n).__name__}: NFD '한국' {len(x)} chars -> {len(n.normalize_str(x))} chars | 'ｱ①' -> {n.normalize_str('ｱ①')!r}")
```

```bash
python3 nfd_tok.py
```

열은 토크나이저마다 둘입니다. 앞은 NFC 문단 대비 토큰 수의 배수, 뒤는 토큰 id가 NFC 문단과 똑같은 문단의 비율입니다. `words NFD`는 실제로 풀린 어절의 비율, `paras touched`는 풀린 어절이 하나라도 든 문단의 비율입니다.

```
Qwen3 normalizer as shipped: NFC
NFC tokens: e5 SentencePiece 292,682  Qwen3 byte-BPE 374,944  Qwen3 no-normalizer 374,944
columns per tokenizer: tokens vs NFC (x) / share of paragraphs with ids identical to NFC
    p words NFD paras touched      e5 SentencePiece        Qwen3 byte-BPE   Qwen3 no-normalizer
 0.01    0.0097        0.6562         1.023 / 0.344         1.000 / 1.000         1.020 / 0.344
 0.05    0.0490        0.9906         1.118 / 0.009         1.000 / 1.000         1.100 / 0.009
  0.2    0.1966        1.0000         1.474 / 0.000         1.000 / 1.000         1.402 / 0.000
  0.5    0.4905        1.0000         2.183 / 0.000         1.000 / 1.000         2.002 / 0.000
  1.0    0.9775        1.0000         3.361 / 0.000         1.000 / 1.000         3.000 / 0.000
e.g. 대통령은 | e5 NFD: ['▁', 'ᄃ', 'ᅢ', 'ᄐ', 'ᅩ', 'ᆼ', 'ᄅ', 'ᅧᆼ', 'ᄋ', 'ᅳ', 'ᆫ'] | Qwen3 no-norm NFD: 11 tokens vs NFC 4
e5 normalizer Precompiled: NFD '한국' 6 chars -> 6 chars | 'ｱ①' -> 'ア1'
```

### 검색

시드마다 한 번씩 돕니다. NFC 기준 벡터는 첫 실행이 만들어 `nfc_e5.npz`에 두고 다음 시드가 다시 읽습니다. 섞은 문단 가운데 토큰 id가 NFC와 같은 것은 다시 인코딩하지 않습니다 — 입력 id가 같으면 벡터도 같습니다. `re-encoded`가 실제로 다시 인코딩한 문단 수이고, `trunc>512`는 특수 토큰까지 512를 넘어 뒤가 잘리는 문단의 비율입니다.

```python
import os, re, sys, time, unicodedata as ud, numpy as np, torch, bm25s
from datasets import load_dataset
from kiwipiepy import Kiwi
from sentence_transformers import SentenceTransformer
torch.set_num_threads(4); t0, SEED, kiwi = time.perf_counter(), int(sys.argv[1]), Kiwi()
val = load_dataset("KorQuAD/squad_kor_v1")["validation"]
paras, qs = sorted({r["context"] for r in val}), [r["question"] for r in val]
gold = np.array([{p: i for i, p in enumerate(paras)}[r["context"]] for r in val])
def mix(xs, p, seed):  # 어절마다 확률 p로 NFD로 푼다 (한글 음절이 든 어절만, 공백은 그대로)
    rng = np.random.default_rng(seed); HG = re.compile("[가-힣]")
    return ["".join(ud.normalize("NFD", w) if HG.search(w) and rng.random() < p else w for w in re.split(r"(\s+)", x)) for x in xs]
model = SentenceTransformer("intfloat/multilingual-e5-small"); tk = model.tokenizer
enc = lambda xs: model.encode(xs, batch_size=32, normalize_embeddings=True, show_progress_bar=False)
if not os.path.exists("nfc_e5.npz"):  # NFC 기준 벡터는 한 번만 만들어 시드끼리 같이 쓴다
    np.savez("nfc_e5.npz", q=enc(["query: " + q for q in qs]), d=enc(["passage: " + p for p in paras]))
Q, D0 = np.load("nfc_e5.npz")["q"], np.load("nfc_e5.npz")["d"]; d_ids = tk(["passage: " + p for p in paras])["input_ids"]
kq = [[m.form for m in s] for s in kiwi.tokenize(qs)]
def kiwi_top1(docs):
    dt = [[m.form for m in s] for s in kiwi.tokenize(docs)]; vocab = {w: i for i, w in enumerate(sorted({w for d in dt for w in d}))}
    idx = bm25s.BM25(); idx.index(bm25s.tokenization.Tokenized([[vocab[w] for w in d] for d in dt], vocab), show_progress=False)
    qt = [[vocab[w] for w in t if w in vocab] for t in kq]; live = [i for i, t in enumerate(qt) if t]; out = np.full(len(qs), -1)
    out[live] = idx.retrieve(bm25s.tokenization.Tokenized([qt[i] for i in live], vocab), k=1, show_progress=False)[0][:, 0]; return out
H = {"0|dense": np.argmax(Q @ D0.T, 1) == gold, "0|kiwi": kiwi_top1(paras) == gold}
print(f"seed {SEED}  p=0     trunc>512 {np.mean([len(x) > 512 for x in d_ids]):.3f}  dense@1 {H['0|dense'].mean():.4f}  kiwi@1 {H['0|kiwi'].mean():.4f}")
for p in (0.01, 0.05, 0.2, 0.5):
    m = mix(paras, p, SEED); ids = tk(["passage: " + x for x in m])["input_ids"]
    diff = [i for i in range(len(m)) if ids[i] != d_ids[i]]; D = D0.copy()
    if diff: D[diff] = enc(["passage: " + m[i] for i in diff])  # 토큰 id가 같은 문단은 벡터도 같다
    H[f"{p}|dense"], H[f"{p}|kiwi"] = np.argmax(Q @ D.T, 1) == gold, kiwi_top1(m) == gold
    print(f"seed {SEED}  p={p:<5} re-encoded {len(diff):>3}  trunc>512 {np.mean([len(x) > 512 for x in ids]):.3f}"
          f"  dense@1 {H[f'{p}|dense'].mean():.4f}  kiwi@1 {H[f'{p}|kiwi'].mean():.4f}  {time.perf_counter() - t0:.0f}s")
np.savez(f"nfd_hits_{SEED}.npz", **H)
```

```bash
python3 nfd_search.py 0
python3 nfd_search.py 1
python3 nfd_search.py 2
```

```
seed 0  p=0     trunc>512 0.055  dense@1 0.7785  kiwi@1 0.8890
seed 0  p=0.01  re-encoded 630  trunc>512 0.059  dense@1 0.7783  kiwi@1 0.8834  130s
seed 0  p=0.05  re-encoded 951  trunc>512 0.076  dense@1 0.7700  kiwi@1 0.8710  189s
seed 0  p=0.2   re-encoded 960  trunc>512 0.235  dense@1 0.7255  kiwi@1 0.8367  265s
seed 0  p=0.5   re-encoded 960  trunc>512 0.692  dense@1 0.5618  kiwi@1 0.6966  349s
seed 1  p=0     trunc>512 0.055  dense@1 0.7785  kiwi@1 0.8890
seed 1  p=0.01  re-encoded 628  trunc>512 0.060  dense@1 0.7743  kiwi@1 0.8855  50s
seed 1  p=0.05  re-encoded 951  trunc>512 0.079  dense@1 0.7619  kiwi@1 0.8753  107s
seed 1  p=0.2   re-encoded 960  trunc>512 0.231  dense@1 0.7250  kiwi@1 0.8349  178s
seed 1  p=0.5   re-encoded 960  trunc>512 0.695  dense@1 0.5682  kiwi@1 0.7144  261s
seed 2  p=0     trunc>512 0.055  dense@1 0.7785  kiwi@1 0.8890
seed 2  p=0.01  re-encoded 619  trunc>512 0.060  dense@1 0.7724  kiwi@1 0.8892  48s
seed 2  p=0.05  re-encoded 951  trunc>512 0.083  dense@1 0.7636  kiwi@1 0.8776  107s
seed 2  p=0.2   re-encoded 960  trunc>512 0.227  dense@1 0.7206  kiwi@1 0.8365  187s
seed 2  p=0.5   re-encoded 960  trunc>512 0.692  dense@1 0.5620  kiwi@1 0.7163  270s
```

맨 위 p=0 줄이 기준선 확인입니다. dense 0.7785와 형태소 BM25 0.8890은 정규화 글의 NFC·NFC 값과 넷째 자리까지 같습니다.

### 판정

```python
import numpy as np
Z = [np.load(f"nfd_hits_{s}.npz") for s in (0, 1, 2)]; n = len(Z[0]["0|dense"])
BS = np.random.default_rng(0).integers(0, n, (1000, n))
print(f"R@1 change vs all-NFC paragraphs (queries stay NFC), n={n}, paired bootstrap 1000 per seed")
for r in ("dense", "kiwi"):
    print(f"{r}: base {Z[0]['0|' + r].mean():.4f}")
    first = None
    for p in ("0.01", "0.05", "0.2", "0.5"):
        cells, out = [], True
        for z in Z:
            d = z[f"{p}|{r}"].astype(float) - z[f"0|{r}"]; lo, hi = np.percentile(d[BS].mean(1), [2.5, 97.5])
            cells.append(f"{d.mean() * 100:+6.2f} [{lo * 100:+6.2f}, {hi * 100:+6.2f}]"); out &= hi < 0
        means = [(z[f"{p}|{r}"].mean() - z[f"0|{r}"].mean()) * 100 for z in Z]
        print(f"  p={p:<5} " + " | ".join(cells) + f"  mean {np.mean(means):+6.2f}%p spread {max(means) - min(means):.2f}%p")
        first = first or (p if out else None)
    print(f"  smallest p with CI below 0 in all three seeds: {first}")
```

```bash
python3 nfd_stats.py
```

```
R@1 change vs all-NFC paragraphs (queries stay NFC), n=5774, paired bootstrap 1000 per seed
dense: base 0.7785
  p=0.01   -0.02 [ -0.47,  +0.48] |  -0.42 [ -0.88,  +0.02] |  -0.61 [ -1.07,  -0.10]  mean  -0.35%p spread 0.59%p
  p=0.05   -0.85 [ -1.61,  -0.07] |  -1.66 [ -2.39,  -0.92] |  -1.49 [ -2.20,  -0.74]  mean  -1.33%p spread 0.81%p
  p=0.2    -5.30 [ -6.18,  -4.33] |  -5.35 [ -6.32,  -4.38] |  -5.78 [ -6.75,  -4.80]  mean  -5.48%p spread 0.48%p
  p=0.5   -21.67 [-23.02, -20.35] | -21.03 [-22.36, -19.74] | -21.65 [-23.02, -20.45]  mean -21.45%p spread 0.64%p
  smallest p with CI below 0 in all three seeds: 0.05
kiwi: base 0.8890
  p=0.01   -0.55 [ -0.81,  -0.29] |  -0.35 [ -0.57,  -0.14] |  +0.02 [ -0.19,  +0.24]  mean  -0.29%p spread 0.57%p
  p=0.05   -1.80 [ -2.25,  -1.35] |  -1.37 [ -1.82,  -0.93] |  -1.14 [ -1.54,  -0.73]  mean  -1.44%p spread 0.66%p
  p=0.2    -5.23 [ -5.98,  -4.43] |  -5.40 [ -6.10,  -4.71] |  -5.25 [ -5.96,  -4.47]  mean  -5.29%p spread 0.17%p
  p=0.5   -19.24 [-20.40, -18.12] | -17.46 [-18.55, -16.30] | -17.27 [-18.32, -16.14]  mean -17.99%p spread 1.97%p
  smallest p with CI below 0 in all three seeds: 0.05
```

칸 셋은 시드 0·1·2의 「차이 [구간]」(%p)이고, 끝의 `mean`은 세 시드 평균, `spread`는 가장 큰 시드와 가장 작은 시드의 차입니다.

### 바이트 BPE

```python
import re, time, unicodedata as ud, numpy as np, torch
from datasets import load_dataset
from sentence_transformers import SentenceTransformer
from tokenizers import normalizers
torch.set_num_threads(4); t0 = time.perf_counter()
val = load_dataset("KorQuAD/squad_kor_v1")["validation"]; paras = sorted({r["context"] for r in val})
pick = np.sort(np.random.default_rng(0).choice(len(val), 1000, replace=False))  # 시간 때문에 질의 1,000개
qs = [val[int(i)]["question"] for i in pick]; gold = np.array([{p: i for i, p in enumerate(paras)}[val[int(i)]["context"]] for i in pick])
def mix(xs, p, seed):  # nfd_search.py와 같은 규칙·같은 시드
    rng = np.random.default_rng(seed); HG = re.compile("[가-힣]")
    return ["".join(ud.normalize("NFD", w) if HG.search(w) and rng.random() < p else w for w in re.split(r"(\s+)", x)) for x in xs]
m = SentenceTransformer("Qwen/Qwen3-Embedding-0.6B"); m.max_seq_length = 256; tk = m.tokenizer
enc = lambda xs, **kw: m.encode(xs, batch_size=8, normalize_embeddings=True, show_progress_bar=False, **kw)
Q = enc(qs, prompt_name="query"); D0 = enc(paras); M = mix(paras, 0.2, 0)
hit = {"NFC": np.argmax(Q @ D0.T, 1) == gold}
print(f"Qwen3 dtype {m[0].auto_model.dtype} max_seq 256  NFC R@1 {hit['NFC'].mean():.4f}  {time.perf_counter() - t0:.0f}s")
same = np.mean([a == b for a, b in zip(tk(M)["input_ids"], tk(paras)["input_ids"])])
print(f"p=0.2 shipped tokenizer (normalizer {tk.backend_tokenizer.normalizer.__class__.__name__}): ids identical to NFC {same:.4f} -> vectors identical")
tk.backend_tokenizer.normalizer = normalizers.Sequence([])  # NFC 정규화를 떼어 낸 순수 바이트 BPE
D = enc(M)
hit["raw"] = np.argmax(Q @ D.T, 1) == gold
print(f"p=0.2 normalizer removed: R@1 {hit['raw'].mean():.4f}  trunc>256 {np.mean([len(x) > 256 for x in tk(M)['input_ids']]):.3f}"
      f" (NFC {np.mean([len(x) > 256 for x in tk(paras)['input_ids']]):.3f})  {time.perf_counter() - t0:.0f}s")
e5 = np.load("nfd_hits_0.npz"); BS = np.random.default_rng(0).integers(0, 1000, (1000, 1000))
for name, a, b in (("Qwen3 raw byte-BPE", hit["raw"], hit["NFC"]), ("e5 SentencePiece", e5["0.2|dense"][pick], e5["0|dense"][pick])):
    d = a.astype(float) - b; lo, hi = np.percentile(d[BS].mean(1), [2.5, 97.5])
    print(f"  {name:<19} p=0.2 vs NFC on the same 1000 queries: {b.mean():.4f} -> {a.mean():.4f}  {d.mean() * 100:+.2f}%p [{lo * 100:+.2f}, {hi * 100:+.2f}]")
```

```bash
python3 nfd_qwen.py
```

```
Qwen3 dtype torch.bfloat16 max_seq 256  NFC R@1 0.6380  179s
p=0.2 shipped tokenizer (normalizer NFC): ids identical to NFC 1.0000 -> vectors identical
p=0.2 normalizer removed: R@1 0.5470  trunc>256 0.995 (NFC 0.934)  306s
  Qwen3 raw byte-BPE  p=0.2 vs NFC on the same 1000 queries: 0.6380 -> 0.5470  -9.10%p [-11.60, -6.50]
  e5 SentencePiece    p=0.2 vs NFC on the same 1000 queries: 0.7530 -> 0.6860  -6.70%p [-9.40, -4.00]
```

마지막 두 줄은 같은 질의 1,000개 위에서 Qwen3 순수 바이트 BPE와 e5를 나란히 놓은 것입니다. e5 줄은 `nfd_search.py 0`이 저장한 결과를 그 1,000개로 잘라 다시 셌습니다.

## 섞인 비율

### 1%와 5%

1%는 어절 백 개에 하나꼴입니다(`words NFD` 0.0097). 문단이 평균 백 어절 남짓이라 그래도 문단의 65.6%가 풀린 어절을 하나 이상 품었고, e5에서는 그 문단들의 토큰 id가 전부 달라졌습니다(id가 그대로인 문단 34.4%). 그런데 R@1은 시드를 따라 갈렸습니다. dense는 시드 0이 −0.02%p [−0.47, +0.48]로 0을 품고 시드 2가 −0.61%p [−1.07, −0.10]으로 0 아래였으며, 형태소 BM25도 시드 0·1은 0 아래, 시드 2는 +0.02%p였습니다. 풀린 어절이 어느 질의의 실마리였는지에 따라 손해가 나기도 하고 안 나기도 하는 크기입니다.

5%에서는 갈림이 사라졌습니다. dense가 −0.85·−1.66·−1.49%p(평균 −1.33), 형태소 BM25가 −1.80·−1.37·−1.14%p(평균 −1.44)로 여섯 구간이 모두 0 아래에 섭니다. 문단의 99.1%가 풀린 어절을 품고, 정답 문단에서 질의와 겹치는 낱말 하나가 풀릴 확률이 시드와 상관없이 무시 못 할 크기가 된 자리입니다.

### 20%와 50%

20%에서 dense −5.48%p, 형태소 BM25 −5.29%p이고, 50%에서 −21.45%p, −17.99%p입니다. 20%까지는 손해가 비율에 거의 비례합니다. 1%에서 5%로 다섯 배가 될 때 손해는 네다섯 배, 5%에서 20%로 네 배가 될 때 3.7~4.1배입니다. 그 위에서 모양이 바뀝니다. 20%에서 50%로 2.5배가 될 때 손해는 3.4~3.9배입니다. 정규화 글의 문단 통째 NFD(질의 NFC·문서 NFD)는 dense 0.0665, 형태소 BM25 0.0830으로 기준선에서 71.2·80.6%p를 잃었으니, 50%에서 100% 사이에서 손해가 다시 세 배 넘게 뜁니다.

해석은 이렇습니다. 질의 하나는 정답 문단과 낱말 여럿이 겹치고, 그중 몇 개만 남아 있어도 정답을 찾습니다. 풀리는 어절이 적을 때는 손해가 「실마리 낱말이 하필 풀린 질의」의 수만큼, 곧 비율에 비례해 납니다. 많아지면 한 질의에서 겹친 낱말 여럿이 함께 풀려 버틸 낱말이 한꺼번에 사라집니다. 질의마다 겹친 낱말이 몇 개 풀렸는지를 따로 세지는 않았으므로, 이 그림은 곡선의 모양에서 읽은 추론입니다.

dense에는 원인이 하나 더 있습니다. 풀린 어절은 e5 토큰을 3.36배로 늘리므로 문단이 512토큰을 넘어 뒤가 잘립니다. 잘리는 문단이 기준선 5.5%에서 20%일 때 23% 안팎, 50%일 때 69% 안팎으로 늘었습니다. 다만 잘림이 없는 형태소 BM25도 50%에서 18%p를 잃었으므로, 손해의 대부분은 잘림이 아니라 글자가 맞지 않는 데서 옵니다.

### 두 검색기

문단 통째일 때는 두 검색기의 모양이 달랐습니다. 정규화 글에서 양쪽을 다 NFD로 맞추면 형태소 BM25는 14%p만 잃고 dense는 69.57%p를 잃었습니다. 일부만 섞이고 질의가 NFC인 이번 조건에서는 둘이 거의 같은 크기로 잃었습니다. 20%에서 −5.48 대 −5.29%p, 5%에서 −1.33 대 −1.44%p입니다. 50%에서는 dense가 3.5%p 더 잃었는데 위의 잘림이 그 차이의 후보입니다.

시드 사이 흔들림은 대부분 1%p 안이었습니다(`spread` 0.17~0.81%p). 형태소 BM25의 50%만 1.97%p로 컸는데, 시드 0 하나가 −19.24%p로 나머지 둘(−17.46·−17.27%p)과 떨어져 있습니다.

## 토크나이저 방식

### 내장 정규화

계획이 물은 「무너지는 크기가 토크나이저 방식을 따라 갈리는가」에 대한 답은 바이트 BPE 쪽에서 먼저 정해졌습니다. Qwen3 토크나이저는 정규화기가 NFC라, 섞은 문단을 쪼개기 전에 자모를 다시 완성형으로 모읍니다. 그래서 1%부터 문단 통째까지 모든 비율에서 토큰 id가 NFC 문단과 100% 같았고(토큰 출력의 `Qwen3 byte-BPE` 열 `1.000 / 1.000`), 검색 실행에서도 20% 문단의 id가 전부 같았습니다. 입력 id가 같으면 벡터가 같으므로 R@1은 어느 비율에서도 기준선 그대로입니다. 이 결론은 인코딩 없이 id 대조만으로 나옵니다.

e5의 정규화기는 다르게 동작합니다. 출력 마지막 줄처럼 그 대응표는 반각 가타카나 「ｱ」를 「ア」로, 원문자 「①」을 「1」로 접지만, NFD로 푼 「한국」(자모 여섯 글자)은 여섯 글자 그대로 둡니다. 정규화 글이 본 「e5는 NFKC 문단은 접는데 NFD는 못 되돌린다」가 이 대응표의 성질이었습니다. 두 모델 다 앞단에 정규화를 두고 있지만, 한글 음절 조합까지 하는 것은 한쪽뿐이었습니다.

### 정규화를 뗀 바이트 BPE

정규화기를 떼면 Qwen3도 무너집니다. 토큰은 20%에서 1.40배, 문단 통째에서 3.00배로 늘고(「대통령은」이 4토큰에서 11토큰), 질의 1,000개의 R@1이 0.6380에서 0.5470으로 9.10%p [−11.60, −6.50] 떨어졌습니다. 같은 1,000개에서 e5는 0.7530에서 0.6860으로 6.70%p [−9.40, −4.00] 떨어졌습니다.

두 구간이 넓게 겹치므로 「바이트 BPE가 더 무너진다」고는 말하지 않습니다. 게다가 두 모델은 최대 길이가 다릅니다(256 대 512). Qwen3은 NFC 문단도 93.4%가 256토큰에서 잘렸고 20% 문단은 99.5%가 잘려, 풀린 어절이 늘린 토큰이 문단 뒤쪽을 밀어낸 몫이 9.10%p 안에 섞여 있습니다. Qwen3의 NFC 기준선(0.6380)이 e5(0.7530)보다 낮은 것도 이 잘림 탓일 수 있습니다. 쪼개는 방식만의 효과는 이 설정으로는 가를 수 없고, 갈린 것은 정규화기가 있느냐 없느냐 하나입니다.

## 꺾이는 지점

### 판정

R@1이 NFC 기준에서 짝지은 구간 밖으로 떨어지는 가장 작은 비율은 dense와 형태소 BM25 모두 어절 5%입니다. 한 줄로 적으면 이렇습니다. 어절 1%까지는 어느 낱말이 풀리느냐에 따라 손해가 0에서 0.6%p 사이를 오가고, 5%부터는 1.3~1.4%p를 시드와 상관없이 잃으며, 20%까지는 비율에 비례해 5.3~5.5%p가 되고, 그 위에서는 비율보다 빠르게 커져 50%에서 18~21%p, 통째에서 71~81%p입니다. 바이트 BPE 모델은 NFC 정규화기를 단 채 배포되어 모든 비율에서 0이었고, 그 정규화기를 떼면 e5와 구별되지 않는 크기로 잃었습니다.

### 쓸 자리

일부만 섞인 NFD는 통째일 때보다 찾기 어렵습니다. 검색 품질이 갑자기 무너지지 않고 1~2%p쯤 조용히 내려가므로, 지표만 보고는 원인을 짚기 어렵습니다. 그러니 색인에 넣기 전에 문서를 NFC로 한 번 맞추는 것이 이 실험의 첫 결론입니다. 파이썬이면 `unicodedata.normalize("NFC", text)` 한 줄이고, 정규화 글에서 본 대로 NFKC는 이 코퍼스에서 거의 아무것도 안 바꿨으니 NFC로 충분합니다.

모델을 고를 때는 토크나이저의 정규화기를 한 번 열어 봅니다. `tokenizer.backend_tokenizer.normalizer`가 NFC나 NFKC면 그 모델은 NFD를 스스로 되돌리고, `Precompiled` 대응표면 되돌리는지 직접 넣어 봐야 압니다 — 위의 e5처럼 호환 문자는 접으면서 한글 자모는 그대로 두는 경우가 있습니다. 다만 모델이 되돌려 준다고 BM25 같은 다른 경로까지 안전해지지는 않으므로, 앞단의 NFC 한 줄은 어느 쪽이든 둡니다.

## 한계와 측정 환경

### 한계

- 바이트 BPE 모델은 하나이고 20% 한 칸, 질의 1,000개, 최대 256토큰으로만 쟀습니다. 잘림이 섞여 있어 쪼개는 방식 자체의 효과는 가르지 못했습니다.
- 섞는 단위는 어절이고, 어절은 확률 p로 고르게 뽑았습니다. 실제로 풀린 한글은 파일 이름·고유명사처럼 특정 낱말에 몰려 들어오기 쉽고, 그 낱말이 질의의 실마리면 같은 비율에서도 손해가 더 클 수 있습니다.
- 문자 2-gram BM25와 질의 쪽 NFD는 재지 않았습니다. 질의가 NFC이고 문단 일부만 NFD인 한 방향만 봤습니다.
- KorQuAD 하나입니다. 질의가 문단을 읽고 만들어져 낱말 겹침이 큰 코퍼스라, 겹침이 적은 코퍼스에서는 풀린 낱말 하나의 값이 다를 수 있습니다.
- 손해가 20% 위에서 비율보다 빠르게 커지는 까닭(겹친 낱말이 한꺼번에 사라진다)은 질의마다 따로 세지 않은 추론입니다.

### 측정 환경

| 항목 | 값 |
|---|---|
| OS | Linux 6.18.44 x86_64, glibc 2.39 |
| CPU / RAM | Intel Xeon @ 2.10GHz, 4 vCPU (`torch.set_num_threads(4)`) / 15GB |
| Python | 3.11.18 |
| 패키지 | torch 2.15.0, sentence-transformers 6.3.0, transformers 5.25.0, tokenizers 0.23.3, datasets 5.2.0, numpy 2.4.6, bm25s 0.3.17, kiwipiepy 0.25.1 |
| 모델 | `intfloat/multilingual-e5-small` (`614241f`), `Qwen/Qwen3-Embedding-0.6B` (`97b0c61`, bfloat16 그대로) |
| 데이터 | `KorQuAD/squad_kor_v1` (`01aad23`) validation |
| 실행 시간 | 토큰 17초, 검색 시드 0 5분 55초(NFC 기준 벡터 생성 포함)·시드 1 4분 27초·시드 2 4분 37초, 판정 1초 안, 바이트 BPE 5분 12초 |
| 측정일 | 2026-12-02 |

torch는 PyPI 휠(2.15.0)을 GPU 없이 CPU로만 썼습니다. Qwen3은 저장소가 정한 bfloat16으로 올라왔고 그대로 썼습니다. 검색 시드 0과 바이트 BPE 실행은 계획의 5분 상한을 조금 넘었습니다.

발행 전 자기검사로 가상환경을 새로 만들어 위의 `pip install` 줄로 패키지를 처음부터 다시 깔고, 이 글에서 그대로 떼어 낸 네 스크립트를 위의 명령 순서대로 다시 돌렸습니다. 위에 실은 출력은 그 재실행의 출력입니다. 처음 실행과 견주면 R@1·구간·토큰 배수·잘림 비율은 한 자리도 다르지 않았고, 달라진 것은 줄 끝의 경과 초뿐입니다(바이트 BPE의 233s·367s가 179s·306s로). 모델과 데이터는 처음 실행이 받아 둔 Hugging Face 캐시를 다시 읽었습니다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [재순위를 걸 질의는 무엇으로 고르는가: 상위 다섯의 퍼짐은 점수 차와 같은 자리였고, 1위 점수와 질의 길이는 이득을 지키지 못했다](/articles/lab-rerank-confidence-signals)

**다음 글:** [뜻만 같은 중복을 임베딩 유사도로 거를 때: 뉴스에서는 같은 발표 쌍보다 다른 발표 쌍이 더 닮았고, 문장을 섞은 사본은 MinHash가 더 잘 갈랐다](/articles/lab-paraphrase-duplicates)
