---
title: "뜻만 같은 중복을 임베딩 유사도로 거를 때: 뉴스에서는 같은 발표 쌍보다 다른 발표 쌍이 더 닮았고, 문장을 섞은 사본은 MinHash가 더 잘 갈랐다"
description: "우리 뉴스 853건에서 손으로 고른 같은 발표 11쌍과 scifact 사본 2,000개를 e5-small·MiniLM 코사인으로 갈랐다. 뉴스는 같은 발표 쌍이 0.86~0.97인데 다른 모델의 출시 글 둘이 0.9845라 간격이 없었고, scifact는 문장만 지운 사본에서만 간격이 섰다."
author: "PALDYN Team"
pubDate: "2026-12-08"
category: "lab-notes"
level: "중급"
tags: ["중복제거", "임베딩검색", "코사인유사도", "MinHash", "데이터품질", "scifact"]
featured: false
draft: false
---

[지난 글](/articles/lab-nfd-partial-mixing)은 글자 단위의 어긋남을 쟀습니다. 이번에는 문서 단위로 올라가, [근사 중복을 색인 전에 거르면](/articles/lab-near-duplicate-filtering)이 한계 절에 남긴 물음을 잽니다.

그 글은 MinHash로 scifact의 사본을 걸렀고 두 가지를 못 쟀다고 적었습니다. 하나는 문장을 바꿔 쓴 사본, 곧 **뜻만 같은 중복**이고, 다른 하나는 원본끼리 서로 닮은 코퍼스입니다. 서로 다른 논문의 초록인 scifact에서는 원본끼리 닮을 일이 드물어 「원본을 잘못 지우는 임계값」이 아예 안 나왔습니다. 두 물음에 흔히 내놓는 답은 임베딩입니다. 글자가 아니라 뜻을 비교하니 바꿔 쓴 사본도 잡을 것이라는 기대입니다.

결과를 먼저 적습니다. 우리 뉴스 아카이브 853건에서 손으로 고른 같은 발표 11쌍은 코사인이 0.8601~0.9724였습니다. 그런데 서로 다른 발표 쌍 가운데 가장 닮은 것(Gemini 4 Carbon과 Gemini 4 Argon의 출시 글)이 0.9845였습니다. 잘못 묶인 원본 쌍이 처음 생기는 임계값이 같은 발표 쌍 전부보다 위에 있어, 임계값 하나로는 한 쌍도 공짜로 못 거릅니다. 같은 발표 쌍의 90%를 잡으려면 0.86까지 내려가야 했고 거기서 다른 발표 쌍 82,642개가 함께 묶였습니다. scifact에서는 문장 하나만 지운 사본은 간격이 섰지만(0.92에서 사본 96% · 잘못 묶인 원본 0), 남은 문장의 순서까지 섞으면 간격이 사라졌습니다. 같은 사본을 문자 4-gram Jaccard로 재면 두 갈래 모두 원본끼리의 최댓값 위에 깔끔하게 섰습니다.

중복 제거의 개념과 MinHash의 원리는 [데이터 중복 제거](/articles/data-deduplication)가, 코사인과 내적의 차이는 [벡터 유사도 지표](/articles/vector-similarity-metrics)가 맡습니다. 여기서는 임계값의 위치만 잽니다.

## 실험 설계

### 정답 쌍 두 벌

정답 쌍은 계획대로 두 벌입니다.

첫째는 뉴스 아카이브(`src/data/news.ts`)의 같은 발표 쌍입니다. [MinHash로 우리 뉴스의 중복 발표를 찾았다](/articles/lab-near-duplicate-news-archive)가 387건에서 찾은 정탐은 AlphaEvolve 한 쌍뿐이었고, 그사이 아카이브가 853건으로 늘었습니다. 늘리는 규칙은 이렇게 정했습니다. 같은 회사의 서로 다른 호스트(`blog.google`·`deepmind.google`, `www.anthropic.com`·`platform.claude.com`)에서 발행일이 3일 안이고, 제목이 영문 이름(모델·제품 이름이나 버전 숫자)을 하나 이상 나누는 쌍을 기계로 뽑습니다. 그렇게 나온 후보 20쌍을 제목과 요약을 읽고 손으로 판정했습니다.

판정의 기준은 「두 항목이 같은 출시·발표를 알리는가」입니다. 모델 출시 글과 같은 날의 플랫폼 릴리스 노트는 같은 발표로 쳤습니다. 이 사이트의 수집 규칙이 「모델 출시처럼 `www.anthropic.com`에도 실리는 것은 블로그 쪽을 남긴다」고 적어, 그 쌍을 이미 중복으로 다루기 때문입니다. 같은 출시 날 같은 모델을 다른 각도로 쓴 글(Gemini 4 Argon의 로보틱스 활용법·안전 대책과 일반 공개 글)은 **딸린 글**로 따로 두고 어느 쪽 집계에도 넣지 않았습니다. 월간 정리 글과 개별 발표, 다른 버전의 출시 글은 다른 발표입니다.

둘째는 scifact의 사본입니다. 원본 5,183편 가운데 시드 0으로 1,000편을 뽑아 사본을 두 갈래로 만들었습니다. 지운 사본은 근사 중복 거르기 글과 같은 규칙으로 MiniLM의 256토큰 창 안에서 시작하는 문장 하나를 지웁니다. 섞은 사본은 그렇게 지운 뒤 남은 문장의 순서를 섞습니다. 계획이 적은 「문장 순서를 바꾸고 문장 하나를 지운 사본」이 뒤쪽입니다.

### 잘못 묶인 원본 쌍

잘못 묶인 쌍은 정답 쌍이 아닌 모든 쌍입니다. 뉴스에서는 853건의 모든 쌍 363,378개에서 같은 발표 11쌍과 딸린 글 2쌍을 뺀 363,365쌍이고, scifact에서는 원본끼리의 쌍 13,429,153개입니다. 임계값을 넘은 쌍마다 「묶였다」고 세고, 그 쌍에 낀 항목 수를 함께 셉니다. 중복을 거를 때 실제로 잃는 것은 쌍이 아니라 항목이기 때문입니다.

### 판정 기준

임계값은 0.80에서 0.98까지 0.02 간격으로 훑고, 격자 사이에 가려지지 않도록 연속값 둘을 함께 냅니다. 잘못 묶인 쌍의 코사인 최댓값과 정답 쌍 코사인의 10번째 백분위수입니다. 앞의 값보다 높은 임계값에서는 잘못 묶이는 원본이 없고, 뒤의 값보다 낮은 임계값에서는 정답 쌍의 90% 이상이 잡힙니다.

계획이 잡은 꺾이는 지점은 이 둘 사이의 간격입니다. 10번째 백분위수가 최댓값보다 높으면 그 사이 어디에 임계값을 두어도 정답의 90%를 잡으면서 원본을 하나도 안 잃습니다. 낮으면 간격이 없고, 계획은 그때의 결론을 「임베딩 하나로는 못 거른다」로 미리 적어 두었습니다. 같은 표에 문자 4-gram Jaccard를 한 줄로 둡니다. MinHash가 어림하는 값이 Jaccard이고 이 규모에서는 전수로 정확히 셀 수 있어, 어림 오차 없이 MinHash의 천장을 보여 줍니다.

뉴스의 정답이 11쌍뿐이라 뉴스 쪽은 부트스트랩 구간을 내지 않았습니다. 판정에 쓰는 것은 「정답 쌍 위에 선 다른 쌍이 몇 개인가」라는 순위이고, 그 값은 표본을 되뽑아도 방향이 안 바뀔 만큼 큽니다(아래 출력의 순위 열).

## 재현과 출력

### 뉴스 후보

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install torch sentence-transformers datasets scipy
git checkout 2724317 -- src/data/news.ts   # 이 글이 잰 853건 시점. 저장소 루트에서 실행한다
python3 candidates.py
```

`candidates.py`(표준 라이브러리만):

```python
import re, datetime as dt
from itertools import combinations
raw = open("src/data/news.ts", encoding="utf-8").read()
def field(b, k):
    m = re.search(rf"\n    {k}:((?:.|\n)*?)(?=\n    [a-zA-Z]+:|\n  \}})", "\n" + b)
    return "".join(re.findall(r"'((?:[^'\\]|\\.)*)'", m.group(1))).replace("\\'", "'") if m else ""
rows = [(field(b, "id"), field(b, "title"), field(b, "url"), field(b, "publishedAt")) for b in raw.split("\n  {\n")[1:]]
rows = [r for r in rows if r[0] and r[2]]
host = [r[2].split("/")[2] for r in rows]; day = [dt.date.fromisoformat(r[3][:10]) for r in rows]
co = {"blog.google": "G", "deepmind.google": "G", "www.anthropic.com": "A", "platform.claude.com": "A", "openai.com": "O"}
STOP = {"Google", "DeepMind", "Anthropic", "Claude", "Gemini", "API", "AI"}
names = lambda t: {w for w in re.findall(r"[A-Za-z][A-Za-z0-9.\-]*[A-Za-z0-9]|[0-9]+(?:\.[0-9]+)?", t) if w not in STOP}
c = 0
for i, j in combinations(range(len(rows)), 2):   # 같은 회사 · 다른 호스트 · 3일 안 · 제목이 이름 하나 이상을 나눔
    if host[i] != host[j] and co[host[i]] == co[host[j]] and abs((day[i] - day[j]).days) <= 3:
        if s := names(rows[i][1]) & names(rows[j][1]):
            c += 1; print(f"{c:2d} {rows[i][3]} {rows[i][0][:40]:40s} {rows[j][0][:40]:40s} {sorted(s)}")
print(f"items={len(rows)} candidates={c}")
```

```text
 1 2026-12-01 blog-scientific-data-curation-citation-v developers-tools-google-antigravity-varu ['Antigravity']
 2 2026-11-23 claude-platform-november-23-2026         ipo-close                                ['1']
 3 2026-11-09 claude-fable-and-mythos-5-2              claude-platform-november-9-2026          ['5.2', 'Fable']
 4 2026-10-13 blog-gemini-4-argon-for-robotics         gemini-models-introducing-gemini-4-argon ['4', 'Argon']
 5 2026-10-13 blog-developing-gemini-4-argon-responsib gemini-models-introducing-gemini-4-argon ['4', 'Argon']
 6 2026-10-02 ai-google-ai-updates-september-2026      blog-gemini-4-argon-our-next-era-of-fron ['4', 'Argon']
 7 2026-09-28 claude-platform-september-28-2026        claude-sonnet-5-5                        ['5.5', 'Sonnet']
 8 2026-09-22 claude-opus-5-5                          claude-platform-september-22-2026        ['5.5', 'Opus']
 9 2026-09-02 introducing-gemini-3-8-flash-and-38-flas technology-google-ai-updates-august-2026 ['Flash']
10 2026-09-01 claude-fable-and-mythos-5-1              claude-platform-september-1-2026         ['5.1', 'Fable']
11 2026-07-30 gemini-robotics-er-2                     gemini-robotics-2                        ['2', 'Robotics']
12 2026-07-24 claude-opus-5                            claude-platform-july-24-2026             ['5', 'Opus']
13 2026-05-19 flow-updates                             gemini-omni                              ['Omni']
14 2026-05-07 alphaevolve-updates                      alphaevolve-impact                       ['AlphaEvolve']
15 2026-03-27 gemini-drop-updates-march-2026           lyria-3-pro                              ['3', 'Lyria', 'Pro']
16 2026-03-26 gemini-3-1-flash-live                    build-with-gemini-3-1-flash-live         ['3.1', 'Flash', 'Live']
17 2026-03-25 lyria-3-pro                              lyria-3-developers                       ['3', 'Lyria']
18 2026-02-27 gemini-drop-february-2026                nano-banana-2                            ['2']
19 2026-01-29 project-genie                            agentic-vision-gemini-3-flash            ['3']
20 2026-01-13 veo-3-1-ingredients-to-video             veo-3-1-gemini-api                       ['3.1', 'Veo']
items=853 candidates=20
```

판정은 이렇습니다. 같은 발표가 아홉 쌍(3·7·8·10·12·14·16·17·20번), 딸린 글이 두 쌍(4·5번)이고 나머지 아홉은 다른 발표입니다. 6·9·15·18번은 월간 정리 글과 그 달의 개별 발표, 11번은 서로 다른 로봇 모델, 13번은 Gemini Omni 출시와 이틀 뒤 Flow에 Omni를 넣은 소식, 1·2·19번은 이름 하나가 우연히 겹친 쌍입니다. 2번은 IPO 마감 금액과 Opus 4.5 퇴역 공지가 숫자 「1」 하나를 나눈 것입니다.

이 규칙은 같은 호스트 안의 중복을 처음부터 못 봅니다. 그래서 측정 뒤 코사인 상위 30쌍을 손으로 훑어 같은 호스트의 같은 발표 두 쌍을 더 찾았습니다. 같은 날 `openai.com`에 실린 블로그 개설 글 둘(「AI Futures」·「Intelligence Age」, 팀·주제·첫 주장이 같다)과 ChatGPT Go 전 세계 확대 글과 광고 도입 방침 글입니다. 이 두 쌍은 코사인으로 찾았으므로 코사인 쪽에 유리하게 뽑힌 표본입니다 — 아래에서 그 둘을 빼고 읽어도 결론이 같은지 함께 적습니다.

### 뉴스 쌍 측정

```bash
python3 news_dup.py   # 저장소 루트에서
```

`news_dup.py`:

```python
import re, numpy as np, torch
from sentence_transformers import SentenceTransformer
torch.manual_seed(0); torch.set_num_threads(4)
raw = open("src/data/news.ts", encoding="utf-8").read()
def field(b, k):
    m = re.search(rf"\n    {k}:((?:.|\n)*?)(?=\n    [a-zA-Z]+:|\n  \}})", "\n" + b)
    return "".join(re.findall(r"'((?:[^'\\]|\\.)*)'", m.group(1))).replace("\\'", "'") if m else ""
rows = [(field(b, "id"), field(b, "title"), field(b, "summary"), field(b, "url")) for b in raw.split("\n  {\n")[1:]]
rows = [r for r in rows if r[0] and r[3]]; ix = {r[0]: i for i, r in enumerate(rows)}
SAME = """claude-opus-5 claude-platform-july-24-2026|claude-fable-and-mythos-5-1 claude-platform-september-1-2026
claude-opus-5-5 claude-platform-september-22-2026|claude-sonnet-5-5 claude-platform-september-28-2026
claude-fable-and-mythos-5-2 claude-platform-november-9-2026|alphaevolve-updates alphaevolve-impact
gemini-3-1-flash-live build-with-gemini-3-1-flash-live|lyria-3-pro lyria-3-developers
veo-3-1-ingredients-to-video veo-3-1-gemini-api
introducing-ai-futures introducing-intelligence-age|introducing-chatgpt-go advertising-and-expanding-access"""  # 마지막 줄: 같은 호스트, 상위 쌍을 훑다 찾음
SIDE = """blog-gemini-4-argon-for-robotics gemini-models-introducing-gemini-4-argon
blog-developing-gemini-4-argon-responsibly-and-safely gemini-models-introducing-gemini-4-argon"""
pairs = lambda s: [tuple(sorted(ix[x] for x in p.split())) for p in re.split(r"[|\n]", s)]
same, side = pairs(SAME), pairs(SIDE)
texts = [t + " " + s for _, t, s, _ in rows]
E = SentenceTransformer("intfloat/multilingual-e5-small", device="cpu").encode(
    ["query: " + t for t in texts], batch_size=64, normalize_embeddings=True)   # e5 카드: 대칭 과제는 양쪽 다 query:
sh = lambda t: (lambda u: {u[i:i + 4] for i in range(len(u) - 3)})(re.sub(r"[^0-9a-z가-힣]", "", t.lower()))
S4 = [sh(t) for t in texts]
iu, ju = np.triu_indices(len(rows), 1)
cos = (E[iu] * E[ju]).sum(1); jac = np.array([len(S4[i] & S4[j]) / len(S4[i] | S4[j]) for i, j in zip(iu, ju)])
key = {(i, j): k for k, (i, j) in enumerate(zip(iu, ju))}
ks, kd = np.array([key[p] for p in same]), np.array([key[p] for p in side])
other = np.ones(len(cos), bool); other[ks] = other[kd] = False
print(f"items={len(rows)} pairs={len(cos):,} same={len(ks)} side={len(kd)} other={other.sum():,}")
for name, v in (("cos", cos), ("jaccard", jac)):
    o = np.sort(v[other])[::-1]
    print(f"[{name}] same: min {v[ks].min():.4f} median {np.median(v[ks]):.4f} | side: {' '.join(f'{x:.4f}' for x in v[kd])}"
          f" | other: max {o[0]:.4f} 10th {o[9]:.4f} 100th {o[99]:.4f} 99.9pct {np.quantile(o, .999):.4f}")
    for p, k in zip(same, ks):
        print(f"   {v[k]:.4f}  rank {(v[other] > v[k]).sum() + 1:>6,} of other  {rows[p[0]][0][:30]:30s} {rows[p[1]][0][:30]}")
for th in np.arange(0.80, 0.981, 0.02):
    hit, bad = cos[ks] >= th, other & (cos >= th)
    print(f"cos>={th:.2f}: same {hit.sum()}/{len(ks)}  side {(cos[kd] >= th).sum()}/{len(kd)}  "
          f"other pairs {bad.sum():6,}  items in other pairs {len(set(iu[bad]) | set(ju[bad])):4d}")
print("top other pairs by cos:")
for k in np.argsort(-np.where(other, cos, -1))[:8]:
    print(f"   {cos[k]:.4f} j={jac[k]:.3f}  {rows[iu[k]][1][:34]} || {rows[ju[k]][1][:34]}")
```

```text
items=853 pairs=363,378 same=11 side=2 other=363,365
[cos] same: min 0.8601 median 0.9113 | side: 0.8886 0.8993 | other: max 0.9845 10th 0.9561 100th 0.9342 99.9pct 0.9195
   0.8802  rank 18,390 of other  claude-opus-5                  claude-platform-july-24-2026
   0.8760  rank 26,290 of other  claude-fable-and-mythos-5-1    claude-platform-september-1-20
   0.8601  rank 81,943 of other  claude-opus-5-5                claude-platform-september-22-2
   0.8709  rank 39,705 of other  claude-platform-september-28-2 claude-sonnet-5-5
   0.8788  rank 20,793 of other  claude-fable-and-mythos-5-2    claude-platform-november-9-202
   0.9431  rank     46 of other  alphaevolve-updates            alphaevolve-impact
   0.9402  rank     61 of other  gemini-3-1-flash-live          build-with-gemini-3-1-flash-li
   0.9113  rank    827 of other  lyria-3-pro                    lyria-3-developers
   0.9364  rank     81 of other  veo-3-1-ingredients-to-video   veo-3-1-gemini-api
   0.9724  rank      2 of other  introducing-ai-futures         introducing-intelligence-age
   0.9557  rank     13 of other  introducing-chatgpt-go         advertising-and-expanding-acce
[jaccard] same: min 0.0214 median 0.0811 | side: 0.0636 0.0488 | other: max 0.4286 10th 0.2108 100th 0.1282 99.9pct 0.0942
   0.0429  rank  8,432 of other  claude-opus-5                  claude-platform-july-24-2026
   0.0811  rank    651 of other  claude-fable-and-mythos-5-1    claude-platform-september-1-20
   0.0336  rank 18,731 of other  claude-opus-5-5                claude-platform-september-22-2
   0.0524  rank  3,927 of other  claude-platform-september-28-2 claude-sonnet-5-5
   0.1018  rank    260 of other  claude-fable-and-mythos-5-2    claude-platform-november-9-202
   0.1290  rank     99 of other  alphaevolve-updates            alphaevolve-impact
   0.0952  rank    337 of other  gemini-3-1-flash-live          build-with-gemini-3-1-flash-li
   0.0214  rank 50,342 of other  lyria-3-pro                    lyria-3-developers
   0.0635  rank  1,733 of other  veo-3-1-ingredients-to-video   veo-3-1-gemini-api
   0.3141  rank      2 of other  introducing-ai-futures         introducing-intelligence-age
   0.0966  rank    318 of other  introducing-chatgpt-go         advertising-and-expanding-acce
cos>=0.80: same 11/11  side 2/2  other pairs 357,654  items in other pairs  853
cos>=0.82: same 11/11  side 2/2  other pairs 314,672  items in other pairs  853
cos>=0.84: same 11/11  side 2/2  other pairs 203,148  items in other pairs  853
cos>=0.86: same 11/11  side 2/2  other pairs 82,642  items in other pairs  853
cos>=0.88: same 7/11  side 2/2  other pairs 18,722  items in other pairs  842
cos>=0.90: same 6/11  side 0/2  other pairs  2,568  items in other pairs  705
cos>=0.92: same 5/11  side 0/2  other pairs    347  items in other pairs  326
cos>=0.94: same 4/11  side 0/2  other pairs     63  items in other pairs   87
cos>=0.96: same 1/11  side 0/2  other pairs      5  items in other pairs   10
cos>=0.98: same 0/11  side 0/2  other pairs      1  items in other pairs    2
top other pairs by cos:
   0.9845 j=0.429  Google DeepMind, Gemini 4 Carbon 공 || Google DeepMind, Gemini 4 Argon 공개
   0.9703 j=0.282  Gemini 4 Carbon 정식 제공 — Gemini API || Gemini 4 Argon 일반 공개 — API·Gemini 
   0.9679 j=0.164  Anthropic, Claude Haiku 5.5 공개 — H || Anthropic, Claude Opus 5.5 공개 — 토큰
   0.9662 j=0.140  단일 마이너스 산란 진폭을 중력자로 확장 || GPT-5.2가 이론물리학에서 새 결과를 이끌어 냈다
   0.9630 j=0.278  Anthropic, 기업공개 로드쇼 시작 — 공모가 주당 70 || Anthropic, 기업공개 위한 S-1 제출 — 나스닥 티커
   0.9597 j=0.118  Anthropic, 주당 83달러로 IPO 공모가 확정 — 나 || Anthropic, 기업공개 로드쇼 시작 — 공모가 주당 70
   0.9592 j=0.130  Google, 15초 영상·대화형 편집 지원 Gemini Om || Google, 장면 확장·키프레임 붙인 Gemini Omni 
   0.9592 j=0.185  Anthropic, Claude Haiku 5.5 공개 — H || Anthropic, Claude Sonnet 5.5 공개 — 
```

### 사본 측정

```bash
python3 sci_dup.py
```

`sci_dup.py`:

```python
import re, random, time, numpy as np, torch
from scipy.sparse import csr_matrix
from datasets import load_dataset
from sentence_transformers import SentenceTransformer
torch.manual_seed(0); torch.set_num_threads(4); t0 = time.perf_counter()
corpus = load_dataset("BeIR/scifact", "corpus")["corpus"]
model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2", device="cpu"); tok = model.tokenizer
docs = [(d["title"] + " " + d["text"]).strip() for d in corpus]
sents = [re.split(r"(?<=[.!?])\s+", d["text"].strip()) for d in corpus]
pick = np.random.default_rng(0).choice(len(docs), 1000, replace=False); rng = random.Random(0)
def copy(i, shuffle):  # 82번처럼 256토큰 창 안에서 시작하는 문장 하나를 지우고, shuffle이면 남은 문장 순서를 섞는다
    s = sents[i]; inwin = [k for k in range(len(s)) if len(tok(corpus[i]["title"] + " " + " ".join(s[:k]))["input_ids"]) < 256]
    k = rng.choice(inwin) if len(s) > 1 else None; s = s[:k] + s[k + 1:] if k is not None else list(s)
    if shuffle: rng.shuffle(s)
    return (corpus[i]["title"] + " " + " ".join(s)).strip()
copies = {"delete": [copy(i, False) for i in pick], "delete+shuffle": [copy(i, True) for i in pick]}
enc = lambda x: model.encode(x, batch_size=64, normalize_embeddings=True, show_progress_bar=False)
D = enc(docs); C = {k: enc(v) for k, v in copies.items()}
sh = lambda t: (lambda u: {u[i:i + 4] for i in range(len(u) - 3)})(re.sub(r"[^0-9a-z가-힣]", "", t.lower()))
vocab = {}; ids = [[vocab.setdefault(g, len(vocab)) for g in sh(t)] for t in docs]
X = csr_matrix((np.ones(sum(map(len, ids))), np.concatenate(ids), np.cumsum([0] + [len(r) for r in ids])), (len(docs), len(vocab)))
inter = (X @ X.T).toarray(); n = np.diag(inter).copy(); J = inter / (n[:, None] + n[None, :] - inter)
S = D @ D.T; iu = np.triu_indices(len(docs), 1); oc, oj = S[iu], J[iu]
print(f"docs={len(docs)} copies={len(pick)} x2 orig-orig pairs={len(oc):,} identical copies="
      f"{sum(c == docs[i] for c, i in zip(copies['delete'], pick))} | encode+jaccard {time.perf_counter() - t0:.0f}s")
o = np.sort(oc)[::-1]; q = np.sort(oj)[::-1]
print(f"orig-orig cos: max {o[0]:.4f} 2nd {o[1]:.4f} 10th {o[9]:.4f} 100th {o[99]:.4f} | jaccard: max {q[0]:.4f} 10th {q[9]:.4f}")
for k, Ck in C.items():
    tc = (D[pick] * Ck).sum(1); tj = np.array([len(sh(c) & sh(docs[i])) / len(sh(c) | sh(docs[i])) for c, i in zip(copies[k], pick)])
    top1 = (Ck @ D.T).argmax(1) == pick
    print(f"[{k}] cos: min {tc.min():.4f} 10pct {np.quantile(tc, .1):.4f} median {np.median(tc):.4f} | "
          f"jaccard: min {tj.min():.4f} 10pct {np.quantile(tj, .1):.4f} median {np.median(tj):.4f} | nearest=source {top1.mean():.4f}")
    for th in np.arange(0.80, 0.981, 0.02):
        print(f"   cos>={th:.2f}: copies caught {np.mean(tc >= th):.4f}  orig-orig pairs {(oc >= th).sum():5d}"
              f"  originals involved {len(set(iu[0][oc >= th]) | set(iu[1][oc >= th])):4d}")
for k in np.argsort(-oc)[:5]:
    a, b = iu[0][k], iu[1][k]; print(f"   {oc[k]:.4f} j={oj[k]:.3f}  {docs[a][:45]} || {docs[b][:45]}")
print(f"elapsed {time.perf_counter() - t0:.0f}s")
```

```text
docs=5183 copies=1000 x2 orig-orig pairs=13,429,153 identical copies=0 | encode+jaccard 148s
orig-orig cos: max 0.9176 2nd 0.9124 10th 0.8904 100th 0.8463 | jaccard: max 0.3818 10th 0.2399
[delete] cos: min 0.8197 10pct 0.9438 median 0.9790 | jaccard: min 0.5833 10pct 0.8052 median 0.9062 | nearest=source 1.0000
   cos>=0.80: copies caught 1.0000  orig-orig pairs   321  originals involved  457
   cos>=0.82: copies caught 0.9990  orig-orig pairs   205  originals involved  297
   cos>=0.84: copies caught 0.9990  orig-orig pairs   125  originals involved  186
   cos>=0.86: copies caught 0.9980  orig-orig pairs    53  originals involved   83
   cos>=0.88: copies caught 0.9950  orig-orig pairs    20  originals involved   36
   cos>=0.90: copies caught 0.9860  orig-orig pairs     4  originals involved    8
   cos>=0.92: copies caught 0.9600  orig-orig pairs     0  originals involved    0
   cos>=0.94: copies caught 0.9130  orig-orig pairs     0  originals involved    0
   cos>=0.96: copies caught 0.7900  orig-orig pairs     0  originals involved    0
   cos>=0.98: copies caught 0.4820  orig-orig pairs     0  originals involved    0
[delete+shuffle] cos: min 0.6712 10pct 0.8860 median 0.9544 | jaccard: min 0.4823 10pct 0.7938 median 0.8771 | nearest=source 1.0000
   cos>=0.80: copies caught 0.9900  orig-orig pairs   321  originals involved  457
   cos>=0.82: copies caught 0.9840  orig-orig pairs   205  originals involved  297
   cos>=0.84: copies caught 0.9720  orig-orig pairs   125  originals involved  186
   cos>=0.86: copies caught 0.9550  orig-orig pairs    53  originals involved   83
   cos>=0.88: copies caught 0.9170  orig-orig pairs    20  originals involved   36
   cos>=0.90: copies caught 0.8670  orig-orig pairs     4  originals involved    8
   cos>=0.92: copies caught 0.7880  orig-orig pairs     0  originals involved    0
   cos>=0.94: copies caught 0.6380  orig-orig pairs     0  originals involved    0
   cos>=0.96: copies caught 0.4250  orig-orig pairs     0  originals involved    0
   cos>=0.98: copies caught 0.1270  orig-orig pairs     0  originals involved    0
   0.9176 j=0.201  A global role for KLF1 in erythropoiesis reve || Novel roles for KLF1 in erythropoiesis reveal
   0.9124 j=0.268  Purification and activation properties of Ure || Evidence for the presence of urease apoprotei
   0.9123 j=0.240  TAL effectors are remote controls for gene ac || Breaking the code of DNA binding specificity 
   0.9012 j=0.139  Multiple mechanisms disrupt the let-7 microRN || LIN28B induces neuroblastoma and enhances MYC
   0.8996 j=0.131  Dexamethasone and risk of nausea and vomiting || Dexamethasone decreases vomiting by children 
elapsed 150s
```

데이터 내려받기 진행 표시줄과 「256토큰보다 긴 입력」 경고 한 줄은 뺐습니다. 경고는 사본의 창 계산에서 토크나이저에 긴 문자열을 넣을 때 나오는 것이고 인코딩은 256토큰에서 자릅니다.

## 뉴스 아카이브

### 같은 발표 쌍

같은 발표 11쌍은 두 무리로 갈렸습니다. Google 네 쌍(AlphaEvolve·Gemini 3.1 Flash Live·Lyria 3 Pro·Veo 3.1)은 0.9113~0.9431이고, 같은 발표가 아닌 쌍 363,365개 가운데 46~827번째 자리에 섰습니다. 두 사이트가 같은 발표를 각자의 문장으로 옮긴 경우라 요약이 다루는 사실도 겹칩니다.

Anthropic 다섯 쌍(모델 출시 글과 같은 날의 플랫폼 릴리스 노트)은 0.8601~0.8802로 훨씬 낮았고, 순위가 18,390~81,943번째였습니다. 이 쌍은 같은 출시를 알리지만 다루는 사실이 다릅니다. 블로그 쪽 요약은 단가와 속도를, 릴리스 노트 쪽 요약은 `tool_choice`가 돌려주는 오류와 thinking 설정 같은 API 규칙을 적습니다. 사람이 「같은 발표」라고 부르는 것과 임베딩이 「같은 뜻」이라고 재는 것이 여기서 갈라집니다. 같은 사건이어도 내용이 겹치지 않으면 임베딩에게는 다른 글입니다.

측정 뒤에 찾은 같은 호스트의 두 쌍은 0.9724(2위)와 0.9557(13위)이었습니다. 이 둘은 코사인 상위를 훑어 찾은 것이라 높게 나오는 것이 당연합니다. 둘을 빼고 아홉 쌍으로만 읽어도 가장 높은 정답이 0.9431이라 아래의 판정이 그대로입니다.

딸린 글 두 쌍(Gemini 4 Argon 일반 공개와 같은 날의 로보틱스 활용법·안전 대책)은 0.8886·0.8993으로, Anthropic의 같은 발표 쌍보다 오히려 높았습니다. 같은 출시 날의 딸린 글을 남기고 같은 발표의 릴리스 노트를 지우는 임계값은 코사인 하나로는 세울 수 없습니다.

### 닮은 다른 발표

같은 발표가 아닌 쌍 가운데 가장 높은 것은 0.9845였습니다. Google DeepMind가 Gemini 4 Argon을 내고 두 주 뒤 Gemini 4 Carbon을 낸 두 출시 글입니다. 두 요약은 「Google DeepMind가 새 프런티어 모델 Gemini 4 ○○를 Fairwind Program의 사이버 방어 기관부터 열었다」로 시작하고 도입가가 100만 토큰당 입력 2달러·출력 10달러로 같습니다. 다른 점은 모델 이름 한 낱말과 출력 한도 한 줄뿐입니다.

그 아래도 같은 모양입니다. 두 모델의 일반 공개 글(0.9703), Claude Haiku 5.5와 Opus 5.5의 출시 글(0.9679), 글루온과 중력자 산란 진폭에 관한 OpenAI의 두 연구 글(0.9662), Anthropic 기업공개의 로드쇼와 S-1 제출(0.9630)이 다 다른 발표입니다. 같은 회사가 같은 틀로 쓰는 출시 공지, 같은 절차의 다음 단계, 같은 연구의 후속이 이 아카이브에서 가장 닮은 쌍입니다. 계획이 「원본끼리 닮은 쪽은 뉴스 아카이브 자체가 맡는다」고 예상한 그대로였고, 그 닮음이 같은 발표 쌍의 닮음보다 컸습니다.

임계값 표로 옮기면 이렇습니다. 0.96에서 같은 발표 한 쌍을 잡는 동안 다른 발표 다섯 쌍이 묶였고, 0.90에서 여섯 쌍을 잡는 동안 2,568쌍(항목 705건)이 묶였습니다. 정답의 90%인 열 쌍을 잡는 가장 높은 격자는 0.86이고, 거기서는 82,642쌍이 묶여 853건 전부가 어느 한 쌍에 낍니다. 중복을 지우는 장치로 쓰면 아카이브가 통째로 지워지는 자리입니다.

### MinHash

문자 4-gram Jaccard는 더 나빴습니다. 같은 발표 쌍의 중앙값이 0.0811이고 가장 낮은 Lyria 3 Pro 쌍은 0.0214로, 다른 발표 쌍 가운데 50,342번째였습니다. 다른 발표 쌍의 최댓값은 0.4286(역시 Carbon·Argon)이었습니다. AlphaEvolve 쌍의 0.1290은 387건 때의 뉴스 중복 글이 적은 0.129와 같은 값이고, 아카이브가 두 배로 늘면서 그 위에 선 다른 쌍이 98개가 됐습니다.

Jaccard가 상대적으로 잘 맞힌 것은 블로그 개설 글 쌍(0.3141, 2위) 하나입니다. 두 글이 같은 문장을 거의 그대로 썼기 때문입니다. 나머지 열 쌍은 요약을 각자 새로 썼으므로 겹치는 글자 조각이 적습니다. 코사인은 그 열 쌍 가운데 Google 네 쌍을 수백 위 안으로 끌어올렸지만, 그 위에 선 다른 발표 쌍을 치우지는 못했습니다.

## scifact 사본

### 지운 사본

scifact에서는 원본끼리 가장 닮은 쌍이 0.9176이었습니다. KLF1과 적혈구 생성을 다룬 서로 다른 두 논문입니다. 그 뒤로 0.9124(요소분해효소), 0.9123(TAL 이펙터)이 이어지고 열 번째가 0.8904입니다. 서로 다른 논문의 초록이라도 같은 단백질·같은 현상을 다루면 이 정도까지 닮습니다.

문장 하나만 지운 사본은 코사인 중앙값이 0.9790이고 10번째 백분위수가 0.9438이었습니다. 10번째 백분위수가 원본끼리의 최댓값보다 0.026 높으니 간격이 섭니다. 0.92에 임계값을 두면 사본의 96.0%를 잡고 잘못 묶이는 원본이 0이며, 0.94에서도 91.3%입니다. 1,000개 사본 모두 가장 가까운 원본이 제 원본이었습니다.

### 섞은 사본

남은 문장의 순서까지 섞자 코사인이 내려갔습니다. 중앙값 0.9544, 10번째 백분위수 0.8860, 최솟값 0.6712입니다. 10번째 백분위수가 원본끼리의 최댓값 0.9176 아래로 내려가 간격이 사라졌습니다. 원본을 하나도 안 잃는 0.92에서는 사본의 78.8%만 잡히고, 90%를 넘기려면 0.88까지 내려가야 해서 원본 쌍 20개(항목 36편)가 함께 묶입니다.

순서를 바꿨을 뿐 낱말은 그대로인 사본이 왜 멀어졌는지는 이 실험이 직접 재지 않았습니다. 가장 그럴듯한 설명은 잘림입니다. MiniLM은 앞 256토큰만 보는데, [문장 단위 색인 글](/articles/paper-retrieval-granularity)이 같은 코퍼스에서 초록의 71%가 그 길이를 넘는다고 쟀습니다. 순서를 섞으면 창 밖에 있던 문장이 창 안으로 들어오고 창 안의 문장이 밖으로 밀려, 모델이 실제로 본 글이 달라집니다. 「뜻만 같은 사본」이 아니라 「모델이 본 부분이 다른 사본」이 된 셈입니다.

### Jaccard

같은 사본을 문자 4-gram Jaccard로 재면 두 갈래 모두 간격이 섰습니다. 지운 사본의 최솟값이 0.5833, 섞은 사본의 최솟값이 0.4823이고 원본끼리의 최댓값이 0.3818이라, 0.40~0.48 사이 어디에 임계값을 두어도 사본 2,000개를 전부 잡고 원본을 하나도 안 묶습니다. Jaccard는 글 전체의 조각 집합을 보므로 순서를 섞어도 문장 경계의 조각 몇 개만 바뀝니다.

그러니 이 실험대의 합성 사본은 임베딩이 MinHash보다 강하리라는 기대를 시험하기에 맞지 않았습니다. 사본이 원문의 낱말을 그대로 지니는 한 글자 조각 비교가 이기고, 임베딩은 잘린 창 때문에 오히려 흔들렸습니다. 뜻만 같은 중복의 시험대 노릇을 한 것은 뉴스 쪽이었고, 거기서는 둘 다 졌습니다.

## 꺾이는 지점

### 판정

계획의 꺾이는 지점은 「잘못 묶인 원본 쌍이 처음 생기는 임계값」과 「정답 쌍의 90%를 잡는 임계값」 사이의 간격입니다. 한 줄로 적으면 이렇습니다.

- 뉴스 아카이브: 간격이 없고 뒤집혔습니다. 다른 발표 쌍이 0.9845에서 처음 묶이는데 같은 발표 쌍은 가장 높은 것이 0.9724이고, 90%를 잡으려면 0.86까지 내려가 다른 발표 82,642쌍을 함께 묶습니다.
- scifact 지운 사본: 간격이 0.9176~0.9438로 섭니다. 여기까지는 임계값 하나가 공짜입니다.
- scifact 섞은 사본: 간격이 없습니다(10번째 백분위수 0.8860 < 0.9176). 원본을 안 잃는 0.92에서 사본 21.2%가 남습니다.

계획이 미리 적어 둔 결론, 「간격이 없으면 임베딩 하나로는 못 거른다」가 뉴스에서 그대로 성립했습니다. 근사 중복 거르기 글이 MinHash로 「원본 손실이 0」이었다고 쓴 것은 원본끼리 닮지 않은 scifact의 성질이었고, 원본끼리 닮은 코퍼스에서는 코사인도 Jaccard도 원본을 먼저 묶었습니다.

### 쓰임

이 결과가 지지하는 쓰임은 임베딩을 「지우는 장치」가 아니라 「사람에게 보여 줄 후보를 줄이는 장치」로 두는 것입니다. 뉴스에서 Google 쪽 같은 발표 쌍은 36만 쌍 가운데 46~827위였으니, 상위 수백 쌍만 사람이 보면 그 넷은 다 찾습니다. 다만 그 수백 쌍의 대부분은 같은 틀로 쓴 다른 발표이고, Anthropic의 출시 글과 릴리스 노트 쌍은 수만 위 밖이라 이 방법으로는 안 나옵니다.

그 쌍을 잡은 것은 뜻이 아니라 메타데이터였습니다. 후보 규칙(같은 회사 · 다른 호스트 · 3일 안 · 이름 하나 공유)은 853건에서 20쌍만 뽑았고 그 가운데 같은 발표가 아홉이었습니다. 뉴스 중복 글이 대안으로 적은 「URL 호스트와 날짜 창으로 좁히고 개체로 비교한다」가, 임베딩을 더한 뒤에도 가장 좋은 첫 거름이었습니다. 수집 루틴에 넣는다면 이 규칙으로 후보를 뽑고 판정은 사람이나 모델에게 맡기는 쪽이 맞고, 코사인은 그 후보 안의 순서를 정하는 데까지만 쓸 수 있습니다.

## 한계와 측정 환경

### 한계

- 뉴스의 정답은 11쌍이고 그중 둘은 코사인 상위를 훑어 찾았습니다. 후보 규칙이 다른 회사 사이의 같은 발표, 3일 넘게 떨어진 같은 발표, 이름을 안 나누는 같은 발표를 처음부터 못 보므로, 아카이브의 같은 발표 쌍이 모두 이 11쌍이라는 뜻이 아닙니다.
- 판정은 아카이브의 제목과 요약만 읽고 한 사람이 내렸고 원문 두 페이지를 열어 대조하지 않았습니다. 「같은 출시의 릴리스 노트는 같은 발표」라는 판정은 이 사이트의 수집 규칙을 따른 것이라, 그 규칙이 없는 곳에서는 Anthropic 다섯 쌍을 다른 글로 볼 수도 있습니다. 그렇게 보면 남는 여섯 쌍의 최솟값은 0.9113이고, 그래도 0.9845 아래라 간격이 없다는 판정은 그대로입니다.
- 요약은 수집 루틴이 원문을 읽고 새로 쓴 한국어 문장입니다. 같은 루틴이 같은 틀로 쓰기 때문에 다른 발표끼리의 닮음이 원문끼리보다 클 수 있습니다. 원문 본문으로 재면 값이 달라집니다.
- 모델은 갈래마다 하나입니다(뉴스는 `multilingual-e5-small`, scifact는 `all-MiniLM-L6-v2`). 문장 유사도로 따로 학습한 모델이나 더 큰 모델에서 간격이 서는지는 재지 않았습니다.
- scifact의 사본은 한 시드로 만든 1,000편입니다. 섞은 사본이 멀어진 까닭을 잘림으로 설명했지만, 256토큰 안에 드는 초록만 따로 갈라 재지는 않았습니다.
- Jaccard는 전수로 정확히 셌습니다. 실제 MinHash는 순열 수만큼의 어림 오차가 더해지고, 뉴스 중복 글이 128순열에서 그 오차의 최댓값을 0.09 안팎으로 쟀습니다.

### 측정 환경

| 항목 | 값 |
|---|---|
| OS | Linux 6.18.44 x86_64 (컨테이너) |
| CPU | Intel Xeon @ 2.30GHz, 4 vCPU, `torch.set_num_threads(4)` |
| Python | 3.13.18 |
| 패키지 | torch 2.15.0, sentence-transformers 6.3.0, transformers 5.27.0, datasets 5.2.0, numpy 2.5.5, scipy 1.18.1 |
| 모델 | `intfloat/multilingual-e5-small` (`614241f6`), `sentence-transformers/all-MiniLM-L6-v2` (`1110a243`) |
| 데이터 | `src/data/news.ts` 커밋 `2724317`(853건), `BeIR/scifact` (`b3b53356`) |
| 실행 시간 | 후보 1초 미만, 뉴스 24초, scifact 2분 35초 |
| 측정일 | 2026-12-08 |

`download.pytorch.org`의 CPU 휠이 이 컨테이너의 프록시에서 막혀 torch는 PyPI 기본 휠로 깔았고, GPU 없이 CPU로만 돌았습니다.

발행 전 자기검사로 가상환경을 새로 만들어 위의 `pip install` 줄로 다시 깔고, 이 글에서 그대로 떼어 낸 스크립트 셋을 다시 돌렸습니다. 후보와 뉴스 출력은 글자 그대로 같았고, scifact 출력은 경과 시간 두 값(148 → 162초, 150 → 164초)만 달랐습니다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [낱말 몇 개만 NFD로 풀렸을 때: 어절 5%부터 R@1이 구간 밖으로 떨어졌고, 바이트 BPE 모델은 토크나이저가 NFC로 되돌려 하나도 안 잃었다](/articles/lab-nfd-partial-mixing)

**다음 글:** [문장 단위 색인에서 분리기 오류가 검색 점수에 남기는 몫: 한국어 분리기 넷은 서로 구간 안이었고, 영어 초록에서 경계 6.8%를 놓친 kiwipiepy만 R@1 2.08%p를 잃었다](/articles/lab-sentence-splitter-error-cost)
