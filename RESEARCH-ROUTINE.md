# 리서치 글 작성 루틴 지시서

「PALDYN AI Lab — 리서치 글 작성 (하루 2편)」 Routine(`trig_01CNduMiXKy1f4Rg7a2Deo9m`)이
**실행할 때마다 읽는 지시서**다. Routine에 걸린 프롬프트는 이 파일을 읽으라는 쪽지뿐이니
**여기만 고치면 된다.**

전에는 전문을 Routine 프롬프트에 넣어 뒀는데, 고칠 때마다 7천 자를 다시 붙여 넣어야 해서
손대기가 어려웠다. 뉴스 루틴을 2026-08-18에 같은 방식으로 옮겼고 이 루틴도 뒤따른다.

`---` 아래가 지시다. 위 머리말은 사람이 읽는 자리라 루틴은 건너뛴다.

마지막 갱신: 2026-12-02 (완료 보고를 한국어로 쓴다)
이전 갱신: 2026-10-06 (보강을 마치고 신규 2편으로 돌아옴 — 아래 「지금은 새 글을 쓴다」)
이전 갱신: 2026-10-01 (STEP 5 목록이 코드 펜스 안의 `##`·`###`을 세지 않게 함)
이전 갱신: 2026-09-07 (신규를 멈추고 보강 2편으로 돌림 — 아래 「지금은 새 글을 쓰지 않는다」)
이전 갱신: 2026-09-07 (하루 2편 신규에서 신규 1 + 보강 1로 바꿈)
이전 갱신: 2026-09-01 (STEP 1 앞에서 원격 main에 맞춤)
이전 갱신: 2026-08-23 (완료 보고에 읽은 파일 목록 추가)
이전 갱신: 2026-08-21 ('지난 글'은 그 칸의 사슬 꼬리라고 못박고 확인 절차를 넣음)
이전 갱신: 2026-08-19 (지시서를 저장소로 옮김, 사슬은 같은 카테고리 안에서만 잇도록 못박음)

---

이 저장소는 **paldyn/ai-lab** (ailab.paldyn.com)이다. Vite + React 정적 사이트이며
글은 `src/content/articles/*.md` 한 곳에만 둔다. 시작할 때 `CLAUDE.md`와
`RESEARCH-PLAN.md`를 읽는다.

## 지금은 새 글을 쓴다

**2026-10-06부터 이 루틴은 다시 하루 2편을 새로 쓴다.** STEP 1~4를 거쳐 STEP 6·7로 간다.
**STEP 5(보강)는 건너뛴다.**

2026-09-07부터 한 달 동안은 신규를 멈추고 하루 2편을 보강했다. 리서치 44편은 분량이
아니라 **절이 아홉**인 것이 문제였고(기준은 4~7), 2026-10-06 실행에서 절이 8개 이상인
리서치 글이 한 편도 남지 않아 그 일이 끝났다. STEP 5는 지우지 않고 남겨 둔다 — 새 글이
다시 뼈대를 어기기 시작하면 켤 자리다.

새 글은 처음부터 `CLAUDE.md`의 「글의 뼈대」(절 4~7 · 절마다 소절 2~4 · 제목은 이름)와
굵게 기준(1,000자당 두셋)으로 쓴다. 보강 한 달이 고친 것이 정확히 그 둘이다 — 새로
쓰는 글이 같은 구멍을 다시 파면 그 한 달이 헛것이 된다. STEP 5의 굵게 세는 한 줄은
새 글에도 그대로 돌린다.

## 이 루틴이 지켜야 하는 한 줄

**리서치 글은 자기 터미널 출력을 가져야 한다. 없으면 그건 학습 글이다.**

2026년 8월 4일에 리서치 9편을 전부 지웠다. 분량은 8천~2만9천 자로 충분했지만
저자가 직접 돌린 숫자가 9편 통틀어 사실상 없었다. 구체적으로는 이러했다.

- `return [0.1] * len(texts)  # placeholder` 상수를 다음 줄에서 측정 결과처럼 출력했다.
- BLEU 예제가 실제로 돌리면 0.0000이 나오는데 본문에 그 사실도 원인도 없었다.
  모든 코드가 print()로 끝나는데 출력이 한 번도 안 실려 가려졌다.
- 실재하지 않는 벤치마크 이름(LogiKorEval)과 없는 HF 모델 ID를 적어 재현 명령이 즉시 죽었다.
- 없는 모듈 경로(`from scipy.stats.power import ...`)를 적었다.

같은 것을 자동으로 찍어 내면 이 루틴은 존재 이유가 없다.

## STEP 1 — 이번 주제 결정 (반드시 쉘로)

**먼저 작업 트리를 원격 main에 맞춘다.** 이 블록을 돌린 다음 아래 STEP 1 쉘로 간다.

```bash
cd "$(git rev-parse --show-toplevel)"
git fetch origin main -q && git reset --hard origin/main
git log --oneline -3
```

작성 대상은 GitHub Trees API로 고르지만 **계획(`RESEARCH-PLAN.md`)과 그 칸의 사슬
꼬리는 작업 트리에서 읽는다** — 클론이 뒤처져 있으면 꼬리가 아닌 글에 이어 붙어
본문과 화면의 이동 칸이 서로 다른 글을 가리킨다.

2026-09-01에 뉴스 루틴이 나흘 뒤처진 클론을 받아 이미 실려 있는 것을 다시 썼고, 그
커밋이 push에서 막혀 rebase 충돌까지 갔다. 받아 둔 클론이 최신이라고 믿지 마라.

```bash
set -e
cd "$(git rev-parse --show-toplevel)"
mkdir -p /tmp

# RESEARCH-PLAN.md 목록 표에서 슬러그를 순서대로 뽑는다
grep -oE '^\| *[0-9]+ *\| *`[a-z0-9-]+`' RESEARCH-PLAN.md | grep -oE '`[a-z0-9-]+`' | tr -d '`' > /tmp/planned.txt
PLANNED=$(wc -l < /tmp/planned.txt | tr -d ' ')
if [ "$PLANNED" -lt 5 ]; then
  echo "FATAL: RESEARCH-PLAN.md에서 ${PLANNED}개밖에 못 읽음 — 중단"
  exit 1
fi

curl -sf -H "Authorization: Bearer $GITHUB_TOKEN" -H "Accept: application/vnd.github+json" \
  "https://api.github.com/repos/paldyn/ai-lab/git/trees/main?recursive=1" \
  | python3 -c "import sys,json; d=json.load(sys.stdin); pre='src/content/articles/'; [print(t['path'][len(pre):-3]) for t in d.get('tree',[]) if t['path'].startswith(pre) and t['path'].endswith('.md')]" \
  | sort -u > /tmp/existing.txt

EXISTING=$(wc -l < /tmp/existing.txt | tr -d ' ')
if [ "$EXISTING" -lt 100 ]; then
  echo "FATAL: GitHub API가 ${EXISTING}편만 반환 — 덮어쓰기 방지를 위해 중단"
  exit 1
fi

awk -v batch=2 'NR==FNR{e[$0]=1;next} !e[$0]{print;c++;if(c>=batch)exit}' \
  /tmp/existing.txt /tmp/planned.txt > /tmp/next.txt

echo "이번 작성 $(wc -l < /tmp/next.txt)편 / 계획 ${PLANNED}편 / main에 ${EXISTING}편"
cat /tmp/next.txt
```

`/tmp/next.txt`가 비어 있으면 "예정 주제 소진" 출력 후 즉시 종료한다 (커밋·푸시 없음).

그다음 **`RESEARCH-PLAN.md`에서 이번 2편의 행을 찾아 읽는다.** 각 행에
제목, 카테고리, "무엇을 다루는가", 그리고 **"무엇을 직접 확인하는가"**가 적혀 있다.
마지막 칸이 이 글이 내놓아야 할 증거다.

## STEP 2 — 쓰기 전에 재료부터 확보한다

순서를 바꾸지 마라. **실험을 먼저 돌리고, 나온 출력을 보고 글을 쓴다.**
글을 먼저 쓰고 숫자를 채우려 하면 지운 9편과 같은 것이 나온다.

### 환경 준비

```bash
python3 -m venv /tmp/rv && . /tmp/rv/bin/activate
pip install -q --index-url https://download.pytorch.org/whl/cpu torch
pip install -q sentence-transformers datasets numpy scikit-learn tiktoken
```

리눅스에서 그냥 `pip install torch`를 하면 CUDA 의존을 함께 받아 온다.
**CPU 휠을 명시한다.** 필요한 것만 깔아라 — hnswlib, faiss-cpu, rank_bm25는 쓸 때만.

### 반드시 먼저 확인할 것

쓰려는 모델·데이터셋 ID가 **실재하고 접근 가능한지** 먼저 확인한다.
지운 글이 없는 모델 ID로 재현 명령을 죽인 것과 같은 종류의 실패를 막는다.

```python
from huggingface_hub import model_info
model_info("쓰려는/모델-ID")   # RepositoryNotFoundError면 그 ID는 존재하지 않는다
```

실측으로 확인된 함정 네 가지다. 전부 지키면 대부분의 사고를 피한다.

1. **게이트된 repo는 토큰 없이 무조건 실패한다.** `meta-llama/*`, `google/gemma-*`는
   `OSError: gated repo`로 죽는다. 쓰지 마라.
2. **`transformers`의 기본 sdpa 어텐션에서 `output_attentions=True`는 경고만 내고
   빈 튜플을 조용히 반환한다.** `attn_implementation="eager"`가 필요하다.
   이걸 모르면 placeholder 사건과 같은 은폐가 그대로 재현된다.
3. **faiss-cpu와 hnswlib과 torch를 한 프로세스에 올리면 `OMP: Error #15`가 난다.**
   `KMP_DUPLICATE_LIB_OK=TRUE`를 준다.
4. **causal LM 최초 다운로드는 0.5B에도 6분이 걸렸다.** 임베딩 모델은 5~9초다.
   causal LM이 꼭 필요한 글이 아니면 임베딩 모델로 끝낸다.

### 실험 수행

- 글 한 편의 총 실행 시간 **상한 5분**. 넘으면 규모를 줄인다.
- **시드를 고정하고 반복 측정해 산포를 본다.** 단일 실행 숫자를 결론으로 쓰지 않는다.
- **절대 시간을 결론으로 쓰지 않는다.** 하드웨어가 다르면 바뀌는 값이다.
  상대 비교(A가 B보다 몇 배)만 결론으로 삼는다. 시간을 적을 때는 측정 환경을 명시한다.
- 결과가 **계획의 예상과 다르면 그것을 결론으로 쓴다.** 예를 들어 설계 단계에서
  e5 접두사 실험은 접두사를 빼면 Recall@1이 0.7867에서 0.8033으로 **오른다**는
  정반대 결과가 나왔다. 그럴 때 제목과 결론을 바꿔 쓴다. 실패도 결과다.

## STEP 3 — 글을 쓴다

`src/content/articles/{slug}.md`. 프론트매터:

```
---
title: ""
description: ""
author: "PALDYN Team"
pubDate: "YYYY-MM-DD"
category: "lab-notes"
level: "중급"
tags: []
featured: false
draft: false
---
```

- **category는 `lab-notes`, `paper-notes`, `tools` 중 하나.** RESEARCH-PLAN.md가 정한 값을 따른다
- **title은 RESEARCH-PLAN.md의 제목을 그대로.** 단, 결과가 예상과 반대로 나왔으면
  제목도 그에 맞추고 완료 보고에 적는다
- **pubDate**: `TZ='Asia/Seoul' date +%Y-%m-%d`
- 한국어 6천~1만2천 자

⚠ **나란히 놓을 줄은 목록으로 적거나 앞 줄 끝에 역슬래시를 붙여라.** 마크다운은
문단 안의 홑 줄바꿈을 공백 하나로 만든다 — 원고에서는 두 줄인데 화면에서는 한 줄로
이어 붙는다. 원고만 보면 멀쩡해 눈으로는 안 잡힌다.

```md
**기존 AI**: 개발자가 규칙을 만든다 → 규칙으로 예측한다
**ML**: 데이터를 넣는다 → 알고리즘이 규칙을 찾는다
```

화면에는 「기존 AI: … 예측한다 ML: 데이터를 …」로 나간다. 갈래·단계·항목의 나열이면
`- `나 `1. ` 목록으로 바꾸고, 문단 안에 두어야 하는 줄이면 앞 줄 끝에 역슬래시(`\`)를
붙인다. 줄 끝 공백 두 개는 눈에 안 보여 편집기가 지우므로 쓰지 않는다.
`npm test`의 「줄바꿈」이 검사한다.

⚠ **닫는 `**` 바로 앞에 문장부호를 두지 마라.** CommonMark는 닫는 `**` 앞이
문장부호이면 뒤가 공백이나 문장부호일 때만 강조를 닫는다. 한국어는 조사가 곧바로
붙으므로 이 조건이 자주 깨지고, 그러면 `**`가 화면에 그대로 나온다. 측정값을 강조하는
이 루틴의 글은 괄호와 퍼센트를 많이 써서 특히 잘 걸린다.

| 안 닫힘 | 고친 것 |
| --- | --- |
| `**오염(contamination)**이라고` | `**오염**(contamination)이라고` |
| `**"해밍은 한 자릿수 배 느리다"**로만` | `"**해밍은 한 자릿수 배 느리다**"로만` |
| `**0.39%**다` | `**0.39**%다` |

문장부호를 강조 밖으로 빼면 된다. `npm test`가 글을 실제로 렌더해서 잡는다.

### 모든 글이 갖춰야 할 것

1. **재현 블록** — `pip install` 한 줄과 스크립트 전문(50줄 이내)과 실행 명령.
   복붙하면 그대로 돌아야 한다.
2. **실제 터미널 출력 블록** — 돌려서 나온 것을 그대로 붙인다.
   숫자를 손으로 옮겨 적지 않는다.
3. **측정 환경** — OS, CPU, 패키지 버전, 모델 리비전, 측정 날짜.
4. **결과가 꺾이는 지점을 한 줄로** — "여기까지는 공짜, 여기서부터 손해"를 숫자로 적는다.
   이게 없으면 실험이 아니라 그냥 표다.
5. **한계 절** — 코퍼스 하나, 모델 하나, 질의 300개라서 말할 수 없는 것.
6. **대응하는 학습 글로 가는 내부 링크** — 개념 설명은 그쪽에 있으니 반복하지 않는다.
   `ls src/content/articles/ | grep <키워드>`로 찾는다.
   내부 링크는 `/articles/{slug}` 형식이며 슬래시로 끝내지 않는다.
7. **마무리 블록** — 본문 맨 아래에 이 순서로 둔다.
   ```
   ---

   **지난 글:** [{제목}](/articles/{prev-slug})

   **다음 글:** [{제목}](/articles/{next-slug})
   ```
   '지난 글'은 **같은 `category`에서 가장 최근에 쓴 글**이다 — 주제가 가까운 옛 글이 아니라 **사슬의 꼬리**, 즉 그 칸에서 `pubDate`가 가장 늦고 마무리 블록에 '다음 글' 줄이 없는 글이다. 리서치는 `lab-notes`·`paper-notes`·`tools` 세 칸이라 칸을 건너뛰어도 안 된다.

   화면 아래 이동 칸이 사슬이 아니라 **분야 안의 번호**로 앞뒤를 찾기 때문이다. 칸을 건너뛰거나 꼬리가 아닌 옛 글에 이으면 본문과 이동 칸이 서로 다른 글을 가리킨다 — 2026-08-19에 칸을 건너뛴 글 21편을 고쳤고, 2026-08-21에 `lab-dimension-vs-corpus-size`가 주제가 가까운 13편 전 글에 이어 같은 어긋남이 하나 났다. **`npm test`는 이것을 못 잡는다** — 사슬만 보면 성립하는 링크라서다. 쓰는 사람이 지켜야 한다.

   그러니 링크를 적기 전에 꼬리를 **계산해서** 확인한다.

   ```bash
   # 그 칸의 글을 pubDate 순으로 세우고, '다음 글' 줄이 없는 맨 끝이 꼬리다
   for f in $(grep -l 'category: "lab-notes"' src/content/articles/*.md); do
     echo "$(grep -m1 '^pubDate:' "$f" | cut -d'"' -f2) $(basename "$f" .md) $(grep -c '^\*\*다음 글:' "$f")"
   done | sort
   ```

   그 칸에 먼저 쓴 글이 없으면 이 줄을 아예 쓰지 않는다. **'다음 글'은 이 글에 적지 않고**
   앞 글의 파일을 열어 그 마무리 블록에 이번 글을 가리키는 줄을 더한다.
   그 '다음 글' 줄을 빠뜨리면 화면에 아무 표시가 안 나는데, 그쪽은 `npm test`가 사슬과
   대조해 잡는다(위에서 못 잡는다고 한 것은 꼬리가 아닌 글에 이은 경우다).
   이 두 줄이 목록 순서와 카드 번호를 정하는 데이터이기도 하다.

**`paper-notes`는 독후감이 아니다.** 논문의 주장 하나를 골라 CPU에서 다시 푸는 글이다.
논문 수치와 우리 수치를 나란히 놓고 차이의 원인을 적는다. 재현되지 않으면
그것을 결론으로 쓴다. **논문 본문을 통째로 번역해 싣지 않는다** — 주장과 수치만
인용하고 나머지는 우리 실험이다. 논문은 ar5iv.labs.arxiv.org/html/{id} 또는
arxiv.org/html/{id}로 열면 표까지 정확히 반환된다.

**그림은 필요할 때만.** 공짜에서 손해로 돌아서는 지점을 보여 주는 그래프처럼
실측값을 그리는 경우에만 넣는다. 넣는다면 `public/assets/posts/{slug}-{설명}.svg`로
쓰고, 작성 전에 `cat SVG-STYLE.md`를 읽는다.

**다 그리고 `node scripts/check-svg.mjs public/assets/posts/{slug}-*.svg`를 돌린다.**
XML 유효성·캔버스를 벗어난 상자와 글자·금지된 코드 박스 색·바닥 워터마크·`markerUnits`
누락을 본다. **한 건도 안 나올 때까지 고친다.**

**그 검사가 못 보는 것이 있다** — 글자가 상자 안에 들어가는지다(글꼴마다 폭이 달라
어림이 어긋난다). 그러니 그릴 때부터 지켜라: 한글 폭은 글자 크기만큼, 영문은 그 55%,
상자 padding 24 이상, 안 들어가면 상자 height를 키운다. 자르거나 위로 쏠리게 두지 마라.
표로 충분한 것을 그림으로 바꾸지 마라.

## STEP 4 — 발행 전 자기검사 (건너뛰지 말 것)

글에 실은 스크립트를 **깨끗한 venv에서 다시 돌려** 본문의 출력과 글자 그대로
일치하는지 확인한다.

```bash
python3 -m venv /tmp/verify && . /tmp/verify/bin/activate
# 글에 적은 pip install 줄을 그대로 실행
# 글에 적은 스크립트를 그대로 실행
```

아래 중 하나라도 걸리면 **발행하지 않고 고친다.**

- 스크립트가 그대로 돌지 않는다
- print()가 있는데 그 출력이 본문에 없다
- 본문의 숫자와 재실행 출력의 숫자가 다르다 (산포 범위를 밝힌 경우는 예외)
- placeholder나 상수, 하드코딩된 값이 측정 결과처럼 출력된다
- 본문의 모델 ID나 데이터셋 ID, 패키지 경로 중 실재하지 않는 것이 있다

## STEP 5 — 보강 2편 (지금은 건너뛴다)

**이미 있는 리서치 글 두 편의 뼈대를 손본다.** 절이 많은 쪽부터다.

```bash
for f in src/content/articles/{lab,paper,bench,cost,spec}-*.md; do
  s=$(awk '/^```/{c=!c} !c && /^## /' "$f" | wc -l | tr -d ' ')
  b=$(awk '/^```/{c=!c} !c && /^### /' "$f" | wc -l | tr -d ' ')
  if [ "$s" -ge 8 ] && [ "$b" -eq 0 ]; then p=0; else p=1; fi
  echo "$p $s $b $f"
done | sort -k1,1n -k2,2nr | head -20 | sed 's/^0 /▲ /; s/^1 /  /'
```

`▲`가 **절 여덟 이상인데 소절이 0인 글**이고 맨 위에 모인다. 그다음 숫자가 절,
그다음이 소절이다. **▲부터 집고**, 없으면 절이 많은 쪽부터다.

**절 수로만 정렬하면 ▲가 안 보인다.** 2026-09-18까지 이 명령이 `sort -rn | head -20`
이어서 소절 0인 글 셋(`spec-model-deprecation-calendar`·`paper-hnsw-graph-structure`·
`cost-price-per-work-not-per-token`, 전부 8절 0소절)이 절 수가 낮아 스무 줄 밖으로
밀려 있었다 — 규칙은 그 셋을 먼저 집으라는데 화면에 아예 안 떴다.

**코드 펜스 안의 줄은 세지 않는다.** 2026-10-01까지 `grep -c`로 세어서 터미널 출력에
`### `로 시작하는 줄이 있으면 소절로 잡혔다 — `spec-open-model-licenses`는 실제 소절이
0인데 「소절 6」으로 떠서 ▲에서 빠졌다.

하는 일은 **묶기**다. 가까운 절 둘셋을 한 절 아래 소절로 내려 절을 4~7로 줄이고,
절 제목을 **그 절이 다루는 것의 이름**으로 단다(「왜 캐시가 안 먹히는가」도
「캐시가 빗나가는 자리」도 아니라 **「캐시 적중률」**). 보통 두 자에서 열 자 사이이고,
「~라는 것」·「~하는 자리」·「~인 이유」 같은 꼬리를 붙이지 않는다.
기준은 `CLAUDE.md`의 「글의 뼈대」에 있다.

⚠ **낱말을 짚을 때는 관계를 같은 문장에서 말하라.** 독자가 실제로 막힌 자리는
「모델이 뭔지 파라미터가 뭔지 학습이 뭔지 알고리즘이 뭔지」가 아니라 **그 넷이 서로
어떤 사이인지**였다. 각각을 따로 정의해 늘어놓으면 나란한 네 가지처럼 읽혀 오히려
나빠진다. 파라미터는 모델 안에 든 숫자, 학습은 그 숫자를 정하는 절차, 알고리즘은
정하는 방법, 추론은 정해진 숫자를 읽기만 하는 일 — 이렇게 서로에 걸어 적는다.

**어느 낱말을 짚을지는 그 글이 기대는 것으로 정한다.** 다섯 번 넘게 나오고 논지가
그 위에 서 있으면 짚고, 한 번 스치는 낱말은 그냥 둔다. `모델`은 466편 중 413편에
나오므로 전부 정의하면 그게 더 나쁘다.

**다음 넷은 짚은 것이 아니다** — 표 칸 안의 괄호(`파라미터(가중치) 수`), 절 제목에만
있는 것, 첫 등장보다 뒤에 오는 정의, 그리고 **아직 안 나온 낱말로 지금 낱말을
정의하는 것**. 마지막 것은 짚기를 고치다가 생기기 쉽다 — 넣은 문장에 쓴 낱말이
그 줄보다 앞에서 이미 나왔는지 되짚어라. 넣은 뒤에는 **글 전체를 다시 읽어** 뒤에서
같은 말을 두 번 하거나 앞에서 못 박은 말이 뒤쪽 논거와 부딪히지 않는지 본다.

**묶기가 끝나면 굵게를 센다. 세기 전에는 그 글을 놓지 않는다.**
굵게는 낱말을 처음 이름 붙이는 자리에만 쓴다 — 주장 문장 전체에 쓰지 말고,
표·목록의 항목 이름에도 쓰지 말고(표와 목록은 그 자체가 구조다), 이미 앞에서 이름
붙인 낱말을 뒤에서 또 굵게 하지 않는다. 본문이 다 주장인데 그중 몇을 골라 굵게 하면
나머지가 덜 중요한 말처럼 읽힌다. **1,000자당 두셋이면 넉넉하다** — 466편의 중앙값이
1,000자당 7.3개이고, 2026-09-10에 한 편을 101개에서 28개로 줄였다.

세는 것은 이 한 줄이다(코드 펜스 안의 `**kw` 같은 파이썬 문법을 빼고 센다).

````bash
python3 -c "
import re,sys
FENCE=chr(96)*3
t=open(sys.argv[1]).read()
o=[x for x in re.split('('+FENCE+'.*?'+FENCE+')',t,flags=re.S) if not x.startswith(FENCE)]
b=[m for x in o for m in re.findall(r'\*\*(.+?)\*\*',x,re.S)]
p=t.split('---',2)[2]
p=re.sub(FENCE+'.*?'+FENCE,'',p,flags=re.S)
p=re.sub(r'\\\$\\\$.*?\\\$\\\$','',p,flags=re.S)
n=len(re.sub(r'\s','',p))
print(f'{len(b)}개 · {len(b)/n*1000:.1f}/천자')
[print(' -',m[:40]) for m in b]
" src/content/articles/<슬러그>.md
````

**남은 굵게를 차례로 읽었을 때 그 글의 용어 목록이 되어야 한다.** 안 되면 아직 덜
푼 것이다. 2026-09-17에 이 루틴이 두 편의 뼈대만 고치고 굵게를 28→28·29→29로
그대로 두고 갔다 — 6.5/천자였다. 사람이 뒤에 4·4로 줄였다.

리서치 글은 값이 표와 터미널 출력에 있어 남는 굵게가 지표·기법 이름 서넛뿐인 것이
정상이다. 적다고 억지로 채우지 않는다.

**제목에 병기하지 않는다 — 호칭 하나만 쓴다.** `LLM (대형 언어 모델)`도
`NMS (Non-Maximum Suppression)`도 콜론 뒤 설명(`SHAP: 샤플리 값의 분배`)도 안 된다.
병기는 본문에서 그 낱말이 처음 나오는 자리에 한 번 한다. 어느 쪽을 쓸지는 우리 글에서
실제로 더 흔한 쪽이다 — `AI`·`LLM`·`RAG`·`GPU`·`API`는 약어를, 머신러닝·딥러닝·
파인튜닝은 한글을 쓴다. 헷갈리면 세어 본다:
`grep -roh '낱말' src/content/articles/ | wc -l`.

**실험 결과와 터미널 출력은 건드리지 않는다.** 리서치 글의 값은 거기 있다.
숫자를 다시 쓰거나 옮겨 적지 말고, 층만 세운다. 문장을 더 쓸 자리가 보이면
그 절의 재료 안에서만 쓴다 — 돌려 보지 않은 것을 새로 적지 않는다.

자세한 것은 `ARTICLE-DEPTH-PLAN.md`의 「리서치 글은 문제가 반대다」에 있다.

## STEP 6 — 검증

```bash
deactivate 2>/dev/null || true
cd "$(git rev-parse --show-toplevel)"
npm test
npm run lint
npm run build
```

`npm test`가 frontmatter 필수 필드와 내부 링크, 에셋 존재, **닫히지 않은 강조**,
그리고 **마무리 블록의 지난 글·다음 글이 사슬과 맞는지**를 보고, `npm run build`가
타입과 KaTeX 수식을 본다. 셋 다 통과해야 커밋한다.

**`npm test`는 lint를 태우지 않는다.** 2026-09-17에 `main`이 며칠 빨간 채로 있었는데,
`npm test`만 돌리는 루틴 넷이 아무도 못 보고 lint를 돌리는 시험 노트 루틴이 처음 밟았다.
내 글과 무관한 곳에서 서면 콘텐츠와 섞지 말고 따로 끊어 고친다.

## STEP 7 — 커밋과 main 반영

커밋 메시지는 **한국어로** 쓴다.

```bash
set -e
TODAY=$(TZ='Asia/Seoul' date +%Y-%m-%d)
git config user.email "bot@paldyn.com"
git config user.name "PALDYN Bot"
git add -A src/content/articles/ public/assets/posts/
git commit -m "post: 리서치 글 자동 작성 ($TODAY)"

REMOTE="https://x-access-token:${GITHUB_TOKEN}@github.com/paldyn/ai-lab.git"
HEAD_SHA=$(git rev-parse HEAD)
git push "$REMOTE" HEAD:main || echo "direct push failed"
git fetch "$REMOTE" main
if git merge-base --is-ancestor "$HEAD_SHA" FETCH_HEAD; then
  echo "main 반영 완료"
else
  git pull --rebase "$REMOTE" main && git push "$REMOTE" HEAD:main
fi
git fetch "$REMOTE" main
git update-ref refs/remotes/origin/main FETCH_HEAD
```

그래도 안 되면 상황을 보고하고 멈춘다.

## 완료 보고
**보고는 한국어로 쓴다.** 받는 사람이 영어를 못 읽는다. 하위 에이전트의 보고가 영어로 와도
그대로 옮기지 말고 한국어로 다시 쓴다(2026-12-02에 수학·AI·시험 노트 보고가 영어로 나왔다).


- **시작할 때 읽은 파일의 목록.** 파일 이름과 못 읽은 것이 있으면 그 이유를 적는다.
  실행 로그는 축약본이라 `Read` 이벤트가 빠질 수 있어, 무엇을 근거로 썼는지는
  보고에 적힌 것만이 확실하다. 접두사 표·사슬 규칙처럼 `CLAUDE.md`에만 있는
  것을 기억으로 쓰면 조용히 어긋나므로, 읽은 것을 스스로 세어 적는다.
- **새로 쓴 글 둘**: 슬러그·카테고리, 「지난 글」로 이은 그 칸의 사슬 꼬리, 절·소절 수와 굵게 수
- **글마다 실제로 돌린 것과 그 출력의 핵심 수치**
- **결과가 꺾이는 지점으로 무엇을 적었는지**
- 계획(RESEARCH-PLAN.md)의 예상과 다른 결과가 나왔다면 무엇이 어떻게 다른지
- 자기검사에서 걸려 고친 것이 있다면 무엇을
- 실행 실패로 건너뛴 계획 항목과 실패 메시지
- 남은 예정 주제 수
