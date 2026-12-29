import type { Claim } from '../types/playbook';

/**
 * AI 가이드가 화면에 내는 **모든 값**.
 *
 * 원고에는 요금·한도·컨텍스트 창·모델 id를 한 개도 안 적습니다. 본문은
 * `:claim[아이디]` 한 줄로 부르고 여기 있는 값이 그 자리에 그려집니다.
 * **데이터 한 파일만 늙고 노트는 안 늙게 하는 것**이 이 서랍의 존재 이유입니다.
 *
 * **2026-09-17에 다시 채우기 시작했습니다.** 그날 공식 페이지를 실제로 열고 본
 * 원문 한 줄을 `playbook-checks/2026-09-17.ts`에 남겼습니다.
 *
 * **값 있는 요금·한도는 여덟이 상한입니다**(첫 달). 상한의 목적은 「매주 다시
 * 열어야 하는 URL 수」를 묶는 것이라, 넘기면 갱신이 부담이 되어 루틴이 안 돕니다.
 * 그래서 담은 일곱은 전부 **기업 층의 값**입니다 — 구독료와 한도 창. 모델별 API
 * 토큰 단가는 확인은 됐지만 이 예산을 통째로 먹으므로 이번에는 안 실었습니다.
 *
 * **컨텍스트 창은 `volatility: 'model'`이라 그 예산에 안 걸립니다.** 모델 열여덟의
 * 값이 여기 있고, 제품이 그 모델을 돌리면 `claimsForProduct`가 함께 끌어옵니다 —
 * 같은 값을 제품마다 적지 않는 것이 주인을 셋으로 넓힌 이유입니다.
 *
 * **요금제와 한도는 기업에 붙습니다.** 구독은 제품 하나가 아니라 회사 것을 사는
 * 일이라, Claude Pro 하나가 챗·Cowork·Claude Code 셋에 다 걸립니다(공식 문서가
 * 「Chat, Cowork, and Code」로 함께 적습니다). 제품에 매달아 뒀더니 Claude Code
 * 화면에 한도가 하나도 안 서던 자리입니다.
 *
 * **팁(`topic: 'habit'`)이 이 서랍의 본체입니다.** 요금·한도는 거드는 값이고,
 * 읽는 사람이 찾는 것은 「세션을 언제 새로 시작하나」 같은 것입니다. 팁은 값이 없는
 * 주장이라 `value`가 비고 `detail`에 이유가 붙습니다.
 *
 * **등급은 공식(`vendor`) 하나입니다** — 벤더가 제 문서에 적어 둔 권장과 값만 담습니다.
 * 커뮤니티 글에서 긷던 체감(`field`)은 2026-09-18에 통째로 걷었고 되살리지 않습니다.
 * 실측(`ours`)은 직접 돌려 잰 값에만 쓰고, 하나라도 생기면 화면에 등급 배지를 다시
 * 세워야 해서 `npm test`가 섭니다.
 *
 * **못 본 값은 `value: null`입니다.** 화면에는 확인 로그가 있으면 「문서에 없음」, 없으면
 * 「확인 전」 줄로 서고 그것으로 통과입니다 —
 * 모른다고 적는 것은 언제나 통과하고, 틀린 값만 막힙니다. 오늘 `null`로 둔 넷은
 * 전부 **페이지는 열었는데 그 값을 떠받치는 줄을 못 본** 것입니다.
 */
export const playbookClaims: Claim[] = [
  {
    id: 'claude-opus-5-6-context',
    subject: { kind: 'model', id: 'claude-opus-5-6' },
    topic: 'context',
    statement: 'Claude Opus 5.6의 입력 컨텍스트 창',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Claude Opus 5.6 모델 문서', url: 'https://platform.claude.com/docs/en/models/opus-5-6/overview' },
  },
  {
    id: 'claude-opus-5-5-context',
    subject: { kind: 'model', id: 'claude-opus-5-5' },
    topic: 'context',
    statement: 'Claude Opus 5.5의 입력 컨텍스트 창',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Claude Opus 5.5 모델 문서', url: 'https://platform.claude.com/docs/en/models/opus-5-5/overview' },
  },
  {
    id: 'claude-opus-5-context',
    subject: { kind: 'model', id: 'claude-opus-5' },
    topic: 'context',
    statement: 'Claude Opus 5의 입력 컨텍스트 창',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Claude Opus 5 모델 문서', url: 'https://platform.claude.com/docs/en/models/opus-5/overview' },
  },
  {
    id: 'claude-sonnet-5-6-context',
    subject: { kind: 'model', id: 'claude-sonnet-5-6' },
    topic: 'context',
    statement: 'Claude Sonnet 5.6의 입력 컨텍스트 창',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Claude Sonnet 5.6 모델 문서', url: 'https://platform.claude.com/docs/en/models/sonnet-5-6/overview' },
  },
  {
    id: 'claude-sonnet-5-5-context',
    subject: { kind: 'model', id: 'claude-sonnet-5-5' },
    topic: 'context',
    statement: 'Claude Sonnet 5.5의 입력 컨텍스트 창',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Claude Sonnet 5.5 모델 문서', url: 'https://platform.claude.com/docs/en/models/sonnet-5-5/overview' },
  },
  {
    id: 'claude-sonnet-5-context',
    subject: { kind: 'model', id: 'claude-sonnet-5' },
    topic: 'context',
    statement: 'Claude Sonnet 5의 입력 컨텍스트 창',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Claude Sonnet 5 모델 문서', url: 'https://platform.claude.com/docs/en/models/sonnet-5/overview' },
  },
  {
    id: 'claude-fable-5-2-context',
    subject: { kind: 'model', id: 'claude-fable-5-2' },
    topic: 'context',
    statement: 'Claude Fable 5.2의 입력 컨텍스트 창',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Claude Fable 5.2 모델 문서', url: 'https://platform.claude.com/docs/en/models/fable-5-2/overview' },
  },
  {
    id: 'claude-fable-5-1-context',
    subject: { kind: 'model', id: 'claude-fable-5-1' },
    topic: 'context',
    statement: 'Claude Fable 5.1의 입력 컨텍스트 창',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Claude Fable 5.1 모델 문서', url: 'https://platform.claude.com/docs/en/models/fable-5-1/overview' },
  },
  {
    id: 'claude-fable-5-context',
    subject: { kind: 'model', id: 'claude-fable-5' },
    topic: 'context',
    statement: 'Claude Fable 5의 입력 컨텍스트 창',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Claude Fable 5 모델 문서', url: 'https://platform.claude.com/docs/en/models/fable-5/overview' },
  },
  {
    id: 'claude-sonnet-4-6-context',
    subject: { kind: 'model', id: 'claude-sonnet-4-6' },
    topic: 'context',
    statement: 'Claude Sonnet 4.6의 입력 컨텍스트 창',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Claude Sonnet 4.6 모델 문서', url: 'https://platform.claude.com/docs/en/models/sonnet-4-6/overview' },
  },
  {
    id: 'claude-opus-4-6-context',
    subject: { kind: 'model', id: 'claude-opus-4-6' },
    topic: 'context',
    statement: 'Claude Opus 4.6의 입력 컨텍스트 창',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Claude Opus 4.6 모델 문서', url: 'https://platform.claude.com/docs/en/models/opus-4-6/overview' },
  },
  {
    id: 'gpt-6-3-astra-context',
    subject: { kind: 'model', id: 'gpt-6-3-astra' },
    topic: 'context',
    statement: 'GPT-6.3 Astra의 입력 컨텍스트 창',
    value: '1.05M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'GPT-6.3 Astra 모델 문서', url: 'https://developers.openai.com/api/docs/models/gpt-6.3-astra' },
  },
  {
    id: 'gpt-6-2-astra-context',
    subject: { kind: 'model', id: 'gpt-6-2-astra' },
    topic: 'context',
    statement: 'GPT-6.2 Astra의 입력 컨텍스트 창',
    value: '1.05M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'GPT-6.2 Astra 모델 문서', url: 'https://developers.openai.com/api/docs/models/gpt-6.2-astra' },
  },
  {
    id: 'gpt-6-2-sol-context',
    subject: { kind: 'model', id: 'gpt-6-2-sol' },
    topic: 'context',
    statement: 'GPT-6.2 Sol의 입력 컨텍스트 창',
    value: '1.05M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'GPT-6.2 Sol 모델 문서', url: 'https://developers.openai.com/api/docs/models/gpt-6.2-sol' },
  },
  {
    id: 'gpt-6-astra-context',
    subject: { kind: 'model', id: 'gpt-6-astra' },
    topic: 'context',
    statement: 'GPT-6 Astra의 입력 컨텍스트 창',
    value: '1.05M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'GPT-6 Astra 모델 문서', url: 'https://developers.openai.com/api/docs/models/gpt-6-astra' },
  },
  {
    id: 'gpt-6-1-sol-context',
    subject: { kind: 'model', id: 'gpt-6-1-sol' },
    topic: 'context',
    statement: 'GPT-6.1 Sol의 입력 컨텍스트 창',
    value: '1.05M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'GPT-6.1 Sol 모델 문서', url: 'https://developers.openai.com/api/docs/models/gpt-6.1-sol' },
  },
  {
    id: 'gpt-6-1-terra-context',
    subject: { kind: 'model', id: 'gpt-6-1-terra' },
    topic: 'context',
    statement: 'GPT-6.1 Terra의 입력 컨텍스트 창',
    value: '1.05M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'GPT-6.1 Terra 모델 문서', url: 'https://developers.openai.com/api/docs/models/gpt-6.1-terra' },
  },
  {
    id: 'gpt-6-sol-context',
    subject: { kind: 'model', id: 'gpt-6-sol' },
    topic: 'context',
    statement: 'GPT-6 Sol의 입력 컨텍스트 창',
    value: '1.05M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'GPT-6 Sol 모델 문서', url: 'https://developers.openai.com/api/docs/models/gpt-6-sol' },
  },
  {
    id: 'gpt-6-luna-context',
    subject: { kind: 'model', id: 'gpt-6-luna' },
    topic: 'context',
    statement: 'GPT-6 Luna의 입력 컨텍스트 창',
    value: '1.05M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'GPT-6 Luna 모델 문서', url: 'https://developers.openai.com/api/docs/models/gpt-6-luna' },
  },
  /*
    오픈 웨이트라 OpenAI 발표 글이 적는 값이다 — 「natively support context lengths of up to 128k」.
    모델 페이지는 「131,072 context window」라 적는데 131,072 = 128 × 1,024라 같은 값이고,
    「128k」가 OpenAI 자신의 표기다. Antigravity 안에서 쓰는 창은 문서에 없다.
  */
  {
    id: 'gpt-oss-120b-context',
    subject: { kind: 'model', id: 'gpt-oss-120b' },
    topic: 'context',
    statement: 'GPT-OSS 120B의 입력 컨텍스트 창',
    value: '128K 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'gpt-oss 발표 글', url: 'https://openai.com/index/introducing-gpt-oss/' },
  },
  {
    id: 'gpt-5-6-sol-context',
    subject: { kind: 'model', id: 'gpt-5-6-sol' },
    topic: 'context',
    statement: 'GPT-5.6 Sol의 입력 컨텍스트 창',
    value: '1.05M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'GPT-5.6 Sol 모델 문서', url: 'https://developers.openai.com/api/docs/models/gpt-5.6-sol' },
  },
  {
    id: 'gpt-5-6-terra-context',
    subject: { kind: 'model', id: 'gpt-5-6-terra' },
    topic: 'context',
    statement: 'GPT-5.6 Terra의 입력 컨텍스트 창',
    value: '1.05M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'GPT-5.6 Terra 모델 문서', url: 'https://developers.openai.com/api/docs/models/gpt-5.6-terra' },
  },
  {
    id: 'gpt-5-6-luna-context',
    subject: { kind: 'model', id: 'gpt-5-6-luna' },
    topic: 'context',
    statement: 'GPT-5.6 Luna의 입력 컨텍스트 창',
    value: '1.05M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'GPT-5.6 Luna 모델 문서', url: 'https://developers.openai.com/api/docs/models/gpt-5.6-luna' },
  },
  {
    id: 'gpt-5-5-context',
    subject: { kind: 'model', id: 'gpt-5-5' },
    topic: 'context',
    statement: 'GPT-5.5의 입력 컨텍스트 창',
    value: '1.05M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'GPT-5.5 모델 문서', url: 'https://developers.openai.com/api/docs/models/gpt-5.5' },
  },
  {
    id: 'gemini-4-carbon-context',
    subject: { kind: 'model', id: 'gemini-4-carbon' },
    topic: 'context',
    /* 입력과 출력을 합친 한도다 — 「Context window (unified input and output token limit)」. Argon과 같다. */
    statement: 'Gemini 4 Carbon의 컨텍스트 창(입력·출력 합산)',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Gemini 4 Carbon 모델 문서', url: 'https://ai.google.dev/gemini-api/docs/models/gemini-4-carbon' },
  },
  {
    id: 'gemini-4-neon-context',
    subject: { kind: 'model', id: 'gemini-4-neon' },
    topic: 'context',
    /* 입력과 출력을 합친 한도다 — 「Context window (unified input and output token limit)」. Antigravity 안에서는 「Up to 512K tokens」다. */
    statement: 'Gemini 4 Neon의 컨텍스트 창(입력·출력 합산)',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Gemini 4 Neon 모델 문서', url: 'https://ai.google.dev/gemini-api/docs/models/gemini-4-neon' },
  },
  {
    id: 'gemini-4-argon-context',
    subject: { kind: 'model', id: 'gemini-4-argon' },
    topic: 'context',
    /*
      입력과 출력을 합친 한도다 — 「Context window (unified input and output token limit)」.
      2026-10-16에 출처를 모델 목록에서 모델 페이지로 옮겼다 — 목록에서 Argon 카드가 빠졌다.
    */
    statement: 'Gemini 4 Argon의 컨텍스트 창(입력·출력 합산)',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Gemini 4 Argon 모델 문서', url: 'https://ai.google.dev/gemini-api/docs/models/gemini-4-argon' },
  },
  {
    id: 'gemini-helium-context',
    subject: { kind: 'model', id: 'gemini-helium' },
    topic: 'context',
    /* 입력과 출력을 합친 한도다 — 「Context window (unified input and output token limit)」. Hydrogen과 같다. */
    statement: 'Gemini Helium의 컨텍스트 창(입력·출력 합산)',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Gemini Helium 모델 문서', url: 'https://ai.google.dev/gemini-api/docs/models/gemini-helium' },
  },
  {
    id: 'gemini-4-hydrogen-context',
    subject: { kind: 'model', id: 'gemini-4-hydrogen' },
    topic: 'context',
    /* 입력과 출력을 합친 한도다 — 「Context window (unified input and output token limit)」. */
    statement: 'Gemini 4 Hydrogen의 컨텍스트 창(입력·출력 합산)',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Gemini 4 Hydrogen 모델 문서', url: 'https://ai.google.dev/gemini-api/docs/models/gemini-4-hydrogen' },
  },
  {
    id: 'gemini-3-8-flash-context',
    subject: { kind: 'model', id: 'gemini-3-8-flash' },
    topic: 'context',
    statement: 'Gemini 3.8 Flash의 입력 컨텍스트 창',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Gemini 3.8 Flash 모델 문서', url: 'https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash' },
  },
  {
    id: 'gemini-3-7-flash-context',
    subject: { kind: 'model', id: 'gemini-3-7-flash' },
    topic: 'context',
    statement: 'Gemini 3.7 Flash의 입력 컨텍스트 창',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Gemini 3.7 Flash 모델 문서', url: 'https://ai.google.dev/gemini-api/docs/models/gemini-3.7-flash' },
  },
  {
    id: 'gemini-3-6-flash-context',
    subject: { kind: 'model', id: 'gemini-3-6-flash' },
    topic: 'context',
    statement: 'Gemini 3.6 Flash의 입력 컨텍스트 창',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Gemini 3.6 Flash 모델 문서', url: 'https://ai.google.dev/gemini-api/docs/models/gemini-3.6-flash' },
  },
  {
    id: 'gemini-3-1-pro-context',
    subject: { kind: 'model', id: 'gemini-3-1-pro' },
    topic: 'context',
    statement: 'Gemini 3.1 Pro의 입력 컨텍스트 창',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Gemini 3.1 Pro 모델 문서', url: 'https://ai.google.dev/gemini-api/docs/models/gemini-3.1-pro-preview' },
  },
  {
    id: 'gemini-3-flash-context',
    subject: { kind: 'model', id: 'gemini-3-flash' },
    topic: 'context',
    statement: 'Gemini 3 Flash의 입력 컨텍스트 창',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Gemini 3 Flash 모델 문서', url: 'https://ai.google.dev/gemini-api/docs/models/gemini-3-flash-preview' },
  },
  {
    id: 'gemini-2-5-pro-context',
    subject: { kind: 'model', id: 'gemini-2-5-pro' },
    topic: 'context',
    statement: 'Gemini 2.5 Pro의 입력 컨텍스트 창',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Gemini 2.5 Pro 모델 문서', url: 'https://ai.google.dev/gemini-api/docs/models/gemini-2.5-pro' },
  },
  {
    id: 'gemini-2-5-flash-context',
    subject: { kind: 'model', id: 'gemini-2-5-flash' },
    topic: 'context',
    statement: 'Gemini 2.5 Flash의 입력 컨텍스트 창',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Gemini 2.5 Flash 모델 문서', url: 'https://ai.google.dev/gemini-api/docs/models/gemini-2.5-flash' },
  },
  {
    id: 'claude-pro-price',
    subject: { kind: 'vendor', id: 'anthropic' },
    topic: 'price',
    statement: 'Claude Pro 월 구독료',
    value: '월 $20',
    planCell: { plan: 'Claude Pro', facet: 'fee' },
    tier: 'vendor',
    volatility: 'price',
    source: { label: 'Claude 요금제', url: 'https://claude.com/pricing' },
  },
  {
    id: 'claude-session-window',
    subject: { kind: 'vendor', id: 'anthropic' },
    topic: 'limit',
    statement: 'Claude 사용 한도 초기화 기준',
    value: '대부분 5시간 롤링 세션 창 · 유료 요금제는 주간 한도가 더 붙는다',
    tier: 'vendor',
    volatility: 'limit',
    source: { label: 'Claude 요금제', url: 'https://claude.com/pricing' },
  },
  {
    id: 'claude-pro-usage',
    subject: { kind: 'vendor', id: 'anthropic' },
    topic: 'limit',
    statement: 'Claude Pro 사용량(Free 대비)',
    value: '5시간 세션당 Free의 5배 이상',
    planCell: { plan: 'Claude Pro', facet: 'usage' },
    tier: 'vendor',
    volatility: 'limit',
    source: { label: 'Claude 요금제', url: 'https://claude.com/pricing' },
  },
  /*
    **Claude 개인 요금제는 Pro · Max · Ultra 셋이다**(2026-11-04). Max 5x · Max 20x 두 단이었는데
    Anthropic이 Max 20x를 Ultra로 이름을 갈고 사용량 잣대도 바꿨다 — Ultra 도움말 「The Max 20x plan
    is now called the Ultra plan.」. 값은 $200 그대로이고 사용량이 Pro의 20배(세션당)에서 주간 10배 ·
    5시간 한도 없음(인증 계정)이 됐다. Max는 단이 하나가 되어 도움말이 「The Max plan」으로 적고, 5배가
    세션만이 아니라 주간에도 걸린다. Ultra는 제 도움말이 있어 출처를 그리로 옮겼다.
    주장 id(`claude-max-20x-…`)는 지난 확인 로그가 가리키므로 그대로 둔다.
  */
  {
    id: 'claude-max-usage',
    subject: { kind: 'vendor', id: 'anthropic' },
    topic: 'limit',
    statement: 'Claude Max 사용량(Pro 대비)',
    value: '5시간·주간 Pro의 5배',
    planCell: { plan: 'Claude Max', facet: 'usage' },
    tier: 'vendor',
    volatility: 'limit',
    source: { label: 'Claude Max 도움말', url: 'https://support.claude.com/en/articles/11049741-what-is-the-max-plan' },
  },
  {
    id: 'claude-max-20x-usage',
    subject: { kind: 'vendor', id: 'anthropic' },
    topic: 'limit',
    statement: 'Claude Ultra 사용량(Pro 대비)',
    value: '주간 Pro의 10배',
    planCell: { plan: 'Claude Ultra', facet: 'usage', note: '5시간 한도 없음(인증 계정)' },
    tier: 'vendor',
    volatility: 'limit',
    source: { label: 'Claude Ultra 도움말', url: 'https://support.claude.com/en/articles/17728952-what-is-the-ultra-plan' },
  },
  /*
    **ChatGPT 개인 요금제는 다섯이다**(2026-10-01) — 싼 것부터 Go · Plus · Pro 100 · Pro 200 · Pro 500.
    2026-09-29에 Go · Plus · Pro 5x · Pro 20x 넷으로 세웠는데, 이틀 사이 OpenAI가 Pro를 셋으로 갈았다
    (릴리스 노트 2026-09-29 「We’re introducing Pro 500, a new $500/month plan …」). 도움말 「About
    ChatGPT Pro tiers」가 이제 단을 「Pro 100」 · 「Pro 200」 · 「Pro 500」으로 부르고, 카드 이름의 근거였던
    사용량 표 머리 「Pro 5x」 · 「Pro 20x」는 표에서 사라졌다 — 그래서 회사가 쓰는 이름으로 옮겼다.
    주장 id(`chatgpt-pro-price` · `chatgpt-pro-20x-price` …)는 지난 확인 로그가 가리키므로 그대로 둔다.
    Free와 Business · Enterprise는 뺐다(요금 페이지 FAQ 「Go, Free, and Plus plans are designed to be
    used by individuals.」 · 「Business and Enterprise are for businesses.」).
  */
  {
    id: 'chatgpt-go-price',
    subject: { kind: 'vendor', id: 'openai' },
    topic: 'price',
    statement: 'ChatGPT Go 월 구독료',
    /*
      달러가 한 줄에 적힌 곳이 발표 글뿐이다 — 요금 페이지 카드는 「$8」과 「/month」가 두 줄이고
      한국에서 「₩13,000」으로 그려지며, Go 도움말은 값을 안 적는다. **사용량 칸은 안 세운다** —
      Plus · Pro가 쓰는 잣대(Work·Codex의 GPT-6.3 Astra)에 Go 열이 없고, Go 도움말의 「Free and Go
      users both have unlimited everyday text chats.」는 Free와 같다는 말이라 견줄 값이 아니다.
    */
    value: '월 $8',
    planCell: { plan: 'ChatGPT Go', facet: 'fee' },
    tier: 'vendor',
    volatility: 'price',
    source: { label: 'ChatGPT Go 발표 글', url: 'https://openai.com/index/introducing-chatgpt-go/' },
  },
  {
    id: 'chatgpt-plus-price',
    subject: { kind: 'vendor', id: 'openai' },
    topic: 'price',
    statement: 'ChatGPT Plus 월 구독료',
    /*
      **요금제 페이지 대신 도움말이 출처다**(2026-09-29). 요금제 페이지(learn.chatgpt.com/
      docs/pricing)는 여전히 「$20」과 「/month」를 두 조각으로 적어 열 자 하한을 못 넘고,
      openai.com/chatgpt/pricing은 실제 크롬으로는 열리지만(chatgpt.com/pricing으로 넘어간다)
      접속한 나라의 통화로 값을 바꿔 그려 한국에서는 「₩29,000 / month」가 나온다 — 달러
      근거가 못 된다. 도움말 「What is ChatGPT Plus?」는 한 줄에 「Price: $20/month (billed
      monthly).」라고 적는다. 연 결제는 없다고도 적는다.
    */
    value: '월 $20',
    planCell: { plan: 'ChatGPT Plus', facet: 'fee' },
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'ChatGPT Plus 도움말',
      url: 'https://help.openai.com/en/articles/6950777-what-is-chatgpt-plus',
    },
  },
  {
    id: 'chatgpt-pro-price',
    subject: { kind: 'vendor', id: 'openai' },
    topic: 'price',
    statement: 'ChatGPT Pro 100 월 구독료',
    /*
      2026-09-17까지는 「월 $100부터」 한 카드였다(요금 페이지 「From / $100 / /month」). 그 카드는
      이제 세 줄로 갈려 한 줄 근거가 못 되고, 달러가 단마다 한 줄에 적힌 곳이 릴리스 노트
      (2026-09-09 「Updated models and usage limits in ChatGPT Voice」 항목)다.
    */
    value: '월 $100',
    planCell: { plan: 'ChatGPT Pro 100', facet: 'fee' },
    tier: 'vendor',
    volatility: 'price',
    source: { label: 'ChatGPT 릴리스 노트', url: 'https://help.openai.com/en/articles/6825453-chatgpt-release-notes' },
  },
  {
    id: 'chatgpt-pro-20x-price',
    subject: { kind: 'vendor', id: 'openai' },
    topic: 'price',
    statement: 'ChatGPT Pro 200 월 구독료',
    /*
      2026-09-10부터 신규 가입 · 업그레이드가 멈춰 있어 한정어 「신규 가입 일시 중단」을 달았는데,
      **2026-10-01에 걷었다** — 도움말 「Pro 200 is also available for new subscriptions again.」 다만
      새 구독은 사용량이 예전보다 적다(「New subscriptions that aren’t eligible for grandfathering
      include a lower usage allowance.」). 값은 그대로다(「The monthly price remains $200.」).
    */
    value: '월 $200',
    planCell: { plan: 'ChatGPT Pro 200', facet: 'fee' },
    tier: 'vendor',
    volatility: 'price',
    source: { label: 'ChatGPT 릴리스 노트', url: 'https://help.openai.com/en/articles/6825453-chatgpt-release-notes' },
  },
  {
    id: 'chatgpt-pro-500-price',
    subject: { kind: 'vendor', id: 'openai' },
    topic: 'price',
    statement: 'ChatGPT Pro 500 월 구독료',
    /*
      2026-10-01에 더했다. 릴리스 노트 2026-09-29 「A new Pro plan with Astra Ultrafast」 항목이 달러를
      한 줄에 적는다. Pro 가운데 Astra Ultrafast가 드는 것은 이 단뿐이다(「Among Pro plans, Ultrafast
      is available only with Pro 500.」). 출시 때는 웹에서만 가입한다.
    */
    value: '월 $500',
    planCell: { plan: 'ChatGPT Pro 500', facet: 'fee' },
    tier: 'vendor',
    volatility: 'price',
    source: { label: 'ChatGPT 릴리스 노트', url: 'https://help.openai.com/en/articles/6825453-chatgpt-release-notes' },
  },
  /*
    **Google AI 개인 요금제는 넷이다**(2026-09-29) — 싼 것부터 Plus · Pro · Ultra 5x · Ultra 20x.
    그동안 Pro와 「Ultra 월 $99.99부터」 둘만 세워 Plus가 없었고, 2026-05-19에 두 단으로 갈린
    Ultra가 한 카드에 뭉쳐 있었다. 이름은 Google One 도움말의 「Choose between Google AI Ultra 5x
    (20 TB of storage) and Google AI Ultra 20x (30 TB of storage)」를 따른다. 사용량은 요금제마다의
    배수다 — Plus · Pro는 Free 대비, Ultra 둘은 Pro 대비로 적는다(Claude와 같은 꼴). **배수의 출처는
    도움말이다**(2026-12-24) — 구독 페이지가 개편되며 배수가 두 줄로 갈린 표 칸(「Two times / (non-AI plans)」)에만
    남아 원문 한 줄을 못 옮겼다. 도움말은 「2x higher than standard limits」 · 「4x higher than standard limits」 ·
    「5x or 20x higher than AI Pro limits depending on your subscription」을 한 줄씩 적는다.
    값은 미국 경로(`/us/`)의 달러다.
  */
  {
    id: 'gemini-ai-plus-price',
    subject: { kind: 'vendor', id: 'google' },
    topic: 'price',
    statement: 'Google AI Plus 월 구독료',
    value: '월 $4.99',
    planCell: { plan: 'Google AI Plus', facet: 'fee' },
    tier: 'vendor',
    volatility: 'price',
    source: { label: 'Gemini 구독', url: 'https://gemini.google/us/subscriptions/?hl=en' },
  },
  {
    id: 'gemini-ai-plus-usage',
    subject: { kind: 'vendor', id: 'google' },
    topic: 'limit',
    statement: 'Google AI Plus 사용량(Free 대비)',
    value: 'Free의 2배',
    planCell: { plan: 'Google AI Plus', facet: 'usage', note: 'Gemini 앱 사용 한도' },
    tier: 'vendor',
    volatility: 'limit',
    source: { label: 'Gemini 앱 도움말 — 사용 한도', url: 'https://support.google.com/gemini/answer/16275805?hl=en' },
  },
  {
    id: 'gemini-ai-pro-price',
    subject: { kind: 'vendor', id: 'google' },
    topic: 'price',
    statement: 'Google AI Pro 월 구독료',
    value: '월 $19.99',
    planCell: { plan: 'Google AI Pro', facet: 'fee' },
    tier: 'vendor',
    volatility: 'price',
    source: { label: 'Gemini 구독', url: 'https://gemini.google/us/subscriptions/?hl=en' },
  },
  {
    id: 'gemini-ai-pro-usage',
    subject: { kind: 'vendor', id: 'google' },
    topic: 'limit',
    statement: 'Google AI Pro 사용량(Free 대비)',
    value: 'Free의 4배',
    planCell: { plan: 'Google AI Pro', facet: 'usage', note: 'Gemini 앱 사용 한도' },
    tier: 'vendor',
    volatility: 'limit',
    source: { label: 'Gemini 앱 도움말 — 사용 한도', url: 'https://support.google.com/gemini/answer/16275805?hl=en' },
  },
  {
    id: 'gemini-ai-ultra-price',
    subject: { kind: 'vendor', id: 'google' },
    topic: 'price',
    statement: 'Google AI Ultra 5x 월 구독료',
    /* 「월 $99.99부터」는 할인이 아니라 두 단을 묶은 표기였다. 구독 페이지가 단마다 한 줄씩 적는다. */
    value: '월 $99.99',
    planCell: { plan: 'Google AI Ultra 5x', facet: 'fee' },
    tier: 'vendor',
    volatility: 'price',
    source: { label: 'Gemini 구독', url: 'https://gemini.google/us/subscriptions/?hl=en' },
  },
  {
    id: 'gemini-ai-ultra-usage',
    subject: { kind: 'vendor', id: 'google' },
    topic: 'limit',
    statement: 'Google AI Ultra 5x 사용량(Pro 대비)',
    value: 'Pro의 5배',
    planCell: { plan: 'Google AI Ultra 5x', facet: 'usage', note: 'Gemini 앱 사용 한도' },
    tier: 'vendor',
    volatility: 'limit',
    source: { label: 'Gemini 앱 도움말 — 사용 한도', url: 'https://support.google.com/gemini/answer/16275805?hl=en' },
  },
  {
    id: 'gemini-ai-ultra-20x-price',
    subject: { kind: 'vendor', id: 'google' },
    topic: 'price',
    statement: 'Google AI Ultra 20x 월 구독료',
    value: '월 $199.99',
    planCell: { plan: 'Google AI Ultra 20x', facet: 'fee' },
    tier: 'vendor',
    volatility: 'price',
    source: { label: 'Gemini 구독', url: 'https://gemini.google/us/subscriptions/?hl=en' },
  },
  {
    id: 'gemini-ai-ultra-20x-usage',
    subject: { kind: 'vendor', id: 'google' },
    topic: 'limit',
    statement: 'Google AI Ultra 20x 사용량(Pro 대비)',
    value: 'Pro의 20배',
    planCell: { plan: 'Google AI Ultra 20x', facet: 'usage', note: 'Gemini 앱 사용 한도' },
    tier: 'vendor',
    volatility: 'limit',
    source: { label: 'Gemini 앱 도움말 — 사용 한도', url: 'https://support.google.com/gemini/answer/16275805?hl=en' },
  },
  {
    id: 'claude-max-price',
    subject: { kind: 'vendor', id: 'anthropic' },
    topic: 'price',
    statement: 'Claude Max 월 구독료',
    /*
      **요금제 페이지 대신 도움말이 출처다**(2026-09-29). claude.com/pricing의 Max 카드는
      「$100」과 「Per month」가 두 조각이라 한 줄로 열 자를 못 넘고, 접속한 나라에 따라
      값을 바꿔 그린다(한국에서 열면 부가세가 붙는다). 도움말이 한 줄로 적는다 — 「The Max plan is
      available for $100 per month.」, 「The Ultra plan is available for $200 per month.」.
      웹 구독 기준이고 월 결제만 있다.
    */
    value: '월 $100',
    planCell: { plan: 'Claude Max', facet: 'fee' },
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Claude Max 도움말',
      url: 'https://support.claude.com/en/articles/11049741-what-is-the-max-plan',
    },
  },
  {
    id: 'claude-max-20x-price',
    subject: { kind: 'vendor', id: 'anthropic' },
    topic: 'price',
    statement: 'Claude Ultra 월 구독료',
    value: '월 $200',
    planCell: { plan: 'Claude Ultra', facet: 'fee' },
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Claude Ultra 도움말',
      url: 'https://support.claude.com/en/articles/17728952-what-is-the-ultra-plan',
    },
  },
  {
    id: 'chatgpt-astra-limit',
    subject: { kind: 'vendor', id: 'openai' },
    topic: 'limit',
    statement: 'ChatGPT Plus의 GPT-6.3 Astra 사용량(Work·Codex, 5시간당)',
    /*
      **이름을 고쳤다**(2026-09-29). 요금 페이지의 사용량 표는 Chat이 아니라 Work·Codex의
      「local messages per five-hour period」 **추정치**다(「These estimates are not fixed
      message limits」). Plus의 Chat에는 Astra가 없다 — 도움말 「Plus includes Astra in Work
      and Codex, but not GPT-6 Pro in Chat.」 표의 Plus 칸이 범위라 그대로 싣고
      추정이라고 붙인다. 주간 한도가 따로 걸릴 수 있다(「Weekly limits may also apply.」).

      **잣대를 GPT-6.3 Astra로 옮겼다**(2026-12-29, 사람이 정했다). 그 전에는 GPT-6 Astra 행(「5-45」)이었는데
      대표 모델이 6.3으로 바뀌었다. 한도가 는 것이 아니라 보는 행이 바뀐 것이다(6 Astra 행은 그대로 「5-45」).
      Pro 셋은 모델을 안 가리는 문장이 근거라 이름만 함께 옮겼다.
    */
    value: '18~150회(추정)',
    planCell: { plan: 'ChatGPT Plus', facet: 'usage', note: 'Astra · Work·Codex 5시간당' },
    tier: 'vendor',
    volatility: 'limit',
    source: { label: 'ChatGPT 요금제', url: 'https://learn.chatgpt.com/docs/pricing' },
  },
  {
    id: 'chatgpt-pro-5x-astra-limit',
    subject: { kind: 'vendor', id: 'openai' },
    topic: 'limit',
    statement: 'ChatGPT Pro 100의 GPT-6.3 Astra 사용량(Work·Codex, 5시간당)',
    /*
      2026-09-29까지는 Plus와 같은 표 행의 Pro 5x 칸(「25-225」)이었다. **2026-10-01에 표에서 Pro 열이
      사라졌다** — 표 위 문장이 「The estimates below show local messages per five-hour period for Plus
      and Standard Business. Pro plans currently have no five-hour limit.」로 바뀌었다. 「currently」라
      다시 생길 수 있고, 주간 한도는 따로 걸릴 수 있다(「Weekly limits may also apply.」). Pro 셋 사이의
      차이는 도움말이 수 없이 「Pro 200 includes more usage than Pro 100. Pro 500 offers the highest
      included usage of the three plans.」라고만 적는다.
    */
    value: '5시간 한도 없음',
    planCell: { plan: 'ChatGPT Pro 100', facet: 'usage', note: 'Astra · Work·Codex 5시간당' },
    tier: 'vendor',
    volatility: 'limit',
    source: { label: 'ChatGPT 요금제', url: 'https://learn.chatgpt.com/docs/pricing' },
  },
  {
    id: 'chatgpt-pro-20x-astra-limit',
    subject: { kind: 'vendor', id: 'openai' },
    topic: 'limit',
    statement: 'ChatGPT Pro 200의 GPT-6.3 Astra 사용량(Work·Codex, 5시간당)',
    value: '5시간 한도 없음',
    planCell: { plan: 'ChatGPT Pro 200', facet: 'usage', note: 'Astra · Work·Codex 5시간당' },
    tier: 'vendor',
    volatility: 'limit',
    source: { label: 'ChatGPT 요금제', url: 'https://learn.chatgpt.com/docs/pricing' },
  },
  {
    id: 'chatgpt-pro-500-astra-limit',
    subject: { kind: 'vendor', id: 'openai' },
    topic: 'limit',
    statement: 'ChatGPT Pro 500의 GPT-6.3 Astra 사용량(Work·Codex, 5시간당)',
    value: '5시간 한도 없음',
    planCell: { plan: 'ChatGPT Pro 500', facet: 'usage', note: 'Astra · Work·Codex 5시간당' },
    tier: 'vendor',
    volatility: 'limit',
    source: { label: 'ChatGPT 요금제', url: 'https://learn.chatgpt.com/docs/pricing' },
  },
  {
    id: 'gemini-app-limit',
    subject: { kind: 'vendor', id: 'google' },
    topic: 'limit',
    statement: 'Gemini 앱 사용 한도 초기화 기준',
    /*
      구독 페이지 각주 「Usage access limits in the Gemini app」의 한 문장(2026-09-29). 같은
      문장이 도움말(support.google.com/gemini/answer/16275805) 머리에도 있다. **롤링인지 고정
      시각인지는 원문이 말하지 않으므로** 「롤링」이라 적지 않는다. 한도는 연산량 기준이다
      (프롬프트 복잡도·쓰는 기능·대화 길이).
    */
    value: '5시간마다 초기화 · 주간 한도가 따로 있다',
    tier: 'vendor',
    volatility: 'limit',
    source: { label: 'Gemini 구독', url: 'https://gemini.google/us/subscriptions/?hl=en' },
  },

  /* ── 팁 ── 이 서랍이 실제로 파는 것. 값이 아니라 행동을 바꾸는 문장이다. ── */
  {
    id: 'claude-code-tip-01',
    subject: { kind: 'product', id: 'claude-code' },
    topic: 'habit',
    group: 'cut',
    aim: 'save',
    statement: '관계없는 일로 넘어가면 `/clear`로 대화를 비우고 새로 시작한다.',
    detail: '남은 옛 맥락은 이후 모든 메시지마다 다시 실려 나간다. 두 번 고쳐 줬는데도 안 되면 그때도 이어 붙이지 말고 `/clear` 뒤에 배운 것을 넣어 다시 묻는 편이 싸다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Claude Code Docs — Manage costs effectively', url: 'https://code.claude.com/docs/en/costs' },
  },
  {
    id: 'claude-code-tip-02',
    subject: { kind: 'product', id: 'claude-code' },
    topic: 'habit',
    group: 'model',
    aim: 'save',
    statement: '모델과 추론 강도(`effort`)는 세션 맨 앞에서 정하고 도중에 바꾸지 않는다.',
    detail: '모델마다·강도마다 캐시가 따로다. 중간에 바꾸면 다음 요청이 대화 전체를 캐시 없이 다시 읽는다 — 내용이 한 글자도 안 바뀌었어도 그렇다. 모델은 예외가 없고 강도는 대부분의 모델에서 갈린다(Opus 5.5와 Fable 5.1은 API 키·구독에서 강도를 바꿔도 캐시가 남는다).',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Claude Code Docs — How Claude Code uses prompt caching', url: 'https://code.claude.com/docs/en/prompt-caching' },
  },
  {
    id: 'claude-code-tip-03',
    subject: { kind: 'product', id: 'claude-code' },
    topic: 'habit',
    group: 'cut',
    aim: 'save',
    statement: '이어 갈 일에서 컨텍스트 창이 차오르면 자동 압축을 기다리지 말고 `/compact`을 직접 친다.',
    detail: '압축은 대화 층의 캐시를 반드시 깨므로 비용이 어차피 한 번은 든다. 그 비용을 일의 한가운데가 아니라 작업과 작업 사이에 치르게 고르는 것이다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Claude Code Docs — How Claude Code uses prompt caching', url: 'https://code.claude.com/docs/en/prompt-caching' },
  },
  {
    id: 'claude-code-tip-04',
    subject: { kind: 'product', id: 'claude-code' },
    topic: 'habit',
    group: 'cut',
    aim: 'save',
    statement: '가던 길을 통째로 버릴 때는 `/compact` 대신 `/rewind`로 되감는다.',
    detail: '되감기는 이미 캐시에 있는 접두사까지 잘라 내는 것이라 캐시를 그대로 탄다. 압축은 없던 접두사를 새로 만든다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Claude Code Docs — How Claude Code uses prompt caching', url: 'https://code.claude.com/docs/en/prompt-caching' },
  },
  {
    id: 'claude-code-tip-05',
    subject: { kind: 'product', id: 'claude-code' },
    topic: 'habit',
    group: 'model',
    aim: 'save',
    statement: '대화가 길어진 뒤에는 쉬운 질문이라도 싼 모델로 갈아타지 않는다 — 갈아타는 쪽이 더 비싸다.',
    detail: '모델을 바꾸면 그 시점까지의 전체 대화를 캐시 없이 다시 읽는다. 쌓인 컨텍스트가 클수록 갈아타는 값이 그냥 비싼 모델로 답하는 값을 넘는다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Anthropic 블로그 — Lessons from building Claude Code: Prompt caching is everything', url: 'https://claude.com/blog/lessons-from-building-claude-code-prompt-caching-is-everything' },
  },
  {
    id: 'claude-code-tip-06',
    subject: { kind: 'product', id: 'claude-code' },
    topic: 'habit',
    group: 'feed',
    aim: 'save',
    statement: '테스트 실행·문서 수집·로그 처리처럼 출력이 긴 일은 서브에이전트에 맡긴다.',
    detail: '장황한 중간 출력이 자식 컨텍스트에 남고 본 대화에는 요약만 돌아온다. 본 대화는 그 요약만 이후 모든 턴에 다시 싣는다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Claude Code Docs — Manage costs effectively', url: 'https://code.claude.com/docs/en/costs' },
  },
  {
    id: 'claude-code-tip-07',
    subject: { kind: 'product', id: 'claude-code' },
    topic: 'habit',
    group: 'load',
    aim: 'save',
    statement: '`CLAUDE.md`는 200줄 아래로 유지하고, 가끔 쓰는 워크플로는 스킬로 옮긴다.',
    detail: '`CLAUDE.md`는 세션 시작마다 통째로 실린다 — PR 리뷰나 마이그레이션 절차를 적어 두면 무관한 일을 할 때도 그 토큰을 낸다. 스킬은 부를 때만 올라온다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Claude Code Docs — Manage costs effectively', url: 'https://code.claude.com/docs/en/costs' },
  },
  {
    id: 'claude-code-tip-08',
    subject: { kind: 'product', id: 'claude-code' },
    topic: 'habit',
    group: 'load',
    aim: 'save',
    statement: 'GitHub·AWS 같은 외부 서비스는 MCP 서버 대신 `gh`·`aws` 같은 CLI로 부른다.',
    detail: 'CLI는 도구 목록을 컨텍스트에 한 줄도 안 얹는다. 안 쓰는 MCP 서버는 `/mcp`로 꺼 두고, 무엇이 자리를 먹는지는 `/context`로 본다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Claude Code Docs — Manage costs effectively', url: 'https://code.claude.com/docs/en/costs' },
  },
  {
    id: 'claude-code-tip-09',
    subject: { kind: 'product', id: 'claude-code' },
    topic: 'habit',
    group: 'feed',
    aim: 'save',
    statement: '대화에 남길 필요 없는 곁가지 질문은 `/btw`로 묻는다.',
    detail: '답이 대화 기록에 아예 안 들어가므로, 하나 확인하자고 컨텍스트를 불리지 않는다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Claude Code Docs — Best practices for Claude Code', url: 'https://code.claude.com/docs/en/best-practices' },
  },
  {
    id: 'claude-cowork-tip-01',
    subject: { kind: 'product', id: 'claude-cowork' },
    topic: 'habit',
    group: 'cut',
    aim: 'save',
    statement: '새 일은 이어 붙이지 말고 새 대화에서 시작한다.',
    detail: '메시지를 하나 보낼 때마다 그 대화 전체를 다시 읽는다. 세 가지 일이 한 대화에 섞여 있으면 네 번째 메시지가 셋의 값을 다 치른다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Anthropic 블로그 — Working with Claude Fable 5 in Claude Cowork', url: 'https://claude.com/blog/working-with-claude-fable-5-in-claude-cowork' },
  },
  {
    id: 'claude-cowork-tip-02',
    subject: { kind: 'product', id: 'claude-cowork' },
    topic: 'habit',
    group: 'load',
    aim: 'save',
    statement: '걸어 둔 예약 작업 목록을 가끔 열어 안 쓰는 것을 끈다.',
    detail: '예약 작업도 사용량을 먹는다 — 손을 안 대고 있는 동안에도 제 주기마다 돈다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Anthropic 블로그 — Working with Claude Fable 5 in Claude Cowork', url: 'https://claude.com/blog/working-with-claude-fable-5-in-claude-cowork' },
  },
  {
    id: 'claude-cowork-tip-03',
    subject: { kind: 'product', id: 'claude-cowork' },
    topic: 'habit',
    group: 'brief',
    aim: 'well',
    statement: '시작하기 전에 「내 요청을 다시 말해 보고, 궁금한 걸 다 물어봐」를 프롬프트에 붙인다.',
    detail: '어긋난 채로 결과물을 다 만들고 나서 고치는 것이 가장 비싸다. 빠진 조건을 앞에서 드러내면 다시 돌리는 횟수가 준다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Anthropic 블로그 — Best practices for getting started with Claude Cowork', url: 'https://claude.com/blog/best-practices-for-getting-started-with-claude-cowork' },
  },
  {
    id: 'codex-tip-01',
    subject: { kind: 'product', id: 'codex' },
    topic: 'habit',
    group: 'steer',
    aim: 'well',
    statement: '같은 문제의 연속이면 대개 새 채팅을 열지 않고 이어 간다 — 채팅은 길이가 아니라 결과물 단위로 나눈다.',
    detail: '같은 채팅에 머물면 추론 흐름이 그대로 남는다. 반대로 프로젝트 하나를 채팅 하나로 끌고 가는 것은 흔한 실수다 — 컨텍스트가 부풀고 시간이 갈수록 결과가 나빠진다. 일이 실제로 갈라질 때만 가지를 치고, CLI에서는 `/fork`가 원본 기록을 남긴 채 새 채팅을 만든다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'ChatGPT Learn — Best practices', url: 'https://learn.chatgpt.com/guides/best-practices' },
  },
  {
    id: 'codex-tip-02',
    subject: { kind: 'product', id: 'codex' },
    topic: 'habit',
    group: 'cut',
    aim: 'save',
    statement: '긴 실행 뒤 컨텍스트가 차오르면 `/compact`으로 앞 대화를 요약해 토큰을 비운다.',
    detail: '`/compact`은 앞 턴들을 요약으로 갈아 끼워 핵심을 남긴 채 컨텍스트를 비운다. 비우기와 줄이기는 다른 동작이다 — `/new`는 같은 CLI 세션 안에서 컨텍스트만 새로 시작하고 `/clear`는 터미널 화면까지 함께 지우며, 둘 다 맥락을 통째로 버리므로 다시 설명해야 한다. Codex는 자동으로도 압축한다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'ChatGPT Learn — Developer commands (CLI)', url: 'https://learn.chatgpt.com/docs/developer-commands?surface=cli' },
  },
  {
    id: 'codex-tip-03',
    subject: { kind: 'product', id: 'codex' },
    topic: 'habit',
    group: 'load',
    aim: 'save',
    statement: '`AGENTS.md`는 짧고 정확하게 쓴다 — 프롬프트에 되풀이하던 규칙만 옮기고 막연한 규칙은 넣지 않는다.',
    detail: '`AGENTS.md`는 실행할 때마다 자동으로 컨텍스트에 실리므로 같은 지침을 턴마다 다시 적을 필요가 없다. 대신 파일이 부풀면 그 비용도 매 턴 나간다. 규칙은 처음부터 다 적지 말고 같은 실수가 되풀이될 때 더하고, 커지면 본문은 간결하게 두고 계획·리뷰·아키텍처 같은 작업별 마크다운을 참조시킨다. 여러 파일을 합친 크기에도 상한이 있다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'ChatGPT Learn — Best practices', url: 'https://learn.chatgpt.com/guides/best-practices' },
  },
  {
    id: 'codex-tip-04',
    subject: { kind: 'product', id: 'codex' },
    topic: 'habit',
    group: 'feed',
    aim: 'save',
    statement: '서브에이전트는 토큰을 더 쓰므로 탐색·테스트·요약 같은 읽기 작업부터 병렬로 맡기고, 여럿이 동시에 코드를 고치게 하는 일은 조심한다.',
    detail: '에이전트마다 제 모델·도구 호출을 따로 돌리므로 같은 일을 단일 에이전트로 할 때보다 토큰을 더 쓴다. 여럿이 동시에 코드를 고치면 서로 충돌하거나 조율 비용이 커질 수 있다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'ChatGPT Learn — Subagents', url: 'https://learn.chatgpt.com/docs/agent-configuration/subagents' },
  },
  {
    id: 'codex-tip-05',
    subject: { kind: 'product', id: 'codex' },
    topic: 'habit',
    group: 'feed',
    aim: 'save',
    statement: '탐색 노트·테스트 로그·스택 트레이스 같은 중간 출력은 주 채팅에 쌓지 말고 서브에이전트에 맡겨 요약만 돌려받는다.',
    detail: '요구사항·제약·결정을 정하는 주 채팅이 중간 산출물로 덮이면 쓸모 있는 정보가 묻히는 컨텍스트 오염과 컨텍스트 로트가 생겨 세션이 갈수록 부정확해진다. 컨텍스트 창이 커도 마찬가지다. 수백만 토큰짜리 문서 분석처럼 큰 일은 쪼개 돌리고 주 채팅에는 추려낸 결론만 올린다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'ChatGPT Learn — Subagents', url: 'https://learn.chatgpt.com/docs/agent-configuration/subagents' },
  },
  {
    id: 'codex-tip-06',
    subject: { kind: 'product', id: 'codex' },
    topic: 'habit',
    group: 'brief',
    aim: 'well',
    statement: '복잡하거나 말로 설명하기 어려운 일은 바로 시키지 말고 `/plan`으로 계획부터 세우게 한다.',
    detail: '계획 모드에서 Codex가 맥락을 모으고 되물어 계획을 세운 뒤 구현에 들어간다(`/plan` 또는 `Shift+Tab`). 무엇을 만들지 흐릿할 때는 「나를 인터뷰하고 내 가정을 반박하라」고 시켜 요구를 구체화한 다음 코드를 쓰게 한다. 다단계·복잡한 작업에서 계획을 건너뛰는 것은 흔한 실수다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'ChatGPT Learn — Best practices', url: 'https://learn.chatgpt.com/guides/best-practices' },
  },
  {
    id: 'openai-tip-01',
    subject: { kind: 'vendor', id: 'openai' },
    topic: 'habit',
    group: 'model',
    aim: 'save',
    statement: '추론 강도는 필요한 결과가 나오는 가장 낮은 단계에서 시작하고 모자랄 때만 올린다.',
    detail: '강도를 올리면 복잡한 일에서 품질이 좋아질 수 있지만 시간이 더 걸리고 토큰을 더 쓴다. 단계별 기준은 Light(CLI는 Low)가 범위가 분명한 빠른 일, Medium이 계획이 더 필요한 일, High·Extra High가 단계·소스·트레이드오프가 많은 어려운 일이다. Max·Ultra는 대부분의 작업에 필요 없고, Ultra는 일을 의미 있는 조각으로 나눌 수 있을 때만 고른다. GPT-5.5의 강도와 GPT-5.6의 강도는 정확히 대응하지 않으므로 익숙한 일을 한 단 낮춰 보고 맞춘다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'ChatGPT Learn — Models', url: 'https://learn.chatgpt.com/docs/models' },
  },
  {
    id: 'openai-tip-02',
    subject: { kind: 'vendor', id: 'openai' },
    topic: 'habit',
    group: 'feed',
    aim: 'save',
    audience: 'api',
    statement: '앞 턴을 고쳐 쓰지 말고 뒤에 덧붙이고, 고정 지침과 공유 참고자료를 맨 앞에 둔다.',
    detail: '접두사가 그대로일 때만 캐시가 맞는다. 여러 턴짜리에서는 처음 지침만 캐싱하는 것보다 자라나는 대화 기록을 통째로 재사용하는 쪽이 아끼는 입력 토큰이 더 크다. 도구는 정의·순서·스키마를 그대로 두고, 잠시 막고 싶으면 정의를 빼지 말고 `tool_choice`를 `none`으로 둔다. 모델·도구·`reasoning.effort`·`text.verbosity`·컨텍스트 관리 설정을 바꾸면 그 지점 뒤로는 캐시가 안 맞는다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'OpenAI API — Prompt caching', url: 'https://developers.openai.com/api/docs/guides/prompt-caching' },
  },
  {
    id: 'chatgpt-work-tip-01',
    subject: { kind: 'product', id: 'chatgpt-work' },
    topic: 'habit',
    group: 'feed',
    aim: 'save',
    statement: '업무 작업에는 소스를 통째로 붙이지 말고 관련 있는 것만 넣고, 필요하면 기간도 좁혀 준다.',
    detail: 'Work 작업은 크레딧을 쓴다. 관련 소스만 넣고 필요하면 기간도 좁히는 것이 그 크레딧을 효율적으로 쓰는 방법 중 하나다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'ChatGPT Learn — Prompting', url: 'https://learn.chatgpt.com/docs/prompting' },
  },
  {
    id: 'chatgpt-work-tip-02',
    subject: { kind: 'product', id: 'chatgpt-work' },
    topic: 'habit',
    group: 'feed',
    aim: 'save',
    statement: '짧은 질문·리라이트·브레인스토밍은 Work로 보내지 않고, 소스·도구가 여럿이거나 여러 단계를 거치거나 무언가를 바꾸거나 큰 결과물을 만드는 일에 보낸다.',
    detail: 'Work 작업은 크레딧을 쓰므로 짧은 일은 Chat이 맞다. 대신 시간을 아끼거나 품질을 올리거나 중요한 결정을 돕는 일이면 크레딧을 더 써도 값어치를 할 수 있다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'ChatGPT Learn — Prompting', url: 'https://learn.chatgpt.com/docs/prompting' },
  },
  {
    id: 'chatgpt-tip-01',
    subject: { kind: 'product', id: 'chatgpt' },
    topic: 'habit',
    group: 'cut',
    aim: 'save',
    statement: '산출물이 달라지면 채팅을 나누고, 여러 채팅이 함께 쓰는 파일·지침은 프로젝트에 둔다.',
    detail: '프로젝트가 파일·지침·연결 소스를 채팅들에 공유하므로 채팅을 나눠도 맥락을 다시 붙여 넣지 않는다. 반대로 여러 단계를 거치는 한 가지 일은 같은 채팅에서 이어 간다 — 같은 맥락이 있어야 다음 걸음과 완료 시점을 판단한다. 한 요청에만 필요한 파일은 프로젝트가 아니라 그 채팅에 직접 붙인다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'ChatGPT Learn — Projects and chats', url: 'https://learn.chatgpt.com/docs/projects' },
  },
  {
    id: 'chatgpt-tip-02',
    subject: { kind: 'product', id: 'chatgpt' },
    topic: 'habit',
    group: 'load',
    aim: 'save',
    statement: '채팅마다 되풀이해 적는 선호는 설정 > 개인 맞춤의 커스텀 인스트럭션으로 올린다.',
    detail: '역할·말투·형식처럼 모든 대화에 걸리는 선호를 한 번 적어 두면 새 대화마다 자동으로 실려 프롬프트 앞머리를 다시 쓰지 않는다. 그러면 프롬프트에는 그 채팅에만 걸리는 것이 남는다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'ChatGPT Learn — Prompting', url: 'https://learn.chatgpt.com/docs/prompting' },
  },
  {
    id: 'gemini-app-tip-01',
    subject: { kind: 'product', id: 'gemini-app' },
    topic: 'habit',
    group: 'load',
    aim: 'save',
    statement: '매번 다시 적는 긴 지침은 Gem으로 저장하고 대화는 짧은 요청만 보낸다.',
    detail: '되풀이하는 작업의 역할·어조·출력 형식을 Gem에 한 번 넣어 두면 매 대화 첫머리에 같은 문단을 다시 붙여 넣지 않아도 된다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Gemini app — Gems 소개', url: 'https://gemini.google/overview/gems/' },
  },
  {
    id: 'gemini-app-tip-02',
    subject: { kind: 'product', id: 'gemini-app' },
    topic: 'habit',
    group: 'brief',
    aim: 'well',
    statement: 'Deep Research는 돌리기 전에 조사 계획을 먼저 고친다.',
    detail: '프롬프트를 넣으면 Gemini가 다중 포인트 조사 계획을 먼저 내놓고, 그 계획은 실행 전에 사용자가 직접 손볼 수 있다. 엉뚱한 범위로 한 번 다 돌린 뒤 다시 시키는 것이 Deep Research에서 가장 비싼 실수다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Gemini app — Deep Research 소개', url: 'https://gemini.google/overview/deep-research/' },
  },
  {
    id: 'antigravity-tip-01',
    subject: { kind: 'product', id: 'antigravity' },
    topic: 'habit',
    group: 'cut',
    aim: 'save',
    statement: '작업 파일은 살리고 대화만 비울 때는 `previous_interaction_id`를 빼고 `environment`만 넘긴다.',
    detail: '대화 컨텍스트와 샌드박스 상태는 서로 다른 축이다. 컨텍스트가 지저분해졌다고 통째로 새로 시작하면 설치한 패키지와 만든 파일까지 날아가 다시 만드는 토큰이 든다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Gemini API — Managed Agents Quickstart', url: 'https://ai.google.dev/gemini-api/docs/managed-agents-quickstart' },
  },
  {
    id: 'antigravity-tip-02',
    subject: { kind: 'product', id: 'antigravity' },
    topic: 'habit',
    group: 'load',
    aim: 'save',
    statement: '오래 가는 지침은 `AGENTS.md`에 두고 `system_instruction`에는 호출마다 바뀌는 것만 적는다.',
    detail: '둘은 더해져서 함께 적용되므로 같은 내용을 양쪽에 적으면 매 호출마다 두 벌이 들어간다. 페르소나·긴 가이드라인은 코드와 함께 버전 관리되는 `AGENTS.md`로 내리고, 호출별 조정만 인라인으로 넘긴다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Gemini API — Building managed agents', url: 'https://ai.google.dev/gemini-api/docs/custom-agents' },
  },
  /*
    **Gemini API 문서에서 긷은 여섯은 `audience: 'api'`다**(2026-09-28). 캐시·
    `thinking_level`·`media_resolution`은 API를 직접 부르는 사람만 만질 수 있어,
    회사 주체라도 API 표면이 있는 제품(`Product.apiTips`)에만 선다. 같은 날 01~03(캐시
    둘과 질문 위치 하나)과 `openai-tip-02`를 `load`에서 `feed`로 옮겼다 — 도구를 갖추는
    일이 아니라 넣는 자료의 순서·묶음이다.
  */
  {
    id: 'google-tip-01',
    subject: { kind: 'vendor', id: 'google' },
    topic: 'habit',
    group: 'feed',
    aim: 'save',
    audience: 'api',
    statement: '크고 여러 요청에 공통인 내용은 프롬프트 맨 앞에 몰아 둔다.',
    detail: '암묵 캐싱은 접두사가 같을 때 걸린다. 공통 자료를 뒤에 두거나 요청마다 순서를 바꾸면 접두사가 깨져 캐시가 안 붙는다. 캐싱에는 모델마다 정한 최소 입력 토큰 수가 있어, 그보다 짧은 요청은 캐시가 안 걸린다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Gemini API — Context caching', url: 'https://ai.google.dev/gemini-api/docs/interactions/caching' },
  },
  {
    id: 'google-tip-02',
    subject: { kind: 'vendor', id: 'google' },
    topic: 'habit',
    group: 'feed',
    aim: 'save',
    audience: 'api',
    statement: '같은 자료를 두고 물을 것이 여럿이면 짧은 시간 안에 몰아서 보낸다.',
    detail: '캐시는 시간이 지나면 식는다. 같은 접두사를 쓰는 질문을 하루에 흩어 보내면 매번 전액을 내고, 붙여서 보내면 뒤의 요청들이 캐시 적중으로 깎인다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Gemini API — Context caching', url: 'https://ai.google.dev/gemini-api/docs/interactions/caching' },
  },
  {
    id: 'google-tip-03',
    subject: { kind: 'vendor', id: 'google' },
    topic: 'habit',
    group: 'feed',
    aim: 'save',
    audience: 'api',
    statement: '컨텍스트가 길면 질문은 자료 앞이 아니라 맨 뒤에 붙인다.',
    detail: '긴 컨텍스트에서 질문을 앞에 두면 답 품질이 떨어져 되묻게 되고, 되묻는 한 번이 그 긴 컨텍스트를 통째로 다시 태운다. 캐시 접두사 규칙과도 같은 방향이다 — 공통 자료가 앞, 그날의 질문이 뒤다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Gemini API — Long context', url: 'https://ai.google.dev/gemini-api/docs/long-context' },
  },
  {
    id: 'google-tip-04',
    subject: { kind: 'vendor', id: 'google' },
    topic: 'habit',
    group: 'model',
    aim: 'save',
    audience: 'api',
    statement: '출력이 긴 작업에서는 모델에게 덜 생각하라고 명시한다.',
    detail: '긴 글을 뽑는 일은 사고 토큰이 아니라 출력 토큰이 일한다. 사고를 줄이라고 적어 두면 같은 결과에 토큰이 덜 든다. `max_output_tokens`를 조이는 것으로 대신하면 사고와 출력이 함께 잘려 답이 끊긴다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Gemini API — Thinking', url: 'https://ai.google.dev/gemini-api/docs/thinking' },
  },
  {
    id: 'google-tip-05',
    subject: { kind: 'vendor', id: 'google' },
    topic: 'habit',
    group: 'model',
    aim: 'save',
    audience: 'api',
    statement: 'Gemini 3으로 옮길 때는 chain-of-thought 프롬프트를 걷어내고 `thinking_level: "high"`로 대신한다.',
    detail: '2.5에서 추론을 끌어내려고 붙여 둔 단계별 지시 문단이 3에서는 중복이다. 프롬프트를 단순하게 줄이면 매 호출의 입력이 그만큼 줄고 모델이 헤매지도 않는다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Gemini API — Gemini 3 developer guide', url: 'https://ai.google.dev/gemini-api/docs/gemini-3' },
  },
  {
    id: 'google-tip-06',
    subject: { kind: 'vendor', id: 'google' },
    topic: 'habit',
    group: 'feed',
    aim: 'save',
    audience: 'api',
    statement: 'PDF·영상으로 컨텍스트 창이 넘치면 `media_resolution`을 명시적으로 낮춘다.',
    detail: 'Gemini 3은 기본 해상도가 올라가 같은 PDF가 2.5보다 토큰을 더 먹을 수 있다.',
    /* 팁은 셀 값이 아니라 행동을 바꾸는 문장이라 `value`가 빕니다. */
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: { label: 'Gemini API — Gemini 3 developer guide', url: 'https://ai.google.dev/gemini-api/docs/gemini-3' },
  },

  /* ─────────────────────────────────────────────────────────────────
     잘 쓰기 — `aim: 'well'`.

     **같은 값을 내고 더 나은 결과를 얻는 팁입니다.** 위의 아끼기와 가르는 질문은
     하나입니다 — 이 팁을 따르면 싸지나, 좋아지나. 여기 것들은 오히려 턴을 더
     쓰는 쪽이 많습니다(계획 모드·리뷰어·인터뷰). 그래도 권하는 이유는 「그럴듯한데
     틀린」 결과를 거르기 때문입니다.

     2026-09-17에 벤더 공식 문서 아홉 곳에서 긷었습니다. 긷은 것을 그대로 믿지 않고
     **같은 페이지를 다시 열어 원문이 글자 그대로 있는지 대조**했고, 거기서 여덟이
     걸러졌습니다 — 부풀림 여섯, 「오늘 당장 할 것이 없다」 둘입니다.
     ───────────────────────────────────────────────────────────────── */
  {
    id: 'claude-code-well-01',
    subject: { kind: 'product', id: 'claude-code' },
    topic: 'habit',
    group: 'verdict',
    aim: 'well',
    statement: '일을 맡길 때 통과·실패가 나오는 확인 수단을 같이 준다 — 세션 내내 걸려면 `/goal`에 조건으로 둔다.',
    detail: '확인이 없으면 「다 된 것 같다」가 유일한 신호라 사람이 검증 고리를 대신한다. 테스트·빌드 종료 코드·스크린샷 비교처럼 Claude가 대화에서 읽을 수 있는 통과·실패를 주면 스스로 돌려 보고 고치기를 되풀이한다. 한 프롬프트 안에 「돌려 보고 고쳐라」로 붙이는 것이 가장 싸고, 세션 내내 걸려면 `/goal` 조건이 매 턴 다시 검사한다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'Claude Code Docs — Best practices',
      url: 'https://code.claude.com/docs/en/best-practices',
    },
  },
  {
    id: 'claude-code-well-02',
    subject: { kind: 'product', id: 'claude-code' },
    topic: 'habit',
    group: 'brief',
    aim: 'well',
    statement: '접근이 불확실하거나 파일 여럿을 건드리는 일은 `Shift+Tab`으로 계획 모드에 들어가 계획부터 받는다.',
    detail: '곧바로 코딩에 들어가면 엉뚱한 문제를 푼 코드가 나온다. 계획 모드에서는 파일을 안 고치고 읽고 답하기만 하므로 방향을 먼저 바로잡을 수 있다. 다만 계획에도 값이 붙는다 — 한 문장으로 diff를 설명할 수 있으면 건너뛴다. `Ctrl+G`를 누르면 계획을 에디터에서 직접 고친 뒤 실행시킬 수 있다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'Claude Code Docs — Best practices',
      url: 'https://code.claude.com/docs/en/best-practices',
    },
  },
  {
    id: 'claude-code-well-03',
    subject: { kind: 'product', id: 'claude-code' },
    topic: 'habit',
    group: 'brief',
    aim: 'well',
    statement: '큰 기능은 곧바로 시키지 말고 나를 인터뷰하게 해 `SPEC.md`를 받고, 실행은 그 파일만 든 새 세션에서 한다.',
    detail: '인터뷰는 내가 아직 안 정한 것을 묻는다 — 구현·UI·엣지 케이스·트레이드오프. 쓸 만한 스펙은 자족적이다: 관련 파일과 인터페이스를 이름으로 적고, 범위 밖을 못 박고, 끝에 동작을 증명할 검증 단계를 둔다. 그러면 실행 세션은 인터뷰 기록 없이 그 파일만 들고 시작한다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'Claude Code Docs — Best practices',
      url: 'https://code.claude.com/docs/en/best-practices',
    },
  },
  {
    id: 'claude-code-well-04',
    subject: { kind: 'product', id: 'claude-code' },
    topic: 'habit',
    group: 'verdict',
    aim: 'well',
    statement: '끝났다고 치기 전에 `/code-review`로 diff만 보는 새 컨텍스트의 리뷰어를 한 번 붙인다.',
    detail: '리뷰어는 그 변경을 만든 추론을 못 보고 diff와 내가 준 기준만 본다 — 만든 쪽이 채점하지 않는다. 계획 대비로 볼 때는 리뷰 프롬프트를 직접 쓴다. 다만 빈틈을 찾으라 시키면 멀쩡한 코드에서도 찾아내므로 「정확성이나 적어 둔 요구사항에 걸리는 것만」이라고 못 박는다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'Claude Code Docs — Best practices',
      url: 'https://code.claude.com/docs/en/best-practices',
    },
  },
  {
    id: 'claude-well-01',
    subject: { kind: 'product', id: 'claude' },
    topic: 'habit',
    group: 'standing',
    aim: 'well',
    statement: '기억이 틀린 채로 굳었으면 `Settings > Memory`의 Topics에서 그 줄을 고친다.',
    detail: '메모리는 새 대화마다 따라붙는 전제다. 틀린 줄 하나가 이후 모든 답의 바탕이 되므로, 대화마다 다시 설명하는 대신 그 항목을 고치면 그때부터 전부 바뀐다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'Claude Help Center — Use Claude\'s chat search and memory to build on previous context',
      url: 'https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context',
    },
  },
  {
    id: 'claude-cowork-well-01',
    subject: { kind: 'product', id: 'claude-cowork' },
    topic: 'habit',
    group: 'steer',
    aim: 'well',
    statement: '고칠 문장을 끌어 표시하고 `Edit with Claude`로 그 자리에 요청을 적는다.',
    detail: '고칠 자리를 말로 설명하면 Claude가 어느 대목인지부터 맞혀야 한다. 표시한 곳에 바로 고치므로 「그 문단 말고 그 아래」 같은 주고받기가 없어진다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'Claude Help Center — Get started with Claude Cowork',
      url: 'https://support.claude.com/en/articles/13345190-get-started-with-claude-cowork',
    },
  },
  {
    id: 'claude-cowork-well-02',
    subject: { kind: 'product', id: 'claude-cowork' },
    topic: 'habit',
    group: 'standing',
    aim: 'well',
    statement: '말투와 출력 형식, 내가 어떤 일을 하는 사람인지를 전역 지침에 한 번 적어 둔다.',
    detail: '모든 세션에 따라붙으므로 형식을 깜빡하고 안 적은 요청에서도 결과가 같은 규격으로 나온다. 말투와 역할은 요청 하나가 아니라 그 사람 전부에 걸리는 값이다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'Claude Help Center — Get started with Claude Cowork',
      url: 'https://support.claude.com/en/articles/13345190-get-started-with-claude-cowork',
    },
  },
  {
    id: 'claude-cowork-well-03',
    subject: { kind: 'product', id: 'claude-cowork' },
    topic: 'habit',
    group: 'brief',
    aim: 'well',
    statement: '대시보드 같은 아티팩트를 시킬 때 어느 연결 앱과 어느 파일을 쓸지 이름을 댄다.',
    detail: '만들 것은 적으면서 그 값을 어디서 가져올지는 비워 두기 쉽다. 쓸 연결 앱과 파일을 이름으로 못 박으면 Claude가 출처를 고르지 않아도 된다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'Claude Help Center — Use artifacts in Claude Cowork',
      url: 'https://support.claude.com/en/articles/14729249-use-artifacts-in-claude-cowork',
    },
  },
  {
    id: 'codex-well-01',
    subject: { kind: 'product', id: 'codex' },
    topic: 'habit',
    group: 'brief',
    aim: 'well',
    statement: '요청에는 목표·컨텍스트·제약과 함께 끝나는 조건(테스트 통과, 버그 재현 안 됨 등)을 적는다.',
    detail: '여기서 컨텍스트는 어느 파일·폴더·문서·예시·에러가 이 일에 걸리는가다. 넷을 함께 적으면 Codex가 범위를 덜 벗어나고 가정을 덜 세우며 결과를 리뷰하기도 쉬워진다. 큰 저장소나 실수 비용이 큰 작업일수록 이 구조가 결과를 안정시킨다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'ChatGPT Learn — Best practices',
      url: 'https://learn.chatgpt.com/guides/best-practices',
    },
  },
  {
    id: 'codex-well-02',
    subject: { kind: 'product', id: 'codex' },
    topic: 'habit',
    group: 'brief',
    aim: 'well',
    statement: '버그는 증상을 풀어 쓰지 말고 재현 순서를 번호로 적고, 고친 뒤 그 순서를 다시 밟게 한다.',
    detail: '버그를 고칠 때 재현 절차와 제약은 사용자가 주는 몫이고, 개괄적인 설명보다 중요하다. 재현 순서가 있으면 Codex가 먼저 로컬에서 버그를 되살린 뒤 패치를 내놓고, 고친 다음 같은 순서를 다시 밟아 스스로 확인할 수 있다. 명령 출력과 호출 지점, 스택 트레이스는 Codex 쪽이 알아서 모으는 몫이다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'ChatGPT Learn — Prompting',
      url: 'https://learn.chatgpt.com/docs/prompting',
    },
  },
  {
    id: 'codex-well-03',
    subject: { kind: 'product', id: 'codex' },
    topic: 'habit',
    group: 'verdict',
    aim: 'well',
    statement: '커밋하기 전에 `/review`로 작업 트리를 보게 하고, 고친 뒤 한 번 더 돌려 남은 것을 확인한다.',
    detail: '로컬 코드 리뷰는 세 걸음이다 — `/review`로 작업 트리를 보게 하고, 「엣지 케이스와 보안 이슈 중심으로」처럼 초점을 붙일 수 있고, 지적받은 것을 고친 뒤 `/review`를 다시 돌려 해결됐는지 확인한다. 브랜치를 로컬로 받지 않고 보게 하려면 GitHub PR에 댓글로 `@codex review`를 부른다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'ChatGPT Learn — Prompting',
      url: 'https://learn.chatgpt.com/docs/prompting',
    },
  },
  {
    id: 'codex-well-04',
    subject: { kind: 'product', id: 'codex' },
    topic: 'habit',
    group: 'steer',
    aim: 'well',
    statement: '프롬프트 탓으로 보기 전에 작업 디렉터리·쓰기 권한·기본 모델·도구와 커넥터 설정부터 본다.',
    detail: '많은 품질 문제가 실은 설정 문제다 — 잘못된 작업 디렉터리, 없는 쓰기 권한, 어긋난 기본 모델, 안 붙은 도구·커넥터가 그렇다. CLI·IDE 확장·데스크톱 앱이 같은 설정 층을 쓴다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'ChatGPT Learn — Best practices',
      url: 'https://learn.chatgpt.com/guides/best-practices',
    },
  },
  {
    id: 'chatgpt-well-01',
    subject: { kind: 'product', id: 'chatgpt' },
    topic: 'habit',
    group: 'brief',
    aim: 'well',
    statement: '지킬 선 한둘만 프롬프트에 못 박는다(예: 「주어진 소스만 쓰고, 빠진 것은 추측하지 말고 표시하라」).',
    detail: '경계는 불필요한 일이나 의도치 않은 행동을 막는 몇 안 되는 지시이고, 잘못 바꾸면 결과를 못 쓰게 되거나 남에게 닿기 전에 직접 보고 싶을 때 넣는다. 모든 걸음을 통제할 필요는 없어 가장 중요한 한둘이면 된다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'ChatGPT Learn — Prompting',
      url: 'https://learn.chatgpt.com/docs/prompting',
    },
  },
  {
    id: 'chatgpt-well-02',
    subject: { kind: 'product', id: 'chatgpt' },
    topic: 'habit',
    group: 'verdict',
    aim: 'well',
    statement: '중요한 일에는 「끝내기 전에 담당자·기한이 빠졌는지 보고, 확인 못 한 정보는 표시하라」를 한 줄 붙인다.',
    detail: '그 한 줄로 담당자·기한이 빠진 항목과 확인 못 한 정보를 모델이 먼저 짚게 하고, 쓰거나 공유하기 전에는 사람이 한 번 더 본다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'ChatGPT Learn — Prompting',
      url: 'https://learn.chatgpt.com/docs/prompting',
    },
  },
  {
    id: 'chatgpt-well-03',
    subject: { kind: 'product', id: 'chatgpt' },
    topic: 'habit',
    group: 'brief',
    aim: 'well',
    statement: '절차를 늘어놓지 말고 원하는 결과부터 적는다 — 청중·형식은 결과를 바꿀 때 함께 적고, 절차는 그 자체가 중요할 때만 적는다.',
    detail: '절차를 늘어놓지 않으면 모델에게 찾고 견주고 방식을 바꿀 여지가 남는다. 청중과 형식은 만들 것 자체를 바꾸기도 해서 함께 적는다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'ChatGPT Learn — Prompting',
      url: 'https://learn.chatgpt.com/docs/prompting',
    },
  },
  {
    id: 'chatgpt-work-well-01',
    subject: { kind: 'product', id: 'chatgpt-work' },
    topic: 'habit',
    group: 'verdict',
    aim: 'well',
    statement: '만든 파일을 끝내기 전에 스스로 확인하라고 프롬프트에 적는다(예: 「끝내기 전에 브리프와 슬라이드가 서로 맞는지 보라」).',
    detail: '그러면 파일끼리 어긋난 곳을 사람이 찾기 전에 모델이 먼저 짚을 수 있다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'ChatGPT Learn — Prompting',
      url: 'https://learn.chatgpt.com/docs/prompting',
    },
  },
  {
    id: 'chatgpt-work-well-02',
    subject: { kind: 'product', id: 'chatgpt-work' },
    topic: 'habit',
    group: 'verdict',
    aim: 'well',
    statement: '보고서를 시킬 때는 사실과 분석을 갈라 쓰고 숫자마다 출처 파일을 대라고 못 박는다.',
    detail: '갈라 두지 않으면 읽는 사람이 어느 줄이 원문에 있던 것이고 어느 줄이 모델의 판단인지 못 가려, 검토가 통째로 믿거나 통째로 의심하는 일이 된다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'ChatGPT Learn — Prompting',
      url: 'https://learn.chatgpt.com/docs/prompting',
    },
  },
  {
    id: 'chatgpt-work-well-03',
    subject: { kind: 'product', id: 'chatgpt-work' },
    topic: 'habit',
    group: 'standing',
    aim: 'well',
    statement: '되풀이할 일은 보통 채팅에서 결과가 믿을 만해질 때까지 다듬은 뒤 그 채팅 안에서 예약한다(실행마다 새 채팅이 필요하면 독립 예약 작업으로 만든다).',
    detail: '믿을 만해진 뒤에 예약하라는 것이 안내의 순서다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'ChatGPT Learn — Prompting',
      url: 'https://learn.chatgpt.com/docs/prompting',
    },
  },
  {
    id: 'gemini-app-well-01',
    subject: { kind: 'product', id: 'gemini-app' },
    topic: 'habit',
    group: 'brief',
    aim: 'well',
    statement: '자료가 있어야 답할 질문은 파일을 먼저 올린 뒤에 전송한다.',
    detail: '질문을 먼저 보내고 파일을 뒤에 붙이면, 그 사이에 한 번 나온 답은 자료를 안 보고 만든 답이다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'Gemini app — 학생 플랜 안내',
      url: 'https://gemini.google/students/?hl=en',
    },
  },
  {
    id: 'gemini-app-well-02',
    subject: { kind: 'product', id: 'gemini-app' },
    topic: 'habit',
    group: 'steer',
    aim: 'well',
    statement: 'Canvas의 편집 도구로 주요 대목을 늘려 쓰거나 어조를 바꾸거나 초안에 대한 의견을 받는다 — 문서·코드는 처음부터 Canvas에서 시작한다.',
    detail: 'Canvas에는 주요 대목을 늘려 쓰고 어조를 바꾸고 초안에 대한 의견을 받는 편집 도구가 있다. 다만 글자 모양과 서식 편집은 데스크톱 웹에서만 되고 모바일에서는 안 된다. Canvas를 고르는 자리는 프롬프트 입력창 아래다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'Gemini app — Canvas 소개',
      url: 'https://gemini.google/overview/canvas/?hl=en',
    },
  },
  {
    id: 'gemini-app-well-03',
    subject: { kind: 'product', id: 'gemini-app' },
    topic: 'habit',
    group: 'steer',
    aim: 'well',
    statement: '연결한 앱 자료로 답했는데 근거를 안 밝히면 무엇을 보고 그랬는지 되묻는다.',
    detail: '메일·사진을 끌어다 쓴 답은 어느 자료에서 왔는지를 못 보면 맞는지 가릴 수가 없다. Gemini는 연결한 자료에서 무엇을 썼는지 밝히려 하지만 늘 밝히지는 않으므로, 안 밝히면 더 알려 달라고 되물을 수 있다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'Gemini app — Personal Intelligence 소개',
      url: 'https://gemini.google/overview/personalization/?hl=en',
    },
  },
  {
    id: 'gemini-cli-well-01',
    subject: { kind: 'product', id: 'gemini-cli' },
    topic: 'habit',
    group: 'steer',
    aim: 'well',
    statement: '에이전트가 도는 중에 길이 어긋나면 멈추지 말고 그대로 적어 넘긴다 — `modelSteering`을 켜 둔다.',
    detail: '실험 기능이라 `/settings`에서 켜야 한다. 켜 두면 도는 중에 친 글이 다음 턴 맨 앞에 끼어들어 지금 계획을 다시 따져 보게 한다. 쓰임은 경로 정정·단계 건너뛰기·모호함 해소다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'Gemini CLI Docs — Model steering',
      url: 'https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/model-steering.md',
    },
  },
  {
    id: 'gemini-cli-well-02',
    subject: { kind: 'product', id: 'gemini-cli' },
    topic: 'habit',
    group: 'standing',
    aim: 'well',
    statement: '지침을 스킬로 묶을 때는 `description`에 「언제 쓰는가」와 요청에 나올 만한 낱말을 적고, 다른 스킬이나 모델이 원래 하는 일과 겹치지 않게 한다.',
    detail: '스킬에서 가장 중요한 것이 `description`이다 — 켜지기 전에 모델이 가진 정보는 그것뿐이다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'Gemini CLI Docs — Agent Skill best practices',
      url: 'https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/skills-best-practices.md',
    },
  },
  {
    id: 'gemini-cli-well-03',
    subject: { kind: 'product', id: 'gemini-cli' },
    topic: 'habit',
    group: 'steer',
    aim: 'well',
    statement: '`/rewind`에서 코드만 되돌렸으면 파일이 바뀐 것을 모델에 말해 주고 이어 간다.',
    detail: '되감기는 대화만·코드만·둘 다 중에서 고르게 한다. 코드만 되돌리면 모델은 제가 고쳐 둔 대로 파일이 남아 있는 줄 알고 그 위에 다음 수정을 얹는다. 반대로 대화를 되감으면 그 구간에서 알려 준 것까지 통째로 잊는다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'Gemini CLI Docs — Rewind',
      url: 'https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/rewind.md',
    },
  },
  {
    id: 'antigravity-well-01',
    subject: { kind: 'product', id: 'antigravity' },
    topic: 'habit',
    group: 'verdict',
    aim: 'well',
    statement: '코드를 고치라고 시킬 때 돌려 볼 테스트·빌드 명령을 같은 프롬프트에 함께 적는다(테스트가 없으면 테스트부터 쓰게 한다).',
    detail: '믿을 만하고 맞는 수정을 받는 가장 효과적인 방법이 에이전트에게 로컬 확인 수단을 주는 것이다. 명령이 있으면 에이전트가 제 결과를 돌려 보고 테스트 출력을 읽어 스스로 고치기를 되풀이한다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'Antigravity Docs — CLI Best Practices',
      url: 'https://antigravity.google/docs/cli/best-practices/',
    },
  },
  {
    id: 'antigravity-well-02',
    subject: { kind: 'product', id: 'antigravity' },
    topic: 'habit',
    group: 'steer',
    aim: 'well',
    statement: '계획이 어긋나면 프롬프트를 새로 쓰지 말고 구현 계획 아티팩트에 코멘트를 달아 고치게 한다.',
    detail: '새 프롬프트로 다시 설명하면 어디가 틀렸는지를 모델이 다시 추측해야 한다. 코멘트는 그 줄에 붙어 있어 범위를 줄이라는 말인지 스택을 바꾸라는 말인지가 자리로 드러나고, 파일이 하나도 안 바뀐 때에 붙는다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'Antigravity Docs — Implementation Plan',
      url: 'https://antigravity.google/docs/implementation-plan/',
    },
  },
  {
    id: 'antigravity-well-03',
    subject: { kind: 'product', id: 'antigravity' },
    topic: 'habit',
    group: 'standing',
    aim: 'well',
    statement: '지침을 스킬로 묶을 때는 `SKILL.md`의 `description`에 무엇을 하는지와 언제 쓰는지를 구체적으로 적는다.',
    detail: '에이전트는 대화가 열릴 때 스킬의 이름과 설명만 보고, 관련 있어 보일 때에야 `SKILL.md` 본문을 읽는다. 그 스킬을 쓸지는 설명으로 정해진다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'Antigravity Docs — Agent Skills',
      url: 'https://antigravity.google/docs/skills/',
    },
  },
  {
    id: 'antigravity-well-04',
    subject: { kind: 'product', id: 'antigravity' },
    topic: 'habit',
    group: 'steer',
    aim: 'well',
    statement: '안정된 지점에서 `/fork`로 갈라 다른 설계를 시험하고, 실패하면 `/resume`으로 원래 대화에 돌아온다.',
    detail: '진행해 둔 것을 잃지 않고 다른 설계를 시험할 수 있다. 다만 복제되는 것은 대화뿐이고 작업 디렉터리는 그대로라, 파일까지 가르려면 git 브랜치나 stash를 따로 잡아야 한다.',
    value: null,
    tier: 'vendor',
    volatility: 'concept',
    source: {
      label: 'Antigravity Docs — Managing conversations',
      url: 'https://antigravity.google/docs/cli/conversations/',
    },
  },

  /* ─────────────────────────────────────────────────────────────────
     모델 토큰 단가 — 100만 토큰당 입력 / 출력.

     **모델이 주인입니다.** 같은 모델이 제품 여럿에서 돌기 때문에 제품마다 적으면
     같은 수를 여러 번 적게 됩니다 — 컨텍스트 창을 모델에 단 것과 같은 이유입니다.

     **가장 빨리 썩는 값입니다**(`volatility: 'price'`). Gemini 셋은 페이지가
     2027-01-01부터 두 배가 된다고 미리 적어 두어 화면에도 그 날짜를 함께 적습니다 —
     줄이되 뜻을 안 버립니다.
     ───────────────────────────────────────────────────────────────── */
  {
    id: 'gemini-4-carbon-token-price',
    subject: { kind: 'model', id: 'gemini-4-carbon' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    /* 2026-11-30에 도입가가 끝나 표준가가 됐다(Argon과 같다) — Gemini API 변경 기록 2026-12-01
       「The introductory pricing period … ended on November 30, 2026.」 */
    value: '$4 / $20',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Gemini API — Pricing',
      url: 'https://ai.google.dev/gemini-api/docs/pricing',
    },
  },
  {
    id: 'gemini-4-neon-token-price',
    subject: { kind: 'model', id: 'gemini-4-neon' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    /* 구간도 도입가도 없는 정가다. 출처를 단가 표가 아닌 이 페이지로 둔 까닭은 Hydrogen과 같다(아래). */
    value: '$3 / $15',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Gemini API — Latest Gemini models',
      url: 'https://ai.google.dev/gemini-api/docs/latest-model',
    },
  },
  {
    id: 'gemini-4-argon-token-price',
    subject: { kind: 'model', id: 'gemini-4-argon' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    /* 2026-11-30에 도입가가 끝나 표준가가 됐다 — Gemini API 변경 기록 2026-12-01 「Standard paid-tier rates are
       now $4.00 per 1M input tokens, $20.00 per 1M output tokens (including thinking tokens)」.
       2026-12-15에 요청이 Carbon으로 라우팅되기 시작했고 12-22부터 단가 페이지에 Argon 절이 없어, 2026-12-29에 값을
       내렸다(사람이 정했다. 3.7 Flash와 같은 처리). */
    value: null,
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Gemini API — Pricing',
      url: 'https://ai.google.dev/gemini-api/docs/pricing',
    },
  },
  {
    id: 'gemini-4-hydrogen-token-price',
    subject: { kind: 'model', id: 'gemini-4-hydrogen' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    /*
      구간 없는 정가다 — 「uses flat standard pricing on the paid tier across the full 1M context window」.
      단가 표(`…/pricing`)에도 같은 값($1.50 · $7.50)이 서지만 칸마다 한 줄이라 원문 한 줄이 열 자를
      못 넘어, 값이 한 행에 함께 실린 페이지를 출처로 둔다. 2026-11-24에 「What's new in Gemini 4
      Hydrogen」에서 그 행이 사라져(표가 칸마다 한 줄로 갈렸다) 「Latest Gemini models」로 옮겼다 — 모델
      카드마다 「Price (1M)」 한 줄에 입력 / 출력이 함께 선다. Neon도 같은 페이지라 여는 페이지 수는 그대로다.
      2026-12-22에 그 페이지의 비교 카드에서 Hydrogen이 빠지고 Helium이 같은 자리에 같은 값으로 섰다 — 단가 표로
      되돌렸다. 화면 글자로는 표 한 행이 「Input price」 · 무료 칸 · 유료 칸을 한 줄에 싣는다(Carbon과 같은 꼴).
      단가 표는 이미 여는 페이지라 여는 페이지 수는 그대로다.
    */
    value: '$1.50 / $7.50',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Gemini API — Pricing',
      url: 'https://ai.google.dev/gemini-api/docs/pricing',
    },
  },
  {
    id: 'gemini-helium-token-price',
    subject: { kind: 'model', id: 'gemini-helium' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    /* 「Latest Gemini models」의 Helium 카드 「Price (1M)」 한 줄에 입력 / 출력이 함께 선다(Neon과 같은 페이지). */
    value: '$1.50 / $7.50',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Gemini API — Latest Gemini models',
      url: 'https://ai.google.dev/gemini-api/docs/latest-model',
    },
  },
  {
    id: 'gemini-3-8-flash-token-price',
    subject: { kind: 'model', id: 'gemini-3-8-flash' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$0.75 / $3.75 (2027-01-01부터 $1.50 / $7.50)',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Gemini API — Pricing',
      url: 'https://ai.google.dev/gemini-api/docs/pricing',
    },
  },
  {
    id: 'gemini-3-7-flash-token-price',
    subject: { kind: 'model', id: 'gemini-3-7-flash' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    /* 2026-10-10에 폐기돼 단가 페이지에서 절이 빠졌다(3.8 Flash로 자동 라우팅). */
    value: null,
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Gemini API — Pricing',
      url: 'https://ai.google.dev/gemini-api/docs/pricing',
    },
  },
  {
    id: 'gemini-3-6-flash-token-price',
    subject: { kind: 'model', id: 'gemini-3-6-flash' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$0.75 / $3.75 (2027-01-01부터 $1.50 / $7.50)',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Gemini API — Pricing',
      url: 'https://ai.google.dev/gemini-api/docs/pricing',
    },
  },
  {
    id: 'gemini-3-1-pro-token-price',
    subject: { kind: 'model', id: 'gemini-3-1-pro' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$2 / $12 (200K 초과 시 $4 / $18)',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Gemini API — Pricing',
      url: 'https://ai.google.dev/gemini-api/docs/pricing',
    },
  },
  {
    id: 'gemini-3-flash-token-price',
    subject: { kind: 'model', id: 'gemini-3-flash' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$0.50 / $3 (오디오 입력 $1)',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Gemini API — Pricing',
      url: 'https://ai.google.dev/gemini-api/docs/pricing',
    },
  },
  {
    id: 'gemini-2-5-pro-token-price',
    subject: { kind: 'model', id: 'gemini-2-5-pro' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    /* 2026-12-01에 폐기돼 단가 페이지에서 절이 빠졌다(3.8 Flash로 자동 라우팅). */
    value: null,
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Gemini API — Pricing',
      url: 'https://ai.google.dev/gemini-api/docs/pricing',
    },
  },
  {
    id: 'gemini-2-5-flash-token-price',
    subject: { kind: 'model', id: 'gemini-2-5-flash' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    /* 2026-12-01에 폐기돼 단가 페이지에서 절이 빠졌다(3.5 Flash-Lite로 자동 라우팅). */
    value: null,
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Gemini API — Pricing',
      url: 'https://ai.google.dev/gemini-api/docs/pricing',
    },
  },
  {
    id: 'gpt-6-3-astra-token-price',
    subject: { kind: 'model', id: 'gpt-6-3-astra' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    /*
      2026-12-15에 더했다. 경계(272K)는 모델 페이지 규칙 줄 「Above 272,000 input tokens, long-context rates apply to
      the entire request. Standard input costs $16, cached input costs $0.80, and output costs $60 per million
      tokens.」에 있고, 단가 표의 Long context 값이 그와 맞는다.
    */
    value: '$8 / $40 (272K 초과 시 $16 / $60)',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'OpenAI API — Pricing',
      url: 'https://developers.openai.com/api/docs/pricing',
    },
  },
  {
    id: 'gpt-6-2-astra-token-price',
    subject: { kind: 'model', id: 'gpt-6-2-astra' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    /*
      2026-11-24에 더했다. 경계(272K)는 모델 페이지 규칙 줄 「For requests with more than 272K input tokens,
      input and cache rates double and output costs 1.5 times the short-context rate for the full request.」에
      있고, 단가 표의 Long context 값이 그 규칙과 맞는다. GPT-6.2 Sol도 같다.
    */
    value: '$8 / $40 (272K 초과 시 $16 / $60)',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'OpenAI API — Pricing',
      url: 'https://developers.openai.com/api/docs/pricing',
    },
  },
  {
    id: 'gpt-6-2-sol-token-price',
    subject: { kind: 'model', id: 'gpt-6-2-sol' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$2 / $10 (272K 초과 시 $4 / $15)',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'OpenAI API — Pricing',
      url: 'https://developers.openai.com/api/docs/pricing',
    },
  },
  {
    id: 'gpt-6-astra-token-price',
    subject: { kind: 'model', id: 'gpt-6-astra' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    /*
      **구간 단서를 붙였다**(2026-09-29). 모델 페이지가 「Prompts with more than 272K input
      tokens are priced at 2x input and cache rates and 1.5x output for the full request.」라
      적는데, 그동안 값에서 빠져 있었다(2026-09-17 로그의 인용에는 그 줄이 들어 있었다).
      272K를 넘으면 요청 전체가 입력 2배 · 출력 1.5배다.

      **OpenAI 단가의 출처를 단가 표 한 곳으로 모았다**(같은 날). 모델 페이지는 단가 칸마다
      한 줄이라 열 자를 못 넘어 덩어리를 이어 붙여 인용해 왔고(「조립한 인용」에 가깝다), 모델이
      늘 때마다 여는 페이지가 하나씩 늘었다(GPT-6 Sol·Luna 모델 페이지를 더하면 「열두 곳」
      상한을 넘을 참이었다). 단가 표의 원고(.md)는 모델마다 한 줄에 Short context · Long context
      단가를 다 싣는다. GPT-6·GPT-5.6 행에는 구간의 경계(272K)가 없고 모델 페이지의 규칙 줄에
      있다(GPT-5.5·5.4 행은 표가 「<272K」를 적는다) — 표의 Long context 값이 그 규칙
      (2배 · 1.5배)과 전부 맞는 것을 대조했다.
    */
    value: '$10 / $50 (272K 초과 시 $20 / $75)',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'OpenAI API — Pricing',
      url: 'https://developers.openai.com/api/docs/pricing',
    },
  },
  {
    id: 'gpt-6-1-sol-token-price',
    subject: { kind: 'model', id: 'gpt-6-1-sol' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    /*
      2026-10-01에 더했다. 경계(272K)는 모델 페이지 규칙 줄 「Prompts with more than 272K input tokens
      are priced at 2x input and cache rates and 1.5x output for the full request.」에 있고, 단가 표의
      Long context 값($4 / $15)이 그 규칙과 맞는다. GPT-6 Sol과 입력 · 출력 단가가 같고 캐시 읽기만
      절반이다($0.10).
    */
    value: '$2 / $10 (272K 초과 시 $4 / $15)',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'OpenAI API — Pricing',
      url: 'https://developers.openai.com/api/docs/pricing',
    },
  },
  {
    id: 'gpt-6-1-terra-token-price',
    subject: { kind: 'model', id: 'gpt-6-1-terra' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    /*
      2026-10-27에 더했다. 경계(272K)는 모델 페이지 규칙 줄 「Prompts with more than 272K input tokens
      are priced at 2x input and cache rates and 1.5x output for the full request.」에 있고, 단가 표의
      Long context 값($2 / $7.50)이 그 규칙과 맞는다. GPT-6.1 Sol의 절반 값이다.
    */
    value: '$1 / $5 (272K 초과 시 $2 / $7.50)',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'OpenAI API — Pricing',
      url: 'https://developers.openai.com/api/docs/pricing',
    },
  },
  {
    id: 'gpt-6-sol-token-price',
    subject: { kind: 'model', id: 'gpt-6-sol' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$2 / $10 (272K 초과 시 $4 / $15)',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'OpenAI API — Pricing',
      url: 'https://developers.openai.com/api/docs/pricing',
    },
  },
  {
    id: 'gpt-6-luna-token-price',
    subject: { kind: 'model', id: 'gpt-6-luna' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$0.10 / $0.50 (272K 초과 시 $0.20 / $0.75)',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'OpenAI API — Pricing',
      url: 'https://developers.openai.com/api/docs/pricing',
    },
  },
  {
    id: 'gpt-oss-120b-token-price',
    subject: { kind: 'model', id: 'gpt-oss-120b' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    /*
      **문서에 없음**이 답이다(2026-09-29). 오픈 웨이트라 가중치를 내려받아 돌리는 모델이고
      (「The weights for both gpt-oss-120b and gpt-oss-20b are freely available for download on
      Hugging Face」), 모델 페이지에 단가 절이 없으며 API 단가 표에도 줄이 없다. Antigravity에서는
      요금제 안에서 쓴다.
    */
    value: null,
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'gpt-oss 발표 글',
      url: 'https://openai.com/index/introducing-gpt-oss/',
    },
  },
  {
    id: 'gpt-5-6-sol-token-price',
    subject: { kind: 'model', id: 'gpt-5-6-sol' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    /* 2026-12-02에 단가 표가 「$5.00 | $30.00」(272K 초과 「$10.00 | $45.00」)로 올랐다 — 변경 기록에는 안 실렸다. */
    value: '$5 / $30 (272K 초과 시 $10 / $45)',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'OpenAI API — Pricing',
      url: 'https://developers.openai.com/api/docs/pricing',
    },
  },
  {
    id: 'gpt-5-6-terra-token-price',
    subject: { kind: 'model', id: 'gpt-5-6-terra' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$2 / $12 (272K 초과 시 $4 / $18)',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'OpenAI API — Pricing',
      url: 'https://developers.openai.com/api/docs/pricing',
    },
  },
  {
    id: 'gpt-5-6-luna-token-price',
    subject: { kind: 'model', id: 'gpt-5-6-luna' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$0.20 / $1.20 (272K 초과 시 $0.40 / $1.80)',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'OpenAI API — Pricing',
      url: 'https://developers.openai.com/api/docs/pricing',
    },
  },
  {
    id: 'gpt-5-5-token-price',
    subject: { kind: 'model', id: 'gpt-5-5' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$5 / $30 (272K 초과 시 $10 / $45)',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'OpenAI API — Pricing',
      url: 'https://developers.openai.com/api/docs/pricing',
    },
  },
  {
    id: 'claude-fable-5-2-token-price',
    subject: { kind: 'model', id: 'claude-fable-5-2' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$8 / $40',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Claude Docs — Pricing',
      url: 'https://platform.claude.com/docs/en/about-claude/pricing',
    },
  },
  {
    id: 'claude-fable-5-1-token-price',
    subject: { kind: 'model', id: 'claude-fable-5-1' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$10 / $50',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Claude Docs — Pricing',
      url: 'https://platform.claude.com/docs/en/about-claude/pricing',
    },
  },
  {
    id: 'claude-opus-5-6-token-price',
    subject: { kind: 'model', id: 'claude-opus-5-6' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$4 / $20',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Claude Docs — Pricing',
      url: 'https://platform.claude.com/docs/en/about-claude/pricing',
    },
  },
  {
    id: 'claude-opus-5-5-token-price',
    subject: { kind: 'model', id: 'claude-opus-5-5' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$4 / $20',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Claude Docs — Pricing',
      url: 'https://platform.claude.com/docs/en/about-claude/pricing',
    },
  },
  {
    id: 'claude-opus-5-token-price',
    subject: { kind: 'model', id: 'claude-opus-5' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$5 / $25',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Claude Docs — Pricing',
      url: 'https://platform.claude.com/docs/en/about-claude/pricing',
    },
  },
  {
    id: 'claude-sonnet-5-6-token-price',
    subject: { kind: 'model', id: 'claude-sonnet-5-6' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$2 / $10',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Claude Docs — Pricing',
      url: 'https://platform.claude.com/docs/en/about-claude/pricing',
    },
  },
  {
    id: 'claude-sonnet-5-5-token-price',
    subject: { kind: 'model', id: 'claude-sonnet-5-5' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$2 / $10',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Claude Docs — Pricing',
      url: 'https://platform.claude.com/docs/en/about-claude/pricing',
    },
  },
  {
    id: 'claude-sonnet-5-token-price',
    subject: { kind: 'model', id: 'claude-sonnet-5' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$2 / $10',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Claude Docs — Pricing',
      url: 'https://platform.claude.com/docs/en/about-claude/pricing',
    },
  },
  {
    id: 'claude-fable-5-token-price',
    subject: { kind: 'model', id: 'claude-fable-5' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$10 / $50',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Claude Docs — Pricing',
      url: 'https://platform.claude.com/docs/en/about-claude/pricing',
    },
  },
  {
    id: 'claude-sonnet-4-6-token-price',
    subject: { kind: 'model', id: 'claude-sonnet-4-6' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$3 / $15',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Claude Docs — Pricing',
      url: 'https://platform.claude.com/docs/en/about-claude/pricing',
    },
  },
  {
    id: 'claude-opus-4-6-token-price',
    subject: { kind: 'model', id: 'claude-opus-4-6' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$5 / $25',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Claude Docs — Pricing',
      url: 'https://platform.claude.com/docs/en/about-claude/pricing',
    },
  },
  {
    id: 'claude-haiku-5-5-context',
    subject: { kind: 'model', id: 'claude-haiku-5-5' },
    topic: 'context',
    statement: 'Claude Haiku 5.5의 입력 컨텍스트 창',
    value: '1M 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: { label: 'Claude Haiku 5.5 모델 문서', url: 'https://platform.claude.com/docs/en/models/haiku-5-5/overview' },
  },
  {
    id: 'claude-haiku-4-5-context',
    subject: { kind: 'model', id: 'claude-haiku-4-5' },
    topic: 'context',
    statement: 'Claude Haiku 4.5의 입력 컨텍스트 창',
    value: '200K 토큰',
    tier: 'vendor',
    volatility: 'model',
    source: {
      label: 'Claude Haiku 4.5 모델 문서',
      url: 'https://platform.claude.com/docs/en/models/haiku-4-5/overview',
    },
  },
  {
    id: 'claude-haiku-5-5-token-price',
    subject: { kind: 'model', id: 'claude-haiku-5-5' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$0.10 / $0.50 (100K 초과 시 $0.50 / $2.50)',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Claude Docs — Pricing',
      url: 'https://platform.claude.com/docs/en/about-claude/pricing',
    },
  },
  {
    id: 'claude-haiku-4-5-token-price',
    subject: { kind: 'model', id: 'claude-haiku-4-5' },
    topic: 'price',
    statement: '100만 토큰당 입력 / 출력 단가',
    value: '$1 / $5',
    tier: 'vendor',
    volatility: 'price',
    source: {
      label: 'Claude Docs — Pricing',
      url: 'https://platform.claude.com/docs/en/about-claude/pricing',
    },
  },
];
