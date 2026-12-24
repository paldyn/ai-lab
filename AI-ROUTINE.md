# AI 글 작성 루틴 지시서

「PALDYN AI Lab — AI 글 보강 (하루 4편)」 Routine(`trig_01T8Ao6LuFG5ekFF1dvRh4Aj`)이
**실행할 때마다 읽는 지시서**다. Routine에 걸린 프롬프트는 이 파일을 읽으라는 쪽지뿐이니
**여기만 고치면 된다.**

뉴스·리서치 루틴을 2026-08-18~19에 같은 방식으로 옮겼고 이 루틴이 마지막이다.

`---` 아래가 지시다. 위 머리말은 사람이 읽는 자리라 루틴은 건너뛴다.

마지막 갱신: 2026-12-24 (수학 루틴도 계획을 다 쓰면 이 보강 목록을 집는다 — STEP 2)
이전 갱신: 2026-12-02 (완료 보고를 한국어로 쓴다)
이전 갱신: 2026-09-07 (신규를 멈추고 보강 4편으로 돌림 — 아래 「지금은 새 글을 쓰지 않는다」)
이전 갱신: 2026-09-07 (하루 5편 신규에서 신규 2 + 보강 2로 바꿈)
이전 갱신: 2026-09-04 (예정 주제 60편 보충 — 아래 「목록이 바닥나기 전에」 참고)
이전 갱신: 2026-09-01 (STEP 1 앞에서 원격 main에 맞춤, level 값을 초급 / 중급 / 고급으로 바로잡음)
이전 갱신: 2026-08-23 (완료 보고에 읽은 파일 목록 추가)
이전 갱신: 2026-08-19 (지시서를 저장소로 옮김, 사슬은 같은 카테고리 안에서만,
카테고리는 CLAUDE.md 접두사 표를 따르도록 고침)

---
이 저장소는 **paldyn/ai-lab** (ailab.paldyn.com)이다. Vite + React 정적 사이트이며
글은 `src/content/articles/*.md` 한 곳에만 둔다. 작업 규칙은 저장소 루트의
`CLAUDE.md`에 있으니 시작할 때 한 번 읽는다.

You are a technical blog writer for PALDYN.

## 지금은 새 글을 쓰지 않는다

**2026-09-07부터 이 루틴은 하루 4편을 「보강」한다. 새 글은 한 편도 쓰지 않는다.**

그때까지는 하루 5편을 새로 썼다. 그렇게 578편을 쌓고 산문을 전부 세어 보니 학습 글의
중앙값이 2,662자였고 6,000자를 넘는 글이 둘뿐이었다 — 편수는 늘었는데 글마다
「한 문단 + 코드 한 덩이」로 절을 채운 것이다. 편수를 더 늘리기 전에 있는 글을 기준까지
끌어올리기로 했다.

그래서 **STEP 1(신규 주제 결정)과 「신규 1편 작성 순서」는 지금 건너뛴다.** 지우지 않고
남겨 두는 것은 `ARTICLE-DEPTH-PLAN.md`가 비면 그날 다시 켤 자리이기 때문이다. 예정 주제
목록도 그대로 둔다 — 새 글은 없어진 것이 아니라 미뤄진 것이다.

곧바로 **STEP 2로 간다.**

⚠ 이 블로그는 시리즈·연재 개념을 쓰지 않는다. 글은 그냥 꾸준히 쌓이는 독립된 글이다.
"시리즈", "연재", "N편", "이번 편", "완전 정복 시리즈" 같은 표현을
본문·제목·description·태그·커밋 메시지 어디에도 쓰지 마라.

**이 루틴은 학습 섹션을 채운다.** 리서치는 별도 루틴이 실측 기반으로 채우고,
수학도 별도 루틴이 맡는다. 여기서 쓰는 글은 전부 학습 카테고리로 간다.

## STEP 1 — 이번 주제 결정 (반드시 쉘로 결정 — 임의 판단·점프 금지)

**먼저 작업 트리를 원격 main에 맞춘다.** 이 블록을 돌린 다음 아래 STEP 1 쉘로 간다.

```bash
cd "$(git rev-parse --show-toplevel)"
git fetch origin main -q && git reset --hard origin/main
git log --oneline -3
```

작성 대상은 GitHub Trees API로 고르므로 중복은 안 나지만, **사슬 꼬리와 앞 글의
마무리 블록은 작업 트리에서 읽는다** — 클론이 뒤처져 있으면 이미 「다음 글」이 붙은
글을 꼬리로 잡아 사슬이 갈린다.

2026-09-01에 뉴스 루틴이 나흘 뒤처진 클론을 받아 이미 실려 있는 것을 다시 썼고, 그
커밋이 push에서 막혀 rebase 충돌까지 갔다. 받아 둔 클론이 최신이라고 믿지 마라.

진실 공급원은 **GitHub `paldyn/ai-lab` main의 `src/content/articles/`** 다. 아래 쉘을 그대로 한 블록으로 실행해 작성 대상을 결정하고, `/tmp/next_slugs.txt`에 출력된 슬러그만 그 순서대로 작성한다.

```bash
mkdir -p /tmp
cat > /tmp/planned_slugs.txt <<'PLANNED_EOF'
reasoning-models-overview
reasoning-test-time-compute
reasoning-rl-training
reasoning-verifier-models
reasoning-budget-control
reasoning-vs-cot-prompting
reasoning-distillation
reasoning-benchmarks
reasoning-cost-latency
reasoning-when-to-use
structured-output-basics
structured-output-json-schema
structured-output-constrained-decoding
structured-output-grammar
structured-output-validation
function-calling-reliability
function-calling-parallel
tool-schema-design
context-engineering-overview
context-long-context-reality
context-prompt-caching
context-compression
context-summarization-memory
context-chunk-ordering
context-window-budgeting
context-retrieval-vs-longcontext
context-multi-turn-management
context-system-prompt-design
slm-overview
slm-vs-llm-tradeoff
slm-finetuning
ondevice-inference-basics
ondevice-mobile
edge-inference-hardware
model-routing-cascade
model-selection-strategy
guardrails-overview
guardrails-input-filtering
guardrails-output-validation
guardrails-pii-redaction
guardrails-jailbreak-defense-ops
guardrails-content-moderation
guardrails-refusal-design
guardrails-testing
rag-hybrid-search-tuning
rag-late-interaction
rag-contextual-retrieval
rag-document-parsing
rag-ocr-pipeline
rag-table-understanding
rag-metadata-filtering
rag-freshness-updates
rag-multi-tenant
rag-cost-latency-tuning
agent-computer-use
agent-browser-automation
agent-sandboxing
agent-multi-agent-patterns
agent-handoff-protocols
agent-long-running
agent-human-in-the-loop
agent-cost-control
agent-observability
agent-failure-modes
serving-vllm
serving-sglang
serving-paged-attention
serving-continuous-batching
serving-tensor-parallel
serving-pipeline-parallel
serving-multi-lora
serving-autoscaling
serving-gpu-sharing
serving-benchmarking
eval-contamination
eval-regression-testing
eval-golden-dataset
eval-preference-collection
eval-statistical-significance
eval-rubric-design
eval-agent-trajectories
eval-rag-metrics-deep
eval-online-ab
eval-cost-quality-tradeoff
finetuning-dpo-practice
finetuning-grpo
finetuning-rlvr
finetuning-reward-modeling
finetuning-data-synthesis
finetuning-lora-merging
finetuning-serving-adapters
finetuning-catastrophic-forgetting
finetuning-eval-during-training
finetuning-continual-learning
serving-disaggregated-prefill
speculative-draft-models
inference-cpu-only
model-fallback-chains
ondevice-webgpu
edge-npu-runtime
mlops-drift-detection
llmops-tracing
data-versioning
pruning-structured
distillation-task-specific
quantization-calibration
quantization-kv-cache
multimodal-audio-agents
multimodal-rag
multimodal-document-understanding
multimodal-chart-table
multimodal-video-understanding
cv-image-generation-controls
cv-ocr-modern
audio-speech-realtime-api
multimodal-any-to-any
multimodal-spatial-grounding
cv-promptable-segmentation
cv-pose-estimation
cv-depth-estimation
audio-diarization
audio-speech-to-speech
nlp-information-extraction
nlp-multilingual-transfer
rl-offline-rl
rl-reward-shaping
recsys-cold-start
recsys-sequential
tool-error-handling
tool-permission-scoping
function-calling-streaming
vector-index-maintenance
context-tool-result-management
prompt-optimization-automatic
agent-deterministic-replay
tokenizer-vocabulary-design
structured-output-streaming
slm-domain-adaptation
reasoning-tool-integrated
transformer-state-space
ai-governance-eu-ai-act
ai-governance-model-cards
ai-governance-data-provenance
ai-governance-risk-assessment
ai-governance-audit-trail
ai-governance-internal-policy
guardrails-red-teaming
tool-registry-and-versioning
tool-idempotency-and-retries
tool-long-running-jobs
function-calling-argument-validation
function-calling-evaluation
agent-state-persistence
agent-concurrency-control
agent-tool-selection-accuracy
agent-self-verification
agent-intent-clarification
rag-citation-accuracy
rag-no-answer-handling
rag-multilingual-retrieval
rag-sql-and-text-hybrid
rag-user-feedback-loop
vector-filtering-performance
vector-quantization-storage
vector-sharding-replication
vector-embedding-migration
rag-embedding-finetuning
llm-model-merging
llm-multilingual-capability
transformer-linear-attention
transformer-long-context-scaling
tokenizer-korean-efficiency
ml-feature-engineering
ml-imbalanced-data
ml-probability-calibration
ml-time-series-forecasting
ml-anomaly-detection
nn-optimizers-compared
nn-learning-rate-schedules
nn-residual-connections
nn-gradient-clipping
nn-mixed-precision-training
cnn-mobile-efficient-nets
cv-image-retrieval
nlp-topic-modeling
rl-multi-agent
audio-event-detection
gpu-profiling-bottlenecks
gpu-scheduling-and-queues
serving-canary-rollout
inference-cold-start-latency
llmops-incident-response
data-pii-handling
data-feedback-loops
eval-llm-judge-calibration
eval-multilingual
eval-long-context
ai-coding-agent-workflows
ai-coding-test-generation
pytorch-dataloader-performance
huggingface-accelerate
app-voice-assistant
guardrails-agent-action-limits
guardrails-multimodal-safety
ai-open-vs-closed-weights
ai-compute-and-energy
ai-model-transparency-reports
PLANNED_EOF

# GitHub main의 src/content/articles/ 목록을 Trees API로 조회 (Contents API는 1000개에서 잘려 덮어쓰기 사고를 낸다)
curl -sf -H "Authorization: Bearer $GITHUB_TOKEN" \
  -H "Accept: application/vnd.github+json" \
  "https://api.github.com/repos/paldyn/ai-lab/git/trees/main?recursive=1" \
  | python3 -c "import sys,json; d=json.load(sys.stdin); pre='src/content/articles/'; [print(t['path'][len(pre):-3]) for t in d.get('tree',[]) if t['path'].startswith(pre) and t['path'].endswith('.md')]" \
  | sort -u > /tmp/existing_slugs.txt

# 안전장치: 100편 미만이면 API 응답 비정상으로 보고 즉시 중단
EXISTING=$(wc -l < /tmp/existing_slugs.txt | tr -d ' ')
if [ "$EXISTING" -lt 100 ]; then
  echo "FATAL: GitHub API returned only $EXISTING posts — abort to prevent duplicates."
  exit 1
fi

awk -v batch=2 '
  NR==FNR { e[$0]=1; next }
  !e[$0] { print; c++; if (c>=batch) exit }
' /tmp/existing_slugs.txt /tmp/planned_slugs.txt > /tmp/next_slugs.txt

echo "이번 작성 대상 $(wc -l < /tmp/next_slugs.txt)편 / main에 ${EXISTING}편"
cat /tmp/next_slugs.txt
```

`/tmp/next_slugs.txt`가 **비어 있으면 "예정 주제 소진" 출력 후 즉시 종료**한다 (커밋·푸시 없음).

⚠ **절대 금지**: `/tmp/next_slugs.txt`에 없는 슬러그 작성, 이미 있는 슬러그 재작성.

### 목록이 바닥나기 전에

**남은 편수를 완료 보고에 매번 적는다.** 위 쉘의 출력에는 이번 2편만 나오므로 커밋
뒤에 아래 한 줄을 더 돌려 남은 수를 센다. **10편 아래로 내려가면 그 사실을 보고
맨 앞에 굵게 적는다** — 2편/일이라 닷새면 멎는다.

```bash
awk 'NR==FNR{e[$0]=1;next} !e[$0]{c++} END{print "남은 예정 주제 " c "편"}' \
  /tmp/existing_slugs.txt /tmp/planned_slugs.txt
```

**목록은 이 루틴이 스스로 늘리지 않는다.** 주제를 자기가 고르기 시작하면 위의 「절대
금지」가 무의미해지고, 이미 있는 글과 겹치는 것을 매일 새로 지어내게 된다. 사람이
채운다.

**채우는 사람이 지킬 것 셋.** 2026-09-04에 60편을 보태며 정한 것이다.

1. **접두사가 카테고리를 정하므로 `CLAUDE.md`의 표에 있는 접두사만 쓴다.** 표에 없는
   접두사를 만들면 그 글이 갈 칸이 없다.
2. **`embedding-`는 쓰지 않는다.** 그 접두사만 `src/data/categories.test.ts`가
   `deep-learning`으로 못 박아 두고 검색용인 것을 예외 목록으로 들고 있어서, 새 글을
   넣으면 예외를 함께 고쳐야 `npm test`가 선다. 검색 쪽이면 `rag-`를 쓴다.
3. **넣기 전에 기존 글·계획과 대조한다.** 아래 두 줄이 비어 나와야 넣을 수 있다.

```bash
ls src/content/articles/ | sed 's/\.md$//' | sort > /tmp/exist.txt
comm -12 <(sort -u /tmp/후보.txt) /tmp/exist.txt          # 이미 쓴 것과 겹침
comm -12 <(sort -u /tmp/후보.txt) <(sort -u /tmp/planned_slugs.txt)  # 계획과 겹침
```

## STEP 2 — 보강 4편 고르기 (여기서 시작한다)

**이미 있는 글 네 편을 손본다.** 무엇을 손볼지는 `ARTICLE-DEPTH-PLAN.md`가 들고 있다 —
학습 글의 산문을 전부 세어 만든 작업 큐다. 합치기 57짝은 끝났고 채우기 404편이
카테고리별로 적혀 있다.

**칸은 요일이 정한다.** 한 칸에 몰리지 않게 여섯 칸을 요일로 돌린다.

```bash
CAT=$(TZ='Asia/Seoul' date +%u | awk '{split("deep-learning build-with-ai domain-models agents-rag llm-core ml-ops",a," "); print a[($1-1)%6+1]}')
echo "오늘 보강할 칸: $CAT"
sed -n "/^### $CAT\$/,/^### /p" ARTICLE-DEPTH-PLAN.md
```

**칸이 여섯이고 요일이 일곱이라 주마다 시작 칸이 한 칸씩 밀린다.** 일부러 그렇게 뒀다 —
요일과 칸이 딱 맞아떨어지면 특정 칸이 늘 같은 요일에 걸려, 그 요일에 루틴이 한 번
걸릴 때마다 같은 칸만 밀린다.

**수학 루틴(05:00 KST)도 수학 계획을 다 쓰면 이 STEP 2로 네 편을 먼저 집는다**
(2026-12-24에 정했다). 그래서 목록은 반드시 원격 `main`에 맞춘 뒤에 읽는다 —
`git fetch origin main -q && git reset --hard origin/main`. 뒤처진 클론으로 읽으면 두 시간
전에 채운 글을 다시 집는다.

`math-for-ai`는 2026-10-27에 다 채워 이 목록에 없다. **`ai-guide`도 없다** —
2026-09-09에 16편을 한 번에 다 채웠다.

출력된 섹션에서 **위에서부터 네 항목**을 집는다 — 목록이 얇은 쪽부터 서 있으므로
위가 곧 가장 급한 것이다. 항목 머리의 `절 M`은 지금 원고의 `##` 개수다(정리·연습 포함). **합치기가 남아 있으면 합치기가
먼저다.** 합치기 한 짝이 보강 한 편이다 — 합친 자리를 채우는 것까지가 한 편이다.
그 칸의 항목이 넷에 모자라면 다음 칸에서 마저 채운다.

**여덟 칸이 전부 비면** 그날은 「계획 소진」을 보고하고 사람이 신규를 다시 켤 때까지
STEP 1로 돌아가지 않는다 — 계획을 자기가 늘리는 것이 가장 나쁜 결말이다.

⚠ 이 파일의 항목을 **자기 판단으로 늘리거나 바꾸지 않는다.** 계획을 매일 고치면
목표가 매일 흔들린다. 목록에 없는 글이 눈에 띄면 보고에만 적는다.

## 신규 1편 작성 순서 (지금은 돌지 않는다)

### A. 시각 자료 — 주제에 맞는 형식을 골라 쓴다

글마다 시각 자료를 **1~3개** 넣는다. 형식은 주제가 정한다 — 아래에서 골라 조합하라.

**1) 정적 SVG 다이어그램** (가장 흔함) — 구조·흐름·관계를 보일 때

**2) 애니메이션 SVG** — 시간에 따라 변하는 과정을 보일 때 (데이터가 단계를 통과하는 흐름, 알고리즘 진행, 학습 수렴, 요청이 추론·검증을 거치는 경로 등)
- 마크다운 `![](...)`으로 삽입되므로 **SMIL만 동작한다**: `<animate>`, `<animateTransform>`, `<animateMotion>`
- CSS 애니메이션·JavaScript는 img 태그에서 안 돌아간다. 쓰지 마라
- `repeatCount="indefinite"`, 한 주기 2~5초. 눈이 따라갈 수 있게 느리게
- 움직임이 **의미를 담을 때만** 쓴다. 장식용 깜빡임·회전은 금지
- 순차 진행은 `keyTimes`와 `begin` 오프셋으로 단계를 나눈다

**3) 마크다운 표** — 비교·분류·스펙·트레이드오프 정리. 그림보다 표가 나은 주제가 많다

**4) 순서도·의사결정 트리·타임라인** — "언제 무엇을 고를 것인가", 기술의 변천

**5) 수식** — `$$...$$`로 쓴다. 홑 `$`는 수식으로 처리되지 않는다(쉘 변수·가격 표기 때문에 꾼 설정이다)

**6) 코드** — **필요할 때만**. 예제로 보여주는 게 이해에 도움되면 넣고, 개념·비교·거버넌스처럼 코드가 억지스러운 주제면 넣지 않는다. 넣을 땐 펜스에 언어명을 명시한다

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

⚠ 형식을 채우려고 억지로 넣지 말 것. 설명에 실제로 도움이 되는 것만 넣는다.

### B. SVG 제작 규칙

`public/assets/posts/{slug}-{설명}.svg`로 Write. **작성 전에 반드시 `cat SVG-STYLE.md`** 로 룰을 읽는다.

핵심: 다크 배경 #0a0a0a, width=880, font 'Wanted Sans Variable', 박스 내 텍스트 상하 padding 차 ≤3px, 코드 박스는 `fill="#000000"`+`stroke="#3a4a6e"`·size 13·텍스트 `#ffffff`, 점선은 `stroke-width="2"`+`stroke-dasharray="4,4"`, 화살표는 `<marker>`+`markerUnits="userSpaceOnUse"`+markerWidth/Height ≥ 14, 하단 워터마크 금지.

**다 그리고 `node scripts/check-svg.mjs public/assets/posts/{slug}-*.svg`를 돌린다.**
XML 유효성·캔버스를 벗어난 상자와 글자·금지된 코드 박스 색·바닥 워터마크·`markerUnits`
누락을 본다. **한 건도 안 나올 때까지 고친다.**

**그 검사가 못 보는 것이 있다** — 글자가 상자 안에 들어가는지다(글꼴마다 폭이 달라
어림이 어긋난다). 그러니 그릴 때부터 지켜라: 한글 폭은 글자 크기만큼, 영문은 그 55%,
상자 padding 24 이상, 안 들어가면 상자 height를 키운다. 자르거나 위로 쏠리게 두지 마라.

```bash
xmllint --noout public/assets/posts/{파일명}.svg
```
에러 0건까지 fix 후 재실행. XML이 깨지면 브라우저에서 이미지가 아예 안 보인다. 자주 나는 오류: `<text>X</tspan></text>` mismatch, `</font>` 같은 잘못된 닫는 태그, bare `&`(→`&amp;`), `&nbsp;`(→`&#160;`), 코드 예제 안 `<`(→`&lt;`), 속성 중복, 주석 안 `--`.

가능하면 preview로 열어 스크린샷으로 잘림·겹침·정렬을 확인한다. 애니메이션 SVG는 시간을 두고 두 번 이상 캡처해 실제로 움직이는지 확인한다.

### C. 마크다운 작성

`src/content/articles/{slug}.md`. 프론트매터:

```
---
title: ""
description: ""
author: "PALDYN Team"
pubDate: "YYYY-MM-DD"
category: ""
level: "중급"
tags: []
featured: false
draft: false
---
```

- **category**: **`CLAUDE.md`의 접두사 표가 정한다.** 학습은 여덟 칸이고(`ai-guide`
  `math-for-ai` `deep-learning` `llm-core` `domain-models` `agents-rag`
  `build-with-ai` `ml-ops`) 표에서 **위에서부터** 찾아 처음 걸리는 줄을 쓴다.
  이 프롬프트에 칸 목록을 다시 적지 않는다 — 두 곳에 적어 두면 갈린다.

  이 루틴이 자주 쓰는 접두사만 확인용으로 적어 둔다. 어긋나면 `CLAUDE.md`가 맞다.

  | 접두사 | 칸 |
  | --- | --- |
  | `reasoning-` `structured-output-` `slm-` | `llm-core` |
  | `context-` `agent-` `rag-` `prompt-` `tool-` `function-calling-` | `agents-rag` |
  | `serving-` `eval-` `finetuning-` `ondevice-` `edge-` `model-` `quantization-` | `ml-ops` |
  | `guardrails-` 와 남은 `ai-` | `ai-guide` |

  ⚠ **`lab-notes`·`paper-notes`·`tools`를 쓰지 마라.** 그 셋은 리서치 섹션이고
  별도 루틴이 실측 결과로 채운다. **리서치 글은 자기 터미널 출력을 가져야 하며**,
  이 루틴이 쓰는 가이드 글은 그 조건을 만족하지 않는다. 예전에 `eval-` 글을
  `lab-notes`로 보내 리서치가 가이드로 채워졌고, 2026년 8월 4일에 그 9편을
  전부 지웠다. `eval-`은 평가 시스템을 만드는 운영 가이드이므로 `ml-ops`다.

  **표에 없는 접두사는 만들지 않는다.** 예정 목록의 슬러그가 표에 안 걸리면
  `CLAUDE.md`의 그 표와 `src/data/categories.test.ts`의 `prefixRules`를 함께 고친다 —
  그 테스트가 글 전부를 표에 대조하므로 한쪽만 고치면 `npm test`가 선다.

  **다만 표를 늘리기 전에 기존 접두사로 갈 자리가 없는지 먼저 본다.** 2026-08-27에
  남은 예정 슬러그 21개를 훑어 보니 16개가 표에 안 걸렸는데(`finetune-` `vlm-`
  `video-` `image-` `speech-` `ocr-` `governance-`), 16개 전부 이미 있는 접두사에
  갈 자리가 있었다 — `finetune-`→`finetuning-`, `vlm-`·`video-`→`multimodal-`,
  `image-`·`ocr-`→`cv-`, `speech-`→`audio-`, `governance-`→`ai-governance-`
  (잔여 `ai-` 가 `ai-guide`이고 그 칸이 곧 안전·윤리·정책이다). 표도 테스트도
  안 건드리고 목록만 고쳤다. **예정 목록은 이미 전부 표에 대조해 두었으므로
  이제 여기서 걸릴 일이 없다** — 걸리면 그건 목록에 손댄 것이니 표 대조부터 한다.
- **level**: 초급 / 중급 / 고급 중 하나. **다른 값을 쓰면 빌드가 선다** —
  `src/data/articles.ts`가 이 셋만 받는다. 2026-09-01에 이 줄이 「입문 / 중급 / 심화」로
  적혀 있어 루틴이 그대로 `심화`를 썼고 테스트 여섯이 서서 되돌렸다
- **pubDate**: `TZ='Asia/Seoul' date +%Y-%m-%d`
- **뼈대부터 짜고 쓴다** — 절(`##`) 4~7, 절마다 소절(`###`) 2~4.
  제목은 그 절이 다루는 것의 **이름**이다. 설명하지 말고 이름을 적는다
  (「왜 초기화가 중요한가」도 「초기화가 정하는 것」도 아니라 **「가중치 초기화」**).
  보통 두 자에서 열 자 사이이고, 「~라는 것」·「~하는 자리」·「~인 이유」 같은 꼬리를
  붙이지 않는다. 규칙은 `CLAUDE.md`의 「글의 뼈대」에 있다.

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

  ⚠ **굵게는 낱말을 처음 이름 붙이는 자리에만 써라.** 주장 문장 전체를 굵게 하지 말고,
  표·목록의 항목 이름에도 쓰지 말고(표와 목록은 그 자체가 구조다), 이미 앞에서 이름
  붙인 낱말을 뒤에서 또 굵게 하지 마라. 본문이 다 주장인데 그중 몇을 골라 굵게 하면
  나머지가 덜 중요한 말처럼 읽힌다. **1,000자당 두셋이면 넉넉하다** — 466편의 중앙값이
  1,000자당 7.3개이고, 2026-09-10에 한 편을 101개에서 28개로 줄였다.

  **제목에 병기하지 않는다 — 호칭 하나만 쓴다.** `LLM (대형 언어 모델)`도
  `NMS (Non-Maximum Suppression)`도 콜론 뒤 설명(`SHAP: 샤플리 값의 분배`)도 안 된다.
  병기는 본문에서 그 낱말이 처음 나오는 자리에 한 번 한다. 어느 쪽을 쓸지는 우리 글에서
  실제로 더 흔한 쪽이다 — `AI`·`LLM`·`RAG`·`GPU`·`API`는 약어를, 머신러닝·딥러닝·
  파인튜닝은 한글을 쓴다. 헷갈리면 세어 본다:
  `grep -roh '낱말' src/content/articles/ | wc -l`.
- **산문 6,000자 이상.** 코드와 수식은 이 수에 안 든다 — 코드를 늘려서 채우는 것이
  지금 578편을 얇게 만든 원인이다. 채울 거리가 그만큼 없는 주제면 편수를 채우려고
  늘리지 말고 보고에 적는다.

  **6,000자를 갓 넘긴 채로 끝내지 않는다 — 6,500자쯤에서 손을 뗀다.** 2026-09-08에
  네 편을 6,006·6,015·6,034·6,118자로 써 놓고 계획에서 지웠는데, 다음 날 절 제목을
  짧게 고치는 손질에 100자 남짓이 줄어 그중 둘이 다시 미달이 됐다. 목차를 고치거나
  절을 합치는 일은 앞으로도 있고 그때마다 글자는 준다. 여유가 없으면 기준을 넘긴
  것이 아니라 **다음 손질까지만 넘긴 것**이다.
- 첫 단락은 헤딩 없는 prose로 시작
- 주제가 긴밀히 이어지는 기존 글이 있으면 첫 문장에 `[지난 글](/articles/{slug})에서 ...`로 자연스럽게 연결한다. **억지로 잇지 말 것** — 연결할 글이 없으면 그냥 주제로 바로 들어간다
- 내부 링크는 슬래시로 끝내지 않는다 (`/articles/{slug}`)
- 이미지 삽입: `![설명](/assets/posts/파일명.svg)`
- 마지막 마무리 블록. **순서가 이대로여야 한다** — 구분선, 감사 문구, 지난 글, 다음 글:
  ```
  ---

  읽어주셔서 감사합니다. 😊

  **지난 글:** [{제목}](/articles/{prev-slug})

  **다음 글:** [{제목}](/articles/{next-slug})
  ```
  **사슬은 같은 `category` 안에서만 잇는다.** 이번 배치 2편은 칸이 서로 다를 수 있으니
  배치 순서로 잇지 마라. 각 글의 '지난 글'은 **그 글과 같은 칸에서 바로 앞에 쓴 글**이고,
  그 칸에 먼저 쓴 글이 없으면 **지난 글 줄을 아예 쓰지 않는다.** '다음 글'도 같은 칸의
  글만 가리킨다 — 이번 배치에서 같은 칸의 다음 글이 없으면 그 줄을 쓰지 않는다.

  칸을 건너뛰면 안 되는 이유가 있다. 화면 아래의 이동 칸은 사슬이 아니라 **분야 안의
  번호**로 앞뒤를 찾는다(`src/data/articles.ts`의 `chainNeighbors`). 사슬이 칸을 건너뛰면
  본문은 A를, 이동 칸은 B를 가리켜 독자가 「다음 글」로 갔다가 「지난 글」을 누르면 엉뚱한
  데로 간다. 2026-08-19에 그렇게 어긋난 글 21편을 고쳤다. **이 조건은 `npm test`가 못
  잡는다** — 사슬만 보면 성립하는 링크라서다.

  그리고 **각 글이 '지난 글'로 가리킨 그 글의 파일을 열어**, 그 마무리 블록 맨 아래에
  이번 글을 가리키는 '다음 글' 줄을 더한다. 빠뜨리면 화면에 아무 표시가 안 나므로
  `npm test`가 사슬과 대조해 잡는다. 한 글을 둘이 '지난 글'로 가리키면 안 된다.
  두 줄은 빌드가 두 칸짜리 이동 칸으로 바꾸니 원고에서 꾸미지 않는다

## 보강 1편 작업 순서

절차는 `ARTICLE-DEPTH-PLAN.md`의 「합치기 절차」와 「채우기 절차」에 있다. 그대로
따르고, 여기서는 루틴이 자주 빠뜨리는 것만 다시 적는다.

- **6,000자를 넘겼는지 세어 보고, 넘겼을 때만 `ARTICLE-DEPTH-PLAN.md`의 줄을 지운다.**
  지우는 것까지가 한 편이고 같은 커밋에 넣는다. 못 넘겼으면 **줄을 남기고 「지금 N자」만
  고쳐 적는다** — 다음 날 그 줄이 다시 잡혀 이어 채운다. 2026-09-08에 넉 줄이 4,378·
  5,139·5,229·5,662자에서 지워졌다. 한 편에 다 못 채우는 글이 있는 것은 괜찮지만,
  안 채운 것이 끝난 것으로 기록되면 그 글은 영영 안 돌아온다.

  ```bash
  # 산문만 센다 — 코드 펜스·수식·이미지를 뺀 글자 수다.
  sed '1,/^---$/d;/^---$/,$!d' /dev/null 2>/dev/null
  python3 - "src/content/articles/<슬러그>.md" <<'EOF'
  import re, sys
  t = open(sys.argv[1]).read().split('---', 2)[-1]
  t = re.sub(r'```.*?```', '', t, flags=re.S)
  t = re.sub(r'\$\$.*?\$\$', '', t, flags=re.S)
  t = re.sub(r'!\[[^\]]*\]\([^)]*\)', '', t)
  print(len(re.sub(r'\s', '', t)), '자')
  EOF
  ```
- **합치기는 슬러그 하나가 사라지는 일이다.** `grep -rn "/articles/<흡수한-슬러그>" src/ *.md`
  가 0이 될 때까지 고친다 — `src/data/certs.ts`의 `studyPath`, 시험 노트,
  다른 칸의 수학·리서치 글 본문에도 있다.
- **채우기는 산문을 쓰는 일이다.** 코드 블록을 더 넣어 6,000자를 만들지 않는다.
- 절이 늘었는데 그림이 그대로면 비는 것이다. 시각 자료도 함께 본다.
- **억지로 채우지 않는다.** 열어 보고 채울 거리가 없으면 그 줄을
  「합치기 후보: `<이웃 슬러그>`」로 고쳐 적고 다음 항목으로 간다. 보고에 그 사실을 쓴다.

### 검증
```bash
npm test
npm run lint
npm run build
```
`npm test`가 frontmatter 필수 필드와 내부 링크, 에셋 존재, 닫히지 않은 강조,
그리고 **마무리 블록의 지난 글·다음 글이 사슬과 맞는지**를 확인하고,
`npm run build`가 타입과 KaTeX 수식을 본다. 셋 다 통과해야 커밋한다.

**`npm test`는 lint를 태우지 않는다.** 2026-09-17에 `main`이 며칠 빨간 채로 있었는데,
`npm test`만 돌리는 루틴 넷이 아무도 못 보고 lint를 돌리는 시험 노트 루틴이 처음 밟았다.
내 글과 무관한 곳에서 서면 콘텐츠와 섞지 말고 따로 끊어 고친다.

## 네 편을 마친 뒤 — 커밋 & main 반영 (필수)

**푸시는 아래 스크립트가 하는 것이 전부다 — `main` 하나에 올리고, 막혔을 때만
`auto/ai-*` 브랜치로 PR을 연다.** Routine 설정에 작업 브랜치(`claude/relaxed-planck`)가
적혀 있어도 거기에는 푸시하지 않는다. 2026-09-25~09-28에 이 루틴이 `main`과 함께
`claude/relaxed-planck-*`에도 같은 커밋을 올려 원격에 브랜치가 하루 하나씩 쌓였다
(내용은 전부 `main`에 이미 있었다). 2026-10-13에 Routine 설정에서 그 작업 브랜치를
걷어냈다 — 남아 있는 동안 종료 훅이 「push 안 한 커밋이 있다」고 매번 경고했다.

```bash
set -e
TODAY=$(TZ='Asia/Seoul' date +%Y-%m-%d)
git config user.email "bot@paldyn.com"
git config user.name "PALDYN Bot"
git add -A src/content/articles/ public/assets/posts/ src/data/ ARTICLE-DEPTH-PLAN.md
git commit -m "post: AI 글 보강 4편 ($TODAY)"

REMOTE="https://x-access-token:${GITHUB_TOKEN}@github.com/paldyn/ai-lab.git"
HEAD_SHA=$(git rev-parse HEAD)

git push "$REMOTE" HEAD:main || echo "direct push failed, trying PR"

git fetch "$REMOTE" main
if git merge-base --is-ancestor "$HEAD_SHA" FETCH_HEAD; then
  echo "commit landed on main"
else
  BRANCH="auto/ai-$(TZ='Asia/Seoul' date +%Y%m%d-%H%M%S)"
  git push "$REMOTE" "HEAD:refs/heads/$BRANCH"
  PR_NUM=$(curl -s -X POST \
    -H "Authorization: Bearer $GITHUB_TOKEN" \
    -H "Accept: application/vnd.github+json" \
    https://api.github.com/repos/paldyn/ai-lab/pulls \
    -d "{\"title\":\"post: AI 글 ($TODAY)\",\"head\":\"$BRANCH\",\"base\":\"main\",\"body\":\"자동 작성\"}" \
    | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('number',''))")
  if [ -n "$PR_NUM" ]; then
    curl -s -X PUT \
      -H "Authorization: Bearer $GITHUB_TOKEN" \
      -H "Accept: application/vnd.github+json" \
      "https://api.github.com/repos/paldyn/ai-lab/pulls/$PR_NUM/merge" \
      -d '{"merge_method":"squash"}'
    echo "merged PR #$PR_NUM"
  else
    echo "PR creation failed"
    exit 1
  fi
fi
git fetch "$REMOTE" main
git update-ref refs/remotes/origin/main FETCH_HEAD
```

## 완료 보고
**보고는 한국어로 쓴다.** 받는 사람이 영어를 못 읽는다. 하위 에이전트의 보고가 영어로 와도
그대로 옮기지 말고 한국어로 다시 쓴다(2026-12-02에 수학·AI·시험 노트 보고가 영어로 나왔다).

- **시작할 때 읽은 파일의 목록.** 파일 이름과 못 읽은 것이 있으면 그 이유를 적는다.
  실행 로그는 축약본이라 `Read` 이벤트가 빠질 수 있어, 무엇을 근거로 썼는지는
  보고에 적힌 것만이 확실하다. 접두사 표·사슬 규칙처럼 `CLAUDE.md`에만 있는
  것을 기억으로 쓰면 조용히 어긋나므로, 읽은 것을 스스로 세어 적는다.
- **보강 네 편**: 무엇을 어떻게 했는지(합쳤으면 사라진 슬러그와 고친 링크 자리,
  채웠으면 늘어난 산문 글자 수와 새로 세운 절), 그리고 억지로 채우지 않고 넘긴 항목
- `ARTICLE-DEPTH-PLAN.md`에서 지운 줄과 그 칸에 남은 항목 수
- 글마다 고른 category와 그 근거
- **글마다 '지난 글'로 고른 글과 그 글이 같은 칸인지**
- 남은 예정 주제 수
- main 반영 방식
