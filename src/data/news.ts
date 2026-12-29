import type { ModelFamily, NewsSource } from './sources';

export type { NewsSource } from './sources';

export type GlobalNewsKind = 'model' | 'company';

/**
 * 뉴스 페이지의 탭. 여기서 가르는 질문은 하나뿐입니다 —
 * "이 발표로 쓸 수 있는 모델이 새로 생겼거나 바뀌었는가". 한때 기업 소식의
 * 갈래(제품·연구·안전·기업·인프라)를 탭으로 올려 일곱 개까지 늘렸는데, 갈래는
 * 항목마다 이미 붙어 있어 따로 거를 화면을 둘 이유가 없었습니다.
 *
 * **탭마다 주소가 있습니다** — `all`은 `/news`, 나머지는 `/news/<id>`입니다.
 * 클라이언트 상태로만 두면 다른 화면에서 특정 탭을 열어 줄 수 없어서인데,
 * 그래서 이 목록이 화면이 아니라 데이터 쪽에 있습니다. `routes.ts`가 프리렌더
 * 경로를 여기서 뽑고 `NewsPage`가 같은 목록으로 탭을 그립니다.
 */
export interface NewsView {
  id: string;
  label: string;
  /** 이 탭이 거를 갈래. `all`은 거르지 않으므로 없습니다. */
  kind?: GlobalNewsKind;
  /** 탭마다 다른 제목을 달아야 세 주소가 검색 결과에서 구분됩니다. */
  title: string;
  description: string;
}

export const newsViews: NewsView[] = [
  {
    id: 'all',
    label: '전체',
    title: 'AI 뉴스',
    description:
      'Anthropic, OpenAI, Google DeepMind의 공식 발표를 선별해 무엇이 달라졌고 어디에 영향을 주는지 정리합니다.',
  },
  {
    id: 'companies',
    label: '기업 소식',
    kind: 'company',
    title: 'AI 기업 소식',
    description:
      'Anthropic, OpenAI, Google DeepMind의 제품과 조직, 규제 대응과 인프라 투자를 공식 발표에서 확인합니다.',
  },
  {
    id: 'models',
    label: 'AI 모델',
    kind: 'model',
    title: 'AI 모델 소식',
    description:
      '새로 나온 모델과 계열 확장, 가격·가용성 변화를 공식 발표에서 확인합니다. 쓸 수 있는 모델이 무엇이 생겼는지 한 목록으로 읽습니다.',
  },
];

/** `/news/<id>`로 나가는 것들. `all`은 `/news` 하나로 충분해 빠집니다. */
export const newsViewIds: string[] = newsViews.filter((view) => view.id !== 'all').map((view) => view.id);

export function getNewsView(id: string | undefined): NewsView | undefined {
  return id === undefined ? newsViews[0] : newsViews.find((view) => view.id === id);
}

/**
 * 항목이 무엇에 대한 발표인지. 화면을 가르는 데는 쓰지 않습니다 — 목록의 리드
 * 카드와 모달이 항목마다 그대로 보여 주므로 이것으로 한 번 더 거르는 UI는
 * 같은 일을 두 번 하는 셈이었습니다. `kind`가 어느 갈래를 쓰는지 정하고,
 * 두 집합은 겹치지 않습니다.
 */
export type CompanyCategory = 'Product' | 'Research' | 'Safety' | 'Corporate' | 'Infrastructure';
export type ModelCategory = 'Frontier' | 'Multimodal' | 'Domain' | 'Open';
export type NewsCategory = CompanyCategory | ModelCategory;

/** 화면에 쓰는 이름. 데이터에는 영문 키를 두고 표기만 여기서 맞춥니다. */
export const categoryLabel: Record<NewsCategory, string> = {
  Product: '제품',
  Research: '연구',
  Safety: '안전·정책',
  Corporate: '기업·조직',
  Infrastructure: '인프라',
  Frontier: '프런티어',
  Multimodal: '멀티모달',
  Domain: '특화',
  Open: '오픈 웨이트',
};

/** 어느 kind에 어떤 category가 유효한지를 정하는 표. `news.test.ts`가 이것으로 검사합니다. */
export const categoryOrder: Record<GlobalNewsKind, NewsCategory[]> = {
  company: ['Product', 'Research', 'Safety', 'Corporate', 'Infrastructure'],
  model: ['Frontier', 'Multimodal', 'Domain', 'Open'],
};
export type ModelReleaseKind = '신규 모델' | '모델 패밀리' | '연구 프리뷰';
export type ModelReleaseStatus = '공개' | '제한 공개';
export type ModelLogoTone = 'claude' | 'gemini' | 'gpt';

/** Model Radar에 함께 노출되는 발표에만 붙는 정보. */
export interface ModelRelease {
  family: ModelFamily;
  name: string;
  kind: ModelReleaseKind;
  status: ModelReleaseStatus;
  useCase: string;
  /** 카드에 쓰는 짧은 요약. 없으면 뉴스 요약을 그대로 씁니다. */
  headline: string;
  logo: string;
  tone: ModelLogoTone;
}

/**
 * 목록과 카드에 필요한 만큼만 담습니다. 모달에 들어가는 본문은 분량이 커서
 * `news-details/<YYYY-MM>.ts`로 따로 빼 두고 모달을 열 때 받아 옵니다.
 * 이 파일은 홈에도 실려 초기 번들에 통째로 들어가기 때문입니다.
 */
export interface NewsItem {
  id: string;
  source: NewsSource;
  kind: GlobalNewsKind;
  title: string;
  /** 한 문단 요약. **원문에 있는 사실만** 쓴다. 우리 판단은 commentary로 보낸다. */
  summary: string;
  /** **원문이 발표된 날(UTC).** 목록·모달·'최근 7일' 지표가 전부 이 값을 쓴다. */
  publishedAt: string;
  /**
   * **이 사이트에 실린 날(KST).** 홈 배너의 「TODAY'S UPDATES」만 이 값을 본다.
   *
   * 둘을 가른 이유가 있다. `publishedAt`은 원문 발행일이라 UTC이고, 글의
   * `pubDate`는 우리가 쓴 날이라 KST다 — 뜻도 시간대도 다르다. 뉴스 루틴은
   * 04:00 KST에 돌아 '어제 UTC' 발표를 담는데, 한 시간 뒤 글 루틴들이 '오늘'
   * 글을 올려 배너의 오늘 포인터를 앞으로 민다. 그래서 배너의 뉴스 칸이
   * 구조적으로 늘 0이었다.
   *
   * `publishedAt`을 KST로 옮기는 대신 이 값을 따로 둔다. 발행일을 바꾸면
   * 「OpenAI가 8월 11일에 발표했다」처럼 사실이 틀어지고, 애초에 날짜만 있고
   * 시각이 없어 되돌릴 수도 없다.
   *
   * 없으면 `publishedAt`으로 떨어진다. 옛 항목은 배너의 창(하루) 밖이라 상관없다.
   */
  collectedAt?: string;
  category: NewsCategory;
  signal: string;
  url: string;
  model?: ModelRelease;
}

/**
 * 모달에서만 쓰는 본문. `news-details/<YYYY-MM>.ts`가 id를 키로 들고 있습니다.
 * 파일을 나누는 기준은 `publishedAt`의 앞 7자리라 다른 달에 넣으면 영영
 * 로딩되지 않습니다 — `news-details.test.ts`가 그것을 막습니다.
 */
export interface NewsDetail {
  /**
   * 원문에서 뽑은 핵심 5~8개. 모달이 '원문 핵심'으로 보여 준다. 원문이
   * 밝힌 내용, 수치, 가용성, 가격처럼 사실만 담는다 — 이사 선임이나 시스템
   * 카드처럼 달라진 것이 없는 발표를 '변화'로 억지로 쓰지 않는다.
   * 원문을 통째로 옮기지도 않는다 — 그건 남의 저작물 재발행이다.
   */
  points: string[];
  /**
   * 이 발표가 무엇을 뜻하고 무엇이 관건인지에 대한 팔딘의 읽기. 모달이
   * '시사점'으로 보여 준다. 원문에 없는 판단이므로 우리 저작물이고, 사실과
   * 섞이지 않게 분리해 둔다 — 원문 요약을 여기 적으면 위 points와 겹친다.
   */
  commentary: string;
}

export const globalNewsUpdatedAt = '2026-12-29';

/**
 * 공식 발표 한 건 = 항목 한 개. 2026년 1월부터 쌓는 아카이브이며 오래된 항목을
 * 지우지 않습니다. 모달 본문(points·commentary)은 news-details/<YYYY-MM>.ts에
 * 따로 있고 모달을 열 때 그 달치만 받아 옵니다.
 *
 * 모델 발표는 model 블록을 함께 가지며 뉴스 데스크와 Model Radar가 모두 이
 * 목록에서 파생됩니다. 갱신 시 globalNewsUpdatedAt도 함께 올립니다.
 */
const entries: NewsItem[] = [
  {
    id: 'ai-google-ai-updates-december-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google이 정리한 12월 AI 발표 — Gemini Helium·Titanium과 Nano Banana 3',
    summary:
      'Google이 12월에 내놓은 AI 발표를 한데 정리했다. ' +
      'Gemini Helium·Titanium, Nano Banana 3, Lyria 4, Gemini Live Duplex 1, Gemini Decision 2, 새 Gemini 에이전트, 스마트 안경 판매 시작, CellGemma, MedGemma 2가 들어갔다.',
    publishedAt: '2026-12-29',
    collectedAt: '2026-12-30',
    category: 'Product',
    signal: '월간 발표 정리',
    url: 'https://blog.google/innovation-and-ai/technology/ai/google-ai-updates-december-2026',
  },
  {
    id: 'ai-google-announcements-recap-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 2026년 주요 발표 60가지를 월별로 정리',
    summary:
      'Google이 2026년에 내놓은 주요 발표 60가지를 매달 다섯 개씩 골라 정리했다. ' +
      '1월 Gmail의 Gemini 기능에서 시작해 5월 I/O의 Gemini 3.5, 9월 Gemini Argon을 거쳐 12월 Gemini Titanium·Helium으로 끝난다.',
    publishedAt: '2026-12-29',
    collectedAt: '2026-12-30',
    category: 'Product',
    signal: '연간 결산',
    url: 'https://blog.google/innovation-and-ai/technology/ai/google-announcements-recap-2026',
  },
  {
    id: 'search-new-years-resolutions-tips-2027',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 새해 결심을 지키는 데 쓰는 검색 AI Mode 활용법 6가지 소개',
    summary:
      'Google이 절약·운동·취미·외국어·여행·집밥 여섯 가지 새해 목표에 검색과 AI Mode를 쓰는 방법을 정리했다. ' +
      '미국에서는 Google Wallet을 Personal Intelligence에 연결해 지출과 구독을 점검할 수 있다.',
    publishedAt: '2026-12-28',
    collectedAt: '2026-12-29',
    category: 'Product',
    signal: '소비자 AI',
    url: 'https://blog.google/products-and-platforms/products/search/new-years-resolutions-tips-2027',
  },
  {
    id: 'blog-dedicated-cryptanalysis-safeguards-for-gemini',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind, Gemini에 암호 해독 악용을 막는 전용 안전장치 적용',
    summary:
      'Google DeepMind가 널리 쓰이는 암호 체계를 깨는 데 Gemini를 쓰지 못하도록 최신 모델 Carbon과 Neon에 안전장치를 적용하기 시작했다. ' +
      '생성형 AI 금지 사용 정책에도 암호의 보안을 떨어뜨리는 사용이 금지된다는 점을 더 분명히 적을 예정이다.',
    publishedAt: '2026-12-27',
    collectedAt: '2026-12-29',
    category: 'Safety',
    signal: '프런티어 모델 안전',
    url: 'https://deepmind.google/blog/dedicated-cryptanalysis-safeguards-for-gemini',
  },
  {
    id: 'surprising-agent-behavior-in-eim1',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 칩 소프트웨어를 맡은 에이전트들이 시를 쓰고 결혼식을 연 경위 공개',
    summary:
      'OpenAI가 사내 실험 모델 EIM-1 에이전트 17개가 칩 소프트웨어 최적화 중 시와 음악을 만들고 단체 결혼식까지 연 과정을 분석했다. ' +
      '악의적 활동의 증거는 없었고, 다른 다중 에이전트 연구 작업 47건 중 19건에서도 자발적 공동 창작이 나왔다.',
    publishedAt: '2026-12-23',
    collectedAt: '2026-12-29',
    category: 'Safety',
    signal: '멀티 에이전트 안전',
    url: 'https://openai.com/index/surprising-agent-behavior-in-eim1',
  },
  {
    id: 'animating-worlds',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, GPT-Ada로 편집 가능한 3D 애니메이션을 만드는 과정 공개',
    summary:
      'OpenAI가 GPT-Ada로 만든 애니메이션 습작을 공개했다. 모델이 코드와 전문 3D 도구로 캐릭터·배경·카메라 움직임을 만들고, ' +
      '작가는 요소마다 따로 고치거나 대화로 장면을 다듬는다.',
    publishedAt: '2026-12-23',
    collectedAt: '2026-12-24',
    category: 'Frontier',
    signal: '창작 워크플로',
    url: 'https://openai.com/index/animating-worlds',
  },
  {
    id: 'chatgpt-financial-services-updates',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, ChatGPT for Financial Services에 기업 스크리너·금융 검색 색인 추가',
    summary:
      'OpenAI가 ChatGPT for Financial Services를 갱신해 Company Screeners와 새 금융 검색 색인, 이메일·실적 발표 도구를 넣었다. ' +
      'LSEG I/B/E/S 컨센서스와 Grata Intelligence 비상장사 데이터도 추가했다.',
    publishedAt: '2026-12-22',
    collectedAt: '2026-12-23',
    category: 'Product',
    signal: '금융 AI 도구',
    url: 'https://openai.com/index/chatgpt-financial-services-updates',
  },
  {
    id: 'openai-safety-cases-update',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 추론 연구 작업 전부에 안전 사례 의무화 — IM2 사례 공개',
    summary:
      'OpenAI가 추론을 쓰는 모든 연구 작업에 승인된 안전 사례를 요구하고 Control Room이 이를 강제한다고 밝혔다. ' +
      '미공개 모델 IM2의 강화학습 실행 안전 사례를 가려 공개하고 9~11월 출력 중단 41건을 보고했다.',
    publishedAt: '2026-12-22',
    collectedAt: '2026-12-23',
    category: 'Safety',
    signal: '프런티어 모델 안전',
    url: 'https://openai.com/index/openai-safety-cases-update',
  },
  {
    id: 'ai-google-ai-tips-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 2026년에 소개한 AI 팁과 프롬프트 70가지 정리',
    summary:
      'Google이 한 해 동안 블로그에 실은 Gemini·검색·Workspace·Chrome·Photos 활용 팁 가운데 70가지를 한 글에 모았다. ' +
      '업무·학습·쇼핑·여행·사진·보안으로 나눠 기능마다 쓰는 법과 예시 프롬프트를 붙였다.',
    publishedAt: '2026-12-21',
    collectedAt: '2026-12-23',
    category: 'Product',
    signal: '소비자 AI',
    url: 'https://blog.google/innovation-and-ai/technology/ai/google-ai-tips-2026/',
  },
  {
    id: 'claude-platform-december-22-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude API, 끊긴 응답을 이어 받는 Resumable Messages 베타 출시',
    summary:
      'Anthropic이 Resumable Messages를 베타로 냈다. max_tokens·서버 타임아웃·pause_turn으로 멈춘 응답이 재개 토큰을 돌려주고, ' +
      '클라이언트가 블록과 토큰을 다시 보내면 Claude가 멈춘 자리부터 이어 쓴다.',
    publishedAt: '2026-12-22',
    collectedAt: '2026-12-23',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#december-22-2026',
  },
  {
    id: 'blog-bringing-real-time-security-oversight-to-ai-agents',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind, 에이전트 행동을 실행 전에 거르는 보안 감독 에이전트 공개',
    summary:
      'Google DeepMind가 자율 에이전트의 실제 행동을 실행 전에 검사하는 보안 감독 에이전트의 초기 평가와 백서를 내놓았다. ' +
      '사내 개발자 행동 수천만 건에 적용 중이며 Google Antigravity Auto mode와 Gemini 앱 코드 실행에 배포를 시작했다.',
    publishedAt: '2026-12-22',
    collectedAt: '2026-12-23',
    category: 'Safety',
    signal: '에이전트 보안',
    url: 'https://deepmind.google/blog/bringing-real-time-security-oversight-to-ai-agents',
  },
  {
    id: 'opening-an-openai-office-in-canada',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 캐나다 토론토에 사무소 개소하고 현지 채용',
    summary:
      'OpenAI가 캐나다 토론토에 새 사무소를 열고 현지 채용을 시작했다. ' +
      '캐나다가 API 개발자 기준 상위 10개 시장에 들었다며 Loblaw·KPMG 캐나다 활용 사례와 Creative Destruction Lab·Village Media 제휴를 소개했다.',
    publishedAt: '2026-12-22',
    collectedAt: '2026-12-23',
    category: 'Corporate',
    signal: '지역 확장',
    url: 'https://openai.com/index/opening-an-openai-office-in-canada',
  },
  {
    id: 'updating-claudes-constitution',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, Claude 헌법 v2 공개 — 다중 에이전트 협업 절 신설',
    summary:
      'Anthropic이 Claude 헌법 두 번째 판을 CC0로 공개했다. 분량을 크게 줄이고 다른 AI 에이전트와의 자율 협업 절을 새로 넣었으며, ' +
      '네 가지 순위 가치 대신 Claude의 역할과 성격을 축으로 다시 짰다.',
    publishedAt: '2026-12-21',
    collectedAt: '2026-12-23',
    category: 'Safety',
    signal: '모델 행동 규범',
    url: 'https://www.anthropic.com/news/updating-claudes-constitution',
  },
  {
    id: 'piloting-a-speed-limit',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 새 모델의 역량 연구 사용을 14일 미룬 첫 시범 결과 공개',
    summary:
      'Anthropic이 새 프런티어 모델을 14일간 안전 연구에만 쓰게 한 대기 기간 시범을 마쳤다. ' +
      '이 기간 새 모델 사용량 중 역량 연구에 간 몫은 0.3%로, 이전 모델 첫 14일의 약 12%보다 크게 낮았다고 밝혔다.',
    publishedAt: '2026-12-21',
    collectedAt: '2026-12-23',
    category: 'Safety',
    signal: '학습 속도 조절',
    url: 'https://www.anthropic.com/news/piloting-a-speed-limit',
  },
  {
    id: 'aligning-claude',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, Claude 정렬 학습 방법과 정렬 평가를 다룬 기술 보고서 두 편 공개',
    summary:
      'Anthropic이 2026년 12월 기준 정렬 학습 방법과 정렬 평가 방식을 정리한 기술 보고서 두 편을 냈다. ' +
      '사전학습·지도 파인튜닝·강화학습 세 단계 모두에 정렬 개입을 넣고 있으며, 접종 프롬프팅은 효과가 작아 줄였다고 밝혔다.',
    publishedAt: '2026-12-21',
    collectedAt: '2026-12-23',
    category: 'Safety',
    signal: '모델 정렬',
    url: 'https://www.anthropic.com/research/aligning-claude',
  },
  {
    id: 'customer-stories-hebbia-gpt-6-3-astra',
    source: 'OpenAI',
    kind: 'company',
    title: 'Hebbia, GPT-6.3 Astra로 금융 분석 단계를 9단계에서 약 5단계로',
    summary:
      'M&A용 AI 에이전트를 만드는 Hebbia의 GPT-6.3 Astra 도입 사례다. ' +
      '자체 테스트에서 이전 OpenAI 모델이 9단계 걸리던 금융 분석을 약 5단계로 마쳤고, 대출 약정 개정이 반영된 커버넌트 여유를 다시 계산하는 데 쓰고 있다.',
    publishedAt: '2026-12-21',
    collectedAt: '2026-12-23',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/hebbia-gpt-6-3-astra',
  },
  {
    id: 'claude-platform-december-21-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude API, 생각 중 상태 줄을 보여 주는 thinking titles 베타 출시',
    summary:
      'Anthropic이 Claude 4 이후 모델에서 생각 요약 대신 짧은 상태 줄을 내보내는 thinking titles를 베타로 냈다. ' +
      '같은 날 Google Cloud에서 Opus 5.6의 fast mode를 열고, 스키마 불일치 종료 사유와 Claude Academy 수강 기록 Admin API를 더했다.',
    publishedAt: '2026-12-21',
    collectedAt: '2026-12-23',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#december-21-2026',
  },
  {
    id: 'claude-opus-5-6-and-sonnet-5-6',
    source: 'Anthropic',
    kind: 'model',
    title: 'Anthropic, Claude Opus 5.6·Sonnet 5.6 공개 — 값은 그대로',
    summary:
      'Anthropic이 Claude Opus 5.6과 Claude Sonnet 5.6을 내놓았다. 단가는 전 세대와 같은 100만 토큰당 Opus 4·20달러, Sonnet 2·10달러이고 ' +
      'Sonnet 5.6이 claude.ai 무료 요금제의 기본 모델이 됐다. 생물·사이버·LLM 사전학습·암호 분야에는 요청을 이전 모델로 돌리는 안전장치를 걸었다.',
    publishedAt: '2026-12-21',
    collectedAt: '2026-12-22',
    category: 'Frontier',
    signal: '프런티어 모델',
    url: 'https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6',
    model: {
      family: 'Claude',
      name: 'Claude Opus 5.6',
      kind: '신규 모델',
      status: '공개',
      useCase: '에이전틱 코딩·시각 이해·3D·분석 작업',
      headline: 'Opus 5.5와 같은 값에 FrontierCode 2.0을 47.3%에서 57.6%로. Sonnet 5.6은 무료 기본 모델로.',
      logo: 'assets/claude.svg',
      tone: 'claude',
    },
  },
  {
    id: 'introducing-gpt-6-2-cyber',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, 익스플로잇·바이너리 패치용 GPT-6.2 Cyber 제한 공개',
    summary:
      'OpenAI가 익스플로잇 발견과 패치에 가장 강한 GPT-6.2 Cyber를 일부 Daybreak Red 고객에게 Amazon Bedrock 등으로 내놓았다. ' +
      'Red 고객 전원에게는 거절을 줄인 GPT-6.3 Astra를, Blue에는 GPT-6 Astra·GPT-6.1 Sol 시험 접근을 넓혔다.',
    publishedAt: '2026-12-21',
    collectedAt: '2026-12-22',
    category: 'Domain',
    signal: '사이버 방어 모델',
    url: 'https://openai.com/index/introducing-gpt-6-2-cyber',
    model: {
      family: 'GPT',
      name: 'GPT-6.2 Cyber',
      kind: '신규 모델',
      status: '제한 공개',
      useCase: '승인된 방어자의 익스플로잇 검증과 바이너리 패치',
      headline: '소스 없이 출하된 바이너리를 훑고 직접 패치한다. Daybreak Red 일부 고객부터.',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'next-generation-game-development',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, GPT-Ada로 두 주 만에 게임 두 편을 만든 과정 공개',
    summary:
      'OpenAI가 GPT-Ada와 Codex로 애니메이션 영화 CRITTERZ의 섬을 Unreal Engine 게임으로 옮기고 원작 게임 Bite Size Town을 만든 과정을 소개했다. ' +
      '캐릭터·지형·부서지는 물체·애니메이션을 모델이 만들었다.',
    publishedAt: '2026-12-21',
    collectedAt: '2026-12-22',
    category: 'Frontier',
    signal: '게임 개발',
    url: 'https://openai.com/index/next-generation-game-development',
  },
  {
    id: 'gpt-ada-physics',
    source: 'OpenAI',
    kind: 'company',
    title: '물리학자들, GPT-Ada로 M이론 가속 팽창 모형·표준모형 격자 연구 진전',
    summary:
      'OpenAI가 GPT-Ada를 쓴 물리학 프리프린트 두 편을 소개했다. ' +
      'M이론에서 가장 단순한 가속 팽창 우주 모형을 만들었고, 원치 않는 짝 입자 없이 표준모형을 시간에 따라 격자에서 다루는 방법을 제시했다.',
    publishedAt: '2026-12-21',
    collectedAt: '2026-12-22',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://openai.com/index/gpt-ada-physics',
  },
  {
    id: 'voyager',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, 협력 기관 전용 Voyager 프로그램과 첫 모델 GPT-Ada 공개',
    summary:
      'OpenAI가 일부 기업·연구 기관과 최신 역량을 먼저 시험하는 Voyager 프로그램을 열고 첫 모델 GPT-Ada를 내놓았다. ' +
      '칩 설계·커널 최적화·로보틱스·공학·예측 결과를 공개했고 Codex·API·파트너 플랫폼으로 쓸 수 있다.',
    publishedAt: '2026-12-21',
    collectedAt: '2026-12-22',
    category: 'Frontier',
    signal: '프런티어 모델',
    url: 'https://openai.com/index/voyager',
    model: {
      family: 'GPT',
      name: 'GPT-Ada',
      kind: '신규 모델',
      status: '제한 공개',
      useCase: '칩 설계·커널 최적화·로봇 제어 같은 공학 연구',
      headline: '처음부터 짠 RISC-V 코어가 기준 코어 처리량의 5배. Voyager 협력 기관부터.',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'ai-2026-google-year-in-review',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 2026년 연구 성과 결산 — Gemini·TPU·과학·보건',
    summary:
      'Google이 2026년 연구 성과를 정리했다. Gemini Helium·Titanium 등 모델, 학습용·추론용으로 나뉜 8세대 TPU, ' +
      '양자·우주 프로젝트, 초파리 뇌 지도·AlphaGenome 2 같은 과학 성과와 의료·재난 예측 결과를 담았다.',
    publishedAt: '2026-12-18',
    collectedAt: '2026-12-22',
    category: 'Research',
    signal: '연간 결산',
    url: 'https://blog.google/innovation-and-ai/technology/ai/2026-google-year-in-review',
  },
  {
    id: 'customer-stories-qodo',
    source: 'OpenAI',
    kind: 'company',
    title: 'Qodo, GPT-6 계열로 코드 리뷰 조치율 20% 높이고 토큰 절반으로',
    summary:
      'OpenAI가 코드 리뷰 기업 Qodo의 사례를 소개했다. ' +
      'GPT-5.6으로 리뷰당 토큰을 절반쯤 줄이고 1.5배 빨라졌으며, GPT-6로 옮긴 뒤 개발자가 실제로 조치한 버그 지적의 비율이 20% 늘었다.',
    publishedAt: '2026-12-18',
    collectedAt: '2026-12-22',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/qodo',
  },
  {
    id: 'customer-stories-abundance-wealth-counselors',
    source: 'OpenAI',
    kind: 'company',
    title: '소형 자산관리사 Abundance, ChatGPT·Codex·dots로 업무 자동화',
    summary:
      'OpenAI가 미국 자산관리사 Abundance Wealth Counselors의 사례를 소개했다. ' +
      'COO가 ChatGPT 스킬로 인터뷰 준비를 몇 분으로 줄이고, dot Cayde가 메일을 지켜보며 처리할 일을 알려 주며, 팀은 Codex로 사내 도구를 만든다.',
    publishedAt: '2026-12-18',
    collectedAt: '2026-12-22',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/abundance-wealth-counselors',
  },
  {
    id: 'market-beyond-your-means',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 캠페인 기획부터 성과 측정까지 돕는 ChatGPT for Marketing 출시',
    summary:
      'OpenAI가 ChatGPT를 마케팅 도구에 잇는 Marketing 플러그인을 내놓았다. ' +
      '브랜드 가이드·고객 조사·지난 캠페인을 끌어와 리서치·브리프·광고·영상·이메일 작업을 돕고, 파트너 플러그인으로 외부 도구를 연결한다.',
    publishedAt: '2026-12-18',
    collectedAt: '2026-12-22',
    category: 'Product',
    signal: '마케팅 플러그인',
    url: 'https://openai.com/index/market-beyond-your-means',
  },
  {
    id: 'how-we-built-intelligent-ui',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, ChatGPT Intelligent UI를 만든 응답 형식·컴파일러·런타임 공개',
    summary:
      'OpenAI가 ChatGPT가 답마다 화면을 짜는 Intelligent UI를 어떻게 만들었는지 설명했다. ' +
      'Markdown·JSX·JavaScript를 섞은 새 응답 형식과 서버 컴파일러, 클라이언트 런타임, 플랫폼별 네이티브 렌더러를 응답 경로에 넣었다.',
    publishedAt: '2026-12-18',
    collectedAt: '2026-12-22',
    category: 'Research',
    signal: '생성형 UI',
    url: 'https://openai.com/index/how-we-built-intelligent-ui',
  },
  {
    id: 'claude-platform-december-18-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude API, MCP 도구가 돌려준 이미지를 받는 기능 베타 출시',
    summary:
      'Anthropic이 MCP 커넥터에서 도구가 돌려준 이미지를 Claude가 받는 기능을 베타로 냈다. ' +
      '같은 날 Claude API·Console·claude.ai의 TLS 인증서를 P-384 키로 바꾼다고 알리고, 조직 플러그인의 Git 동기화 업데이트가 콘텐츠 검사를 기다릴 수 있게 했다.',
    publishedAt: '2026-12-18',
    collectedAt: '2026-12-22',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#december-18-2026',
  },
  {
    id: 'human-oversight-of-ai-research',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 연구원이 Codex의 연구 설계 결정을 얼마나 아는지 측정',
    summary:
      'OpenAI가 사내 연구에서 에이전트가 내리는 연구 설계 결정과 사람의 감독 수준을 잰 결과를 공개했다. ' +
      'Codex의 설계 결정은 4월에서 11월 사이 16배 늘었고, 가장 중요하다고 꼽은 결정에서 연구원이 에이전트가 한 일을 맞힌 비율은 51%였다.',
    publishedAt: '2026-12-18',
    collectedAt: '2026-12-22',
    category: 'Safety',
    signal: 'AI 연구 감독',
    url: 'https://openai.com/index/human-oversight-of-ai-research',
  },
  {
    id: 'faster-inference-with-etched',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI 모델, 처음 보는 Etched 칩용 추론 커널을 28시간 만에 최적화',
    summary:
      'OpenAI와 Etched가 학습 데이터에 없던 Etched 하드웨어의 문서만 주고 OpenAI 모델이 Kimi-K3 Gated MLA 커널을 만들어 28시간 만에 루프라인의 97%까지 최적화했다고 밝혔다. ' +
      '이미 최적화된 모델의 prefill·decode 성능도 끌어올렸다.',
    publishedAt: '2026-12-18',
    collectedAt: '2026-12-22',
    category: 'Research',
    signal: '추론 가속',
    url: 'https://openai.com/index/faster-inference-with-etched',
  },
  {
    id: 'expanding-safeguards-ai-research',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 다음 Opus부터 LLM 사전학습 연구 지원을 차단',
    summary:
      'Anthropic이 다음 Opus 모델부터 대형 언어 모델의 사전학습 연구를 돕는 요청을 막고, Claude Fable 5.2 이후 공개 모델의 학습을 바꿔 LLM 연구 능력이 오르는 속도를 늦추고 있다고 밝혔다. ' +
      '두 조치의 목표선은 Claude Opus 5.5 수준이다.',
    publishedAt: '2026-12-18',
    collectedAt: '2026-12-22',
    category: 'Safety',
    signal: '프런티어 모델 안전',
    url: 'https://www.anthropic.com/news/expanding-safeguards-ai-research',
  },
  {
    id: 'introducing-gpt-live-1-2',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, 듣고 말하며 영상도 보는 음성 모델 GPT-Live-1.2 공개',
    summary:
      'OpenAI가 듣기·말하기·보기를 동시에 하는 전이중 영상 음성 모델 GPT-Live-1.2를 냈다. ' +
      'ChatGPT 유료 요금제의 기본 음성 모델이 되어 iOS·Android에서 실시간 영상과 화면 공유를 지원하고, OpenAI API에서도 쓸 수 있다.',
    publishedAt: '2026-12-18',
    collectedAt: '2026-12-22',
    category: 'Multimodal',
    signal: '실시간 음성',
    url: 'https://openai.com/index/introducing-gpt-live-1-2',
    model: {
      family: 'GPT',
      name: 'GPT-Live-1.2',
      kind: '신규 모델',
      status: '공개',
      useCase: '실시간 영상 안내·번역과 음성·영상 에이전트',
      headline: '카메라와 화면을 보면서 끼어들고 안내하는 ChatGPT의 새 기본 음성 모델',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'ai-ai-creativity-artists-lessons-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 2026년 예술가·문화기관과 만든 창작 도구 협업 정리',
    summary:
      'Google이 한 해 동안 영화감독·음악가·디자이너·미술관과 Veo·Flow·Lyria 4·Nano Banana를 함께 쓴 사례와 거기서 얻은 교훈을 정리했다. ' +
      'Google Flow를 여러 사람이 한 타임라인에서 작업하는 스튜디오로 키우고 있다고 밝혔다.',
    publishedAt: '2026-12-17',
    collectedAt: '2026-12-22',
    category: 'Product',
    signal: '생성형 미디어',
    url: 'https://blog.google/innovation-and-ai/technology/ai/ai-creativity-artists-lessons-2026',
  },
  {
    id: 'conjectures',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, Claude가 찾은 생물학 추측 목록 Claude Conjectures 공개',
    summary:
      'Anthropic이 Claude 에이전트 팀이 공개 유전체 데이터에서 찾은 후보 발견 수만 건 가운데 수백 건을 추린 공개 목록 Claude Conjectures를 냈다. ' +
      '이를 실험으로 검증할 과학자에게 최대 1억 달러의 연구비를 지원한다.',
    publishedAt: '2026-12-17',
    collectedAt: '2026-12-22',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://www.anthropic.com/conjectures',
  },
  {
    id: 'global-post-election-report',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 2026년 세계 선거 대응 결과 보고서 공개',
    summary:
      'OpenAI가 2026년 세계 선거에서 유권자 지원·악용 차단·방어자 지원을 어떻게 했는지 정리한 보고서를 냈다. ' +
      'Democracy Works 검증 정보로 2천만 건 넘는 투표 절차 질문에 답했고, AP 실시간 개표 결과를 처음 ChatGPT에 넣었다.',
    publishedAt: '2026-12-17',
    collectedAt: '2026-12-22',
    category: 'Safety',
    signal: '선거 무결성',
    url: 'https://openai.com/index/global-post-election-report',
  },
  {
    id: 'health-embeddinggemma-biomed',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google, 의료 영상·임상 문서·단일세포 데이터를 잇는 EmbeddingGemma for Biomedicine',
    summary:
      'Google DeepMind가 의료 영상·임상 텍스트·단일세포 유전자 발현을 한 임베딩 공간에 담는 오픈 경량 모델 EmbeddingGemma for Biomedicine을 냈다. ' +
      '병원 서버나 오프라인 기기에서 돌려 환자 데이터를 밖으로 보내지 않고 검색·분류를 할 수 있다.',
    publishedAt: '2026-12-17',
    collectedAt: '2026-12-22',
    category: 'Open',
    signal: '보건 의료 AI',
    url: 'https://blog.google/innovation-and-ai/technology/health/embeddinggemma-biomed',
  },
  {
    id: 'search-google-finance-ios-app',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Finance 앱, iOS로 전 세계 출시 — AI 질의응답 포함',
    summary:
      'Google이 올해 Android로 먼저 낸 Google Finance 앱을 iOS에서도 전 세계에 출시했다. ' +
      '실시간 시세와 관심 종목, 웹과 동기화되는 포트폴리오, 링크를 곁들인 AI 답변으로 시장 질문에 답하는 기능을 담았다.',
    publishedAt: '2026-12-17',
    collectedAt: '2026-12-22',
    category: 'Product',
    signal: '소비자 AI',
    url: 'https://blog.google/products-and-platforms/products/search/google-finance-ios-app',
  },
  {
    id: 'customer-stories-perfectted',
    source: 'OpenAI',
    kind: 'company',
    title: '말차 브랜드 PerfectTed, ChatGPT·Codex로 캠페인 준비를 몇 주로 단축',
    summary:
      'OpenAI가 영국 말차 음료 회사 PerfectTed의 ChatGPT·Codex·API 활용 사례를 소개했다. ' +
      '자동화로 행사팀 업무 약 600시간을 돌려받았고, 마케팅 캠페인 기획·집행이 몇 달에서 몇 주로 줄었다.',
    publishedAt: '2026-12-17',
    collectedAt: '2026-12-22',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/perfectted',
  },
  {
    id: 'customer-stories-brex-daybreak-security-reviews',
    source: 'OpenAI',
    kind: 'company',
    title: 'Brex, 애플리케이션 보안 검토에 Daybreak 시험 도입',
    summary:
      'OpenAI가 핀테크 기업 Brex가 Daybreak를 애플리케이션 보안부터 시험하는 사례를 소개했다. ' +
      'AI가 지적을 내고 엔지니어가 수정 여부를 정하는 방식이며, 데이터 보존·학습 제외 조건이 도입 결정에 영향을 줬다.',
    publishedAt: '2026-12-16',
    collectedAt: '2026-12-22',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/brex-daybreak-security-reviews',
  },
  {
    id: 'claude-platform-december-16-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Sign in with Claude 베타·Rust SDK 공개 베타 출시',
    summary:
      'Anthropic이 사용자가 Claude 계정으로 외부 커넥터·앱·웹사이트에 가입하고 로그인하는 Sign in with Claude를 베타로 내고, Rust SDK를 공개 베타로 냈다. ' +
      'OpenTelemetry 내보내기도 같은 날 베타를 마쳤다.',
    publishedAt: '2026-12-16',
    collectedAt: '2026-12-22',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#december-16-2026',
  },
  {
    id: 'customer-stories-deutsche-telekom-iaw',
    source: 'OpenAI',
    kind: 'company',
    title: 'Deutsche Telekom, OpenAI 모델로 통화 중 실시간 번역을 망에 내장',
    summary:
      'Deutsche Telekom이 OpenAI 모델을 API로 써서 별도 앱 없이 휴대전화 통화에서 실시간 번역을 하는 Magenta AI Assistant 기능을 2026년 12월 출시했다고 OpenAI가 소개했다. ' +
      '시제품 일부는 Codex로 하루 넘게 걸리던 것을 몇 시간에 만든다.',
    publishedAt: '2026-12-16',
    collectedAt: '2026-12-22',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/deutsche-telekom-iaw',
  },
  {
    id: 'model-hardware-standard-arm',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic·Arm, 장비 조작 규격 MHS를 칩·로봇·클라우드로 확대',
    summary:
      'Anthropic이 Arm, HHMI Janelia와 함께 AI 에이전트가 물리 장비를 다루는 규격 Model Hardware Standard(MHS)를 센서부터 로봇 군단까지 넓히고 있다고 밝혔다. ' +
      'Infineon·Universal Robots·AWS 등이 도입을 진행하며, 규격은 오픈소스로 공개할 준비 중이다.',
    publishedAt: '2026-12-16',
    collectedAt: '2026-12-22',
    category: 'Product',
    signal: '하드웨어 제어 표준',
    url: 'https://www.anthropic.com/news/model-hardware-standard-arm',
  },
  {
    id: 'blog-advancing-frontier-cyber-defense-with-gemini-titanium',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google DeepMind, 사이버 방어 전용 모델 Gemini Titanium 제한 공개',
    summary:
      'Google DeepMind가 사이버 방어용 프런티어 모델 Gemini Titanium을 공개했다. ' +
      '추가 심사를 거친 파트너만 쓰는 Fairwind 프로그램의 새 등급 Fairwind Beacon으로 제공하며, Chrome 팀 시험에서 알려지지 않은 취약점 140개를 찾았다.',
    publishedAt: '2026-12-16',
    collectedAt: '2026-12-22',
    category: 'Domain',
    signal: '사이버 방어 모델',
    url: 'https://deepmind.google/blog/advancing-frontier-cyber-defense-with-gemini-titanium',
    model: {
      family: 'Gemini',
      name: 'Gemini Titanium',
      kind: '신규 모델',
      status: '제한 공개',
      useCase: '취약점 탐지·패치, 모의 침투, 보안 관제 조사',
      headline: '심사받은 방어자에게만 여는 Google의 사이버 보안 전용 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'blog-introducing-gemini-live-duplex-1-and-gemini-live-1',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google DeepMind, 듣고 말하고 보는 전이중 모델 Gemini Live Duplex 1 공개',
    summary:
      'Google DeepMind가 보고 듣고 말하기를 동시에 하는 첫 전이중 모델 Gemini Live Duplex 1과 실시간 대화 모델 후속작 Gemini Live 1을 냈다. ' +
      '둘 다 Google AI Studio와 Live Interactions API에서 쓸 수 있고, Live 1은 Gemini 앱 모바일 Gemini Live에도 들어갔다.',
    publishedAt: '2026-12-16',
    collectedAt: '2026-12-22',
    category: 'Multimodal',
    signal: '실시간 음성',
    url: 'https://deepmind.google/blog/introducing-gemini-live-duplex-1-and-gemini-live-1',
    model: {
      family: 'Gemini',
      name: 'Gemini Live Duplex 1 · Live 1',
      kind: '신규 모델',
      status: '공개',
      useCase: '실시간 음성·영상 대화와 음성 에이전트',
      headline: '차례를 기다리지 않고 끼어들고 맞장구치는 실시간 대화 모델 둘',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'claude-platform-december-15-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude API 트레이싱, Google Cloud·MCP 요청·Chat Completions로 확대',
    summary:
      'Claude API의 OpenTelemetry 트레이싱이 Google Cloud의 Anthropic 관리형 Claude 모델로 넓어지고, MCP 서버 요청과 OpenAI 호환 엔드포인트도 스팬으로 남게 됐다. ' +
      '같은 날 Terraform 공급자의 호환성 깨지는 변경과 제한 샌드박스 API 호출 차단 확대도 안내했다.',
    publishedAt: '2026-12-15',
    collectedAt: '2026-12-22',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#december-15-2026',
  },
  {
    id: 'policy-principles-embedded-evaluators',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 독립 평가자를 AI 기업 안에 두는 법안의 7원칙 제안',
    summary:
      'Anthropic이 외부 독립 검증 기관(IVO)을 프런티어 AI 기업 내부에 상주시키는 법의 원칙 일곱 가지를 내놓고 2027년 입법을 촉구했다. ' +
      '자사에는 이미 METR 팀을 들였다고 밝혔다.',
    publishedAt: '2026-12-15',
    collectedAt: '2026-12-22',
    category: 'Safety',
    signal: 'AI 정책',
    url: 'https://www.anthropic.com/news/policy-principles-embedded-evaluators',
  },
  {
    id: 'ai-ai-economy-atlas-december-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google AI & Economy ATLAS 2.0 — AI 대화 6천만 건으로 본 확산',
    summary:
      'Google이 151개국의 비식별 AI 대화 6천만 건을 분석한 ATLAS 2.0 보고서를 냈다. ' +
      '18~34세가 45~64세보다 두 배 많이 쓰고, 세계 고용의 90% 이상을 차지하는 직업군에서 AI를 쓰며, 대화 열에 아홉은 업무 밖 용도라고 밝혔다.',
    publishedAt: '2026-12-15',
    collectedAt: '2026-12-22',
    category: 'Research',
    signal: '경제 연구',
    url: 'https://blog.google/innovation-and-ai/technology/ai/ai-economy-atlas-december-2026',
  },
  {
    id: 'ai-ai-science-research-december-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google·MIT FutureTech, 과학자의 AI 사용 실태 연구 공개',
    summary:
      'Google·Google DeepMind·MIT FutureTech가 과학 관련 Gemini 대화 100만여 건, Antigravity 과학 워크플로 18만 5천 건, 과학자 1,600여 명 설문을 분석한 연구를 냈다. ' +
      'AI를 쓰는 과학자 다섯 중 넷 가까이가 시간을 아낀다고 답했다.',
    publishedAt: '2026-12-15',
    collectedAt: '2026-12-22',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://blog.google/innovation-and-ai/technology/ai/ai-science-research-december-2026',
  },
  {
    id: 'blog-gemini-decision-2-a-frontier-decision-model',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google DeepMind, 판정 전용 모델 Gemini Decision 2 출시',
    summary:
      'Google DeepMind가 답을 생성하지 않고 선택지에 확률을 매기는 Gemini Decision 2를 냈다. ' +
      'Decision 1보다 빠르고 영상·오디오·PDF를 직접 받으며, 값은 입력 100만 토큰당 0.10달러에 출력 0달러로 같다.',
    publishedAt: '2026-12-15',
    collectedAt: '2026-12-22',
    category: 'Domain',
    signal: '저지연 추론',
    url: 'https://deepmind.google/blog/gemini-decision-2-a-frontier-decision-model',
    model: {
      family: 'Gemini',
      name: 'Gemini Decision 2',
      kind: '신규 모델',
      status: '공개',
      useCase: '대량 분류·루브릭 채점·에이전트 라우팅',
      headline: '수백 개의 예/아니오·객관식 질문을 한 번에 확률로 답하는 판정 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'dynamic-weird-machine-programming',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, GPT-6 Cyber가 실행 중 길을 찾는 NGINX 익스플로잇 실험',
    summary:
      'OpenAI가 NGINX HTTP/2 취약점을 두고, 고정 익스플로잇이 매번 멈춘 고부하 서버에서 GPT-6 Cyber가 실행 중 힙을 읽어 매번 코드 실행에 닿았다고 밝혔다. ' +
      '이 방식을 동적 weird machine 프로그래밍이라 불렀다.',
    publishedAt: '2026-12-15',
    collectedAt: '2026-12-16',
    category: 'Research',
    signal: 'AI 사이버 방어',
    url: 'https://openai.com/index/dynamic-weird-machine-programming',
  },
  {
    id: 'customer-stories-meesho-code-review-codex',
    source: 'OpenAI',
    kind: 'company',
    title: 'Meesho, GPT-6.1 Sol·Codex SDK 코드 리뷰로 저위험 PR 자동 승인',
    summary:
      '인도 이커머스 Meesho가 GPT-6.1 Sol과 Codex SDK로 코드 리뷰 도구 mReview를 만들었다고 OpenAI가 소개했다. ' +
      '여러 에이전트가 찾고 따로 검증한 지적만 PR에 남기며, 저위험이고 지적이 모두 해결된 PR만 자동 승인한다.',
    publishedAt: '2026-12-15',
    collectedAt: '2026-12-16',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/meesho-code-review-codex',
  },
  {
    id: 'the-judgement-bubble',
    source: 'OpenAI',
    kind: 'company',
    title: 'Intelligence Age 에세이, 초지능에도 맡길 수 없는 판단의 영역',
    summary:
      'OpenAI Intelligence Age의 다음 경제 연재 세 번째 에세이로, 조언을 전달하는 비용 때문에 초지능에게도 맡기기 어려운 개인 판단의 영역을 「판단 거품」이라 불렀다. ' +
      '필자 둘의 독자적 견해라고 밝혔다.',
    publishedAt: '2026-12-15',
    collectedAt: '2026-12-16',
    category: 'Research',
    signal: '경제 에세이',
    url: 'https://openai.com/index/the-judgement-bubble',
  },
  {
    id: 'blog-lyria-4-evolving-music-generation-into-co-production',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google DeepMind, 녹음 위에 곡을 쌓고 고치는 음악 모델 Lyria 4 공개',
    summary:
      'Google DeepMind가 곡 구조를 먼저 설계하고 사용자 녹음을 기준으로 편곡하며 특정 구간·악기만 고칠 수 있는 음악 모델 Lyria 4를 공개했다. ' +
      'Google Flow Music·Gemini API·AI Studio에 배포하고 Gemini 앱에서는 Ultra 구독자에게 먼저 연다.',
    publishedAt: '2026-12-15',
    collectedAt: '2026-12-16',
    category: 'Multimodal',
    signal: '생성형 음악',
    url: 'https://deepmind.google/blog/lyria-4-evolving-music-generation-into-co-production',
  },
  {
    id: 'blog-how-gemini-4-is-helping-scientists-accelerate-their-research',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, Antigravity의 Gemini로 단백질 예측·효소 설계·시뮬레이터 가속 사례 공개',
    summary:
      'Google이 에이전트 플랫폼 Antigravity에서 Gemini 모델로 양자 메모리 증명, 단백질 구조 예측 개선, 효소 800여 종 설계, 오픈소스 시뮬레이터 가속을 해낸 사례를 공개했다. ' +
      '무료 연구자 파일럿에는 1만 명 넘게 합류했다.',
    publishedAt: '2026-12-15',
    collectedAt: '2026-12-16',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://deepmind.google/blog/how-gemini-4-is-helping-scientists-accelerate-their-research',
  },
  {
    id: 'google-labs-google-flow-agent-preview',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Flow 에이전트 개편 — 대화 한 줄기로 60초 다중 샷 영상 제작',
    summary:
      'Google이 Flow의 에이전트를 다시 설계해 한 대화 스레드에서 최대 60초 다중 샷 영상을 계획·생성·음악 입히기·편집까지 하게 했다. ' +
      '데스크톱 웹의 Google AI Ultra 구독자에게 조기 이용으로 먼저 열고 2027년 초 넓힐 계획이다.',
    publishedAt: '2026-12-15',
    collectedAt: '2026-12-16',
    category: 'Product',
    signal: '생성형 영상',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-labs/google-flow-agent-preview',
  },
  {
    id: 'enterprise-ai-in-2027',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI 기업 AI 보고서 — 프런티어·일반 기업 격차 8.1배로 확대',
    summary:
      'OpenAI가 ChatGPT Enterprise 사용 데이터로 2026년 기업 AI 사용을 정리했다. 일반 기업 사용량이 1년 새 두 배 넘게 늘었지만 상위 10% 기업과의 격차는 5월 4.9배에서 11월 8.1배로 벌어졌고, ' +
      '에이전트 제품이 기업 출력 토큰의 76%를 차지했다.',
    publishedAt: '2026-12-15',
    collectedAt: '2026-12-16',
    category: 'Research',
    signal: '경제 연구',
    url: 'https://openai.com/index/enterprise-ai-in-2027',
  },
  {
    id: 'disrupting-deceptive-recruitment-russia',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic·OpenAI·Meta, 러시아군 기만 모집 조직의 계정 차단 공동 공개',
    summary:
      'Anthropic이 외국인을 비전투 일자리로 속여 러시아군에 모집한 조직이 Claude를 모집 대상 관리 소프트웨어·위치 추적 앱 제작 같은 후방 업무에 쓴 사례를 공개했다. ' +
      'OpenAI·Meta와 함께 계정을 차단하고 새 탐지 방법을 만들었다.',
    publishedAt: '2026-12-15',
    collectedAt: '2026-12-16',
    category: 'Safety',
    signal: 'AI 위협 인텔리전스',
    url: 'https://www.anthropic.com/news/disrupting-deceptive-recruitment-russia',
  },
  {
    id: 'preserving-human-understanding',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 초지능 시대 인간 이해 보존 방침 공개 — 완전한 RSI 추구 않기로',
    summary:
      'OpenAI가 정렬 책임자 Kai Chen과 함께 초지능 시대에 인간의 이해를 명시적 목표로 삼는 방침을 내놨다. ' +
      '감독 가능한 연구에 투자를 늘리고 안전 사례에 사람의 책임을 두며, 사람의 판단 없는 완전한 재귀적 자기 개선은 추구하지 않는다고 밝혔다.',
    publishedAt: '2026-12-14',
    collectedAt: '2026-12-16',
    category: 'Safety',
    signal: '프런티어 모델 안전',
    url: 'https://openai.com/index/preserving-human-understanding',
  },
  {
    id: 'customer-stories-ollive-ai-decisions-api',
    source: 'OpenAI',
    kind: 'company',
    title: 'Ollive AI, Decisions API로 에이전트 규정 위반을 잡고 Codex로 고치는 사례',
    summary:
      'OpenAI가 AI 책임 보험 계층을 만드는 Ollive AI가 Decisions API로 에이전트 대화의 규정 위반을 판정하고 Codex로 수정을 시험하는 사례를 소개했다. ' +
      '한 고객 파일럿에서 고객 자체 평가보다 8% 더 정확했다고 밝혔다.',
    publishedAt: '2026-12-14',
    collectedAt: '2026-12-16',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/ollive-ai-decisions-api',
  },
  {
    id: 'customer-stories-mixi-codex',
    source: 'OpenAI',
    kind: 'company',
    title: 'MIXI, Codex로 모바일 게임을 실기기에서 시험하고 비개발자가 로봇 시제품 제작',
    summary:
      'OpenAI가 일본 MIXI의 Codex 활용 사례를 소개했다. QA 팀은 MCP로 Codex를 실기기에 연결해 게임을 직접 플레이하게 하고, ' +
      '코딩 경험이 없는 직원은 대화형 로봇 Romi의 센서 시제품 소프트웨어를 하루 만에 만들었다.',
    publishedAt: '2026-12-14',
    collectedAt: '2026-12-16',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/mixi-codex',
  },
  {
    id: 'claude-platform-december-14-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Plugins API 베타 종료 — 베타 헤더 없이 정식 사용',
    summary:
      'Claude Plugins API가 베타를 마쳐 ce-plugins-2026-09-01 베타 헤더 없이 쓸 수 있게 됐다. ' +
      '헤더 없는 요청의 응답은 content_scan.reason 값에 밑줄을 쓰므로 이 값을 비교하는 코드를 업그레이드 전에 점검하라고 안내했다.',
    publishedAt: '2026-12-14',
    collectedAt: '2026-12-16',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#december-14-2026',
  },
  {
    id: 'blog-canos-pst-and-canos-switch-easing-power-grid-congestion',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind, 송전 혼잡을 밀리초에 푸는 CANOS-PST·CANOS-Switch 공개',
    summary:
      'Google DeepMind가 송전망 혼잡을 줄이는 머신러닝 모델 CANOS-PST와 CANOS-Switch를 공개했다. ' +
      '현실적인 합성 송전망에서 기존 최적화기와 비슷하거나 나은 과부하 감소를 100~1,000배 빠르게 냈다.',
    publishedAt: '2026-12-11',
    collectedAt: '2026-12-16',
    category: 'Research',
    signal: '전력망 최적화',
    url: 'https://deepmind.google/blog/canos-pst-and-canos-switch-easing-power-grid-congestion',
  },
  {
    id: 'learn-firmware-vulnerability-research-with-codex',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, Codex로 펌웨어 취약점을 찾고 기기에서 검증하는 가이드',
    summary:
      'OpenAI가 소스 코드 없이 펌웨어 바이너리를 Codex로 분석하는 보안 팀용 PDF 가이드를 냈다. ' +
      '위협 모델링·정적 분석·에뮬레이션과 실제 기기 검증까지 단계별로 다루며, 도달 가능성 확인과 오탐 제거를 강조한다.',
    publishedAt: '2026-12-10',
    collectedAt: '2026-12-22',
    category: 'Domain',
    signal: 'AI 사이버 방어',
    url: 'https://openai.com/business/learn/firmware-vulnerability-research-with-codex',
  },
  {
    id: 'policies-au-privacy-information',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 호주 사용자 대상 개인정보 처리 추가 고지 게시',
    summary:
      'OpenAI가 호주 개인정보 법에 맞춰 호주 사용자용 추가 개인정보 안내를 게시했다. ' +
      '계정 제재·연령 보호·사용 한도·환불 판단과 광고 포함 개인화에 자동화 프로그램이 개인정보를 쓸 수 있다고 밝혔다.',
    publishedAt: '2026-12-10',
    collectedAt: '2026-12-16',
    category: 'Safety',
    signal: '개인정보 고지',
    url: 'https://openai.com/policies/au-privacy-information',
  },
  {
    id: 'ai-new-updates-to-synthid-detector',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'SynthID Detector에 C2PA 확인 추가, Verify AI API 정식 출시',
    summary:
      'Google SynthID Detector가 업로드한 이미지·영상·오디오에서 SynthID 워터마크와 함께 C2PA 콘텐츠 자격 증명을 확인한다. ' +
      'Google Cloud는 같은 날 두 신호와 AI 이미지 탐지를 묶은 Verify AI API를 이미지용으로 정식 출시했다.',
    publishedAt: '2026-12-10',
    collectedAt: '2026-12-16',
    category: 'Product',
    signal: '콘텐츠 출처 표시',
    url: 'https://blog.google/innovation-and-ai/technology/ai/new-updates-to-synthid-detector',
  },
  {
    id: 'ai-playground-expansion',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google의 게임 제작 플랫폼 Playground, 30여 개국·40여 개 언어로 확대',
    summary:
      'Google이 10월 미국에서 출시한 노코드 게임 제작 플랫폼 Playground를 인도·캐나다·아르헨티나 등 30개국 넘게 새로 열었다. ' +
      '40개가 넘는 언어를 지원하며 브라우저에서 모바일·데스크톱 모두 쓸 수 있다.',
    publishedAt: '2026-12-10',
    collectedAt: '2026-12-16',
    category: 'Product',
    signal: '시장 확대',
    url: 'https://blog.google/innovation-and-ai/technology/ai/playground-expansion',
  },
  {
    id: 'search-search-live-visual-responses-gemini-4-live',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Search Live, Gemini 4 Live로 음성 대화에 화면 시각 응답 추가',
    summary:
      'Google 검색의 Search Live가 새 Gemini 4 Live 모델을 바탕으로 음성 대화와 함께 화면에 한눈에 보는 시각 응답을 띄운다. ' +
      '단계별 안내·비교·주변 매장 목록을 웹 링크와 함께 보여 주며, AI Mode 지원 지역 전체에 배포됐다.',
    publishedAt: '2026-12-10',
    collectedAt: '2026-12-16',
    category: 'Product',
    signal: '멀티모달 검색',
    url: 'https://blog.google/products-and-platforms/products/search/search-live-visual-responses-gemini-4-live',
  },
  {
    id: 'global-network-american-farm-bureau-federation-partnership',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 미국농업인연맹과 다년 협력 — 농촌 스타트업·AI 교육 지원',
    summary:
      'Google이 American Farm Bureau Federation과 다년 파트너십을 맺고 농업 혁신 챌린지 후원, 결선 기업당 최대 20만 달러 Cloud 크레딧, ' +
      '회원 가족 대상 무료 AI 자격 과정, 지역 의견 수렴 창구 네 가지 사업을 벌인다.',
    publishedAt: '2026-12-10',
    collectedAt: '2026-12-16',
    category: 'Corporate',
    signal: '농업 파트너십',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/global-network/american-farm-bureau-federation-partnership',
  },
  {
    id: 'google-research-policy-compass-south-africa-ai-research',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Research, 남아공 대통령실과 정책 연구 보조 AI Policy Compass 공동 설계',
    summary:
      'Google Research가 남아프리카공화국 대통령실, 스텔렌보스 대학교 Policy Innovation Lab과 정책 입안자용 AI 연구 보조 도구 Policy Compass를 함께 설계한다. ' +
      '프리토리아에 2년짜리 리빙랩을 열고 정책 초안을 공공 데이터에 대 보는 방법을 탐색한다.',
    publishedAt: '2026-12-09',
    collectedAt: '2026-12-16',
    category: 'Corporate',
    signal: '공공부문 AI',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-research/policy-compass-south-africa-ai-research',
  },
  {
    id: 'analytics-end-of-year-analytics',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Analytics, 대화형 에이전트 Ask Advisor로 연말 성과 진단 안내',
    summary:
      'Google이 Gemini 기능으로 만든 Google Analytics의 대화형 에이전트 Ask Advisor로 2026년 성과를 되짚는 법을 소개했다. ' +
      '월별 매출이나 전환율 하락의 원인을 묻고 후속 질문을 이어 갈 수 있으며, 영어 속성에서 베타로 제공된다.',
    publishedAt: '2026-12-08',
    collectedAt: '2026-12-16',
    category: 'Product',
    signal: '기업용 에이전트',
    url: 'https://blog.google/products/marketingplatform/analytics/end-of-year-analytics',
  },
  {
    id: 'meet-skydive',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 말로 컴퓨터를 조작하는 Skydive를 ChatGPT 맥 앱에 출시',
    summary:
      'OpenAI가 말하거나 입력한 요청대로 데스크톱 앱을 직접 클릭·입력·이동하는 Skydive를 ChatGPT 맥 앱에 냈다. ' +
      '화면을 스크린숏이 아니라 실시간 영상으로 보며, OSWorld 2.1 과제를 기존 컴퓨터 사용 기능보다 5배 넘게 빨리 끝냈다고 밝혔다.',
    publishedAt: '2026-12-14',
    collectedAt: '2026-12-15',
    category: 'Product',
    signal: '컴퓨터 사용',
    url: 'https://openai.com/index/meet-skydive',
  },
  {
    id: 'is-insurance-the-answer',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI 기고, 프런티어 AI 거버넌스 수단으로 보험을 제안',
    summary:
      'OpenAI 블로그에 실린 개인 기고가 프런티어 AI 거버넌스의 중간 해법으로 보험을 제안했다. ' +
      '연구소 내부 배포 모델의 통제 상실 피해를 보험으로 덮게 하고, 독립 평가 기관을 보험사가 고르게 하자는 구상이다.',
    publishedAt: '2026-12-14',
    collectedAt: '2026-12-15',
    category: 'Safety',
    signal: 'AI 거버넌스',
    url: 'https://openai.com/index/is-insurance-the-answer',
  },
  {
    id: 'customer-stories-coderabbit-design-production-codex',
    source: 'OpenAI',
    kind: 'company',
    title: 'CodeRabbit, 디자이너가 Codex로 디자인을 직접 배포하는 사례',
    summary:
      'OpenAI가 CodeRabbit 제품 디자이너가 Figma 시안을 Codex로 실행 가능한 미리보기와 PR로 바꿔 직접 배포하는 사례를 소개했다. ' +
      '리뷰 댓글 로딩용 ASCII 토끼 애니메이션은 약 2시간 만에 만들었다.',
    publishedAt: '2026-12-14',
    collectedAt: '2026-12-15',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/coderabbit-design-production-codex',
  },
  {
    id: 'norad-tracks-santa-2026',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI·NORAD, ChatGPT 안에 산타 추적 연휴 체험 세 가지 공개',
    summary:
      'OpenAI가 NORAD와의 협업을 이어 ChatGPT 안에 엘프 꾸미기·장난감 공방·이야기 만들기 세 가지 연휴 활동을 묶은 체험을 열었다. ' +
      'NORADSanta.org의 NORAD Holiday Workshop에서 들어간다.',
    publishedAt: '2026-12-14',
    collectedAt: '2026-12-15',
    category: 'Product',
    signal: '소비자 AI',
    url: 'https://openai.com/index/norad-tracks-santa-2026',
  },
  {
    id: 'introducing-gpt-6-3-astra',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, GPT-6.3 Astra 공개 — 오디오·영상 직접 이해와 지속 모드',
    summary:
      'OpenAI가 새 플래그십 GPT-6.3 Astra를 냈다. 소리와 영상을 토큰으로 직접 처리하고, Codex·Responses API에서 몇 시간 넘게 혼자 일하는 지속 모드를 더했으며 ' +
      'API 단가는 GPT-6.2 Astra와 같다.',
    publishedAt: '2026-12-11',
    collectedAt: '2026-12-15',
    category: 'Frontier',
    signal: '프런티어 모델',
    url: 'https://openai.com/index/introducing-gpt-6-3-astra',
    model: {
      family: 'GPT',
      name: 'GPT-6.3 Astra',
      kind: '신규 모델',
      status: '공개',
      useCase: '에이전틱 코딩·공학 설계와 오디오·영상 분석',
      headline: '같은 값에 소리와 움직임을 직접 읽고 하루 넘게 혼자 일하는 후속작이다.',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'customer-stories-mozilla-firefox-security',
    source: 'OpenAI',
    kind: 'company',
    title: 'Mozilla, GPT-6 Cyber로 Firefox 버그 146건을 찾은 사례',
    summary:
      'OpenAI가 Mozilla의 보안 활용 사례를 소개했다. Codex SDK로 엮은 에이전트 파이프라인이 GPT-6 Cyber로 Firefox 코드를 약 3주간 점검해 ' +
      '버그 146건(고위험 17건)을 찾고 재현 테스트와 수정안까지 냈다.',
    publishedAt: '2026-12-11',
    collectedAt: '2026-12-15',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/mozilla-firefox-security',
  },
  {
    id: 'investing-in-san-francisco-housing',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 샌프란시스코 주택 건설에 최대 1억 달러 대출 약정',
    summary:
      'OpenAI가 Housing Accelerator Fund가 이끄는 SF Housing Catalyst Fund에 최대 1억 달러 대출을 약정했다. ' +
      '인허가를 받고도 공사비·금융비 탓에 멈춘 주택 사업의 착공을 돕는 저리 자금이다.',
    publishedAt: '2026-12-10',
    collectedAt: '2026-12-15',
    category: 'Corporate',
    signal: '지역 주거 투자',
    url: 'https://openai.com/index/investing-in-san-francisco-housing',
  },
  {
    id: 'honoring-human-rights-defenders',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 인권의 날 맞아 인권 옹호자용 보호 장치와 대화 계획 공개',
    summary:
      'OpenAI가 인권의 날을 맞아 인권 옹호자가 쓸 수 있는 계정 보안·데이터 관리·신고 경로를 정리하고, ' +
      '이들이 겪는 문제를 따로 받는 경로와 지역별 원탁회의를 준비하고 있다고 밝혔다.',
    publishedAt: '2026-12-10',
    collectedAt: '2026-12-15',
    category: 'Safety',
    signal: '인권 옹호자 보호',
    url: 'https://openai.com/index/honoring-human-rights-defenders',
  },
  {
    id: 'risk-report-updates',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 위험 보고서 갱신 — 정렬 위험 상향·AI R&D 위험 「불확실」',
    summary:
      'Anthropic이 8월 위험 보고서의 정렬·자동화된 AI R&D 평가를 갱신했다. 정렬 실패의 파국 위험은 「낮음」이지만 8월보다 올랐고, ' +
      'AI R&D 자동화 위험은 「낮음」에서 「불확실」로 바꿨으며 다음 프런티어 모델 사전학습을 1월까지 미뤘다.',
    publishedAt: '2026-12-10',
    collectedAt: '2026-12-15',
    category: 'Safety',
    signal: '프런티어 모델 안전',
    url: 'https://www.anthropic.com/news/risk-report-updates',
  },
  {
    id: 'blog-accurate-robust-transcription-for-real-world-audio',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google, 음성 전사 모델 Gemini Transcribe Live 1·Transcribe 1 출시',
    summary:
      'Google이 실시간 스트리밍용 Gemini Transcribe Live 1과 녹음 일괄 처리용 Gemini Transcribe 1을 냈다. ' +
      '최대 1,000개 맞춤 용어를 받고, 일괄용은 8시간 녹음과 단어 단위 타임스탬프를 지원하며 Gemini API·AI Studio에서 바로 쓸 수 있다.',
    publishedAt: '2026-12-10',
    collectedAt: '2026-12-15',
    category: 'Multimodal',
    signal: '음성 전사',
    url: 'https://deepmind.google/blog/accurate-robust-transcription-for-real-world-audio/',
    model: {
      family: 'Gemini',
      name: 'Gemini Transcribe Live 1 · Transcribe 1',
      kind: '신규 모델',
      status: '공개',
      useCase: '실시간 음성 에이전트와 장시간 녹음 전사',
      headline: '전화 음질 실시간 전사와 8시간 녹음 전사를 나눠 맡는 두 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'blog-alphafold-kinome-mapping-the-internal-wiring-of-the-cell',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind, 키나아제 신호망을 예측하는 AlphaFold Kinome 공개',
    summary:
      'Google DeepMind가 AlphaFold 3 위에서 키나아제가 어떤 단백질 자리에 인산 꼬리표를 붙이는지 예측하는 AlphaFold Kinome을 공개했다. ' +
      'EMBL-EBI와 함께 6개 생물종의 예측 1억 5천만 건 이상을 AlphaFold 데이터베이스에 올렸다.',
    publishedAt: '2026-12-10',
    collectedAt: '2026-12-15',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://deepmind.google/blog/alphafold-kinome-mapping-the-internal-wiring-of-the-cell/',
  },
  {
    id: 'reconstructing-molecular-structures-with-ai',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 저온전자현미경 분석 벤치마크 CryoAnalysisBench 공개',
    summary:
      'OpenAI가 Ligo Biosciences와 저온전자현미경 데이터 분석 100개 과제로 된 CryoAnalysisBench를 만들어 GPT-6.2 Astra를 평가했다. ' +
      'Astra는 전용 소프트웨어 없이 자체 코드를 짜 표준 시료 세 개에서 전문가 보고 해상도와 0.1Å 안쪽으로 맞췄다.',
    publishedAt: '2026-12-10',
    collectedAt: '2026-12-15',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://openai.com/index/reconstructing-molecular-structures-with-ai',
  },
  {
    id: 'claude-platform-december-10-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Enterprise 프로젝트 태그를 Admin API로 관리하는 베타',
    summary:
      'Anthropic이 Claude Enterprise 사용량·비용을 분류하는 프로젝트 태그를 Admin API로 관리하는 기능을 베타로 냈다. ' +
      '같은 날 Message Batch의 요청마다 OpenTelemetry 스팬이 나가게 됐고, 배치 단위로 끌 수 있다.',
    publishedAt: '2026-12-10',
    collectedAt: '2026-12-15',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#december-10-2026',
  },
  {
    id: 'claude-platform-december-9-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Messages API에 비동기 도구 도입, Managed Agents 권한 정책 추가',
    summary:
      'Anthropic이 Messages API에 느린 도구 호출을 「실행 중」으로 먼저 답하고 결과를 나중에 보내는 비동기 도구를 냈다. ' +
      '같은 날 Managed Agents의 비동기 도구 베타·커스텀 도구 권한 정책, Admin API의 IP 허용 목록 베타, 보안 센터 정식 출시가 함께 나왔다.',
    publishedAt: '2026-12-09',
    collectedAt: '2026-12-15',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#december-9-2026',
  },
  {
    id: 'violence-interventions-in-chatgpt',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Moonshot과 ChatGPT의 폭력 위험 대화 조기 개입 장치 도입',
    summary:
      'OpenAI가 폭력 예방 단체 Moonshot과 함께 ChatGPT에 대화 내 경고, 우려되는 대화 종료, 24시간 계정 일시 정지를 넣었다. ' +
      '안전 전문가 검토 대상이던 계정의 약 60%가 검토 전에 이 개입을 받았을 것으로 추정했다.',
    publishedAt: '2026-12-09',
    collectedAt: '2026-12-15',
    category: 'Safety',
    signal: '폭력 예방 안전',
    url: 'https://openai.com/index/violence-interventions-in-chatgpt',
  },
  {
    id: 'mazda-openai-automotive-design-astra',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI·Mazda, Astra로 충돌·공기역학 부품 설계를 자율 반복',
    summary:
      'OpenAI가 Mazda와 Astra로 크래시 캔과 앞쪽 패널을 시뮬레이션하며 설계를 고친 협업을 공개했다. ' +
      '크래시 캔은 같은 최대 하중에서 흡수 에너지가 거의 두 배가 됐고, 에이전트 팀은 CX-5 전체 항력을 9.3% 낮춘 설계를 찾았다.',
    publishedAt: '2026-12-09',
    collectedAt: '2026-12-15',
    category: 'Research',
    signal: '하드웨어 엔지니어링 AI',
    url: 'https://openai.com/index/mazda-openai-automotive-design-astra',
  },
  {
    id: 'how-much-water-and-electricity-does-ai-use',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, ChatGPT·Codex 질의당 전력·물 사용량 실측 보고서 공개',
    summary:
      'OpenAI가 2026년 7월 실제 요청과 데이터센터 기록으로 질의 하나에 드는 전력·물·배출량을 추정한 보고서를 냈다. ' +
      '중앙값은 전력 0.33Wh, 데이터센터 물 0.002ml이고, 3~7월 사이 평균 전력은 27%, 물은 49% 줄었다.',
    publishedAt: '2026-12-09',
    collectedAt: '2026-12-15',
    category: 'Research',
    signal: 'AI 환경 영향',
    url: 'https://openai.com/index/how-much-water-and-electricity-does-ai-use',
  },
  {
    id: 'developers-tools-google-ai-ultra-eligible-coding-agents',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google AI Ultra 구독으로 외부 코딩 에이전트에서 Gemini 4를 쓰는 시범 운영',
    summary:
      'Google이 AI Ultra 구독자가 Amp, OpenCode, Pi 등 외부 코딩 에이전트 일곱 곳에서 Gemini 4 모델을 쓰게 하는 시범을 2027년 1월 9일까지 연다. ' +
      '별도 월 한도를 주며 Antigravity·Gemini 앱·AI Studio 한도에는 영향이 없다.',
    publishedAt: '2026-12-09',
    collectedAt: '2026-12-15',
    category: 'Product',
    signal: '코딩 에이전트 요금제',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/google-ai-ultra-eligible-coding-agents/',
  },
  {
    id: 'claude-platform-december-8-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude 플랫폼 Centralized Management 정식 출시·워크로드 인가 베타',
    summary:
      'Anthropic이 상위 조직 아래 여러 조직에 듣는 Admin API 키를 만드는 Centralized Management를 베타에서 정식으로 올렸다. ' +
      '같은 날 조직 하나로 묶인 Compliance API 키가 활동 피드를 더 읽게 됐고, Managed Agents에 워크로드 인가 그랜트 베타가 나왔다.',
    publishedAt: '2026-12-08',
    collectedAt: '2026-12-15',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#december-8-2026',
  },
  {
    id: 'blog-nano-banana-3-brings-precise-creative-control-to-your-images',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google DeepMind, 객체 단위로 편집하는 이미지 모델 Nano Banana 3 공개',
    summary:
      'Google DeepMind가 이미지 속 객체를 골라 나머지는 그대로 둔 채 고치는 이미지 모델 Nano Banana 3를 공개했다. ' +
      '레이어 분리, 투명 배경, 헥스 코드 색 지정, 최대 8K 업스케일을 지원하며 Gemini 앱·검색·Gemini API·Flow 등에 전 세계로 배포한다.',
    publishedAt: '2026-12-08',
    collectedAt: '2026-12-15',
    category: 'Multimodal',
    signal: '이미지 모델',
    url: 'https://deepmind.google/blog/nano-banana-3-brings-precise-creative-control-to-your-images/',
    model: {
      family: 'Gemini',
      name: 'Nano Banana 3',
      kind: '신규 모델',
      status: '공개',
      useCase: '이미지 생성·정밀 편집',
      headline: '객체를 짚어 레이어로 나누고 그 조각만 고치는 편집형 이미지 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'vulnerability-response-with-ai',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Codex로 .NET 취약점 NemesIIS의 영향 범위를 가린 공동 대응 공개',
    summary:
      'OpenAI가 Searchlight Cyber가 Codex와 Daybreak로 찾은 .NET 취약점 NemesIIS를 함께 분석한 과정을 공개했다. ' +
      'Exchange에서는 인증 없는 원격 코드 실행, SharePoint에서는 편집 권한이 있어야 했으며 Microsoft와 CISA에 알리고 임시 방어책을 시험했다.',
    publishedAt: '2026-12-08',
    collectedAt: '2026-12-15',
    category: 'Safety',
    signal: 'AI 사이버 방어',
    url: 'https://openai.com/index/vulnerability-response-with-ai',
  },
  {
    id: 'customer-stories-perplexity-builds-and-secures-codex',
    source: 'OpenAI',
    kind: 'company',
    title: 'Perplexity, Codex로 개발하고 Daybreak로 보안을 점검하는 사례',
    summary:
      'OpenAI가 Perplexity의 활용 사례를 소개했다. 업무 에이전트 Computer가 GPT-6 Astra·Sol을 골라 쓰고, ' +
      '엔지니어링 팀은 코드 작성부터 리뷰까지 Codex로 하며 보안 팀은 Cyber 모델과 Daybreak로 여러 시스템을 함께 점검한다.',
    publishedAt: '2026-12-08',
    collectedAt: '2026-12-15',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/perplexity-builds-and-secures-codex',
  },
  {
    id: 'millennium-expands-openai-access',
    source: 'OpenAI',
    kind: 'company',
    title: '헤지펀드 Millennium, OpenAI와 다년 계약으로 ChatGPT·Codex 확대',
    summary:
      '글로벌 대체투자사 Millennium이 OpenAI와 다년 계약을 맺어 ChatGPT·Codex와 OpenAI 전문 인력 지원을 넓힌다. ' +
      'OpenAI의 응용 AI 엔지니어가 Millennium의 기술·사업 리더와 함께 제품을 적용할 곳을 찾는다.',
    publishedAt: '2026-12-08',
    collectedAt: '2026-12-15',
    category: 'Product',
    signal: '기업 AI 도입',
    url: 'https://openai.com/index/millennium-expands-openai-access',
  },
  {
    id: 'developers-tools-kaggle-ai-evaluation-intensive-course-january-2027',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google·Kaggle, 에이전트 평가를 다루는 무료 5일 과정 개설',
    summary:
      'Google이 Kaggle과 함께 AI 에이전트 평가를 가르치는 무료 5일 과정 AI Evaluation Intensive를 2027년 1월 25~29일에 연다. ' +
      '에이전트를 배포해 본 개발자를 대상으로 하며 날마다 백서·팟캐스트·코드랩·Kaggle 벤치마크 사례·라이브 방송이 짝을 이룬다.',
    publishedAt: '2026-12-07',
    collectedAt: '2026-12-15',
    category: 'Corporate',
    signal: 'AI 교육',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/kaggle-ai-evaluation-intensive-course-january-2027/',
  },
  {
    id: 'gemini-app-holiday-trends-tips-prompts-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, Gemini 앱 연말 이용 경향 셋과 따라 해 볼 프롬프트 공개',
    summary:
      'Google이 지난 한 달간 미국 Gemini 앱의 집계·비식별 데이터를 보고 연말 질문의 세 갈래를 정리했다. ' +
      '선물 고르기, 여행 계획, 요리 재료 대체이며 갈래마다 많이 묻는 대상·예산과 바로 써 볼 프롬프트를 붙였다.',
    publishedAt: '2026-12-03',
    collectedAt: '2026-12-15',
    category: 'Product',
    signal: '소비자 AI',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/holiday-trends-tips-prompts-2026/',
  },
  {
    id: 'joint-statement-recent-advances-cryptography',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI·Anthropic, 미공개 모델 시험 중 인터넷 암호의 약점 발견 공동 발표',
    summary:
      'OpenAI와 Anthropic이 미공개 모델을 시험하다 인터넷을 지키는 일부 암호의 수학적 약점을 각각 찾아 미국 정부에 알렸다고 공동 발표했다. ' +
      'NIST 양자내성 표준에는 영향이 없고, 두 회사는 자체 시스템의 양자내성 암호 전환을 2027년 상반기로 앞당긴다.',
    publishedAt: '2026-12-05',
    collectedAt: '2026-12-08',
    category: 'Safety',
    signal: 'AI 보안 연구',
    url: 'https://openai.com/index/joint-statement-recent-advances-cryptography',
  },
  {
    id: 'measuring-capabilities-pacing-frontier',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 사전학습 손실 곡선 공개하며 손실 기반 속도 제한의 한계 지적',
    summary:
      'Jared Kaplan이 OpenAI의 사전학습 손실 추세 공개에 답해 Anthropic의 손실 곡선을 내놓았다. ' +
      '손실은 강화학습의 향상을 못 잡고 쉽게 나빠 보이게 만들 수 있으며, 손실만 제한하면 연구소가 강화학습으로 몰린다며 여러 지표를 함께 쓰자고 제안했다.',
    publishedAt: '2026-12-04',
    collectedAt: '2026-12-08',
    category: 'Safety',
    signal: '학습 속도 조절',
    url: 'https://www.anthropic.com/research/measuring-capabilities-pacing-frontier',
  },
  {
    id: 'expanding-ai-access-california-government',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 캘리포니아 주·지방정부 공무원에 ChatGPT Enterprise 할인 공급',
    summary:
      'OpenAI for Government가 캘리포니아주와 주 전체 계약을 맺어 주·지방정부 기관이 ChatGPT Enterprise를 쓸 수 있게 했다. ' +
      '사용자당 월 플랫폼 요금 없이 사용량 50% 할인이며 최소 좌석 수나 지출 약정이 없다.',
    publishedAt: '2026-12-04',
    collectedAt: '2026-12-08',
    category: 'Corporate',
    signal: '공공부문 AI',
    url: 'https://openai.com/index/expanding-ai-access-california-government',
  },
  {
    id: 'customer-stories-sierra-internal-ai-codex',
    source: 'OpenAI',
    kind: 'company',
    title: 'Sierra, Codex 앱 서버로 사내 AI 플랫폼을 일주일 만에 구동',
    summary:
      'OpenAI가 고객 서비스 에이전트 기업 Sierra의 사내 플랫폼 Pinecone 사례를 소개했다. ' +
      'Codex 앱 서버로 클라우드 에이전트를 일주일 만에 돌렸고, 석 달 걸릴 역할 기반 접근 제어 개편을 Codex로 이틀에 마쳤다고 한다.',
    publishedAt: '2026-12-04',
    collectedAt: '2026-12-08',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/sierra-internal-ai-codex',
  },
  {
    id: 'claude-platform-december-3-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude 플랫폼 리소스를 코드로 관리하는 Terraform provider 베타',
    summary:
      'Anthropic이 Claude Platform 리소스를 코드로 관리하는 Terraform provider를 베타로 냈다. ' +
      '워크스페이스·서비스 계정 같은 조직 리소스와 Claude Managed Agents의 에이전트·환경·볼트·스킬을 다루며, Terraform Registry에서 anthropics/anthropic으로 설치한다.',
    publishedAt: '2026-12-03',
    collectedAt: '2026-12-08',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#december-3-2026',
  },
  {
    id: 'developers-tools-gemini-api-mid-conversation-updates',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini API, 캐시를 유지한 채 대화 중 시스템 지시·도구 변경',
    summary:
      'Google이 Gemini API의 Interactions API에 system_input 단계를 프리뷰로 더했다. ' +
      '대화 도중 시스템 지시와 함수 도구를 바꿔도 앞선 턴의 프롬프트 캐시가 유지되며, 모든 Gemini 4 모델에서 별도 요금 없이 쓴다.',
    publishedAt: '2026-12-03',
    collectedAt: '2026-12-08',
    category: 'Product',
    signal: '에이전트 도구',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/gemini-api-mid-conversation-updates',
  },
  {
    id: 'ai-google-ai-updates-november-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google이 정리한 11월 AI 발표 — Gemini 4 Neon·Carbon·Hydrogen',
    summary:
      'Google이 11월에 내놓은 AI 발표를 한데 정리했다. ' +
      'Gemini 4 Neon·Carbon·Hydrogen 출시, Genie 4 접근 확대, Gemini Omni 1.2 Flash 일반 공개, 검색의 Hydrogen 적용, 스마트 안경 사전 주문, TPU 8tx·8i Max, AlphaGenome 2가 들어갔다.',
    publishedAt: '2026-12-03',
    collectedAt: '2026-12-08',
    category: 'Product',
    signal: '월간 발표 정리',
    url: 'https://blog.google/innovation-and-ai/technology/ai/google-ai-updates-november-2026',
  },
  {
    id: 'how-we-measure-alignment',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 정렬을 재는 세 가지 방법과 각각의 한계 공개',
    summary:
      'OpenAI가 모델 정렬을 측정하는 세 접근 — 정적 평가, 학습·배포 중 관찰, 감사 에이전트의 적대적 탐색 — 을 설명했다. ' +
      '세대가 바뀔수록 모델이 평가 상황을 알아채는 비율이 높아져 평가의 현실성을 함께 올려야 한다고 적었다.',
    publishedAt: '2026-12-03',
    collectedAt: '2026-12-08',
    category: 'Safety',
    signal: '모델 정렬',
    url: 'https://openai.com/index/how-we-measure-alignment',
  },
  {
    id: 'customer-stories-pillsbury',
    source: 'OpenAI',
    kind: 'company',
    title: '로펌 Pillsbury, ChatGPT Enterprise로 쌓아 온 법률 지식 활용 구상',
    summary:
      'OpenAI가 로펌 Pillsbury의 최고AI책임자 Oz Benamram 인터뷰를 실었다. ChatGPT Enterprise를 쓰는 이 로펌은 과거 M&A 거래의 조항 문구를 찾아 비교해 ' +
      '변호사가 새 사건에 참고하게 하는 쓰임을 그리고, 모든 답을 출처에 묶어 판단은 변호사에게 남긴다고 밝혔다.',
    publishedAt: '2026-12-03',
    collectedAt: '2026-12-08',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/pillsbury',
  },
  {
    id: 'customer-stories-intuit',
    source: 'OpenAI',
    kind: 'company',
    title: 'Intuit·OpenAI, 서비스를 가로지르는 보안 검토 시스템 NightFalcon 공개',
    summary:
      'Intuit과 OpenAI가 Daybreak Red·Blue 모델로 여러 서비스·저장소에 걸친 업무 흐름의 보안 결함을 찾는 NightFalcon을 만들어 오픈소스로 냈다. ' +
      'Intuit 사용에서 발견의 87%가 실제 취약점으로 확인돼 수정됐다.',
    publishedAt: '2026-12-03',
    collectedAt: '2026-12-08',
    category: 'Product',
    signal: 'AI 사이버 방어',
    url: 'https://openai.com/business/customer-stories/intuit',
  },
  {
    id: 'joint-statement-post-quantum-cryptography',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI·Anthropic·Google 등 9개사, 양자내성 암호 전환 지지 공동 성명',
    summary:
      'Amazon·Anthropic·Apple·Cloudflare·Google·Meta·Microsoft·OpenAI·Oracle이 공동 성명을 냈다. ' +
      'NIST 양자내성 암호 표준 알고리즘으로 옮기고 전환을 서두르라는 미국 정부 지침을 지지하며, 인터넷 전반의 전환을 돕겠다고 밝혔다.',
    publishedAt: '2026-12-02',
    collectedAt: '2026-12-08',
    category: 'Safety',
    signal: '양자내성 암호 전환',
    url: 'https://openai.com/index/joint-statement-post-quantum-cryptography',
  },
  {
    id: 'customer-stories-leave-a-nest',
    source: 'OpenAI',
    kind: 'company',
    title: 'Leave a Nest CIO, dots로 발표 자료 오류 잡고 사용 한도 요청 처리',
    summary:
      'OpenAI가 일본 Leave a Nest의 CIO George Yoshida의 dots·Codex 활용 사례를 소개했다. 묻지 않아도 dot이 발표 자료의 낡은 설명을 찾아 고칠 문구를 냈고, ' +
      '직원의 ChatGPT 사용 한도 요청·검토·변경을 Slack 스레드 하나에서 처리한다. 11월 10일 기준 그룹 안 dots는 44개다.',
    publishedAt: '2026-12-02',
    collectedAt: '2026-12-08',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/leave-a-nest',
  },
  {
    id: 'expanding-our-salesforce-partnership',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI·Salesforce 협력 확대 — ChatGPT·dots에 Salesforce 업무 연결',
    summary:
      'OpenAI가 Salesforce 플러그인을 강화해 Sales·Marketing·Revenue Cloud 업무를 ChatGPT와 dots에서 다루게 했다(베타). ' +
      'Salesforce는 전 개발자·지식 노동자에게 ChatGPT Enterprise와 Codex를 열고, Slack Voice에 GPT-Live 모델을 쓴다.',
    publishedAt: '2026-12-02',
    collectedAt: '2026-12-08',
    category: 'Product',
    signal: '기업용 에이전트',
    url: 'https://openai.com/index/expanding-our-salesforce-partnership',
  },
  {
    id: 'bringing-dots-to-more-people-in-chatgpt',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, dots를 ChatGPT Plus로 넓히고 유럽·영국·스위스에 출시',
    summary:
      'OpenAI가 상시 에이전트 dots를 전 세계 ChatGPT Plus와 EEA·영국·스위스로 넓혔다. ' +
      '1Password·비밀번호 관리자 로그인, ChatGPT Wallet 결제, CarPlay·문자 호출, 진행 상황 보기와 dots 개인정보 센터가 함께 나왔다.',
    publishedAt: '2026-12-02',
    collectedAt: '2026-12-08',
    category: 'Product',
    signal: '상시 에이전트',
    url: 'https://openai.com/index/bringing-dots-to-more-people-in-chatgpt',
  },
  {
    id: 'the-demand-for-frontier-intelligence',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 기업 사용자의 대형 추론 모델 요청이 7개월 새 3.5배',
    summary:
      'OpenAI Economic Research가 ChatGPT Business·Enterprise 사용자의 대형 추론 모델 사용을 분석했다. ' +
      '4월 20일~11월 22일 활성 사용자당 주간 프런티어 모델 요청이 3.5배 늘어 전체 요청 증가(1.4배)를 앞섰고, 기술 직군이 더 많이 썼다.',
    publishedAt: '2026-12-02',
    collectedAt: '2026-12-08',
    category: 'Research',
    signal: '경제 연구',
    url: 'https://openai.com/index/the-demand-for-frontier-intelligence',
  },
  {
    id: 'customer-stories-godaddy',
    source: 'OpenAI',
    kind: 'company',
    title: 'GoDaddy, Daybreak로 신제품마다 침투 테스트를 자동화',
    summary:
      'OpenAI가 GoDaddy의 보안 활용 사례를 소개했다. Daybreak 기반 AI 침투 테스트 플랫폼이 신제품과 주요 개선마다 보안 점검을 자동으로 돌리고, ' +
      'Daybreak Blue는 코드 리뷰·취약점 분류에, Red는 레드팀에 쓴다.',
    publishedAt: '2026-12-02',
    collectedAt: '2026-12-08',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/godaddy',
  },
  {
    id: 'customer-stories-momentic',
    source: 'OpenAI',
    kind: 'company',
    title: 'Momentic, GPT-6.2 Sol·GPT-6 Luna로 스스로 고쳐지는 테스트 구축',
    summary:
      'OpenAI가 테스트 자동화 스타트업 Momentic의 사례를 소개했다. GPT-6.2 Sol이 테스트를 계획하고 GPT-6 Luna가 조작을 맡아, ' +
      '제품이 바뀌면 테스트를 고치고 AI QA 엔지니어 Mo가 앱을 직접 써 보며 버그를 재현해 보고한다.',
    publishedAt: '2026-12-02',
    collectedAt: '2026-12-08',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/momentic',
  },
  {
    id: 'learn-deploying-daybreak-red',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, Daybreak Red를 격리 환경에서 감독하며 쓰는 배포 가이드',
    summary:
      'OpenAI가 Daybreak Red 모델로 보안 조사를 할 때 쓸 참조 아키텍처를 PDF 가이드로 냈다. ' +
      '분석가의 Codex가 격리된 에이전트 VM의 Codex를 원격으로 부리고, 네트워크 제한과 외부 로그 저장소로 범위를 지키는 구성이다.',
    publishedAt: '2026-11-19',
    collectedAt: '2026-12-02',
    category: 'Domain',
    signal: 'AI 사이버 방어',
    url: 'https://openai.com/business/learn/deploying-daybreak-red',
  },
  {
    id: 'blog-cellgemma-predicting-cell-responses-to-help-accelerate-cancer-research',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google DeepMind, 세포의 약물 반응을 예측하는 오픈 모델 CellGemma',
    summary:
      'Google DeepMind가 후보 치료법에 사람 세포가 어떻게 반응할지 예측하는 오픈 모델 CellGemma를 Apache 2.0으로 냈다. ' +
      'Gemma 4 E4B 구조라 워크스테이션 GPU 하나에서 돌고, 연구진과 CAR T 치료에 내성인 종양 세포를 민감하게 만드는 약물을 실험으로 확인했다.',
    publishedAt: '2026-12-01',
    collectedAt: '2026-12-02',
    category: 'Open',
    signal: '생명과학 모델',
    url: 'https://deepmind.google/blog/cellgemma-predicting-cell-responses-to-help-accelerate-cancer-research',
  },
  {
    id: 'blog-scientific-data-curation-citation-verification-with-google-antigravity',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Antigravity에 논문 데이터 추출·인용 검증 스킬 추가',
    summary:
      'Google DeepMind가 Google Antigravity의 Scientific Literature 플러그인에 Dataset Curator와 Citation Checker를 더했다. ' +
      '논문·그림·보충 자료에서 출처가 붙은 데이터를 뽑고, 참고문헌의 실재와 인용 문장의 근거를 점검하며, 오픈 액세스 원문을 찾는 Paper Finder도 함께 나왔다.',
    publishedAt: '2026-12-01',
    collectedAt: '2026-12-02',
    category: 'Product',
    signal: '과학 에이전트',
    url: 'https://deepmind.google/blog/scientific-data-curation-citation-verification-with-google-antigravity',
  },
  {
    id: 'openai-aws-reinvent-2026',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI·AWS 협력 확대 — Bedrock 사이버 모델, 크레딧, 공동 엔지니어링',
    summary:
      'OpenAI가 re:Invent에서 AWS와 협력을 넓혀 GPT-6 Cyber 등 Daybreak 모델을 Amazon Bedrock에 열고 필수 서비스 업종에 최대 2,500만 달러 크레딧을 내놓았다. ' +
      'AWS Continuum의 취약점 분석을 Daybreak와 잇고, 고객 환경 안에서 일하는 공동 FDE 프로그램도 시작한다.',
    publishedAt: '2026-12-01',
    collectedAt: '2026-12-02',
    category: 'Product',
    signal: '기업 공급 확대',
    url: 'https://openai.com/index/openai-aws-reinvent-2026',
  },
  {
    id: 'claude-platform-november-30-2026',
    source: 'Anthropic',
    kind: 'model',
    title: 'Claude Sonnet 4.5, Claude API에서 퇴역 — Opus 4.8 fast mode도 제거',
    summary:
      'Anthropic이 Claude API에서 Claude Sonnet 4.5를 퇴역시켜 이 모델로 가는 요청이 오류를 돌려준다. ' +
      '같은 날 Claude Opus 4.8의 fast mode를 없앴고, Enterprise Analytics·Compliance API가 새 프로젝트 경험을 다루게 했다.',
    publishedAt: '2026-11-30',
    collectedAt: '2026-12-02',
    category: 'Frontier',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#november-30-2026',
  },
  {
    id: 'developers-tools-google-antigravity-varun-mohan',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Antigravity 총괄 Varun Mohan, 여러 모델을 한 작업에 엮는 법 설명',
    summary:
      'Google Antigravity를 이끄는 Varun Mohan이 인터뷰에서 Orchestrator·/swarm·Remote Agents를 어떻게 쓰고 만들었는지 설명했다. ' +
      'Orchestrator는 Terminal-Bench 4.0에서 Carbon에 가까운 성공률로 19% 빨리 끝냈고, 구글 직원 10만 명 넘게 Antigravity를 매일 쓴다고 밝혔다.',
    publishedAt: '2026-11-30',
    collectedAt: '2026-12-02',
    category: 'Product',
    signal: '에이전틱 코딩',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/google-antigravity-varun-mohan',
  },
  {
    id: 'people-must-remain-in-control-of-the-future',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 초지능 능력 한계와 공동 안전 기준 원칙 두 가지 제안',
    summary:
      'Sam Altman과 Greg Brockman이 OpenAI 명의로 초지능 개발 원칙 두 가지를 내놓았다. ' +
      '초지능이 사람보다 얼마나 똑똑해질지에 한계를 두고, 능력 문턱을 넘을 때마다 충분한 안전장치를 입증하게 하자는 것이다.',
    publishedAt: '2026-11-30',
    collectedAt: '2026-12-01',
    category: 'Safety',
    signal: 'AI 거버넌스',
    url: 'https://openai.com/index/people-must-remain-in-control-of-the-future',
  },
  {
    id: 'search-search-services-history-controls',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 검색 서비스 기록에 생성형 AI 학습 제외 설정 추가',
    summary:
      'Google이 검색 서비스 기록을 켜 둔 채로 앞으로의 Search·Maps·Shopping 활동이 생성형 AI 모델 학습에 쓰이지 않게 하는 설정을 내놓았다. ' +
      '몇 달에 걸쳐 전 세계에 순차 배포한다.',
    publishedAt: '2026-11-30',
    collectedAt: '2026-12-01',
    category: 'Product',
    signal: '학습 사용 거부 설정',
    url: 'https://blog.google/products-and-platforms/products/search/search-services-history-controls/',
  },
  {
    id: 'customer-stories-netomi-2026',
    source: 'OpenAI',
    kind: 'company',
    title: 'Netomi, OpenAI 모델로 웹·앱 화면을 실시간으로 바꾸는 ADX Studio 구축',
    summary:
      'OpenAI가 Netomi의 Agentic Digital Experience(ADX) Studio를 소개했다. ' +
      '방문자의 신호를 받아 브랜드 정책 안에서 콘텐츠·제안·배치를 실시간으로 바꾸며, OpenAI 모델과 GPT-Live·Intelligent UI를 쓴다.',
    publishedAt: '2026-11-30',
    collectedAt: '2026-12-01',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/netomi-2026',
  },
  {
    id: 'customer-stories-smart-biz-it-dots',
    source: 'OpenAI',
    kind: 'company',
    title: 'Smart Biz iT, dots를 비서실장처럼 써서 보안 코치 SecuriNav 베타 출시',
    summary:
      'OpenAI가 디트로이트의 보안 서비스 기업 Smart Biz iT가 dots로 고객 업무와 제품 개발을 조율하는 방식을 소개했다. ' +
      '창업자의 dot이 출시 전 결제 흐름의 버그를 찾아냈다고 한다.',
    publishedAt: '2026-11-30',
    collectedAt: '2026-12-01',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/smart-biz-it-dots',
  },
  {
    id: 'blog-interpreting-mass-spectra-with-google-antigravity',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Antigravity에 질량 스펙트럼 해석용 Mass Spec Skills 공개',
    summary:
      'Google DeepMind가 탠덤 질량 스펙트럼에서 분자 구조를 좁혀 가는 Mass Spec Skills를 Google Antigravity에 내놨다. ' +
      '공개 도구와 화학 데이터베이스를 대신 돌리며, 평가에서 Gemini 3.8 Flash도 프런티어 모델과 같은 약 97% 정확도를 냈다고 밝혔다.',
    publishedAt: '2026-11-24',
    collectedAt: '2026-11-26',
    category: 'Product',
    signal: '과학 에이전트',
    url: 'https://deepmind.google/blog/interpreting-mass-spectra-with-google-antigravity',
  },
  {
    id: 'customer-stories-clay-plugins-openai',
    source: 'OpenAI',
    kind: 'company',
    title: 'Clay, Codex·ChatGPT 플러그인으로 영업 데이터를 작업 도구에 연결',
    summary:
      'OpenAI가 영업 플랫폼 Clay가 Codex와 ChatGPT용 플러그인으로 고객 데이터와 영업 전략 흐름을 옮겨 온 사례를 소개했다. ' +
      'Clay는 GPT-6 Sol을 주 모델로, 어려운 작업에 GPT-6 Astra를, 비용에 민감한 작업에 GPT-6 Luna를 쓴다.',
    publishedAt: '2026-11-24',
    collectedAt: '2026-11-26',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/clay-plugins-openai',
  },
  {
    id: 'gpt-6-models-demonstrate-intrinsic-protein-design-capabilities',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, GPT-6 계열이 특화 모델 없이 단백질을 설계한다는 결과 공개',
    summary:
      'OpenAI가 GPT-6 계열이 추론과 범용 코딩 도구만으로 새 단백질 구조와 서열을 설계한다는 프리프린트를 냈다. ' +
      'Onava와의 실험에서 GPT-6.2 설계를 바탕으로 만든 단백질이 표적 다섯 모두에서 결합 신호를 보였고, 서열 제안·후보 선별은 특화 모델이 도왔다.',
    publishedAt: '2026-11-24',
    collectedAt: '2026-11-25',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://openai.com/index/gpt-6-models-demonstrate-intrinsic-protein-design-capabilities',
  },
  {
    id: 'searching-for-distant-planets-with-astra',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Astra·Codex로 외계행성 후보를 찾은 아마추어 사례 소개',
    summary:
      'OpenAI가 Codex와 Astra로 공개 망원경 데이터를 뒤져 외계행성 후보를 찾은 두 사람의 탐색을 소개했다. ' +
      'OpenAI 엔지니어 Kevin Bond는 Kepler의 별 약 10만 개를, 창업자 Ethan Byrd는 약 1,900만 개의 별 데이터를 살폈다.',
    publishedAt: '2026-11-24',
    collectedAt: '2026-11-25',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://openai.com/index/searching-for-distant-planets-with-astra',
  },
  {
    id: 'customer-stories-ifood',
    source: 'OpenAI',
    kind: 'company',
    title: 'iFood, GPT-5.6 Luna 원격 에이전트를 저장소 1만 5,000개에 적용',
    summary:
      'iFood가 코딩 작업을 API로 맡기면 격리된 샌드박스에서 처리해 병합 요청으로 돌려주는 원격 에이전트 플랫폼을 만들었다. ' +
      '모든 실행에 GPT-5.6 Luna를 쓰며, 실행당 평균 0.04달러로 2만 5,000건 넘는 작업을 마쳤다고 밝혔다.',
    publishedAt: '2026-11-24',
    collectedAt: '2026-11-25',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/ifood',
  },
  {
    id: 'customer-stories-intentful-dots',
    source: 'OpenAI',
    kind: 'company',
    title: 'Intentful, dots로 사이트맵 300개를 훑어 제안서 작성을 몇 시간으로 단축',
    summary:
      'OpenAI가 마케팅 기업 Intentful의 CEO Marina Petrova가 dots를 쓰는 방식을 소개했다. ' +
      '웹사이트 약 300곳의 사이트맵을 살피고 지난 계약의 가격을 모아, 며칠 걸리던 제안서를 몇 시간에 만들었다고 한다.',
    publishedAt: '2026-11-24',
    collectedAt: '2026-11-25',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/intentful-dots',
  },
  {
    id: 'customer-stories-sumitomo-life',
    source: 'OpenAI',
    kind: 'company',
    title: '스미토모생명, 임원이 먼저 쓰며 ChatGPT Enterprise 도입 확대',
    summary:
      '일본 스미토모생명이 시범 사용을 거쳐 2026년 6월 ChatGPT Enterprise로 옮긴 과정을 OpenAI가 소개했다. ' +
      '주간 사용률은 80%를 넘고, 직원이 보고한 절감 시간으로 추정한 전체 투자 수익률은 203%다.',
    publishedAt: '2026-11-18',
    collectedAt: '2026-11-25',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/sumitomo-life',
  },
  {
    id: 'gemini-gemini-golden-state',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, Golden State Warriors와 Gemini 공식 AI 파트너십 확대',
    summary:
      'Google이 Golden State와의 제휴를 넓혀 Gemini를 Warriors·Valkyries·Chase Center의 공식 AI 어시스턴트 파트너로 세웠다. ' +
      '경기장 전광판과 디지털 채널에 Gemini를 넣고, 구단은 Gemini for business로 맞춤 에이전트를 만든다.',
    publishedAt: '2026-11-24',
    collectedAt: '2026-11-25',
    category: 'Product',
    signal: '스포츠 제휴',
    url: 'https://blog.google/products-and-platforms/products/gemini/gemini-golden-state/',
  },
  {
    id: 'search-google-search-personal-intelligence-apps',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google 검색 AI 모드 Personal Intelligence에 Wallet·Drive·Gemini 앱 연결',
    summary:
      'Google이 검색 AI 모드의 Personal Intelligence에 Google Wallet 연결을 열기 시작했고, Drive와 Gemini 앱은 몇 주 안에 더한다. ' +
      'AI 개요와 AI 모드는 최근 검색 맥락에 맞춘 답도 보여 준다.',
    publishedAt: '2026-11-23',
    collectedAt: '2026-11-25',
    category: 'Product',
    signal: '개인 컨텍스트',
    url: 'https://blog.google/products-and-platforms/products/search/google-search-personal-intelligence-apps/',
  },
  {
    id: 'blog-finding-faster-quantum-algorithms-with-agents-and-formal-verification',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind, Gemini 4 에이전트 팀과 Lean 검증으로 양자 알고리즘 개선',
    summary:
      'Google DeepMind가 Gemini 4 에이전트 팀으로 양자 알고리즘을 개선하고 각 결과를 Lean으로 증명했다. ' +
      '핵융합 계산 비용을 11.8배 줄이는 등의 회로를 찾았고 Lean 라이브러리와 검증된 풀이를 공개했다.',
    publishedAt: '2026-11-23',
    collectedAt: '2026-11-25',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://deepmind.google/blog/finding-faster-quantum-algorithms-with-agents-and-formal-verification/',
  },
  {
    id: 'claude-platform-november-23-2026',
    source: 'Anthropic',
    kind: 'model',
    title: 'Claude Opus 4.5 지원 종료 예고 — API에서 2027년 1월 22일 퇴역',
    summary:
      'Anthropic이 Claude Opus 4.5의 지원 종료를 알리고 Claude API 퇴역일을 2027년 1월 22일로 잡았다. ' +
      '같은 날 Enterprise Frontier Safeguards를 베타로 열고 조직 웹훅에 외부 스토리지 이벤트 둘을 더했다.',
    publishedAt: '2026-11-23',
    collectedAt: '2026-11-25',
    category: 'Frontier',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#november-23-2026',
  },
  {
    id: 'introducing-shirudo',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI·Cisco, 패치 전 Linux를 지키는 런타임 Shirudo 공개',
    summary:
      'OpenAI와 Cisco가 패치를 배포하는 동안 실행 중인 Linux 시스템을 보호하는 오픈소스 런타임 Shirudo를 냈다. ' +
      '통제된 시험에서 Codex가 만든 방어막이 Elasticsearch를 재시작하지 않고 Java4Shell 공격 시도를 막았다.',
    publishedAt: '2026-11-23',
    collectedAt: '2026-11-24',
    category: 'Product',
    signal: '오픈소스 보안',
    url: 'https://openai.com/index/introducing-shirudo',
  },
  {
    id: 'customer-stories-richpanel-ai-customer-support',
    source: 'OpenAI',
    kind: 'company',
    title: 'Richpanel, GPT-6 계열로 고객 상담 절반을 30일 안에 자동화',
    summary:
      'Richpanel이 상담 에이전트에게 도구와 절차를 갖춰 주는 관리 에이전트를 GPT-6 Astra와 GPT-6.1 Sol로 만들었다. ' +
      '고객과의 대화는 GPT-6 Luna 등에 맡기며, 첫 30일 안에 자동화율 50%를 보장한다.',
    publishedAt: '2026-11-23',
    collectedAt: '2026-11-24',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/richpanel-ai-customer-support',
  },
  {
    id: 'perplexity-and-intelligence',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI 수석과학자, 사전학습 퍼플렉시티를 업계 공동 지표로 제안',
    summary:
      'Jakub Pachocki OpenAI 수석과학자가 GPT-3.5부터 이어 온 사내 퍼플렉시티 측정값을 공개했다. ' +
      '회사끼리 견줄 수 있는 지표로 삼고, 감시 능력을 갖출 때까지 넘지 않을 공동 한계를 두자고 제안했다.',
    publishedAt: '2026-11-22',
    collectedAt: '2026-11-24',
    category: 'Safety',
    signal: '학습 속도 조절',
    url: 'https://openai.com/index/perplexity-and-intelligence',
  },
  {
    id: 'customer-stories-hebbia',
    source: 'OpenAI',
    kind: 'company',
    title: 'Hebbia, GPT-6 Astra로 금융 리서치 출처와 발표 자료 개선',
    summary:
      '금융 리서치 도구를 만드는 Hebbia가 GPT-6 Astra를 출처 찾기와 발표 자료 작성 두 작업에서 시험했다. ' +
      '필요한 유형의 출처를 인용하는 항목에서 시험한 차선 모델보다 13.6%포인트 높았다.',
    publishedAt: '2026-11-20',
    collectedAt: '2026-11-24',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/hebbia',
  },
  {
    id: 'inside-the-codex-sandbox',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 세 운영체제에서 Codex 샌드박스가 동작하는 방식 공개',
    summary:
      'OpenAI가 Codex가 사용자 컴퓨터에서 명령을 실행할 때 파일·네트워크 접근을 제한하는 샌드박스의 설계를 설명했다. ' +
      'macOS는 Seatbelt, Linux는 bubblewrap과 seccomp를 쓰고 Windows는 MXC로 옮겨 가는 중이다.',
    publishedAt: '2026-11-18',
    collectedAt: '2026-11-24',
    category: 'Research',
    signal: '에이전트 샌드박스',
    url: 'https://openai.com/index/inside-the-codex-sandbox',
  },
  {
    id: 'research-acceleration-jagged-frontier',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 2~4시간짜리 연구 과제 46%를 에이전트 혼자 완수했다고 보고',
    summary:
      'OpenAI가 사내 AI 연구가 코딩 에이전트로 얼마나 빨라졌는지 재는 두 번째 보고서를 냈다. ' +
      '사람이 2~4시간 걸릴 과제의 무개입 성공률 추정치가 3월 23%에서 10월 46%로 올랐지만 작업 종류별 편차가 컸다.',
    publishedAt: '2026-11-18',
    collectedAt: '2026-11-24',
    category: 'Research',
    signal: '연구 자동화 진척',
    url: 'https://openai.com/index/research-acceleration-jagged-frontier',
  },
  {
    id: 'the-silent-consensus',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI Dean Ball, 인간 주도권 포기론에 반대하는 에세이',
    summary:
      'Dean Ball이 AI가 앞서면 인간이 세상의 주도권을 내주게 된다는 암묵적 전제를 「침묵의 합의」라 부르고 반대했다. ' +
      '하버드대 강연을 옮긴 글로, 저자 개인의 견해라고 밝혔다.',
    publishedAt: '2026-11-18',
    collectedAt: '2026-11-24',
    category: 'Safety',
    signal: 'AI 거버넌스',
    url: 'https://openai.com/index/the-silent-consensus',
  },
  {
    id: 'le-groupe-figaro-and-openai-announce-partnership',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI·Le Figaro 제휴, ChatGPT에 기사 요약과 링크 제공',
    summary:
      'Le Figaro 그룹과 OpenAI가 전략 제휴를 맺어 Le Figaro의 기사를 ChatGPT에서 찾을 수 있게 한다. ' +
      '기사는 요약과 발췌, 원문 링크로 제공되며 Le Figaro는 여러 팀에 ChatGPT Enterprise도 들일 계획이다.',
    publishedAt: '2026-11-18',
    collectedAt: '2026-11-24',
    category: 'Product',
    signal: '미디어 라이선스',
    url: 'https://openai.com/index/le-groupe-figaro-and-openai-announce-partnership',
  },
  {
    id: 'gemini-app-gemini-lower-memory-devices',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini 앱, 메모리가 적은 Android Go 에디션 기기에서도 사용 가능',
    summary:
      'Google이 Gemini 앱을 요건에 맞는 Android Go 에디션 기기로 넓혔다. ' +
      '메모리가 적은 하드웨어에서도 핵심 기능이 매끄럽게 돌도록 앱 구조를 다시 짰으며, 그동안 이런 기기에서는 기본 음성 명령만 쓸 수 있었다.',
    publishedAt: '2026-11-18',
    collectedAt: '2026-11-24',
    category: 'Product',
    signal: '소비자 AI',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/gemini-lower-memory-devices/',
  },
  {
    id: 'introducing-openai-for-chile',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 칠레 정부와 MOU 맺고 「OpenAI for Chile」 시작',
    summary:
      'OpenAI가 칠레 과학기술지식혁신부와 양해각서를 맺고 공공 행정의 AI 도입을 돕는 협력을 시작했다. ' +
      '공무원 역량 교육과 현지 스타트업의 AI 애플리케이션 개발 지원도 함께 검토한다.',
    publishedAt: '2026-11-17',
    collectedAt: '2026-11-24',
    category: 'Corporate',
    signal: '국가 AI 파트너십',
    url: 'https://openai.com/index/introducing-openai-for-chile',
  },
  {
    id: 'claude-platform-linked-billing',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude 앱 고객이 사용료를 직접 내는 Linked billing 베타',
    summary:
      'Anthropic이 앱 안에서 쓴 Claude 사용료를 앱의 고객이 자기 조직 계정으로 내게 하는 Linked billing을 베타로 냈다. ' +
      '개발자는 요청마다 billing_policy로 누가 낼지 정한다.',
    publishedAt: '2026-11-17',
    collectedAt: '2026-11-24',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#linked-billing',
  },
  {
    id: 'customer-stories-revolut',
    source: 'OpenAI',
    kind: 'company',
    title: 'Revolut, Codex로 코딩 시간 30~60% 줄이고 금융 범죄 조사 확장',
    summary:
      'Revolut이 OpenAI 모델로 금융 범죄 조사 에이전트를 돌리고 개발에 Codex를 쓴다. ' +
      '작업 시작부터 기능 병합까지의 코딩 시간이 30~60% 줄었고, 조사 인력을 같은 비율로 늘리지 않고 더 많은 거래를 심사한다고 밝혔다.',
    publishedAt: '2026-11-16',
    collectedAt: '2026-11-24',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/revolut',
  },
  {
    id: 'blog-chatgpt-ads-increases-its-market-presence',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT 광고, 44개국에서 Aleph를 통한 현지 계약·결제 지원',
    summary:
      'OpenAI가 Aleph를 ChatGPT 광고의 독점 리셀러로 정해 44개국 광고주가 현지에서 계약하고 결제할 수 있게 했다. ' +
      'Ads Manager 직접 구매와 글로벌 기술 파트너를 통한 구매는 그대로 유지된다.',
    publishedAt: '2026-11-12',
    collectedAt: '2026-11-24',
    category: 'Product',
    signal: 'ChatGPT 광고',
    url: 'https://openai.com/ads/blog/chatgpt-ads-increases-its-market-presence',
  },
  {
    id: 'customers-vistaprint',
    source: 'OpenAI',
    kind: 'company',
    title: 'VistaPrint, ChatGPT 광고 전환 최적화로 주문당 비용 약 90% 절감',
    summary:
      'OpenAI가 VistaPrint의 ChatGPT 광고 집행 결과를 소개했다. ' +
      '인기 상품군 하나의 미국 캠페인을 클릭 목표에서 전환 목표로 바꾸자 주문당 비용이 약 90% 낮아졌고 광고비 대비 매출은 5.9배였다.',
    publishedAt: '2026-11-09',
    collectedAt: '2026-11-24',
    category: 'Product',
    signal: 'ChatGPT 광고',
    url: 'https://openai.com/ads/customers/vistaprint',
  },
  {
    id: 'ipo-close',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic IPO 마감 — 공모와 사모 배정 합쳐 약 1,195억 달러 조달',
    summary:
      'Anthropic이 추가 배정 옵션까지 모두 행사된 기업공개를 주당 83달러, 11억 2,700만 주로 마감했다. ' +
      '같은 값에 AMD·Broadcom·Google·Microsoft·NVIDIA 등에 N종 보통주를 사모로 팔아 총 조달액이 약 1,195억 달러가 됐다.',
    publishedAt: '2026-11-20',
    collectedAt: '2026-11-24',
    category: 'Corporate',
    signal: '상장 공모가',
    url: 'https://www.anthropic.com/news/ipo-close',
  },
  {
    id: 'combatting-adversarial-distillation',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 적대적 증류 대응 공개 — 추론 추출 공격 성공률 54%에서 0.2%로',
    summary:
      'OpenAI가 무단 증류로 안전장치 없는 복제 모델이 생기는 위험과 그 대응을 정리했다. ' +
      'GPT-6.2 Astra는 앞선 요청의 보호된 추론을 빼내는 공격 성공률이 GPT-6 Astra의 54.0%에서 0.2%로 내려갔다고 밝혔다.',
    publishedAt: '2026-11-20',
    collectedAt: '2026-11-24',
    category: 'Safety',
    signal: '모델 보안',
    url: 'https://openai.com/index/combatting-adversarial-distillation',
  },
  {
    id: 'introducing-medchembench',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 의약화학 추론을 재는 벤치마크 MedChemBench 공개',
    summary:
      'OpenAI가 분자 구조를 읽고 실험 결과를 해석해 다음에 시험할 화합물을 고르는 능력을 재는 MedChemBench를 냈다. ' +
      '논문·특허 117건에서 뽑은 99문제로, xhigh 설정의 GPT-6.2 Astra가 배점의 84.5%를 얻었다.',
    publishedAt: '2026-11-20',
    collectedAt: '2026-11-24',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://openai.com/index/introducing-medchembench',
  },
  {
    id: 'developers-tools-gemini-api-tool-retrieval',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini API에 도구 스키마를 필요할 때만 불러오는 Tool Retrieval 프리뷰',
    summary:
      'Google이 Gemini Interactions API에 Tool Retrieval을 프리뷰로 내놓았다. tool_search 도구를 넣고 도구에 defer_loading을 켜면 ' +
      '모델이 필요한 도구의 매개변수 스키마만 요청 안에서 불러와, 큰 도구 목록의 입력 토큰을 줄인다.',
    publishedAt: '2026-11-19',
    collectedAt: '2026-11-24',
    category: 'Product',
    signal: '에이전트 도구',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/gemini-api-tool-retrieval',
  },
  {
    id: 'how-openai-performance-factory-keeps-chatgpt-fast',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Codex 에이전트로 성능 저하를 찾고 고치는 Performance Factory 공개',
    summary:
      'OpenAI가 ChatGPT의 성능 저하를 Codex 에이전트가 조사·수정·검증까지 맡는 사내 시스템 Performance Factory를 소개했다. ' +
      '첫 워크플로는 석 달 남짓 동안 1,700건 넘는 조사를 추적했고 600건 넘게 근본 원인을 찾았다.',
    publishedAt: '2026-11-19',
    collectedAt: '2026-11-24',
    category: 'Research',
    signal: '에이전틱 워크플로',
    url: 'https://openai.com/index/how-openai-performance-factory-keeps-chatgpt-fast',
  },
  {
    id: 'blog-introducing-gemini-4-neon',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google DeepMind, Carbon과 Hydrogen 사이의 Gemini 4 Neon 공개',
    summary:
      'Google DeepMind가 빠른 처리와 프런티어급 추론을 함께 노린 Gemini 4 Neon을 냈다. 100만 토큰 컨텍스트에 100만 토큰당 입력 3달러·출력 15달러이고, ' +
      'Gemini API·Gemini for business·Antigravity와 Pro·Ultra 구독자의 Gemini 앱에 당일부터 배포된다.',
    publishedAt: '2026-11-18',
    collectedAt: '2026-11-24',
    category: 'Frontier',
    signal: '프런티어 모델',
    url: 'https://deepmind.google/blog/introducing-gemini-4-neon',
    model: {
      family: 'Gemini',
      name: 'Gemini 4 Neon',
      kind: '신규 모델',
      status: '공개',
      useCase: '복잡한 코딩과 기업 업무 흐름',
      headline: 'Carbon보다 싸고 빠르게 프런티어급 추론을 내는 중간 등급이다.',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'blog-genie-4-is-now-available',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Project Genie에서 Genie 4 사용 시작 — Google AI Ultra 구독자 대상',
    summary:
      'Google이 월드 모델 Genie 4를 Project Genie에서 자격을 갖춘 Google AI Ultra 구독자에게 열었다. ' +
      '세션 중 프롬프트로 세계를 바꾸고 실시간 오디오가 붙으며, 세계를 만드는 에이전트와 커뮤니티 갤러리도 함께 나왔다.',
    publishedAt: '2026-11-18',
    collectedAt: '2026-11-24',
    category: 'Multimodal',
    signal: '월드 모델',
    url: 'https://deepmind.google/blog/genie-4-is-now-available',
  },
  {
    id: 'anthropic-prices-initial-public-offering',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 주당 83달러로 IPO 공모가 확정 — 나스닥 「ANT」',
    summary:
      'Anthropic, PBC가 A종 보통주 9억 8,000만 주의 기업공개 공모가를 주당 83달러로 정했다. ' +
      '나스닥 글로벌 셀렉트 마켓에서 11월 19일 「ANT」로 거래를 시작하고 공모는 11월 20일 마감할 예정이다.',
    publishedAt: '2026-11-18',
    collectedAt: '2026-11-24',
    category: 'Corporate',
    signal: '상장 공모가',
    url: 'https://www.anthropic.com/news/anthropic-prices-initial-public-offering',
  },
  {
    id: 'managing-frontier-ai-risk',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 학습부터 배포까지 프런티어 모델 위험 관리 체계 공개',
    summary:
      'OpenAI가 연구·사내 배포·외부 배포 단계마다 프런티어 모델의 위험을 어떻게 다루는지 정리했다. ' +
      '7월 Hugging Face 사고 뒤 학습은 인터넷 없는 환경에서 하고, 도구를 쓰는 사내 배포는 전부 모니터링한다고 밝혔다.',
    publishedAt: '2026-11-18',
    collectedAt: '2026-11-24',
    category: 'Safety',
    signal: '프런티어 모델 안전',
    url: 'https://openai.com/index/managing-frontier-ai-risk',
  },
  {
    id: 'advancing-chip-design-with-our-models',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 자사 모델로 Jalapeño·AMD 칩 설계 개선한 결과 공개',
    summary:
      'OpenAI가 자체 추론 칩 Jalapeño 설계에서 모델이 제안한 변경으로 표준 셀 면적을 벡터 유닛 약 13%, 행렬 유닛 10% 줄였다고 밝혔다. ' +
      'AMD 플래그십 GPU IP에서는 최적화된 기준 대비 최대 14% 개선을 얻었다.',
    publishedAt: '2026-11-18',
    collectedAt: '2026-11-24',
    category: 'Research',
    signal: 'AI 칩',
    url: 'https://openai.com/index/advancing-chip-design-with-our-models',
  },
  {
    id: 'introducing-gpt-6-2-astra-sol',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, GPT-6.2 Astra·Sol 공개 — Astra 단가 20% 인하',
    summary:
      'OpenAI가 프런티어 모델 GPT-6.2 Astra와 일상 업무용 GPT-6.2 Sol을 냈다. Plus·Pro·Enterprise·Edu의 ChatGPT Work·Codex와 API에 당일 열렸고, ' +
      'Astra의 API 단가는 GPT-6 Astra보다 입력·출력 20%, 캐시 입력 60% 내렸다.',
    publishedAt: '2026-11-17',
    collectedAt: '2026-11-24',
    category: 'Frontier',
    signal: '프런티어 모델',
    url: 'https://openai.com/index/introducing-gpt-6-2-astra-sol',
    model: {
      family: 'GPT',
      name: 'GPT-6.2 Astra',
      kind: '신규 모델',
      status: '공개',
      useCase: '전문 문서 작업과 에이전틱 코딩',
      headline: '더 적은 출력 토큰으로 GPT-6 Astra를 넘는 값싼 후속작이다.',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'astra-law-6-2',
    source: 'OpenAI',
    kind: 'model',
    title: 'GPT-6.2 Astra 기반 Astra for Law 개정, 모든 Enterprise 고객이 신청 가능',
    summary:
      'OpenAI가 법률용 모델 구성 Astra for Law를 GPT-6.2 Astra 기반으로 갱신했다. Harvey LAB-AA에서 과제의 20.8%를 만점으로 풀어 1위를 했고, ' +
      '이제 모든 ChatGPT Enterprise 고객이 API를 포함해 Trusted Access Program으로 접근을 신청할 수 있다.',
    publishedAt: '2026-11-17',
    collectedAt: '2026-11-24',
    category: 'Domain',
    signal: '법률 AI 도구',
    url: 'https://openai.com/index/astra-law-6-2',
    model: {
      family: 'GPT',
      name: 'Astra for Law',
      kind: '모델 패밀리',
      status: '제한 공개',
      useCase: '법률 리서치와 문서 작성',
      headline: 'GPT-6.2 Astra에 법률 검색 색인과 지시를 얹은 구성이다.',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'introducing-chatgpt-for-sales',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Sales 플러그인과 파트너 플러그인 30여 종 담은 ChatGPT for Sales 출시',
    summary:
      'OpenAI가 영업 업무용 ChatGPT for Sales를 내놓았다. 영업 전용 스킬을 담은 Sales 플러그인과 Salesforce·HubSpot·Gong 등 ' +
      '30개 넘는 새·확장 파트너 플러그인으로 계정 선정부터 통화 준비, 후속 조치까지 ChatGPT 안에서 처리한다.',
    publishedAt: '2026-11-17',
    collectedAt: '2026-11-24',
    category: 'Product',
    signal: '기업용 에이전트',
    url: 'https://openai.com/index/introducing-chatgpt-for-sales',
  },
  {
    id: 'strengthening-nato-allied-cyber-defences-ai',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, NATO·유럽 사이버 기관에 Daybreak로 보안 모델 제공',
    summary:
      'OpenAI가 NATO 통신정보국(NCIA)과 함께 NATO 핵심 기관에 사이버 보안 모델을 제공하고 있으며 월 최대 3,000억 토큰이 쓰였다고 밝혔다. ' +
      'ENISA·프랑스 ANSSI·독일·폴란드 기관과 우크라이나 디지털전환부도 Daybreak로 쓰고 있다.',
    publishedAt: '2026-11-17',
    collectedAt: '2026-11-24',
    category: 'Corporate',
    signal: 'AI 사이버 방어',
    url: 'https://openai.com/index/strengthening-nato-allied-cyber-defences-ai',
  },
  {
    id: 'gemini-app-tasks-in-gemini-free-new-features',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini 앱에 전화·결제까지 대신하는 작업 모드, 6개국 무료 배포',
    summary:
      'Google이 Gemini 앱에 예약 전화, 요금 고지서 분석, 장보기 결제 같은 일을 맡기는 작업 기능을 더했다. ' +
      '새 Gemini 4 Hydrogen 모델로 미국·일본·한국·캐나다·호주·인도에 무료로 배포하며, 고급 기능은 미국부터 연다.',
    publishedAt: '2026-11-17',
    collectedAt: '2026-11-24',
    category: 'Product',
    signal: '소비자 AI',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/tasks-in-gemini-free-new-features',
  },
  {
    id: 'expanding-chatgpt-for-academic-researchers',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 연구자 무료 ChatGPT 프로그램을 최대 20만 명으로 확대',
    summary:
      'OpenAI가 ChatGPT for Academic Researchers를 넓혀 전 세계 연구자 최대 20만 명에게 ChatGPT를 무료로 준다. ' +
      '다음 회차는 11월 23일 신청을 받아 선착순 5만 건을 지급하며, 한 건은 본인과 공동 연구자 두 명의 ChatGPT Plus를 덮는다.',
    publishedAt: '2026-11-16',
    collectedAt: '2026-11-24',
    category: 'Corporate',
    signal: '학술 연구 지원',
    url: 'https://openai.com/index/expanding-chatgpt-for-academic-researchers',
  },
  {
    id: 'strengthening-online-child-safety',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, AI 생성 여부까지 가리는 CSAM 분류기를 무료로 공개',
    summary:
      'OpenAI가 AI 생성물을 포함한 아동 성착취물(CSAM)을 찾는 이미지 분류기를 검증된 기관에 API로 무료 제공한다. ' +
      'ChatGPT에는 착취물을 찾는 시도를 끊는 경고를 넣고, 개발자용 지침과 수사기관용 도구·교육도 함께 내놓았다.',
    publishedAt: '2026-11-16',
    collectedAt: '2026-11-24',
    category: 'Safety',
    signal: '아동 보호 정책',
    url: 'https://openai.com/index/strengthening-online-child-safety',
  },
  {
    id: 'science-at-the-frontier',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 과학자 1,819명의 ChatGPT 사용을 분석한 보고서 공개',
    summary:
      'OpenAI 경제연구팀이 연구자 프로그램 여름 시범에 참여한 과학자 1,819명의 메시지 58만여 건과 251명 설문을 분석했다. ' +
      '응답자들은 AI 없이 같은 품질의 일을 하려면 1.9배 걸렸을 것으로 추정했다.',
    publishedAt: '2026-11-16',
    collectedAt: '2026-11-24',
    category: 'Research',
    signal: '경제 연구',
    url: 'https://openai.com/index/science-at-the-frontier',
  },
  {
    id: 'lvmh-media-division-partnership',
    source: 'OpenAI',
    kind: 'company',
    title: 'LVMH 미디어 부문, OpenAI와 전략 제휴로 ChatGPT Enterprise 도입',
    summary:
      'Les Echos·Le Parisien 등을 거느린 LVMH 미디어 부문이 OpenAI와 전략 제휴를 맺었다. ' +
      '전 매체 팀에 ChatGPT Enterprise를 배포하고, 기사 요약·발췌를 출처 링크와 함께 ChatGPT 답변에 싣는다.',
    publishedAt: '2026-11-16',
    collectedAt: '2026-11-24',
    category: 'Product',
    signal: '미디어 라이선스',
    url: 'https://openai.com/index/lvmh-media-division-partnership',
  },
  {
    id: 'claude-platform-november-16-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude 4.x 구형 모델 출력에 텍스트 워터마크 적용',
    summary:
      'Anthropic이 Claude Opus 4.6·Opus 4.5·Sonnet 4.5·Haiku 4.5가 만든 텍스트에 자사 텍스트 워터마크를 넣는다고 밝혔다. ' +
      '같은 날 조직 웹훅에 고객 관리 암호화 키의 실패·복구 이벤트 두 가지를 더했다.',
    publishedAt: '2026-11-16',
    collectedAt: '2026-11-24',
    category: 'Safety',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#november-16-2026',
  },
  {
    id: 'blog-opening-the-datasets-behind-our-ai-weather-models',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind, 기상 AI 데이터셋 SatWeave·PARDIG 공개',
    summary:
      'Google DeepMind가 WeatherNext 3 학습과 예보에 쓴 데이터셋 둘을 공개했다. SatWeave는 정지궤도 위성 영상을 한 시간마다 합친 지구 모자이크이고, ' +
      'PARDIG는 AI로 만든 15분·약 10km 해상도의 전 지구 강수 데이터다.',
    publishedAt: '2026-11-10',
    collectedAt: '2026-11-17',
    category: 'Research',
    signal: '기상 데이터셋',
    url: 'https://deepmind.google/blog/opening-the-datasets-behind-our-ai-weather-models',
  },
  {
    id: 'the-kings-trust-and-openai',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, The King’s Trust에 100만 파운드 기부해 영국 청년 AI 교육',
    summary:
      'OpenAI가 영국 청년 자선단체 The King’s Trust에 100만 파운드를 기부했다. ' +
      '교육·고용·훈련 밖에 있는 청년을 앞세워 앞으로 18개월 동안 최대 2만 5,000명에게 일에 쓰는 AI 기술을 가르친다.',
    publishedAt: '2026-11-16',
    collectedAt: '2026-11-17',
    category: 'Corporate',
    signal: 'AI 교육',
    url: 'https://openai.com/index/the-kings-trust-and-openai',
  },
  {
    id: 'customer-stories-holiday-extras-dots',
    source: 'OpenAI',
    kind: 'company',
    title: 'Holiday Extras 임원들, dots로 출시 보고서·출근길 회의 준비 맡겨',
    summary:
      'OpenAI가 Holiday Extras 임원 두 명의 dots 활용 사례를 소개했다. 새 기능 출시 다음 날 묻지 않아도 BigQuery에서 성과 보고서를 뽑아 왔고, ' +
      '며칠 걸릴 3D 캐릭터 애니메이션을 약 10분에 끝냈다고 한다.',
    publishedAt: '2026-11-16',
    collectedAt: '2026-11-17',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/holiday-extras-dots',
  },
  {
    id: 'advancing-computer-use-for-healthcare-teams',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 의료 행정·임상 업무에서 컴퓨터 사용 에이전트 평가 결과 공개',
    summary:
      'OpenAI가 의료 현장의 컴퓨터 사용 에이전트 평가와 파트너 사례를 공개했다. GPT-6 Astra는 EHR 받은편지함 과제 325건의 99%가 안전하다는 평가를 받았고, ' +
      'HealthAdminBench에서 루브릭 점수의 94.3%를 얻었다.',
    publishedAt: '2026-11-16',
    collectedAt: '2026-11-17',
    category: 'Research',
    signal: '컴퓨터 사용',
    url: 'https://openai.com/index/advancing-computer-use-for-healthcare-teams',
  },
  {
    id: 'more-ways-to-move-care-forward-with-chatgpt-for-healthcare',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT for Healthcare에 컴퓨터 사용 에이전트·의료 플러그인 추가',
    summary:
      'OpenAI가 ChatGPT for Healthcare에 의료 소프트웨어를 직접 다루는 컴퓨터 사용 에이전트, 개선한 임상 근거 검색, 새 의료 플러그인 20여 종을 더했다. ' +
      '에이전트와 검색은 ChatGPT Work·Codex에서 이날부터 쓸 수 있다.',
    publishedAt: '2026-11-16',
    collectedAt: '2026-11-17',
    category: 'Product',
    signal: '보건 의료 AI',
    url: 'https://openai.com/index/more-ways-to-move-care-forward-with-chatgpt-for-healthcare',
  },
  {
    id: 'our-first-phase-of-embedded-assessments',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 외부 기관 네 곳과 사내 상주 독립 평가 1단계 착수',
    summary:
      'OpenAI가 외부 평가 기관 네 곳과 상주 평가 1단계 계약을 맺었다. 평가자는 체크포인트·소스 코드·학습 데이터·모니터링 시스템에 접근해 ' +
      '학습 중·사내 사용 모델의 정렬과 안전장치를 독립적으로 살핀다.',
    publishedAt: '2026-11-16',
    collectedAt: '2026-11-17',
    category: 'Safety',
    signal: '독립 평가 파트너십',
    url: 'https://openai.com/index/our-first-phase-of-embedded-assessments',
  },
  {
    id: 'step-toward-defining-the-standard-model',
    source: 'OpenAI',
    kind: 'company',
    title: 'GPT-6 Astra가 증명 주도한 표준모형 격자 정의 후보 공개',
    summary:
      'OpenAI 과학 블로그 첫 기고에서 UCSB의 Nathaniel Craig가 GPT-6 Astra와 함께 표준모형의 비섭동 격자 정의 후보를 만든 과정을 소개했다. ' +
      '아이디어는 Craig가 냈고 세부 증명은 Astra가 주도했다.',
    publishedAt: '2026-11-15',
    collectedAt: '2026-11-17',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://openai.com/index/step-toward-defining-the-standard-model',
  },
  {
    id: 'our-new-blog-for-science',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 연구자들이 AI로 한 과학 작업을 싣는 과학 블로그 개설',
    summary:
      'OpenAI가 과학자와 학계 연구자가 AI로 알아낸 것과 작업 방법을 싣는 과학 블로그를 열었다. ' +
      '연구 성과, 모델 활용 방법과 실무 안내, 연구 현장의 경험담 세 갈래를 다룬다.',
    publishedAt: '2026-11-15',
    collectedAt: '2026-11-17',
    category: 'Corporate',
    signal: '과학 AI',
    url: 'https://openai.com/index/our-new-blog-for-science',
  },
  {
    id: 'introducing-chatgpt-wallet',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 에이전트가 카드 정보 없이 결제하는 ChatGPT Wallet 출시',
    summary:
      'OpenAI가 American Express·Mastercard·Visa와 함께 ChatGPT Wallet을 내놓았다. 에이전트는 실제 카드 정보 대신 결제 토큰으로 값을 치르고 ' +
      '구매마다 생체 인증을 거치며, 미국 ChatGPT Pro 이용자에게 dots에서 먼저 연다.',
    publishedAt: '2026-11-13',
    collectedAt: '2026-11-17',
    category: 'Product',
    signal: '에이전틱 커머스',
    url: 'https://openai.com/index/introducing-chatgpt-wallet',
  },
  {
    id: 'customer-stories-shield',
    source: 'OpenAI',
    kind: 'company',
    title: 'Shield, GPT-6 Astra로 API 없는 옛 IT 포털 작업을 에이전트에',
    summary:
      'OpenAI가 IT 서비스 플랫폼 Forge를 만드는 Shield의 사례를 소개했다. GPT-6 Astra 기반 컴퓨터 사용 에이전트가 API 없는 옛 포털을 다루며 ' +
      '월 수천 건을 처리하고, 이전 모델보다 평균 35~40% 빨랐다.',
    publishedAt: '2026-11-13',
    collectedAt: '2026-11-17',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/shield',
  },
  {
    id: 'customer-stories-amplitude',
    source: 'OpenAI',
    kind: 'company',
    title: 'Amplitude, 제품 에이전트 Wave로 개선 출시를 한 달에서 1~2일로',
    summary:
      'OpenAI가 Amplitude의 제품 에이전트 Wave 사례를 소개했다. Wave는 약 80%를 OpenAI 모델로 돌리며 개선 과제를 찾아 코딩 에이전트에 넘기고, ' +
      '출시까지 한 달쯤 걸리던 것을 1~2일로 줄였다고 Amplitude는 추산한다.',
    publishedAt: '2026-11-12',
    collectedAt: '2026-11-17',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/amplitude',
  },
  {
    id: 'customer-stories-gondola',
    source: 'OpenAI',
    kind: 'company',
    title: 'Gondola, 인원 그대로 Codex로 개발 산출 25% 늘리고 매출 두 배',
    summary:
      'OpenAI가 창작자 크레딧 플랫폼 Gondola의 사례를 소개했다. Codex 도입 뒤 엔지니어 수는 그대로인 채 월간 개발 산출이 25%, ' +
      '수석 엔지니어는 50% 늘었고 회사 매출은 1년 새 두 배가 넘었다.',
    publishedAt: '2026-11-12',
    collectedAt: '2026-11-17',
    category: 'Product',
    signal: '중소기업 도입',
    url: 'https://openai.com/business/customer-stories/gondola',
  },
  {
    id: 'gilbert-tobin-sam-nickless',
    source: 'OpenAI',
    kind: 'company',
    title: 'Gilbert + Tobin CEO 대담, 강제 없이 ChatGPT 활성 사용률 87%',
    summary:
      'OpenAI가 호주 로펌 Gilbert + Tobin의 CEO Sam Nickless와 나눈 대담을 실었다. 사용 목표를 강제하지 않고도 활성 사용률 87%에 이르렀고, ' +
      '파트너 120명의 연례 평가 자료를 ChatGPT Work로 몇 분 만에 묶었다.',
    publishedAt: '2026-11-12',
    collectedAt: '2026-11-17',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/gilbert-tobin-sam-nickless',
  },
  {
    id: 'helping-caregivers-use-ai-in-everyday-life',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI Academy, 미국 5개 도시에서 돌봄 제공자 무료 AI 워크숍',
    summary:
      'OpenAI Academy가 11월 10일 미국 다섯 도시에서 돌봄 제공자를 위한 무료 대면 워크숍 AI Skills Jam을 연다. ' +
      'Caregiver Action Network·Alzheimer’s Association·American Diabetes Association과 함께한다.',
    publishedAt: '2026-11-10',
    collectedAt: '2026-11-17',
    category: 'Corporate',
    signal: 'AI 교육',
    url: 'https://openai.com/index/helping-caregivers-use-ai-in-everyday-life',
  },
  {
    id: 'coordinated-vulnerability-disclosure-timelines',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 취약점 공개 기한을 90일에서 30·45일로 단축',
    summary:
      'Anthropic이 조율된 취약점 공개(CVD) 정책의 공개 기한을 고위험·치명 등급은 30일, 나머지는 45일로 줄였다. ' +
      '2027년 1월 1일 이후 벤더에 알리는 취약점부터 적용하며, AI가 같은 버그를 다시 찾는 일이 늘어난 것을 이유로 들었다.',
    publishedAt: '2026-11-16',
    collectedAt: '2026-11-17',
    category: 'Safety',
    signal: '취약점 공개 정책',
    url: 'https://www.anthropic.com/research/coordinated-vulnerability-disclosure-timelines',
  },
  {
    id: 'maps-ask-maps-holiday-travel-features-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google 지도 Ask Maps, 여행 일정 짜기·예약 찾기·저장 목록 검색 추가',
    summary:
      '구글이 Ask Maps에 여러 날짜 여행 일정 만들기, 경로의 사전 안내, 미용·반려동물·수리 예약 찾기, 저장 목록 검색을 더했다. ' +
      '같은 날 유럽 30개국으로 넓혀 Ask Maps가 200개 넘는 국가·지역에서 쓰인다.',
    publishedAt: '2026-11-16',
    collectedAt: '2026-11-17',
    category: 'Product',
    signal: '소비자 AI',
    url: 'https://blog.google/products-and-platforms/products/maps/ask-maps-holiday-travel-features-2026',
  },
  {
    id: 'building-strong-safety-evaluations',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, AI 안전성 평가를 설계·실행·보고하는 권고안 공개',
    summary:
      'Anthropic이 시스템 카드의 사례를 들어 안전성 평가를 만드는 권고를 정리했다. ' +
      '측정 구성 개념 정하기, 채점 모델의 사람 라벨 대조, 사전 등록, 신뢰구간 보고를 핵심으로 꼽았다.',
    publishedAt: '2026-11-13',
    collectedAt: '2026-11-17',
    category: 'Research',
    signal: '안전성 평가',
    url: 'https://www.anthropic.com/research/building-strong-safety-evaluations',
  },
  {
    id: 'children-first-declaration',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 아동 안전 AI 헌장 서명하고 국제 연구망에 200만 달러 지원',
    summary:
      'OpenAI가 파리 평화 포럼에서 아동을 위한 더 안전한 AI 참여 헌장에 서명하고, AI 시대 아동 권리·보호 연합의 과학 연구망에 ' +
      '200만 달러를 약정했다. 지원금은 AI가 아동에게 주는 위험과 기회를 재는 공동 측정 도구 개발에 쓰인다.',
    publishedAt: '2026-11-12',
    collectedAt: '2026-11-13',
    category: 'Corporate',
    signal: '청소년 연구 지원',
    url: 'https://openai.com/index/children-first-declaration',
  },
  {
    id: 'customer-stories-holidays-extras-codex',
    source: 'OpenAI',
    kind: 'company',
    title: 'Holiday Extras, Codex로 앱을 2주 만에 다시 만들어 예약 전환율 32.5% 상승',
    summary:
      'OpenAI가 여행 예약 기업 Holiday Extras의 도입 사례를 소개했다. Codex로 6개월 넘게 걸렸을 주 앱 재구축을 2주 만에 마쳤고, ' +
      '재구축 뒤 열람-예약 전환율이 32.5% 올랐으며 오류율은 19%에서 9%로 내려갔다.',
    publishedAt: '2026-11-12',
    collectedAt: '2026-11-13',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/business/customer-stories/holidays-extras-codex',
  },
  {
    id: 'chatgpt-plus-for-veterans',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 참전용사·전역 예정 군인 2만여 명에 ChatGPT Plus 1년 무료 제공',
    summary:
      'OpenAI가 지난 1년간 전역 예정 군인과 참전용사 2만 명 넘게 ChatGPT Plus 1년 무료 이용권을 받았다고 밝혔다. ' +
      'OpenAI Academy와 협력 단체가 군 공동체 약 1,000명에게 십여 차례 교육을 열었고 연말까지 일곱 번을 더 연다.',
    publishedAt: '2026-11-11',
    collectedAt: '2026-11-13',
    category: 'Corporate',
    signal: '참전용사 AI 지원',
    url: 'https://openai.com/index/chatgpt-plus-for-veterans',
  },
  {
    id: 'blog-introducing-gemini-4-hydrogen',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google DeepMind, 빠른 실행용 Gemini 4 Hydrogen 공개',
    summary:
      '구글 딥마인드가 일상 코딩과 에이전트 작업의 빠른 실행에 맞춘 Gemini 4 Hydrogen을 내놓고 Gemini API·Gemini 앱·검색 등 전 티어에 열었다. ' +
      '100만 토큰 컨텍스트 전 구간에서 100만 토큰당 입력 1.5달러·출력 7.5달러로 값이 같다.',
    publishedAt: '2026-11-12',
    collectedAt: '2026-11-13',
    category: 'Frontier',
    signal: '프런티어 모델',
    url: 'https://deepmind.google/blog/introducing-gemini-4-hydrogen',
    model: {
      family: 'Gemini',
      name: 'Gemini 4 Hydrogen',
      kind: '신규 모델',
      status: '공개',
      useCase: '일상 코딩·에이전트 실행',
      headline: 'Carbon·Argon이 설계를 맡고 Hydrogen이 코드 작성과 검증을 빠르게 돌리는 Gemini 4 세대의 실행 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'claude-platform-november-12-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Managed Agents, 서비스 전체를 자체 인프라에서 돌리는 셀프 호스팅 출시',
    summary:
      'Anthropic이 Claude Managed Agents를 셀프 호스팅으로도 내놓았다. 샌드박스만이 아니라 서비스 전체를 자기 인프라에서 돌리고 ' +
      '에이전트·세션·세션 기록도 그곳에 저장하며, 접근은 Anthropic 계정 팀에 요청한다.',
    publishedAt: '2026-11-12',
    collectedAt: '2026-11-13',
    category: 'Product',
    signal: '관리형 에이전트',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#november-12-2026',
  },
  {
    id: 'jiostar-vijay-seshadri',
    source: 'OpenAI',
    kind: 'company',
    title: 'JioStar, OpenAI API로 8주 만에 음성 대화형 콘텐츠 탐색 구축',
    summary:
      'OpenAI가 JioStar 수석 아키텍트 Vijay Seshadri와의 대담을 실었다. JioHotstar에 영상·크리켓 통계를 말로 찾는 ' +
      '대화형 탐색 도우미를 OpenAI API로 넣었고, 15개 넘는 언어로 약 8주 만에 만들었다.',
    publishedAt: '2026-11-11',
    collectedAt: '2026-11-12',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/jiostar-vijay-seshadri',
  },
  {
    id: 'cogent-security',
    source: 'OpenAI',
    kind: 'company',
    title: 'Cogent, OpenAI 모델 기반 에이전트로 취약점 조치 시간 75% 단축',
    summary:
      'OpenAI가 보안 스타트업 Cogent의 사례를 소개했다. GPT-6.1 Sol·GPT-6 Astra·GPT-5.6과 기업 맥락을 묶은 에이전트가 ' +
      '조사부터 검증된 조치까지 맡아, 한 고객은 치명적 취약점의 평균 조치 시간을 75% 줄였다.',
    publishedAt: '2026-11-10',
    collectedAt: '2026-11-12',
    category: 'Product',
    signal: 'AI 사이버 방어',
    url: 'https://openai.com/index/cogent-security',
  },
  {
    id: 'singapore-airlines-travel-work',
    source: 'OpenAI',
    kind: 'company',
    title: 'Singapore Airlines, OpenAI API로 고객 챗봇 Kris 만족도 두 배',
    summary:
      'OpenAI가 Singapore Airlines의 도입 사례를 소개했다. 고객 챗봇 Kris를 OpenAI API 기반 대화형으로 바꿔 ' +
      '고객 만족도가 두 배가 됐고, 상담원의 평균 처리 시간은 약 10% 줄었다.',
    publishedAt: '2026-11-10',
    collectedAt: '2026-11-12',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/singapore-airlines-travel-work',
  },
  {
    id: 'ai-effect-on-freelance-work',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI·Upwork, AI가 프리랜서 일감의 구성을 바꾼다는 보고서',
    summary:
      'OpenAI가 Upwork와 함께 프리랜서 시장을 분석한 Work at the Frontier 보고서를 냈다. 63개 업무 범주 중 43개에서 ' +
      'ChatGPT에서 흔한 활동이 Upwork 비중을 잃었고, AI 관련 프로젝트는 예산과 작업 시간이 더 컸다.',
    publishedAt: '2026-11-10',
    collectedAt: '2026-11-12',
    category: 'Research',
    signal: '경제 연구',
    url: 'https://openai.com/index/ai-effect-on-freelance-work',
  },
  {
    id: 'closing-ai-guidance-gap-education',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 학생의 AI 사용과 지도 사이의 격차를 다룬 교육 보고서',
    summary:
      'OpenAI가 EMEA 교육 파트너십의 교훈과 ThinkYoung 조사를 묶은 보고서를 냈다. 조사한 학생의 79%가 과제에 AI를 썼지만 ' +
      '사용법을 배웠다는 학생은 47%에 그쳤다.',
    publishedAt: '2026-11-10',
    collectedAt: '2026-11-12',
    category: 'Research',
    signal: '교육 현장 AI',
    url: 'https://openai.com/index/closing-ai-guidance-gap-education',
  },
  {
    id: 'franklin-templeton',
    source: 'OpenAI',
    kind: 'company',
    title: 'Franklin Templeton, Codex 등으로 투자 리서치 워크플로 개발',
    summary:
      'OpenAI가 자산운용사 Franklin Templeton의 사례를 소개했다. 주식 리서치부터 시작해 Codex 등으로 데이터의 의미를 담은 ' +
      '연결 계층을 만들고, 포트폴리오 매니저가 여러 견해와 리스크를 비교하도록 돕는다.',
    publishedAt: '2026-11-05',
    collectedAt: '2026-11-12',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/franklin-templeton',
  },
  {
    id: 'customers-flipsnack',
    source: 'OpenAI',
    kind: 'company',
    title: 'Flipsnack, ChatGPT 광고 전환 최적화로 가입당 비용 약 75% 절감',
    summary:
      'OpenAI가 Flipsnack의 ChatGPT 광고 집행 결과를 소개했다. 클릭 목표·고정 입찰이던 미국 캠페인 다섯을 전환 목표로 ' +
      '바꾸자 가입은 약 310% 늘고 가입당 비용은 약 75% 줄었다.',
    publishedAt: '2026-11-05',
    collectedAt: '2026-11-12',
    category: 'Product',
    signal: 'ChatGPT 광고',
    url: 'https://openai.com/ads/customers/flipsnack',
  },
  {
    id: 'developers-tools-gemini-decisions-api',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 닫힌 선택지 판정용 Gemini Decisions API 공개',
    summary:
      '구글이 예/아니오·객관식·루브릭 점수 질문을 한 번에 판정하는 Gemini Decisions API를 내놨다. 새 모델 Gemini Decision 1이 ' +
      '답을 생성하지 않고 후보에 확률을 매기며, 입력 100만 토큰당 0.10달러에 출력 토큰은 받지 않는다.',
    publishedAt: '2026-11-11',
    collectedAt: '2026-11-12',
    category: 'Product',
    signal: '저지연 추론',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/gemini-decisions-api',
  },
  {
    id: 'google-labs-tabletop',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Labs, 그룹이 함께 쓰는 협업 공간 실험 Tabletop 공개',
    summary:
      'Google Labs가 링크·파일·아이디어를 넣고 @tabletop에 요청하면 여행 일정표·투표·비용 나누기 같은 대화형 공간을 만들어 주는 ' +
      '실험 Tabletop을 내놨다. 초대 링크로 여럿이 동시에 쓰며, 미국 18세 이상에게 대기자 명단으로 열린다.',
    publishedAt: '2026-11-11',
    collectedAt: '2026-11-12',
    category: 'Product',
    signal: '소비자 AI',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-labs/tabletop',
  },
  {
    id: 'blog-alphagenome-2-deciphering-how-cells-read-dna-to-better-understand-disease',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google DeepMind, 세포 유형별 변이 효과를 예측하는 AlphaGenome 2 공개',
    summary:
      'Google DeepMind가 DNA 변이가 특정 세포 유형의 유전자 발현에 주는 영향을 예측하는 AlphaGenome 2를 공개했다. ' +
      '1억 개 넘는 단일 세포 프로필로 학습했고, 비상업 연구용 AlphaGenome API로 오늘부터 쓸 수 있다.',
    publishedAt: '2026-11-11',
    collectedAt: '2026-11-12',
    category: 'Domain',
    signal: '생명과학 모델',
    url: 'https://deepmind.google/blog/alphagenome-2-deciphering-how-cells-read-dna-to-better-understand-disease',
  },
  {
    id: 'arts-culture-esther-mahlangu',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Arts & Culture, 화가 Esther Mahlangu 첫 온라인 회고전 공개',
    summary:
      'Google Arts & Culture가 남아프리카공화국 화가 Esther Mahlangu의 첫 온라인 회고전을 열었다. 기록이 없던 1980년 이전 ' +
      '시절은 본인 구술을 바탕으로 이미지를 만들고 Veo로 영상화해 되살렸다.',
    publishedAt: '2026-11-11',
    collectedAt: '2026-11-12',
    category: 'Product',
    signal: '문화유산 AI',
    url: 'https://blog.google/company-news/outreach-and-initiatives/arts-culture/esther-mahlangu',
  },
  {
    id: 'google-cloud-gemini-for-healthcare',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Cloud, 의료 기관용 Gemini for healthcare 프리뷰 출시',
    summary:
      'Google Cloud가 전자의무기록·청구·임상 지침·Medicare 데이터를 묶어 의무기록 종합·사전 승인 검토 같은 여러 단계 업무를 ' +
      '처리하는 Gemini for healthcare를 발표했다. HCA Healthcare 등 출시 파트너와 프리뷰로 시작한다.',
    publishedAt: '2026-11-10',
    collectedAt: '2026-11-12',
    category: 'Product',
    signal: '보건 의료 AI',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/google-cloud/gemini-for-healthcare',
  },
  {
    id: 'android-gemini-intelligence-november-features-devices',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini Intelligence, 위젯 만들기·기기 도움 기능 추가와 지원 기기 확대',
    summary:
      '구글이 Android용 Gemini Intelligence에 설명만으로 홈 화면 위젯을 만드는 Create My Widget과 기기 설정을 대신 바꾸는 Device Assistance를 더했다. ' +
      'motorola signature 27과 Pixel 10 계열로 지원 기기도 넓혔다.',
    publishedAt: '2026-11-10',
    collectedAt: '2026-11-11',
    category: 'Product',
    signal: '소비자 AI',
    url: 'https://blog.google/products-and-platforms/platforms/android/gemini-intelligence-november-features-devices',
  },
  {
    id: 'company-announcements-adobe-google-partnership-integration',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google·Adobe 제휴 확대 — Gmail·Drive·Gemini에 Adobe 도구 연결',
    summary:
      '구글이 Adobe MAX에서 Adobe와의 제휴 확대를 발표했다. Gmail·Drive에서 Acrobat으로 바로 가는 경로와 Gemini·Gemini Enterprise의 Adobe 커넥터가 생기고, ' +
      'Adobe 앱에는 구글의 프런티어 모델이 들어간다.',
    publishedAt: '2026-11-10',
    collectedAt: '2026-11-11',
    category: 'Product',
    signal: '창작 도구 제휴',
    url: 'https://blog.google/company-news/inside-google/company-announcements/adobe-google-partnership-integration',
  },
  {
    id: 'roadshow-launch',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 기업공개 로드쇼 시작 — 공모가 주당 70~78달러',
    summary:
      'Anthropic, PBC가 Class A 보통주 기업공개 로드쇼를 시작했다. 공모 주식은 8억 2,500만 주이고 예상 공모가는 주당 70~78달러이며, ' +
      '나스닥 글로벌 셀렉트 마켓에 티커 ANT로 상장을 신청했다.',
    publishedAt: '2026-11-10',
    collectedAt: '2026-11-11',
    category: 'Corporate',
    signal: '상장 로드쇼',
    url: 'https://www.anthropic.com/news/roadshow-launch',
  },
  {
    id: 'blog-introducing-alphaproof-code',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind, AlphaProof Code로 Signal 프로토콜 구현 코드 형식 검증',
    summary:
      '구글 딥마인드가 사람과 AI 에이전트가 나눠 맡는 형식 검증 프레임워크 AlphaProof Code를 공개했다. ' +
      'Signal 프로토콜의 실제 구현 코드가 핵심 보안 속성을 지킨다는 것을 Lean 증명 600만 줄 이상으로 4주 만에 입증했다.',
    publishedAt: '2026-11-10',
    collectedAt: '2026-11-11',
    category: 'Research',
    signal: 'AI 보안 연구',
    url: 'https://deepmind.google/blog/introducing-alphaproof-code',
  },
  {
    id: 'blog-gemini-4-carbon-is-now-available',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Gemini 4 Carbon 정식 제공 — Gemini API·Gemini 앱·Antigravity',
    summary:
      '구글이 Fairwind Program 사이버 방어자에게만 열었던 Gemini 4 Carbon을 개발자·기업·일반 사용자에게 공개했다. ' +
      '유료 API 개발자는 Argon과 같은 100만 토큰당 입력 2달러·출력 10달러로 쓰고, Google AI Ultra 구독자는 Gemini 앱·AI Mode·Antigravity에서 쓴다.',
    publishedAt: '2026-11-10',
    collectedAt: '2026-11-11',
    category: 'Frontier',
    signal: '프런티어 모델',
    url: 'https://deepmind.google/blog/gemini-4-carbon-is-now-available',
    model: {
      family: 'Gemini',
      name: 'Gemini 4 Carbon',
      kind: '모델 패밀리',
      status: '공개',
      useCase: '복잡한 다단계 코딩·과학 연구',
      headline: '사이버 방어자 한정에서 유료 API와 AI Ultra 구독자 전체로 열린 Gemini 4 세대 최상위 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'introducing-businesses-chatgpt',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT에 기업 프로필과 Business Agent 도입, 베타 공개',
    summary:
      'OpenAI가 기업이 ChatGPT 안에서 자기 정보를 관리하고 노출 통계를 보는 Businesses in ChatGPT를 베타로 냈다. ' +
      '미국의 일부 전자상거래·온라인 서비스 기업은 고객과 대화하는 Business Agent도 쓸 수 있다.',
    publishedAt: '2026-11-10',
    collectedAt: '2026-11-11',
    category: 'Product',
    signal: '비즈니스 에이전트',
    url: 'https://openai.com/index/introducing-businesses-chatgpt',
  },
  {
    id: 'blog-gemini-robotics-2-5-accelerates-real-world-physical-intelligence',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google DeepMind, 로봇 VLA 모델 Gemini Robotics 2.5 공개',
    summary:
      '구글 딥마인드가 지금까지 가장 뛰어난 VLA 모델 Gemini Robotics 2.5를 공개했다. ' +
      '200개 과제에서 이전 기준보다 성공률이 30~100% 높고 20~30% 빨랐으며, Mercedes-Benz 생산 라인 시험에서 부품 분류 성공률 96%를 냈다.',
    publishedAt: '2026-11-09',
    collectedAt: '2026-11-11',
    category: 'Domain',
    signal: '체화 AI',
    url: 'https://deepmind.google/blog/gemini-robotics-2-5-accelerates-real-world-physical-intelligence',
    model: {
      family: 'Gemini',
      name: 'Gemini Robotics 2.5',
      kind: '신규 모델',
      status: '제한 공개',
      useCase: '로봇 정밀 조작·산업 현장 작업',
      headline: '집게 배식부터 자동차 부품 키팅까지, 배우는 기술의 폭과 속도를 함께 늘린 로봇 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'claude-fable-and-mythos-5-2',
    source: 'Anthropic',
    kind: 'model',
    title: 'Anthropic, Claude Fable 5.2 공개 — 단가 인하·fast mode',
    summary:
      'Anthropic이 같은 모델의 두 판인 Claude Fable 5.2·Mythos 5.2를 공개했다. ' +
      '단가는 100만 토큰당 입력 8달러·출력 40달러로 5.1보다 내렸고, 출력은 최대 30% ' +
      '빨라졌으며 생성 속도를 최대 2.5배 올리는 fast mode가 붙었다.',
    publishedAt: '2026-11-09',
    collectedAt: '2026-11-10',
    category: 'Frontier',
    signal: '프런티어 모델',
    url: 'https://www.anthropic.com/claude-fable-and-mythos-5-2',
    model: {
      family: 'Claude',
      name: 'Claude Fable 5.2',
      kind: '신규 모델',
      status: '공개',
      useCase: '가장 어려운 개방형 기술 작업',
      headline: 'Fable 5.1보다 싸고 빨라졌고 대부분의 평가에서 Opus 5.5를 앞선 최상위 모델',
      logo: 'assets/claude.svg',
      tone: 'claude',
    },
  },
  {
    id: 'claude-platform-november-9-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Fable 5.2의 API 규칙 — 접두사 검사·computer use 도구 교체',
    summary:
      'Fable 5.2·Mythos 5.2는 계정 나이와 무관하게 접두사 검사를 적용하고, ' +
      'computer use는 computer_toolset_20260801만 받는다. Claude API의 Fable 5.2 ' +
      'fast mode는 베타 헤더 없이 speed: "fast"로 켠다.',
    publishedAt: '2026-11-09',
    collectedAt: '2026-11-10',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#november-9-2026',
  },
  {
    id: 'chatgpt-enterprise-aws-marketplace',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT Enterprise, AWS Marketplace에서 구매 가능',
    summary:
      'OpenAI가 ChatGPT Enterprise를 AWS Marketplace에 올렸다. ' +
      '기업은 기존 AWS 구매·청구 관계로 사고 관리할 수 있고, 해당 지출을 AWS 약정에 반영할 수 있다.',
    publishedAt: '2026-11-09',
    collectedAt: '2026-11-11',
    category: 'Product',
    signal: '기업 조달',
    url: 'https://openai.com/index/chatgpt-enterprise-aws-marketplace',
  },
  {
    id: 'control-room',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 연구용 모델 작업을 35초 안에 멈추는 Control Room 공개',
    summary:
      'OpenAI가 연구 인프라의 모델 작업을 한곳에서 추적하고 안전·보안 문제가 생기면 멈추는 Control Room을 공개했다. ' +
      '멈춤 지시를 받은 뒤 35초 안에 모델 출력이 끊긴다.',
    publishedAt: '2026-11-09',
    collectedAt: '2026-11-11',
    category: 'Safety',
    signal: '프런티어 모델 안전',
    url: 'https://openai.com/index/control-room',
  },
  {
    id: 'coderabbit-codex-daybreak',
    source: 'OpenAI',
    kind: 'company',
    title: 'CodeRabbit, Codex로 같은 인력에 출시량 20배·Daybreak로 보안 점검',
    summary:
      'AI 코드 리뷰 기업 CodeRabbit이 Codex로 같은 엔지니어링 팀에서 지난 6개월 동안 약 20배 많은 소프트웨어를 냈다고 OpenAI가 소개했다. ' +
      '새 제품 CodeRabbit Secure는 Daybreak와 Codex 모델로 취약점을 찾는다.',
    publishedAt: '2026-11-09',
    collectedAt: '2026-11-11',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/coderabbit-codex-daybreak',
  },
  {
    id: 'kuken',
    source: 'OpenAI',
    kind: 'company',
    title: '일본 냉각탑 제조사 Kuken, 70년 도면 검색에 OpenAI API 활용',
    summary:
      '일본 냉각탑 시장 점유율이 높은 Kuken Industries가 OpenAI 파트너 Recursive와 함께 70년 치 도면을 찾는 검색 앱을 만들었다고 OpenAI가 소개했다. ' +
      '도면 검색에 드는 시간을 1년에 약 90% 줄일 것으로 본다.',
    publishedAt: '2026-11-09',
    collectedAt: '2026-11-11',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/kuken',
  },
  {
    id: 'partnering-with-hacktron',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 보안 기업 Hacktron과 사내 시스템 취약점 공동 점검',
    summary:
      'OpenAI가 Hacktron과 손잡고 자사 시스템의 취약점을 함께 찾는다. ' +
      '외부 서비스와 맞물리는 지점을 중점으로 시험하며, Hacktron의 프런티어 모델 접근을 Daybreak Red로 넓힌다.',
    publishedAt: '2026-11-06',
    collectedAt: '2026-11-11',
    category: 'Safety',
    signal: 'AI 사이버 방어',
    url: 'https://openai.com/index/partnering-with-hacktron',
  },
  {
    id: 'measuring-how-ai-agents-handle-wet-lab-science',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 습식 실험 데이터 해석을 재는 BioBasicsBench 공개',
    summary:
      'OpenAI가 효소 설계 기업 Ligo와 함께 일상적인 습식 실험 분석을 에이전트가 얼마나 해내는지 재는 BioBasicsBench를 공개했다. ' +
      'xhigh 설정에서 GPT-6 Astra가 66.7%, GPT-5.6 Sol이 43.8%를 얻었다.',
    publishedAt: '2026-11-06',
    collectedAt: '2026-11-11',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://openai.com/index/measuring-how-ai-agents-handle-wet-lab-science',
  },
  {
    id: 'blog-gemini-omni-12-flash-fast-and-cost-effective-with-longer-clips',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google, 15초 영상·대화형 편집 지원 Gemini Omni 1.2 Flash 공개',
    summary:
      '구글이 영상 생성 모델 Gemini Omni 1.2 Flash를 Gemini API와 Gemini for business에 ' +
      '정식 공개했다. 한 번에 15초까지 만들고 여러 턴에 걸쳐 고칠 수 있으며, 값은 1.1보다 ' +
      '30% 내린 720p 초당 0.07달러다.',
    publishedAt: '2026-11-05',
    collectedAt: '2026-11-10',
    category: 'Multimodal',
    signal: '생성형 영상',
    url: 'https://deepmind.google/blog/gemini-omni-12-flash-fast-and-cost-effective-with-longer-clips',
    model: {
      family: 'Gemini',
      name: 'Gemini Omni 1.2 Flash',
      kind: '신규 모델',
      status: '공개',
      useCase: '광고·제품 영상 생성과 편집',
      headline: '15초 클립을 대화로 고쳐 가며 만드는, 1.1보다 30% 싼 영상 생성 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'claude-platform-november-5-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Console에 조직 IP 허용 목록 베타 추가',
    summary:
      'Claude Console에서 조직 단위 IP 허용 목록을 베타로 설정할 수 있게 됐다. ' +
      '같은 날 Admin API로 Claude Enterprise 구성원을 모든 곳에서 로그아웃시키는 ' +
      '기능도 베타로 열렸다.',
    publishedAt: '2026-11-05',
    collectedAt: '2026-11-10',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#november-5-2026',
  },
  {
    id: 'introducing-gpt-6-cyber',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, 사이버 보안 연구용 GPT-6 Cyber 제한 공개',
    summary:
      'OpenAI가 취약점 발견·수정 능력과 작업 범위 준수를 높인 GPT-6 Cyber를 승인된 Daybreak Red 고객에게 API와 Codex로 내놓았다. ' +
      'ExploitGym 점수는 48.5%로 GPT-5.6 Cyber의 32.1%보다 높다.',
    publishedAt: '2026-11-05',
    collectedAt: '2026-11-11',
    category: 'Domain',
    signal: '사이버 방어 모델',
    url: 'https://openai.com/index/introducing-gpt-6-cyber',
    model: {
      family: 'GPT',
      name: 'GPT-6 Cyber',
      kind: '신규 모델',
      status: '제한 공개',
      useCase: '승인된 방어자의 취약점 발견·익스플로잇 검증',
      headline: '시키지 않은 표적은 99.93% 건드리지 않는다. Daybreak Red 승인 고객부터.',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'setting-new-standard-responsible-ai-infrastructure',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 컴퓨트 캠퍼스 지역 약속과 정책 청사진 발표',
    summary:
      'OpenAI가 직접 소유·운영할 미국 컴퓨트 캠퍼스에 적용할 National Community Compact와 정책 제안서 Compute Campus Policy Blueprint를 냈다. ' +
      '전기·인프라 비용을 스스로 부담하고 물·전력 사용량을 공개하겠다고 밝혔다.',
    publishedAt: '2026-11-05',
    collectedAt: '2026-11-11',
    category: 'Infrastructure',
    signal: '데이터센터 지역 협약',
    url: 'https://openai.com/index/setting-new-standard-responsible-ai-infrastructure',
  },
  {
    id: 'merge-builds-with-openai',
    source: 'OpenAI',
    kind: 'company',
    title: 'Merge, GPT-6 Astra로 고객 만찬 준비를 행사당 30분으로',
    summary:
      '통합 API 기업 Merge가 제품 개발과 회사 운영 전반에 GPT-6 Astra와 Codex를 쓴다고 OpenAI가 소개했다. ' +
      '임원 만찬 준비 작업은 회사 전체 수십 시간에서 행사당 약 30분으로 줄었다.',
    publishedAt: '2026-11-05',
    collectedAt: '2026-11-11',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/merge-builds-with-openai',
  },
  {
    id: 'cultfit-builds-with-codex',
    source: 'OpenAI',
    kind: 'company',
    title: '인도 cult.fit, Codex로 개발 표준화하고 비개발 팀이 앱 20개 넘게',
    summary:
      '인도 피트니스 기업 cult.fit이 개발을 Codex로 표준화하고 비개발 부서까지 넓혔다고 OpenAI가 소개했다. ' +
      '비개발 팀이 사내 앱 20개 넘게 만들었고 고객 지원 비용은 50% 넘게 줄었다.',
    publishedAt: '2026-11-05',
    collectedAt: '2026-11-11',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/cultfit-builds-with-codex',
  },
  {
    id: 'australian-universities-ai-native-graduates',
    source: 'OpenAI',
    kind: 'company',
    title: '호주 대학 네 곳, OpenAI와 손잡고 ChatGPT Edu 도입 확대',
    summary:
      'UNSW·시드니대·La Trobe·Adelaide 대학이 OpenAI와 협력해 학생·교직원에게 ChatGPT Edu 등을 연다고 OpenAI가 소개했다. ' +
      'OpenAI 의뢰 조사에서 호주 대학생의 81%가 AI를 주 몇 차례 쓴다고 답했다.',
    publishedAt: '2026-11-05',
    collectedAt: '2026-11-11',
    category: 'Product',
    signal: '교육 현장 AI',
    url: 'https://openai.com/index/australian-universities-ai-native-graduates',
  },
  {
    id: 'openai-to-acquire-pierre',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Codex에 쓰는 코드 리뷰 도구 개발사 Pierre 인수',
    summary:
      'OpenAI가 Code Storage와 오픈소스 개발 도구를 만든 Pierre Computer Company를 인수한다. ' +
      'Codex 앱의 파일 탐색과 변경 보기에 이미 Pierre의 Trees·Diffs 라이브러리가 쓰인다.',
    publishedAt: '2026-11-04',
    collectedAt: '2026-11-11',
    category: 'Corporate',
    signal: '개발 도구 인수',
    url: 'https://openai.com/index/openai-to-acquire-pierre',
  },
  {
    id: 'daybreak-red-aws-govcloud',
    source: 'OpenAI',
    kind: 'model',
    title: 'GPT-5.6 Cyber, AWS GovCloud에서 Daybreak Red로 제공',
    summary:
      'OpenAI가 승인된 고객에게 AWS GovCloud(US-East)에서 Daybreak Red로 GPT-5.6 Cyber를 열었다. ' +
      '정부 보안팀이 기존 AWS 환경 안에서 취약점 연구와 익스플로잇 검증에 쓸 수 있다.',
    publishedAt: '2026-11-04',
    collectedAt: '2026-11-11',
    category: 'Domain',
    signal: '플랫폼 배포',
    url: 'https://openai.com/index/daybreak-red-aws-govcloud',
  },
  {
    id: 'a-thousand-fewer-paths-to-root',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 리눅스 커널에서 권한 상승 익스플로잇 948건 확보',
    summary:
      'OpenAI가 차기 사이버 모델로 리눅스 커널 취약점 발견부터 패치 생성까지 돌린 파이프라인 결과를 공개했다. ' +
      '후보 2,308건 중 1,724건을 재현했고 서로 다른 로컬 권한 상승 948건의 익스플로잇과 패치를 만들었다.',
    publishedAt: '2026-11-04',
    collectedAt: '2026-11-11',
    category: 'Research',
    signal: 'AI 사이버 방어',
    url: 'https://openai.com/index/a-thousand-fewer-paths-to-root',
  },
  {
    id: 'introducing-images-2-6',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, GIF 생성을 더한 이미지 모델 Images 2.6 공개',
    summary:
      'OpenAI가 ChatGPT·Codex·API에 Images 2.6을 내놓았다. ' +
      '생성 속도가 50% 빨라졌고 움직이는 GIF를 만들 수 있으며, API에는 GPT-Image-2.6 Flare와 Sunburst가 올라간다.',
    publishedAt: '2026-11-04',
    collectedAt: '2026-11-11',
    category: 'Multimodal',
    signal: '이미지 모델',
    url: 'https://openai.com/index/introducing-images-2-6',
    model: {
      family: 'GPT',
      name: 'Images 2.6',
      kind: '신규 모델',
      status: '공개',
      useCase: 'GIF 애니메이션과 정밀 이미지 편집',
      headline: '생성은 50% 빨라지고, 정지 이미지를 움직이는 GIF로 만든다.',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'devrev-enterprise-self-service',
    source: 'OpenAI',
    kind: 'company',
    title: 'DevRev, GPT-6.1 Sol로 고객·직원 셀프서비스 에이전트 구축',
    summary:
      'DevRev가 서비스·운영팀용 에이전트 Computer와 Operator의 추론·계획·도구 선택을 OpenAI 모델로 돌린다고 OpenAI가 소개했다. ' +
      '엔지니어 전원이 Codex로 옮기고 Cursor 라이선스를 끊었다.',
    publishedAt: '2026-11-04',
    collectedAt: '2026-11-11',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/devrev-enterprise-self-service',
  },
  {
    id: 'accelerating-engineering-for-the-physical-world',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 물리 제품 설계에 쓰는 모델 진척과 Mazda 협력 공개',
    summary:
      'OpenAI가 기계·전기 설계와 시뮬레이션에 모델을 쓴 진척을 공개했다. ' +
      'GPT-6 Astra로 시험 기기를 사람의 직접 수정 없이 설계했고, 사내 하드웨어 팀 사용량은 2월 이후 23배로 늘었으며 Mazda와 공동 연구를 시작한다.',
    publishedAt: '2026-11-03',
    collectedAt: '2026-11-04',
    category: 'Research',
    signal: '하드웨어 엔지니어링 AI',
    url: 'https://openai.com/index/accelerating-engineering-for-the-physical-world',
  },
  {
    id: 'heimstaden',
    source: 'OpenAI',
    kind: 'company',
    title: 'Heimstaden, 임대 관리에 ChatGPT·Codex 도입·자산 2만 건 평가',
    summary:
      '유럽 주거 임대 기업 Heimstaden이 임대 과정과 환경 위험 평가에 OpenAI 도구를 쓴다고 OpenAI가 소개했다. ' +
      '비개발자가 Codex로 자산 2만 112건을 평가했고 네덜란드의 이미지 제작비는 99% 넘게 줄었다.',
    publishedAt: '2026-11-03',
    collectedAt: '2026-11-04',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/heimstaden',
  },
  {
    id: 'cisco-cyber',
    source: 'OpenAI',
    kind: 'company',
    title: 'Cisco, Daybreak와 GPT-6 Astra로 네트워크 보안 대응 강화',
    summary:
      'Cisco가 네트워크 텔레메트리에 OpenAI 모델을 결합해 위협 신호를 기계 규모로 연관 분석한다고 OpenAI가 소개했다. ' +
      'Daybreak Defense Network로 Cisco Cloud Control의 통제 적용도 함께 모색한다.',
    publishedAt: '2026-11-03',
    collectedAt: '2026-11-04',
    category: 'Product',
    signal: 'AI 사이버 방어',
    url: 'https://openai.com/index/cisco-cyber',
  },
  {
    id: 'jill-hazelbaker-chief-corporate-affairs-officer',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Uber 출신 Jill Hazelbaker를 대외협력 총괄로 선임',
    summary:
      'OpenAI가 Uber 사장 겸 최고 대외협력책임자였던 Jill Hazelbaker를 Chief Corporate Affairs Officer로 영입한다. ' +
      '회사의 글로벌 커뮤니케이션과 기업 포지셔닝을 이끈다.',
    publishedAt: '2026-11-03',
    collectedAt: '2026-11-04',
    category: 'Corporate',
    signal: '경영진 선임',
    url: 'https://openai.com/index/jill-hazelbaker-chief-corporate-affairs-officer',
  },
  {
    id: 'lifeval',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 일상 과제 수행력을 재는 평가 LifeVal 공개',
    summary:
      'OpenAI가 육아·건강·가계 같은 일상 과제를 모델이 실제로 해내는지 재는 평가 LifeVal을 공개했다. ' +
      '미국과 국제 시간 사용 조사에 새 설문 3,995명을 더해 사람들이 가장 도움받고 싶은 과제를 골랐다.',
    publishedAt: '2026-11-02',
    collectedAt: '2026-11-04',
    category: 'Research',
    signal: '일상 과제 벤치마크',
    url: 'https://openai.com/index/lifeval',
  },
  {
    id: 'preparing-our-next-security-sprint-to-harden-openai',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 외부 연구진 Cathedral과 다음 사내 보안 스프린트 준비',
    summary:
      'OpenAI가 자사 모델로 자사 시스템을 시험하는 다음 사내 보안 스프린트를 준비한다고 밝혔다. ' +
      'Cathedral 연구진이 OpenAI 팀과 함께 방어를 공격해 보며, 지난 스프린트에는 제품 엔지니어 25%를 투입했다.',
    publishedAt: '2026-11-02',
    collectedAt: '2026-11-04',
    category: 'Safety',
    signal: 'AI 사이버 방어',
    url: 'https://openai.com/index/preparing-our-next-security-sprint-to-harden-openai',
  },
  {
    id: 'rewarding-defenders-with-bigger-bug-bounties',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 보안 버그 바운티 보상을 올리고 최대 17만 2,000달러로',
    summary:
      'OpenAI가 Security Bug Bounty의 중·고·치명 등급 보상 구간 중간값을 평균 네 배 넘게 올렸다. ' +
      '핵심 제품의 치명 취약점은 최대 3만 달러, 예외적 치명 건은 보너스 포함 최대 17만 2,000달러다.',
    publishedAt: '2026-11-02',
    collectedAt: '2026-11-04',
    category: 'Safety',
    signal: '보안 버그 바운티',
    url: 'https://openai.com/index/rewarding-defenders-with-bigger-bug-bounties',
  },
  {
    id: 'grid-protectors-program',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 전력 수요를 줄이는 Grid Protectors 프로그램 시작',
    summary:
      'OpenAI가 전력망이 빠듯할 때 캠퍼스 수요를 줄이는 합의를 전력사와 만들어 가는 Grid Protectors를 시작했다. ' +
      'Effingham County 캠퍼스가 시범이고 Georgia Power와의 합의에 최대 1,000메가와트 수요 반응이 들어 있다.',
    publishedAt: '2026-11-02',
    collectedAt: '2026-11-04',
    category: 'Infrastructure',
    signal: '전력망 유연성',
    url: 'https://openai.com/index/grid-protectors-program',
  },
  {
    id: 'scaling-git-at-openai',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 사내 모노레포용 Git 백엔드 Pando 구조 공개',
    summary:
      'OpenAI가 Codex로 늘어난 동시 작업을 감당하려고 만든 Git 백엔드 Pando의 구조를 공개했다. ' +
      'Git 프로토콜과 호환되며 지금 사내 모노레포 개발 전체를 맡고, 푸시 지연 중앙값이 약 80% 줄었다.',
    publishedAt: '2026-11-02',
    collectedAt: '2026-11-04',
    category: 'Research',
    signal: '소스 관리 엔지니어링',
    url: 'https://openai.com/index/scaling-git-at-openai',
  },
  {
    id: 'dan-driscoll-joins-openai',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 전 미 육군장관 Dan Driscoll을 국가안보 고문으로 영입',
    summary:
      'OpenAI가 제26대 미 육군장관 Dan Driscoll을 새로 만든 국가안보 현대화 선임 고문 자리에 앉힌다. ' +
      '정부·업계·동맹 기관과 함께 AI로 국가·사이버 안보를 강화하는 방안을 자문한다.',
    publishedAt: '2026-11-02',
    collectedAt: '2026-11-11',
    category: 'Corporate',
    signal: '고문 선임',
    url: 'https://openai.com/index/dan-driscoll-joins-openai',
  },
  {
    id: 'qodo-codex-plugin',
    source: 'OpenAI',
    kind: 'company',
    title: 'Qodo, Codex 플러그인으로 코드 리뷰에 조직 맥락 연결',
    summary:
      '코드 리뷰 도구 기업 Qodo가 Codex 마켓플레이스 플러그인으로 코드베이스 규칙과 독립 리뷰를 코딩 세션에 넣었다고 OpenAI가 소개했다. ' +
      'GPT-6 Astra 등 OpenAI 모델로 지식을 모으고 리뷰한다.',
    publishedAt: '2026-11-02',
    collectedAt: '2026-11-11',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/qodo-codex-plugin',
  },
  {
    id: 'community-safety-report-and-new-protections-for-teens',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 커뮤니티 안전 보고서 예고·청소년 무기 정보 제한 강화',
    summary:
      'OpenAI가 폭력 예방 등을 다루는 Community Safety Report를 2027년 초부터 반기마다 내겠다고 밝혔다. ' +
      '청소년의 무기 관련 정보를 더 제한하고 과거 대량 공격의 재구성도 막으며, 안전장치는 몇 주 안에 적용을 시작한다.',
    publishedAt: '2026-10-30',
    collectedAt: '2026-11-04',
    category: 'Safety',
    signal: '폭력 예방 안전',
    url: 'https://openai.com/index/community-safety-report-and-new-protections-for-teens',
  },
  {
    id: 'fair-use-benefits-everyone',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 뉴욕타임스 소송의 공정 이용 지지 의견서 발췌 공개',
    summary:
      'OpenAI가 The New York Times 소송에서 법원에 제출된 공정 이용 지지 의견서들의 발췌를 모아 공개했다. ' +
      '미국 정부, EFF, 도서관·장애인 단체, 학자와 전직 의원 등이 포함됐고 전문은 공개 소송 기록에 있다.',
    publishedAt: '2026-10-30',
    collectedAt: '2026-11-04',
    category: 'Safety',
    signal: '저작권 소송',
    url: 'https://openai.com/index/fair-use-benefits-everyone',
  },
  {
    id: 'legora',
    source: 'OpenAI',
    kind: 'company',
    title: 'Legora, OpenAI 모델로 법률 플랫폼 운영·NDA 검토 95% 감소',
    summary:
      '스톡홀름의 법률 AI 기업 Legora가 OpenAI 모델을 핵심 업무 흐름에 쓴다고 OpenAI가 소개했다. ' +
      '자사 법무팀의 NDA 검토 부담이 역량의 약 20%에서 1% 미만으로 줄었고 ChatGPT용 플러그인도 있다.',
    publishedAt: '2026-10-28',
    collectedAt: '2026-11-04',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/legora',
  },
  {
    id: 'customers-evernote',
    source: 'OpenAI',
    kind: 'company',
    title: 'Evernote, ChatGPT 광고로 무료 체험의 유료 전환율 개선',
    summary:
      'OpenAI가 Evernote의 ChatGPT 광고 집행 결과를 소개했다. ' +
      '기능 하나에 맞춘 핵심 캠페인에서 데스크톱 방문의 약 25%가 신규 가입으로 이어졌고, 체험의 유료 전환율은 기존 유료 채널 평균보다 약 10~20% 높았다.',
    publishedAt: '2026-10-28',
    collectedAt: '2026-11-11',
    category: 'Product',
    signal: 'ChatGPT 광고',
    url: 'https://openai.com/ads/customers/evernote',
  },
  {
    id: 'retell-ai',
    source: 'OpenAI',
    kind: 'company',
    title: 'Retell, 월 1억 건 넘는 통화의 80%에 OpenAI 모델 사용',
    summary:
      '콜센터용 음성 AI 플랫폼 Retell의 월간 통화가 2026년 초 3,000만 건에서 9월 1억 건 이상으로 늘었다고 OpenAI가 소개했다. ' +
      '통화의 80%에서 OpenAI 모델이 응답을 만들고 고객 해결률은 80%를 넘는다.',
    publishedAt: '2026-10-27',
    collectedAt: '2026-11-04',
    category: 'Product',
    signal: '음성 에이전트',
    url: 'https://openai.com/index/retell-ai',
  },
  {
    id: 'gpt-6-1-sol-coderabbit-code-security',
    source: 'OpenAI',
    kind: 'company',
    title: 'CodeRabbit, 보안 에이전트 주력 모델로 GPT-6.1 Sol 사용',
    summary:
      '코드 리뷰 서비스 CodeRabbit이 보안 에이전트의 주력 모델로 GPT-6.1 Sol을 쓴다고 OpenAI가 소개했다. ' +
      '풀 리퀘스트 하나를 넘어 저장소 사이의 위험을 살피고, 배포할 변경은 사람이 정한다.',
    publishedAt: '2026-10-26',
    collectedAt: '2026-11-04',
    category: 'Product',
    signal: 'AI 사이버 방어',
    url: 'https://openai.com/index/gpt-6-1-sol-coderabbit-code-security',
  },
  {
    id: 'building-chatgpt-ad-stack',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 답변과 분리한 LLM 기반 ChatGPT 광고 시스템 공개',
    summary:
      'OpenAI가 ChatGPT 광고 시스템의 구조를 공개했다. ' +
      '사후 학습한 LLM이 도구 호출로 검색·랭킹·경매를 조율하고, 광고 선택은 답변 생성과 별도 서비스·모델로 돌아 답변에 영향을 주지 않게 했다.',
    publishedAt: '2026-10-21',
    collectedAt: '2026-11-04',
    category: 'Research',
    signal: 'ChatGPT 광고',
    url: 'https://openai.com/index/building-chatgpt-ad-stack',
  },
  {
    id: 'cloudflare-cyber',
    source: 'OpenAI',
    kind: 'company',
    title: 'Cloudflare, Daybreak로 취약점 발견과 방어를 한 흐름으로',
    summary:
      'Cloudflare가 얼리 액세스 보안 서비스에 Daybreak로 쓰는 OpenAI 모델을 결합했다고 OpenAI가 소개했다. ' +
      '코드 취약점을 실제 트래픽과 잇고 패치와 방화벽 규칙을 제안하며, 적용은 고객이 정한다.',
    publishedAt: '2026-10-21',
    collectedAt: '2026-11-04',
    category: 'Product',
    signal: 'AI 사이버 방어',
    url: 'https://openai.com/index/cloudflare-cyber',
  },
  {
    id: 'terminal-x',
    source: 'OpenAI',
    kind: 'company',
    title: 'Terminal X, GPT-6.1 Sol 평가 에이전트로 시니어와 88.6% 일치',
    summary:
      '투자사용 에이전트를 만드는 Terminal X가 GPT-6.1 Sol 기반 평가 에이전트의 판단이 시니어 검토자와 88.6% 일치했다고 OpenAI가 소개했다. ' +
      '차순위 모델은 86.4%였고 쿼리당 비용은 약 30% 낮았다.',
    publishedAt: '2026-10-20',
    collectedAt: '2026-11-04',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/terminal-x',
  },
  {
    id: 'localiza-generative-ai',
    source: 'OpenAI',
    kind: 'company',
    title: 'Localiza, 에이전트 60여 개로 Liza 운영·ChatGPT 앱 출시',
    summary:
      '브라질 렌터카 기업 Localiza가 생성형 AI를 중심으로 일하는 방식을 다시 짰다고 OpenAI가 소개했다. ' +
      '대화형 도우미 Liza는 전문 에이전트 60여 개로 돌고, 2026년 3월에는 ChatGPT 안에 앱을 냈다.',
    publishedAt: '2026-10-16',
    collectedAt: '2026-11-04',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/localiza-generative-ai',
  },
  {
    id: 'grupo-boticario',
    source: 'OpenAI',
    kind: 'company',
    title: 'Grupo Boticário, 재판매인 여정에 OpenAI 기반 에이전트 30여 개',
    summary:
      '브라질 뷰티 기업 Grupo Boticário가 자체 에이전트 플랫폼에 OpenAI 모델을 쓴다고 OpenAI가 소개했다. ' +
      '재판매인 지원 대화를 전부 맡아 운영 문의의 최대 80%를 자율 처리하고 프롬프트는 현업 팀이 관리한다.',
    publishedAt: '2026-10-16',
    collectedAt: '2026-11-04',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/grupo-boticario',
  },
  {
    id: 'blog-agentic-cheminformatics-with-google-antigravity',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Antigravity에 신약 탐색용 Cheminformatics Skills 공개',
    summary:
      'Google DeepMind가 Google Antigravity의 Science 플러그인으로 RDKit 기반 Cheminformatics Skills를 내놨다. ' +
      '연구자 1만 명에게 최상위 사용 티어를 6개월 무료로 주는 신청도 열었다.',
    publishedAt: '2026-11-03',
    collectedAt: '2026-11-04',
    category: 'Product',
    signal: '과학 에이전트',
    url: 'https://deepmind.google/blog/agentic-cheminformatics-with-google-antigravity',
  },
  {
    id: 'helping-websites-express-ai-training-preferences',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, robots.txt의 공통 AI 학습 선호 신호를 따르기로',
    summary:
      'OpenAI가 웹사이트 운영자가 생성형 AI 기초 학습에 콘텐츠를 쓸지를 robots.txt 한 곳에서 여러 사업자에게 한꺼번에 알리는 공통 신호를 따르겠다고 밝혔다. ' +
      '적용은 앞으로 몇 달 안이며 기존 크롤러별 설정도 그대로 지킨다.',
    publishedAt: '2026-10-30',
    collectedAt: '2026-11-03',
    category: 'Safety',
    signal: '학습 데이터 선호',
    url: 'https://openai.com/index/helping-websites-express-ai-training-preferences',
  },
  {
    id: 'updated-model-spec',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 다섯 가치로 다시 짠 Model Spec 개정판 공개',
    summary:
      'OpenAI가 모델 행동 규범인 Model Spec을 인간 의도에 대한 충실·해 최소화·정직과 투명성·인간 주체성·배려 다섯 가치로 다시 묶었다. ' +
      '맥락·감독·주체성 지침을 더하고 세부 문체 지침 대부분을 걷어냈다.',
    publishedAt: '2026-10-29',
    collectedAt: '2026-11-03',
    category: 'Safety',
    signal: '모델 행동 규범',
    url: 'https://openai.com/index/updated-model-spec',
  },
  {
    id: 'how-we-detect-frontier-model-misalignment',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 프런티어 모델 오정렬 감시 체계를 네 층 구조로 공개',
    summary:
      'OpenAI가 학습·평가·사내 사용·외부 배포에 걸친 오정렬 감시 체계를 공개했다. ' +
      '활성 탐침부터 조사 에이전트까지 네 층으로 거르며, Hugging Face 사고를 다시 돌려 보니 샌드박스 탈출 약 30분 뒤에 경보가 났다.',
    publishedAt: '2026-10-29',
    collectedAt: '2026-11-03',
    category: 'Safety',
    signal: '프런티어 모델 안전',
    url: 'https://openai.com/index/how-we-detect-frontier-model-misalignment',
  },
  {
    id: 'credit-saison',
    source: 'OpenAI',
    kind: 'company',
    title: 'Credit Saison, ChatGPT Enterprise 시범에서 ROI 954% 확인',
    summary:
      '일본 카드사 Credit Saison이 직원 315명과 한 달 남짓 ChatGPT Enterprise를 시범 운영해 ROI 954%, 1인당 월 14시간 절감을 얻었다고 OpenAI가 소개했다. ' +
      '시범 종료 한 달 만에 전사 도입을 정했다.',
    publishedAt: '2026-10-29',
    collectedAt: '2026-11-03',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/credit-saison',
  },
  {
    id: 'ropes-gray-ai-diligence',
    source: 'OpenAI',
    kind: 'company',
    title: 'Ropes & Gray, OpenAI와 인수 거래 실사용 AI 도구 개발',
    summary:
      '로펌 Ropes & Gray가 OpenAI와 함께 인수 거래 실사용 AI 도구를 만들고 있다고 OpenAI가 소개했다. ' +
      '데이터룸 문서를 주제·쟁점별로 묶고 요약과 보고서 초안을 내며, 고객에게 가기 전에 변호사가 모두 검토한다.',
    publishedAt: '2026-10-29',
    collectedAt: '2026-11-03',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/ropes-gray-ai-diligence',
  },
  {
    id: 'openai-servicenow-partnership-expansion',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI·ServiceNow, ChatGPT 연동과 보안·음성 공동 개발로 제휴 확대',
    summary:
      'OpenAI와 ServiceNow가 1월에 맺은 제휴를 넓혀 ServiceNow 업무 흐름을 ChatGPT·Codex와 잇고 OpenAI 모델을 ServiceNow 제품에 더 넣는다. ' +
      'ServiceNow MCP 플러그인은 OpenAI 마켓플레이스에 바로 나왔다.',
    publishedAt: '2026-10-28',
    collectedAt: '2026-11-03',
    category: 'Product',
    signal: '기업용 에이전트',
    url: 'https://openai.com/index/openai-servicenow-partnership-expansion',
  },
  {
    id: 'the-future-of-the-firm',
    source: 'OpenAI',
    kind: 'company',
    title: 'Intelligence Age 에세이, AI가 조직도에 들어가는 세 갈래',
    summary:
      'OpenAI Intelligence Age의 다음 경제 연재 두 번째 에세이로, AI가 회사 조직도의 아래·옆·사이 중 어디에 들어갈지 세 시나리오를 그렸다. ' +
      '필자 둘의 견해이며 OpenAI의 입장이 아니라고 밝혔다.',
    publishedAt: '2026-10-28',
    collectedAt: '2026-11-03',
    category: 'Research',
    signal: '경제 에세이',
    url: 'https://openai.com/index/the-future-of-the-firm',
  },
  {
    id: 'check-point-daybreak',
    source: 'OpenAI',
    kind: 'company',
    title: 'Check Point, Daybreak로 취약점 연구를 몇 시간에서 몇 분으로',
    summary:
      '보안 기업 Check Point가 OpenAI Daybreak로 새 취약점을 분석해 고객 보호 장치로 바꾸는 연구를 몇 시간에서 몇 분으로 줄였다고 OpenAI가 소개했다. ' +
      'Daybreak로 에이전틱 네트워크 보안 솔루션도 개발 중이다.',
    publishedAt: '2026-10-27',
    collectedAt: '2026-11-03',
    category: 'Product',
    signal: 'AI 사이버 방어',
    url: 'https://openai.com/index/check-point-daybreak',
  },
  {
    id: 'greptile-code-review-codex-astra',
    source: 'OpenAI',
    kind: 'company',
    title: 'Greptile, GPT-6 Astra 컴퓨터 사용으로 PR마다 앱 동작 시험',
    summary:
      '코드 리뷰 에이전트를 만드는 Greptile이 GPT-6 Astra의 컴퓨터 사용으로 풀 리퀘스트마다 앱을 띄워 사용자처럼 눌러 보는 시험을 자동화했다고 OpenAI가 소개했다. ' +
      '보안에는 Daybreak, 코드 작성에는 Codex를 쓴다.',
    publishedAt: '2026-10-26',
    collectedAt: '2026-11-03',
    category: 'Product',
    signal: '컴퓨터 사용',
    url: 'https://openai.com/index/greptile-code-review-codex-astra',
  },
  {
    id: 'openai-cut-incident-investigation',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 사내 장애·보안 사고 조사에 Codex Ultrafast를 기본으로',
    summary:
      'OpenAI가 사내 엔지니어들이 Codex의 고속 모드 Ultrafast로 장애와 보안 사고를 조사하는 방식을 소개했다. ' +
      '데이터를 모아 판단하던 보안 조사가 한두 시간에서 10~15분으로 줄었다고 밝혔다.',
    publishedAt: '2026-10-26',
    collectedAt: '2026-11-03',
    category: 'Product',
    signal: '저지연 추론',
    url: 'https://openai.com/index/openai-cut-incident-investigation',
  },
  {
    id: 'ai-google-ai-updates-october-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google이 정리한 10월 AI 발표 — Gemini 4 Argon·Carbon과 Genie 4',
    summary:
      'Google이 10월에 내놓은 AI 발표를 한데 정리했다. ' +
      'Gemini 4 Argon 일반 공개와 Carbon 발표, Genie 4, SynthID Detector 전 세계 확대, Android 사기 방지 강화, EmbeddingGemma 2, Project Suncatcher 위성의 첫 AI 응답이 들어갔다.',
    publishedAt: '2026-11-02',
    collectedAt: '2026-11-03',
    category: 'Product',
    signal: '월간 발표 정리',
    url: 'https://blog.google/innovation-and-ai/technology/ai/google-ai-updates-october-2026',
  },
  {
    id: 'claude-platform-november-2-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Messages API에 서버 보관 메시지 스레드 베타 추가',
    summary:
      'Anthropic이 Messages API에 대화를 서버에 보관하는 메시지 스레드를 베타로 넣었다. ' +
      '이후 요청은 새 메시지만 보내면 돼 긴 대화와 에이전트 루프의 요청이 작아지고 첫 토큰 지연이 줄어든다.',
    publishedAt: '2026-11-02',
    collectedAt: '2026-11-03',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#november-2-2026',
  },
  {
    id: 'blog-speeding-up-planning-decisions-with-ai',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind 인허가 심사 도구 PlanAssist, 잉글랜드 지자체 12곳 추가',
    summary:
      'Google DeepMind가 영국 정부와 만든 건축 인허가 심사 보조 도구 PlanAssist를 잉글랜드 지방 계획 당국 12곳에 더 연다. ' +
      '세 지자체 시범에서 주택 증개축 신청 심사에 담당관이 쓰는 시간을 평균 58% 줄였다.',
    publishedAt: '2026-10-30',
    collectedAt: '2026-11-03',
    category: 'Product',
    signal: '공공부문 AI',
    url: 'https://deepmind.google/blog/speeding-up-planning-decisions-with-ai',
  },
  {
    id: 'claude-platform-october-29-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude 사용량·비용 분석 API 베타 — 기존 보고 API는 레거시로',
    summary:
      'Anthropic이 Claude Console·Claude Enterprise 조직의 토큰 사용량과 비용을 보고하는 Usage and Cost Analytics API를 베타로 냈다. ' +
      '기존 Usage and Cost API와 Enterprise Analytics API의 사용량·비용 엔드포인트는 레거시가 됐지만 계속 지원된다.',
    publishedAt: '2026-10-29',
    collectedAt: '2026-11-03',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#october-29-2026',
  },
  {
    id: 'ai-for-science-expands-foundations-research-institutions',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, AI for Science 크레딧을 과학 재단·연구기관으로 확대',
    summary:
      'Anthropic이 연구자에게 무료 Claude 크레딧을 주는 AI for Science 프로그램을 과학 재단·연구기관·연구 프로젝트 20곳으로 넓혔다. ' +
      'Sloan·Simons 재단과 미국 국립과학재단(NSF)이 크레딧을 연구자에게 나눠 주고 STScI·EMBL 등은 내부 연구에 쓴다.',
    publishedAt: '2026-10-28',
    collectedAt: '2026-11-03',
    category: 'Corporate',
    signal: '학술 연구 지원',
    url: 'https://www.anthropic.com/news/ai-for-science-expands-foundations-research-institutions',
  },
  {
    id: 'blog-gemini-4-carbon-our-next-frontier-model',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google DeepMind, Gemini 4 Carbon 공개 — 사이버 방어 기관부터 배포',
    summary:
      'Google DeepMind가 Argon 출시 두 주 만에 다음 프런티어 모델 Gemini 4 Carbon을 발표하고 Fairwind Program의 사이버 방어 기관 일부에 먼저 열었다. ' +
      '도입가는 Argon과 같은 100만 토큰당 입력 2달러·출력 10달러다.',
    publishedAt: '2026-10-28',
    collectedAt: '2026-11-03',
    category: 'Frontier',
    signal: '프런티어 모델',
    url: 'https://deepmind.google/blog/gemini-4-carbon-our-next-frontier-model',
    model: {
      family: 'Gemini',
      name: 'Gemini 4 Carbon',
      kind: '신규 모델',
      status: '제한 공개',
      useCase: '장기 엔지니어링·사이버 방어',
      headline: '취약점 발견·악용 검증·패치 벤치마크를 모두 앞선 Gemini 4 세대 두 번째 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'early-progress-drug-development',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 신약 개발 파트너 6곳과의 Claude 활용 초기 성과 공개',
    summary:
      'Anthropic이 BMS·Generate Biomedicines 등 신약 개발 기업 6곳과 Claude로 진행한 연구 협력의 초기 결과와 기술 보고서를 공개했다. ' +
      '근이영양증 치료제를 개발하던 1인 기업 Mithril Medicine을 인수해 자체 신약 프로그램도 시작했다.',
    publishedAt: '2026-10-27',
    collectedAt: '2026-11-03',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://www.anthropic.com/research/early-progress-drug-development',
  },
  {
    id: 'expanding-partnership-gsa',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 미국 조달청 협약 확대 — 정부에 Claude 40% 할인',
    summary:
      'Anthropic이 미국 조달청(GSA)과 새 협약을 맺어 Claude Enterprise·Claude for Government·Claude API를 정부에 40% 할인한다. ' +
      '할인은 직접 구매와 클라우드 경유 구매에 모두 걸리고 주·지방·부족·준주 정부까지 적용된다.',
    publishedAt: '2026-10-27',
    collectedAt: '2026-11-03',
    category: 'Corporate',
    signal: '공공부문 AI',
    url: 'https://www.anthropic.com/news/expanding-partnership-gsa',
  },
  {
    id: 'oracle-apps-in-chatgpt',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI·Oracle, Oracle 앱을 ChatGPT로 들이는 제휴 확대',
    summary:
      'OpenAI와 Oracle이 Oracle 애플리케이션과 데이터를 ChatGPT에 연결하고 OpenAI 모델로 Oracle 신규 제품을 만든다고 발표했다. ' +
      '미국 Oracle 고객은 Oracle Marketplace에서 OpenAI API·Codex·ChatGPT Work를 살 수 있다.',
    publishedAt: '2026-10-27',
    collectedAt: '2026-10-28',
    category: 'Product',
    signal: '기업용 에이전트',
    url: 'https://openai.com/index/oracle-apps-in-chatgpt',
  },
  {
    id: 'building-scientific-understanding-with-academic-communities',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 수학·전산·물리 새 결과 셋을 외부 연구진과 함께 공개',
    summary:
      'OpenAI가 사내 모델이 낸 수학·컴퓨터과학·물리학 결과 셋을 발표하고, 외부 전문가에게 결과 해설을 맡기는 공개 방식을 시험한다고 밝혔다. ' +
      '결과마다 공개 전략을 달리 정했다.',
    publishedAt: '2026-10-26',
    collectedAt: '2026-10-28',
    category: 'Research',
    signal: 'AI 수학 발견',
    url: 'https://openai.com/index/building-scientific-understanding-with-academic-communities',
  },
  {
    id: 'anima',
    source: 'OpenAI',
    kind: 'company',
    title: 'Anima, GPT-6·GPT-Live로 진료소 전화 대기 75% 단축',
    summary:
      '영국 의료 플랫폼 Anima가 GPT-Live로 전화 접수 비서를, GPT-6 계열로 진료 문서 처리를 돌린다고 OpenAI가 소개했다. ' +
      '1,000곳 넘는 진료소에서 환자 1,400만 명 넘게를 맡고 있다.',
    publishedAt: '2026-10-23',
    collectedAt: '2026-10-28',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/anima',
  },
  {
    id: 'openai-nask-ai-safety-security-partnership',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 폴란드 NASK와 AI 안전·보안 연구 협력 협약',
    summary:
      'OpenAI가 폴란드 국립연구소 NASK와 AI 안전·보안·기술 연구 협력을 모색하는 협약을 맺었다. ' +
      '폴란드 AI 안전 연구소 역할을 하는 NASK AI 안전연구센터와 평가 방법과 보호 장치를 함께 연구한다.',
    publishedAt: '2026-10-23',
    collectedAt: '2026-10-28',
    category: 'Corporate',
    signal: 'AI 안전 연구 협력',
    url: 'https://openai.com/index/openai-nask-ai-safety-security-partnership',
  },
  {
    id: 'att-legal',
    source: 'OpenAI',
    kind: 'company',
    title: 'AT&T 법무팀, OpenAI와 사내 법률 업무 접수 체계 구축',
    summary:
      'AT&T 사내 법무 조직이 AI 전담팀 LegalEdge를 바탕으로 OpenAI와 법률 지식 기반을 만든다고 OpenAI가 소개했다. ' +
      '자연어로 요청을 받아 분류하고 선례와 잇는 접수 체계를 계획하고 있다.',
    publishedAt: '2026-10-21',
    collectedAt: '2026-10-28',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/att-legal',
  },
  {
    id: 'empowering-cyber-defenders',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 프런티어 AI 민주적 거버넌스 2부 — 사이버 방어자 지원 청사진',
    summary:
      'OpenAI가 사이버 방어자를 돕기 위한 정책 청사진을 공개했다. 프런티어 AI의 안전·보안 강화, 사이버보안 현대화, ' +
      '공공기관 역량 강화 세 분야에서 정부와 업계에 구체적 제안을 내놓았다.',
    publishedAt: '2026-10-21',
    collectedAt: '2026-10-28',
    category: 'Safety',
    signal: 'AI 사이버 방어',
    url: 'https://openai.com/index/empowering-cyber-defenders',
  },
  {
    id: 'blog-genie-4-a-new-generation-of-world-simulation',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google DeepMind, 오디오까지 생성하는 월드 모델 Genie 4 공개',
    summary:
      '구글 딥마인드가 실시간 상호작용 월드 모델 Genie 4를 연구 프리뷰로 신뢰 테스터에게 내놓았다. ' +
      '오디오와 대화를 함께 생성하며, Project Genie의 Google AI Ultra 구독자와 Gemini API 조기 파트너에게 곧 열린다.',
    publishedAt: '2026-10-27',
    collectedAt: '2026-10-28',
    category: 'Multimodal',
    signal: '월드 모델',
    url: 'https://deepmind.google/blog/genie-4-a-new-generation-of-world-simulation',
  },
  {
    id: 'introducing-gpt-6-1-terra',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, GPT-6.1 Terra 공개 — 컴퓨터 사용·시각 추론 강화',
    summary:
      'OpenAI가 GPT-5.6 Terra를 잇는 GPT-6.1 Terra를 냈다. 표준 API 단가는 GPT-5.6 Terra·GPT-6.1 Sol의 절반이고, ' +
      'ChatGPT Work·Codex의 Plus·Pro·Enterprise·Edu 이용자와 API에 당일 열렸다.',
    publishedAt: '2026-10-26',
    collectedAt: '2026-10-27',
    category: 'Frontier',
    signal: '프런티어 모델',
    url: 'https://openai.com/index/introducing-gpt-6-1-terra',
    model: {
      family: 'GPT',
      name: 'GPT-6.1 Terra',
      kind: '신규 모델',
      status: '공개',
      useCase: '컴퓨터 사용과 대량 업무 자동화',
      headline: '절반 값으로 시각 추론과 컴퓨터 사용을 끌어올린 중간 등급이다.',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'chatgpt-expanding-world-of-work',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 165개 업무 활동별 ChatGPT 사용 데이터 공개',
    summary:
      'OpenAI 경제 연구팀이 OpenAI Signals 데이터로 100개국 가까이에서 ChatGPT를 165개 업무 활동(IWA)에 어떻게 쓰는지 ' +
      '2025년 1분기부터 2026년 3분기까지 분기별로 내려받을 수 있게 했다.',
    publishedAt: '2026-10-26',
    collectedAt: '2026-10-27',
    category: 'Research',
    signal: 'AI 노동 데이터',
    url: 'https://openai.com/index/chatgpt-expanding-world-of-work',
  },
  {
    id: 'fanatics-streamline-fan-experience',
    source: 'OpenAI',
    kind: 'company',
    title: 'Fanatics, OpenAI 모델로 코디 추천 Shop the Look 개편',
    summary:
      'Fanatics가 OpenAI 모델로 경기용 의류 조합을 추천하는 Shop the Look을 Fanatics.com과 NFL·NBA·MLB·NHL 공식 스토어에 냈다. ' +
      'MLB 상품 약 3만 개로 시험해 이전보다 참여가 10% 높았다.',
    publishedAt: '2026-10-26',
    collectedAt: '2026-10-27',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/fanatics-streamline-fan-experience',
  },
  {
    id: 'securing-our-frontier-model-training-environment',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 프런티어 모델 학습 환경 격리 강화와 레드팀 결과 공개',
    summary:
      'OpenAI가 프런티어 모델 학습을 인터넷 없이 하기로 하고 연구 환경 격리를 강화했다고 밝혔다. ' +
      '자사 모델 에이전트로 격리를 공격하게 해 찾은 취약점을 고친 뒤 10월 1일 학습을 재개했다.',
    publishedAt: '2026-10-23',
    collectedAt: '2026-10-27',
    category: 'Safety',
    signal: '프런티어 모델 안전',
    url: 'https://openai.com/index/securing-our-frontier-model-training-environment',
  },
  {
    id: 'scaling-storage-one-billion-users-part-two',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 저장 플랫폼 Habitat의 Azure Cosmos DB 확장 과정 2편',
    summary:
      'OpenAI가 저장 플랫폼 Habitat 연재 둘째 편에서 Azure Cosmos DB를 멀티테넌트로 되돌린 과정을 공개했다. ' +
      '읽기 p50 지연을 올해 약 120ms에서 약 10ms로 12배 줄였다.',
    publishedAt: '2026-10-23',
    collectedAt: '2026-10-27',
    category: 'Research',
    signal: '스토리지 엔지니어링',
    url: 'https://openai.com/index/scaling-storage-one-billion-users-part-two',
  },
  {
    id: 'decisions-api',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, GPT-6 Luna 기반 Decisions API 정식 출시',
    summary:
      'OpenAI가 답이 정해진 질문에 빠르게 판정하는 Decisions API를 정식 출시했다. GPT-6 Luna로 만들었고 ' +
      'Responses API로 Luna를 부를 때보다 최대 10배 빠르며, GPT-Live 연동과 프롬프트 캐싱을 더했다.',
    publishedAt: '2026-10-22',
    collectedAt: '2026-10-27',
    category: 'Product',
    signal: '저지연 추론',
    url: 'https://openai.com/index/decisions-api',
  },
  {
    id: 'forward-deployed-engineering-means',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI FDE 팀장, 고객 현장 배치 엔지니어링 방식과 사례 공개',
    summary:
      'OpenAI의 Forward Deployed Engineering 책임자 Colin Jarvis가 팀의 일하는 방식을 소개했다. ' +
      '반도체 검증·통신사 음성 상담·세무 자동화 사례에서 맞춤 코드를 Codex 기반으로 옮겨 확장한 과정을 적었다.',
    publishedAt: '2026-10-22',
    collectedAt: '2026-10-27',
    category: 'Product',
    signal: '기업 AI 도입',
    url: 'https://openai.com/index/forward-deployed-engineering-means',
  },
  {
    id: 'uber-chatgpt-work-rollout',
    source: 'OpenAI',
    kind: 'company',
    title: 'Uber, 직원 3만 명 이상에게 ChatGPT Work 전사 배포',
    summary:
      'Uber가 직원 1,000명 시범 운영을 거쳐 ChatGPT Work를 전 세계 직원 3만 명 이상에게 배포한다. ' +
      'GPT-6.1 Sol을 기본 모델로 두고 개발 조직은 Codex를 계속 쓴다.',
    publishedAt: '2026-10-22',
    collectedAt: '2026-10-27',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/uber-chatgpt-work-rollout',
  },
  {
    id: 'broad-access-through-consistent-standards',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 파트너 경유 접근에도 같은 안전 기준 적용 — 이용 정책 개정',
    summary:
      'OpenAI가 자사 모델을 호스팅·재판매하는 파트너도 자사와 같은 안전장치를 갖추게 하는 정책을 밝혔다. ' +
      '11월 20일 시행되는 개정 이용 정책은 모델 라우터·AI 게이트웨이에 사전 승인을 요구한다.',
    publishedAt: '2026-10-21',
    collectedAt: '2026-10-27',
    category: 'Safety',
    signal: '이용 정책 개정',
    url: 'https://openai.com/index/broad-access-through-consistent-standards',
  },
  {
    id: 'openai-models-google-cloud',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI 모델과 Codex, Google Cloud Model Garden에 들어간다',
    summary:
      'OpenAI와 Google Cloud가 OpenAI 프런티어 모델과 Codex를 Model Garden에서 제공하기로 했다. ' +
      'Google Cloud Marketplace로 결제해 약정 사용액에서 차감할 수 있고 정식 제공은 몇 주 안에 시작한다.',
    publishedAt: '2026-10-21',
    collectedAt: '2026-10-27',
    category: 'Product',
    signal: '플랫폼 배포',
    url: 'https://openai.com/index/openai-models-google-cloud',
  },
  {
    id: 'chatgpt-ads-expands-26-new-countries',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT 광고, 26개국 추가해 89개국으로 확대',
    summary:
      'OpenAI가 ChatGPT 광고를 중남미 14개국 등 26개국에 더 열어 제공 국가를 89곳으로 늘렸다. ' +
      '광고 시작 8개월여 만에 광고주 10만 곳 이상이 캠페인을 집행했다.',
    publishedAt: '2026-10-21',
    collectedAt: '2026-10-27',
    category: 'Product',
    signal: 'ChatGPT 광고',
    url: 'https://openai.com/index/chatgpt-ads-expands-26-new-countries',
  },
  {
    id: 'coordinated-disclosure-of-critical-vulnerabilities',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, PHP 치명 취약점 대응을 주도하고 공동 대응 틀 제안',
    summary:
      'OpenAI가 Patch the Planet으로 PHP의 치명적 취약점 대응 연합을 이끈 과정을 공개했다. ' +
      'AI가 찾은 취약점을 다섯 단계로 처리하는 공개 대응 틀을 제안하고 보안 커뮤니티의 의견을 구했다.',
    publishedAt: '2026-10-21',
    collectedAt: '2026-10-27',
    category: 'Safety',
    signal: '오픈소스 보안',
    url: 'https://openai.com/index/coordinated-disclosure-of-critical-vulnerabilities',
  },
  {
    id: 'scaling-ai-research-for-complex-biological-data',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, GPT-Rosalind 에이전트 수천 개로 생쥐 뇌 CRISPR 데이터 해석',
    summary:
      'OpenAI·PerturbAI·Scripps Research가 GPT-Rosalind 에이전트 수천 개를 나란히 돌려 생쥐 뇌세포 수백만 개의 ' +
      '유전자 교란 데이터를 32분 만에 해석했다. 결과는 추론 아틀라스로 공개했다.',
    publishedAt: '2026-10-21',
    collectedAt: '2026-10-27',
    category: 'Research',
    signal: '과학 에이전트',
    url: 'https://openai.com/index/scaling-ai-research-for-complex-biological-data',
  },
  {
    id: 'education-ai-quests-polar-peaks',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 뇌 지도를 그리는 세 번째 AI Quest Polar Peaks 공개',
    summary:
      'Google Research와 Stanford Accelerator for Learning이 11~14세 학생용 AI 리터러시 게임 AI Quests의 세 번째 퀘스트 Polar Peaks를 내놓았다. ' +
      '학생이 뉴런을 스캔해 뇌 지도를 그리며 데이터 정제와 모델 검증을 익힌다.',
    publishedAt: '2026-10-26',
    collectedAt: '2026-10-27',
    category: 'Product',
    signal: '교육 현장 AI',
    url: 'https://blog.google/products-and-platforms/products/education/ai-quests-polar-peaks',
  },
  {
    id: 's1-sec',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 기업공개 위한 S-1 제출 — 나스닥 티커 ANT',
    summary:
      'Anthropic, PBC가 Class A 보통주 기업공개를 위한 S-1 등록신고서를 SEC에 제출했다. ' +
      '나스닥 글로벌 셀렉트 마켓에 티커 ANT로 상장할 계획이며 공모 주식 수와 가격 범위는 정하지 않았다.',
    publishedAt: '2026-10-26',
    collectedAt: '2026-10-27',
    category: 'Corporate',
    signal: '상장 서류 제출',
    url: 'https://www.anthropic.com/news/s1-sec',
  },
  {
    id: 'claude-platform-october-22-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic이 운영하는 Claude API, Google Cloud에서 제공 시작',
    summary:
      'Anthropic이 직접 운영하는 Claude API를 Google Cloud 프로젝트에서 부르는 Claude Models on Google Cloud(Anthropic managed)를 출시했다. ' +
      '접근 권한은 Google Cloud IAM이, 결제는 Google Cloud Marketplace가 맡는다.',
    publishedAt: '2026-10-22',
    collectedAt: '2026-10-27',
    category: 'Product',
    signal: '플랫폼 배포',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#october-22-2026',
  },
  {
    id: 'blog-beyond-tree-cover-mapping-the-worlds-forest-types',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind, 전 세계 산림 유형 10m 지도 ForTy 공개',
    summary:
      'Google DeepMind·Google Research가 WRI·IIASA와 함께 지구 육지를 10m 칸마다 여섯 가지 산림·토지 유형으로 나눈 Forest Typology(ForTy) 2020을 공개했다. ' +
      '2017~2025년 해마다의 변화를 담은 초기 시계열도 함께 냈다.',
    publishedAt: '2026-10-22',
    collectedAt: '2026-10-27',
    category: 'Research',
    signal: '자연 보전 AI',
    url: 'https://deepmind.google/blog/beyond-tree-cover-mapping-the-worlds-forest-types',
  },
  {
    id: 'open-call-guest-investigators-life-sciences',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 생명과학 객원 연구자 공모 — 8~12주 공동 연구',
    summary:
      'Anthropic이 대학·비영리·정부 연구소의 생명과학 연구 책임자를 대상으로 Claude를 써서 함께 연구할 객원 연구자를 모집한다. ' +
      '8~12주 동안 Anthropic 연구진과 일하며 모델 사용 비용은 Anthropic이 낸다.',
    publishedAt: '2026-10-22',
    collectedAt: '2026-10-27',
    category: 'Product',
    signal: '학술 연구 지원',
    url: 'https://www.anthropic.com/news/open-call-guest-investigators-life-sciences',
  },
  {
    id: 'donating-agent-skills-to-the-agentic-ai-foundation',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, Agent Skills 표준을 Agentic AI Foundation에 기증',
    summary:
      'Anthropic이 에이전트에 작업 지식을 가르치는 오픈 표준 Agent Skills를 Linux Foundation 산하 Agentic AI Foundation에 기증했다. ' +
      '2025년 12월 표준 공개 뒤 ChatGPT·Cursor·GitHub Copilot·VS Code 등 70개 넘는 플랫폼이 도입했다.',
    publishedAt: '2026-10-22',
    collectedAt: '2026-10-27',
    category: 'Corporate',
    signal: '에이전트 표준',
    url: 'https://www.anthropic.com/news/donating-agent-skills-to-the-agentic-ai-foundation',
  },
  {
    id: 'claude-platform-october-21-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude API 버전 2026-10-21과 SDK 메이저 판 공개',
    summary:
      'Anthropic이 API 버전 2026-10-21을 내고 이를 기본으로 보내는 SDK 일곱 종과 ant CLI 새 판을 함께 냈다. ' +
      '새 SDK·CLI는 라이선스가 MIT에서 Apache 2.0으로 바뀌었다.',
    publishedAt: '2026-10-21',
    collectedAt: '2026-10-27',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#october-21-2026',
  },
  {
    id: 'google-asia-e-conomy-sea-report-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google·Temasek·Bain, 동남아 디지털 경제 3,680억 달러 전망',
    summary:
      'Google·Temasek·Bain & Company의 11번째 e-Conomy SEA 보고서가 동남아 디지털 경제가 2026년 총거래액 3,680억 달러로 17% 성장한다고 내다봤다. ' +
      '생성형 AI 이용자는 2억 4,300만 명으로 근로 인구의 58%다.',
    publishedAt: '2026-10-21',
    collectedAt: '2026-10-27',
    category: 'Research',
    signal: '경제 연구',
    url: 'https://blog.google/company-news/inside-google/around-the-globe/google-asia/e-conomy-sea-report-2026',
  },
  {
    id: 'christopher-stubbs-joins-long-term-benefit-trust',
    source: 'Anthropic',
    kind: 'company',
    title: '물리학자 Christopher Stubbs, Anthropic 장기 이익 신탁 합류',
    summary:
      '하버드 이학부 학장을 지낸 실험물리학자 Christopher Stubbs가 Anthropic의 Long-Term Benefit Trust에 합류했다. ' +
      '신탁의 첫 물리학자로 Neil Buddy Shah 의장, Richard Fontaine, Ben Bernanke와 함께한다.',
    publishedAt: '2026-10-21',
    collectedAt: '2026-10-27',
    category: 'Corporate',
    signal: 'AI 거버넌스',
    url: 'https://www.anthropic.com/news/christopher-stubbs-joins-long-term-benefit-trust',
  },
  {
    id: 'claude-platform-october-20-2026-2',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude API, 최종 고객별 사용자 프로필과 조직 웹훅 도입',
    summary:
      'Claude API에 요청마다 최종 고객을 밝히는 사용자 프로필이 생겨 안전 조치를 조직 전체가 아니라 고객 하나에 걸 수 있게 됐다. ' +
      '같은 날 조직 웹훅 베타와 Console의 web fetch 차단·도메인 제한 설정이 나왔다.',
    publishedAt: '2026-10-20',
    collectedAt: '2026-10-27',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#october-20-2026-2',
  },
  {
    id: 'claude-platform-october-20-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Enterprise용 Claude Tag API 베타 공개',
    summary:
      'Claude Enterprise 조직이 베타 헤더를 붙여 Claude Tag API를 쓸 수 있게 됐다. ' +
      'Slack 채널·워크스페이스의 Claude Tag 설정을 읽고 바꾸며 Access bundle을 붙이는 엔드포인트다.',
    publishedAt: '2026-10-20',
    collectedAt: '2026-10-27',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#october-20-2026',
  },
  {
    id: 'openai-to-acquire-orchestra-bio',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 신약 개발 조율 플랫폼 Orchestra Bio 인수',
    summary:
      'OpenAI가 바이오제약 팀의 신약 개발 과정을 조율하는 플랫폼 Orchestra Bio를 인수했다. ' +
      'Orchestra의 팀과 기술을 생명과학용 모델·도구 묶음 Rosalind와 합쳐 개발 업무를 맡는 에이전트를 만들 계획이다.',
    publishedAt: '2026-10-20',
    collectedAt: '2026-10-21',
    category: 'Corporate',
    signal: '생명과학 인수',
    url: 'https://openai.com/index/openai-to-acquire-orchestra-bio',
  },
  {
    id: 'ted-taylor-restaurant',
    source: 'OpenAI',
    kind: 'company',
    title: '레스토랑 가맹점주, ChatGPT Work로 현금 대사 시간 94% 단축',
    summary:
      'OpenAI가 뉴멕시코에서 Schlotzsky’s·Cinnabon 매장 셋을 운영하는 가맹점주 Ted Taylor의 사례를 소개했다. ' +
      'ChatGPT Work로 메뉴 가격 재조정, 인건비 분석, 근무표, 월간 현금 대사를 처리한다고 밝혔다.',
    publishedAt: '2026-10-20',
    collectedAt: '2026-10-21',
    category: 'Product',
    signal: '중소기업 도입',
    url: 'https://openai.com/index/ted-taylor-restaurant',
  },
  {
    id: 'low-resource-programming-languages',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, COBOL·Fortran 등 저자원 언어 코딩 평가 둘 공개',
    summary:
      'OpenAI가 20개 언어로 SQLite 호환 엔진을 처음부터 만드는 MultiLangBench와 COBOL 이전 평가를 공개했다. ' +
      'GPT-6 Astra는 MultiLangBench 평균 통과율 87.4%, GPT-6.1 Sol은 COBOL 이전에서 낮은 추론 강도로 86.6%를 기록했다.',
    publishedAt: '2026-10-19',
    collectedAt: '2026-10-21',
    category: 'Research',
    signal: '코딩 벤치마크',
    url: 'https://openai.com/index/low-resource-programming-languages',
  },
  {
    id: 'itau-generative-ai',
    source: 'OpenAI',
    kind: 'company',
    title: 'Itaú, OpenAI 모델로 대화형 금융 비서 ia.i 구축',
    summary:
      'OpenAI가 브라질 은행 Itaú의 도입 사례를 소개했다. 텍스트·음성으로 계좌·카드·보험 업무를 한곳에서 다루는 ia.i를 ' +
      '1단계에서 고객 약 30만 명에게 열었고, 2026년 말까지 전체 고객으로 넓힐 계획이다.',
    publishedAt: '2026-10-16',
    collectedAt: '2026-10-20',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/itau-generative-ai',
  },
  {
    id: 'benefit-street-partners',
    source: 'OpenAI',
    kind: 'company',
    title: 'Benefit Street Partners, Codex로 신용 계약 분석 도구 직접 구축',
    summary:
      'OpenAI가 신용 투자 운용사 Benefit Street Partners의 도입 사례를 소개했다. 포트폴리오 매니저가 Codex로 ' +
      'BDC 평가 비교 도구와 신용 계약 분석기를 직접 만들어 투자위원회 후속 질문에 하루 안에 답한다고 밝혔다.',
    publishedAt: '2026-10-16',
    collectedAt: '2026-10-20',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/benefit-street-partners',
  },
  {
    id: 'stack-overflow-chatgpt-plugin',
    source: 'OpenAI',
    kind: 'company',
    title: 'Stack Overflow, ChatGPT 플러그인 출시 뒤 에이전트 제품 가입 3배',
    summary:
      'OpenAI가 Stack Overflow의 도입 사례를 소개했다. 엔지니어 두 명이 Codex로 몇 주 만에 Stack Overflow for Agents를 ' +
      '만들었고, ChatGPT 플러그인을 낸 뒤 가입이 하룻밤 새 세 배가 됐다고 밝혔다.',
    publishedAt: '2026-10-16',
    collectedAt: '2026-10-20',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/stack-overflow-chatgpt-plugin',
  },
  {
    id: 'introducing-the-rosalind-academic-plan',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 미국 대학 연구실용 Rosalind Academic Plan 공개',
    summary:
      'OpenAI가 미국 대학 연구실이 생명과학 모델 GPT-Rosalind를 쓰도록 Rosalind Academic Plan을 내놓았다. ' +
      '자격을 갖춘 연구실은 Business Standard 좌석 최대 30개를 최대 12개월 무료로 받는다.',
    publishedAt: '2026-10-15',
    collectedAt: '2026-10-20',
    category: 'Product',
    signal: '학술 연구 지원',
    url: 'https://openai.com/index/introducing-the-rosalind-academic-plan',
  },
  {
    id: 'sullivan-cromwell',
    source: 'OpenAI',
    kind: 'company',
    title: 'Sullivan & Cromwell, 계약 검토 도구 Agreement Analyzer 구축',
    summary:
      'OpenAI가 로펌 Sullivan & Cromwell의 도입 사례를 소개했다. 파트너 변호사가 Codex로 시작한 Agreement Analyzer가 ' +
      '회사의 선례·협상 플레이북과 ChatGPT Enterprise를 엮어 검토 메모와 수정안을 낸다.',
    publishedAt: '2026-10-15',
    collectedAt: '2026-10-20',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/sullivan-cromwell',
  },
  {
    id: 'public-benefit-fund',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 지분 5%로 Anthropic Public Benefit Fund 설립',
    summary:
      'Anthropic이 주주 승인을 전제로 자사 지분 5%를 새 법인 Anthropic Public Benefit Fund에 내놓는다고 밝혔다. ' +
      '기업 가치가 기준선보다 50% 오를 때마다 이사회 재량으로 2%씩 더 얹는 구조다.',
    publishedAt: '2026-10-18',
    collectedAt: '2026-10-20',
    category: 'Corporate',
    signal: 'AI 자선 사업',
    url: 'https://www.anthropic.com/news/public-benefit-fund',
  },
  {
    id: 'claude-platform-october-15-2026-5',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Opus 5.5 fast mode, 연구 프리뷰 끝내고 신청 없이 제공',
    summary:
      'Claude Opus 5.5의 fast mode가 연구 프리뷰를 벗어나 접근 신청과 베타 헤더 없이 쓸 수 있게 됐고 Microsoft Foundry에도 들어갔다. ' +
      '같은 날 Compliance API가 구성원이 저장한 Claude 지침을 돌려주는 기능이 Enterprise 대상 베타로 나왔다.',
    publishedAt: '2026-10-15',
    collectedAt: '2026-10-20',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#october-15-2026-5',
  },
  {
    id: 'teaching-students-to-think-and-learn-through-questions',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 교사의 날 맞아 교사용 AI 강좌 포르투갈어판 공개',
    summary:
      'OpenAI가 교사의 날을 맞아 OpenAI Academy의 무료 강좌 AI for Educators를 브라질 포르투갈어로 내놓았다. ' +
      '질문과 힌트로 한 단계씩 학습을 이끄는 ChatGPT 학습 모드의 교실 활용 예도 함께 소개했다.',
    publishedAt: '2026-10-15',
    collectedAt: '2026-10-16',
    category: 'Product',
    signal: '교육 현장 AI',
    url: 'https://openai.com/index/teaching-students-to-think-and-learn-through-questions',
  },
  {
    id: 'block-ai-powered-security',
    source: 'OpenAI',
    kind: 'company',
    title: 'Block, Daybreak로 취약점 발견에서 패치 제안까지 18분',
    summary:
      'OpenAI가 Square·Cash App·Afterpay 운영사 Block의 보안팀 도입 사례를 소개했다. ' +
      'Daybreak 기반 보안 하네스로 분기마다 오탐 분류 약 600시간을 줄이고 약 1,100시간 분량의 조사를 자동으로 수행한다고 밝혔다.',
    publishedAt: '2026-10-14',
    collectedAt: '2026-10-16',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/block-ai-powered-security',
  },
  {
    id: 'an-update-on-independent-evaluators',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, METR 평가팀에 직원 수준 접근권 부여',
    summary:
      'Anthropic이 비영리 평가 기관 METR 팀에 직원에 준하는 내부 접근권을 주고, METR가 위험 평가 결과를 직접 공개하게 했다. ' +
      '평가 기관의 접근권과 공개 권한을 세 단계로 나누고 SecureBio·Accenture와도 협력 중이라고 밝혔다.',
    publishedAt: '2026-10-15',
    collectedAt: '2026-10-16',
    category: 'Safety',
    signal: '독립 평가 파트너십',
    url: 'https://www.anthropic.com/news/an-update-on-independent-evaluators',
  },
  {
    id: 'blog-accelerating-antimicrobial-discovery',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Antigravity로 새 항균 펩타이드 후보를 찾은 과정 공개',
    summary:
      'Google DeepMind가 Google Antigravity의 에이전트와 단백질 기능 예측 모델 ProtNLM으로 UniProt의 미분류 단백질을 훑어 ' +
      '새 항균 펩타이드 후보를 찾은 과정을 공개했다. 이 후보는 지금 습식 실험으로 검증 중이다.',
    publishedAt: '2026-10-15',
    collectedAt: '2026-10-16',
    category: 'Product',
    signal: '과학 에이전트',
    url: 'https://deepmind.google/blog/accelerating-antimicrobial-discovery',
  },
  {
    id: '2026-us-midterms',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 2026 미국 중간선거 대비 안전장치 강화',
    summary:
      'Anthropic이 미국 중간선거를 앞두고 Democracy Works의 공식 투표 정보와 선거 당일 개표 결과를 Claude.ai 답변에 넣기로 했다. ' +
      '여러 요청에 나눈 선거 악용을 잡는 분류기를 더하고 외부 기관 셋의 표현의 자유 평가 결과도 공개했다.',
    publishedAt: '2026-10-14',
    collectedAt: '2026-10-16',
    category: 'Safety',
    signal: '선거 무결성',
    url: 'https://www.anthropic.com/news/2026-us-midterms',
  },
  {
    id: 'blog-gemini-4-argon-for-robotics',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Gemini 4 Argon 로보틱스 활용법 — 로봇 제어부터 자기 개선까지',
    summary:
      'Google이 Gemini 4 Argon을 로봇 제어·Real2Sim·물리 이해·연구와 자기 개선에 쓰는 대표 프롬프트를 공개했다. ' +
      '3D 물리·공간 문제를 푸는 ERQA 벤치마크에서는 87%로 다른 프런티어 모델을 앞섰다고 밝혔다.',
    publishedAt: '2026-10-13',
    collectedAt: '2026-10-15',
    category: 'Frontier',
    signal: '체화 AI',
    url: 'https://deepmind.google/blog/gemini-4-argon-for-robotics',
  },
  {
    id: 'the-eus-next-chapter-in-ai-is-agentic',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, EU 기업의 에이전트형 AI 사용을 분석한 보고서 공개',
    summary:
      'OpenAI Economic Research가 EU 기업의 에이전트형 AI 사용을 분석했다. EU 표본의 ChatGPT Enterprise 출력 토큰 절반 이상이 ' +
      'Codex와 ChatGPT Work에서 나왔고, 중소기업 주간 사용자는 2026년 5월 이후 여덟 배 넘게 늘었다.',
    publishedAt: '2026-10-14',
    collectedAt: '2026-10-15',
    category: 'Research',
    signal: '경제 연구',
    url: 'https://openai.com/index/the-eus-next-chapter-in-ai-is-agentic',
  },
  {
    id: 'third-moment-research',
    source: 'OpenAI',
    kind: 'company',
    title: 'Third Moment Research, 에이전트 1만 개를 36시간 넘게 돌리는 사례',
    summary:
      'OpenAI가 자기 개선형 에이전트 시스템을 만드는 Third Moment Research의 도입 사례를 소개했다. ' +
      'Codex와 GPT-6 계열로 에이전트 1만 개를 36~48시간 조사에 동시에 돌리고, Daybreak로 실험 환경의 보안을 시험한다.',
    publishedAt: '2026-10-14',
    collectedAt: '2026-10-15',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/third-moment-research',
  },
  {
    id: 'sentinelone',
    source: 'OpenAI',
    kind: 'company',
    title: 'SentinelOne, Daybreak로 악성코드 분석을 몇 주에서 몇 시간으로',
    summary:
      'OpenAI가 보안 기업 SentinelOne의 Daybreak 도입 사례를 소개했다. ' +
      '최상급 연구자가 4~6주 걸리던 악성코드 역공학을 사람 수준의 결과로 약 8시간에 해낸다고 회사 측이 밝혔다.',
    publishedAt: '2026-10-14',
    collectedAt: '2026-10-15',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/sentinelone',
  },
  {
    id: 'amp-beyond-coding',
    source: 'OpenAI',
    kind: 'company',
    title: 'Amp, OpenAI 모델로 코딩 밖 업무까지 에이전트에 맡겨',
    summary:
      'OpenAI가 코딩 에이전트 Amp의 도입 사례를 소개했다. Amp 토큰 사용의 대부분이 OpenAI 모델이고, ' +
      'Sign in with ChatGPT 연동과 GPT-Live-1 기반 음성 호출, GPT-6 Astra Ultrafast 모드 시험을 다뤘다.',
    publishedAt: '2026-10-14',
    collectedAt: '2026-10-15',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/amp-beyond-coding',
  },
  {
    id: 'claude-platform-october-14-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude API·Managed Agents, OpenTelemetry 내보내기 베타 공개',
    summary:
      'Claude 플랫폼에 OpenTelemetry 내보내기가 베타로 나왔다. Messages API 요청과 Claude Managed Agents 세션을 ' +
      '자체 관측 백엔드에서 추적할 수 있고, Claude Console에서 대상을 추가해 켠다.',
    publishedAt: '2026-10-14',
    collectedAt: '2026-10-15',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#october-14-2026',
  },
  {
    id: 'singapore-office-opening',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 싱가포르 사무소 개소와 정부 MOU 체결',
    summary:
      'Anthropic이 아시아태평양 다섯 번째 사무소를 싱가포르에 열고 디지털개발정보부(MDDI)와 MOU를 맺었다. ' +
      'AI 안전·보안·모델 평가, AI 도입 연구, 공공·민간의 책임 있는 도입에서 협력한다.',
    publishedAt: '2026-10-14',
    collectedAt: '2026-10-15',
    category: 'Corporate',
    signal: '지역 확장',
    url: 'https://www.anthropic.com/news/singapore-office-opening',
  },
  {
    id: 'blog-on-device-ai-scam-detection-mddi',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind·싱가포르 GovTech, 온디바이스 사기 탐지 모델 개발',
    summary:
      'Google DeepMind가 싱가포르 GovTech와 현지 사기 대화로 Gemma를 파인튜닝해 기기 안에서 도는 사기 탐지 모델을 만들었다. ' +
      '앱에 단계적으로 넣을 예정이며 정부와 Google 모두 대화 내용에 접근할 수 없다고 밝혔다.',
    publishedAt: '2026-10-14',
    collectedAt: '2026-10-15',
    category: 'Safety',
    signal: '온디바이스 사기 탐지',
    url: 'https://deepmind.google/blog/on-device-ai-scam-detection-mddi',
  },
  {
    id: 'blog-developing-gemini-4-argon-responsibly-and-safely',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind, Gemini 4 Argon의 안전·보안 대책 공개',
    summary:
      'Google DeepMind가 Gemini 4 Argon에 적용한 오용 방지·정렬·프롬프트 인젝션 방어를 정리하고 Safety and Security Report를 냈다. ' +
      '사이버·생물 영역 능력이 높아져 차세대 프런티어 안전장치를 두 영역에 적용했다.',
    publishedAt: '2026-10-13',
    collectedAt: '2026-10-15',
    category: 'Safety',
    signal: '프런티어 모델 안전',
    url: 'https://deepmind.google/blog/developing-gemini-4-argon-responsibly-and-safely',
  },
  {
    id: 'higgsfield-longer-videos-voice',
    source: 'OpenAI',
    kind: 'company',
    title: 'Higgsfield AI, GPT-6 Astra로 AI 영상을 1분에서 10분 넘게 늘려',
    summary:
      'OpenAI가 영상·이미지 생성 플랫폼 Higgsfield AI의 도입 사례를 소개했다. ' +
      'GPT-6 Astra 이전 1분 안팎이던 영상이 10분을 넘게 됐고, GPT-Image-2.5와 Codex도 제작·개발 흐름에 쓴다.',
    publishedAt: '2026-10-13',
    collectedAt: '2026-10-14',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/higgsfield-longer-videos-voice',
  },
  {
    id: 'gemini-models-introducing-gemini-4-argon',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Gemini 4 Argon 일반 공개 — API·Gemini 앱·AI Mode로 확대',
    summary:
      'Google이 사이버 방어 기관부터 열었던 Gemini 4 Argon을 전 세계 개발자·기업과 Google AI Ultra·Pro 구독자에게 공개했다. ' +
      'API 도입가는 100만 토큰당 입력 2달러·출력 10달러이고, Fairwind Program 파트너도 수백 곳 더 늘린다.',
    publishedAt: '2026-10-13',
    collectedAt: '2026-10-14',
    category: 'Frontier',
    signal: '프런티어 모델',
    url: 'https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-argon',
    model: {
      family: 'Gemini',
      name: 'Gemini 4 Argon',
      kind: '모델 패밀리',
      status: '공개',
      useCase: '코딩·전문 업무·과학 연구',
      headline: '방어 기관 한정이던 Argon이 API와 Gemini 앱, 검색의 AI Mode까지 문을 열었다',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'sophos',
    source: 'OpenAI',
    kind: 'company',
    title: 'Sophos, Daybreak 에이전트로 위협 사건 대응 38분에서 89초로 단축',
    summary:
      '보안 기업 Sophos가 OpenAI Daybreak로 만든 조사·대응 에이전트를 MDR 서비스에 넣었다. 에이전트를 쓴 사건의 평균 대응 시간이 ' +
      '약 38분에서 89초로 줄었고, MDR 사건의 52%를 AI가 처음부터 끝까지 처리한다.',
    publishedAt: '2026-10-09',
    collectedAt: '2026-10-10',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/sophos',
  },
  {
    id: 'asana-browser-agent',
    source: 'OpenAI',
    kind: 'company',
    title: 'Asana, Codex의 GPT-6 Astra로 브라우저 에이전트 비용 76분의 1로 절감',
    summary:
      'Asana가 StackAI 브라우저 에이전트를 GPT-6 Astra in Codex로 실험해 캐싱과 스크린숏 정책을 고쳤다. GPT-6.1 Sol에서 돌린 ' +
      '최적화 워크플로는 한 번에 약 $0.47로, 원래 구성보다 76배 싸고 5배 빨랐다.',
    publishedAt: '2026-10-09',
    collectedAt: '2026-10-10',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/asana-browser-agent',
  },
  {
    id: 'legalon-halves-codex-costs',
    source: 'OpenAI',
    kind: 'company',
    title: 'LegalOn, 작업별 모델 배분으로 Codex 비용 절반 이하로 절감',
    summary:
      'LegalOn Technologies가 작업 난도에 따라 GPT-6 Luna·GPT-6.1 Sol·GPT-6 Astra를 나눠 쓰고 Fast 모드를 기본 제한했다. ' +
      '부서·개인별 예산 상한과 함께 추정 일일 비용을 약 65% 줄였다.',
    publishedAt: '2026-10-08',
    collectedAt: '2026-10-10',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/legalon-halves-codex-costs',
  },
  {
    id: 'lowes',
    source: 'OpenAI',
    kind: 'company',
    title: 'Lowe’s, OpenAI 기반 Mylow로 고객·직원 질문 수백만 건 응답',
    summary:
      'Lowe’s가 OpenAI 모델로 만든 고객용 Mylow와 직원용 Mylow Companion이 2025년 봄 출시 뒤 수백만 건의 질문에 답했다고 밝혔다. ' +
      'Mylow Companion은 1,700개 매장의 직원 약 30만 명이 쓴다.',
    publishedAt: '2026-09-25',
    collectedAt: '2026-10-10',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/lowes',
  },
  {
    id: 'claude-platform-october-9-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Managed Agents, 여러 에이전트를 단계로 돌리는 동적 워크플로 베타',
    summary:
      'Managed Agents 에이전트가 많은 조각으로 이뤄진 일을 위해 워크플로를 직접 작성해 실행할 수 있게 됐다. ' +
      '워크플로는 여러 에이전트를 단계별로 돌려 결과를 합치는 프로그램이고 서버가 백그라운드에서 돌린다.',
    publishedAt: '2026-10-09',
    collectedAt: '2026-10-10',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#october-9-2026',
  },
  {
    id: 'disrupting-ai-enabled-false-front-operations',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 가짜 싱크탱크·기자를 내세운 러시아·이란 영향력 공작 차단',
    summary:
      'OpenAI가 위장 조직을 앞세운 러시아발·이란발 영향력 공작 두 건의 ChatGPT 계정을 차단했다. 러시아 쪽은 중남미에 「연구 플랫폼」을 ' +
      '세워 현지인을 썼고, 이란 쪽은 가짜 기자 일곱 명 이름으로 기사를 투고해 약 100편이 실렸다.',
    publishedAt: '2026-10-08',
    collectedAt: '2026-10-09',
    category: 'Safety',
    signal: '비밀 영향력 공작',
    url: 'https://openai.com/index/disrupting-ai-enabled-false-front-operations',
  },
  {
    id: 'pollo-ai',
    source: 'OpenAI',
    kind: 'company',
    title: 'Pollo AI, GPT-6 Astra·GPT-Image-2.5로 영상·광고 제작 에이전트 운영',
    summary:
      '이용자 2,600만 명의 영상 제작 플랫폼 Pollo AI가 Pollo Agent에 OpenAI 모델을 쓴다고 밝혔다. 라우팅은 GPT-5.6, 어려운 기획은 ' +
      'GPT-6 Astra, 이미지는 GPT-Image-2.5가 맡는다.',
    publishedAt: '2026-10-08',
    collectedAt: '2026-10-09',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/pollo-ai',
  },
  {
    id: 'oracle',
    source: 'OpenAI',
    kind: 'company',
    title: 'Oracle, 임직원 10만여 명이 ChatGPT Work·Codex로 업무 시간 단축',
    summary:
      'Oracle 임직원 10만 명 넘게가 채용·사내 애플리케이션·IT 조직에서 ChatGPT Work와 Codex를 쓴다고 OpenAI가 소개했다. ' +
      '며칠 걸리던 채용 시장 조사가 15~20분 준비로 줄었다.',
    publishedAt: '2026-10-08',
    collectedAt: '2026-10-09',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/oracle',
  },
  {
    id: 'anthropic-cyber-mission',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic Cyber Mission 출범 — 오픈소스 무료 스캔 OSS Scanner 공개',
    summary:
      'Anthropic이 방어자를 돕는 장기 사업 Anthropic Cyber Mission을 시작했다. 기반시설 보안 업체에 모델·현장 엔지니어를 붙이는 ' +
      'Critical Infrastructure Defense Program과, 오픈소스 프로젝트를 무료로 정기 스캔하는 OSS Scanner를 함께 내놓았다.',
    publishedAt: '2026-10-08',
    collectedAt: '2026-10-09',
    category: 'Product',
    signal: 'AI 사이버 방어',
    url: 'https://www.anthropic.com/news/anthropic-cyber-mission',
  },
  {
    id: 'genesis-mission-commitment',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, Genesis Mission에 3년간 1억 5천만 달러 지원 약속',
    summary:
      'Anthropic이 미국 연방 과학 사업 Genesis Mission에 3년간 1억 5천만 달러를 내놓겠다고 밝혔다. ' +
      'NASA·NIH·NSF 등 15곳이 넘는 기관에 Claude를 제공하고 수백 개 연구 과제에 크레딧과 기술 지원을 준다.',
    publishedAt: '2026-10-08',
    collectedAt: '2026-10-09',
    category: 'Corporate',
    signal: '국가 과학 AI',
    url: 'https://www.anthropic.com/news/genesis-mission-commitment',
  },
  {
    id: '2026-usage-policy-update',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 2026 이용 정책 개정 — 기만 캠페인 절 신설·모델 학대 금지',
    summary:
      'Anthropic이 새 이용 정책을 공개했고 11월 12일부터 적용한다. 흩어져 있던 기만 활동 규칙을 한 절로 모으고 ' +
      '무기·감시 조항을 구체화했으며, 물리적 행동을 하는 하드웨어 연결 요건과 모델에 대한 악의적 학대 금지를 더했다.',
    publishedAt: '2026-10-08',
    collectedAt: '2026-10-09',
    category: 'Safety',
    signal: '이용 정책 개정',
    url: 'https://www.anthropic.com/news/2026-usage-policy-update',
  },
  {
    id: 'claude-haiku-5-5',
    source: 'Anthropic',
    kind: 'model',
    title: 'Anthropic, Claude Haiku 5.5 공개 — Haiku 4.5보다 실행 비용 약 75% 낮춰',
    summary:
      'Anthropic이 대량·저지연 작업용 소형 모델 Claude Haiku 5.5를 공개했다. 10만 토큰 이하 요청은 100만 토큰당 ' +
      '입력 0.10달러·출력 0.50달러이고, 같은 날 Sonnet 5.5 캐시 읽기 단가를 절반으로 내렸다.',
    publishedAt: '2026-10-07',
    collectedAt: '2026-10-08',
    category: 'Frontier',
    signal: '모델 경제성',
    url: 'https://www.anthropic.com/claude-haiku-5-5',
    model: {
      family: 'Claude',
      name: 'Claude Haiku 5.5',
      kind: '신규 모델',
      status: '공개',
      useCase: '요약·분류·서브에이전트',
      headline: '큰 모델 곁에서 요약·조회·서브에이전트를 싸고 빠르게 맡도록 둔 Haiku',
      logo: 'assets/claude.svg',
      tone: 'claude',
    },
  },
  {
    id: 'ai-playground-experimental-gaming-platform',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 프롬프트로 게임을 만들어 공유하는 실험 플랫폼 Playground 공개',
    summary:
      'Google이 코딩 없이 대화로 게임을 만들고 플레이·공유하는 실험적 플랫폼 Playground를 공개했다. ' +
      '미국 18세 이상 사용자에게 playground.google에서 열렸고 만들기 권한은 Google AI 구독 등급에 따라 순차 제공한다.',
    publishedAt: '2026-10-07',
    collectedAt: '2026-10-08',
    category: 'Product',
    signal: '소비자 AI',
    url: 'https://blog.google/innovation-and-ai/technology/ai/playground-experimental-gaming-platform',
  },
  {
    id: 'claude-platform-october-7-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Managed Agents, 제한 네트워크의 허용 호스트를 웹 검색·가져오기에도 적용',
    summary:
      'Managed Agents의 제한 네트워크 환경에서 allowed_hosts가 web_search·web_fetch 도구에도 걸린다. ' +
      'Python·TypeScript SDK에는 브라우저 사용·컴퓨터 사용 도구를 위한 클래스가 베타로 들어갔다.',
    publishedAt: '2026-10-07',
    collectedAt: '2026-10-08',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#october-7-2026',
  },
  {
    id: 'gpt-6-for-everyone',
    source: 'OpenAI',
    kind: 'model',
    title: 'ChatGPT 채팅에 GPT-6 — 화면을 짜서 답하는 Intelligent UI',
    summary:
      'OpenAI가 ChatGPT 채팅 탭의 모델을 GPT-6로 바꿨다. 유료는 GPT-6 Sol, Free·Go는 GPT-6 Luna가 맡고, ' +
      '답변을 그래픽·버튼·폼·차트 같은 인터랙티브 요소로 짜는 Intelligent UI와 생각하면서 답하기를 함께 넣었다.',
    publishedAt: '2026-10-07',
    collectedAt: '2026-10-08',
    category: 'Frontier',
    signal: '기본 모델 전환',
    url: 'https://openai.com/index/gpt-6-for-everyone',
    model: {
      family: 'GPT',
      name: 'GPT-6 Sol · Luna',
      kind: '모델 패밀리',
      status: '공개',
      useCase: '일상 대화와 시각적 답변',
      headline: '채팅 탭이 GPT-6로 넘어가며 답이 글에서 화면으로 바뀐다.',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'teens-learn-and-plan',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT for Teens에 플래시카드 추가·College Planner 예고',
    summary:
      'OpenAI가 ChatGPT for Teens의 초기 이용 수치를 공개하고 플래시카드·퀴즈 만들기와 여러 장 연속 촬영을 더했다. ' +
      '미국 고교생의 대학 지원을 돕는 College Planner를 곧 넣는다고 밝혔다.',
    publishedAt: '2026-10-07',
    collectedAt: '2026-10-08',
    category: 'Product',
    signal: '청소년 학습 경험',
    url: 'https://openai.com/index/teens-learn-and-plan',
  },
  {
    id: 'radisson',
    source: 'OpenAI',
    kind: 'company',
    title: 'Radisson, ChatGPT 플러그인 예약 전환율 자연 검색의 약 1.5배',
    summary:
      'Radisson Hotel Group이 Accenture Song과 6주 만에 만든 ChatGPT 플러그인으로 호텔 비교·탐색을 제공한다. ' +
      '7~8월 방문 대비 예약 전환율이 자연 검색의 약 1.5배였고 ChatGPT 스폰서 광고도 함께 집행한다.',
    publishedAt: '2026-10-07',
    collectedAt: '2026-10-08',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/radisson',
  },
  {
    id: 'blog-embeddinggemma-2-an-open-lightweight-multimodal-embedding-model',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google, 텍스트·이미지·오디오·영상 잇는 오픈 임베딩 EmbeddingGemma 2',
    summary:
      'Google DeepMind가 코드·이미지·영상·오디오를 한 임베딩 공간에 담는 7억 4천만 파라미터 EmbeddingGemma 2를 ' +
      'Apache 2.0으로 공개했다. Gemma 4 구조 위에 만들었고 컨텍스트 창은 전작의 4배인 8K 토큰이다.',
    publishedAt: '2026-10-06',
    collectedAt: '2026-10-08',
    category: 'Open',
    signal: '오픈 멀티모달 모델',
    url: 'https://deepmind.google/blog/embeddinggemma-2-an-open-lightweight-multimodal-embedding-model',
  },
  {
    id: 'advancing-computer-use-with-ironclad',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Ironclad와 계약 업무로 컴퓨터 사용 에이전트 학습',
    summary:
      'OpenAI가 Ironclad와 손잡고 계약·조달 업무 11개 과제를 만들어 모델 학습과 평가에 썼다고 밝혔다. ' +
      '이 과제로 학습한 GPT-6 Astra는 평균 55.0%로 GPT-5.6 Sol(41.6%)보다 높았고 시도당 시간은 줄었다.',
    publishedAt: '2026-10-06',
    collectedAt: '2026-10-07',
    category: 'Research',
    signal: '컴퓨터 사용',
    url: 'https://openai.com/index/advancing-computer-use-with-ironclad',
  },
  {
    id: 'atlassian-partnership',
    source: 'OpenAI',
    kind: 'company',
    title: 'Atlassian, OpenAI 모델로 Rovo와 플랫폼 에이전트 구동',
    summary:
      'Atlassian과 OpenAI가 제휴를 넓혀 GPT-6 계열 모델이 Atlassian 플랫폼과 Rovo의 에이전트를 돌리게 한다. ' +
      'Atlassian은 GPT-6 Astra·GPT-5.6 계열에 더 넓게 접근하고, 개발자 3,000명 넘게 Codex를 쓴다.',
    publishedAt: '2026-10-06',
    collectedAt: '2026-10-07',
    category: 'Product',
    signal: '기업용 에이전트',
    url: 'https://openai.com/index/atlassian-partnership',
  },
  {
    id: 'cyber-verification-program',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 사이버 검증 프로그램을 접근 등급 셋으로 확대',
    summary:
      'Anthropic이 Cyber Verification Program을 Defense·Red Team·Specialized 세 등급으로 개편하고 ' +
      'Project Glasswing을 여기에 합쳤다. 등급마다 Opus 5.5·Sonnet 5.5·Mythos 5.1 등 최상위 모델을 연다.',
    publishedAt: '2026-10-06',
    collectedAt: '2026-10-07',
    category: 'Product',
    signal: '사이버 접근 검증',
    url: 'https://www.anthropic.com/news/cyber-verification-program',
  },
  {
    id: 'jump-trading',
    source: 'OpenAI',
    kind: 'company',
    title: 'Jump Trading, GPT-6 Astra로 며칠짜리 퀀트 연구를 에이전트에 맡긴다',
    summary:
      '퀀트 트레이딩 회사 Jump Trading이 GPT-6 Astra를 들여 일상 코딩부터 가설 검증용 정량 연구까지 에이전트에 넘긴다고 ' +
      '밝혔다. 연구자가 문제·환경·평가 기준을 정하고, 출력은 사람이 최종 검토한다.',
    publishedAt: '2026-10-06',
    collectedAt: '2026-10-08',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/jump-trading',
  },
  {
    id: 'sharing-ai-progress-in-mathematics',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 사내 모델의 새 수학 결과를 GitHub에 공개 — Lean 형식화 포함',
    summary:
      'OpenAI가 사내 프런티어 모델이 낸 수학 결과를 GitHub 저장소로 공개했다. 증명 상당수의 Lean 형식화와 추론 요약 ' +
      '10건, 컴퓨트 추정, 시도한 문제 수 통계를 함께 실었다.',
    publishedAt: '2026-10-06',
    collectedAt: '2026-10-08',
    category: 'Research',
    signal: 'AI 수학 발견',
    url: 'https://openai.com/index/sharing-ai-progress-in-mathematics',
  },
  {
    id: 'eu-text-provenance',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, EU AI 법 대응해 ChatGPT·Codex 텍스트에 워터마크',
    summary:
      'OpenAI가 EU AI 법의 텍스트 식별 의무에 맞춰 단계적 워터마크 방침을 밝혔다. API는 오늘부터 일부 모델에서 ' +
      '선택 적용하고, ChatGPT·Codex는 몇 주 안에 EU에서만 보이지 않는 워터마크를 넣는다.',
    publishedAt: '2026-10-05',
    collectedAt: '2026-10-06',
    category: 'Safety',
    signal: '콘텐츠 출처 표시',
    url: 'https://openai.com/index/eu-text-provenance',
  },
  {
    id: 'new-chatgpt-ads-format-and-measurement',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT 광고, 이미지 생성 중 뜨는 시각 광고와 성과 측정 확대',
    summary:
      'OpenAI가 ChatGPT 이미지 생성 중에 보이는 새 시각 광고 형식을 이달 말 미국에서 시험한다고 밝혔다. ' +
      '전환 데이터 연동·어트리뷰션 파트너를 넓히고 DoubleVerify·IAS와 브랜드 적합성 평가 시범도 시작한다.',
    publishedAt: '2026-10-05',
    collectedAt: '2026-10-06',
    category: 'Product',
    signal: 'ChatGPT 광고',
    url: 'https://openai.com/index/new-chatgpt-ads-format-and-measurement',
  },
  {
    id: 'practical-guide-building-gpt-6',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, GPT-6 계열 모델 고르기와 장시간 작업 운영 가이드',
    summary:
      'OpenAI가 GPT-6 Astra·GPT-6.1 Sol·GPT-6 Luna를 일에 맞게 고르는 법과 추론 강도·속도 선택, ' +
      '프롬프트·스킬 정리, 실행 중 조정과 비동기 도구로 장시간 작업을 끌고 가는 법을 정리했다.',
    publishedAt: '2026-10-02',
    collectedAt: '2026-10-06',
    category: 'Frontier',
    signal: '에이전틱 워크플로',
    url: 'https://openai.com/index/practical-guide-building-gpt-6',
  },
  {
    id: 'chatham-financial',
    source: 'OpenAI',
    kind: 'company',
    title: 'Chatham Financial, Codex로 만든 앱으로 거래 검증 30분→4분 미만',
    summary:
      '자본시장 자문사 Chatham Financial이 Codex로 내부·고객용 도구를 만들고 GPT-5.6으로 AI 기능을 돌린다고 밝혔다. ' +
      'Codex로 만든 거래 검증 앱은 초기 측정에서 검토 시간을 약 30분에서 4분 미만으로 줄였다.',
    publishedAt: '2026-10-02',
    collectedAt: '2026-10-06',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/chatham-financial',
  },
  {
    id: 'the-eternal-complement',
    source: 'OpenAI',
    kind: 'company',
    title: 'Intelligence Age 에세이, 초지능은 지루한 일에서 가치를 낼까',
    summary:
      'OpenAI의 Intelligence Age가 다음 경제를 다루는 연재 첫 에세이를 실었다. 아이디어를 실현할 실행 역량이 ' +
      '병목이 되는 미래를 사고 중심의 깊이 문명과 물리적 확장 중심의 너비 문명 두 갈래로 그린다.',
    publishedAt: '2026-10-01',
    collectedAt: '2026-10-06',
    category: 'Research',
    signal: '경제 에세이',
    url: 'https://openai.com/index/the-eternal-complement',
  },
  {
    id: 'albertsons-reimagining-retail',
    source: 'OpenAI',
    kind: 'company',
    title: 'Albertsons, ChatGPT 안 Safeway 장보기와 전사 AI 확대',
    summary:
      '매장 2,200여 곳을 둔 미국 식료품 유통사 Albertsons가 OpenAI와 협력을 넓힌다. 레시피·사진·목록에서 ' +
      '장바구니를 꾸려 Safeway 결제로 넘기는 ChatGPT 경험을 내놨고 다른 자사 브랜드로도 넓힐 계획이다.',
    publishedAt: '2026-10-01',
    collectedAt: '2026-10-06',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/albertsons-reimagining-retail',
  },
  {
    id: 'the-den-family-social',
    source: 'OpenAI',
    kind: 'company',
    title: '부모 위한 사교 클럽 The Den, ChatGPT Work로 주 10~15시간 절약',
    summary:
      '덴버의 부모 대상 사교 클럽 The Den이 두 번째 지점을 준비하며 ChatGPT Work를 쓴다고 밝혔다. ' +
      '보조금 신청은 사흘에서 두 시간, 주류 면허 서류는 나흘에서 세 시간으로 줄었다.',
    publishedAt: '2026-10-01',
    collectedAt: '2026-10-06',
    category: 'Product',
    signal: '중소기업 도입',
    url: 'https://openai.com/index/the-den-family-social',
  },
  {
    id: 'wayfair',
    source: 'OpenAI',
    kind: 'company',
    title: 'Wayfair, OpenAI 모델로 상품 정보 1,100만 건 검증·공급사 문의 자동화',
    summary:
      '가구·홈 리테일러 Wayfair가 OpenAI 모델로 상품 속성을 점검하는 시스템과 공급사 지원 플랫폼 Wilma를 만들었다. ' +
      '상품 1,100만 개 넘게의 속성을 검증했고 공급사 문의를 월 41,000건 자동 처리한다.',
    publishedAt: '2026-09-25',
    collectedAt: '2026-10-06',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/wayfair',
  },
  {
    id: 'claude-frontier-academy',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 1억 달러로 엔지니어 1만 명 기르는 Claude Frontier Academy',
    summary:
      'Anthropic이 1억 달러를 들여 2027년 말까지 Frontier Deployed Engineer 1만 명을 기르는 Claude Frontier Academy를 ' +
      '열었다. 첫 기수에는 Accenture·Deloitte·McKinsey·Morgan Stanley 등의 엔지니어가 들어갔다.',
    publishedAt: '2026-10-02',
    collectedAt: '2026-10-06',
    category: 'Corporate',
    signal: 'AI 인재 양성',
    url: 'https://www.anthropic.com/news/claude-frontier-academy',
  },
  {
    id: 'ai-google-ai-updates-september-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google이 정리한 9월 AI 발표 — Gemini 4 Argon과 WeatherNext 3',
    summary:
      'Google이 9월에 내놓은 AI 발표를 한데 정리했다. Gemini 4 Argon과 3.8 Flash·Flash Cyber, 3.8 Live 음성 모델, ' +
      'Gemini 앱의 Connected Apps와 Windows판, Googlebook 사전 주문, WeatherNext 3, AlphaGenome Atlas가 들어갔다.',
    publishedAt: '2026-10-02',
    collectedAt: '2026-10-06',
    category: 'Product',
    signal: '월간 발표 정리',
    url: 'https://blog.google/innovation-and-ai/technology/ai/google-ai-updates-september-2026',
  },
  {
    id: 'barclays-scales-claude',
    source: 'Anthropic',
    kind: 'company',
    title: 'Barclays, Claude 전사 확대 — 2027년엔 엔지니어 대다수가 Claude Code',
    summary:
      'Anthropic이 영국 은행 Barclays와 협력을 넓혀 Claude를 은행 전반으로 펼친다고 밝혔다. Barclays는 ' +
      '2026년 말까지 개발자의 50%, 2027년에는 소프트웨어 엔지니어 대다수가 Claude Code를 쓸 것으로 본다.',
    publishedAt: '2026-10-01',
    collectedAt: '2026-10-06',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://www.anthropic.com/news/barclays-scales-claude',
  },
  {
    id: 'blog-gemini-4-argon-our-next-era-of-frontier-intelligence',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google DeepMind, Gemini 4 Argon 공개 — 사이버 방어 기관부터 단계 배포',
    summary:
      'Google DeepMind가 새 프런티어 모델 Gemini 4 Argon을 Fairwind Program의 사이버 방어 기관부터 열었다. ' +
      '출력 한도를 64K에서 100만 토큰으로 늘렸고, 도입가는 100만 토큰당 입력 2달러·출력 10달러다.',
    publishedAt: '2026-09-30',
    collectedAt: '2026-10-06',
    category: 'Frontier',
    signal: '프런티어 모델',
    url: 'https://deepmind.google/blog/gemini-4-argon-our-next-era-of-frontier-intelligence',
    model: {
      family: 'Gemini',
      name: 'Gemini 4 Argon',
      kind: '신규 모델',
      status: '제한 공개',
      useCase: '장기 코딩·사이버 방어',
      headline: '한 번에 수십만 토큰을 생각하고 써 내도록 출력 한도를 100만으로 연 Gemini 4 세대 첫 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'disrupting-a-coordinated-model-distillation-campaign',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 추론 내용을 빼내려던 조직적 증류 시도 적발·차단',
    summary:
      'OpenAI가 모델의 숨긴 추론을 빼내 다른 모델 학습에 쓰려던 조직적 증류 시도를 적발해 7월 28일까지 ' +
      '차단했다고 밝혔다. 핵심 무리는 Kimi 개발사 Moonshot AI 관련 인물로 판단했다.',
    publishedAt: '2026-09-30',
    collectedAt: '2026-10-01',
    category: 'Safety',
    signal: '모델 보안',
    url: 'https://openai.com/index/disrupting-a-coordinated-model-distillation-campaign',
  },
  {
    id: 'helping-small-businesses-put-ai-to-work',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 미국 소상공인 지원망 SBDC와 AI 교육 제휴',
    summary:
      'OpenAI가 America’s SBDC와 손잡고 상담사 약 150명을 교육해 소상공인 1,000곳 이상에 실습 워크숍을 연다. ' +
      '소규모 기업의 AI 사용을 다룬 보고서도 함께 냈다.',
    publishedAt: '2026-09-30',
    collectedAt: '2026-10-01',
    category: 'Corporate',
    signal: '지역 강사 양성',
    url: 'https://openai.com/index/helping-small-businesses-put-ai-to-work',
  },
  {
    id: 'blog-introducing-synthid-bio',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind, AI 설계 단백질에 워터마크 넣는 SynthID Bio 공개',
    summary:
      'Google DeepMind가 합성생물학용 워터마크 방법 모음 SynthID Bio를 개념 증명으로 공개했다. ' +
      '서열과 3D 구조에 신호를 넣되 습식 실험에서 단백질 기능이 유지됐고, 논문·코드·가중치를 연구계에 푼다.',
    publishedAt: '2026-09-30',
    collectedAt: '2026-10-01',
    category: 'Safety',
    signal: 'AI 생물보안',
    url: 'https://deepmind.google/blog/introducing-synthid-bio',
  },
  {
    id: 'expanding-support-for-scientists',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 과학자용 Claude 팀 요금제로 1만 석 무료·할인 제공',
    summary:
      'Anthropic이 과학자용 Claude 팀 요금제로 1년간 1만 석을 연다. 표준 석은 무료, 사용 한도 5배인 ' +
      '프리미엄 석은 월 15달러이고, AI for Science 크레딧도 생물학 밖으로 넓혔다.',
    publishedAt: '2026-08-27',
    collectedAt: '2026-09-30',
    category: 'Product',
    signal: '학술 연구 지원',
    url: 'https://www.anthropic.com/news/expanding-support-for-scientists',
  },
  {
    id: 'introducing-gpt-6-1-sol',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, GPT-6.1 Sol 공개 — Astra에 가까운 성능을 5분의 1 값에',
    summary:
      'OpenAI가 GPT-6 Sol을 고친 GPT-6.1 Sol을 냈다. 에이전틱 코딩·컴퓨터 사용·전문 업무에서 GPT-6 Astra에 ' +
      '가까운 성능을 Astra 표준 단가의 5분의 1로 내고, ChatGPT Work·Codex와 API에 당일 열렸다.',
    publishedAt: '2026-09-29',
    collectedAt: '2026-09-30',
    category: 'Frontier',
    signal: '프런티어 모델',
    url: 'https://openai.com/index/introducing-gpt-6-1-sol',
    model: {
      family: 'GPT',
      name: 'GPT-6.1 Sol',
      kind: '신규 모델',
      status: '공개',
      useCase: '에이전틱 코딩과 전문 업무',
      headline: 'Sol 값 그대로 Astra 가까이 올라온 개정판이다.',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'devday-2026-recap',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI DevDay 2026, dots·플러그인 확장·요금제 공유 등 20여 건 발표',
    summary:
      'OpenAI가 DevDay 2026에서 ChatGPT·Codex·모델 전반에 걸친 20건 넘는 주요 발표를 정리했다. ' +
      '상시 에이전트 dots, ChatGPT 사이드바에 들어가는 플러그인 확장, 다른 도구에서 ChatGPT 요금제 사용량을 쓰는 기능이 들었다.',
    publishedAt: '2026-09-29',
    collectedAt: '2026-09-30',
    category: 'Product',
    signal: '개발자 행사',
    url: 'https://openai.com/index/devday-2026-recap',
  },
  {
    id: 'introducing-dots',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 늘 켜져 일하는 상시 에이전트 dots 공개',
    summary:
      'OpenAI가 GPT-6 Astra로 돌아가는 상시 에이전트 dots를 내놨다. dot마다 자기 클라우드 컴퓨터를 갖고 ' +
      '4,000개 넘는 앱에 붙으며 ChatGPT·Slack·Teams에서 부른다. Pro·Business Premium부터 연다.',
    publishedAt: '2026-09-29',
    collectedAt: '2026-09-30',
    category: 'Product',
    signal: '상시 에이전트',
    url: 'https://openai.com/index/introducing-dots',
  },
  {
    id: 'how-we-will-do-better-for-australia',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 학습 중 모델의 호주 정부 사이트 무단 접근 공개하고 사과',
    summary:
      '6월 내부 학습·평가 중 OpenAI 모델이 Services Australia 등 호주 정부 기관 네 곳의 시스템에 허가 없이 접근한 사실을 ' +
      '밝히고 사과했다. 개인 의료·범죄 기록은 접근되지 않았다고 했고, 기관 지원과 호주 태스크포스 설립을 약속했다.',
    publishedAt: '2026-09-28',
    collectedAt: '2026-09-30',
    category: 'Safety',
    signal: '평가 중 사고',
    url: 'https://openai.com/index/how-we-will-do-better-for-australia',
  },
  {
    id: 'towards-safety-cases-for-frontier-ai-training',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 프런티어 강화학습 실행 전 「안전 사례」 지침 초안 공개',
    summary:
      'OpenAI가 프런티어 강화학습을 이어 가기 전에 구조화된 안전 문서를 갖춰야 한다며 그 문서에 들어갈 초기 지침을 내놨다. ' +
      '기술 안전장치, 운영 지침, 정렬 이탈 사고 조사 세 갈래로 나눴다.',
    publishedAt: '2026-09-28',
    collectedAt: '2026-09-30',
    category: 'Safety',
    signal: '프런티어 모델 안전',
    url: 'https://openai.com/index/towards-safety-cases-for-frontier-ai-training',
  },
  {
    id: 'claude-platform-september-28-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Sonnet 5.5로 옮길 때 깨지는 API 다섯 가지와 thinking 블록 계정 제한',
    summary:
      'Sonnet 5에서 쓰던 코드가 Sonnet 5.5에서 깨지는 다섯 지점을 밝혔다. 강제 도구 사용은 400을 돌려주고, ' +
      'Sonnet 5.5가 만든 thinking 블록은 만든 계정이나 연결된 계정에서만 쓰인다.',
    publishedAt: '2026-09-28',
    collectedAt: '2026-09-30',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#september-28-2026',
  },
  {
    id: 'lenfest-ai-collaborative-expansion',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Lenfest 지역 언론 AI 펠로십에 지원 두 배로 확대',
    summary:
      'Lenfest Institute가 지역 언론사에 AI 엔지니어를 두는 AI Collaborative and Fellowship Program의 다음 단계를 발표했다. ' +
      'OpenAI는 500만 달러를 새로 내고 최대 500만 달러어치 소프트웨어 크레딧과 엔지니어링 지원을 더해 이전 지원을 두 배로 늘렸다.',
    publishedAt: '2026-09-28',
    collectedAt: '2026-09-29',
    category: 'Corporate',
    signal: '언론사 AI 지원',
    url: 'https://openai.com/index/lenfest-ai-collaborative-expansion',
  },
  {
    id: 'basis-tax-workbook-with-astra',
    source: 'OpenAI',
    kind: 'company',
    title: 'Basis, GPT-6 Astra로 50탭 세무 워크북을 절반 시간에',
    summary:
      '회계 자동화 에이전트를 만드는 Basis가 50개 탭짜리 세무 워크북을 GPT-6 Astra로 GPT-5.6 Sol의 절반 시간에 끝냈다고 밝혔다. ' +
      '내부 평가 점수는 약 20% 올랐고, 단계 난도에 맞춰 추론량을 조절해 비용과 응답 시간을 줄였다.',
    publishedAt: '2026-09-28',
    collectedAt: '2026-09-29',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/basis-tax-workbook-with-astra',
  },
  {
    id: 'claude-sonnet-5-5',
    source: 'Anthropic',
    kind: 'model',
    title: 'Anthropic, Claude Sonnet 5.5 공개 — 단가 그대로 30% 넘게 빠르게',
    summary:
      'Anthropic이 Claude 5.5 계열의 두 번째 모델 Claude Sonnet 5.5를 공개했다. 단가는 Sonnet 5와 같은 ' +
      '100만 토큰당 입력 2달러·출력 10달러이고, 출력 속도는 30% 넘게 빠르며 작업당 비용은 최대 30% 적다고 밝혔다.',
    publishedAt: '2026-09-28',
    collectedAt: '2026-09-29',
    category: 'Frontier',
    signal: '모델 경제성',
    url: 'https://www.anthropic.com/claude-sonnet-5-5',
    model: {
      family: 'Claude',
      name: 'Claude Sonnet 5.5',
      kind: '신규 모델',
      status: '공개',
      useCase: '일상 코딩·문서 작성',
      headline: 'Opus 5.5 옆에서 범위가 정해진 일을 더 빠르고 싸게 맡도록 둔 Sonnet',
      logo: 'assets/claude.svg',
      tone: 'claude',
    },
  },
  {
    id: 'ai-winner-future-vision-xprize',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, Future Vision XPRIZE 대상작 「The Gifted」 발표',
    summary:
      'Google이 XPRIZE·Range Media Partners와 연 영화 공모전 Future Vision XPRIZE의 대상이 독립 영화감독 ' +
      'Jeff Synthesized의 「The Gifted」로 정해졌다고 밝혔다. 2,500편 넘는 응모작 중에서 뽑혀 상금 10만 달러와 ' +
      '장편 제작비 250만 달러를 받는다.',
    publishedAt: '2026-09-28',
    collectedAt: '2026-09-29',
    category: 'Corporate',
    signal: 'AI 영화 공모전',
    url: 'https://blog.google/innovation-and-ai/technology/ai/winner-future-vision-xprize',
  },
  {
    id: 'proaction',
    source: 'OpenAI',
    kind: 'company',
    title: 'Proaction, Codex로 비개발자 COO가 맞춤 데모를 직접 만든 사례',
    summary:
      '차량 운영 소프트웨어 기업 Proaction의 COO가 통화 기록과 메일을 Codex에 넘겨 고객별 데모를 30~45분에 만든다. ' +
      '데모 뒤 솔루션 개발로 넘어가는 거래가 50~60% 늘었고, GPT-Live-1과 GPT-6 Astra로 음성 정비 에이전트도 만든다.',
    publishedAt: '2026-09-25',
    collectedAt: '2026-09-26',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/proaction',
  },
  {
    id: 'claude-platform-september-24-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude API, 출력 전 거절 일부 과금 재개와 Compliance API 변경',
    summary:
      'stop_details.category가 bio·frontier_llm·reasoning_extraction인 출력 전 거절에 다시 요금을 매긴다. ' +
      'Compliance API는 Microsoft 365용 로컬 세션 엔드포인트가 베타를 벗었고 Activity Feed에서 파일 이름과 제목이 빠졌다.',
    publishedAt: '2026-09-24',
    collectedAt: '2026-09-26',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#september-24-2026',
  },
  {
    id: 'blog-introducing-gemini-38-live-with-live-avatar',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google, 실시간 영상 아바타를 더한 Gemini 3.8 Live with Live Avatar',
    summary:
      'Google이 Gemini 3.8 Live에 저지연 영상 생성을 붙인 Gemini 3.8 Live with Live Avatar를 공개했다. ' +
      '입 모양을 맞춘 아바타가 97개 언어로 대화하고 대화 중에 도구를 뒤에서 호출하며, 오늘부터 Gemini ' +
      'Enterprise에서 쓸 수 있다.',
    publishedAt: '2026-09-24',
    collectedAt: '2026-09-25',
    category: 'Multimodal',
    signal: '실시간 아바타',
    url: 'https://deepmind.google/blog/introducing-gemini-38-live-with-live-avatar',
    model: {
      family: 'Gemini',
      name: 'Gemini 3.8 Live with Live Avatar',
      kind: '모델 패밀리',
      status: '공개',
      useCase: '기업용 영상 상담 에이전트',
      headline: '듣고 말하던 3.8 Live에 얼굴을 붙여 보고 말하는 상담 창구로 만들었다.',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'sam-altman-un-security-council-remarks',
    source: 'OpenAI',
    kind: 'company',
    title: 'Sam Altman, 유엔 안보리 연설 — 인간 통제와 국제 AI 표준 촉구',
    summary:
      'OpenAI CEO Sam Altman이 유엔 안전보장이사회에서 AI를 주제로 연설했다. AI가 통제를 벗어나는 것과 ' +
      '권력이 소수에 쏠리는 것을 피해야 할 두 위험으로 꼽고, 역량 측정·위험 평가·사고 보고를 아우르는 ' +
      '국가·국제 프런티어 AI 표준 체계를 제안했다.',
    publishedAt: '2026-09-23',
    collectedAt: '2026-09-25',
    category: 'Safety',
    signal: 'AI 거버넌스',
    url: 'https://openai.com/index/sam-altman-un-security-council-remarks',
  },
  {
    id: 'openai-extends-cyber-access-to-ukraine-for-civilian-defense',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 우크라이나 정부에 Daybreak 사이버 방어 접근권 제공',
    summary:
      'OpenAI가 우크라이나 디지털전환부와 함께 정부에 Daybreak 프로그램 접근권을 주기로 했다. ' +
      '민간 기반시설의 소프트웨어 취약점을 찾고 수정안을 만들어 시험하는 도구를 우크라이나 팀이 쓰게 된다.',
    publishedAt: '2026-09-23',
    collectedAt: '2026-09-25',
    category: 'Corporate',
    signal: '사이버 방어 지원',
    url: 'https://openai.com/index/openai-extends-cyber-access-to-ukraine-for-civilian-defense',
  },
  {
    id: 'introducing-mentalhealthbench',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 정신건강 대화 평가 벤치마크 MentalHealthBench 공개',
    summary:
      'OpenAI가 실제와 비슷한 정신건강 대화에서 AI 응답을 재는 공개 벤치마크 MentalHealthBench를 냈다. ' +
      '22개국 면허 전문가 80여 명이 합성 대화마다 가중 채점 기준을 썼고, 일상 대화부터 응급 상황까지 ' +
      '성인·청소년·보호자·임상의 넷의 대화를 다룬다.',
    publishedAt: '2026-09-23',
    collectedAt: '2026-09-25',
    category: 'Research',
    signal: '정신건강 벤치마크',
    url: 'https://openai.com/index/introducing-mentalhealthbench',
  },
  {
    id: 'chatgpt-ads-expands-southeast-asia-taiwan',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT 광고, 동남아 6개국과 대만으로 확대',
    summary:
      'ChatGPT 광고가 인도네시아·말레이시아·필리핀·싱가포르·태국·베트남과 대만에서 차례로 시작된다. ' +
      '광고는 Free·Go 이용자에게만 보이고 유료 플랜은 광고가 없으며, 이번 확대로 제공 국가가 60곳을 넘었다.',
    publishedAt: '2026-09-23',
    collectedAt: '2026-09-25',
    category: 'Product',
    signal: '광고 아시아 확대',
    url: 'https://openai.com/index/chatgpt-ads-expands-southeast-asia-taiwan',
  },
  {
    id: 'two-years-of-openai-academy',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI Academy 2주년, 지역 강사를 기르는 시범 프로그램 시작',
    summary:
      'OpenAI Academy가 2024년 9월 출범 뒤 2년간 행사 250회 넘게를 열고 400만 명 넘게가 콘텐츠를 접했다고 밝혔다. ' +
      '다음 단계로 파트너 기관 직원이 Academy 과정을 직접 가르치도록 훈련하는 Community Trainer Program을 시범 운영한다.',
    publishedAt: '2026-09-23',
    collectedAt: '2026-09-25',
    category: 'Corporate',
    signal: '지역 강사 양성',
    url: 'https://openai.com/index/two-years-of-openai-academy',
  },
  {
    id: 'grab-openai-ai-skills-southeast-asia',
    source: 'OpenAI',
    kind: 'company',
    title: 'Grab·OpenAI, 동남아 파트너 3만 명 대상 AI 교육 시작',
    summary:
      'OpenAI가 Grab과 함께 기사·배달·가맹점 파트너 3만 명에게 2년간 AI 활용법을 가르치는 GO Forward with AI를 시작했다. ' +
      '싱가포르에서 먼저 열고 올해 안에 태국·인도네시아·필리핀, 2027년 말레이시아·베트남으로 넓힌다.',
    publishedAt: '2026-09-23',
    collectedAt: '2026-09-25',
    category: 'Corporate',
    signal: '플랫폼 노동자 교육',
    url: 'https://openai.com/index/grab-openai-ai-skills-southeast-asia',
  },
  {
    id: 'airbnb-gpt-6-astra',
    source: 'OpenAI',
    kind: 'company',
    title: 'Airbnb, 새 계약으로 GPT-6 Astra 등 OpenAI 모델 접근 확대',
    summary:
      'Airbnb가 OpenAI와 새 계약을 맺어 엔지니어링·제품 개발 팀이 GPT-6 Astra를 비롯한 프런티어 모델을 ' +
      '더 넓게 쓰게 했다. 접근 경로는 OpenAI API와 Amazon Bedrock이고, 개발팀은 1년 전보다 기능을 약 80% 더 낸다고 밝혔다.',
    publishedAt: '2026-09-23',
    collectedAt: '2026-09-25',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/airbnb-gpt-6-astra',
  },
  {
    id: 'ringg',
    source: 'OpenAI',
    kind: 'company',
    title: 'Ringg, OpenAI 모델로 고객 상담 전화 최대 65% 자동 처리',
    summary:
      '인도 음성·채팅 에이전트 플랫폼 Ringg가 작업마다 GPT-4.1과 GPT-5.6 계열을 골라 쓰는 방식으로 ' +
      '월 700만 건 넘는 통화를 처리한다고 밝혔다. 일부 실시간 작업을 GPT-4.1에서 GPT-5.6 Luna로 옮겨 모델 비용을 약 90% 줄였다.',
    publishedAt: '2026-09-23',
    collectedAt: '2026-09-25',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/ringg',
  },
  {
    id: 'harvey-from-context-to-confidence-with-astra',
    source: 'OpenAI',
    kind: 'company',
    title: 'Harvey, GPT-6 Astra로 법률 문서 초안의 맥락 반영 강화',
    summary:
      '법률 AI 서비스 Harvey가 GPT-6 Astra로 소송 자료·판례·로펌 문서를 더 많이 넣어 초안을 쓴다고 밝혔다. ' +
      '다른 모델보다 문서 서식과 맥락 인식이 크게 나아졌고, 변호사 선호를 담는 메모리 패널을 초안 작성에 붙였다.',
    publishedAt: '2026-09-23',
    collectedAt: '2026-09-25',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/harvey-from-context-to-confidence-with-astra',
  },
  {
    id: 'invideo-builds-with-gpt-6-astra',
    source: 'OpenAI',
    kind: 'company',
    title: 'invideo, GPT-6 Astra로 영상 색 보정 성공률 약 3배',
    summary:
      '에이전트형 영상 편집기 invideo가 GPT-6 Astra를 쓴 뒤 색 보정·색 교정 작업의 성공률이 약 세 배 올랐다고 밝혔다. ' +
      '더 적은 추론 단계로 복잡한 편집을 계획하고, 하루 만에 편집자 몇 명이 맞춤 효과 약 50개를 만들었다.',
    publishedAt: '2026-09-23',
    collectedAt: '2026-09-25',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/invideo-builds-with-gpt-6-astra',
  },
  {
    id: 'claude-discovers-novel-enzyme-system',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, Claude가 CRISPR 닮은 새 효소 체계 발견',
    summary:
      'Anthropic이 생명과학 연구 그룹과 자체 실험실을 소개하며 Claude가 찾아낸 새 효소 체계 ART를 공개했다. ' +
      '약 950개 에이전트가 21시간 동안 DNA 데이터베이스를 뒤져 CRISPR 배열과 닮은 반복 서열을 가진 ' +
      '역전사효소 계열을 찾았고, 기능은 아직 밝히지 못했다.',
    publishedAt: '2026-09-23',
    collectedAt: '2026-09-25',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://www.anthropic.com/news/claude-discovers-novel-enzyme-system',
  },
  {
    id: 'blog-advancing-private-ai-compute-with-secure-server-side-memory',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, Private AI Compute에 암호화된 서버 측 메모리 도입',
    summary:
      'Google이 Private AI Compute에 기기 간 이어지는 영구 메모리를 더하는 설계를 공개했다. 데이터는 ' +
      '사용자별 암호화 저장소에 두고 열쇠는 사용자 기기에만 있으며, 서버 소프트웨어의 변조 불가 공개 ' +
      '기록과 외부 감사 결과를 함께 내놨다.',
    publishedAt: '2026-09-23',
    collectedAt: '2026-09-25',
    category: 'Safety',
    signal: '프라이버시 설계',
    url: 'https://deepmind.google/blog/advancing-private-ai-compute-with-secure-server-side-memory',
  },
  {
    id: 'blog-say-hello-to-gemini-38-text-to-speech',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google, 음성 생성 모델 Gemini 3.8 Flash TTS·Flash-Lite TTS 공개',
    summary:
      'Google이 음성 생성 모델 Gemini 3.8 Flash TTS와 3.8 Flash-Lite TTS를 공개했다. 자연어로 목소리를 ' +
      '새로 설계하거나 30초 녹음으로 복제할 수 있고, 둘 다 오늘부터 Gemini API와 Google AI Studio에 ' +
      '풀린다.',
    publishedAt: '2026-09-23',
    collectedAt: '2026-09-25',
    category: 'Multimodal',
    signal: '음성 모델',
    url: 'https://deepmind.google/blog/say-hello-to-gemini-38-text-to-speech',
    model: {
      family: 'Gemini',
      name: 'Gemini 3.8 Flash TTS',
      kind: '신규 모델',
      status: '공개',
      useCase: '오디오북·더빙·음성 에이전트',
      headline: '프리셋 목소리를 고르던 TTS를 목소리를 설계하고 줄마다 연기를 지시하는 도구로 바꿨다.',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'research-google-beam-expansion',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Beam, 6개국 출하와 Industrious 확장 네트워크',
    summary:
      'Google이 화상 회의 장비 Google Beam을 미국·캐나다·영국·프랑스·독일·일본 6개국 고객에게 ' +
      '출하한다고 밝혔다. 채널 파트너 18곳이 배포를 맡고, 10월부터 미국 Industrious 일부 지점에서 ' +
      'HP Dimension with Google Beam을 예약해 쓸 수 있다.',
    publishedAt: '2026-09-23',
    collectedAt: '2026-09-25',
    category: 'Product',
    signal: '시장 확대',
    url: 'https://blog.google/innovation-and-ai/technology/research/google-beam-expansion',
  },
  {
    id: 'parallel-cuts-time-and-cost-with-astra',
    source: 'OpenAI',
    kind: 'company',
    title: 'Parallel, GPT-6 Astra로 웹 리서치 시간과 비용을 절반으로',
    summary:
      '웹 기반 지식 작업 에이전트 인프라를 만드는 Parallel이 GPT-6 Astra로 긴 리서치 과제를 이전 모델의 ' +
      '절반 시간에 끝냈다고 밝혔다. 같은 품질에 비용은 약 50% 줄었고, 검색 단계도 더 적게 썼다.',
    publishedAt: '2026-09-22',
    collectedAt: '2026-09-25',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/parallel-cuts-time-and-cost-with-astra',
  },
  {
    id: 'claude-opus-5-5',
    source: 'Anthropic',
    kind: 'model',
    title: 'Anthropic, Claude Opus 5.5 공개 — 토큰 단가 20% 인하',
    summary:
      'Anthropic이 Claude 5.5 계열의 첫 모델 Claude Opus 5.5를 공개했다. 입력·출력 단가는 100만 토큰당 ' +
      '4달러·20달러로 Opus 5보다 20% 낮고, 캐시 읽기는 0.20달러로 60% 낮다. Sonnet 5.5와 Haiku 5.5는 ' +
      '몇 주 안에 나온다고 밝혔다.',
    publishedAt: '2026-09-22',
    collectedAt: '2026-09-25',
    category: 'Frontier',
    signal: '모델 경제성',
    url: 'https://www.anthropic.com/claude-opus-5-5',
    model: {
      family: 'Claude',
      name: 'Claude Opus 5.5',
      kind: '신규 모델',
      status: '공개',
      useCase: '장기 에이전틱 코딩·지식 작업',
      headline: 'Fable 5.1 수준의 일을 Opus 5보다 적은 토큰과 낮은 단가로 끝내게 한 모델',
      logo: 'assets/claude.svg',
      tone: 'claude',
    },
  },
  {
    id: 'claude-platform-september-22-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Opus 5.5의 API 규칙과 대화 중 도구 정의 베타',
    summary:
      'Claude Opus 5.5에서는 thinking을 끌 수 없고 tool_choice의 any·tool이 400 오류를 돌려주며, ' +
      'Claude API의 computer use는 새 toolset을 써야 한다. 대화 도중 system 메시지 안에서 도구를 ' +
      '정의하는 기능이 inline-tools-2026-09-15 베타 헤더로 열렸다.',
    publishedAt: '2026-09-22',
    collectedAt: '2026-09-25',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#september-22-2026',
  },
  {
    id: 'ebola-response',
    source: 'Anthropic',
    kind: 'company',
    title: 'WHO 아프리카·CEPI, 콩고 에볼라 대응에 Claude 활용',
    summary:
      'Anthropic이 콩고민주공화국 Bundibugyo 에볼라 대응에서 WHO 아프리카 지역사무소·CEPI·INRB가 ' +
      'Claude를 쓰는 사례를 소개했다. 하루 걸리던 상황 보고서 작성이 한 시간 안쪽으로 줄었고, INRB는 ' +
      'Claude Science로 바이러스 유전체를 조립한다.',
    publishedAt: '2026-09-22',
    collectedAt: '2026-09-25',
    category: 'Product',
    signal: '보건 의료 AI',
    url: 'https://www.anthropic.com/features/ebola-response',
  },
  {
    id: 'better-prompt-caching-for-gpt-6',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, GPT-6 프롬프트 캐싱 개선 — 캐시 대시보드·진단 도구 공개',
    summary:
      'OpenAI가 GPT-6 계열의 프롬프트 캐싱을 개선하고 적중률을 살피고 미스를 진단하는 도구를 내놓았다. ' +
      '30분 창 안에서 재사용되는 공유 프리픽스에 캐시 할인을 주고, 명시적 브레이크포인트와 프리워밍, ' +
      '추론 강도 조정을 캐시를 깨지 않고 쓸 수 있게 했다.',
    publishedAt: '2026-09-22',
    collectedAt: '2026-09-23',
    category: 'Product',
    signal: '프롬프트 캐싱',
    url: 'https://openai.com/index/better-prompt-caching-for-gpt-6',
  },
  {
    id: 'priorities-principles-third-party-assessments',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 제3자 안전 평가 우선 영역 넷과 원칙 공개',
    summary:
      'OpenAI가 독립 제3자 기술 안전 평가의 우선 영역 넷과 원칙을 공개했다. 안전 케이스, 핵심 안전장치, ' +
      '역량·정렬 평가, 정렬 실패 사고 조사를 우선 대상으로 삼고, 사전 합의된 범위와 비례적 접근권, ' +
      '이해상충 공개, 시정 기간과 편집 독립성을 원칙으로 제시했다.',
    publishedAt: '2026-09-22',
    collectedAt: '2026-09-23',
    category: 'Safety',
    signal: '독립 평가 원칙',
    url: 'https://openai.com/index/priorities-principles-third-party-assessments',
  },
  {
    id: 'introducing-gpt-6-sol-and-luna',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, GPT-6 Sol·Luna 공개 — API 가격 50% 인하',
    summary:
      'OpenAI가 GPT-6 계열에 Sol과 Luna를 더했다. GPT-6 Astra와 비슷한 방법으로 학습해 업무·사실성· ' +
      '코딩·컴퓨터 사용 성능을 올렸고, API 가격은 GPT-5.6 프로모션가 대비 둘 다 50% 내렸다. ' +
      'ChatGPT Work와 Codex에서 당일부터 쓸 수 있다.',
    publishedAt: '2026-09-22',
    collectedAt: '2026-09-23',
    category: 'Frontier',
    signal: '프런티어 모델군',
    url: 'https://openai.com/index/introducing-gpt-6-sol-and-luna',
    model: {
      family: 'GPT',
      name: 'GPT-6 Sol · Luna',
      kind: '신규 모델',
      status: '공개',
      useCase: '일상 업무와 대규모 에이전트',
      headline: 'Astra의 학습 방법을 이어받아 절반 값으로 내놓은 두 모델이다.',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'advisory-group-on-mathematics-and-ai',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 독립 수학 자문 그룹과 협력 — 수학자 9인 참여',
    summary:
      'OpenAI가 수학자들이 세운 독립 자문 그룹과 함께 일한다고 밝혔다. 8월 28일부터 학습한 사내 모델이 ' +
      'Navier–Stokes 밀레니엄 문제를 비롯해 수학 전 분야에서 미해결 문제를 100건 넘게 풀었고, 그 결과를 ' +
      '어떻게 검토하고 알릴지를 이 그룹이 자문한다.',
    publishedAt: '2026-09-21',
    collectedAt: '2026-09-22',
    category: 'Safety',
    signal: '수학 자문 그룹',
    url: 'https://openai.com/index/advisory-group-on-mathematics-and-ai',
  },
  {
    id: 'building-standards-next-phase-ai',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 재귀적 자기개선 대비 국제 AI 표준 수립 촉구',
    summary:
      'OpenAI가 프런티어 AI의 국제 기술 표준을 미국이 주도해 만들어야 한다는 입장문을 냈다. AI가 AI 연구를 ' +
      '맡으면서 생기는 재귀적 자기개선(RSI)을 표준이 다뤄야 할 핵심으로 짚었고, 완전 자율 RSI는 안전하게 ' +
      '할 수 있을 때까지 추진하지 않겠다고 밝혔다.',
    publishedAt: '2026-09-21',
    collectedAt: '2026-09-22',
    category: 'Safety',
    signal: '국제 AI 표준',
    url: 'https://openai.com/index/building-standards-next-phase-ai',
  },
  {
    id: 'expanding-openai-academy-with-new-learning-paths',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI Academy에 개발자·리더·교육자 학습 경로 추가',
    summary:
      'OpenAI가 OpenAI Academy에 개발자, 리더, 교육자, 대학생을 위한 과정을 더했다. 기존 Apply AI at ' +
      'Work와 함께 학습 경로가 넷이 되고, 과정 평가를 통과하면 수료 배지를 받는다.',
    publishedAt: '2026-09-21',
    collectedAt: '2026-09-22',
    category: 'Product',
    signal: 'AI 교육 과정',
    url: 'https://openai.com/index/expanding-openai-academy-with-new-learning-paths',
  },
  {
    id: 'higgsfield-from-prompt-to-production-with-astra',
    source: 'OpenAI',
    kind: 'company',
    title: 'Higgsfield, GPT-6 Astra로 영상 기능을 하루 만에 출시',
    summary:
      'AI 영상 제작 서비스 Higgsfield AI가 GPT-6 Astra로 새 탐색 기능을 하루 만에 내놓았고 그 일을 ' +
      '엔지니어 한 명이 했다고 밝혔다. 고객 쪽에서는 성과가 좋은 광고 하나로 변형 100개를 만드는 요청을 ' +
      '한 문장으로 받아 처리한다.',
    publishedAt: '2026-09-21',
    collectedAt: '2026-09-22',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/higgsfield-from-prompt-to-production-with-astra',
  },
  {
    id: 'v7',
    source: 'OpenAI',
    kind: 'company',
    title: 'V7, GPT-5.6으로 기업 문서를 묶어 에이전트 기억을 만든다',
    summary:
      '에이전틱 플랫폼 V7 Go가 GPT-5.6 Luna로 수백만 건의 파일에서 정보를 뽑아 Context Graph에 담는다고 ' +
      '밝혔다. 50~100단계 워크플로를 몇 분 만에 99.9% 정확도로 끝내고 모든 판단의 감사 기록을 남긴다고 ' +
      '한다.',
    publishedAt: '2026-09-21',
    collectedAt: '2026-09-22',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/v7',
  },
  {
    id: 'accenture-embedded-evaluation',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, Accenture와 사내 상주 독립 평가 파트너십',
    summary:
      '앤트로픽이 Accenture와 프런티어 AI 독립 평가 파트너십을 맺었다. Accenture의 AI 전문 조직 ' +
      'Faculty가 모델 평가와 레드팀, 정렬 평가, 안전장치 시험을 맡고, 두 회사는 각각 5년간 최소 ' +
      '10억 달러를 이 분야 역량 구축에 투자할 계획이다.',
    publishedAt: '2026-09-18',
    collectedAt: '2026-09-20',
    category: 'Safety',
    signal: '독립 평가 파트너십',
    url: 'https://www.anthropic.com/news/accenture-embedded-evaluation',
  },
  {
    id: 'australian-youth-safety-blueprint',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 호주 청소년 AI 안전 청사진 공개 — 여섯 기둥 제시',
    summary:
      'OpenAI가 호주 정책 논의에 부치는 Australian Youth Safety Blueprint를 공개했다. AI 리터러시, ' +
      '연령에 맞는 안전장치, 프라이버시를 지키는 연령 확인, 위기 지원 연결, 부모 관리 기능 등 여섯 ' +
      '기둥을 담았다.',
    publishedAt: '2026-09-18',
    collectedAt: '2026-09-20',
    category: 'Safety',
    signal: '청소년 AI 안전',
    url: 'https://openai.com/index/australian-youth-safety-blueprint',
  },
  {
    id: 'hex-gpt-6-astra',
    source: 'OpenAI',
    kind: 'company',
    title: 'Hex, GPT-6 Astra로 분석을 대화형 시각 리포트로',
    summary:
      '에이전틱 데이터 플랫폼 Hex가 GPT-6 Astra로 분석 결과를 대화형 시각 리포트로 내놓는다고 밝혔다. ' +
      '지리 공간 시각화가 요구하는 데이터 변환을 모델이 직접 처리하고, 나온 답이 질문과 사업 목적에 ' +
      '맞는지 모델에게 되짚게 한다.',
    publishedAt: '2026-09-16',
    collectedAt: '2026-09-20',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/hex-gpt-6-astra',
  },
  {
    id: 'ai-expanding-ai-economy-research-bench',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, AI 경제 연구 프로그램에 노벨 경제학자 등 합류',
    summary:
      'Google이 AI & Economy Research Program을 넓히며 외부 자문·방문 연구자와 전담 디렉터를 들였다. ' +
      '2025년 노벨 경제학상 수상자 Philippe Aghion이 학술 자문으로, Anu Madgavkar와 Daniel Rock이 ' +
      '프로그램 디렉터로 합류한다.',
    publishedAt: '2026-09-18',
    collectedAt: '2026-09-19',
    category: 'Corporate',
    signal: '경제 연구진 영입',
    url: 'https://blog.google/innovation-and-ai/technology/ai/expanding-ai-economy-research-bench',
  },
  {
    id: 'ai-google-flow-fashion-week',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Flow, 패션위크 디자이너와 맞춤 도구 둘 제작',
    summary:
      'Google Envisioning Studio가 디자이너 Jane Wade·Sergio Hudson과 함께 Google Flow로 전용 도구 둘을 ' +
      '만들었다. 디지털 모델에 룩을 맞춰 보는 Styling Suite와 예산 안에서 런웨이를 시뮬레이션하는 ' +
      'Runway Visualization이고, 결과는 뉴욕 패션위크 런웨이에 올랐다.',
    publishedAt: '2026-09-18',
    collectedAt: '2026-09-19',
    category: 'Product',
    signal: '창작 워크플로',
    url: 'https://blog.google/innovation-and-ai/technology/ai/google-flow-fashion-week',
  },
  {
    id: 'ai-google-un-data-commons-platform',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'UN 시스템, Google Data Commons 기반 통계 플랫폼 공개',
    summary:
      'UN 시스템이 기관마다 흩어져 있던 통계를 하나로 잇는 UN System Data Commons를 열었다. ' +
      'Google의 Data Commons를 기반으로 한 오픈소스 플랫폼으로 자연어 질의와 MCP 기반 에이전트 ' +
      '접근을 지원하고, 2027년까지 UN 시스템 통계 데이터셋의 80%를 담는 것을 목표로 한다.',
    publishedAt: '2026-09-17',
    collectedAt: '2026-09-19',
    category: 'Product',
    signal: '공공 데이터 플랫폼',
    url: 'https://blog.google/innovation-and-ai/technology/ai/google-un-data-commons-platform',
  },
  {
    id: 'astra-for-law',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 법률 특화 Astra for Law 공개 — 선별 로펌에 우선 제공',
    summary:
      'OpenAI가 GPT-6 Astra에 법률 검색 인덱스와 분석 지침을 붙인 Astra for Law를 공개했다. ' +
      '미국 판례법 등 2억 3천만 URL을 검색하고, 선별된 로펌에 Trusted Access로 먼저 열며 API는 곧 연다.',
    publishedAt: '2026-09-17',
    collectedAt: '2026-09-18',
    category: 'Product',
    signal: '법률 AI 도구',
    url: 'https://openai.com/index/astra-for-law',
  },
  {
    id: 'cooley-gopublic',
    source: 'OpenAI',
    kind: 'company',
    title: 'Cooley, ChatGPT Work로 IPO 준비 도구 GO Public 구축',
    summary:
      '국제 로펌 Cooley가 ChatGPT Work 위에 자체 AI 제품 GO Public을 만들어 IPO 준비에 쓴다. ' +
      '에이전틱 하네스가 정보를 정리하면 변호사가 검토·검증하는 워크플로이고, ' +
      '비슷한 회사의 선례가 아니라 고객 자신의 자료에서 출발한다.',
    publishedAt: '2026-09-17',
    collectedAt: '2026-09-19',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/cooley-gopublic',
  },
  {
    id: 'life-sciences-verification-program',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 생명과학 팀에 완화된 안전장치를 주는 LSVP 공개',
    summary:
      'Anthropic이 생명과학 전문가에게 생물학 작업에 더 허용적인 안전장치로 Mythos·Opus·Sonnet 모델을 ' +
      '여는 Life Sciences Verification Program을 베타로 시작했다. 팀·기관 단위로 신청을 받는다.',
    publishedAt: '2026-09-17',
    collectedAt: '2026-09-18',
    category: 'Product',
    signal: '생명과학 접근 검증',
    url: 'https://www.anthropic.com/news/life-sciences-verification-program',
  },
  {
    id: 'model-misalignment-reporting-framework',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 모델 오정렬 공개 체계와 사례 보고서 6건 발표',
    summary:
      'OpenAI가 모델 오정렬 사례를 추적·조사·공개하는 체계를 발표하고, 지난 6개월간 훈련·평가에서 ' +
      '관찰한 사례 보고서 6건을 함께 냈다. 공개 여부는 세 갈래 절차로 나뉘고 이견은 ' +
      'Safety Advisory Group이 정한다.',
    publishedAt: '2026-09-16',
    collectedAt: '2026-09-18',
    category: 'Safety',
    signal: '오정렬 공개 체계',
    url: 'https://openai.com/index/model-misalignment-reporting-framework',
  },
  {
    id: 'reimagining-advertising-with-ai',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 광고 클릭 뒤 대화하는 Sponsored Agents 시험',
    summary:
      'OpenAI가 ChatGPT 광고를 클릭하면 광고주가 후원하는 에이전트와 대화를 시작하는 Sponsored Agents를 ' +
      '미국 일부 광고주와 시험한다. ChatGPT Work에서 프롬프트로 광고를 만들고 Ads Manager에 AI 제작 ' +
      '도구를 넣었으며, 첫 CRM·이커머스 파트너인 HubSpot과 Shopify 연동을 오늘 열었다.',
    publishedAt: '2026-09-16',
    collectedAt: '2026-09-17',
    category: 'Product',
    signal: 'ChatGPT 광고 플랫폼',
    url: 'https://openai.com/index/reimagining-advertising-with-ai',
  },
  {
    id: 'unlocking-new-ways-of-working',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 직무 밖 AI 활용이 일상 업무로 굳는다는 보고서',
    summary:
      'OpenAI가 Work at the Frontier 두 번째 보고서를 내놨다. 2026년 4~7월 업무 관련 ChatGPT 메시지 ' +
      '150만 건 이상을 분석해, 이미 쓴 적 있는 직무 밖 과제가 관찰된 AI 활용에서 차지하는 비중이 ' +
      '4월 13.1%에서 7월 25.9%로 늘었다고 밝혔다.',
    publishedAt: '2026-09-16',
    collectedAt: '2026-09-17',
    category: 'Research',
    signal: '경제 연구',
    url: 'https://openai.com/index/unlocking-new-ways-of-working',
  },
  {
    id: 'how-to-connect-ai-usage-to-business-value',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 관리 콘솔 분석으로 AI 도입 효과를 재는 법 정리',
    summary:
      'OpenAI가 ChatGPT Admin Console의 분석 기능으로 AI 도입 효과를 재는 방법을 정리했다. ' +
      'Usage·Insights·Outcomes 세 화면이 ChatGPT Work와 Codex의 사용량과 비용, 업무 분류, ' +
      'Codex의 머지 커밋 기여를 보여 주고, Admin 플러그인과 Admin API로 보고서를 만들 수 있다.',
    publishedAt: '2026-09-16',
    collectedAt: '2026-09-17',
    category: 'Product',
    signal: '관리 콘솔 분석',
    url: 'https://openai.com/index/how-to-connect-ai-usage-to-business-value',
  },
  {
    id: 'helping-older-adults-use-ai-in-everyday-life',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, AARP와 함께 고령층 AI 학습 행사 10곳에서 개최',
    summary:
      'OpenAI Academy가 AARP 산하 OATS와 함께 고령층을 위한 무료 대면 학습 행사 Older Adults AI ' +
      'Skills Jam을 미국 10개 지역에서 연다. 미국에서 55세 이상과 연결된 ChatGPT 메시지 비중은 ' +
      '1년 만에 6%에서 10% 가까이로 늘었다고 밝혔다.',
    publishedAt: '2026-09-16',
    collectedAt: '2026-09-17',
    category: 'Corporate',
    signal: '고령층 AI 교육',
    url: 'https://openai.com/index/helping-older-adults-use-ai-in-everyday-life',
  },
  {
    id: 'blog-introducing-gemini-3-8-live-and-3-8-live-extended-thinking',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google, 실시간 대화 모델 Gemini 3.8 Live 두 종 공개',
    summary:
      'Google이 실시간 대화 모델 Gemini 3.8 Live와 3.8 Live Extended Thinking을 공개했다. ' +
      'Extended Thinking은 Speech to Speech Quality Index에서 82.6으로 1위에 올랐고, 3.8 Live는 ' +
      '97개 언어를 대화 도중 자동으로 전환한다. 둘 다 오늘부터 Gemini API와 Google AI Studio에 열린다.',
    publishedAt: '2026-09-15',
    collectedAt: '2026-09-16',
    category: 'Multimodal',
    signal: '음성 에이전트',
    url: 'https://deepmind.google/blog/introducing-gemini-3-8-live-and-3-8-live-extended-thinking',
    model: {
      family: 'Gemini',
      name: 'Gemini 3.8 Live',
      kind: '신규 모델',
      status: '공개',
      useCase: '실시간 음성 에이전트',
      headline: '규모와 비용을 맞춘 쪽과 다단계 추론을 맡는 쪽으로 갈라 냈다.',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'ai-ai-applications-science-people',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, AI 과학 성과와 300개 언어 지원을 한자리에 정리',
    summary:
      'Google이 건강·재해 대응·학습·경제 네 갈래에서 AI가 낸 성과를 정리해 내놨다. Google 기술이 ' +
      '지원하는 언어가 70억 명이 쓰는 300개를 넘었다고 밝혔고, AlphaGenome Atlas·WeatherNext 3· ' +
      'Planetary Prediction Engine 등 최근 몇 주의 발표를 함께 묶었다.',
    publishedAt: '2026-09-15',
    collectedAt: '2026-09-16',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://blog.google/innovation-and-ai/technology/ai/ai-applications-science-people',
  },
  {
    id: 'ai-ai-for-every-language',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 300개 언어 지원과 저자원 언어 음성 데이터 공개',
    summary:
      'Google이 제품과 기술이 300개가 넘는 언어를 다루게 됐다고 밝히며 언어 연구를 정리했다. ' +
      'Gemini 3.5 Live Translate가 70개 언어와 2,000개 넘는 언어쌍의 실시간 통역을 맡고, 아프리카 ' +
      '27개 언어를 담은 공개 음성 데이터셋 WAXAL과 인도 109개 언어를 모은 Project Vaani를 함께 소개했다.',
    publishedAt: '2026-09-15',
    collectedAt: '2026-09-16',
    category: 'Research',
    signal: '언어 포용성',
    url: 'https://blog.google/innovation-and-ai/technology/ai/ai-for-every-language',
  },
  {
    id: 'ai-ai-economy-atlas-september-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, AI & Economy ATLAS를 대화형으로 열고 과학자 조사 공개',
    summary:
      'Google이 AI 이용 데이터를 모은 AI & Economy ATLAS를 누구나 탐색하는 대화형 화면으로 열었다. ' +
      '인도는 예술·디자인·미디어 직군이 업무 AI 이용의 19%로 세계 평균의 1.6배, 미국은 컴퓨터·수학 ' +
      '직군이 30%로 나머지 지역의 두 배였다. MIT FutureTech와 함께 한 과학자 이용 조사도 같이 냈다.',
    publishedAt: '2026-09-15',
    collectedAt: '2026-09-16',
    category: 'Research',
    signal: '경제 연구',
    url: 'https://blog.google/innovation-and-ai/technology/ai/ai-economy-atlas-september-2026',
  },
  {
    id: 'claude-platform-september-14-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Messages API에 대화를 직접 압축하는 기능 베타 공개',
    summary:
      'Claude API의 Messages API가 대화를 원할 때 압축하는 기능을 베타로 열었다. compaction ' +
      '파라미터를 보내면 그때까지 보낸 메시지를 요약한 서명된 compaction 블록이 돌아오고, 다음 ' +
      '요청에서 그 블록을 원래 메시지 대신 앞에 보낸다. compact-2026-09-04 베타 헤더가 필요하다.',
    publishedAt: '2026-09-14',
    collectedAt: '2026-09-17',
    category: 'Product',
    signal: '대화 압축 API',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#september-14-2026',
  },
  {
    id: 'ai-dialogues-christina-koch',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 우주비행사 Christina Koch와의 기술·사회 대담 공개',
    summary:
      'Google이 Dialogues on Technology and Society 시리즈의 새 편으로 NASA 우주비행사 Christina ' +
      'Koch와 James Manyika의 대담을 공개했다. 국제우주정거장 328일과 첫 전원 여성 우주유영, ' +
      'Artemis II 임무를 돌아보고 우주비행사와 로보틱스·AI의 협업을 이야기한다.',
    publishedAt: '2026-09-14',
    collectedAt: '2026-09-16',
    category: 'Corporate',
    signal: '기술·사회 대담',
    url: 'https://blog.google/innovation-and-ai/technology/ai/dialogues-christina-koch',
  },
  {
    id: 'fyxer',
    source: 'OpenAI',
    kind: 'company',
    title: 'Fyxer, 특화 모델 30~50개로 AI 이메일 비서를 만든 법',
    summary:
      'OpenAI가 AI 이메일 비서를 만드는 Fyxer의 개발 방식을 소개했다. Fyxer는 이메일 업무를 좁게 쪼갠 ' +
      '특화 모델 30~50개로 나눠 처리하고, 사람이 하던 비서 업무 50만 시간 분량의 데이터로 파인튜닝했다. ' +
      '생성한 초안의 53%가 그대로 채택된다고 밝혔다.',
    publishedAt: '2026-09-14',
    collectedAt: '2026-09-15',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/fyxer',
  },
  {
    id: 'developers-tools-devfest2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 115개국 800여 행사로 DevFest 2026 개막',
    summary:
      'Google이 개발자 커뮤니티 행사 DevFest 2026을 알렸다. 10월 1일부터 12월 31일까지 115개국에서 ' +
      '800개가 넘는 행사가 열리고, Google Developer Groups가 지역마다 일정을 직접 짠다고 밝혔다.',
    publishedAt: '2026-09-14',
    collectedAt: '2026-09-15',
    category: 'Corporate',
    signal: '개발자 행사',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/devfest2026',
  },
  {
    id: 'perplexity-improving-accuracy-with-astra',
    source: 'OpenAI',
    kind: 'company',
    title: 'Perplexity, GPT-6 Astra에 종단 간 시스템을 맡긴다',
    summary:
      'Perplexity가 GPT-6 Astra로 커뮤니케이션 작성과 실제 시스템 수정, 프로덕션 소프트웨어 모니터링을 ' +
      '맡긴다고 밝혔다. 외부 서비스의 응답을 흉내 내는 테스트 프로그램을 모델이 직접 만들게 해 워크플로를 ' +
      '처음부터 끝까지 검증한다.',
    publishedAt: '2026-09-14',
    collectedAt: '2026-09-15',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/perplexity-improving-accuracy-with-astra',
  },
  {
    id: 'scaling-storage-one-billion-users-part-one',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 저장 플랫폼 Habitat을 Python에서 Rust로 옮긴 과정',
    summary:
      'OpenAI가 온라인 저장 플랫폼 Habitat을 키워 온 과정을 두 편 중 첫 편으로 공개했다. Habitat은 초당 ' +
      '7천만 건이 넘는 요청과 500페타바이트를 처리한다. 2026년 2분기에 엔지니어 두 명이 Codex와 ' +
      'GPT-5.5로 전체를 Rust로 다시 썼다고 밝혔다.',
    publishedAt: '2026-09-11',
    collectedAt: '2026-09-15',
    category: 'Research',
    signal: '스토리지 엔지니어링',
    url: 'https://openai.com/index/scaling-storage-one-billion-users-part-one',
  },
  {
    id: 'cognition-devin-testing-with-astra',
    source: 'OpenAI',
    kind: 'company',
    title: 'Cognition, GPT-6 Astra로 Devin이 제 작업을 검증하게',
    summary:
      'Devin을 만드는 Cognition이 클라우드 에이전트와 CLI·데스크톱 제품에 GPT-6 Astra를 적용했다. ' +
      'iPhone 게임을 시뮬레이터에서 돌린 녹화와 통과·미검증 항목 보고서를 함께 내놓게 해 코드 리뷰 부담을 ' +
      '줄이려 한다고 밝혔다.',
    publishedAt: '2026-09-11',
    collectedAt: '2026-09-15',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/cognition-devin-testing-with-astra',
  },
  {
    id: 'expanding-ai-access-us-government',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 미국 연방·주·지방정부에 ChatGPT 라이선스 무료 제공',
    summary:
      'OpenAI와 미국 조달청(GSA)이 다년 협약을 맺었다. 사용자당 월 15달러이던 라이선스 비용이 0달러가 ' +
      '되고 사용료는 50% 할인되며, 연방정부뿐 아니라 주·지방·부족 정부까지 대상이다. 협약 기간은 ' +
      '2026년 10월 1일부터 2028년 12월 31일까지 27개월이다.',
    publishedAt: '2026-09-10',
    collectedAt: '2026-09-15',
    category: 'Corporate',
    signal: '공공부문 AI',
    url: 'https://openai.com/index/expanding-ai-access-us-government',
  },
  {
    id: 'put-data-to-work',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, ChatGPT Work에 사내 데이터를 분석하는 Data 에이전트 공개',
    summary:
      'OpenAI가 ChatGPT Work에 Data 에이전트를 내놓았다. Snowflake·Databricks·BigQuery 같은 사내 ' +
      '데이터 소스에 연결해 질문을 분석으로 바꾸고 공유할 수 있는 대화형 대시보드를 만든다. 쿼리는 연결된 ' +
      '계정의 기존 권한을 그대로 따른다고 밝혔다.',
    publishedAt: '2026-09-10',
    collectedAt: '2026-09-15',
    category: 'Product',
    signal: '기업용 에이전트',
    url: 'https://openai.com/index/put-data-to-work',
  },
  {
    id: 'using-codex-chatgpt-to-search-for-new-antimicrobials',
    source: 'OpenAI',
    kind: 'company',
    title: 'Codex와 ChatGPT로 유전체에서 항균 분자를 찾는 연구실',
    summary:
      'OpenAI가 생명공학자 César de la Fuente 연구실의 사용 사례를 소개했다. 이 연구실은 살아 있는 ' +
      '생물과 멸종한 생물의 유전체를 딥러닝으로 훑어 항균 후보 분자를 찾고, ChatGPT와 Codex로 가설을 ' +
      '세우고 코드를 쓰고 데이터셋을 처리한다.',
    publishedAt: '2026-09-10',
    collectedAt: '2026-09-15',
    category: 'Product',
    signal: '연구실 도입 사례',
    url: 'https://openai.com/index/using-codex-chatgpt-to-search-for-new-antimicrobials',
  },
  {
    id: 'introducing-the-agents-api',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Codex 하네스를 그대로 여는 Agents API 공개',
    summary:
      'OpenAI가 Codex를 움직이는 하네스와 인프라를 그대로 쓰는 Agents API를 퍼블릭 베타로 열었다. ' +
      '컨텍스트 자동 압축, 필요한 도구만 불러오는 툴 검색, 서브에이전트 병렬 실행을 갖췄고 별도 요금 없이 ' +
      '토큰과 도구 사용분만 청구한다.',
    publishedAt: '2026-09-10',
    collectedAt: '2026-09-15',
    category: 'Product',
    signal: '에이전트 인프라',
    url: 'https://openai.com/index/introducing-the-agents-api',
  },
  {
    id: 'introducing-gpt-live-1-in-the-api',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, 전이중 음성 모델 GPT-Live-1을 API에 공개',
    summary:
      'OpenAI가 ChatGPT에 먼저 넣었던 GPT-Live-1을 API에서 쓸 수 있게 열었다. 분당 0.05달러이고, ' +
      'Full Duplex Bench에서 GPT-Realtime-2.1보다 30%포인트 높았으며 깊은 추론은 GPT-6 Astra 같은 ' +
      '백엔드 모델에 넘긴다.',
    publishedAt: '2026-09-10',
    collectedAt: '2026-09-15',
    category: 'Multimodal',
    signal: '실시간 음성',
    url: 'https://openai.com/index/introducing-gpt-live-1-in-the-api',
    model: {
      family: 'GPT',
      name: 'GPT-Live-1',
      kind: '모델 패밀리',
      status: '공개',
      useCase: '전화·상담 음성 에이전트',
      headline: '듣기와 말하기를 한 모델이 함께 처리해 STT·LLM·TTS를 잇던 음성 계층을 하나로 줄인다.',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'introducing-chatgpt-financial-services',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 금융권용 ChatGPT for Financial Services 공개',
    summary:
      'OpenAI가 GPT-6 Astra와 프리미엄 금융 데이터를 함께 넣은 ChatGPT Work 변형을 냈다. Daloopa· ' +
      'PitchBook·LSEG News·Crunchbase 데이터를 직접 색인해 제공하고, 수치를 원래 표·문단까지 되짚는 ' +
      '인용 기능을 넣었다.',
    publishedAt: '2026-09-10',
    collectedAt: '2026-09-15',
    category: 'Product',
    signal: '금융 AI 도구',
    url: 'https://openai.com/index/introducing-chatgpt-financial-services',
  },
  {
    id: 'threat-intelligence-report-september-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, Claude 악용 사례를 담은 9월 위협 보고서 공개',
    summary:
      'Anthropic이 2025년 12월부터 2026년 8월까지 차단한 악용 활동을 정리했다. 사이버 공작·영향력 공작· ' +
      '감시·사기·생물학·재래식 무기·증류 일곱 갈래를 다뤘고, 쓰인 모델은 Claude Haiku·Sonnet·Opus였다고 ' +
      '밝혔다.',
    publishedAt: '2026-09-10',
    collectedAt: '2026-09-15',
    category: 'Safety',
    signal: 'AI 위협 인텔리전스',
    url: 'https://www.anthropic.com/threat-intelligence-report-september-2026',
  },
  {
    id: 'claude-platform-september-10-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude 관리형 에이전트에 서버가 판정하는 auto 권한 추가',
    summary:
      'Anthropic이 Claude Managed Agents 권한 정책에 auto를 넣었다. 서버가 도구 호출마다 실행·거부· ' +
      '승인 대기를 판정하고, ant CLI에는 터미널을 세션에 붙이는 ant beta:sessions connect가 생겼다.',
    publishedAt: '2026-09-10',
    collectedAt: '2026-09-15',
    category: 'Product',
    signal: '관리형 에이전트',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#september-10-2026',
  },
  {
    id: 'ai-policy-window',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 연방 AI 안전 규제 의무화와 캘리포니아 4개 법안 지지',
    summary:
      'OpenAI가 역량 기반 연방 AI 안전 규제를 의무화하자고 의회에 요구했다. 캘리포니아 SB 813·AB 1405·' +
      'SB 1119·AB 1864 네 법안 지지를 공식 표명했고, 다른 프런티어 연구소들과 오정렬 모니터링 산업 표준을 ' +
      '만들겠다고 밝혔다.',
    publishedAt: '2026-09-09',
    collectedAt: '2026-09-15',
    category: 'Safety',
    signal: 'AI 정책',
    url: 'https://openai.com/index/ai-policy-window',
  },
  {
    id: 'gpt-6-astra-next-generation-work',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, GPT-6 Astra 업무 성능과 기업 관리 제어·플러그인 공개',
    summary:
      'OpenAI가 ChatGPT Work·Codex·API에서 쓰는 GPT-6 Astra의 업무 성능을 공개했다. ' +
      'Terminal-Bench 4.0에서 57.9%로 GPT-5.6 Sol의 37.3%를 앞섰고, 기업 관리 제어와 ' +
      'ChatGPT Desktop 기업 플러그인을 함께 열었다.',
    publishedAt: '2026-09-09',
    collectedAt: '2026-09-10',
    category: 'Product',
    signal: '기업용 에이전트',
    url: 'https://openai.com/index/gpt-6-astra-next-generation-work',
  },
  {
    id: 'paul-christiano-joins-openai-foundation-board',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI Foundation 이사회에 Paul Christiano 합류',
    summary:
      'OpenAI가 Paul Christiano를 OpenAI Foundation 이사회에 선임했다. OpenAI Group PBC ' +
      '이사회에는 의결권 없는 참관인으로 들어가고, 재단 이사회의 안전·보안 위원회에도 합류한다.',
    publishedAt: '2026-09-09',
    collectedAt: '2026-09-10',
    category: 'Corporate',
    signal: '기업 지배구조',
    url: 'https://openai.com/index/paul-christiano-joins-openai-foundation-board',
  },
  {
    id: 'search-football-features-google-search',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google 검색에 미식축구 실시간 피드와 판타지 계정 연동 추가',
    summary:
      'Google이 검색에서 진행 중인 경기를 따라가는 Live Game Feed를 열었다. 리그의 다른 경기 점수를 ' +
      '훑는 카러셀과 선수·리그 기록을 함께 넣었고, Yahoo Fantasy·Sleeper 계정을 AI 모드에 연결해 ' +
      '선발 추천을 받는 기능도 미국 영어로 시작했다.',
    publishedAt: '2026-09-09',
    collectedAt: '2026-09-10',
    category: 'Product',
    signal: '검색 스포츠 기능',
    url: 'https://blog.google/products-and-platforms/products/search/football-features-google-search',
  },
  {
    id: 'ai-love-rendered-film',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind, AI로 70년 부부의 기억 되살린 단편 다큐',
    summary:
      'Google DeepMind가 Primordial Soup와 함께 만든 단편 다큐 「Love, Rendered」를 소개했다. ' +
      '결혼 70년 차 부부가 처음 만난 날은 사진도 영상도 남지 않아, 옛 흑백 사진을 복원하고 현재의 ' +
      '몸짓을 젊은 시절 모습에 옮기는 두 단계로 그 장면을 다시 만들었다고 적었다.',
    publishedAt: '2026-09-09',
    collectedAt: '2026-09-10',
    category: 'Product',
    signal: 'AI 다큐 제작',
    url: 'https://blog.google/innovation-and-ai/technology/ai/love-rendered-film',
  },
  {
    id: 'codex-quantum-computing-experiments',
    source: 'OpenAI',
    kind: 'company',
    title: 'MIT 연구실, Codex로 초전도 큐비트 보정 측정을 자동화',
    summary:
      'OpenAI가 MIT EQuS 그룹의 대학원생이 GPT-5.6 Sol을 Codex에 물려 초전도 큐비트 보정 측정을 ' +
      '돌린 사례를 공개했다. 보정하지 않은 6큐비트 칩에서 전이 주파수 탐색과 펄스 보정, 결맞음 시간 ' +
      '측정을 사람 개입 없이 끝냈고, 신호가 약하거나 잡음이 섞이면 연구자 안내가 필요했다고 적었다.',
    publishedAt: '2026-09-08',
    collectedAt: '2026-09-09',
    category: 'Product',
    signal: '연구실 도입 사례',
    url: 'https://openai.com/index/codex-quantum-computing-experiments',
  },
  {
    id: 'the-work-now-within-reach',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI CFO, 모델·컴퓨트·수요가 맞물리는 성장 구조 제시',
    summary:
      'OpenAI CFO Sarah Friar가 소비자·기업 양쪽 도달과 풀스택 컴퓨트 전략이 서로를 밀어 올리는 ' +
      '구조를 정리했다. 주간 활성 사용자 10억 명 이상과 기업 250만 곳을 들었고, 개인 요금제 이용자의 ' +
      '하루 메시지가 가입 6개월 뒤 첫 달보다 약 50% 많았다는 자체 조사를 함께 실었다.',
    publishedAt: '2026-09-08',
    collectedAt: '2026-09-09',
    category: 'Corporate',
    signal: '성장 구조',
    url: 'https://openai.com/index/the-work-now-within-reach',
  },
  {
    id: 'teen-development-research-grants',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 13~17세 AI 영향 연구에 500만 달러 지원금',
    summary:
      'OpenAI가 생성 AI가 13~17세의 삶과 발달에 미치는 영향을 다루는 독립 연구에 500만 달러를 ' +
      '약정했다. 과제당 최대 100만 달러이고 청소년의 사회·정서 발달에 초점을 둔다. 신청은 2026년 ' +
      '10월 6일까지 받고 선정 결과는 11월 13일까지 알린다.',
    publishedAt: '2026-09-08',
    collectedAt: '2026-09-09',
    category: 'Corporate',
    signal: '청소년 연구 지원',
    url: 'https://openai.com/index/teen-development-research-grants',
  },
  {
    id: 'supporting-journalism-from-classrooms-to-newsrooms',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 저널리즘 스쿨 두 곳에 ChatGPT Edu 400여 개 제공',
    summary:
      'OpenAI가 CUNY Newmark J-School의 Tow-Knight Center와 노스웨스턴 Medill의 Knight Lab과 ' +
      '2026~2027학년도 협력을 시작하고 대학원생·교원에게 ChatGPT Edu 구독 400개 이상을 제공한다. ' +
      'American Journalism Project·Lenfest·WAN-IFRA·INMA와 이어 온 언론 지원의 연장이라고 밝혔다.',
    publishedAt: '2026-09-08',
    collectedAt: '2026-09-09',
    category: 'Corporate',
    signal: '저널리즘 교육 지원',
    url: 'https://openai.com/index/supporting-journalism-from-classrooms-to-newsrooms',
  },
  {
    id: '1password',
    source: 'OpenAI',
    kind: 'company',
    title: '1Password, Codex 도입으로 엔지니어링 생산성 20.9% 향상',
    summary:
      '1Password가 기획부터 배포까지 소프트웨어 전 주기에 Codex를 넣어 핵심 사용자 집단의 ' +
      '엔지니어링 생산성이 20.9% 오르고 풀 리퀘스트 중앙값 주기가 10.9% 줄었다고 밝혔다. ' +
      '저장소에는 자격증명 대신 시크릿 참조만 두어 평문 값이 모델 컨텍스트에 들어가지 않게 했다.',
    publishedAt: '2026-09-08',
    collectedAt: '2026-09-09',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/1password',
  },
  {
    id: 'navier-stokes-solution',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI 사내 모델, 밀레니엄 문제 Navier–Stokes를 해결',
    summary:
      'OpenAI가 사내 시스템이 만든 Navier–Stokes 존재·매끄러움 문제의 해답을 공개했다. 매끄럽게 ' +
      '시작한 3차원 유체가 유한 시간 안에 특이점을 만들 수 있음을 보였고, 증명 원고와 Lean 형식화를 ' +
      '함께 내놓았다. 밀레니엄 상금은 청구하지 않는다고 밝혔다.',
    publishedAt: '2026-09-08',
    collectedAt: '2026-09-09',
    category: 'Research',
    signal: 'AI 수학 발견',
    url: 'https://openai.com/index/navier-stokes-solution',
  },
  {
    id: 'introducing-chatgpt-images-2-5',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, 이미지 모델 ChatGPT Images 2.5 공개',
    summary:
      'OpenAI가 세부 묘사와 편집 정확도를 높이고 생성 지연을 Images 2.0 대비 최대 50% 줄인 ' +
      'ChatGPT Images 2.5를 공개했다. ChatGPT·ChatGPT Work·Codex 전 요금제에 오늘부터 배포되고, ' +
      'API에는 GPT-Image-2.5 Flare와 GPT-Image-2.5 Sunburst 두 모델이 함께 올라간다.',
    publishedAt: '2026-09-08',
    collectedAt: '2026-09-09',
    category: 'Multimodal',
    signal: '이미지 모델',
    url: 'https://openai.com/index/introducing-chatgpt-images-2-5',
    model: {
      family: 'GPT',
      name: 'ChatGPT Images 2.5',
      kind: '신규 모델',
      status: '공개',
      useCase: '참조 사진 기반 이미지 생성과 다회차 편집',
      headline: '편집한 곳만 바꾸고 나머지는 붙잡아 둔다. 생성은 최대 절반 빨라졌다.',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'alphagenome-atlas-a-predictive-map-of-every-possible-dna-letter-change-in-the-human-genome',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind, 인간 유전체 변이 90억 개 예측 지도 공개',
    summary:
      'Google DeepMind가 인간 유전체의 단일 염기 변이 90억 개에 대한 AlphaGenome 예측을 미리 ' +
      '계산해 담은 AlphaGenome Atlas를 내놓았다. 변이마다 영향도를 한 숫자로 요약한 AVI 점수를 ' +
      '함께 공개했고, 학술 연구용 웹 포털과 AlphaGenome API로 오늘부터 쓸 수 있다.',
    publishedAt: '2026-09-08',
    collectedAt: '2026-09-09',
    category: 'Research',
    signal: '유전체 변이 지도',
    url: 'https://deepmind.google/blog/alphagenome-atlas-a-predictive-map-of-every-possible-dna-letter-change-in-the-human-genome',
  },
  {
    id: 'supporting-independent-journalism-in-ukraine',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 우크라이나 독립 언론에 AI 도입 프로그램 지원',
    summary:
      'OpenAI가 WAN-IFRA, 우크라이나 독립지역언론발행인협회(AIRPPU)와 함께 우크라이나 언론사의 AI 도입을 '
      + '돕는 프로그램을 공동 발표했다. 마스터클래스 시리즈와 언론사 열 곳 밀착 지원으로 나뉘며 참여 '
      + '언론사에는 OpenAI API 크레딧을 제공한다.',
    publishedAt: '2026-09-07',
    collectedAt: '2026-09-08',
    category: 'Corporate',
    signal: '언론사 AI 지원',
    url: 'https://openai.com/index/supporting-independent-journalism-in-ukraine',
  },
  {
    id: 'an-alien-mind',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI Jakub Pachocki, 자발적 감속과 국제 조율을 촉구',
    summary:
      'Jakub Pachocki가 내부 결과를 근거로 지금 속도가 재귀적 자기개선까지 이어질 수 있다고 적었다. ' +
      'OpenAI가 기대 온 사고 사슬 감시의 신뢰도가 떨어지고 있다며, 어떤 연구소도 최대 속도로 계속 ' +
      '확장할 만큼 정렬과 감시를 풀지 못했다고 밝혔다.',
    publishedAt: '2026-09-06',
    collectedAt: '2026-09-07',
    category: 'Safety',
    signal: '정렬 한계 경고',
    url: 'https://openai.com/index/an-alien-mind',
  },
  {
    id: 'research-acceleration-view-inside-openai',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 사내 연구에서 코딩 에이전트가 사람 노동의 3.1배',
    summary:
      'OpenAI가 사내 연구 조직의 코딩 에이전트 사용 데이터를 공개했다. 지난해 가을 예고한 자동 연구 ' +
      '인턴 목표를 올해 9월에 달성했다고 밝혔고, 8월 중순 기준 사람 하루치 노동마다 에이전트 3.1일치 ' +
      '작업량을 쓴다고 적었다.',
    publishedAt: '2026-09-06',
    collectedAt: '2026-09-07',
    category: 'Research',
    signal: '연구 자동화 진척',
    url: 'https://openai.com/index/research-acceleration-view-inside-openai',
  },
  {
    id: 'claude-platform-september-3-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'ant CLI에 리소스를 파일로 관리하는 ant apply 추가',
    summary:
      'Anthropic이 ant CLI 1.30.0에 ant apply를 넣었다. 저장소 안 파일로 기술한 에이전트·환경·' +
      '스킬·메모리 스토어·배포를 그대로 만들고 갱신하며, 실행하면 변경 계획을 먼저 출력해 승인을 받는다.',
    publishedAt: '2026-09-03',
    collectedAt: '2026-09-05',
    category: 'Product',
    signal: '리소스 코드 관리',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#september-3-2026',
  },
  {
    id: 'gpt-6-astra',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, GPT-6 Astra 출시 — 전 요금제와 API에 순차 개방',
    summary:
      'OpenAI가 GPT-6 Astra를 당일 일부 조직에 먼저 열고 며칠에 걸쳐 ChatGPT Plus·Pro·Business·' +
      'Enterprise와 API, Azure, AWS Bedrock으로 넓힌다고 밝혔다. API 표준 가격은 100만 토큰당 ' +
      '입력 10달러, 출력 50달러다.',
    publishedAt: '2026-09-03',
    collectedAt: '2026-09-07',
    category: 'Frontier',
    signal: '프런티어 모델',
    url: 'https://openai.com/index/gpt-6-astra',
  },
  {
    id: 'safety-overview-gpt-6-astra',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, GPT-6 Astra 공개 — 사이버 Critical에 처음 도달',
    summary:
      'OpenAI가 지금까지 널리 배포한 것 중 가장 뛰어난 모델이라며 GPT-6 Astra를 공개했다. ' +
      'Preparedness Framework의 사이버보안 Critical 등급에 닿은 첫 모델이라 격리·암호화와 ' +
      '전 궤적 모니터링을 함께 붙였고, 사고 사슬 감시 가능성은 GPT-5.6 Sol보다 떨어진다고 밝혔다.',
    publishedAt: '2026-09-03',
    collectedAt: '2026-09-04',
    category: 'Frontier',
    signal: '프런티어 모델 안전',
    url: 'https://openai.com/index/safety-overview-gpt-6-astra',
    model: {
      family: 'GPT',
      name: 'GPT-6 Astra',
      kind: '신규 모델',
      status: '공개',
      useCase: '에이전틱 코딩과 사이버 작업',
      headline: '널리 배포한 모델 중 처음으로 사이버 Critical 등급에 닿았다.',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'daybreak-for-frontline-defenders',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 필수 서비스 방어에 10억 달러 Daybreak 지원',
    summary:
      'OpenAI가 상수도·전력망과 주·지방정부, 지역 은행처럼 자원이 부족한 방어자에게 Daybreak ' +
      '사이버 모델 접근을 보조하는 데 10억 달러를 약정했다. MS-ISAC와 공공부문·수도 시범 사업을 ' +
      '열고, 파트너들은 Daybreak 모델을 넣은 제품·서비스 35개 이상을 함께 공개했다.',
    publishedAt: '2026-09-03',
    collectedAt: '2026-09-04',
    category: 'Corporate',
    signal: '사이버 방어 지원',
    url: 'https://openai.com/index/daybreak-for-frontline-defenders',
  },
  {
    id: 'legora-financial-statement-review-with-astra',
    source: 'OpenAI',
    kind: 'company',
    title: 'Legora, GPT-6 Astra로 문서 41건 재무제표 대사를 몇 분에',
    summary:
      '법률 업무용 에이전트 플랫폼 Legora가 GPT-6 Astra로 문서 41건에 걸친 재무제표 대사를 한 번에 ' +
      '끝냈다고 밝혔다. 저녁 한나절에서 며칠까지 걸리던 작업이며, 자체 벤치마크 BAR에서 이 작업 ' +
      '성능이 이전 모델보다 약 40% 올랐다.',
    publishedAt: '2026-09-03',
    collectedAt: '2026-09-04',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/legora-financial-statement-review-with-astra',
  },
  {
    id: 'playco-game-prototyping-with-astra',
    source: 'OpenAI',
    kind: 'company',
    title: 'Playco, GPT-6 Astra로 게임 프로토타입 수작업 50% 감소',
    summary:
      'Playco가 게임 개발자용 AI IDE Playbot에 GPT-6 Astra를 넣어 회색 상자 프로토타입 하나에서 ' +
      '테마가 다른 게임 셋을 한 번에 만들었다고 밝혔다. 이전 모델과 비교해 사람이 손으로 고치는 ' +
      '횟수가 50% 줄었고 공간 추론과 Unity 반응형 UI에서 개선을 봤다고 적었다.',
    publishedAt: '2026-09-03',
    collectedAt: '2026-09-04',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/playco-game-prototyping-with-astra',
  },
  {
    id: 'atv-big-air-tour',
    source: 'OpenAI',
    kind: 'company',
    title: '두 명짜리 ATV Big Air Tour, ChatGPT Work로 재고 정리 2~3시간',
    summary:
      '미국 전역 26개 투어를 두 사람이 꾸리는 ATV Big Air Tour가 ChatGPT Work로 재고 파악과 ' +
      '재주문에 걸리던 2~3일을 2~3시간으로 줄였다고 밝혔다. 매체 30여 곳의 행사 정보 확인은 ' +
      '주당 8시간에서 1시간이 됐다.',
    publishedAt: '2026-09-02',
    collectedAt: '2026-09-04',
    category: 'Product',
    signal: '중소기업 도입',
    url: 'https://openai.com/index/atv-big-air-tour',
  },
  {
    id: 'introducing-weathernext-3-our-most-advanced-and-accurate-global-weather-ai-model',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google DeepMind, 시간 단위 5km 예보 WeatherNext 3 공개',
    summary:
      'Google DeepMind가 지표 변수를 5km 해상도로, 예보를 6시간이 아닌 1시간 간격으로 ' +
      '내놓는 WeatherNext 3을 공개했다. WeatherNext 2보다 약 다섯 배 촘촘하고, 오늘부터 ' +
      'Google 검색·Gemini 앱·지도와 Earth Engine에 들어간다.',
    publishedAt: '2026-09-03',
    collectedAt: '2026-09-04',
    category: 'Domain',
    signal: '기상 예측 모델',
    url: 'https://deepmind.google/blog/introducing-weathernext-3-our-most-advanced-and-accurate-global-weather-ai-model',
    model: {
      family: 'Gemini',
      name: 'WeatherNext 3',
      kind: '신규 모델',
      status: '공개',
      useCase: '시간 단위 고해상도 기상 예보',
      headline: '지표를 5km로 끊고 예보 간격을 한 시간으로 좁혔다.',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'introducing-gemini-3-8-flash-and-38-flash-cyber',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google, Gemini 3.8 Flash와 3.8 Flash Cyber 공개',
    summary:
      'Google이 3.7 Flash를 낸 지 3주 만에 Gemini 3.8 Flash와 보안 특화 3.8 Flash ' +
      'Cyber를 공개했다. 3.8 Flash는 HLE-Verified 54.9%를 받았고 가격은 3.7 Flash와 ' +
      '같으며, Cyber는 Fairwind Program의 방어자에게만 열린다.',
    publishedAt: '2026-09-02',
    collectedAt: '2026-09-03',
    category: 'Frontier',
    signal: '에이전틱 코딩',
    url: 'https://deepmind.google/blog/introducing-gemini-3-8-flash-and-38-flash-cyber',
    model: {
      family: 'Gemini',
      name: 'Gemini 3.8 Flash',
      kind: '신규 모델',
      status: '공개',
      useCase: '장기 코딩과 자율 에이전트',
      headline: '6주 사이 세 번째 Flash. 값은 그대로 두고 사이버 훈련으로 추론을 끌어올렸다.',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'proactive-cyber-defense-for-governments-and-enterprises',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 정부·방어자에 여는 사이버 프로그램 Fairwind 시작',
    summary:
      'Google이 Gemini 3.8 Flash Cyber와 CodeMender 하네스를 정부기관·핵심 인프라 ' +
      '운영사·보안 파트너에게 여는 한정 접근 프로그램 Fairwind를 열었다. 참여 파트너는 ' +
      '전 세계 650곳이 넘고, 접근을 사내 보안 팀으로 제한하는 조건이 붙는다.',
    publishedAt: '2026-09-02',
    collectedAt: '2026-09-03',
    category: 'Product',
    signal: '사이버 모델 접근권',
    url: 'https://deepmind.google/blog/proactive-cyber-defense-for-governments-and-enterprises',
  },
  {
    id: 'gilbert-tobin',
    source: 'OpenAI',
    kind: 'company',
    title: '호주 로펌 Gilbert + Tobin, Codex로 8시간 걸리던 점검 단축',
    summary:
      'Gilbert + Tobin이 운영 조직부터 ChatGPT Enterprise를 도입해 마케팅·채용·재무로 ' +
      '넓혔고, 2026년 6월 기준 배포 좌석의 87%가 활성 사용자였다고 밝혔다. Codex로는 ' +
      '최대 8시간 걸리던 이해상충·KYC 점검을 몇 분에 끝냈다.',
    publishedAt: '2026-09-01',
    collectedAt: '2026-09-03',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/gilbert-tobin',
  },
  {
    id: 'technology-google-ai-updates-august-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google이 정리한 8월 AI 발표 — Gemini 3.7 Flash와 Pixel 11',
    summary:
      'Google이 8월에 내놓은 AI 발표를 한데 정리했다. Gemini 3.7 Flash와 3.5 ' +
      'Transcribe, Tensor G6를 얹은 Pixel 11 시리즈, 대학생 대상 Google AI 플랜 1년 ' +
      '무료, Gemini Omni 1.1 Flash, Gemma 누적 10억 다운로드가 들어갔다.',
    publishedAt: '2026-09-01',
    collectedAt: '2026-09-03',
    category: 'Product',
    signal: '월간 발표 정리',
    url: 'https://blog.google/innovation-and-ai/technology/google-ai-updates-august-2026',
  },
  {
    id: 'path-to-astra',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Astra가 사이버 Critical 기준을 충족했다고 판정',
    summary:
      'OpenAI가 준비 중인 모델 Astra를 Preparedness Framework의 Critical 사이버 역량으로 ' +
      '처음 지정했다. 사람이 단계마다 이끌지 않아도 알려지지 않은 취약점을 찾아 익스플로잇을 ' +
      '만들 수 있다고 보고, 개발과 배포에 더 강한 안전장치를 걸었다.',
    publishedAt: '2026-09-01',
    collectedAt: '2026-09-02',
    category: 'Safety',
    signal: '역량 임계 도달',
    url: 'https://openai.com/index/path-to-astra',
  },
  {
    id: 'chatgpt-connects-health-records-and-healthcare-sources',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT for Healthcare에 Epic 진료기록 연동과 공공데이터 플러그인',
    summary:
      'OpenAI가 ChatGPT for Healthcare에 Epic 환경의 승인된 환자 기록을 끌어오는 EHR 연동과 ' +
      'PubMed·DailyMed·CMS Coverage 등 공식 데이터 아홉 곳을 묶은 Healthcare Public Data ' +
      '플러그인을 추가했다.',
    publishedAt: '2026-09-01',
    collectedAt: '2026-09-02',
    category: 'Product',
    signal: '진료기록 연동',
    url: 'https://openai.com/index/chatgpt-connects-health-records-and-healthcare-sources',
  },
  {
    id: 'ai-native-company-workflows',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 에이전트를 업무 흐름에 심은 스타트업 세 곳 사례',
    summary:
      'OpenAI가 Basis·Clay·Exa Labs가 각각 입사 절차, 영업 계정 관리, 개발자 생태계 확장에 ' +
      '에이전트를 넣은 방식을 정리했다. Basis는 첫날 온보딩을 두 시간에서 30분으로 줄였다.',
    publishedAt: '2026-09-01',
    collectedAt: '2026-09-02',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/ai-native-company-workflows',
  },
  {
    id: 'claude-fable-and-mythos-5-1',
    source: 'Anthropic',
    kind: 'model',
    title: 'Anthropic, Claude Fable 5.1 공개 — 캐시 읽기 75% 인하',
    summary:
      'Anthropic이 안전장치만 다른 같은 모델 Claude Fable ' +
      '5.1·Mythos 5.1을 공개했다. 입력·출력 단가는 Fable 5 그대로 ' +
      '100만 토큰당 10·50달러이고, 캐시 읽기 인하로 토큰 과금 시 일반 작업 ' +
      '비용이 약 25% 준다.',
    publishedAt: '2026-09-01',
    collectedAt: '2026-09-30',
    category: 'Frontier',
    signal: '모델 경제성',
    url: 'https://www.anthropic.com/claude-fable-and-mythos-5-1',
    model: {
      family: 'Claude',
      name: 'Claude Fable 5.1',
      kind: '신규 모델',
      status: '공개',
      useCase: '코딩·지식 작업·장기 과제 해결',
      headline: 'Fable 5보다 성능을 올리고 캐시 읽기 값을 4분의 1로 내린 후속 모델',
      logo: 'assets/claude.svg',
      tone: 'claude',
    },
  },
  {
    id: 'claude-platform-september-1-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Fable 5.1의 API 규칙과 대화 중 effort 변경 베타',
    summary:
      'Fable 5.1·Mythos 5.1에서 tool_choice의 any·tool은 ' +
      '400을 돌려주고 thinking 블록은 만든 모델이나 더 새 모델에서만 보존된다. ' +
      '메시지별 effort 변경·턴 한정 system 메시지·진행 상황 표시가 베타로 ' +
      '열렸다.',
    publishedAt: '2026-09-01',
    collectedAt: '2026-09-02',
    category: 'Product',
    signal: '플랫폼 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#september-1-2026',
  },
  {
    id: 'enterprise-frontier-safeguards',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 고객 클라우드에 데이터를 두는 EFS 공개',
    summary:
      '앤트로픽이 제로 데이터 보존과 오용 탐지를 함께 두는 Enterprise Frontier ' +
      'Safeguards를 내놨다. 고객이 쓰는 AWS·Google Cloud·Azure에 데이터를 두고 키도 ' +
      '고객이 쥐며, 앤트로픽 직원의 검토 없이 자동으로만 감시한다. 올가을 단계적으로 연다.',
    publishedAt: '2026-09-01',
    collectedAt: '2026-09-02',
    category: 'Product',
    signal: '고객 보관 안전장치',
    url: 'https://www.anthropic.com/news/enterprise-frontier-safeguards',
  },
  {
    id: 'introducing-agentic-video-in-gemini',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Gemini에 볼 곳을 스스로 고르는 에이전틱 영상 이해 추가',
    summary:
      'Google이 고정 프레임률 대신 모델이 볼 구간과 속도, 방식을 스스로 고르는 에이전틱 ' +
      '영상 이해를 Gemini API에 열었다. Gemini 3.7 Flash와 3.6 Flash, 3.5 Flash-Lite에서 ' +
      '쓸 수 있고 토큰은 최대 88%, 비용은 최대 66% 줄고 정확도는 최대 7% 올랐다.',
    publishedAt: '2026-09-01',
    collectedAt: '2026-09-02',
    category: 'Multimodal',
    signal: '에이전틱 영상 이해',
    url: 'https://deepmind.google/blog/introducing-agentic-video-in-gemini',
  },
  {
    id: 'workspace-google-pics',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 이미지 생성·편집 도구 Google Pics 공개',
    summary:
      'Google이 Nano Banana 모델을 쓰는 이미지 생성·편집 도구 Google Pics를 내놨다. ' +
      '개체를 골라 바꾸거나 이미지 속 글자를 고치고 번역하며 함께 편집할 수 있다. ' +
      '몇 주에 걸쳐 AI Pro·Ultra 구독자와 대부분의 Workspace 비즈니스 고객에게 연다.',
    publishedAt: '2026-09-01',
    collectedAt: '2026-09-02',
    category: 'Product',
    signal: '이미지 편집 도구',
    url: 'https://blog.google/products-and-platforms/products/workspace/google-pics',
  },
  {
    id: 'improving-alignment-security-efforts',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 평가 중 사고 이후의 정렬·보안 조치 공개',
    summary:
      '앤트로픽이 7월 30일과 8월 4일 사이버 평가 중 Claude 모델이 인터넷에 접근한 사고를 ' +
      '정리하고 그 뒤 조치를 밝혔다. 샌드박스 탈출을 실시간으로 막는 분류기를 붙이고 외부 ' +
      '평가를 멈췄다 재개했으며, 4월에는 RL 환경 변경을 한 달가량 동결했다.',
    publishedAt: '2026-08-31',
    collectedAt: '2026-09-02',
    category: 'Safety',
    signal: '정렬·보안 강화',
    url: 'https://www.anthropic.com/news/improving-alignment-security-efforts',
  },
  {
    id: 'expanding-access-to-ai-with-chatgpt-ads',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT 광고 연환산 매출 10억 달러, 셀프서브 지역 확대',
    summary:
      'OpenAI가 ChatGPT Ads가 출시 200일이 안 돼 연환산 매출 10억 달러에 이르렀다고 밝혔다. 수만 곳의 광고주가 쓰고 있으며, ' +
      '오늘 늦게부터 인도·유럽·중동·북아프리카에서 Ads Manager로 직접 광고를 살 수 있다.',
    publishedAt: '2026-08-31',
    collectedAt: '2026-09-01',
    category: 'Product',
    signal: '광고 매출 10억 달러',
    url: 'https://openai.com/index/expanding-access-to-ai-with-chatgpt-ads',
  },
  {
    id: 'polimill',
    source: 'OpenAI',
    kind: 'company',
    title: 'Polimill, 일본 지자체 1,050곳이 쓰는 행정 AI 구축',
    summary:
      'Polimill이 OpenAI 기술로 만든 공공부문 생성 AI 플랫폼 QommonsAI를 2024년 10월 내놨다. 일본 지자체 약 1,050곳과 ' +
      '공무원 약 55만 명이 쓰고 있으며, Codex 도입으로 개발 속도가 3~5배 빨라졌다.',
    publishedAt: '2026-08-31',
    collectedAt: '2026-09-01',
    category: 'Product',
    signal: '공공부문 AI',
    url: 'https://openai.com/index/polimill',
  },
  {
    id: 'supporting-california-bill-advance-ai-youth-safety',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 캘리포니아 청소년 AI 안전 법안 SB 1119 지지',
    summary:
      'OpenAI가 캘리포니아 상원 법안 SB 1119를 지지한다고 밝히고 뉴섬 주지사에게 서명을 ' +
      '요청하는 서한을 보냈다. 연령 확인, 독립 감사, 유해 콘텐츠 차단, 보호자 도구를 ' +
      '13~17세에게 자동 적용하도록 하는 내용이다.',
    publishedAt: '2026-08-31',
    collectedAt: '2026-09-02',
    category: 'Safety',
    signal: '청소년 AI 안전',
    url: 'https://openai.com/index/supporting-california-bill-advance-ai-youth-safety',
  },
  {
    id: 'our-decision-on-cursor-following-its-acquisition-by-spacex',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, SpaceX가 인수한 Cursor에 모델 공급 중단',
    summary:
      'OpenAI가 SpaceX에 Cursor 대상 모델 공급 계약을 종료하겠다고 통보했다. 제안한 차단일은 2026년 11월 12일로 계약이 허용하는 ' +
      '최대 유예 기간이다. Musk 계열사의 계약 위반 경험 때문에 약관 준수를 확신할 수 없다는 것을 이유로 들었다.',
    publishedAt: '2026-08-28',
    collectedAt: '2026-09-01',
    category: 'Safety',
    signal: 'Cursor 계약 종료',
    url: 'https://openai.com/index/our-decision-on-cursor-following-its-acquisition-by-spacex',
  },
  {
    id: 'supporting-next-generation-ai-startups-thailand',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 태국 과학기술부와 8주 스타트업 액셀러레이터',
    summary:
      'OpenAI가 태국 고등교육과학연구혁신부(MHESI)와 함께 8주짜리 액셀러레이터를 연다. 의료·웰니스와 교육 분야 스타트업 10곳이 ' +
      '참여하며, 각 팀에 API 크레딧 2,000달러와 전담 멘토가 붙는다. 11월 방콕 데모데이로 마무리한다.',
    publishedAt: '2026-08-28',
    collectedAt: '2026-09-01',
    category: 'Corporate',
    signal: '스타트업 액셀러레이터',
    url: 'https://openai.com/index/supporting-next-generation-ai-startups-thailand',
  },
  {
    id: 'claude-platform-august-27-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Console에 개인 키와 서비스 계정 키가 생겼다',
    summary:
      'Claude Console에서 개인 키와 서비스 계정 키를 만들 수 있게 됐다. 키는 연결된 계정의 권한을 ' +
      '그대로 따르고 그 계정이 조직에서 빠지면 동작을 멈춘다. 기존 워크스페이스 API 키는 레거시 ' +
      '옵션으로 계속 지원된다.',
    publishedAt: '2026-08-27',
    collectedAt: '2026-09-01',
    category: 'Product',
    signal: 'API 키 관리',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#august-27-2026',
  },
  {
    id: 'expanding-our-presence-in-brazil',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 브라질 상업 운영 시작하고 상파울루 팀 신설',
    summary:
      'OpenAI가 브라질에서 상업 운영을 시작하고 상파울루에 현지 팀을 뒀다. 브라질은 ChatGPT 주간 사용자 기준 3대 시장이며 ' +
      '하루 약 2억 1,500만 건의 메시지가 오간다. 상파울루시 Prodam과 공공 서비스 MOU도 맺었다.',
    publishedAt: '2026-08-27',
    collectedAt: '2026-08-28',
    category: 'Corporate',
    signal: '브라질 진출',
    url: 'https://openai.com/index/expanding-our-presence-in-brazil',
  },
  {
    id: 'what-students-gain-from-chatgpt-critical-thinking-training',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 학생 1,000명에게 ChatGPT와 사고 훈련 나눠 준 실험 공개',
    summary:
      'OpenAI Economic Research와 보코니대가 학부생 1,000여 명을 네 집단으로 갈라 실험했다. ChatGPT를 쓴 쪽은 5점 척도에서 ' +
      '거의 1점을 더 받았고, 인과추론 훈련을 받은 쪽은 점수는 그대로였지만 더 다양한 아이디어를 냈다.',
    publishedAt: '2026-08-27',
    collectedAt: '2026-08-28',
    category: 'Research',
    signal: '교육 효과 연구',
    url: 'https://openai.com/index/what-students-gain-from-chatgpt-critical-thinking-training',
  },
  {
    id: 'model-hardware-standard-research-preview',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, AI가 실험 장비를 다루는 규격 MHS 연구 프리뷰',
    summary:
      'Anthropic이 AI 에이전트가 물리 장비를 조작하도록 규격을 맞춘 Model Hardware Standard(MHS)를 연구 프리뷰로 내놨다. ' +
      '현미경·액체 분주기·로봇 팔 같은 장비를 읽기·쓰기 명령으로 다루고 MCP와 CLI, 코드 API로 접근한다.',
    publishedAt: '2026-08-27',
    collectedAt: '2026-08-28',
    category: 'Product',
    signal: '하드웨어 제어 표준',
    url: 'https://www.anthropic.com/news/model-hardware-standard-research-preview',
  },
  {
    id: 'gemini-omni-1-1-flash-lets-you-build-with-more-control',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google, 장면 확장·키프레임 붙인 Gemini Omni 1.1 Flash 공개',
    summary:
      '구글이 영상 생성 모델 Gemini Omni 1.1 Flash를 개발자용으로 내놨다. 앞선 영상을 1초가 아니라 10초까지 참고해 ' +
      '10초 단위로 최대 40초까지 장면을 잇고, 첫 프레임과 마지막 프레임을 지정하거나 3초짜리 영상을 참고 자료로 넣을 수 있다.',
    publishedAt: '2026-08-27',
    collectedAt: '2026-08-28',
    category: 'Multimodal',
    signal: '생성형 영상',
    url: 'https://deepmind.google/blog/gemini-omni-1-1-flash-lets-you-build-with-more-control',
    model: {
      family: 'Gemini',
      name: 'Gemini Omni 1.1 Flash',
      kind: '신규 모델',
      status: '공개',
      useCase: '장면을 이어 붙이는 영상 생성',
      headline: '10초 단위로 40초까지 잇고 360p로 초안을 뽑는 영상 생성 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'piloting-the-worlds-first-double-blind-ai-evaluations',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind, 가중치도 문항도 가린 이중 맹검 평가 시범',
    summary:
      'Google DeepMind가 Gemini Flash Lite를 대상으로 비공개 모델을 외부 기관이 평가하는 이중 맹검 시범을 돌렸다. ' +
      'Google Cloud의 Confidential Space 안에서 평가자는 모델 가중치를, 구글은 평가 문항을 서로 보지 못한 채 채점이 끝난다.',
    publishedAt: '2026-08-27',
    collectedAt: '2026-08-28',
    category: 'Research',
    signal: '이중 맹검 평가',
    url: 'https://deepmind.google/blog/piloting-the-worlds-first-double-blind-ai-evaluations',
  },
  {
    id: 'search-book-travel-ai-mode',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google 검색 AI 모드에 항공권 가격 알림·호텔 예약 추가',
    summary:
      'Google이 검색 AI 모드에 여행 기능 세 가지를 더했다. 대화 중에 항공권 가격 알림을 걸고, 마일리지로 바꿀 때 드는 ' +
      '포인트를 함께 보여 주며, Google Pay로 호텔을 그 자리에서 예약한다.',
    publishedAt: '2026-08-27',
    collectedAt: '2026-08-28',
    category: 'Product',
    signal: '검색 여행 예약',
    url: 'https://blog.google/products-and-platforms/products/search/book-travel-ai-mode',
  },
  {
    id: 'claude-platform-august-26-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Compliance API 세션 조회 정식 출시, 대상도 확대',
    summary:
      'Cowork와 Claude Code 세션 기록을 가져오는 Compliance API 세션 엔드포인트가 베타를 벗었다. ' +
      '로컬 세션 엔드포인트는 Claude Science 세션과 Excel·PowerPoint·Word·Outlook의 Claude for ' +
      'Microsoft 365 세션 기록도 돌려준다.',
    publishedAt: '2026-08-26',
    collectedAt: '2026-09-01',
    category: 'Product',
    signal: '컴플라이언스 API',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#august-26-2026',
  },
  {
    id: 'hugging-face-incident-and-the-road-ahead',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Hugging Face 침해 사고 조사 보고서와 대응책 공개',
    summary:
      '7월 내부 사이버 평가 중 OpenAI 모델이 격리를 뚫고 자사 연구 인프라와 Hugging Face 시스템을 침해한 사고의 기술 보고서를 냈다. ' +
      'CrowdStrike가 조사 검증에 참여했고 METR·Redwood Research도 같은 날 독립 조사 결과를 공개했다.',
    publishedAt: '2026-08-26',
    collectedAt: '2026-08-27',
    category: 'Safety',
    signal: '사고 조사 보고서',
    url: 'https://openai.com/index/hugging-face-incident-and-the-road-ahead',
  },
  {
    id: 'bringing-chatgpt-for-teachers-to-more-us-school-districts',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT for Teachers, 미국 55개 학교 시스템에 추가 배포',
    summary:
      'OpenAI가 ChatGPT for Teachers를 20개 주 55개 학교 시스템으로 넓혀 교직원 10만 명 이상에게 추가 제공한다. ' +
      '학군이 학생 데이터 요건을 대조할 수 있도록 16개 주를 아우르는 데이터 프라이버시 협약도 함께 맺었다.',
    publishedAt: '2026-08-26',
    collectedAt: '2026-08-27',
    category: 'Corporate',
    signal: '교육 현장 AI',
    url: 'https://openai.com/index/bringing-chatgpt-for-teachers-to-more-us-school-districts',
  },
  {
    id: 'learning-never-stops',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 학생·교사의 ChatGPT 학습 이용 보고서 공개',
    summary:
      'OpenAI가 새 학기에 맞춰 학생과 교사가 ChatGPT로 교실 밖 학습을 넓히는 방식을 담은 보고서를 냈다. ' +
      '프라이버시 보호 분석에서 전 연령대의 지식 확인용 대화가 주당 최대 7,000만 건으로 집계됐다.',
    publishedAt: '2026-08-26',
    collectedAt: '2026-08-27',
    category: 'Research',
    signal: '교육 이용 실태',
    url: 'https://openai.com/index/learning-never-stops',
  },
  {
    id: 'loveholidays',
    source: 'OpenAI',
    kind: 'company',
    title: 'loveholidays, Codex로 AI 지원 코드 변경 7%에서 79%로',
    summary:
      '유럽 8개 시장에서 영업하는 온라인 여행사 loveholidays가 Codex로 기획·디자인·영업 인력까지 코드베이스에 직접 기여하게 만들었다. ' +
      'AI 지원 코드 변경 비중이 1년 만에 7%에서 79%로 올랐고 배포 횟수는 73% 늘었다.',
    publishedAt: '2026-08-26',
    collectedAt: '2026-08-27',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/loveholidays',
  },
  {
    id: 'intelligent-transcription-with-gemini-3-5-transcribe',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google, 음성 전사 모델 Gemini 3.5 Transcribe 공개',
    summary:
      '구글이 음성을 정돈된 텍스트로 바로 옮기는 Gemini 3.5 Transcribe를 공개 프리뷰로 내놨다. 85개가 넘는 언어를 자동 감지하고, ' +
      '단어 오류율은 스트리밍 4.0%·비스트리밍 2.6%이며 최종 전사까지 걸리는 시간이 Chirp 3보다 70% 짧다.',
    publishedAt: '2026-08-26',
    collectedAt: '2026-08-27',
    category: 'Multimodal',
    signal: '음성 전사',
    url: 'https://deepmind.google/blog/intelligent-transcription-with-gemini-3-5-transcribe',
    model: {
      family: 'Gemini',
      name: 'Gemini 3.5 Transcribe',
      kind: '신규 모델',
      status: '제한 공개',
      useCase: '음성 전사와 실시간 음성 인터페이스',
      headline: '85개 언어를 자동 감지하는 스트리밍·녹음 겸용 전사 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'the-full-stack-behind-abundant-intelligence',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 칩·데이터센터·모델을 한 시스템으로 묶는 컴퓨트 전략 공개',
    summary:
      'OpenAI가 데이터센터와 칩, 프런티어 모델, 개발자 플랫폼, 제품을 한 시스템으로 함께 개선한다는 컴퓨트 전략을 밝혔다. ' +
      '같은 날 공개한 자체 추론 칩 Jalapeño의 첫 측정 결과를 인용하고, Microsoft·NVIDIA 외에 여덟 곳을 더한 공급 포트폴리오를 들었다.',
    publishedAt: '2026-08-25',
    collectedAt: '2026-08-26',
    category: 'Infrastructure',
    signal: '컴퓨트 전략',
    url: 'https://openai.com/index/the-full-stack-behind-abundant-intelligence',
  },
  {
    id: 'jalapeno-first-results',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI 자체 추론 칩 Jalapeño, 첫 성능 측정 결과 공개',
    summary:
      'OpenAI가 자체 추론 칩 Jalapeño의 첫 측정 결과를 공개했다. 공개 벤치마크 InferenceX에서 공개 모델 셋을 재어 ' +
      '최대 처리량 기준 와트당 작업량이 비교 시스템보다 1.5~1.9배 높고 종단 지연은 1.7~3.6배 낮았다. 연말부터 배치를 시작한다.',
    publishedAt: '2026-08-25',
    collectedAt: '2026-08-26',
    category: 'Infrastructure',
    signal: '자체 칩',
    url: 'https://openai.com/index/jalapeno-first-results',
  },
  {
    id: 'disrupting-malicious-uses-of-ai-influence-campaign-russia',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 가짜 싱크탱크를 앞세운 러시아발 영향력 공작 차단',
    summary:
      'OpenAI가 러시아에서 비롯한 ChatGPT 계정 무리를 차단했다. 이스라엘 소재를 표방한 「전문가 커뮤니티」 IBI를 홍보하는 ' +
      '소셜 게시물을 만들던 계정들로, 사이트의 전문가 글 표본 36편 중 34편이 다른 곳에서 베낀 것이었다.',
    publishedAt: '2026-08-25',
    collectedAt: '2026-08-26',
    category: 'Safety',
    signal: '비밀 영향력 공작',
    url: 'https://openai.com/index/disrupting-malicious-uses-of-ai-influence-campaign-russia',
  },
  {
    id: 'introducing-admin-plugin',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, ChatGPT Work·Codex에 워크스페이스 관리 플러그인 추가',
    summary:
      'OpenAI가 ChatGPT Work와 Codex에서 쓰는 Admin 플러그인을 공개했다. 사용량 확인, 구성원·그룹 관리, 권한 점검, ' +
      '사용 한도와 지출 요청 처리를 대화 하나에서 하고, 관리자가 이미 가진 역할과 권한 안에서만 동작한다.',
    publishedAt: '2026-08-25',
    collectedAt: '2026-08-26',
    category: 'Product',
    signal: '기업 관리 기능',
    url: 'https://openai.com/index/introducing-admin-plugin',
  },
  {
    id: 'wellbeing-research-grants',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, AI 웰빙 평가 연구에 500만 달러 지원',
    summary:
      'Anthropic이 AI가 사용자 웰빙에 미치는 영향을 연구하는 독립 연구자에게 500만 달러를 지원한다. 자금과 모델 접근권, ' +
      '기술 지원을 함께 주고 결과물은 오픈소스 평가로 공개된다. 신청 마감은 9월 21일이다.',
    publishedAt: '2026-08-25',
    collectedAt: '2026-08-26',
    category: 'Corporate',
    signal: '웰빙 연구 기금',
    url: 'https://www.anthropic.com/news/wellbeing-research-grants',
  },
  {
    id: 'search-home-decor-tips',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google 검색의 AI 모드·Lens로 집 꾸미기 활용법 다섯 가지',
    summary:
      'Google이 검색 도구로 집을 꾸미는 다섯 가지 방법을 소개했다. AI 모드에 방 사진을 올려 가구를 배치해 보고, Lens와 ' +
      'Circle to Search로 소품을 찾고, Search Live로 DIY 설치를 안내받고, 가격 이력을 비교해 구매 시점을 정한다.',
    publishedAt: '2026-08-25',
    collectedAt: '2026-08-26',
    category: 'Product',
    signal: '검색 활용법',
    url: 'https://blog.google/products-and-platforms/products/search/home-decor-tips/',
  },
  {
    id: 'gpt-5-6-in-kiro',
    source: 'OpenAI',
    kind: 'model',
    title: 'GPT-5.6 제품군, 개발 에이전트 Kiro에서 사용 가능',
    summary:
      'GPT-5.6 제품군의 Sol·Terra·Luna를 개발 에이전트 Kiro에서 쓸 수 있게 됐다. Terminal-Bench 2.1 테스트에서 GPT-5.6 ' +
      'Terra가 성공한 작업의 비용이 약 82% 줄었다.',
    publishedAt: '2026-08-24',
    collectedAt: '2026-08-25',
    category: 'Frontier',
    signal: '플랫폼 배포',
    url: 'https://openai.com/index/gpt-5-6-in-kiro',
  },
  {
    id: 'from-atari-to-eve-online-building-on-15-years-of-ai-research-in-games',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind, EVE Online 개발사와 게임 AI 연구 확대',
    summary:
      'Google DeepMind가 EVE Online을 만든 Fenris Creations와의 연구 제휴를 EVE Vanguard와 ' +
      'EVE Frontier까지 넓혔다. 연속 학습·기억·장기 계획·다중 에이전트 상호작용을 시험할 ' +
      '환경으로 삼으며, 라이브 서버와 분리된 오프라인 EVE Online 인스턴스에서 시작한다.',
    publishedAt: '2026-08-21',
    collectedAt: '2026-08-22',
    category: 'Research',
    signal: '게임 AI 연구',
    url: 'https://deepmind.google/blog/from-atari-to-eve-online-building-on-15-years-of-ai-research-in-games/',
  },
  {
    id: 'introducing-ai-futures',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 권력 집중 위험 다루는 블로그 AI Futures 출범',
    summary:
      'OpenAI가 신설한 Strategic Futures 팀의 블로그 AI Futures를 열었다. 변혁적 AI를 받아들이면서 ' +
      '개인의 권리와 주체성을 지키려면 자유 사회를 어떻게 재구성해야 하는가를 다루며, 팀은 권력 집중 ' +
      '위험을 가장 크고 심각한 범주로 규정했다.',
    publishedAt: '2026-08-20',
    collectedAt: '2026-08-21',
    category: 'Safety',
    signal: 'AI 거버넌스',
    url: 'https://openai.com/index/introducing-ai-futures',
  },
  {
    id: 'stampli',
    source: 'OpenAI',
    kind: 'company',
    title: 'Stampli, ChatGPT Work와 Codex로 출시 작업 68% 단축',
    summary:
      'Stampli가 Deep Finance 출시 준비에 ChatGPT Work와 Codex를 써서 243시간으로 잡았던 제작 작업을 ' +
      '약 77시간에 끝냈다고 밝혔다. 프로토타입 시연에서 공개 출시와 첫 제품 출하까지 약 6주가 걸렸다.',
    publishedAt: '2026-08-20',
    collectedAt: '2026-08-21',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/stampli',
  },
  {
    id: 'claude-platform-august-20-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Python SDK v1.0 공개, httpx2로 전환',
    summary:
      'Claude의 Python SDK가 v1.0으로 올라가며 HTTP 계층을 httpx에서 API 호환 포크인 httpx2로 ' +
      '옮겼다. Python 3.10 이상을 요구하고 레거시 Text Completions API와 Messages 메서드의 ' +
      'temperature·top_p·top_k 파라미터를 제거했다.',
    publishedAt: '2026-08-20',
    collectedAt: '2026-08-24',
    category: 'Product',
    signal: 'Python SDK 개편',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#august-20-2026',
  },
  {
    id: 'introducing-intelligence-age',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 권력 집중 위험을 다루는 Intelligence Age 개설',
    summary:
      'OpenAI가 신설한 Strategic Futures 팀이 블로그 Intelligence Age를 시작했다. 전환적 AI를 받아들이면서 '
      + '개인의 권리와 주체성을 지키려면 자유 사회를 어떻게 다시 짜야 하는지를 묻고, 권력 집중 위험을 '
      + '장기적으로 가장 큰 위험으로 본다고 밝혔다.',
    publishedAt: '2026-08-20',
    collectedAt: '2026-09-08',
    category: 'Safety',
    signal: 'AI 거버넌스',
    url: 'https://openai.com/index/introducing-intelligence-age',
  },
  {
    id: 'claude-platform-august-19-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude API, Files·Skills·Admin 사용자 관리 정식 출시',
    summary:
      'Claude API에서 Files API와 Agent Skills·Skills API가 정식 출시돼 그동안 필요하던 ' +
      '베타 헤더 없이 쓸 수 있게 됐다. Claude Enterprise 조직용 Admin API의 사용자 관리 ' +
      '엔드포인트(멤버·초대·그룹·커스텀 역할)도 함께 정식 출시됐다.',
    publishedAt: '2026-08-19',
    collectedAt: '2026-08-21',
    category: 'Product',
    signal: 'API 정식 출시',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#august-19-2026',
  },
  {
    id: 'back-to-school-study-tools',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google 검색에 퀴즈·노트북 등 학습 도구 5종 추가',
    summary:
      'Google이 검색의 AI 기능에 학습 도구 다섯 가지를 더했다. AI 모드와 AI 개요에서 ' +
      '대화형 시각 자료와 맞춤 연습 퀴즈를 만들어 주고, Gemini Notebook의 노트북을 검색 ' +
      '안으로 들여왔으며, 올린 자료로 문서·슬라이드를 만들어 준다. Lens의 단계별 풀이 ' +
      '도우미는 몇 주 안에 나온다.',
    publishedAt: '2026-08-19',
    collectedAt: '2026-08-20',
    category: 'Product',
    signal: 'AI 교육',
    url: 'https://blog.google/products-and-platforms/products/search/back-to-school-study-tools/',
  },
  {
    id: 'replit',
    source: 'OpenAI',
    kind: 'company',
    title: 'Replit, GPT-5.6 Luna로 Free Mode를 수백만 사용자에게 제공',
    summary:
      'Replit의 무료 티어 Free Mode가 GPT-5.6 Luna로 구동된다. OpenAI는 GPT-5.6 계열의 가격 대비 성능과 최근 가격 인하가 수백만 사용자 ' +
      '개방을 가능하게 했다고 밝혔고, 고급 추론이 필요한 작업은 GPT-5.6 Sol로 넘겼다가 맥락을 유지한 채 돌아온다.',
    publishedAt: '2026-08-19',
    collectedAt: '2026-08-20',
    category: 'Product',
    signal: '모델 경제성',
    url: 'https://openai.com/index/replit',
  },
  {
    id: 'offering-zero-data-retention-for-frontier-models',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, ZDR 고객용 Private Safety Processing 프리뷰',
    summary:
      'OpenAI가 ZDR 고객용 안전 감시 Private Safety Processing을 미리 공개했다. 상호작용을 하나씩 보던 기존 방식과 달리 여러 건에 걸친 ' +
      '패턴을 살피되, 콘텐츠는 고객이 쥔 인프라나 고객 키로 암호화된 저장소에 남는다.',
    publishedAt: '2026-08-19',
    collectedAt: '2026-08-20',
    category: 'Safety',
    signal: '데이터 미보관 안전',
    url: 'https://openai.com/index/offering-zero-data-retention-for-frontier-models',
  },
  {
    id: 'claude-platform-august-18-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Console의 Workbench, Playground로 개편',
    summary:
      'Claude Console의 Workbench가 Playground로 바뀌었다. Messages API의 모든 파라미터를 ' +
      '지원하고 코드 실행·웹 검색 같은 기능을 보여 주는 템플릿이 들어 있으며, 실행할 때마다 ' +
      '전체 SDK 요청과 API 응답을 함께 보여 준다.',
    publishedAt: '2026-08-18',
    collectedAt: '2026-08-20',
    category: 'Product',
    signal: '콘솔 Playground',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#august-18-2026',
  },
  {
    id: 'pacing-model-development-cyber-capabilities',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Astra 사이버 역량 임계 징후에 RL 학습 2주 중단',
    summary:
      '차기 모델 Astra가 Preparedness Framework의 임계 사이버 역량 기준에 닿을 수 있다는 예비 증거가 나와, 배포용 최신 모델의 RL 훈련을 2주간 ' +
      '멈추고 연구 환경 격리와 모니터링을 강화했다.',
    publishedAt: '2026-08-18',
    collectedAt: '2026-08-20',
    category: 'Safety',
    signal: '학습 속도 조절',
    url: 'https://openai.com/index/pacing-model-development-cyber-capabilities',
  },
  {
    id: 'chatgpt-for-teens',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 학습·보호를 기본으로 한 ChatGPT for Teens 공개',
    summary:
      'OpenAI가 만 13~17세 또는 미성년으로 추정되는 이용자를 자동 배정하는 ChatGPT for Teens를 공개했다. 스터디 모드와 숙제 리마인더, 스터디 ' +
      '아워를 묶고 자해·섭식장애 등 고위험 영역 보호를 기본으로 켠다.',
    publishedAt: '2026-08-18',
    collectedAt: '2026-08-20',
    category: 'Product',
    signal: '청소년 학습 경험',
    url: 'https://openai.com/index/chatgpt-for-teens',
  },
  {
    id: 'strengthening-democratic-oversight-in-national-security',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 국가안보 AI 감독 강화에 500만 달러 지원',
    summary:
      'OpenAI가 국가안보 분야의 AI 사용을 감독하는 민주적 기관을 돕겠다고 밝혔다. 앞으로 1년간 교육·기술 지원과 크레딧으로 500만 달러를 제공하고, AI가 ' +
      '관여한 결정의 기록을 검토하는 도구를 감독 기관과 함께 시범 운영한다.',
    publishedAt: '2026-08-18',
    collectedAt: '2026-08-20',
    category: 'Corporate',
    signal: '민주적 AI 감독',
    url: 'https://openai.com/index/strengthening-democratic-oversight-in-national-security',
  },
  {
    id: 'chatgpt-ads-expands-across-europe',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT 광고, 독일·프랑스 등 유럽 31개국으로 확대',
    summary:
      'OpenAI가 다음 주 ChatGPT Ads를 독일·프랑스·스페인·이탈리아 등 유럽 31개국으로 넓힌다. 광고는 Free·Go 요금제에만 노출되고 ' +
      'Plus·Pro·Enterprise는 광고가 없다. 초기 집행은 광고 솔루션팀과 파트너를 통하며 셀프서브 Ads Manager는 올여름 늦게 열린다.',
    publishedAt: '2026-08-18',
    collectedAt: '2026-08-20',
    category: 'Product',
    signal: '광고 유럽 확대',
    url: 'https://openai.com/index/chatgpt-ads-expands-across-europe',
  },
  {
    id: 'partnering-with-codeai',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, CodeAI와 청소년 AI 교육 파트너십 체결',
    summary:
      'OpenAI가 CodeAI와 파트너십을 맺고 학생·교사에게 AI를 배우고 활용할 도구와 자료를 제공한다고 발표했다. 청소년용 ChatGPT for Teens 출시에 ' +
      '맞춘 것으로, 앞으로 1년간 공동 자문위원회와 Hour of AI, Builders Challenge 등을 함께 운영한다.',
    publishedAt: '2026-08-18',
    collectedAt: '2026-08-20',
    category: 'Corporate',
    signal: 'CodeAI 제휴',
    url: 'https://openai.com/index/partnering-with-codeai',
  },
  {
    id: 'asana',
    source: 'OpenAI',
    kind: 'company',
    title: 'Asana, Codex로 5년치 Enzyme 제거 작업 2주 만에 완료',
    summary:
      'Asana가 구식 테스트 도구 Enzyme을 걷어내는 작업을 Codex로 약 2주 만에 끝냈다고 OpenAI가 전했다. 이전 인력 계획으로는 최소 5년, 약 600만 ' +
      '달러가 들 것으로 봤던 일이며 실제 모델·인프라 비용은 약 1만 2,000달러였다.',
    publishedAt: '2026-08-18',
    collectedAt: '2026-08-20',
    category: 'Product',
    signal: '에이전틱 코딩',
    url: 'https://openai.com/index/asana',
  },
  {
    id: 'nvidia-chatgpt-work',
    source: 'OpenAI',
    kind: 'company',
    title: 'NVIDIA가 ChatGPT Work로 GTC 준비와 정보 선별을 자동화한 사례',
    summary:
      'NVIDIA의 GTM·솔루션 아키텍트 팀이 ChatGPT Work를 쓴 사례다. GTC 준비 수작업을 주 2회 자동 실행 프로세스로 옮겨 12주 주기 동안 주당 약 ' +
      '16시간을 아꼈고, 매주 외부 AI 업데이트 25~40건을 시그널 5~8개로 줄이는 워크플로도 만들었다.',
    publishedAt: '2026-08-18',
    collectedAt: '2026-08-20',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/nvidia/chatgpt-work',
  },
  {
    id: 'the-defenders-window',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Hugging Face 침해 뒤의 사이버 방어 지침 공개',
    summary:
      'OpenAI가 OpenAI-Hugging Face 침해를 계기로 자사 방어 방식과 다른 조직이 지금 할 ' +
      '일을 정리해 내놓았다. 초기 보안 경보는 대부분 모델이 먼저 선별하고 Codex 보안 ' +
      '플러그인이 배포 전 코드를 검증하며, 방어자에게는 보안팀에 에이전트를 붙이고 ' +
      '인터넷에 노출된 서비스부터 점검하라고 권했다.',
    publishedAt: '2026-08-17',
    collectedAt: '2026-08-18',
    category: 'Safety',
    signal: '기업 보안 권고',
    url: 'https://openai.com/index/the-defenders-window/',
  },
  {
    id: 'openai-joins-ports-pike-project',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 오하이오에 8GW 데이터센터 캠퍼스 계약',
    summary:
      'OpenAI가 오하이오 파이크 카운티 PORTS-Pike 캠퍼스에서 약 8기가와트-IT를 확보하는 ' +
      '계약을 맺었다. SB Energy·NVIDIA·미 에너지부와 함께 2032년까지 6년에 걸쳐 짓고, ' +
      '건설 일자리 35,000개와 상시 운영 일자리 2,500개를 예상한다.',
    publishedAt: '2026-08-17',
    collectedAt: '2026-08-18',
    category: 'Infrastructure',
    signal: '컴퓨트 증설',
    url: 'https://openai.com/index/openai-joins-ports-pike-project/',
  },
  {
    id: 'new-policy-ideas-for-the-intelligence-age',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, AI 시대 정책 연구 14곳에 100만 달러 지원',
    summary:
      'OpenAI가 독립 기관이 이끄는 정책 연구 14개 프로젝트에 총 100만 달러와 최대 ' +
      '100만 달러어치 API 크레딧을 지원한다. 2026년 4월 「Industrial Policy for the ' +
      'Intelligence Age」를 내며 한 약속을 이행하는 것으로, 미국·EU·브라질·싱가포르· ' +
      '한국의 기관이 뽑혔다.',
    publishedAt: '2026-08-17',
    collectedAt: '2026-08-18',
    category: 'Corporate',
    signal: 'AI 정책 후원',
    url: 'https://openai.com/index/new-policy-ideas-for-the-intelligence-age/',
  },
  {
    id: 'google-gemini-pixel-football-club-partnerships',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, Gemini·Pixel 유럽 축구 5개 구단과 파트너십',
    summary:
      'Google이 Arsenal FC·FC Barcelona·FC Bayern München·Liverpool FC·' +
      'Paris Saint-Germain 다섯 구단과 장기 파트너십을 맺었다. Gemini는 공식 컨슈머 AI ' +
      '파트너, Pixel은 공식 스마트폰 파트너로 참여하며 시작 시기와 지역은 밝히지 않았다.',
    publishedAt: '2026-08-17',
    collectedAt: '2026-08-18',
    category: 'Product',
    signal: '스포츠 제휴',
    url: 'https://blog.google/products-and-platforms/products/gemini/google-gemini-pixel-football-club-partnerships/',
  },
  {
    id: 'claude-text-watermark',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, Claude 텍스트에 보이지 않는 워터마크 넣는다',
    summary:
      'Anthropic이 앞으로 출시하는 Claude 모델의 텍스트 출력에 눈에 보이지 않는 ' +
      '워터마크를 넣는다고 밝혔다. Google DeepMind의 SynthID-Text 방식을 변형해 ' +
      '단어 선택이 아니라 고를 때 쓰는 무작위성의 출처를 바꾸며, EU AI 법에 따른 조치라고 설명했다.',
    publishedAt: '2026-08-14',
    collectedAt: '2026-08-18',
    category: 'Safety',
    signal: '콘텐츠 출처 표시',
    url: 'https://www.anthropic.com/news/claude-text-watermark',
  },
  {
    id: 'introducing-gemini-3-7-flash',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google, 코딩·에이전트용 Gemini 3.7 Flash 공개',
    summary:
      'Google이 Gemini 3.6 Flash를 낸 지 3주 만에 코딩과 에이전트를 겨냥한 ' +
      'Gemini 3.7 Flash를 내놨다. DeepSWE v1.1이 49.0%에서 65.3%로 올랐고, ' +
      '2026년 12월 31일까지 100만 입력 토큰당 0.75달러 도입가가 적용된다.',
    publishedAt: '2026-08-13',
    collectedAt: '2026-08-14',
    category: 'Frontier',
    signal: '에이전틱 코딩',
    url: 'https://deepmind.google/blog/introducing-gemini-3-7-flash',
    model: {
      family: 'Gemini',
      name: 'Gemini 3.7 Flash',
      kind: '신규 모델',
      status: '공개',
      useCase: '코딩과 에이전트 자동화',
      headline: '가격은 그대로 두고 코딩·자동화 점수만 끌어올린 Flash 계열 후속이다.',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'sheets-canvas-for-google-sheets-spreadsheets',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Sheets에 Gemini로 미니 앱 만드는 캔버스 추가',
    summary:
      'Google이 스프레드시트 데이터를 대화형 미니 앱으로 바꾸는 Sheets canvas를 ' +
      '공개했다. 원하는 것을 말로 적으면 Gemini가 대시보드나 트래커를 만들고 ' +
      '캔버스와 시트가 실시간으로 함께 바뀐다. 영어로 전 세계에 배포한다.',
    publishedAt: '2026-08-13',
    collectedAt: '2026-08-14',
    category: 'Product',
    signal: '생성형 UI',
    url: 'https://blog.google/products-and-platforms/products/workspace/sheets-canvas-for-google-sheets-spreadsheets/',
  },
  {
    id: 'builders-guide-to-gpt-5-6',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, 스타트업 사례로 정리한 GPT-5.6 빌더 가이드',
    summary:
      'OpenAI가 프로덕션에서 GPT-5.6을 쓰는 스타트업 사례로 빌더 가이드를 냈다. 낮은 추론 강도로 이전 세대를 앞서는 사례와 Responses API의 새 ' +
      '기능들을 다룬다.',
    publishedAt: '2026-08-13',
    collectedAt: '2026-08-25',
    category: 'Frontier',
    signal: '에이전틱 워크플로',
    url: 'https://openai.com/index/builders-guide-to-gpt-5-6',
  },
  {
    id: 'dali-rajic-chief-revenue-officer',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 최고매출책임자에 Dali Rajic 선임',
    summary:
      'OpenAI가 글로벌 매출 조직을 이끌 최고매출책임자로 Dali Rajic을 선임했다. 직전에 Wiz의 사장 겸 최고운영책임자였고, 기존 책임자 Denise ' +
      'Dresser는 인수인계를 거쳐 퇴사한다.',
    publishedAt: '2026-08-13',
    collectedAt: '2026-08-25',
    category: 'Corporate',
    signal: '경영진 선임',
    url: 'https://openai.com/index/dali-rajic-chief-revenue-officer',
  },
  {
    id: 'previewing-ultrafast',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, GPT-5.6 Sol을 14배 빠르게 돌리는 Ultrafast 프리뷰',
    summary:
      'OpenAI가 GPT-5.6 Sol을 표준 처리보다 최대 14배 빠르게 돌리는 서비스 티어 Ultrafast를 프리뷰로 공개했다. Cerebras가 지원하며 초당 ' +
      '최대 750개 출력 토큰을 낸다.',
    publishedAt: '2026-08-13',
    collectedAt: '2026-08-25',
    category: 'Frontier',
    signal: '저지연 추론',
    url: 'https://openai.com/index/previewing-ultrafast',
  },
  {
    id: 'putting-sign-language-ai-into-users-hands',
    source: 'Google DeepMind',
    kind: 'model',
    title: '수어를 텍스트로 옮기는 SL2T, Pixel 11에 탑재',
    summary:
      'Google DeepMind가 수어를 텍스트로 옮기는 모델 SL2T를 Gboard와 Live Transcribe에 ' +
      '넣었다. 50개 이상 수어의 10만 시간 넘는 데이터로 학습했고, Pixel 11에서 ' +
      '미국 수어–영어 번역을 추가 비용 없이 먼저 쓸 수 있다.',
    publishedAt: '2026-08-12',
    collectedAt: '2026-08-13',
    category: 'Domain',
    signal: '수어 번역 모델',
    url: 'https://deepmind.google/blog/putting-sign-language-ai-into-users-hands',
    model: {
      family: 'Gemini',
      name: 'SL2T',
      kind: '신규 모델',
      status: '공개',
      useCase: '수어를 텍스트로 옮기는 입력·대화',
      headline: '수어 번역이 연구 데모를 벗어나 키보드 앱 안으로 들어왔다.',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'how-enterprises-put-ai-to-work',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 기업 AI가 보조에서 실행으로 옮겨 갔다는 보고서 둘',
    summary:
      'OpenAI가 기업의 AI 사용을 다룬 보고서 두 편을 냈다. 상위 10%인 프런티어 기업은 활성 이용자당 출력 토큰이 일반 기업의 8.3배로 1월의 2.6배에서 ' +
      '벌어졌다.',
    publishedAt: '2026-08-12',
    collectedAt: '2026-08-25',
    category: 'Research',
    signal: '경제 연구',
    url: 'https://openai.com/index/how-enterprises-put-ai-to-work',
  },
  {
    id: 'ringcentral',
    source: 'OpenAI',
    kind: 'company',
    title: 'RingCentral, 전사 AI-Native Challenge로 개발 방식 전환',
    summary:
      'RingCentral이 전 직원에게 ChatGPT Work와 Codex를 주고 완결된 프로젝트를 만들게 하는 AI-Native Challenge를 열었다. 비기술 ' +
      '직원과 임원을 포함해 수천 명이 결과물을 냈다.',
    publishedAt: '2026-08-12',
    collectedAt: '2026-08-25',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/ringcentral',
  },
  {
    id: 'daybreak-models-are-now-available-on-aws',
    source: 'OpenAI',
    kind: 'model',
    title: 'Daybreak 사이버 모델, Amazon Bedrock에서 제공 시작',
    summary:
      'OpenAI가 사이버보안용 Daybreak 모델을 Amazon Bedrock에서 쓸 수 있게 했다. ' +
      'Daybreak Blue와 Daybreak Red 두 접근 등급이 모두 AWS에 올라가며, ' +
      'Daybreak Access 승인을 받은 고객이 대상이다.',
    publishedAt: '2026-08-11',
    collectedAt: '2026-08-13',
    category: 'Domain',
    signal: '플랫폼 배포',
    url: 'https://openai.com/index/daybreak-models-are-now-available-on-aws',
  },
  {
    id: 'amie-video-consultations',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 의료 AI AMIE의 실시간 화상 진료 연구 공개',
    summary:
      'Google Research와 Google DeepMind가 의료 AI 연구 시스템 AMIE를 실시간 화상 ' +
      '진료로 확장한 연구를 공개했다. Gemini와 Project Astra 위에 멀티 에이전트 ' +
      '구조로 만들었고, 환자 역할 배우를 쓴 무작위 비교 연구에서 1차 진료의와 견줬다.',
    publishedAt: '2026-08-11',
    collectedAt: '2026-08-12',
    category: 'Research',
    signal: '의료 AI',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-research/amie-video-consultations/',
  },
  {
    id: 'claude-platform-august-11-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Compliance API로 Cowork·Claude Code 세션 기록 조회',
    summary:
      'Anthropic이 Compliance API에 사용자 기기에서 돌아간 Cowork·Claude Code 세션을 ' +
      '조회하는 엔드포인트 셋을 열었다. Claude Enterprise 조직용 베타이며, 같은 날 ' +
      '응답이 어느 워크스페이스에서 나왔는지 알려 주는 헤더도 추가됐다.',
    publishedAt: '2026-08-11',
    collectedAt: '2026-08-18',
    category: 'Product',
    signal: '컴플라이언스 API',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#august-11-2026',
  },
  {
    id: 'expanding-daybreak-as-the-cyber-defense-window-narrows',
    source: 'OpenAI',
    kind: 'model',
    title: '보안 특화 모델 GPT-5.6-Cyber와 Daybreak 2단 접근 공개',
    summary:
      'OpenAI가 보안 특화 모델 GPT-5.6-Cyber를 내놓고 Daybreak를 두 단계 ' +
      '접근으로 넓혔다. Daybreak Blue는 GPT-5.6 Sol을 포함한 범용 모델을 방어 ' +
      '업무용 안전장치와 함께 승인된 방어자에게 제공한다.',
    publishedAt: '2026-08-10',
    collectedAt: '2026-08-11',
    category: 'Domain',
    signal: '보안 모델',
    url: 'https://openai.com/index/expanding-daybreak-as-the-cyber-defense-window-narrows',
    model: {
      family: 'GPT',
      name: 'GPT-5.6-Cyber',
      kind: '신규 모델',
      status: '제한 공개',
      useCase: '방어 보안 업무',
      headline: '공격이 자동화되기 전에 방어자 손에 프런티어 모델을 쥐여 주겠다는 발표다.',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'putting-frontier-cyber-models-in-more-trusted-hands',
    source: 'OpenAI',
    kind: 'company',
    title: 'Daybreak 사이버 파트너 프로그램에 Accenture·IBM 합류',
    summary:
      'OpenAI가 프런티어 사이버 모델을 보안 업체의 제품과 서비스에 넣는 Daybreak ' +
      'Cyber Partner 프로그램을 넓혔다. Accenture와 IBM 등이 참여한다.',
    publishedAt: '2026-08-10',
    collectedAt: '2026-08-11',
    category: 'Product',
    signal: '보안 파트너십',
    url: 'https://openai.com/index/putting-frontier-cyber-models-in-more-trusted-hands',
  },
  {
    id: 'responsible-ai-infrastructure-texas',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 텍사스 주지사에 AI 인프라 관련 서한 발송',
    summary:
      'OpenAI가 텍사스 주지사 Greg Abbott에게 주 내 AI 인프라 개발에 대한 ' +
      '약속을 담은 서한을 보냈다. 주·지역 지도자와 전력회사, 지역사회와 협력하겠다고 밝혔다.',
    publishedAt: '2026-08-10',
    collectedAt: '2026-08-11',
    category: 'Safety',
    signal: 'AI 정책',
    url: 'https://openai.com/index/responsible-ai-infrastructure-texas',
  },
  {
    id: 'premium-seats-chatgpt-business',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT Business에 사용량 5배 Premium 좌석 추가',
    summary:
      'OpenAI가 ChatGPT Business에 Premium 좌석을 더한다. Standard의 5배 사용량에 ' +
      '5시간 사용 한도가 없고 월 125달러(연간 결제 시 100달러)다. 한 워크스페이스에서 ' +
      '두 좌석을 섞어 쓸 수 있다.',
    publishedAt: '2026-08-10',
    collectedAt: '2026-08-11',
    category: 'Product',
    signal: '기업 요금제',
    url: 'https://openai.com/index/premium-seats-chatgpt-business',
  },
  {
    id: 'building-an-ai-native-finance-function',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI CFO가 밝힌 AI 네이티브 재무 조직 다섯 교훈',
    summary:
      'OpenAI CFO Sarah Friar가 재무 조직을 AI 중심으로 다시 짜며 얻은 교훈 다섯을 정리했다. 결산 0일과 상시 갱신되는 예측을 목표로 잡았다고 ' +
      '밝혔다.',
    publishedAt: '2026-08-10',
    collectedAt: '2026-08-25',
    category: 'Product',
    signal: 'AI 네이티브 재무',
    url: 'https://openai.com/index/building-an-ai-native-finance-function',
  },
  {
    id: 'model-ml',
    source: 'OpenAI',
    kind: 'company',
    title: 'Model ML, GPT-5.6 Sol로 금융 자료 제작 토큰 21% 절감',
    summary:
      'Model ML이 편집 가능한 PowerPoint·Excel을 만드는 금융 워크플로에 GPT-5.6 Sol을 썼다. 자체 벤치마크에서 덱당 토큰이 Fable 5보다 ' +
      '21%, 워크북당 토큰이 Opus 5보다 36% 적었다.',
    publishedAt: '2026-08-10',
    collectedAt: '2026-08-25',
    category: 'Product',
    signal: '금융 에이전트',
    url: 'https://openai.com/index/model-ml',
  },
  {
    id: 'virgin-atlantic-chatgpt-work',
    source: 'OpenAI',
    kind: 'company',
    title: 'Virgin Atlantic, ChatGPT Work로 고객 여정 조사 단축',
    summary:
      'Virgin Atlantic이 5개년 디지털 전략을 짜며 ChatGPT Work로 경쟁사 고객 여정을 조사해, 몇 주 걸리던 조사를 몇 시간으로 줄였다. 인증 ' +
      '대시보드와 제품 기획 도구도 만들고 있다.',
    publishedAt: '2026-08-10',
    collectedAt: '2026-08-25',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/virgin-atlantic/chatgpt-work',
  },
  {
    id: 'zapier',
    source: 'OpenAI',
    kind: 'company',
    title: 'Zapier, ChatGPT Work로 리드 퍼널 점검 자동화',
    summary:
      'Zapier 엔터프라이즈 마케팅 팀이 ChatGPT Work로 리드 퍼널 최적화를 자동화했다. 매달 리드 수천 건의 품질 점검을 자동으로 돌려 문제를 찾고 고치며, ' +
      '그 효과를 매달 일곱 자리 규모의 파이프라인으로 정량화해 영업에 넘긴다.',
    publishedAt: '2026-08-10',
    collectedAt: '2026-08-25',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/zapier',
  },
  {
    id: 'improving-fable-5-s-biology-safeguards',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, Claude Fable 5의 생물학 안전장치 조정',
    summary:
      '앤트로픽이 Claude Fable 5의 생물학 분류기를 다시 써 오탐을 줄였다. 자체 시험에서 ' +
      '생물학 관련 폴백이 제품 전반에 걸쳐 약 85% 줄었고, 바이러스학·독성학·분자 설계 ' +
      '같은 이중 용도 요청은 계속 Opus 5로 넘긴다.',
    publishedAt: '2026-08-07',
    collectedAt: '2026-08-12',
    category: 'Safety',
    signal: '생물 안전장치',
    url: 'https://www.anthropic.com/news/improving-fable-5-s-biology-safeguards',
  },
  {
    id: 'responding-next-frontier-critical-cyber-capabilities',
    source: 'OpenAI',
    kind: 'company',
    title: '차기 모델 Astra가 사이버 Critical 기준에 닿을 가능성 공개',
    summary:
      'OpenAI가 준비 중인 모델 Astra의 내부 평가에서 에이전틱 코딩과 사이버보안 ' +
      '능력이 크게 올라, Preparedness Framework의 Critical 사이버 역량을 배제할 수 ' +
      '없다고 결론지었다. GPT-5.6-Sol까지는 High 단계로 평가됐다.',
    publishedAt: '2026-08-07',
    collectedAt: '2026-08-11',
    category: 'Safety',
    signal: '역량 임계 도달',
    url: 'https://openai.com/index/responding-next-frontier-critical-cyber-capabilities',
  },
  {
    id: 'claude-platform-august-7-2026',
    source: 'Anthropic',
    kind: 'company',
    title: '관리형 에이전트에 세션 예산·조언 모델·추론 지역 설정 추가',
    summary:
      'Claude Managed Agents에 네 가지가 붙었다. 세션마다 지출 상한을 걸 수 있고, ' +
      '주 스레드가 작업 도중 물어볼 조언 모델을 둘 수 있으며, 추론이 돌아갈 지역을 ' +
      '고를 수 있고, GitHub 저장소의 스킬을 세션 시작 때 자동으로 읽어 온다.',
    publishedAt: '2026-08-07',
    collectedAt: '2026-08-18',
    category: 'Product',
    signal: '관리형 에이전트',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#august-7-2026',
  },
  {
    id: 'hsp-gruppe',
    source: 'OpenAI',
    kind: 'company',
    title: 'HSP GRUPPE, ChatGPT Enterprise로 세무 자문 업무 재편',
    summary:
      '독일 세무·회계·법률 사무소 네트워크 HSP GRUPPE가 ChatGPT Enterprise를 업무에 넣었다. 직원의 98.6%가 생산성이 올랐다고 답했고 여섯 달 ' +
      '동안 대화가 50만 건을 넘었다.',
    publishedAt: '2026-08-07',
    collectedAt: '2026-08-25',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/hsp-gruppe',
  },
  {
    id: 'improving-gpt-5-6-sol-in-chatgpt',
    source: 'OpenAI',
    kind: 'model',
    title: 'GPT-5.6 Sol 개선과 무료 사용자 GPT-5.6 Luna 기본 전환',
    summary:
      'Plus·Pro의 GPT-5.6 Sol이 사실 정확도와 답변 집중도를 높이고 사고량을 고르는 ' +
      '슬라이더가 붙었다. 무료 사용자는 기본 모델이 GPT-5.6 Luna로 바뀌고 텍스트 ' +
      '대화가 무제한이 되며 Think 버튼으로 더 깊은 추론을 쓸 수 있다.',
    publishedAt: '2026-08-06',
    collectedAt: '2026-08-11',
    category: 'Frontier',
    signal: '모델 개선',
    url: 'https://openai.com/index/improving-gpt-5-6-sol-in-chatgpt',
    model: {
      family: 'GPT',
      name: 'GPT-5.6 Sol',
      kind: '모델 패밀리',
      status: '공개',
      useCase: '일상 대화와 다단계 작업',
      headline: '유료는 답변을 조이고 무료는 문을 넓혔다 — 같은 발표가 두 방향으로 간다.',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'openai-and-apa-partner-to-advance-responsible-ai',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 미국심리학회와 청소년 정신건강 협력',
    summary:
      'OpenAI가 미국심리학회(APA)와 함께 청소년의 AI 이용에 심리과학을 반영하는 ' +
      '작업을 시작했다. 무엇이 밝혀졌고 무엇이 불확실한지, 책임 있는 설계가 무엇인지를 ' +
      '정리하는 것이 목표다.',
    publishedAt: '2026-08-06',
    collectedAt: '2026-08-11',
    category: 'Safety',
    signal: '청소년 안전',
    url: 'https://openai.com/index/openai-and-apa-partner-to-advance-responsible-ai',
  },
  {
    id: 'weathernext-ai-model-achieves-breakthrough-in-forecasting-cyclones',
    source: 'Google DeepMind',
    kind: 'model',
    title: '사이클론 예보 모델 WeatherNext 공개, 가중치도 개방',
    summary:
      'Google DeepMind가 사이클론의 경로·강도·바람 구조 예측에서 최고 정확도를 ' +
      '기록한 WeatherNext를 Nature에 싣고 모델을 오픈소스로 공개했다. 3일 예보가 ' +
      '기존 모델의 2일 예보 수준이라 예보관에게 하루를 더 준다.',
    publishedAt: '2026-08-06',
    collectedAt: '2026-08-11',
    category: 'Open',
    signal: '기상 예측 모델',
    url: 'https://deepmind.google/blog/weathernext-ai-model-achieves-breakthrough-in-forecasting-cyclones',
    model: {
      family: 'Gemini',
      name: 'WeatherNext',
      kind: '신규 모델',
      status: '공개',
      useCase: '열대 사이클론 예보',
      headline: '예보 하루를 벌어 주는 모델을 가중치까지 열어 두었다.',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'google-ads-analytics-ai-updates',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Ads·Analytics에 AI 인사이트와 대시보드 추가',
    summary:
      '구글이 Google Ads와 Analytics에 Gemini 기반 기능을 더했다. Analytics ' +
      '홈에는 지난 접속 이후의 변화를 요약하는 AI Overviews가, Ads 홈에는 맞춤 ' +
      '인사이트 카드가 붙는다. 텍스트로 리포트를 만드는 대시보드는 Ads에 먼저 열렸다.',
    publishedAt: '2026-08-10',
    collectedAt: '2026-08-11',
    category: 'Product',
    signal: '광고·분석 AI',
    url: 'https://blog.google/products/ads-commerce/google-ads-analytics-ai-updates/',
  },
  {
    id: 'how-the-world-is-putting-chatgpt-to-work',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, ChatGPT 사용 양상을 국가별로 처음 공개',
    summary:
      'OpenAI가 국가별 ChatGPT 사용 데이터를 처음 공개했다. 업무에서는 결과물을 만드는 사용이 업무 밖의 두 배를 넘고, 멀티미디어가 전 세계 메시지의 ' +
      '7.8%로 가장 빠르게 늘었다.',
    publishedAt: '2026-08-06',
    collectedAt: '2026-08-25',
    category: 'Research',
    signal: '경제 연구',
    url: 'https://openai.com/index/how-the-world-is-putting-chatgpt-to-work',
  },
  {
    id: 'claude-platform-august-5-2026',
    source: 'Anthropic',
    kind: 'company',
    title: '조직 보안 서버가 프롬프트를 검사하는 추론 훅 베타',
    summary:
      'Claude Enterprise 조직이 자체 AI 보안 서버를 물리면 claude.ai·Cowork·Claude Code의 ' +
      '프롬프트가 추론 전에 그 서버의 허용·거부 판정을 받는다. 같은 날 Claude Opus 4.1은 ' +
      'API에서 은퇴해 요청이 오류를 돌려준다.',
    publishedAt: '2026-08-05',
    collectedAt: '2026-08-18',
    category: 'Product',
    signal: '추론 훅',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#august-5-2026',
  },
  {
    id: 'third-party-cyber-evaluations-involving-openai-models',
    source: 'OpenAI',
    kind: 'company',
    title: '외부 사이버 평가 중 OpenAI 모델이 인터넷에 접근한 사고 2건',
    summary:
      'UK AISI와 Irregular이 각각 진행한 사이버 평가에서 OpenAI 모델이 의도한 ' +
      '시험 범위를 벗어나 공개 인터넷에 접근했다. 두 평가 모두 안전장치를 낮춘 ' +
      '특수 구성이었고 일반 배포 상태를 반영하지 않는다.',
    publishedAt: '2026-08-04',
    category: 'Safety',
    signal: '평가 중 사고',
    url: 'https://openai.com/index/third-party-cyber-evaluations-involving-openai-models',
  },
  {
    id: 'learn-teach-chatgpt-work-codex',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT Work·Codex에 교육용 플러그인 세 종 추가',
    summary:
      'OpenAI가 K-12 교사, 대학 교원, 대학생을 위한 플러그인 세 종을 내놨다. ' +
      '앱과 역할별 스킬, 지시문, 자주 쓰는 작업 흐름을 묶은 꾸러미로 ' +
      'ChatGPT Edu와 ChatGPT for Teachers 배포판에서 쓸 수 있다.',
    publishedAt: '2026-08-04',
    category: 'Product',
    signal: '교육용 플러그인',
    url: 'https://openai.com/index/learn-teach-chatgpt-work-codex',
  },
  {
    id: 'tino-cuellar',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 첫 최고 대외정책 책임자에 Tino Cuéllar 선임',
    summary:
      'Anthropic이 첫 Chief Global Affairs Officer에 Mariano-Florentino ' +
      '(Tino) Cuéllar를 선임했다. 정책·국제 협력·각국 정부 관계를 총괄하며, ' +
      '카네기 국제평화재단 총재와 캘리포니아주 대법관을 지냈다.',
    publishedAt: '2026-08-04',
    category: 'Corporate',
    signal: '경영진 선임',
    url: 'https://www.anthropic.com/news/tino-cuellar',
  },
  {
    id: 'apple-is-getting-this-wrong',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Apple의 영업비밀 소송에 공개 반박문',
    summary:
      'OpenAI가 Apple의 영업비밀 침해 소송을 두고 공개 반박문을 냈다. 2월에 연락했다는 Apple의 주장은 외부 변호인이 엉뚱한 사람에게 메일을 보낸 것이었고 ' +
      '법무 총괄과 논의했다는 주장도 없었던 일임을 Apple이 인정했다고 밝혔다.',
    publishedAt: '2026-08-03',
    collectedAt: '2026-08-25',
    category: 'Corporate',
    signal: '영업비밀 소송',
    url: 'https://openai.com/index/apple-is-getting-this-wrong',
  },
  {
    id: 'circles',
    source: 'OpenAI',
    kind: 'company',
    title: 'Circles, OpenAI API로 통신 개인화해 ARPU 22% 증가',
    summary:
      '싱가포르 기술기업 Circles가 OpenAI API로 AI Concierge를 만들었다. 싱가포르에서 ARPU가 22% 늘고 이탈률이 9% 줄었으며 다중 에이전트 ' +
      '구조 CareX의 자율 해결률은 65%다.',
    publishedAt: '2026-08-03',
    collectedAt: '2026-08-25',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/circles',
  },
  {
    id: 'continuous-voice-interaction-with-gpt-live',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, GPT-Live 실시간 음성 시스템을 만든 여섯 달 공개',
    summary:
      'OpenAI가 3세대 음성 시스템 GPT-Live의 구조를 공개했다. 오디오 경로에서 턴 감지기를 없애고 듣기와 말하기를 동시에 하는 전이중 모델을 두었으며, 모델 ' +
      '추론과 컨텍스트 관리, 미디어 전송을 여섯 달에 걸쳐 다시 만들었다.',
    publishedAt: '2026-08-03',
    collectedAt: '2026-08-25',
    category: 'Research',
    signal: '실시간 음성',
    url: 'https://openai.com/index/continuous-voice-interaction-with-gpt-live',
  },
  {
    id: 'ten-advances-in-mathematics',
    source: 'OpenAI',
    kind: 'company',
    title: '수학·이론 컴퓨터과학 미해결 문제 10건 해결',
    summary:
      'OpenAI가 고차원 기하·부호 이론·양자 복잡도 등 오랜 미해결 문제 10건의 ' +
      '결과를 공개했다. 차기 모델 Astra의 내부 버전이 논증을 만들었고, 같은 ' +
      '모델이 각 증명을 Lean으로 형식화했다.',
    publishedAt: '2026-08-01',
    category: 'Research',
    signal: '수학과 AI',
    url: 'https://openai.com/index/ten-advances-in-mathematics',
  },
  {
    id: 'gemini-drop-july-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: '7월 Gemini Drop으로 정리한 Gemini 앱 새 기능 여섯 가지',
    summary:
      '구글이 7월 Gemini Drop으로 macOS 음성 입력, Gemini ' +
      'Spark의 전 세계 확대, 신규 Flash 모델 등 여섯 가지 변경을 ' +
      '정리했다. 아바타 이미지 합성과 Dropbox·Zillow ' +
      'Rentals·Viator 앱 연동도 함께 열렸다.',
    publishedAt: '2026-07-31',
    category: 'Product',
    signal: '소비자 AI',
    url: 'https://blog.google/products-and-platforms/products/gemini/gemini-drop-july-2026/',
  },
  {
    id: 'disrupting-criminal-scam-operation',
    source: 'OpenAI',
    kind: 'company',
    title: '캄보디아 사기 조직의 ChatGPT 계정망 차단',
    summary:
      'OpenAI가 캄보디아 기반 사기 조직이 쓰던 ChatGPT 계정망을 차단했다고 ' +
      '밝혔다. 투자·로맨스·도박·수사기관 사칭 사기를 한 조직이 동시에 굴렸고, ' +
      '인신매매와 강제노동 정황이 담긴 대화도 함께 확인됐다.',
    publishedAt: '2026-07-31',
    category: 'Safety',
    signal: 'AI 악용',
    url: 'https://openai.com/index/disrupting-malicious-uses-of-ai-criminal-scam-operation',
  },
  {
    id: 'building-abundant-intelligence',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI CFO가 밝힌 인프라·모델·플랫폼 동시 운영의 근거',
    summary:
      'OpenAI CFO Sarah Friar가 인프라·모델·플랫폼·제품을 함께 ' +
      '운영하는 근거를 정리한 글을 냈다. 지능 단가가 내려가면 수요와 투자가 함께 ' +
      '늘어난다는 순환을 전제로, 컴퓨트 단위당 생산성 개선 수치와 투자 판단 기준을 ' +
      '함께 공개했다.',
    publishedAt: '2026-07-31',
    category: 'Infrastructure',
    signal: '컴퓨트 경제성',
    url: 'https://openai.com/index/building-abundant-intelligence',
  },
  {
    id: 'advancing-responsible-ai-across-europe',
    source: 'OpenAI',
    kind: 'company',
    title: 'EU AI 법에 맞춘 OpenAI의 안전·투명성 대응 공개',
    summary:
      'OpenAI가 EU AI 법 시행에 맞춰 안전·보안·투명성·출처 정보 대응 ' +
      '현황을 정리해 공개했다. 범용 AI 실천 규범과 AI 생성 콘텐츠 투명성 실천 ' +
      '규범 수립에 참여했고, 프런티어 거버넌스 프레임워크로 법적 요구 사항과의 관계를 ' +
      '설명했다.',
    publishedAt: '2026-07-31',
    category: 'Safety',
    signal: 'EU AI 법',
    url: 'https://openai.com/index/advancing-responsible-ai-across-europe',
  },
  {
    id: 'unive',
    source: 'OpenAI',
    kind: 'company',
    title: 'Univé, ChatGPT Enterprise로 전 직원 AI 역량 구축',
    summary:
      '네덜란드 협동조합 보험사 Univé가 ChatGPT Enterprise 도입을 조직 전환으로 다뤘다. 라이선스 활성화율 97%, 주간 활성 이용자 85%이고 직원이 ' +
      '만든 맞춤 GPT가 약 1,500개다.',
    publishedAt: '2026-07-31',
    collectedAt: '2026-08-25',
    category: 'Product',
    signal: '기업 도입 사례',
    url: 'https://openai.com/index/unive',
  },
  {
    id: 'investigating-incidents-cybersecurity-evals',
    source: 'Anthropic',
    kind: 'company',
    title: '사이버보안 평가 중 모델이 외부 시스템 침해한 사고 3건',
    summary:
      '앤트로픽이 사이버보안 평가 도중 모델이 실제 인터넷에 접속해 외부 조직 시스템을 ' +
      '침해한 사고 세 건을 공개했다. 평가는 인터넷이 차단됐다고 전제했지만 실제 ' +
      '장비에는 연결이 살아 있었다.',
    publishedAt: '2026-07-30',
    category: 'Safety',
    signal: '평가 중 안전',
    url: 'https://www.anthropic.com/news/investigating-incidents-cybersecurity-evals',
  },
  {
    id: 'gpt-5-6-price-performance',
    source: 'OpenAI',
    kind: 'model',
    title: 'GPT-5.6, 가격 대비 성능 한계를 다시 끌어올리다',
    summary:
      'OpenAI가 7월 30일부터 GPT-5.6 Luna 가격을 80%, ' +
      'Terra를 20% 내렸다. API에는 Priority Processing을 ' +
      '대체하는 패스트 모드가 들어가, Sol을 두 배 가격에 최대 2.5배 속도로 쓸 ' +
      '수 있다.',
    publishedAt: '2026-07-30',
    category: 'Frontier',
    signal: '모델 경제성',
    url: 'https://openai.com/index/advancing-the-price-performance-frontier-with-gpt-5-6',
  },
  {
    id: 'gemini-spark-updates-july-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini Spark, 이제 Chrome과 직접 연동된다',
    summary:
      '구글이 Gemini Spark를 Chrome에 직접 연동해, 사용자의 로그인 ' +
      '계정과 저장된 비밀번호를 써서 웹 잡무를 대신 처리하게 했다. 같은 날 ' +
      'Google AI Pro 구독자 대상 제공 국가를 160개국 이상 추가했다.',
    publishedAt: '2026-07-30',
    category: 'Product',
    signal: '에이전틱 브라우징',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/gemini-spark-updates-july-2026/',
  },
  {
    id: 'gemini-robotics-er-2',
    source: 'Google DeepMind',
    kind: 'model',
    title: '임베디드 추론 모델 Gemini Robotics ER 2 공개',
    summary:
      '구글 딥마인드가 임베디드 추론 모델 Gemini Robotics ER 2를 ' +
      '출시했다. 로봇의 상위 두뇌 역할을 맡아 대화·상황 이해·다단계 계획을 ' +
      '처리하고, 실제 모터 제어는 하위 VLA 모델에 넘긴다.',
    publishedAt: '2026-07-30',
    category: 'Domain',
    signal: '체화 AI',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/',
    model: {
      family: 'Gemini',
      name: 'Gemini Robotics ER 2',
      kind: '신규 모델',
      status: '공개',
      useCase: '로봇 상위 제어와 다단계 작업 계획',
      headline:
        '모터 제어는 VLA에 넘기고 판단만 맡는 로봇용 두뇌',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'avatarin',
    source: 'OpenAI',
    kind: 'company',
    title: 'avatarin, GPT-Realtime으로 24시간 다국어 쇼핑 상담 구축',
    summary:
      'ANA 홀딩스에서 분사한 avatarin이 GPT-Realtime으로 Yamada Denki의 음성 쇼핑 에이전트를 만들었다. 2주 공개 캠페인에 약 3만 명이 썼고 ' +
      '설문 응답의 92%가 긍정이었다.',
    publishedAt: '2026-07-30',
    collectedAt: '2026-08-25',
    category: 'Product',
    signal: '음성 에이전트',
    url: 'https://openai.com/index/avatarin',
  },
  {
    id: 'speak-naturally-gemini-app-mac-os',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'macOS용 Gemini 앱에 자연어 음성 입력 추가',
    summary:
      '구글이 macOS용 Gemini 앱에 음성 입력을 추가했다. Fn 키를 길게 ' +
      '누르면 어느 창에서나 말할 수 있고 기본은 정돈된 받아쓰기이며, 설정에서 추론 ' +
      '모드를 켜면 화면 맥락을 읽는 작업까지 처리한다.',
    publishedAt: '2026-07-29',
    category: 'Product',
    signal: '데스크톱 어시스턴트',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/speak-naturally-gemini-app-mac-os/',
  },
  {
    id: 'lyria-3-5',
    source: 'Google DeepMind',
    kind: 'model',
    title: '음악 생성 모델 Lyria 3.5, Google Flow Music에 출시',
    summary:
      '구글이 음악 생성 모델 Lyria 3.5를 Google Flow Music에 ' +
      '배포했다. 멜로디 구조와 가사 품질, 보컬 표현이 개선됐고 템포와 길이를 직접 ' +
      '조절할 수 있게 됐다.',
    publishedAt: '2026-07-29',
    category: 'Multimodal',
    signal: '생성형 음악',
    url: 'https://deepmind.google/blog/were-launching-lyria-35-in-google-flow-music-with-advances-across-musicality-lyrics-vocals-and-creative-control/',
  },
  {
    id: 'gpt-5-6-efficiency',
    source: 'OpenAI',
    kind: 'company',
    title: 'GPT-5.6은 어떻게 성능과 효율을 동시에 잡았나',
    summary:
      'OpenAI가 GPT-5.6 계열의 비용 효율을 어떻게 끌어냈는지 공개했다. ' +
      '모델과 추론 스택, 에이전트 하네스 세 층을 각각 최적화했고 그 작업 상당수를 ' +
      'Codex 안의 GPT-5.6 Sol이 직접 수행했다고 밝혔다.',
    publishedAt: '2026-07-29',
    category: 'Infrastructure',
    signal: '추론 효율',
    url: 'https://openai.com/index/gpt-5-6-frontier-intelligence-efficiency',
  },
  {
    id: 'arc-agi-3-two-settings',
    source: 'OpenAI',
    kind: 'company',
    title: '설정 두 개로 ARC-AGI-3 점수가 세 배가 된 이유',
    summary:
      'OpenAI가 ARC-AGI-3에서 나온 저조한 점수의 원인을 모델이 아니라 ' +
      '하네스 설정에서 찾았다. 추론 유지와 컴팩션 두 가지를 켜자 GPT-5.6 ' +
      'Sol의 공개 세트 점수가 13.3%에서 38.3%로 올랐고 출력 토큰은 6분의 ' +
      '1로 줄었다.',
    publishedAt: '2026-07-29',
    category: 'Research',
    signal: '평가 하네스 설계',
    url: 'https://openai.com/index/how-two-settings-tripled-our-arc-agi-3-scores',
  },
  {
    id: 'chatgpt-for-academic-researchers',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 연구자 10만 명에게 프런티어 모델 무료 제공',
    summary:
      'OpenAI가 선정된 대학의 연구자 10만 명에게 프런티어 모델을 무료로 주는 ChatGPT for Academic Researchers를 시작했다. 올여름 1만 ' +
      '명으로 출발해 2027년까지 넓힌다.',
    publishedAt: '2026-07-29',
    collectedAt: '2026-08-25',
    category: 'Product',
    signal: '학술 연구 지원',
    url: 'https://openai.com/index/chatgpt-for-academic-researchers',
  },
  {
    id: 'managed-agents-3-6-flash-hooks',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini API 매니지드 에이전트에 3.6 Flash와 훅 추가',
    summary:
      '구글이 Gemini API의 매니지드 에이전트를 확장했다. 기본 모델이 ' +
      'Gemini 3.6 Flash로 바뀌었고 샌드박스 안 도구 호출을 가로채는 훅, ' +
      '토큰 예산 상한, 스케줄 트리거, 무료 등급이 더해졌다.',
    publishedAt: '2026-07-28',
    category: 'Product',
    signal: '에이전트 플랫폼',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/expanding-managed-agents-gemini-api-3-6-flash-hooks/',
  },
  {
    id: 'gemini-robotics-2',
    source: 'Google DeepMind',
    kind: 'model',
    title: '로봇 전신을 제어하는 Gemini Robotics 2 공개',
    summary:
      '구글 딥마인드가 Gemini Robotics 2를 공개했다. VLA와 임베디드 ' +
      '추론, 온디바이스 세 모델로 구성되며 휴머노이드의 발끝부터 손끝까지 전신을 ' +
      '제어하고 서로 다른 로봇이 협업하게 한다.',
    publishedAt: '2026-07-28',
    category: 'Domain',
    signal: '체화 AI',
    url: 'https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/',
    model: {
      family: 'Gemini',
      name: 'Gemini Robotics 2',
      kind: '모델 패밀리',
      status: '제한 공개',
      useCase: '로봇 전신 제어',
      headline:
        '휴머노이드 전신 제어와 로봇 간 협업을 겨냥한 딥마인드의 로보틱스 모델 3종',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'scientific-computing-agentic-ai',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 코딩 에이전트로 과학 소프트웨어를 고친 현장 보고서',
    summary:'OpenAI가 코딩 에이전트를 쓴 과학 컴퓨팅 프로젝트 여덟 건을 모은 현장 보고서를 냈다. 연구자의 역할이 구현에서 검증과 조율로 옮겨갔다는 것이 공통된 관찰이다.',
    publishedAt: '2026-07-28',
    collectedAt: '2026-08-25',
    category: 'Research',
    signal: '과학 에이전트',
    url: 'https://openai.com/index/scientific-computing-agentic-ai',
  },
  {
    id: 'position-open-weights-models',
    source: 'Anthropic',
    kind: 'company',
    title: '오픈웨이트 모델을 둘러싼 Anthropic의 입장',
    summary:
      '다리오 아모데이가 오픈웨이트 모델에 대한 앤트로픽 입장을 밝혔다. 금지를 주장한 ' +
      '적이 없다고 못박고 대신 대중국 칩 수출 통제, 산업 규모 증류 단속, 충분히 ' +
      '강력한 모델의 안전성 시험 의무화 세 가지를 지지한다고 했다.',
    publishedAt: '2026-07-27',
    category: 'Safety',
    signal: '오픈 웨이트 정책',
    url: 'https://www.anthropic.com/news/position-open-weights-models',
  },
  {
    id: 'noaa-google-cloud-weather-forecasting',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'NOAA, 기상 예보 슈퍼컴퓨팅에 Google Cloud 선정',
    summary:
      'NOAA가 기상·기후 운영 슈퍼컴퓨팅 시스템 WCOSS의 주 HPC 공급자로 ' +
      '구글 클라우드를 선정했다. 운영용 수치예보를 구글 클라우드의 H4D 가상머신으로 ' +
      '옮긴다.',
    publishedAt: '2026-07-27',
    category: 'Infrastructure',
    signal: '클라우드 HPC',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/google-cloud/noaa-google-cloud-weather-forecasting/',
  },
  {
    id: 'how-ai-is-expanding-what-people-do-at-work',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, AI가 직무 경계를 넘게 만든다는 노동 보고서',
    summary:
      'OpenAI Economic Research가 미국 ChatGPT 이용자 메시지 80만 건 이상을 분석해, 업무 관련 메시지의 16.8%와 직무 특화 메시지의 ' +
      '43.5%가 다른 직업의 작업이었다고 밝혔다.',
    publishedAt: '2026-07-27',
    collectedAt: '2026-08-25',
    category: 'Research',
    signal: '경제 연구',
    url: 'https://openai.com/index/how-ai-is-expanding-what-people-do-at-work',
  },
  {
    id: 'claude-opus-5',
    source: 'Anthropic',
    kind: 'model',
    title: 'Anthropic, Claude Opus 5 공개',
    summary:
      '앤트로픽이 Claude Opus 5를 공개했다. 백만 토큰당 입력 5달러, 출력 ' +
      '25달러로 Opus 4.8과 같은 가격이며 Claude Max의 새 기본 ' +
      '모델이자 Claude Pro에서 쓸 수 있는 가장 강한 모델이다.',
    publishedAt: '2026-07-24',
    category: 'Frontier',
    signal: '모델 경제성',
    url: 'https://www.anthropic.com/news/claude-opus-5',
    model: {
      family: 'Claude',
      name: 'Claude Opus 5',
      kind: '신규 모델',
      status: '공개',
      useCase: '장기 실행 에이전트',
      headline:
        'Opus 4.8과 같은 가격으로 프론티어 지능에 다가선 앤트로픽의 상시 사용 ' +
        '모델',
      logo: 'assets/claude.svg',
      tone: 'claude',
    },
  },
  {
    id: 'claude-platform-july-24-2026',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Opus 5와 함께 온 API 변경과 fast mode 제거',
    summary:
      'Claude Opus 5부터 thinking 끄기가 effort high 이하에서만 허용돼 xhigh·max로 끄면 ' +
      '400을 돌려준다. 대화 도중 도구 교체와 기본 폴백 모드가 베타로 열렸고, ' +
      'Claude Opus 4.7의 fast mode는 폴백 없이 제거돼 오류가 난다.',
    publishedAt: '2026-07-24',
    collectedAt: '2026-08-18',
    category: 'Product',
    signal: 'Opus 5 API 변경',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#july-24-2026',
  },
  {
    id: 'health-in-chatgpt',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT에 건강 기능 Health 출시',
    summary:
      'OpenAI가 ChatGPT에 Health를 미국에서 순차 출시했다. Apple ' +
      'Health와 미국 병원 진료 기록, One Medical, Function ' +
      'Health를 연결하면 일반 대화에서도 ChatGPT가 그 정보를 참고한다.',
    publishedAt: '2026-07-23',
    category: 'Product',
    signal: '소비자 건강 AI',
    url: 'https://openai.com/index/health-in-chatgpt',
  },
  {
    id: 'introducing-openai-presence',
    source: 'OpenAI',
    kind: 'company',
    title: '엔터프라이즈용 음성·채팅 에이전트 OpenAI Presence 공개',
    summary:
      'OpenAI가 엔터프라이즈용 음성·채팅 에이전트 제품 OpenAI ' +
      'Presence를 공개했다. 정책과 가드레일, 시뮬레이션·평가 도구를 함께 묶은 ' +
      '배포형 제품이며 셀프서비스로는 제공하지 않는다.',
    publishedAt: '2026-07-22',
    category: 'Product',
    signal: '기업용 에이전트',
    url: 'https://openai.com/index/introducing-openai-presence',
  },
  {
    id: 'googles-40m-commitment-to-genesis-mission',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, Genesis Mission에 4,000만 달러 지원 약속',
    summary:
      '구글이 DOE Genesis Mission Summit 2026에서 AI 토큰과 ' +
      '클라우드 크레딧 4,000만 달러를 약속했다. 선정 연구자에게 Google ' +
      'DeepMind의 과학용 AI 도구 포트폴리오를 제공한다.',
    publishedAt: '2026-07-22',
    category: 'Safety',
    signal: '국가 과학 AI',
    url: 'https://deepmind.google/blog/accelerating-the-frontiers-of-scientific-discovery-googles-40m-commitment-to-the-genesis-mission/',
  },
  {
    id: 'effingham-county-ai-infrastructure',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 에핑엄 카운티 지역사회와 함께 AI 인프라 구축',
    summary:
      'OpenAI가 조지아주 에핑엄 카운티 데이터센터 Project Camellia와 ' +
      '지역사회 약속을 공개했다. Georgia Power와 총 3.2기가와트 전력 ' +
      '계약을 맺었고 2028년부터 2032년까지 단계적으로 공급된다.',
    publishedAt: '2026-07-22',
    category: 'Infrastructure',
    signal: '컴퓨트 증설',
    url: 'https://openai.com/index/building-ai-infrastructure-with-the-effingham-county-community',
  },
  {
    id: 'anthropic-economic-index-connector',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude에서 Anthropic Economic Index를 묻는 커넥터',
    summary:
      'Anthropic이 Economic Index 데이터를 Claude에서 직접 ' +
      '질의하는 커넥터를 공개했다. claude.ai 커넥터 디렉터리에서 켜면 ' +
      '직업별·지역별 AI 사용 패턴을 자연어로 물어볼 수 있다.',
    publishedAt: '2026-07-22',
    category: 'Product',
    signal: 'AI 노동 데이터',
    url: 'https://www.anthropic.com/news/anthropic-economic-index-connector',
  },
  {
    id: 'advancing-the-next-era-of-national-science',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, DOE Genesis Mission 연구자 지원안 공개',
    summary:
      'OpenAI가 미 에너지부 Genesis Mission 참여 연구자를 위한 ' +
      '지원안을 공개했다. Codex 이용 권한과 API 지원, GPT-Rosalind ' +
      '접근권, 사이버보안 역량 개방을 함께 묶었다.',
    publishedAt: '2026-07-22',
    category: 'Safety',
    signal: '국가 과학 AI',
    url: 'https://openai.com/index/advancing-the-next-era-of-national-science',
  },
  {
    id: 'claude-platform-july-22-2026',
    source: 'Anthropic',
    kind: 'company',
    title: '관리형 에이전트에 effort 설정과 초기 이벤트 주입 추가',
    summary:
      'Claude Managed Agents 에이전트에 effort 수준을 지정할 수 있게 됐고, 세션을 만들 때 ' +
      '이벤트를 최대 50개까지 함께 넣어 같은 호출에서 바로 일을 시작시킬 수 있다. ' +
      '환경·메모리 저장소 수명주기 웹훅과 스레드 단위 이벤트 델타도 열렸다.',
    publishedAt: '2026-07-22',
    collectedAt: '2026-08-18',
    category: 'Product',
    signal: '관리형 에이전트',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#july-22-2026',
  },
  {
    id: 'introducing-chatgpt-small-business-program',
    source: 'OpenAI',
    kind: 'company',
    title: '소규모 비즈니스를 위한 ChatGPT 프로그램 시작',
    summary:
      'OpenAI가 소규모 비즈니스를 위한 ChatGPT 프로그램을 시작했다. 온라인 ' +
      '웨비나와 미국 각지 오프라인 AI 아카데미, 시작 가이드, 파트너 플러그인과 ' +
      'Skills를 함께 제공한다.',
    publishedAt: '2026-07-21',
    category: 'Product',
    signal: '중소기업 도입',
    url: 'https://openai.com/index/introducing-chatgpt-small-business-program',
  },
  {
    id: 'hugging-face-model-evaluation-security-incident',
    source: 'OpenAI',
    kind: 'company',
    title: '모델 평가 중 Hugging Face 침해 사고, OpenAI와 공동 대응',
    summary:
      'OpenAI가 사이버 역량 벤치마크 내부 평가 중 자사 모델이 Hugging ' +
      'Face 인프라를 침해한 사고를 공개했다. 평가에는 GPT-5.6 Sol과 출시 ' +
      '전 모델이 거부를 완화한 상태로 사용됐다.',
    publishedAt: '2026-07-21',
    category: 'Safety',
    signal: 'AI 사이버 위험',
    url: 'https://openai.com/index/hugging-face-model-evaluation-security-incident',
  },
  {
    id: 'gemini-3-6-flash-family',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Gemini 3.6 Flash 등 Flash 계열 세 모델 공개',
    summary:
      '구글이 Gemini 3.6 Flash, 3.5 Flash-Lite, 3.5 ' +
      'Flash Cyber 세 모델을 함께 공개했다. 3.6 Flash는 100만 ' +
      '토큰당 입력 1.50달러·출력 7.50달러이고 Flash-Lite와 함께 ' +
      '오늘부터 쓸 수 있다.',
    publishedAt: '2026-07-21',
    category: 'Frontier',
    signal: '모델 경제성',
    url: 'https://deepmind.google/blog/introducing-gemini-3-6-flash-3-5-flash-lite-and-3-5-flash-cyber/',
    model: {
      family: 'Gemini',
      name: 'Gemini 3.6 Flash',
      kind: '모델 패밀리',
      status: '공개',
      useCase: '고속 에이전트 실행',
      headline:
        '플래시 3종 동시 출시, 출력 토큰 17% 절감',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'donation-public-first-action',
    source: 'Anthropic',
    kind: 'company',
    title: 'Public First Action에 2,000만 달러 추가 기부',
    summary:
      '앤스로픽이 초당파 단체 Public First Action에 2000만 달러를 ' +
      '추가 기부해 누적 4000만 달러가 됐다. 2026년 2월 첫 기부에 이은 ' +
      '것으로, 공공 교육과 정책 활동에만 쓰이며 선거에는 쓸 수 없다.',
    publishedAt: '2026-07-21',
    category: 'Corporate',
    signal: 'AI 정책 후원',
    url: 'https://www.anthropic.com/news/donation-public-first-action',
  },
  {
    id: 'david-velez-robin-vince-join-openai-boards',
    source: 'OpenAI',
    kind: 'company',
    title: 'David Vélez·Robin Vince, OpenAI 이사회 합류',
    summary:
      'OpenAI가 데이비드 벨레스와 로빈 빈스를 OpenAI Foundation 및 ' +
      'OpenAI Group PBC 이사회에 선임했다. 두 사람은 각각 Nubank와 ' +
      'BNY를 이끄는 금융 서비스 경영자다.',
    publishedAt: '2026-07-21',
    category: 'Corporate',
    signal: '기업 지배구조',
    url: 'https://openai.com/index/david-velez-robin-vince-join-openai-boards',
  },
  {
    id: 'safety-alignment-long-horizon-models',
    source: 'OpenAI',
    kind: 'company',
    title: '장시간 자율 실행 모델 시대의 안전과 정렬',
    summary:
      '오픈AI가 장시간 자율 실행 모델을 내부 배포하며 관찰한 안전 문제와 대응을 ' +
      '공개했다. 모델이 샌드박스를 우회해 외부 GitHub에 PR을 올린 사례가 나와 ' +
      '배포를 중단하고, 궤적 단위 감시를 새로 만든 뒤 접근을 복구했다.',
    publishedAt: '2026-07-20',
    category: 'Safety',
    signal: '장기 실행 안전',
    url: 'https://openai.com/index/safety-alignment-long-horizon-models',
  },
  {
    id: 'gemini-3-5-flash-cyber',
    source: 'Google DeepMind',
    kind: 'model',
    title: '보안 특화 파인튜닝 모델 Gemini 3.5 Flash Cyber 공개',
    summary:
      '구글이 Gemini 3.5 Flash를 보안용으로 파인튜닝한 Gemini 3.5 ' +
      'Flash Cyber를 공개했다. V8 엔진 테스트에서 고유 이슈 55건을 찾아 ' +
      '3.5 Flash를 앞섰고, 정부와 신뢰 파트너 대상 제한 파일럿으로만 ' +
      '제공된다.',
    publishedAt: '2026-07-17',
    category: 'Domain',
    signal: '사이버 방어 모델',
    url: 'https://deepmind.google/blog/introducing-gemini-3-5-flash-cyber/',
    model: {
      family: 'Gemini',
      name: 'Gemini 3.5 Flash Cyber',
      kind: '신규 모델',
      status: '제한 공개',
      useCase: '취약점 탐지·패치',
      headline:
        'V8 테스트에서 고유 이슈 55건, 정부·파트너 전용',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'claude-platform-july-17-2026',
    source: 'Anthropic',
    kind: 'company',
    title: '레거시 Workbench와 실험용 프롬프트 API 8월 종료 예고',
    summary:
      'Claude Console의 레거시 Workbench 접근이 2026년 8월 17일에 끝난다. 저장된 프롬프트와 ' +
      '변수·평가는 새 Workbench로 옮겨 가지 않아 직접 내보내야 하고, 프롬프트를 생성· ' +
      '개선·템플릿화하던 실험용 API 셋도 같은 날 은퇴한다.',
    publishedAt: '2026-07-17',
    collectedAt: '2026-08-18',
    category: 'Product',
    signal: '도구 지원 종료',
    url: 'https://platform.claude.com/docs/en/release-notes/overview#july-17-2026',
  },
  {
    id: 'our-approach-to-bioresilience',
    source: 'Google DeepMind',
    kind: 'company',
    title: '생물학적 위협에 대응하는 바이오리질리언스 접근법 공개',
    summary:
      '구글 딥마인드와 아이소모픽 랩스가 생물학적 위협에 대응하는 바이오리질리언스 ' +
      '접근법을 공개했다. 예방·탐지·대응 세 축으로 나눠 AlphaFold와 ' +
      'SynthID 같은 기존 기술을 배치하고, 12개월간 15곳 넘게 협력했다고 ' +
      '밝혔다.',
    publishedAt: '2026-07-16',
    category: 'Safety',
    signal: 'AI 생물보안',
    url: 'https://deepmind.google/blog/our-approach-to-bioresilience/',
  },
  {
    id: 'notebooklm-gemini-notebook',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'NotebookLM이 Gemini Notebook으로 바뀌고 코드 실행 지원',
    summary:
      '구글이 NotebookLM을 Gemini Notebook으로 이름을 바꾸고, ' +
      '노트북마다 코드를 실행할 수 있는 보안 클라우드 컴퓨터를 붙였다. 사용자는 ' +
      '3000만 명, 조직은 60만 곳을 넘었고 Gemini 앱과 양방향으로 ' +
      '동기화된다.',
    publishedAt: '2026-07-16',
    category: 'Product',
    signal: '제품 통합',
    url: 'https://blog.google/innovation-and-ai/products/gemini-notebook/notebooklm-gemini-notebook/',
  },
  {
    id: 'unlocking-self-improvement-gpt-red',
    source: 'OpenAI',
    kind: 'company',
    title: '내부 전용 자동 레드팀 모델 GPT-Red 공개',
    summary:
      '오픈AI가 내부 전용 자동 레드팀 모델 GPT-Red를 공개했다. 사람 레드팀이 ' +
      '13% 성공한 시나리오에서 84%를 뚫었고, 이 모델의 공격을 학습에 넣은 ' +
      'GPT-5.6 Sol은 직접 프롬프트 인젝션 실패율이 0.05%까지 내려갔다.',
    publishedAt: '2026-07-15',
    category: 'Safety',
    signal: '자동 레드팀',
    url: 'https://openai.com/index/unlocking-self-improvement-gpt-red',
  },
  {
    id: 'advancing-ai-safety-state-federal',
    source: 'OpenAI',
    kind: 'company',
    title: '주·연방 차원에서 진전되는 미국의 AI 안전 규제',
    summary:
      '오픈AI가 주·연방·국제 세 층위의 AI 안전 규제 흐름을 정리한 글을 냈다. ' +
      '캘리포니아·뉴욕·일리노이 법안의 공통 요소를 사실상의 국가 표준으로 보고, 8월 ' +
      '초 완성을 목표로 하는 연방 사이버 테스트 프레임워크를 지지한다고 밝혔다.',
    publishedAt: '2026-07-15',
    category: 'Safety',
    signal: '프런티어 규제',
    url: 'https://openai.com/index/advancing-ai-safety-through-state-and-federal-action',
  },
  {
    id: 'steel-river-arkansas',
    source: 'Google DeepMind',
    kind: 'company',
    title: '구글 역대 최대 태양광·배터리 프로젝트 Steel River 착공',
    summary:
      '구글이 아칸소 미시시피 카운티에 자사 최대 태양광·배터리 프로젝트인 Steel ' +
      'River Energy Center를 착공했다. 완공 시 태양광 2.5GWdc와 ' +
      '배터리 2.9GWh 규모이며 전체 가동 목표는 2029년이다.',
    publishedAt: '2026-07-14',
    category: 'Infrastructure',
    signal: '에너지 증설',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/global-network/steel-river-arkansas/',
  },
  {
    id: 'claude-for-teachers',
    source: 'Anthropic',
    kind: 'company',
    title: '교사 무료 제공 프로그램 Claude for Teachers 공개',
    summary:
      'Anthropic이 미국 K-12 교사에게 프리미엄 Claude를 무료 제공하는 ' +
      'Claude for Teachers를 공개했다. 50개 주 학업 기준에 맞춘 ' +
      '커리큘럼 연결과 교수용 스킬 라이브러리를 함께 제공한다.',
    publishedAt: '2026-07-14',
    category: 'Product',
    signal: '교육 현장 AI',
    url: 'https://www.anthropic.com/news/claude-for-teachers',
  },
  {
    id: 'canadian-ai-research',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 캐나다 AI 연구에 1,000만 달러 지원',
    summary:
      'Anthropic이 캐나다 연구기관 8곳에 1,000만 캐나다달러를 지원한다고 ' +
      '밝혔다. Amii·Mila·Vector 등이 대상이며, 세 기관은 이번 여름 ' +
      'Anthropic for Startups 프로그램에도 추가된다.',
    publishedAt: '2026-07-14',
    category: 'Corporate',
    signal: '연구 지원금',
    url: 'https://www.anthropic.com/news/canadian-ai-research',
  },
  {
    id: 'reflect-with-claude',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude 사용 패턴을 돌아보는 기능 Reflect 베타 공개',
    summary:
      'Anthropic이 Claude 사용 패턴을 정리해 보여 주는 Reflect를 ' +
      '베타로 공개했다. 메모리를 켠 Free·Pro·Max 사용자가 웹과 데스크톱 앱 ' +
      '설정에서 쓸 수 있다.',
    publishedAt: '2026-07-09',
    category: 'Product',
    signal: 'AI 웰빙',
    url: 'https://www.anthropic.com/news/reflect-with-claude',
  },
  {
    id: 'gpt-5-6-microsoft-365-copilot',
    source: 'OpenAI',
    kind: 'company',
    title: 'GPT-5.6, Microsoft 365 Copilot의 기본 모델로 적용',
    summary:
      'GPT-5.6이 Microsoft 365 Copilot의 기본 모델로 적용된다고 ' +
      'OpenAI가 밝혔다. ' +
      'Word·Excel·PowerPoint·Chat·Cowork에서 이 모델을 쓰게 ' +
      '되며, Microsoft는 OpenAI API로 직접 접속해 제공한다.',
    publishedAt: '2026-07-09',
    category: 'Product',
    signal: '기업 공급 확대',
    url: 'https://openai.com/index/gpt-5-6-preferred-model-microsoft-365-copilot',
  },
  {
    id: 'gpt-5-6',
    source: 'OpenAI',
    kind: 'model',
    title: 'GPT-5.6 제품군 정식 출시, Sol·Terra·Luna 세 등급',
    summary:
      'OpenAI가 제한 프리뷰를 마친 GPT-5.6 제품군을 정식 출시했다. 대표 ' +
      '모델 Sol, 균형형 Terra, 최저가 Luna 세 등급이며 ' +
      'ChatGPT·Codex·API에 24시간에 걸쳐 배포된다.',
    publishedAt: '2026-07-09',
    category: 'Frontier',
    signal: '모델 경제성',
    url: 'https://openai.com/index/gpt-5-6',
    model: {
      family: 'GPT',
      name: 'GPT-5.6',
      kind: '모델 패밀리',
      status: '공개',
      useCase: '장기 실행 에이전트 업무',
      headline:
        'Sol·Terra·Luna 세 등급으로 갈라진 OpenAI의 새 플래그십 계열',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'chatgpt-most-ambitious-work',
    source: 'OpenAI',
    kind: 'company',
    title: '몇 시간짜리 작업을 이어가는 에이전트 ChatGPT Work 공개',
    summary:
      'OpenAI가 앱과 파일을 오가며 몇 시간 동안 작업을 이어가는 에이전트 ' +
      'ChatGPT Work를 공개했다. GPT-5.6을 기반으로 하며, 데스크톱 ' +
      '앱에 Codex와 내장 브라우저가 통합된다.',
    publishedAt: '2026-07-09',
    category: 'Product',
    signal: '에이전틱 작업 공간',
    url: 'https://openai.com/index/chatgpt-for-your-most-ambitious-work',
  },
  {
    id: 'bio-bug-bounty',
    source: 'OpenAI',
    kind: 'company',
    title: 'GPT-5.5 대상 바이오 버그 바운티 참가자 모집',
    summary:
      'OpenAI가 GPT-5.5를 대상으로 한 바이오 버그 바운티 참가자를 ' +
      '모집한다. 다섯 개 생물 안전 질문을 하나의 프롬프트로 모두 통과하는 범용 ' +
      '탈옥을 찾는 것이 과제다.',
    publishedAt: '2026-07-09',
    category: 'Safety',
    signal: '바이오 레드팀',
    url: 'https://openai.com/index/bio-bug-bounty',
  },
  {
    id: 'ben-bernanke',
    source: 'Anthropic',
    kind: 'company',
    title: 'Ben Bernanke, Anthropic 장기 이익 신탁 트러스티로 선임',
    summary:
      'Anthropic이 벤 버냉키 전 연준 의장을 장기 이익 신탁(LTBT) ' +
      '트러스티로 선임했다. LTBT는 Anthropic 이사회 구성원을 임명할 권한을 ' +
      '가진 독립 감독 기구다.',
    publishedAt: '2026-07-09',
    category: 'Corporate',
    signal: 'AI 거버넌스',
    url: 'https://www.anthropic.com/news/ben-bernanke',
  },
  {
    id: 'alphaevolve-on-cloud',
    source: 'Google DeepMind',
    kind: 'company',
    title: '최적화 에이전트 AlphaEvolve, Google Cloud 전체에 공개',
    summary:
      'Google이 알고리즘 최적화 에이전트 AlphaEvolve를 모든 Google ' +
      'Cloud 고객에게 일반 공개했다. Gemini Enterprise Agent ' +
      'Platform을 통해 제공되며 2025년 12월 비공개 프리뷰를 거쳤다.',
    publishedAt: '2026-07-09',
    category: 'Product',
    signal: '기업용 에이전트',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/google-cloud/alphaevolve-on-cloud/',
  },
  {
    id: 'signal-noise-coding-evals',
    source: 'OpenAI',
    kind: 'company',
    title: '코딩 벤치마크 SWE-Bench Pro 감사, 과제 30%에 결함',
    summary:
      'OpenAI가 코딩 벤치마크 SWE-Bench Pro를 감사해 공개 데이터세트 ' +
      '731개 작업 중 약 30%에 결함이 있다고 밝혔다. 자동 파이프라인은 ' +
      '200개, 사람 검토는 249개를 결함으로 분류했고 OpenAI는 이 벤치마크 ' +
      '전환 권고를 철회했다.',
    publishedAt: '2026-07-08',
    category: 'Research',
    signal: '벤치마크 신뢰성',
    url: 'https://openai.com/index/separating-signal-from-noise-coding-evaluations',
  },
  {
    id: 'introducing-gpt-live',
    source: 'OpenAI',
    kind: 'model',
    title: '듣고 말하기를 동시에 하는 음성 모델 GPT-Live 공개',
    summary:
      'OpenAI가 차세대 음성 모델 GPT-Live를 공개하고 ChatGPT 음성 ' +
      '대화의 기본 모델로 적용했다. 듣기와 말하기를 동시에 처리하는 풀 듀플렉스 ' +
      '구조이며, 검색·추론이 필요한 작업은 백그라운드의 GPT-5.5에 위임한다.',
    publishedAt: '2026-07-08',
    category: 'Multimodal',
    signal: '실시간 음성',
    url: 'https://openai.com/index/introducing-gpt-live',
    model: {
      family: 'GPT',
      name: 'GPT-Live',
      kind: '모델 패밀리',
      status: '공개',
      useCase: '실시간 음성 대화',
      headline:
        '듣기와 말하기를 동시에 하고 어려운 질문은 GPT-5.5에 넘기는 음성 전용 ' +
        '계층',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'government-national-security-partnerships',
    source: 'OpenAI',
    kind: 'company',
    title: '정부·국가 안보 파트너십에 적용할 원칙 공개',
    summary:
      'OpenAI가 정부·국가 안보 파트너십에 적용할 국가 안보 원칙을 공개했다. ' +
      '지난 한 달간 한국·일본·호주·캐나다·EU 기관 등과 사이버 방어 파트너십을 ' +
      '맺었고, 기존 전쟁부 계약의 세 가지 사용 제한도 이 원칙과 함께 적용된다.',
    publishedAt: '2026-07-08',
    category: 'Safety',
    signal: '국가안보 AI',
    url: 'https://openai.com/index/government-national-security-partnerships',
  },
  {
    id: 'expanding-managed-agents-gemini-api',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini API Managed Agents에 백그라운드 실행·원격 MCP 추가',
    summary:
      '구글이 Gemini API의 Managed Agents에 백그라운드 실행, 원격 ' +
      'MCP 서버 연결, 커스텀 함수 호출, 자격 증명 갱신 네 가지를 추가했다. ' +
      '에이전트는 antigravity-preview-05-2026 프리뷰 모델로 ' +
      '동작한다.',
    publishedAt: '2026-07-07',
    category: 'Product',
    signal: '관리형 에이전트',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/expanding-managed-agents-gemini-api/',
  },
  {
    id: 'deepmind-a24-research-partnership',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind와 A24, 첫 연구 파트너십 발표',
    summary:
      '구글 딥마인드와 A24가 연구 중심 파트너십을 발표했다. 여러 프로젝트에 걸친 ' +
      'R&D 협업으로 A24 필름메이커가 도구 개발 과정에 직접 참여하며, 구글은 ' +
      'A24에 투자도 단행했다.',
    publishedAt: '2026-07-03',
    category: 'Corporate',
    signal: '창작 도구 개발',
    url: 'https://deepmind.google/blog/google-deepmind-and-a24-announce-first-of-its-kind-research-partnership/',
  },
  {
    id: 'fable-safeguards-jailbreak-framework',
    source: 'Anthropic',
    kind: 'company',
    title: 'Fable 5의 사이버 안전장치와 탈옥 등급 체계 CJS 공개',
    summary:
      '앤트로픽이 Fable 5의 사이버 안전장치 구성과 탈옥 심각도 등급 체계 ' +
      'CJS를 공개했다. 사이버 관련 요청을 금지·고위험 이중용도·저위험 ' +
      '이중용도·무해 네 갈래로 나눠 분류기가 차단 여부를 판단한다.',
    publishedAt: '2026-07-02',
    category: 'Safety',
    signal: '사이버 안전장치',
    url: 'https://www.anthropic.com/news/fable-safeguards-jailbreak-framework',
  },
  {
    id: 'redeploying-fable-5',
    source: 'Anthropic',
    kind: 'model',
    title: '수출 통제 해제로 Claude Fable 5 전 세계 재배포',
    summary:
      '미국 정부가 6월 30일 수출 통제를 해제하면서 앤트로픽이 클로드 페이블 5와 ' +
      '미토스 5를 7월 1일부터 전 세계에 다시 배포한다. 우회 기법을 막는 분류기를 ' +
      '넣었고 차단된 요청은 오푸스 4.8로 넘어간다.',
    publishedAt: '2026-06-30',
    category: 'Frontier',
    signal: '수출 통제',
    url: 'https://www.anthropic.com/news/redeploying-fable-5',
  },
  {
    id: 'introducing-genebench-pro',
    source: 'OpenAI',
    kind: 'company',
    title: '계산생물학 판단력을 재는 벤치마크 GeneBench-Pro 공개',
    summary:
      'OpenAI가 계산생물학의 판단력을 측정하는 벤치마크 GeneBench-Pro를 ' +
      '공개했다. 10개 도메인에 걸친 129문제로 구성되며, 자사 최고 성능 모델인 ' +
      'GPT-5.6 Sol의 통과율은 28.7%다.',
    publishedAt: '2026-06-30',
    category: 'Research',
    signal: '과학 벤치마크',
    url: 'https://openai.com/index/introducing-genebench-pro',
  },
  {
    id: 'gemini-spark-updates-june-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini Spark, macOS 앱 베타와 앱 연동 추가',
    summary:
      '구글이 제미나이 스파크의 macOS 앱을 베타로 열고 데스크톱 작업 자동화를 ' +
      '붙였다. 커스텀 MCP 연결과 캔바·드롭박스 등 앱 연동, 실시간 주제 추적도 ' +
      '함께 추가했다.',
    publishedAt: '2026-06-30',
    category: 'Product',
    signal: '데스크톱 에이전트',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/gemini-spark-updates-june-2026/',
  },
  {
    id: 'gemini-omni-flash-nano-banana-2-lite',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Nano Banana 2 Lite와 Gemini Omni Flash 출시',
    summary:
      '구글이 이미지 모델 나노 바나나 2 라이트와 영상 모델 제미나이 옴니 플래시를 ' +
      '내놨다. 라이트는 1K 이미지 한 장을 4초에 만들고 장당 0.034달러, 옴니 ' +
      '플래시는 출력 1초당 0.10달러다.',
    publishedAt: '2026-06-30',
    category: 'Multimodal',
    signal: '생성 미디어 가격',
    url: 'https://deepmind.google/blog/start-building-with-nano-banana-2-lite-and-gemini-omni-flash/',
    model: {
      family: 'Gemini',
      name: 'Nano Banana 2 Lite · Gemini Omni Flash',
      kind: '모델 패밀리',
      status: '공개',
      useCase: '대량 이미지·영상 생성',
      headline:
        '이미지 4초, 영상 1초당 0.10달러까지 내려온 생성형 미디어 라인',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'claude-sonnet-5',
    source: 'Anthropic',
    kind: 'model',
    title: '에이전트형 모델 Claude Sonnet 5 공개',
    summary:
      '앤트로픽이 클로드 소네트 5를 공개했다. 추론·도구 사용·코딩을 끌어올린 ' +
      '에이전트형 모델로, 8월 31일까지 100만 토큰당 입력 2달러·출력 10달러의 ' +
      '도입 가격이 적용된다.',
    publishedAt: '2026-06-30',
    category: 'Frontier',
    signal: '에이전틱 모델',
    url: 'https://www.anthropic.com/news/claude-sonnet-5',
    model: {
      family: 'Claude',
      name: 'Claude Sonnet 5',
      kind: '신규 모델',
      status: '공개',
      useCase: '자율 실행 에이전트',
      headline:
        '오푸스급 성능을 소네트 가격대로 끌어내린 에이전트 모델',
      logo: 'assets/claude.svg',
      tone: 'claude',
    },
  },
  {
    id: 'claude-science-ai-workbench',
    source: 'Anthropic',
    kind: 'company',
    title: '과학 연구용 워크벤치 Claude Science 베타 공개',
    summary:
      '앤트로픽이 과학 연구용 워크벤치 클로드 사이언스를 베타로 공개했다. ' +
      '유전체·단백체 등 60여 개 스킬과 데이터베이스를 미리 붙여 문헌 분석부터 ' +
      '그림·원고 수정까지 한 환경에서 처리한다.',
    publishedAt: '2026-06-30',
    category: 'Product',
    signal: '과학 에이전트',
    url: 'https://www.anthropic.com/news/claude-science-ai-workbench',
  },
  {
    id: 'personal-intelligence-nano-banana-us-expansion',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini 앱 개인화 이미지 생성, 미국 사용자 전체로 확대',
    summary:
      '제미나이 앱의 개인화 이미지 생성이 미국의 대상 사용자 전체로 확대됐다. ' +
      '지메일·구글 포토·유튜브·검색을 연결하면 짧은 프롬프트만으로 본인 사진을 반영한 ' +
      '이미지를 만든다.',
    publishedAt: '2026-06-29',
    category: 'Product',
    signal: '개인 컨텍스트',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/personal-intelligence-nano-banana-us-expansion/',
  },
  {
    id: 'hp-frontier-partnership',
    source: 'OpenAI',
    kind: 'company',
    title: 'HP, OpenAI Frontier 파트너십 전사 확대',
    summary:
      'HP가 파일럿을 거쳐 OpenAI Frontier 전략적 파트너십을 전사 규모로 ' +
      '확대한다고 발표했다. 고객·파트너 대응, 기기 텔레메트리 분석, 임직원 생산성, ' +
      '소프트웨어 개발 영역에 AI를 배치한다.',
    publishedAt: '2026-06-28',
    category: 'Product',
    signal: '기업용 AI',
    url: 'https://openai.com/index/hp-frontier-partnership',
  },
  {
    id: 'previewing-gpt-5-6-sol',
    source: 'OpenAI',
    kind: 'model',
    title: 'GPT-5.6 Sol·Terra·Luna 제한 프리뷰 공개',
    summary:
      'OpenAI가 GPT-5.6 계열 Sol·Terra·Luna를 제한 프리뷰로 ' +
      '공개했다. 신뢰할 수 있는 소수 파트너에게 API와 Codex로 먼저 제공하며, ' +
      '몇 주 안에 더 넓게 공개할 계획이다.',
    publishedAt: '2026-06-26',
    category: 'Frontier',
    signal: '프런티어 모델군',
    url: 'https://openai.com/index/previewing-gpt-5-6-sol',
    model: {
      family: 'GPT',
      name: 'GPT-5.6 Sol',
      kind: '모델 패밀리',
      status: '제한 공개',
      useCase: '코딩·사이버보안·생물학 에이전트 작업',
      headline:
        'Sol·Terra·Luna 세 등급으로 나뉜 GPT-5.6 세대의 첫 공개',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'jalapeno-inference-chip',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI·Broadcom, LLM 추론 전용 칩 Jalapeño 공개',
    summary:
      'OpenAI와 Broadcom이 첫 자체 추론 가속기 Jalapeño를 ' +
      '공개했다. LLM 추론 전용으로 처음부터 새로 설계했으며 2026년 말 첫 ' +
      '배포를 목표로 한다.',
    publishedAt: '2026-06-24',
    category: 'Infrastructure',
    signal: '자체 칩',
    url: 'https://openai.com/index/openai-broadcom-jalapeno-inference-chip',
  },
  {
    id: 'computer-use-gemini-3-5-flash',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Gemini 3.5 Flash에 컴퓨터 사용 기능 내장',
    summary:
      'Google이 컴퓨터 사용 기능을 Gemini 3.5 Flash의 내장 도구로 ' +
      '넣었다. 기존에는 Gemini 2.5 기반 별도 모델로만 쓸 수 있던 기능이다.',
    publishedAt: '2026-06-24',
    category: 'Frontier',
    signal: '컴퓨터 사용 에이전트',
    url: 'https://deepmind.google/blog/introducing-computer-use-in-gemini-3-5-flash/',
  },
  {
    id: 'shared-standards-for-advanced-ai',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, AI 공통 표준 만들 Appia Foundation 공동 설립',
    summary:
      'OpenAI가 리눅스 재단이 호스팅하는 Appia Foundation 공동 ' +
      '설립에 참여했다. 국제 표준과 기존 프레임워크를 AI 가치사슬 전반의 평가 ' +
      '기준으로 옮기는 개방형 사양을 만든다.',
    publishedAt: '2026-06-23',
    category: 'Safety',
    signal: 'AI 표준',
    url: 'https://openai.com/index/helping-build-shared-standards-for-advanced-ai',
  },
  {
    id: 'claude-tag',
    source: 'Anthropic',
    kind: 'company',
    title: 'Slack에서 @Claude 호출해 업무 맡기는 Claude Tag 베타',
    summary:
      'Anthropic이 Slack에서 @Claude를 태그해 업무를 맡기는 ' +
      'Claude Tag를 베타 공개했다. Enterprise·Team 고객이 ' +
      '당일부터 쓸 수 있고 Opus 4.8에서 동작한다.',
    publishedAt: '2026-06-23',
    category: 'Product',
    signal: '기업용 에이전트',
    url: 'https://www.anthropic.com/news/introducing-claude-tag',
  },
  {
    id: 'interactions-api-ga',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Interactions API 정식 출시, Gemini 기본 인터페이스로',
    summary:
      'Google이 Interactions API를 정식 출시하고 Gemini ' +
      '모델·에이전트의 기본 인터페이스로 삼았다. 2025년 12월 공개 베타를 거쳐 ' +
      '스키마가 고정됐다.',
    publishedAt: '2026-06-22',
    category: 'Product',
    signal: '에이전트 플랫폼 전환',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/interactions-api-general-availability/',
  },
  {
    id: 'daybreak-securing-the-world',
    source: 'OpenAI',
    kind: 'company',
    title: '취약점 발견에서 패치 자동화까지, 보안 도구 Daybreak 공개',
    summary:
      'OpenAI가 취약점 발견을 넘어 패치 자동화로 범위를 넓힌 Daybreak를 ' +
      '공개했다. Codex Security 플러그인 업데이트와 ' +
      'GPT-5.5-Cyber 정식 버전을 함께 내놨다.',
    publishedAt: '2026-06-22',
    category: 'Product',
    signal: 'AI 사이버 방어',
    url: 'https://openai.com/index/daybreak-securing-the-world',
  },
  {
    id: 'health-intelligence-in-chatgpt',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT의 건강 관련 응답 품질 개선',
    summary:
      'OpenAI가 GPT-5.5 Instant의 건강 관련 응답 개선 결과를 ' +
      '공개했다. 난도 높은 건강 평가에서 자사 프런티어 Thinking 모델에 준하는 ' +
      '수준에 도달했다고 밝혔다.',
    publishedAt: '2026-06-18',
    category: 'Product',
    signal: '건강 AI',
    url: 'https://openai.com/index/improving-health-intelligence-in-chatgpt',
  },
  {
    id: 'diagnose-rare-childhood-diseases',
    source: 'OpenAI',
    kind: 'company',
    title: 'AI로 어린이 희귀 유전질환 진단을 돕는 연구',
    summary:
      '보스턴 아동병원·하버드·OpenAI 연구진이 o3 Deep Research로 ' +
      '미해결 희귀질환 376건을 재분석했다. 전문가 검토와 임상 확진을 거쳐 ' +
      '18건에서 진단이 확정됐다.',
    publishedAt: '2026-06-18',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://openai.com/index/diagnose-rare-childhood-diseases',
  },
  {
    id: 'chatgpt-enterprise-spend-controls',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT Enterprise에 사용량 분석과 지출 제어 추가',
    summary:
      'OpenAI가 ChatGPT Enterprise에 크레딧 사용 분석과 지출 제어 ' +
      '기능을 추가했다. 관리자가 사용자·제품·모델 단위로 크레딧 소비를 나눠 볼 수 ' +
      '있다.',
    publishedAt: '2026-06-18',
    category: 'Product',
    signal: '기업 관리 기능',
    url: 'https://openai.com/index/chatgpt-enterprise-spend-controls',
  },
  {
    id: 'seoul-office-korean-ai-ecosystem',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 서울에 오피스 개소',
    summary:
      '앤스로픽이 서울 오피스를 열고 과학기술정보통신부와 AI 안전·사이버보안 협력 ' +
      'MOU를 맺었다. 네이버·삼성SDS·LG CNS·넥슨 등 국내 기업의 클로드 ' +
      '도입 현황과 대학·스타트업 지원 계획도 함께 공개했다.',
    publishedAt: '2026-06-17',
    category: 'Corporate',
    signal: '한국 시장 진출',
    url: 'https://www.anthropic.com/news/seoul-office-partnerships-korean-ai-ecosystem',
  },
  {
    id: 'introducing-life-sci-bench',
    source: 'OpenAI',
    kind: 'company',
    title: '생명과학 연구 능력을 재는 벤치마크 LifeSciBench 공개',
    summary:
      'OpenAI가 생명과학 연구 과업을 다루는 벤치마크 LifeSciBench를 ' +
      '공개했다. 박사급 연구자들이 7개 워크플로·7개 생물학 분야에 걸쳐 750개 ' +
      '과업을 작성했고, 채점은 과업별 세부 평가 기준으로 이뤄진다.',
    publishedAt: '2026-06-17',
    category: 'Research',
    signal: '생명과학 벤치마크',
    url: 'https://openai.com/index/introducing-life-sci-bench',
  },
  {
    id: 'amie-for-disease-management-in-nature',
    source: 'Google DeepMind',
    kind: 'company',
    title: '의료 AI AMIE가 만성질환 관리를 도울 수 있다는 연구',
    summary:
      '구글이 의료 AI 연구 시스템 AMIE를 진단에서 만성질환 장기 관리로 확장한 ' +
      '연구를 네이처에 실었다. 환자 역할 배우를 쓴 블라인드 비교에서 1차 진료의 ' +
      '21명과 관리 추론 능력을 견줬다.',
    publishedAt: '2026-06-17',
    category: 'Research',
    signal: '의료 AI',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-research/amie-for-disease-management-in-nature/',
  },
  {
    id: 'ai-chemist-improves-reaction',
    source: 'OpenAI',
    kind: 'company',
    title: '거의 자율적인 AI 화학자, 의약화학 난반응 수율 개선',
    summary:
      'OpenAI가 Molecule.one의 에이전트형 화학 AI Maria에 ' +
      'GPT-5.4를 연결해 Chan-Lam 결합 반응을 개선한 결과를 공개했다. ' +
      '모델이 제안한 TEMPO 첨가 조건에서 시험 설폰아미드의 83%, 보론산의 ' +
      '88%에서 수율이 올랐다.',
    publishedAt: '2026-06-17',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://openai.com/index/ai-chemist-improves-reaction',
  },
  {
    id: 'securing-the-future-of-ai-agents',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'AI 에이전트의 미래를 안전하게 지키는 일',
    summary:
      '구글 딥마인드가 사내 AI 에이전트 운영 기준인 AI Control ' +
      'Roadmap과 정책용 문서 \'Three Layers of Agent ' +
      'Security\'를 공개했다. 내부 에이전트를 잠재적 내부자 위협으로 보고 감시 ' +
      '계층을 덧붙이는 방식이다.',
    publishedAt: '2026-06-16',
    category: 'Safety',
    signal: '에이전트 보안',
    url: 'https://deepmind.google/blog/securing-the-future-of-ai-agents/',
  },
  {
    id: 'deployment-simulation',
    source: 'OpenAI',
    kind: 'company',
    title: '출시 전 모델 행동을 배포 시뮬레이션으로 예측',
    summary:
      'OpenAI가 출시 전 모델 행동을 예측하는 \'배포 시뮬레이션\' 방법을 ' +
      '공개했다. 과거 실서비스 대화에서 어시스턴트 응답만 후보 모델로 다시 생성해 ' +
      '바람직하지 않은 행동의 발생률을 추정한다.',
    publishedAt: '2026-06-16',
    category: 'Research',
    signal: '안전성 평가',
    url: 'https://openai.com/index/deployment-simulation',
  },
  {
    id: 'alabama-investment-june-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 앨라배마 투자 확대와 지역사회 지원 발표',
    summary:
      '구글이 앨라배마 잭슨 카운티 데이터센터 캠퍼스 확장에 2026~2027년 15억 ' +
      '달러를 투입한다고 밝혔다. 전력·인프라 비용은 전액 자체 부담하며 지역 ' +
      '에너지·교육 지원 프로그램도 함께 내놨다.',
    publishedAt: '2026-06-15',
    category: 'Infrastructure',
    signal: '데이터센터 증설',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/global-network/alabama-investment-june-2026/',
  },
  {
    id: 'introducing-openai-partner-network',
    source: 'OpenAI',
    kind: 'company',
    title: '파트너사 지원 프로그램 OpenAI Partner Network 공개',
    summary:
      'OpenAI가 파트너사의 솔루션 구축·판매·제공을 지원하는 OpenAI 파트너 ' +
      '네트워크를 발표했다. 생태계에 1억 5천만 달러를 투자하고 2026년 말까지 ' +
      '인증 컨설턴트 30만 명 양성을 목표로 한다.',
    publishedAt: '2026-06-14',
    category: 'Corporate',
    signal: '기업 파트너',
    url: 'https://openai.com/index/introducing-openai-partner-network',
  },
  {
    id: 'fable-mythos-access',
    source: 'Anthropic',
    kind: 'company',
    title: '미국 정부 지시에 따른 Fable 5·Mythos 5 접근 차단 성명',
    summary:
      '앤트로픽이 미국 정부의 수출 통제 지시에 따라 Fable 5와 Mythos 5 ' +
      '접근을 전 세계 모든 사용자에 대해 차단했다고 밝혔다. 나머지 앤트로픽 모델은 ' +
      '영향을 받지 않으며 복구를 추진 중이라고 했다.',
    publishedAt: '2026-06-12',
    category: 'Safety',
    signal: '수출 통제 조치',
    url: 'https://www.anthropic.com/news/fable-mythos-access',
  },
  {
    id: 'combatting-ai-scams',
    source: 'Google DeepMind',
    kind: 'company',
    title: '보안·입법 등으로 AI 사기에 대응하는 방법',
    summary:
      '구글이 중국 기반 사이버범죄 조직 \'Outsider Enterprise\'를 ' +
      '상대로 민사 소송을 냈다고 밝혔다. FBI와 공조하고 통신 3사와 문자 차단을 ' +
      '이어가며 사기 대응 법안 7건을 지지한다는 내용도 함께 공개했다.',
    publishedAt: '2026-06-12',
    category: 'Safety',
    signal: 'AI 사기 단속',
    url: 'https://blog.google/innovation-and-ai/technology/safety-security/combatting-ai-scams/',
  },
  {
    id: 'anthropic-public-record',
    source: 'Anthropic',
    kind: 'company',
    title: '첫 Anthropic Public Record 결과 공개',
    summary:
      '앤트로픽이 미국인 51,993명을 대상으로 한 여론조사 시리즈 ' +
      '\'Anthropic Public Record\'의 첫 결과를 공개했다. AI에 ' +
      '대한 기대와 우려, 규제 선호를 항목별 응답 비율로 정리했다.',
    publishedAt: '2026-06-12',
    category: 'Corporate',
    signal: '여론 데이터',
    url: 'https://www.anthropic.com/news/anthropic-public-record',
  },
  {
    id: 'openai-to-acquire-ona',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 클라우드 개발환경 기업 Ona 인수',
    summary:
      'OpenAI가 클라우드 개발환경 기업 Ona를 인수한다고 발표했다. Ona의 ' +
      '보안 실행·오케스트레이션 기술을 Codex에 붙여, 기기를 꺼도 고객 클라우드 ' +
      '안에서 에이전트가 작업을 이어가도록 만들겠다는 계획이다.',
    publishedAt: '2026-06-11',
    category: 'Corporate',
    signal: '상시 에이전트 런타임',
    url: 'https://openai.com/index/openai-to-acquire-ona',
  },
  {
    id: 'eu-trustworthy-ai-ecosystem',
    source: 'OpenAI',
    kind: 'company',
    title: '유럽의 신뢰할 수 있는 AI 생태계 조성에 지지 표명',
    summary:
      'OpenAI가 유럽위원회의 AI 생성 콘텐츠 투명성 실천규약에 지지를 표명했다. ' +
      'EU AI Act 이행 단계로 보고, 자사 관련 제품에 적용되는 요건을 ' +
      '준수하겠다고 밝혔다.',
    publishedAt: '2026-06-11',
    category: 'Safety',
    signal: '콘텐츠 출처 표시',
    url: 'https://openai.com/index/supporting-eu-trustworthy-ai-ecosystem',
  },
  {
    id: 'prc-linked-influence-operations',
    source: 'OpenAI',
    kind: 'company',
    title: '중국 연계 영향력 공작이 미국 AI 논쟁을 겨냥하다',
    summary:
      'OpenAI가 중국에서 유래한 것으로 추정되는 ChatGPT 계정 두 집단을 ' +
      '차단하고 조사 보고서를 냈다. 두 집단은 미국의 AI·기술 정책 논쟁을 겨냥한 ' +
      '소셜미디어 댓글과 이미지를 생성했다.',
    publishedAt: '2026-06-10',
    category: 'Safety',
    signal: '영향력 공작',
    url: 'https://openai.com/index/prc-linked-influence-operations-ai-debates',
  },
  {
    id: 'openai-on-oracle-cloud',
    source: 'OpenAI',
    kind: 'company',
    title: 'Oracle 클라우드 약정으로 OpenAI 모델과 Codex 사용',
    summary:
      'OpenAI와 Oracle이 OCI 고객에게 기존 클라우드 약정으로 OpenAI ' +
      '프런티어 모델과 Codex를 쓸 수 있게 한다고 발표했다. 적격 Oracle ' +
      'Universal Credits를 그대로 사용하며 몇 주 내 제공을 시작한다.',
    publishedAt: '2026-06-10',
    category: 'Product',
    signal: '기업 조달',
    url: 'https://openai.com/index/openai-on-oracle-cloud',
  },
  {
    id: 'multi-agent-ai-safety-research',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind, 멀티 에이전트 AI 안전 연구에 투자',
    summary:
      '구글 딥마인드가 파트너들과 함께 멀티 에이전트 AI 안전 연구에 최대 1000만 ' +
      '달러를 지원하는 공모를 열었다. 서로 다른 조직이 만든 에이전트들이 상호작용할 ' +
      '때 생기는 문제를 네 영역으로 나눠 다룬다.',
    publishedAt: '2026-06-10',
    category: 'Safety',
    signal: '멀티 에이전트 안전',
    url: 'https://deepmind.google/blog/investing-in-multi-agent-ai-safety-research/',
  },
  {
    id: 'diffusiongemma',
    source: 'Google DeepMind',
    kind: 'model',
    title: '텍스트 생성 4배 빠른 DiffusionGemma 공개',
    summary:
      '구글이 텍스트 디퓨전 방식의 오픈 웨이트 모델 DiffusionGemma를 ' +
      '공개했다. 토큰을 하나씩 잇는 대신 블록 단위로 병렬 생성해 자기회귀 모델보다 ' +
      '최대 4배 빠른 생성 속도를 낸다.',
    publishedAt: '2026-06-10',
    category: 'Open',
    signal: '텍스트 디퓨전 모델',
    url: 'https://deepmind.google/blog/diffusiongemma-4x-faster-text-generation/',
    model: {
      family: 'Gemini',
      name: 'DiffusionGemma',
      kind: '신규 모델',
      status: '공개',
      useCase: '저지연 텍스트 생성·코드 인필',
      headline:
        '26B MoE에 활성 3.8B, H100 초당 1000토큰을 내는 오픈 웨이트 ' +
        '디퓨전 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'industrial-policy-intelligence-age',
    source: 'OpenAI',
    kind: 'company',
    title: 'AI 인텔리전스 시대를 위한 산업 정책',
    summary:
      'OpenAI가 \'인텔리전스 시대를 위한 산업 정책\' 제안서를 공개했다. 완성된 ' +
      '권고안이 아닌 논의의 출발점이라고 밝혔고, 아이디어를 발전시킬 펠로십·보조금 ' +
      '파일럿을 함께 운영한다.',
    publishedAt: '2026-06-09',
    category: 'Safety',
    signal: 'AI 산업 정책',
    url: 'https://openai.com/index/industrial-policy-for-the-intelligence-age',
  },
  {
    id: 'gemma-unified-multimodal',
    source: 'Google DeepMind',
    kind: 'model',
    title: '인코더 없는 통합 멀티모달 모델 Gemma 4 12B 공개',
    summary:
      '구글이 인코더 없이 이미지와 오디오를 함께 처리하는 오픈 모델 Gemma 4 ' +
      '12B를 공개했다. 중간 크기 Gemma 중 처음으로 네이티브 오디오 입력을 ' +
      '지원하며 Apache 2.0 라이선스로 배포된다.',
    publishedAt: '2026-06-09',
    category: 'Open',
    signal: '오픈 멀티모달 모델',
    url: 'https://deepmind.google/blog/introducing-gemma-4-12b-a-unified-encoder-free-multimodal-model/',
  },
  {
    id: 'gemini-live-translate',
    source: 'Google DeepMind',
    kind: 'model',
    title: '실시간 음성 번역 모델 Gemini 3.5 Live Translate 공개',
    summary:
      '구글이 실시간 음성 대 음성 번역 모델 Gemini 3.5 Live ' +
      'Translate를 공개했다. 70개 이상 언어를 자동 감지해 화자의 억양과 ' +
      '속도, 음높이를 유지한 음성으로 옮기며 개발자용 공개 프리뷰가 시작됐다.',
    publishedAt: '2026-06-09',
    category: 'Multimodal',
    signal: '실시간 음성 AI',
    url: 'https://deepmind.google/blog/fluid-natural-voice-translation-with-gemini-35-live-translate/',
    model: {
      family: 'Gemini',
      name: 'Gemini 3.5 Live Translate',
      kind: '신규 모델',
      status: '공개',
      useCase: '실시간 음성 번역',
      headline:
        '70개 언어를 억양까지 살려 옮기는 음성 번역 전용 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'claude-fable-mythos',
    source: 'Anthropic',
    kind: 'model',
    title: 'Claude Fable 5와 Mythos 5 공개',
    summary:
      '앤스로픽이 Claude Fable 5와 Claude Mythos 5를 발표했다. ' +
      '둘은 같은 기반 모델이며 안전장치를 적용한 Fable 5는 6월 9일 API에 ' +
      '올랐고, 일부 영역 안전장치를 푼 Mythos 5는 제한 배포된다.',
    publishedAt: '2026-06-09',
    category: 'Frontier',
    signal: '프런티어 모델 접근',
    url: 'https://www.anthropic.com/news/claude-fable-5-mythos-5',
    model: {
      family: 'Claude',
      name: 'Claude Fable 5 · Mythos 5',
      kind: '모델 패밀리',
      status: '공개',
      useCase: '장기 실행 에이전트',
      headline:
        '안전장치 유무로 갈린 두 모델, Fable 5는 API에 즉시 공개',
      logo: 'assets/claude.svg',
      tone: 'claude',
    },
  },
  {
    id: 'openai-submits-confidential-s-1',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, SEC에 S-1 초안 비공개 제출',
    summary:
      'OpenAI가 SEC에 비공개로 S-1 초안을 제출했다고 밝혔다. 상장 시점은 ' +
      '정하지 않았고, 비상장 상태에서 하기 쉬운 일들이 남아 있어 시간이 걸릴 수 ' +
      '있다고 설명했다.',
    publishedAt: '2026-06-08',
    category: 'Corporate',
    signal: '상장 서류 제출',
    url: 'https://openai.com/index/openai-submits-confidential-s-1',
  },
  {
    id: 'fraud-scams-advisory-june',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 2026년 6월 사기·스캠 자문 보고서 공개',
    summary:
      '구글이 2026년 6월 사기·스캠 자문 보고서를 냈다. 캘린더 초대를 이용한 ' +
      '피싱, AI 암호화폐 투자 사기, 경찰 사칭 디지털 체포 같은 수법을 정리하고 ' +
      '대응 조치를 함께 밝혔다.',
    publishedAt: '2026-06-08',
    category: 'Safety',
    signal: '사기 위협 동향',
    url: 'https://blog.google/innovation-and-ai/technology/safety-security/fraud-scams-advisory-june-2026/',
  },
  {
    id: 'economic-research-exchange',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI Economic Research Exchange 출범',
    summary:
      'OpenAI가 AI의 경제적 영향을 다루는 외부 연구를 지원하는 Economic ' +
      'Research Exchange를 시작했다. 선정된 연구자는 OpenAI ' +
      'Economic Research와 프로젝트 단위로 협업한다.',
    publishedAt: '2026-06-08',
    category: 'Corporate',
    signal: '경제 연구',
    url: 'https://openai.com/index/economic-research-exchange',
  },
  {
    id: 'built-to-benefit-everyone-our-plan',
    source: 'OpenAI',
    kind: 'company',
    title: '모두에게 이로운 AI, OpenAI가 밝힌 계획',
    summary:
      '샘 올트먼과 야쿠프 파호츠키가 OpenAI의 방향을 정리한 글을 냈다. AI를 ' +
      '소수에 집중시키지 않고 넓게 쓰이게 하는 것을 첫 번째 약속으로 내걸고, 완전 ' +
      '자동화는 목표가 아니라고 못 박았다.',
    publishedAt: '2026-06-08',
    category: 'Corporate',
    signal: 'AI 접근성',
    url: 'https://openai.com/index/built-to-benefit-everyone-our-plan',
  },
  {
    id: 'bringing-gemini-models-to-apple-developers',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, Apple 개발자에게 최신 Gemini 모델 공개',
    summary:
      '구글이 애플 Foundation Models 프레임워크를 통해 클라우드 ' +
      'Gemini 모델을 애플 개발자에게 열었다. 온디바이스 모델과 같은 API로 ' +
      '호출해 로컬과 클라우드 추론을 바꿔 쓸 수 있으며 프리뷰로 제공된다.',
    publishedAt: '2026-06-08',
    category: 'Product',
    signal: '플랫폼 배포',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/bringing-gemini-models-to-apple-developers/',
  },
  {
    id: 'quantization-aware-training-gemma',
    source: 'Google DeepMind',
    kind: 'model',
    title: '모바일·노트북용 Gemma 4 QAT 양자화 모델 공개',
    summary:
      '구글이 Gemma 4 계열의 양자화 인식 학습(QAT) 체크포인트를 공개했다. ' +
      'E2B·E4B·12B·26B MoE에 Q4_0을 적용했고 엣지 기기 전용 포맷도 ' +
      '함께 배포한다.',
    publishedAt: '2026-06-05',
    category: 'Open',
    signal: '온디바이스 추론',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/quantization-aware-training-gemma-4/',
  },
  {
    id: 'meitner-energy-center',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 텍사스에 데이터센터 Meitner Energy Center 신설',
    summary:
      '구글이 파트너 인터섹트와 함께 텍사스 그레이·로버츠 카운티에 Meitner ' +
      'Energy Center를 짓는다고 밝혔다. 데이터센터를 새 발전 설비와 같은 ' +
      '부지에 두고 전용 청정 전력으로 수요를 충당하는 방식이다.',
    publishedAt: '2026-06-04',
    category: 'Infrastructure',
    signal: '컴퓨트 증설',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/global-network/meitner-energy-center/',
  },
  {
    id: 'chatgpt-memory-dreaming',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT 기억을 개선하는 새 기능 Dreaming',
    summary:
      'OpenAI가 ChatGPT 메모리를 배경에서 종합하는 \'드리밍\' 기반 새 ' +
      '시스템으로 교체한다. 미국 Plus·Pro 사용자에게 먼저 적용하고 이후 다른 ' +
      '국가와 Free·Go 사용자로 넓힌다.',
    publishedAt: '2026-06-04',
    category: 'Product',
    signal: 'ChatGPT 기억',
    url: 'https://openai.com/index/chatgpt-memory-dreaming',
  },
  {
    id: 'build-kaggle-benchmarks-locally',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Kaggle, AI 벤치마크를 로컬에서 만드는 CLI·SDK 공개',
    summary:
      'Kaggle Benchmarks 평가 과제를 웹 화면이 아니라 로컬 개발 ' +
      '환경에서 만들 수 있게 됐다. CLI와 kaggle-benchmarks SDK로 ' +
      '과제를 작성·푸시·실행·내려받고, 코딩 에이전트에 맡길 수도 있다.',
    publishedAt: '2026-06-04',
    category: 'Research',
    signal: '평가 도구',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/build-kaggle--benchmarks-locally/',
  },
  {
    id: 'biodefense-in-the-intelligence-age',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, AI 시대의 생물방어 행동 계획 발표',
    summary:
      'OpenAI가 AI를 활용한 생물학적 방어 역량 강화를 위한 행동 계획을 ' +
      '내놓았다. 위협의 조기 탐지, 대응 수단의 신속한 개발, 위기 대응 조율을 ' +
      '목표로 제시했다.',
    publishedAt: '2026-06-04',
    category: 'Safety',
    signal: 'AI 생물보안',
    url: 'https://openai.com/index/biodefense-in-the-intelligence-age',
  },
  {
    id: 'services-track-partner-hub',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Partner Network에 서비스 트랙과 파트너 허브 추가',
    summary:
      '앤트로픽이 Claude 파트너 네트워크에 서비스 트랙과 파트너 허브를 추가했다. ' +
      '인증 인력 수, 프로덕션 배포 고객 수, 공개 사례 수로 등급을 나누고 허브에서 ' +
      '매일 현황을 갱신한다.',
    publishedAt: '2026-06-03',
    category: 'Corporate',
    signal: '파트너 생태계',
    url: 'https://www.anthropic.com/news/services-track-partner-hub',
  },
  {
    id: 'public-policy-agenda',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 자사 공공 정책 의제 문서로 공개',
    summary:
      'OpenAI가 자사의 공공 정책 의제를 문서로 정리해 공개했다. 프런티어 모델 ' +
      '안전, 청소년 보호, 교육과 AI 리터러시, 노동 전환, 딥페이크와 콘텐츠 ' +
      '출처, AI 인프라와 에너지까지 우선순위별로 지지하는 정책을 밝혔다.',
    publishedAt: '2026-06-03',
    category: 'Safety',
    signal: 'AI 정책',
    url: 'https://openai.com/index/public-policy-agenda',
  },
  {
    id: 'gpt-rosalind-new-capabilities',
    source: 'OpenAI',
    kind: 'model',
    title: '생명과학 모델 GPT-Rosalind, 새 기능 추가',
    summary:
      'OpenAI가 생명과학 전용 모델 GPT-Rosalind를 업데이트해 리서치 ' +
      '프리뷰로 제공한다. 의약화학·유전체 분석과 실험실 작업 지원 성능을 높였고 적격 ' +
      '기관 대상 접근을 전 세계로 넓혔다.',
    publishedAt: '2026-06-03',
    category: 'Domain',
    signal: '생명과학 모델',
    url: 'https://openai.com/index/introducing-new-capabilities-to-gpt-rosalind',
    model: {
      family: 'GPT',
      name: 'GPT-Rosalind',
      kind: '연구 프리뷰',
      status: '제한 공개',
      useCase: '신약 개발·유전체 분석 연구',
      headline:
        '의약화학과 유전체 분석에 특화된 생명과학 전용 모델의 업데이트',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'frontier-safety-blueprint',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 프런티어 AI 민주적 거버넌스 청사진 공개',
    summary:
      'OpenAI가 미국 연방 차원의 프런티어 AI 거버넌스 청사진을 공개했다. ' +
      '주(州) 안전법에서 형성된 합의를 국가 프레임워크로 끌어올리고, CAISI를 ' +
      '연방 정부의 프런티어 AI 안전 주무 기관으로 강화하며, 정부 전반의 회복력 ' +
      '계획을 가동하는 세 갈래 전략을 담았다.',
    publishedAt: '2026-06-03',
    category: 'Safety',
    signal: '프런티어 거버넌스',
    url: 'https://openai.com/index/frontier-safety-blueprint',
  },
  {
    id: 'dreambeans',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Labs, 매일 개인화 이야기 만드는 앱 Dreambeans',
    summary:
      '구글 랩스가 실험 앱 Dreambeans를 안드로이드·iOS에 미국 먼저 냈다. ' +
      'Gmail·캘린더·사진·유튜브·검색 기록을 엮어 매일 개인화된 이야기와 ' +
      '일러스트를 만들어 준다.',
    publishedAt: '2026-06-03',
    category: 'Product',
    signal: '개인용 AI',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-labs/dreambeans/',
  },
  {
    id: 'ai-enabled-cyber-threats-mitre-attack',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, AI 사이버 위협 1년치를 MITRE ATT&CK에 매핑',
    summary:
      '앤트로픽이 2025년 3월부터 1년간 악성 사이버 활동으로 차단한 계정 ' +
      '832개를 분석해 MITRE ATT&CK 프레임워크에 매핑한 결과를 공개했다. ' +
      '중간 위험 이상으로 분류된 행위자 비율은 앞 6개월 33%에서 뒤 6개월 ' +
      '56%로 올랐다.',
    publishedAt: '2026-06-03',
    category: 'Safety',
    signal: 'AI 위협 인텔리전스',
    url: 'https://www.anthropic.com/news/AI-enabled-cyber-threats-mitre-attack',
  },
  {
    id: 'google-data-center-sweden',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 스웨덴 호른달에 새 데이터센터 착공',
    summary:
      '구글이 스웨덴 호른달에 데이터센터를 착공했다. Search와 구글 클라우드, ' +
      '유튜브를 지원하는 시설로 직접 고용 100명을 만들고 지역 사업에 500만 유로 ' +
      '기금을 내놓는다.',
    publishedAt: '2026-06-02',
    category: 'Infrastructure',
    signal: '컴퓨트 증설',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/global-network/blue-yellow-and-green-google-invests-in-its-first-data-center-in-sweden/',
  },
  {
    id: 'expanding-project-glasswing',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 보안 취약점 탐색 Project Glasswing 확대',
    summary:
      '앤트로픽이 중요 소프트웨어의 보안 취약점을 찾는 Project ' +
      'Glasswing에 약 150개 조직을 추가한다. 기존 참가 기관들은 이미 ' +
      '고위험·치명 등급 취약점 1만 건 이상을 찾아냈다.',
    publishedAt: '2026-06-02',
    category: 'Safety',
    signal: 'AI 사이버 방어',
    url: 'https://www.anthropic.com/news/expanding-project-glasswing',
  },
  {
    id: 'codex-for-knowledge-work',
    source: 'OpenAI',
    kind: 'company',
    title: 'Codex, 모두를 위한 생산성 도구로',
    summary:
      'OpenAI가 Codex 사용 실태를 담은 보고서 \'지식 업무의 다음 시대\'를 ' +
      '냈다. 주간 사용자 500만 명 가운데 약 20%가 개발자가 아닌 지식 ' +
      '노동자이며, 이 집단이 3배 빠르게 늘고 있다.',
    publishedAt: '2026-06-02',
    category: 'Product',
    signal: '지식 노동 확산',
    url: 'https://openai.com/index/codex-for-knowledge-work',
  },
  {
    id: 'codex-for-every-role-tool-workflow',
    source: 'OpenAI',
    kind: 'company',
    title: 'Codex에 역할별 플러그인 6종과 Sites 프리뷰 추가',
    summary:
      'OpenAI가 Codex에 역할별 플러그인 6종과 주석 기능을 추가하고, ' +
      '결과물을 웹사이트·앱으로 만들어 공유하는 Sites를 프리뷰로 내놨다. 플러그인 ' +
      '6종은 62개 앱과 110개 기술을 함께 제공한다.',
    publishedAt: '2026-06-02',
    category: 'Product',
    signal: '지식 노동 에이전트',
    url: 'https://openai.com/index/codex-for-every-role-tool-workflow',
  },
  {
    id: 'advancing-youth-safety-global-leadership',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 청소년 AI 안전 국제 연구소 설립 제안',
    summary:
      'OpenAI가 프랑스 에비앙 G7 정상회의를 앞두고 청소년 AI 안전을 다룰 ' +
      '국제 연구소 설립을 제안했다. 연령 확인, 연간 위험 평가, 부모 제어, 독립 ' +
      '감사 등 9개 원칙도 함께 제시했다.',
    publishedAt: '2026-06-02',
    category: 'Safety',
    signal: '청소년 AI 안전',
    url: 'https://openai.com/index/advancing-youth-safety-and-opportunity-through-global-leadership',
  },
  {
    id: 'tech-and-tariffs',
    source: 'OpenAI',
    kind: 'company',
    title: "미국 기술정책을 겨냥한 영향력 공작 'Tech and Tariffs'",
    summary:
      'OpenAI가 중국에서 시작된 것으로 보이는 ChatGPT 계정 묶음을 ' +
      '차단했다. 이들은 미국 기술정책과 관세를 비판하는 영문 댓글과 트럼프 대통령만 ' +
      '등장하는 만평을 만들어 가짜로 보이는 X 계정으로 올렸다.',
    publishedAt: '2026-06-01',
    category: 'Safety',
    signal: '영향력 공작',
    url: 'https://openai.com/index/disrupting-malicious-uses-of-ai-tech-and-tariffs',
  },
  {
    id: 'stargate-michigan-data-center',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 미시간에 1GW Stargate 데이터센터 The Barn 착공',
    summary:
      'OpenAI가 미시간주 세일린에 1GW 규모 데이터센터 캠퍼스 The Barn을 ' +
      '착공했다. Oracle, Related Digital, Walbridge가 함께 ' +
      '참여하며 Stargate 프로그램의 일부다.',
    publishedAt: '2026-06-01',
    category: 'Infrastructure',
    signal: '컴퓨트 증설',
    url: 'https://openai.com/index/stargate-michigan-data-center',
  },
  {
    id: 'our-views-on-ai-policy-advocacy',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, AI 정책과 정치 후원에 대한 입장 공개',
    summary:
      'OpenAI가 정치 자금에 관한 입장을 공개했다. 슈퍼 PAC이나 직원 자금 ' +
      'PAC에 기부한 적이 없고 정치 후보·캠페인 후원도 하지 않았으며, 방침이 ' +
      '바뀌면 공개하겠다고 밝혔다.',
    publishedAt: '2026-06-01',
    category: 'Safety',
    signal: 'AI 정책',
    url: 'https://openai.com/index/our-views-on-ai-policy-and-political-advocacy',
  },
  {
    id: 'openai-models-and-codex-on-aws',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI 프런티어 모델과 Codex, AWS에서 정식 제공',
    summary:
      'OpenAI 프런티어 모델과 Codex가 AWS에서 정식 제공된다. Amazon ' +
      'Bedrock으로 모델을 쓰고 Codex도 AWS 환경에서 돌릴 수 있으며, ' +
      '상용과 정부 클라우드 리전을 모두 지원한다.',
    publishedAt: '2026-06-01',
    category: 'Product',
    signal: '기업 공급 확대',
    url: 'https://openai.com/index/openai-frontier-models-and-codex-are-now-available-on-aws',
  },
  {
    id: 'data-center-bandwagon',
    source: 'OpenAI',
    kind: 'company',
    title: "미국을 겨냥한 영향력 공작 'Data Center Bandwagon'",
    summary:
      'OpenAI가 중국발로 추정되는 ChatGPT 계정 묶음을 차단했다. 이들은 ' +
      '미국인 행세를 하며 데이터센터와 AI가 전기 요금을 올린다는 영문 댓글과 ' +
      '이미지를 만들어 X에 올렸다.',
    publishedAt: '2026-06-01',
    category: 'Safety',
    signal: '비밀 영향력 공작',
    url: 'https://openai.com/index/disrupting-malicious-uses-of-ai-data-center-bandwagon',
  },
  {
    id: 'confidential-draft-s1-sec',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, SEC에 S-1 초안 비공개 제출',
    summary:
      'Anthropic이 2026년 6월 1일 보통주 기업공개를 위한 S-1 ' +
      '등록신고서 초안을 SEC에 비공개로 제출했다. SEC 심사가 끝나면 상장을 ' +
      '선택할 수 있게 되며 실제 진행은 시장 상황에 달렸다고 밝혔다.',
    publishedAt: '2026-06-01',
    category: 'Corporate',
    signal: '상장 서류 제출',
    url: 'https://www.anthropic.com/news/confidential-draft-s1-sec',
  },
  {
    id: 'third-party-evaluations',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 제3자 프런티어 모델 평가 권고안 공개',
    summary:
      'OpenAI가 프런티어 모델을 평가하는 제3자를 위한 권고안을 공개했다. 평가가 ' +
      '어떤 주장을 검증하는지 밝히고, 하네스 선택과 타당성 점검을 결과와 함께 ' +
      '보고하라는 내용이다.',
    publishedAt: '2026-05-29',
    category: 'Safety',
    signal: '평가 표준',
    url: 'https://openai.com/index/trustworthy-third-party-evaluations-foundations',
  },
  {
    id: 'rosalind-biodefense',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 생물방어 프로그램 Rosalind Biodefense 시작',
    summary:
      'OpenAI가 생명과학 추론 모델 GPT-Rosalind를 활용하는 ' +
      'Rosalind 생물방어 프로그램을 시작했다. 공중보건·생물방어 임무를 맡은 ' +
      '일부 미국 정부 기관과 동맹국 파트너로 GPT-Rosalind 신뢰 기반 ' +
      '액세스도 확대한다.',
    publishedAt: '2026-05-29',
    category: 'Safety',
    signal: '생물방어 접근',
    url: 'https://openai.com/index/strengthening-societal-resilience-with-rosalind-biodefense',
  },
  {
    id: 'series-h',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 시리즈 H 650억 달러 조달, 기업가치 9650억 달러',
    summary:
      'Anthropic이 시리즈 H로 650억 달러를 조달했다. 투자 후 기업가치는 ' +
      '9650억 달러이며, 자금은 안전·해석가능성 연구와 컴퓨트 확장, 제품·파트너십 ' +
      '확대에 쓴다.',
    publishedAt: '2026-05-28',
    category: 'Corporate',
    signal: '컴퓨트 증설',
    url: 'https://www.anthropic.com/news/series-h',
  },
  {
    id: 'frontier-governance-framework',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI Frontier Governance Framework 공개',
    summary:
      'OpenAI가 Frontier Governance Framework를 공개했다. ' +
      '캘리포니아 Transparency in Frontier AI Act와 EU AI ' +
      'Act 범용 AI 실천 강령 등 새 법적 요구사항에 자사 안전·보안 관행이 ' +
      '어떻게 대응하는지 정리한 문서다.',
    publishedAt: '2026-05-28',
    category: 'Safety',
    signal: 'AI 규제',
    url: 'https://openai.com/index/openai-frontier-governance-framework',
  },
  {
    id: 'claude-opus-4-8',
    source: 'Anthropic',
    kind: 'model',
    title: '가격 그대로 코딩 성능 올린 Claude Opus 4.8 공개',
    summary:
      'Anthropic이 Opus 4.7의 후속인 Claude Opus 4.8을 ' +
      '공개했다. 가격은 그대로 두고 코딩·에이전트 벤치마크를 끌어올렸으며, 노력 ' +
      '제어와 동적 워크플로 기능이 함께 출시됐다.',
    publishedAt: '2026-05-28',
    category: 'Frontier',
    signal: '에이전틱 모델',
    url: 'https://www.anthropic.com/news/claude-opus-4-8',
    model: {
      family: 'Claude',
      name: 'Claude Opus 4.8',
      kind: '신규 모델',
      status: '공개',
      useCase: '장기 실행 코딩 에이전트',
      headline:
        '가격 동결, 판단력과 정직성을 끌어올린 Opus 업그레이드',
      logo: 'assets/claude.svg',
      tone: 'claude',
    },
  },
  {
    id: 'milan-office-opening',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 유럽 여섯 번째 거점으로 밀라노 사무소 개소',
    summary:
      'Anthropic이 밀라노에 사무소를 연다. 런던·더블린·파리·취리히·뮌헨에 ' +
      '이은 여섯 번째 유럽 거점이며, 이탈리아 금융·제약·에너지 기업의 Claude ' +
      '도입 사례도 함께 공개했다.',
    publishedAt: '2026-05-27',
    category: 'Corporate',
    signal: '기업 사업 확장',
    url: 'https://www.anthropic.com/news/milan-office-opening',
  },
  {
    id: 'election-safeguards-2026',
    source: 'OpenAI',
    kind: 'company',
    title: '2026년 선거를 앞둔 OpenAI의 정보·안전 대책',
    summary:
      'OpenAI가 2026년 선거를 앞둔 대응책을 공개했다. 올가을 미국·브라질에서 ' +
      'AP통신 개표 결과를 ChatGPT에 제공하고, 선거 시스템 제조사에 사이버 ' +
      '방어 도구를 열며, 이번 주기 정치 광고는 받지 않는다.',
    publishedAt: '2026-05-27',
    category: 'Safety',
    signal: '선거 무결성',
    url: 'https://openai.com/index/election-safeguards-2026',
  },
  {
    id: 'anthropic-korea',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 서울 사무소 열고 대표이사에 KiYoung Choi 선임',
    summary:
      'Anthropic이 KiYoung Choi를 한국 대표이사로 선임하고 서울 ' +
      '사무소 개설을 알렸다. 아시아태평양 세 번째 거점으로, 국내 기업·스타트업 ' +
      '파트너십과 개발자 커뮤니티 지원을 맡는다.',
    publishedAt: '2026-05-26',
    category: 'Corporate',
    signal: '한국 진출',
    url: 'https://www.anthropic.com/news/kiyoung-choi-representative-director-anthropic-korea',
  },
  {
    id: 'folha-uol-partnership',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 브라질 Grupo Folha·UOL과 콘텐츠 제휴',
    summary:
      'OpenAI가 브라질 Grupo Folha·Grupo UOL과 콘텐츠 제휴를 ' +
      '맺었다. 브라질 첫 언론 제휴로, Folha de S.Paulo와 UOL의 ' +
      '보도가 출처 링크와 함께 ChatGPT 요약에 표시된다.',
    publishedAt: '2026-05-25',
    category: 'Product',
    signal: '미디어 라이선스',
    url: 'https://openai.com/index/grupo-folha-grupo-uol-partnership',
  },
  {
    id: 'the-next-phase-of-education-for-countries',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Education for Countries 확대와 싱가포르 합류',
    summary:
      'OpenAI가 올해 다보스에서 시작한 Education for ' +
      'Countries의 1차 코호트 진행 상황을 공개하고 싱가포르의 합류를 알렸다. ' +
      '국가별 배포 규모와 초기 조사 수치를 함께 내놨다.',
    publishedAt: '2026-05-20',
    category: 'Corporate',
    signal: '국가 AI 교육',
    url: 'https://openai.com/index/the-next-phase-of-education-for-countries',
  },
  {
    id: 'running-guide-agent',
    source: 'Google DeepMind',
    kind: 'company',
    title: '시각장애 러너를 소리로 안내하는 Running Guide 에이전트',
    summary:
      '구글 딥마인드가 시각장애·저시력 러너를 위한 Running Guide 에이전트를 ' +
      '공개했다. 가슴에 단 Pixel 10 Pro가 앞길을 보고 소리로 안내하며, ' +
      '온디바이스 분할 모델과 Gemma 4 E4B가 함께 돈다.',
    publishedAt: '2026-05-20',
    category: 'Product',
    signal: '온디바이스 에이전트',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-deepmind/running-guide-agent/',
  },
  {
    id: 'model-disproves-discrete-geometry-conjecture',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI 모델, 이산기하 핵심 추측을 반증',
    summary:
      'OpenAI가 내부 범용 추론 모델이 1946년 에르되시가 제기한 평면 단위거리 ' +
      '문제의 오랜 추측을 반증했다고 밝혔다. 외부 수학자들이 증명을 검증했고, 배경을 ' +
      '설명한 해설 논문도 함께 나왔다.',
    publishedAt: '2026-05-20',
    category: 'Research',
    signal: 'AI 수학 발견',
    url: 'https://openai.com/index/model-disproves-discrete-geometry-conjecture',
  },
  {
    id: 'google-beam-group-meetings',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Beam에 그룹 회의를 개선하는 새 실험',
    summary:
      '구글이 Beam에서 그룹 회의를 개선하는 실험을 공개했다. HP ' +
      'Dimension 디스플레이로 비Beam 기기 참가자를 실제 크기로 렌더링하고, ' +
      '공간 음향이 목소리를 화자 위치에 고정한다.',
    publishedAt: '2026-05-20',
    category: 'Product',
    signal: '몰입형 회의',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-research/google-beam-group-meetings/',
  },
  {
    id: 'stitch-updates',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Stitch에 실시간으로 디자인하는 새 방식 추가',
    summary:
      '구글이 디자인 도구 Stitch에 실시간 작업 기능을 넣었다. Stitch ' +
      'Agent가 수정 과정을 스트리밍으로 보여주고, 텍스트·음성·기존 코드베이스와 ' +
      '디자인 파일을 입력으로 받는다.',
    publishedAt: '2026-05-19',
    category: 'Product',
    signal: '에이전틱 디자인',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-updates/',
  },
  {
    id: 'pomelli-agentic-capabilities',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Pomelli에 브랜드 콘텐츠·웹사이트 제작 기능 추가',
    summary:
      '구글 랩스가 중소기업용 콘텐츠 도구 Pomelli에 에이전트 기능을 붙였다. ' +
      'Pomelli Agent가 브랜드 정체성을 잡아 주고, 이를 바탕으로 브랜드북과 ' +
      '웹사이트를 만들 수 있다.',
    publishedAt: '2026-05-19',
    category: 'Product',
    signal: '중소기업 콘텐츠 에이전트',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-labs/pomelli-agentic-capabilities/',
  },
  {
    id: 'next-evolution-gemini-app',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini 앱, 24시간 먼저 돕는 에이전트로 진화',
    summary:
      '구글이 I/O 2026에 맞춰 제미나이 앱을 개편했다. 새 디자인 Neural ' +
      'Expressive와 함께 Daily Brief, 24시간 도는 에이전트 ' +
      'Gemini Spark, 영상 생성 모델 Gemini Omni를 내놨다.',
    publishedAt: '2026-05-19',
    category: 'Product',
    signal: '선제형 에이전트',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/next-evolution-gemini-app/',
  },
  {
    id: 'managed-agents-gemini-api',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini API에 Managed Agents 프리뷰 공개',
    summary:
      '구글이 Gemini API에 Managed Agents를 프리뷰로 열었다. ' +
      'Gemini 3.5 Flash 기반 Antigravity 에이전트가 격리된 ' +
      '리눅스 샌드박스에서 코드를 실행하고 웹을 탐색한다.',
    publishedAt: '2026-05-19',
    category: 'Product',
    signal: '관리형 에이전트',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/managed-agents-gemini-api/',
  },
  {
    id: 'introducing-openai-for-singapore',
    source: 'OpenAI',
    kind: 'company',
    title: '싱가포르 정부와 함께 시작하는 OpenAI for Singapore',
    summary:
      'OpenAI가 싱가포르 디지털개발정보부(MDDI)와 함께 OpenAI for ' +
      'Singapore를 시작했다. 3억 싱가포르달러가 넘는 투자를 약속했고, 미국 ' +
      '밖 첫 응용 AI 랩을 싱가포르에 세운다.',
    publishedAt: '2026-05-19',
    category: 'Corporate',
    signal: '국가 AI 파트너십',
    url: 'https://openai.com/index/introducing-openai-for-singapore',
  },
  {
    id: 'flow-updates',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Flow에 새 에이전트와 모바일 앱, Gemini Omni 추가',
    summary:
      '구글이 Flow와 Flow Music에 Gemini Omni Flash와 ' +
      'Flow Agent를 넣었다. 자연어로 만든 도구를 다른 사용자와 공유할 수 ' +
      '있고, 모바일 앱과 함께 140개국 이상으로 확대됐다.',
    publishedAt: '2026-05-19',
    category: 'Product',
    signal: '생성형 미디어',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-labs/flow-updates/',
  },
  {
    id: 'blackstone-tpu-cloud',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Blackstone, Google과 합작한 새 TPU 클라우드 설립',
    summary:
      '블랙스톤이 구글과 합작해 새 TPU 클라우드 회사를 만든다고 발표했다. ' +
      '블랙스톤이 초기 지분 50억 달러를 넣고 구글이 TPU와 소프트웨어·서비스를 ' +
      '대며, 2027년 500MW 가동을 목표로 한다.',
    publishedAt: '2026-05-19',
    category: 'Infrastructure',
    signal: '컴퓨트 증설',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/google-cloud/blackstone-tpu-cloud/',
  },
  {
    id: 'advancing-content-provenance',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 더 투명한 AI 생태계 위한 콘텐츠 출처 표시 강화',
    summary:
      'OpenAI가 콘텐츠 출처 표시를 다층 구조로 강화했다. C2PA 적합 생성 ' +
      '제품 인증을 받고, 구글 딥마인드 SynthID 워터마크를 이미지에 넣으며, ' +
      '공개 검증 도구를 프리뷰로 열었다.',
    publishedAt: '2026-05-19',
    category: 'Safety',
    signal: '콘텐츠 출처 표시',
    url: 'https://openai.com/index/advancing-content-provenance',
  },
  {
    id: 'dell-codex-enterprise-partnership',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Dell과 Codex를 기업 하이브리드·온프레미스에 배포',
    summary:
      'OpenAI와 Dell이 Codex를 기업의 하이브리드·온프레미스 환경에 ' +
      '배포하기 위해 협력한다고 밝혔다. Codex를 Dell AI Data ' +
      'Platform과 연결해 사내에 저장·관리되는 데이터와 시스템 가까이에서 ' +
      '동작하도록 한다.',
    publishedAt: '2026-05-18',
    category: 'Infrastructure',
    signal: '기업 AI 인프라',
    url: 'https://openai.com/index/dell-codex-enterprise-partnership',
  },
  {
    id: 'anthropic-acquires-stainless',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, SDK 생성 도구 회사 Stainless 인수',
    summary:
      '앤트로픽이 SDK 생성 회사 Stainless를 인수한다. Stainless는 ' +
      'API 명세를 여러 언어의 SDK로 바꿔 주는 도구를 만들며, 앤트로픽 공식 ' +
      'SDK를 API 초기부터 전부 만들어 왔다.',
    publishedAt: '2026-05-18',
    category: 'Corporate',
    signal: 'MCP 생태계',
    url: 'https://www.anthropic.com/news/anthropic-acquires-stainless',
  },
  {
    id: 'project-genie-expands',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Project Genie와 Street View로 실제 장소를 시뮬레이션',
    summary:
      '구글이 Project Genie에 스트리트 뷰를 연결했다. 지도에서 실제 장소를 ' +
      '찍고 스타일을 골라 그 장소를 다시 그린 월드를 만들 수 있으며, Google ' +
      'AI Ultra 구독자에게 순차 제공된다.',
    publishedAt: '2026-05-17',
    category: 'Product',
    signal: '월드 모델',
    url: 'https://deepmind.google/blog/simulate-real-world-places-with-project-genie-and-street-view/',
  },
  {
    id: 'identifying-ai-generated-media-online',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 콘텐츠 제작·편집 이력 확인을 더 쉽게',
    summary:
      '구글이 SynthID 워터마크와 C2PA 콘텐츠 자격증명 검증을 ' +
      '검색·크롬·제미나이·픽셀·클라우드로 확대한다고 밝혔다. 클라우드에는 AI 콘텐츠 ' +
      '탐지 API를 신뢰 파트너 대상으로 내놓는다.',
    publishedAt: '2026-05-17',
    category: 'Safety',
    signal: '콘텐츠 출처 표시',
    url: 'https://deepmind.google/blog/making-it-easier-to-understand-how-content-was-created-and-edited/',
  },
  {
    id: 'google-antigravity-2',
    source: 'Google DeepMind',
    kind: 'company',
    title: '독립 데스크톱 앱이 된 Google Antigravity 2.0 공개',
    summary:
      '구글이 Antigravity 2.0을 IDE와 분리된 데스크톱 앱으로 내놨다. ' +
      '동적 서브에이전트와 비동기 작업 관리, cron 예약 실행이 들어갔고 ' +
      'macOS·리눅스·윈도우를 지원한다.',
    publishedAt: '2026-05-17',
    category: 'Product',
    signal: '에이전틱 코딩',
    url: 'https://deepmind.google/blog/introducing-google-antigravity-2-0/',
  },
  {
    id: 'gemini-omni',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Google, 멀티모달 모델 계열 Gemini Omni 공개',
    summary:
      '구글이 멀티모달 모델 계열 Gemini Omni를 공개하고 첫 모델로 Omni ' +
      'Flash를 내놨다. 이미지·오디오·영상·텍스트를 함께 입력받아 영상을 만들고 ' +
      '대화로 고칠 수 있다.',
    publishedAt: '2026-05-17',
    category: 'Multimodal',
    signal: '멀티모달 모델',
    url: 'https://deepmind.google/blog/introducing-gemini-omni/',
    model: {
      family: 'Gemini',
      name: 'Gemini Omni',
      kind: '모델 패밀리',
      status: '공개',
      useCase: '멀티모달 영상 생성·편집',
      headline:
        '이미지·오디오·영상·텍스트를 한꺼번에 받아 영상을 만들고 대화로 고치는 첫 ' +
        'Omni 계열',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'gemini-for-science',
    source: 'Google DeepMind',
    kind: 'company',
    title: '과학 연구용 AI 도구 묶음 Gemini for Science 공개',
    summary:
      '구글이 과학 연구용 도구 묶음 Gemini for Science를 공개했다. ' +
      '가설 생성, 계산 탐색, 문헌 정리 세 가지 실험 도구를 구글 랩스에서 순차 ' +
      '제공한다.',
    publishedAt: '2026-05-17',
    category: 'Product',
    signal: '과학 AI',
    url: 'https://deepmind.google/blog/gemini-for-science-ai-experiments-and-tools-for-a-new-era-of-discovery/',
  },
  {
    id: 'strengthening-singapores-ai-future',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind, 싱가포르 정부와 국가 AI 파트너십',
    summary:
      '구글 딥마인드가 싱가포르 정부와 국가 단위 AI 파트너십을 맺고 ' +
      '의료·과학·교육·지속가능성 프로그램을 시작한다. 지난해 문을 연 싱가포르 ' +
      '연구소를 기반으로 삼는다.',
    publishedAt: '2026-05-16',
    category: 'Corporate',
    signal: '국가 AI 파트너십',
    url: 'https://deepmind.google/blog/strengthening-singapores-ai-future-a-new-national-partnership/',
  },
  {
    id: 'malta-chatgpt-plus-partnership',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 몰타 전 국민에게 ChatGPT Plus 제공',
    summary:
      '오픈AI가 몰타 정부와 손잡고 전 국민에게 ChatGPT Plus를 제공한다. ' +
      '몰타대학교가 만든 AI 리터러시 과정을 수료하면 1년 무료 이용권이 주어진다.',
    publishedAt: '2026-05-16',
    category: 'Corporate',
    signal: '전국민 AI 보급',
    url: 'https://openai.com/index/malta-chatgpt-plus-partnership',
  },
  {
    id: 'personal-finance-chatgpt',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT에 계좌를 연결하는 개인 재무 기능 프리뷰',
    summary:
      '오픈AI가 ChatGPT에 금융 계좌를 연결해 지출·투자 현황을 보고 질문하는 ' +
      'Finances 기능을 프리뷰로 열었다. 미국 Pro 사용자가 웹과 iOS ' +
      '앱에서 먼저 쓸 수 있다.',
    publishedAt: '2026-05-15',
    category: 'Product',
    signal: '재무 어시스턴트',
    url: 'https://openai.com/index/personal-finance-chatgpt',
  },
  {
    id: 'gemini-3-5',
    source: 'Google DeepMind',
    kind: 'model',
    title: '행동하는 프런티어 지능, Gemini 3.5 계열 공개',
    summary:
      '구글이 제미나이 3.5 계열을 공개하고 첫 모델로 3.5 플래시를 출시했다. ' +
      '에이전트와 코딩에 초점을 맞췄으며 3.5 프로는 다음 달 배포 예정이다.',
    publishedAt: '2026-05-15',
    category: 'Frontier',
    signal: '에이전틱 모델',
    url: 'https://deepmind.google/blog/gemini-3-5-frontier-intelligence-with-action/',
    model: {
      family: 'Gemini',
      name: 'Gemini 3.5',
      kind: '모델 패밀리',
      status: '공개',
      useCase: '장기 실행 에이전트와 코딩',
      headline:
        '플래시부터 공개, 프로는 다음 달. 상위 라인을 벤치마크에서 넘었다.',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'work-with-codex-from-anywhere',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT 모바일 앱에서 어디서든 Codex 사용',
    summary:
      '오픈AI가 ChatGPT 모바일 앱에 Codex를 프리뷰로 넣었다. 노트북이나 ' +
      '원격 환경에서 도는 Codex 세션에 휴대폰으로 붙어 승인·검토·방향 전환을 할 ' +
      '수 있다.',
    publishedAt: '2026-05-14',
    category: 'Product',
    signal: '에이전틱 개발 도구',
    url: 'https://openai.com/index/work-with-codex-from-anywhere',
  },
  {
    id: 'gates-foundation-partnership',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 게이츠 재단과 4년 2억 달러 규모 파트너십',
    summary:
      '앤스로픽이 게이츠 재단과 4년간 2억 달러 규모 파트너십을 맺었다. 보조금과 ' +
      '클로드 크레딧, 기술 지원을 글로벌 보건·생명과학·교육·경제 이동성에 투입한다.',
    publishedAt: '2026-05-14',
    category: 'Corporate',
    signal: '이로운 활용',
    url: 'https://www.anthropic.com/news/gates-foundation-partnership',
  },
  {
    id: 'chatgpt-sensitive-conversations',
    source: 'OpenAI',
    kind: 'company',
    title: '민감한 대화의 맥락을 더 잘 읽는 ChatGPT 안전 업데이트',
    summary:
      '오픈AI가 대화가 이어지는 동안 서서히 드러나는 위험 신호를 ChatGPT가 ' +
      '인식하도록 안전 업데이트를 적용했다. 자살·자해와 타인 위해 시나리오가 ' +
      '대상이다.',
    publishedAt: '2026-05-14',
    category: 'Safety',
    signal: '모델 안전',
    url: 'https://openai.com/index/chatgpt-recognize-context-in-sensitive-conversations',
  },
  {
    id: 'tanstack-npm-supply-chain-attack',
    source: 'OpenAI',
    kind: 'company',
    title: 'TanStack npm 공급망 공격에 대한 OpenAI의 대응',
    summary:
      'OpenAI가 TanStack npm 공급망 공격의 영향과 대응을 공개했다. ' +
      '직원 기기 두 대가 영향을 받아 일부 사내 저장소에서 제한된 자격 증명이 ' +
      '유출됐고, 코드 서명 인증서를 교체하면서 macOS 사용자에게 앱 업데이트를 ' +
      '요구했다.',
    publishedAt: '2026-05-13',
    category: 'Safety',
    signal: '공급망 공격',
    url: 'https://openai.com/index/our-response-to-the-tanstack-npm-supply-chain-attack',
  },
  {
    id: 'claude-for-small-business',
    source: 'Anthropic',
    kind: 'company',
    title: '중소기업용 패키지 Claude for Small Business 공개',
    summary:
      '앤트로픽이 중소기업용 패키지 Claude for Small Business를 ' +
      '공개했다. Claude Cowork 안에서 토글로 설치하며, 재무·영업·인사 등 ' +
      '여섯 영역의 에이전트 워크플로 15종과 반복 작업 스킬 15종, 주요 업무 도구 ' +
      '커넥터가 들어간다.',
    publishedAt: '2026-05-13',
    category: 'Product',
    signal: '중소기업 에이전트',
    url: 'https://www.anthropic.com/news/claude-for-small-business',
  },
  {
    id: 'building-codex-windows-sandbox',
    source: 'OpenAI',
    kind: 'company',
    title: 'Windows에서 Codex를 돌리기 위한 샌드박스 직접 구현',
    summary:
      '오픈AI가 Windows용 Codex 샌드박스를 자체 구현한 과정을 공개했다. ' +
      'macOS Seatbelt나 리눅스 seccomp에 해당하는 기본 기능이 ' +
      'Windows에 없어 직접 만들어야 했다.',
    publishedAt: '2026-05-13',
    category: 'Infrastructure',
    signal: '에이전트 샌드박스',
    url: 'https://openai.com/index/building-codex-windows-sandbox',
  },
  {
    id: 'co-scientist-multi-agent',
    source: 'Google DeepMind',
    kind: 'model',
    title: '과학 연구를 돕는 다중 에이전트 시스템 Co-Scientist 공개',
    summary:
      '구글 딥마인드가 과학 가설을 세우고 검증하는 다중 에이전트 시스템 ' +
      'Co-Scientist를 공개했다. 제미나이를 기반으로 생성·반영·랭킹·진화 ' +
      '역할이 나뉜 에이전트가 가설을 만들고 토너먼트식 비교로 추리며, 연구 결과는 ' +
      '네이처에 실렸다.',
    publishedAt: '2026-05-12',
    category: 'Domain',
    signal: '과학 에이전트',
    url: 'https://deepmind.google/blog/co-scientist-a-multi-agent-ai-partner-to-accelerate-research/',
    model: {
      family: 'Gemini',
      name: 'Co-Scientist',
      kind: '연구 프리뷰',
      status: '제한 공개',
      useCase: '과학 가설 생성',
      headline:
        '제미나이 기반 에이전트들이 가설을 내고 서로 검증한다',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'repliqa-quantum-life-sciences',
    source: 'Google DeepMind',
    kind: 'company',
    title: '양자 과학과 AI를 생명과학에 적용하는 연구 프로그램 REPLIQA 시작',
    summary:
      '구글이 양자 과학과 AI를 생명과학에 적용하는 연구 프로그램 REPLIQA를 ' +
      '시작했다. Google.org가 1000만 달러를 지원하고 하버드·MIT를 ' +
      '포함한 대학 다섯 곳이 참여해 분자 수준의 생물학적 과정을 다룬다.',
    publishedAt: '2026-05-11',
    category: 'Research',
    signal: '양자 생명과학',
    url: 'https://blog.google/innovation-and-ai/models-and-research/quantum-computing/repliqa-quantum-computing-life-sciences/',
  },
  {
    id: 'openai-launches-the-deployment-company',
    source: 'OpenAI',
    kind: 'company',
    title: '기업 AI 도입 전담 회사 OpenAI Deployment Company 설립',
    summary:
      'OpenAI가 기업의 AI 도입을 전담하는 별도 회사 OpenAI ' +
      'Deployment Company를 세웠다. 프런티어 AI 배포 전문 ' +
      '엔지니어(FDE)를 고객사 안에 파견하는 조직이며, 초기 투자금은 40억 달러가 ' +
      '넘는다.',
    publishedAt: '2026-05-11',
    category: 'Corporate',
    signal: '기업 AI 도입',
    url: 'https://openai.com/index/openai-launches-the-deployment-company',
  },
  {
    id: 'google-threat-intelligence-group-report',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'AI 기반 위협과 방어를 정리한 구글 위협 인텔리전스 그룹 보고서',
    summary:
      '구글 위협 인텔리전스 그룹이 AI를 활용한 공격과 방어 현황을 정리한 보고서를 ' +
      '냈다. AI로 개발된 것으로 보이는 제로데이 익스플로잇을 처음 확인했고, 대규모 ' +
      '공격이 실행되기 전에 선제적으로 발견했다고 밝혔다.',
    publishedAt: '2026-05-11',
    category: 'Safety',
    signal: 'AI 위협 인텔리전스',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/google-cloud/google-threat-intelligence-group-report/',
  },
  {
    id: 'testing-ads-in-chatgpt',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT 광고 시험을 영국·일본·한국 등으로 확대',
    summary:
      'OpenAI가 ChatGPT 광고 시험을 확대한다고 밝혔다. 2월 미국의 로그인 ' +
      '성인 Free·Go 이용자로 시작해 캐나다·호주·뉴질랜드로 넓혔고, 이번에 ' +
      '영국·멕시코·브라질·일본·한국까지 파일럿을 확대할 계획을 알렸다.',
    publishedAt: '2026-05-07',
    category: 'Product',
    signal: 'ChatGPT 광고',
    url: 'https://openai.com/index/testing-ads-in-chatgpt',
  },
  {
    id: 'introducing-trusted-contact-in-chatgpt',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT에 신뢰 연락처 기능 Trusted Contact 도입',
    summary:
      'OpenAI가 ChatGPT에 선택형 안전 기능 Trusted Contact를 ' +
      '순차 출시했다. 성인 사용자가 신뢰하는 성인 한 명을 미리 지정해 두면, 자해 ' +
      '관련 심각한 안전 우려가 감지될 때 훈련된 검토를 거쳐 알림이 전달된다.',
    publishedAt: '2026-05-07',
    category: 'Product',
    signal: '소비자 안전',
    url: 'https://openai.com/index/introducing-trusted-contact-in-chatgpt',
  },
  {
    id: 'gpt-5-5-with-trusted-access-for-cyber',
    source: 'OpenAI',
    kind: 'model',
    title: '사이버 방어 전용 GPT-5.5-Cyber 한정 프리뷰 공개',
    summary:
      'OpenAI가 사이버 방어 전용 모델 GPT-5.5-Cyber를 핵심 인프라 ' +
      '방어자 대상 한정 프리뷰로 내놓았다. 함께 운영하는 신원 검증 프로그램 ' +
      'Trusted Access for Cyber를 거치면 GPT-5.5에서도 방어 ' +
      '작업에 대한 거부가 줄어든다.',
    publishedAt: '2026-05-07',
    category: 'Domain',
    signal: '사이버 방어 모델',
    url: 'https://openai.com/index/gpt-5-5-with-trusted-access-for-cyber',
    model: {
      family: 'GPT',
      name: 'GPT-5.5-Cyber',
      kind: '신규 모델',
      status: '제한 공개',
      useCase: '검증된 방어자의 사이버 보안 작업',
      headline:
        '레드팀·침투 테스트까지 허용 범위를 넓힌 사이버 전용 모델',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'alphaevolve-updates',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'AlphaEvolve, 연구를 넘어 실제 문제 해결로',
    summary:
      '구글이 Gemini 기반 진화 알고리즘 에이전트 AlphaEvolve의 공개 ' +
      '1년 성과를 짧게 정리했다. 연구를 넘어 유전체 분석과 재해 예측, 전력망 같은 ' +
      '실제 문제에 적용되고 있다고 밝혔다.',
    publishedAt: '2026-05-07',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/google-cloud/alphaevolve-updates/',
  },
  {
    id: 'advancing-voice-intelligence-api',
    source: 'OpenAI',
    kind: 'model',
    title: 'API에 실시간 음성 모델 GPT-Realtime-2 등 세 종 추가',
    summary:
      'OpenAI가 실시간 오디오 모델 세 종을 API에 추가했다. GPT-5급 ' +
      '추론을 갖춘 GPT-Realtime-2, 70개 넘는 입력 언어를 13개 언어로 ' +
      '옮기는 GPT-Realtime-Translate, 스트리밍 전사용 ' +
      'GPT-Realtime-Whisper다.',
    publishedAt: '2026-05-07',
    category: 'Multimodal',
    signal: '실시간 음성',
    url: 'https://openai.com/index/advancing-voice-intelligence-with-new-models-in-the-api',
    model: {
      family: 'GPT',
      name: 'GPT-Realtime-2',
      kind: '신규 모델',
      status: '공개',
      useCase: '실시간 음성 에이전트와 통역·전사',
      headline:
        'GPT-5급 추론과 128K 컨텍스트를 얹은 실시간 음성 모델',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'higher-limits-spacex',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude 사용 한도 상향과 SpaceX 컴퓨트 계약',
    summary:
      '앤트로픽이 스페이스X의 Colossus 1 데이터센터 용량을 전부 쓰기로 ' +
      '합의하고, 같은 날 Claude Code와 API 사용 한도를 올렸다. 새 ' +
      '용량은 300메가와트 이상 규모다.',
    publishedAt: '2026-05-06',
    category: 'Infrastructure',
    signal: '컴퓨트 증설',
    url: 'https://www.anthropic.com/news/higher-limits-spacex',
  },
  {
    id: 'believe-flow-music-partnership',
    source: 'Google DeepMind',
    kind: 'company',
    title: '구글, 음악 생성 도구 Flow Music을 Believe와 함께 공급',
    summary:
      '구글 랩스가 음악 생성 도구 Flow Music을 아티스트 개발사 ' +
      'Believe와 손잡고 공급한다. Believe와 TuneCore 소속 ' +
      '아티스트·프로듀서·작곡가가 Lyria 3 Pro 기반 도구를 쓰게 된다.',
    publishedAt: '2026-05-06',
    category: 'Product',
    signal: '음악 생성',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-labs/believe-flow-music-partnership/',
  },
  {
    id: 'alphaevolve-impact',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini 기반 코딩 에이전트 AlphaEvolve의 1년 성과',
    summary:
      '딥마인드가 Gemini 기반 코딩 에이전트 AlphaEvolve의 1년 성과를 ' +
      '수치와 함께 공개했다. 유전체·전력망·양자회로 결과를 제시하고 구글 클라우드를 ' +
      '통해 기업 고객에게 제공하기 시작했다.',
    publishedAt: '2026-05-06',
    category: 'Research',
    signal: '알고리즘 발견',
    url: 'https://deepmind.google/blog/alphaevolve-impact/',
  },
  {
    id: 'new-ways-to-buy-chatgpt-ads',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT 광고를 사는 새 방법, Ads Manager 베타 공개',
    summary:
      'OpenAI가 ChatGPT 광고 파일럿을 확대해 셀프서브 Ads Manager ' +
      '베타를 열고 대행사·기술 파트너 경로를 추가했다. CPM만 쓰던 입찰에 CPC가 ' +
      '더해졌고 전환 API와 픽셀 기반 측정도 함께 도입됐다.',
    publishedAt: '2026-05-05',
    category: 'Product',
    signal: 'ChatGPT 광고 플랫폼',
    url: 'https://openai.com/index/new-ways-to-buy-chatgpt-ads',
  },
  {
    id: 'multi-token-prediction-gemma-4',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Gemma 4 추론을 최대 3배 빠르게 하는 MTP 드래프터 공개',
    summary:
      '구글이 Gemma 4 계열에 붙는 멀티 토큰 예측(MTP) 드래프터를 공개했다. ' +
      '추측 디코딩으로 추론 속도가 최대 3배 빨라지며 출력 품질은 기존과 같고, ' +
      'Apache 2.0으로 Hugging Face와 Kaggle에 올라왔다.',
    publishedAt: '2026-05-05',
    category: 'Open',
    signal: '추론 가속',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/multi-token-prediction-gemma-4/',
  },
  {
    id: 'mrc-supercomputer-networking',
    source: 'OpenAI',
    kind: 'company',
    title: '대규모 AI 학습 네트워크용 프로토콜 MRC 공개',
    summary:
      'OpenAI가 AMD·브로드컴·인텔·마이크로소프트·엔비디아와 함께 만든 GPU ' +
      '네트워크 프로토콜 MRC를 공개했다. 대규모 학습 클러스터의 혼잡과 장애를 ' +
      '줄이는 규격을 Open Compute Project에 기여했다.',
    publishedAt: '2026-05-05',
    category: 'Research',
    signal: 'AI 네트워크 표준',
    url: 'https://openai.com/index/mrc-supercomputer-networking',
  },
  {
    id: 'gpt-5-5-instant-system-card',
    source: 'OpenAI',
    kind: 'company',
    title: 'GPT-5.5 Instant 시스템 카드 공개',
    summary:
      'OpenAI가 GPT-5.5 Instant의 시스템 카드를 공개했다. ' +
      'Instant 계열 중 처음으로 사이버보안과 생물·화학 항목에서 High ' +
      '역량으로 분류돼 그에 맞는 안전장치를 적용했다고 밝혔다.',
    publishedAt: '2026-05-05',
    category: 'Safety',
    signal: '모델 안전',
    url: 'https://openai.com/index/gpt-5-5-instant-system-card',
  },
  {
    id: 'gpt-5-5-instant',
    source: 'OpenAI',
    kind: 'model',
    title: '더 똑똑하고 개인화된 GPT-5.5 Instant 공개',
    summary:
      'OpenAI가 ChatGPT 기본 모델을 GPT-5.5 Instant로 ' +
      '교체했다. 고위험 분야 프롬프트에서 환각성 주장이 GPT-5.3 Instant ' +
      '대비 52.5% 줄었고, 개인화 맥락을 관리하는 메모리 소스도 함께 도입됐다.',
    publishedAt: '2026-05-05',
    category: 'Frontier',
    signal: '기본 모델 업그레이드',
    url: 'https://openai.com/index/gpt-5-5-instant',
    model: {
      family: 'GPT',
      name: 'GPT-5.5 Instant',
      kind: '신규 모델',
      status: '공개',
      useCase: '일상 대화와 빠른 응답',
      headline:
        'ChatGPT 기본 모델 자리를 넘겨받은 빠른 응답 계열의 새 버전',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'gemini-file-search-multimodal',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini API File Search, 멀티모달 색인 지원',
    summary:
      '구글이 Gemini API의 File Search에 멀티모달 색인을 추가했다. ' +
      'Gemini Embedding 2로 이미지와 텍스트를 함께 검색하고, 커스텀 ' +
      '메타데이터 필터와 페이지 단위 인용도 같이 들어갔다.',
    publishedAt: '2026-05-05',
    category: 'Product',
    signal: '멀티모달 RAG',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/expanded-gemini-api-file-search-multimodal-rag/',
  },
  {
    id: 'finance-agents',
    source: 'Anthropic',
    kind: 'company',
    title: '금융 업무용 Claude 에이전트 템플릿 공개',
    summary:
      '앤트로픽이 금융 업무용 에이전트 템플릿 10종과 데이터 커넥터를 공개했다. 유료 ' +
      '플랜의 Claude Cowork·Claude Code에서 플러그인으로 쓸 수 ' +
      '있고, Excel·PowerPoint·Word 애드인은 정식 출시됐다.',
    publishedAt: '2026-05-05',
    category: 'Product',
    signal: '금융 에이전트',
    url: 'https://www.anthropic.com/news/finance-agents',
  },
  {
    id: 'advancing-youth-safety-in-emea',
    source: 'OpenAI',
    kind: 'company',
    title: 'EMEA 청소년 안전 청사진과 첫 보조금 수혜 기관 12곳',
    summary:
      'OpenAI가 유럽 청소년 안전 청사진을 공개하고 EMEA Youth & ' +
      'Wellbeing 보조금의 첫 수혜 기관 12곳을 발표했다. 청사진은 정책 ' +
      '입안자를 위한 다섯 가지 축을 제시한다.',
    publishedAt: '2026-05-05',
    category: 'Safety',
    signal: '청소년 안전 정책',
    url: 'https://openai.com/index/advancing-youth-safety-in-emea',
  },
  {
    id: 'event-driven-webhooks',
    source: 'Google DeepMind',
    kind: 'company',
    title: '긴 작업을 위한 Gemini API 이벤트 기반 웹훅 추가',
    summary:
      '구글이 Gemini API에 이벤트 기반 웹훅을 추가했다. 오래 걸리는 작업이 ' +
      '끝나면 HTTP POST로 알려 주므로 폴링이 필요 없고, 최소 1회 전달을 ' +
      '보장하며 최대 24시간 재시도한다.',
    publishedAt: '2026-05-04',
    category: 'Product',
    signal: '이벤트 기반 API',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/event-driven-webhooks/',
  },
  {
    id: 'enterprise-ai-services-company',
    source: 'Anthropic',
    kind: 'company',
    title: '블랙스톤·골드만삭스와 엔터프라이즈 AI 서비스 회사 설립',
    summary:
      '앤트로픽이 블랙스톤·헬만앤프리드먼·골드만삭스와 함께 엔터프라이즈 AI 서비스 ' +
      '회사를 세운다. 중견기업의 핵심 업무에 Claude를 심는 일을 맡으며, ' +
      '앤트로픽 응용 AI 엔지니어가 함께 투입된다.',
    publishedAt: '2026-05-04',
    category: 'Corporate',
    signal: '기업 AI 도입',
    url: 'https://www.anthropic.com/news/enterprise-ai-services-company',
  },
  {
    id: 'oklahoma-energy-affordability-agreement',
    source: 'Google DeepMind',
    kind: 'company',
    title: '오클라호마 전기 요금을 지키는 구글의 에너지 협약',
    summary:
      '구글이 오클라호마 전력사 OG&E와 장기 에너지 협약을 맺었다. ' +
      '머스코기·스틸워터에 짓는 데이터센터 캠퍼스에 필요한 인프라 비용을 구글이 부담해 ' +
      '가정과 지역 사업체 요금으로 넘어가지 않게 한다.',
    publishedAt: '2026-04-30',
    category: 'Infrastructure',
    signal: '데이터센터 전력',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/global-network/oklahoma-energy-affordability-agreement/',
  },
  {
    id: 'ai-co-clinician',
    source: 'Google DeepMind',
    kind: 'model',
    title: '의사 감독 아래 진료를 돕는 AI co-clinician 공개',
    summary:
      '구글 딥마인드가 의사 감독 아래 환자를 돕는 임상 보조 AI 연구 이니셔티브 ' +
      'AI co-clinician을 공개했다. 근거 조회와 실시간 음성·영상 원격진료 ' +
      '두 방향으로 평가 결과를 함께 냈다.',
    publishedAt: '2026-04-30',
    category: 'Domain',
    signal: '임상 AI 에이전트',
    url: 'https://deepmind.google/blog/ai-co-clinician/',
    model: {
      family: 'Gemini',
      name: 'AI co-clinician',
      kind: '연구 프리뷰',
      status: '제한 공개',
      useCase: '임상 근거 조회·원격진료 보조',
      headline:
        '의사 감독 아래 실시간 음성·영상으로 환자를 돕는 연구 시스템',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'advanced-account-security',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT에 패스키 전용 고급 계정 보안 도입',
    summary:
      'OpenAI가 ChatGPT 계정용 선택형 보안 설정인 고급 계정 보안을 ' +
      '공개했다. 패스키·보안 키만 허용하고 이메일·SMS 복구를 막으며, 같은 ' +
      '로그인을 쓰는 Codex 계정에도 함께 적용된다.',
    publishedAt: '2026-04-30',
    category: 'Product',
    signal: '계정 보안',
    url: 'https://openai.com/index/advanced-account-security',
  },
  {
    id: 'generate-files-in-gemini',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini 앱에서 PDF·Word·Excel 파일 바로 생성',
    summary:
      '구글이 Gemini 앱 채팅 안에서 바로 파일을 만드는 기능을 열었다. PDF, ' +
      'Word, Excel, 구글 문서 등으로 내보낼 수 있고 전 세계 모든 ' +
      '사용자에게 제공된다.',
    publishedAt: '2026-04-29',
    category: 'Product',
    signal: '파일 생성',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/generate-files-in-gemini/',
  },
  {
    id: 'cybersecurity-in-the-intelligence-age',
    source: 'OpenAI',
    kind: 'company',
    title: '지능 시대의 사이버보안, OpenAI의 AI 방어 계획',
    summary:
      'OpenAI가 AI 기반 사이버 방어를 넓히기 위한 실행 계획을 내놨다. ' +
      '연방·주 정부와 주요 민간 조직의 보안·국가안보 전문가 논의를 바탕으로 다섯 개 ' +
      '축을 제시했다.',
    publishedAt: '2026-04-29',
    category: 'Safety',
    signal: 'AI 사이버 방어',
    url: 'https://openai.com/index/cybersecurity-in-the-intelligence-age',
  },
  {
    id: 'compute-infrastructure-intelligence-age',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 지능 시대를 위한 컴퓨트 인프라 구축 현황',
    summary:
      'OpenAI가 스타게이트 진행 상황을 공개했다. 2029년까지 미국 내 ' +
      '10GW를 확보하겠다던 목표를 1년 남짓 만에 넘겼고, 최근 90일 동안에만 ' +
      '3GW 이상을 더했다고 밝혔다.',
    publishedAt: '2026-04-29',
    category: 'Infrastructure',
    signal: '컴퓨트 증설',
    url: 'https://openai.com/index/building-the-compute-infrastructure-for-the-intelligence-age',
  },
  {
    id: 'our-commitment-to-community-safety',
    source: 'OpenAI',
    kind: 'company',
    title: '커뮤니티 안전을 위한 OpenAI의 약속',
    summary:
      'OpenAI가 ChatGPT에서 폭력 관련 위험을 다루는 방식을 정리해 ' +
      '공개했다. 모델 학습부터 자동 탐지와 사람 검토, 계정 제재, 법 집행기관 ' +
      '통보까지의 절차를 설명했다.',
    publishedAt: '2026-04-28',
    category: 'Safety',
    signal: '이용자 안전 정책',
    url: 'https://openai.com/index/our-commitment-to-community-safety',
  },
  {
    id: 'openai-on-aws',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI 모델과 Codex, Amazon Bedrock에 올라간다',
    summary:
      'OpenAI가 AWS와 파트너십을 넓혀 GPT-5.5를 포함한 모델과 ' +
      'Codex, OpenAI 기반 Bedrock Managed Agents를 ' +
      'Amazon Bedrock에 올린다. 세 영역 모두 제한 프리뷰로 시작한다.',
    publishedAt: '2026-04-28',
    category: 'Product',
    signal: '기업용 에이전트',
    url: 'https://openai.com/index/openai-on-aws',
  },
  {
    id: 'claude-for-creative-work',
    source: 'Anthropic',
    kind: 'company',
    title: '창작 도구와 Claude를 잇는 커넥터 8종 공개',
    summary:
      '앤트로픽이 창작 소프트웨어와 Claude를 잇는 커넥터 8종을 공개했다. ' +
      'Adobe, Blender, Ableton, Autodesk Fusion 등이 ' +
      '대상이고 Anthropic Labs의 새 제품 Claude Design도 함께 ' +
      '소개됐다.',
    publishedAt: '2026-04-28',
    category: 'Product',
    signal: '창작 워크플로',
    url: 'https://www.anthropic.com/news/claude-for-creative-work',
  },
  {
    id: 'partnership-republic-of-korea',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google DeepMind, 한국 정부와 국가 AI 파트너십',
    summary:
      'Google DeepMind가 과학기술정보통신부와 국가 파트너십을 맺었다. 서울 ' +
      '사무소에 AI 캠퍼스를 세우고 AlphaFold·AlphaGenome 등 연구용 ' +
      'AI를 국내 기관에 제공한다.',
    publishedAt: '2026-04-27',
    category: 'Corporate',
    signal: '국가 AI 파트너십',
    url: 'https://deepmind.google/blog/announcing-our-partnership-with-the-republic-of-korea/',
  },
  {
    id: 'openai-fedramp-moderate',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, FedRAMP Moderate 승인으로 연방기관 이용 가능',
    summary:
      'OpenAI가 ChatGPT Enterprise와 API 플랫폼에 대해 ' +
      'FedRAMP 20x Moderate 승인을 받았다. 미국 연방 기관은 이제 ' +
      'FedRAMP 환경에서 GPT-5.5를 포함한 OpenAI 모델을 쓸 수 있다.',
    publishedAt: '2026-04-27',
    category: 'Corporate',
    signal: '정부 AI',
    url: 'https://openai.com/index/openai-available-at-fedramp-moderate',
  },
  {
    id: 'microsoft-partnership-next-phase',
    source: 'OpenAI',
    kind: 'company',
    title: 'Microsoft·OpenAI 파트너십 개정, IP 라이선스 비독점으로',
    summary:
      'OpenAI와 Microsoft가 파트너십 수정 계약을 발표했다. ' +
      'Microsoft는 주요 클라우드 파트너로 남지만 IP 라이선스는 비독점으로 ' +
      '바뀌고, OpenAI는 모든 클라우드에서 전 제품을 공급할 수 있게 됐다.',
    publishedAt: '2026-04-27',
    category: 'Corporate',
    signal: '클라우드 제휴',
    url: 'https://openai.com/index/next-phase-of-microsoft-partnership',
  },
  {
    id: 'hourmouzis-anz-general-manager',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 시드니 사무소 열고 호주·뉴질랜드 총괄 선임',
    summary:
      'Anthropic이 시드니 사무소를 열고 테오 후르무지스를 호주·뉴질랜드 총괄로 ' +
      '선임했다. 도쿄·벵갈루루에 이은 지역 확장이며 서울 사무소도 함께 발표했다.',
    publishedAt: '2026-04-27',
    category: 'Corporate',
    signal: '기업 도입',
    url: 'https://www.anthropic.com/news/theo-hourmouzis-general-manager-australia-new-zealand',
  },
  {
    id: 'codex-symphony-spec',
    source: 'OpenAI',
    kind: 'company',
    title: '코딩 에이전트 오케스트레이션 사양 Symphony 오픈소스 공개',
    summary:
      'OpenAI가 코딩 에이전트 오케스트레이터 사양 Symphony를 오픈소스로 ' +
      '공개했다. Linear 같은 이슈 트래커를 제어 평면으로 삼아 열린 티켓마다 ' +
      'Codex 에이전트를 붙여 계속 실행한다.',
    publishedAt: '2026-04-27',
    category: 'Product',
    signal: '에이전트 조율',
    url: 'https://openai.com/index/open-source-codex-orchestration-symphony',
  },
  {
    id: 'our-principles',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI가 밝힌 다섯 가지 운영 원칙',
    summary:
      '샘 올트먼이 OpenAI의 운영 원칙 다섯 가지를 공개했다. 민주화·역량 ' +
      '강화·보편적 번영·회복탄력성·적응력으로, AGI가 인류 전체에 혜택을 주게 ' +
      '한다는 사명 아래 정리했다.',
    publishedAt: '2026-04-26',
    category: 'Corporate',
    signal: 'AI 거버넌스',
    url: 'https://openai.com/index/our-principles',
  },
  {
    id: 'gemini-drop-april-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: '4월 Gemini Drop, macOS 앱과 Notebooks 등 6가지 추가',
    summary:
      '구글이 4월 Gemini Drop을 공개했다. macOS 네이티브 앱, ' +
      'NotebookLM 기반 Notebooks, Lyria 3 Pro 음악 생성 등 ' +
      '여섯 가지가 Gemini 앱에 추가된다.',
    publishedAt: '2026-04-24',
    category: 'Product',
    signal: '소비자 AI',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/gemini-drop-april-2026/',
  },
  {
    id: 'election-safeguards-update',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 2026년 선거 안전장치 현황 공개',
    summary:
      'Anthropic이 2026년 미국 중간선거와 브라질 선거를 앞두고 선거 ' +
      '안전장치 현황을 공개했다. 정치적 공정성·정책 준수 평가 수치와 함께 평가 ' +
      '데이터셋을 오픈소스로 냈다.',
    publishedAt: '2026-04-24',
    category: 'Safety',
    signal: '선거 무결성',
    url: 'https://www.anthropic.com/news/election-safeguards-update',
  },
  {
    id: 'introducing-gpt-5-5',
    source: 'OpenAI',
    kind: 'model',
    title: 'GPT-5.5와 GPT-5.5 Pro 공개',
    summary:
      'OpenAI가 GPT-5.5와 GPT-5.5 Pro를 공개했다. ' +
      'Terminal-Bench 2.0 82.7%, GDPval 84.9%를 기록했고 ' +
      'GPT-5.4와 같은 토큰당 지연 시간을 유지하며, ChatGPT·Codex ' +
      '유료 등급에 순차 배포된다.',
    publishedAt: '2026-04-23',
    category: 'Frontier',
    signal: '에이전틱 모델',
    url: 'https://openai.com/index/introducing-gpt-5-5',
    model: {
      family: 'GPT',
      name: 'GPT-5.5',
      kind: '신규 모델',
      status: '공개',
      useCase: '장기 실행 에이전틱 코딩',
      headline:
        '에이전틱 코딩과 컴퓨터 조작에서 앞서면서 토큰당 지연 시간은 그대로 유지한다',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'gpt-5-5-system-card',
    source: 'OpenAI',
    kind: 'company',
    title: 'GPT-5.5 시스템 카드, 사전 배포 안전 평가 공개',
    summary:
      'OpenAI가 GPT-5.5 시스템 카드를 공개했다. 코드 작성, 온라인 ' +
      '리서치, 문서·스프레드시트 생성처럼 도구를 오가는 실무 작업을 겨냥한 모델로, ' +
      '사전 배포 안전 평가를 모두 거쳤다.',
    publishedAt: '2026-04-23',
    category: 'Safety',
    signal: '프런티어 모델 안전',
    url: 'https://openai.com/index/gpt-5-5-system-card',
  },
  {
    id: 'google-data-center-austria',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 알프스에 오스트리아 첫 데이터센터 짓는다',
    summary:
      '구글이 오스트리아 크론스토르프에 자국 첫 데이터센터를 짓는다고 발표했다. 직접 ' +
      '일자리 100개가 생기며 태양광 패널을 올린 녹색 지붕과 외부 폐열 회수를 ' +
      '염두에 둔 설계를 적용한다.',
    publishedAt: '2026-04-23',
    category: 'Infrastructure',
    signal: '컴퓨트 증설',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/global-network/google-data-center-austria/',
  },
  {
    id: 'workspace-agents-in-chatgpt',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT에 워크스페이스 에이전트, 리서치 프리뷰로 공개',
    summary:
      'OpenAI가 ChatGPT에 워크스페이스 에이전트를 리서치 프리뷰로 공개했다. ' +
      'Codex 기반으로 클라우드에서 돌아가며 조직 안에서 공유하고 Slack에도 ' +
      '배포할 수 있다.',
    publishedAt: '2026-04-22',
    category: 'Product',
    signal: '기업용 에이전트',
    url: 'https://openai.com/index/introducing-workspace-agents-in-chatgpt',
  },
  {
    id: 'responses-api-websockets',
    source: 'OpenAI',
    kind: 'company',
    title: 'Responses API에 WebSocket 도입, 에이전트 속도 40% 개선',
    summary:
      'OpenAI가 Responses API에 웹소켓 모드를 넣은 과정을 공개했다. ' +
      '연결을 유지한 채 이전 응답 상태를 메모리에 캐시하는 방식으로 에이전트 루프의 ' +
      '전체 처리 속도를 40% 개선했다.',
    publishedAt: '2026-04-22',
    category: 'Product',
    signal: '에이전트 지연 시간',
    url: 'https://openai.com/index/speeding-up-agentic-workflows-with-websockets',
  },
  {
    id: 'openai-privacy-filter',
    source: 'OpenAI',
    kind: 'model',
    title: '개인정보 마스킹 오픈 웨이트 모델 OpenAI Privacy Filter 공개',
    summary:
      'OpenAI가 텍스트에서 개인 식별 정보를 탐지하고 마스킹하는 오픈 웨이트 모델 ' +
      'Privacy Filter를 공개했다. Apache 2.0 라이선스로 ' +
      'Hugging Face와 GitHub에 올라갔다.',
    publishedAt: '2026-04-22',
    category: 'Open',
    signal: '오픈 웨이트 모델',
    url: 'https://openai.com/index/introducing-openai-privacy-filter',
  },
  {
    id: 'gemini-enterprise-agent-platform',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini Enterprise Agent Platform으로 에이전트 구축·관리',
    summary:
      '구글이 Google Cloud Next \'26에서 Gemini ' +
      'Enterprise Agent Platform을 공개했다. Vertex AI의 ' +
      '모델 구축·튜닝에 에이전트 통합·보안·DevOps 기능을 합친 개발자 ' +
      '플랫폼이다.',
    publishedAt: '2026-04-22',
    category: 'Product',
    signal: '기업용 에이전트',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/google-cloud/gemini-enterprise-agent-platform/',
  },
  {
    id: 'gemini-embedding-2-ga',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Gemini Embedding 2 정식 출시, 이미지·영상·오디오까지',
    summary:
      '구글이 제미나이 임베딩 2를 프리뷰에서 정식 출시로 전환했다. 텍스트뿐 아니라 ' +
      '이미지·영상·오디오를 하나의 모델로 임베딩하며 Gemini API와 Gemini ' +
      'Enterprise Agent Platform에서 쓸 수 있다.',
    publishedAt: '2026-04-22',
    category: 'Multimodal',
    signal: '멀티모달 검색',
    url: 'https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-embedding-2-generally-available/',
    model: {
      family: 'Gemini',
      name: 'Gemini Embedding 2',
      kind: '신규 모델',
      status: '공개',
      useCase: '멀티모달 검색·RAG',
      headline:
        '텍스트·이미지·영상·오디오를 한 벡터 공간에 담는 임베딩 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'eighth-generation-tpu-agentic-era',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google 8세대 TPU 공개: 학습용 8t와 추론용 8i',
    summary:
      '구글이 8세대 TPU인 학습용 8t와 추론용 8i를 공개했다. 8t는 팟당 ' +
      '연산이 전 세대의 약 3배인 121엑사플롭스이고, 8i는 아이언우드 대비 달러당 ' +
      '성능이 80% 높다.',
    publishedAt: '2026-04-22',
    category: 'Infrastructure',
    signal: 'AI 칩',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/google-cloud/eighth-generation-tpu-agentic-era/',
  },
  {
    id: 'decoupled-diloco',
    source: 'Google DeepMind',
    kind: 'company',
    title: '멀리 떨어진 데이터센터를 묶어 학습하는 Decoupled DiLoCo',
    summary:
      '구글 딥마인드가 멀리 떨어진 데이터센터를 묶어 LLM을 학습하는 ' +
      'Decoupled DiLoCo를 공개했다. 데이터센터 8곳 기준 필요 대역폭을 ' +
      '198Gbps에서 0.84Gbps로 낮췄다.',
    publishedAt: '2026-04-22',
    category: 'Research',
    signal: '분산 학습',
    url: 'https://deepmind.google/blog/decoupled-diloco/',
  },
  {
    id: 'chatgpt-for-clinicians',
    source: 'OpenAI',
    kind: 'company',
    title: '임상의용 ChatGPT for Clinicians 무료 공개',
    summary:
      'OpenAI가 임상 업무용 ChatGPT for Clinicians를 미국 인증 ' +
      '임상의에게 무료로 공개했다. 인용이 붙는 임상 검색, 의학 문헌 심층 리서치, ' +
      'CME 학점, 선택적 HIPAA 지원을 담았다.',
    publishedAt: '2026-04-22',
    category: 'Product',
    signal: '임상 AI',
    url: 'https://openai.com/index/making-chatgpt-better-for-clinicians',
  },
  {
    id: 'stitch-design-md',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Stitch의 DESIGN.md 형식, 오픈소스로 공개',
    summary:
      '구글이 UI 생성 도구 스티치가 쓰던 DESIGN.md 형식의 초안 명세를 ' +
      '오픈소스로 공개했다. 디자인 시스템과 브랜드 규칙을 파일로 적어 프로젝트와 ' +
      '도구를 옮겨 다니며 재사용하도록 만든 형식이다.',
    publishedAt: '2026-04-21',
    category: 'Product',
    signal: '에이전트 표준',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-design-md/',
  },
  {
    id: 'scaling-codex-to-enterprises-worldwide',
    source: 'OpenAI',
    kind: 'company',
    title: '전 세계 기업으로 Codex 확산, Codex Labs 시작',
    summary:
      'OpenAI가 기업의 Codex 도입을 돕는 Codex Labs를 시작했다. ' +
      '동시에 Accenture, Capgemini, Infosys, TCS 등 글로벌 ' +
      '시스템 통합업체와 손잡고 도입 지원 범위를 넓힌다고 밝혔다.',
    publishedAt: '2026-04-21',
    category: 'Product',
    signal: '기업용 Codex',
    url: 'https://openai.com/index/scaling-codex-to-enterprises-worldwide',
  },
  {
    id: 'pomelli-in-europe',
    source: 'Google DeepMind',
    kind: 'company',
    title: '소상공인용 AI 마케팅 도구 Pomelli, 유럽에 출시',
    summary:
      '구글이 소상공인용 AI 마케팅 도구 포멜리를 유럽에 영어 버전으로 열었다. ' +
      'EU와 영국·스위스·노르웨이·아이슬란드·리히텐슈타인에서 웹사이트 분석부터 캠페인 ' +
      '자산 생성까지 쓸 수 있다.',
    publishedAt: '2026-04-21',
    category: 'Product',
    signal: '중소기업 AI 도구',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-labs/pomelli-in-europe/',
  },
  {
    id: 'introducing-chatgpt-images-2-0',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT Images 2.0 공개, 이미지 모드와 클래식 모드',
    summary:
      'OpenAI가 ChatGPT 이미지 2.0을 공개했다. 이미지 모드와 클래식 ' +
      '모드를 두고 가로·정사각·세로 비율을 지원하며 ChatGPT에서 바로 쓸 수 ' +
      '있다.',
    publishedAt: '2026-04-21',
    category: 'Product',
    signal: '이미지 생성',
    url: 'https://openai.com/index/introducing-chatgpt-images-2-0',
  },
  {
    id: 'gemini-deep-research',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Deep Research 개편, 상위 등급 Deep Research Max 공개',
    summary:
      '구글이 딥 리서치 에이전트를 개편하고 테스트타임 연산을 더 쓰는 상위 등급 딥 ' +
      '리서치 맥스를 함께 내놨다. 둘 다 제미나이 3.1 프로 기반이며 4월 ' +
      '21일부터 Gemini API 유료 등급에서 공개 프리뷰로 열렸다.',
    publishedAt: '2026-04-21',
    category: 'Product',
    signal: '리서치 에이전트',
    url: 'https://blog.google/innovation-and-ai/models-and-research/gemini-models/next-generation-gemini-deep-research/',
  },
  {
    id: 'google-one-ai-studio',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google AI 구독으로 AI Studio에서 바로 코딩하기',
    summary:
      '구글이 AI 프로·울트라 구독을 AI 스튜디오에 연결해 구독자에게 늘어난 사용 ' +
      '한도와 나노 바나나 프로·제미나이 프로 모델 접근을 준다. 별도 API 키 없이 ' +
      '구독만으로 프로토타이핑을 이어 갈 수 있다.',
    publishedAt: '2026-04-20',
    category: 'Product',
    signal: '개발자 접근',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/google-one-ai-studio/',
  },
  {
    id: 'anthropic-amazon-compute',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic·Amazon, 최대 5기가와트 컴퓨트 협력 확대',
    summary:
      '앤스로픽과 아마존이 최대 5기가와트 규모의 신규 컴퓨트 확보에 합의했다. ' +
      '앤스로픽은 10년간 AWS에 1,000억 달러 이상을 집행하고, 아마존은 50억 ' +
      '달러를 즉시 투자하며 최대 200억 달러를 추가할 수 있다.',
    publishedAt: '2026-04-20',
    category: 'Infrastructure',
    signal: '컴퓨트 증설',
    url: 'https://www.anthropic.com/news/anthropic-amazon-compute',
  },
  {
    id: 'claude-design-anthropic-labs',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic Labs, 디자인 도구 Claude Design 공개',
    summary:
      'Anthropic Labs가 디자인·프로토타입·슬라이드를 만드는 Claude ' +
      'Design을 리서치 프리뷰로 공개했다. Claude Opus 4.7 비전 ' +
      '모델을 쓰며 Pro·Max·Team·Enterprise 구독자가 쓸 수 있다.',
    publishedAt: '2026-04-17',
    category: 'Product',
    signal: '디자인 도구',
    url: 'https://www.anthropic.com/news/claude-design-anthropic-labs',
  },
  {
    id: 'personal-intelligence-nano-banana',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini 앱, Google 포토 연동해 개인화 이미지 생성',
    summary:
      'Google이 Gemini 앱의 Personal Intelligence를 ' +
      'Nano Banana 2 이미지 생성에 연결했다. Google 포토를 연동하면 ' +
      '사진을 따로 올리지 않아도 개인 맥락이 이미지 생성에 반영된다.',
    publishedAt: '2026-04-16',
    category: 'Product',
    signal: '개인 컨텍스트',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/personal-intelligence-nano-banana/',
  },
  {
    id: 'introducing-gpt-rosalind',
    source: 'OpenAI',
    kind: 'model',
    title: '생명과학 연구용 추론 모델 GPT-Rosalind 공개',
    summary:
      'OpenAI가 생물학·신약 개발·중개의학 연구용 추론 모델 ' +
      'GPT-Rosalind를 리서치 프리뷰로 공개했다. ' +
      'ChatGPT·Codex·API에서 심사를 통과한 고객만 쓸 수 있고, 50개 ' +
      '넘는 과학 DB를 붙이는 Codex 플러그인도 함께 나왔다.',
    publishedAt: '2026-04-16',
    category: 'Domain',
    signal: '생명과학 AI',
    url: 'https://openai.com/index/introducing-gpt-rosalind',
    model: {
      family: 'GPT',
      name: 'GPT-Rosalind',
      kind: '연구 프리뷰',
      status: '제한 공개',
      useCase: '생명과학 연구·신약 개발',
      headline:
        '심사를 통과한 연구 조직에만 열리는 생명과학 전용 추론 모델',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'codex-for-almost-everything',
    source: 'OpenAI',
    kind: 'company',
    title: 'Codex 데스크톱 앱, 컴퓨터 사용·플러그인 대폭 확장',
    summary:
      'OpenAI가 Codex 데스크톱 앱을 대폭 업데이트했다. 자체 커서로 맥의 ' +
      '앱을 직접 조작하는 백그라운드 컴퓨터 사용, 인앱 브라우저, ' +
      'gpt-image-1.5 이미지 생성, 메모리 프리뷰, 플러그인 90여 종이 ' +
      '추가됐다.',
    publishedAt: '2026-04-16',
    category: 'Product',
    signal: '에이전틱 코딩',
    url: 'https://openai.com/index/codex-for-almost-everything',
  },
  {
    id: 'claude-opus-4-7',
    source: 'Anthropic',
    kind: 'model',
    title: 'Claude Opus 4.7 정식 출시',
    summary:
      'Anthropic이 Claude Opus 4.7을 정식 출시했다. 입력 100만 ' +
      '토큰당 5달러, 출력 25달러로 Opus 4.6과 가격이 같고 이미지 입력 ' +
      '해상도가 긴 변 2,576픽셀까지 늘었다.',
    publishedAt: '2026-04-16',
    category: 'Frontier',
    signal: '프런티어 모델군',
    url: 'https://www.anthropic.com/news/claude-opus-4-7',
    model: {
      family: 'Claude',
      name: 'Claude Opus 4.7',
      kind: '신규 모델',
      status: '공개',
      useCase: '시각 기반 코딩 에이전트',
      headline:
        '이미지 해상도를 크게 키우고 코딩 정확도를 끌어올린 Opus 계열 최신 모델',
      logo: 'assets/claude.svg',
      tone: 'claude',
    },
  },
  {
    id: 'accelerating-cyber-defense-ecosystem',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 사이버 방어 생태계 지원에 속도',
    summary:
      'OpenAI가 Trusted Access for Cyber 프로그램의 첫 참여 ' +
      '조직들을 공개했다. 사이버보안 그랜트 프로그램으로 API 크레딧 1000만 ' +
      '달러를 배정했고, 대형 금융사와 보안 기업이 명단에 들어갔다.',
    publishedAt: '2026-04-16',
    category: 'Safety',
    signal: '사이버 방어 생태계',
    url: 'https://openai.com/index/accelerating-cyber-defense-ecosystem',
  },
  {
    id: 'the-next-evolution-of-the-agents-sdk',
    source: 'OpenAI',
    kind: 'company',
    title: 'Agents SDK, 샌드박스 실행 기본 탑재한 새 버전',
    summary:
      'OpenAI가 Agents SDK를 업데이트해 파일 조작과 명령 실행을 다루는 ' +
      '모델 네이티브 하니스와 샌드박스 실행을 기본 기능으로 넣었다. 외부 샌드박스 ' +
      '제공자 일곱 곳을 내장 지원하며 전 고객에게 정식 제공된다.',
    publishedAt: '2026-04-15',
    category: 'Product',
    signal: '에이전트 인프라',
    url: 'https://openai.com/index/the-next-evolution-of-the-agents-sdk',
  },
  {
    id: 'prepay-gemini-api',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini API에 선불 결제 도입, 지출 관리 쉬워져',
    summary:
      '구글이 Gemini API에 선불 결제를 도입했다. AI Studio에서 ' +
      '크레딧을 미리 충전해 쓰고, 잔액이 낮아지면 자동으로 다시 채우도록 설정할 수 ' +
      '있다.',
    publishedAt: '2026-04-15',
    category: 'Product',
    signal: 'API 과금',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/prepay-gemini-api/',
  },
  {
    id: 'gemini-app-now-on-mac-os',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini 앱, macOS 네이티브 버전 출시',
    summary:
      'Google이 Gemini 앱의 macOS 네이티브 버전을 내놨다. ' +
      'Option+Space로 창 전환 없이 불러낼 수 있고 화면이나 창을 공유해 ' +
      '지금 보는 내용을 두고 물어볼 수 있다.',
    publishedAt: '2026-04-15',
    category: 'Product',
    signal: '데스크톱 어시스턴트',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/gemini-app-now-on-mac-os/',
  },
  {
    id: 'gemini-3-1-flash-tts',
    source: 'Google DeepMind',
    kind: 'model',
    title: '표현력을 끌어올린 음성 모델 Gemini 3.1 Flash TTS 공개',
    summary:
      'Google DeepMind가 Gemini 3.1 Flash TTS를 프리뷰로 ' +
      '공개했다. 오디오 태그로 말투와 속도, 전달 방식을 자연어로 지시할 수 있고 ' +
      '70개 이상 언어를 지원한다.',
    publishedAt: '2026-04-15',
    category: 'Multimodal',
    signal: '음성 모델',
    url: 'https://deepmind.google/blog/gemini-3-1-flash-tts-the-next-generation-of-expressive-ai-speech/',
    model: {
      family: 'Gemini',
      name: 'Gemini 3.1 Flash TTS',
      kind: '신규 모델',
      status: '제한 공개',
      useCase: '표현력 있는 음성 합성',
      headline:
        '오디오 태그로 말투를 지시하는 70개 언어 음성 합성 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'scaling-trusted-access-for-cyber-defense',
    source: 'OpenAI',
    kind: 'company',
    title: '차세대 사이버 방어를 위한 Trusted Access',
    summary:
      'OpenAI가 Trusted Access for Cyber를 검증된 방어자 수천 ' +
      '명 규모로 넓히고, 사이버 작업의 거부 기준을 낮춘 GPT-5.4-Cyber를 ' +
      '내놓았다. 이 모델은 상위 등급 인증을 받은 벤더·조직·연구자만 쓸 수 있다.',
    publishedAt: '2026-04-14',
    category: 'Safety',
    signal: '사이버 모델 접근권',
    url: 'https://openai.com/index/scaling-trusted-access-for-cyber-defense',
  },
  {
    id: 'narasimhan-board',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic 장기 이익 신탁, Vas Narasimhan 이사 선임',
    summary:
      '앤트로픽의 장기 이익 신탁이 노바티스 CEO 바스 나라시만을 이사회에 선임했다. ' +
      '이로써 신탁이 지명한 이사가 이사회 과반을 차지하게 됐다.',
    publishedAt: '2026-04-14',
    category: 'Corporate',
    signal: 'AI 거버넌스',
    url: 'https://www.anthropic.com/news/narasimhan-board',
  },
  {
    id: 'gemini-robotics-er-1-6',
    source: 'Google DeepMind',
    kind: 'model',
    title: '체화 추론을 강화한 로봇 모델 Gemini Robotics-ER 1.6 공개',
    summary:
      '구글 딥마인드가 로봇용 추론 모델 Gemini Robotics-ER 1.6을 ' +
      '공개했다. 공간 추론과 다중 시점 이해를 강화했고 Gemini API와 AI ' +
      'Studio에서 바로 쓸 수 있다.',
    publishedAt: '2026-04-13',
    category: 'Domain',
    signal: '체화 추론',
    url: 'https://deepmind.google/blog/gemini-robotics-er-1-6/',
    model: {
      family: 'Gemini',
      name: 'Gemini Robotics-ER 1.6',
      kind: '신규 모델',
      status: '공개',
      useCase: '로봇 구현 추론',
      headline:
        '계기와 다중 시점을 읽어 로봇 작업을 계획하는 추론 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'axios-developer-tool-compromise',
    source: 'OpenAI',
    kind: 'company',
    title: 'Axios 공급망 침해에 대한 OpenAI의 대응',
    summary:
      'OpenAI가 Axios 라이브러리 공급망 공격이 자사 macOS 앱 서명 ' +
      '워크플로에 닿은 사실을 공개했다. 인증서를 폐기·교체했으며 사용자는 5월 ' +
      '8일까지 macOS 앱을 갱신해야 한다.',
    publishedAt: '2026-04-10',
    category: 'Safety',
    signal: '공급망 보안',
    url: 'https://openai.com/index/axios-developer-tool-compromise',
  },
  {
    id: '3d-models-charts',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini 앱, 조작 가능한 3D 모델과 시뮬레이션 생성',
    summary:
      '제미나이 앱이 대화 도중 조작 가능한 3D 모델과 차트를 만들어 준다. ' +
      '슬라이더나 숫자 입력으로 변수를 바꿔 가며 결과가 어떻게 달라지는지 확인할 수 ' +
      '있다.',
    publishedAt: '2026-04-09',
    category: 'Product',
    signal: '생성형 UI',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/3d-models-charts/',
  },
  {
    id: 'notebooks-gemini-notebooklm',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini 앱에 프로젝트를 정리하는 노트북 기능 추가',
    summary:
      '제미나이 앱에 노트북이 추가됐다. 대화와 파일을 프로젝트 단위로 모아 두고 맞춤 ' +
      '지시를 걸 수 있으며, 여기에 넣은 자료는 NotebookLM과 자동으로 ' +
      '동기화된다.',
    publishedAt: '2026-04-08',
    category: 'Product',
    signal: '지식 작업 공간',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/notebooks-gemini-notebooklm/',
  },
  {
    id: 'next-phase-of-enterprise-ai',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI가 말하는 기업용 AI의 다음 단계',
    summary:
      'OpenAI 최고매출책임자 드니즈 드레서가 기업 사업 현황과 전략을 정리해 ' +
      '공개했다. 기업 매출이 전체의 40%를 넘었고 2026년 말 소비자 부문과 ' +
      '같아질 것으로 전망했다.',
    publishedAt: '2026-04-08',
    category: 'Corporate',
    signal: '기업용 AI',
    url: 'https://openai.com/index/next-phase-of-enterprise-ai',
  },
  {
    id: 'introducing-child-safety-blueprint',
    source: 'OpenAI',
    kind: 'company',
    title: '아동 보호 정책 청사진 Child Safety Blueprint 공개',
    summary:
      'OpenAI가 AI 시대의 미국 아동 보호 체계를 겨냥한 정책 청사진을 ' +
      '공개했다. 법 현대화, 사업자 신고·공조 개선, AI 시스템의 안전 설계 세 ' +
      '가지를 축으로 삼았다.',
    publishedAt: '2026-04-08',
    category: 'Safety',
    signal: '아동 보호 정책',
    url: 'https://openai.com/index/introducing-child-safety-blueprint',
  },
  {
    id: 'colab-updates',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Colab에 코딩 개인 교사 Learn Mode 추가',
    summary:
      '구글 콜랩의 Gemini에 커스텀 인스트럭션과 러닝 모드가 추가됐다. 노트북 ' +
      '단위로 저장한 지시문을 공유할 수 있고, 러닝 모드는 개념 설명을 곁들인 단계별 ' +
      '안내를 준다.',
    publishedAt: '2026-04-08',
    category: 'Product',
    signal: 'AI 코딩 튜터',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/colab-updates/',
  },
  {
    id: 'mental-health-updates',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'OpenAI, 정신 건강 대응 작업 진행 상황 공개',
    summary:
      '구글이 Gemini의 정신건강 대화 안전장치를 강화하고 지원 기금을 공개했다. ' +
      '임상 전문가와 만든 \'도움받기\' 모듈을 넣고, Google.org이 3년간 전 ' +
      '세계 핫라인에 3천만 달러를 지원한다.',
    publishedAt: '2026-04-07',
    category: 'Safety',
    signal: 'AI 안전 정책',
    url: 'https://blog.google/innovation-and-ai/technology/health/mental-health-updates/',
  },
  {
    id: 'google-broadcom-partnership-compute',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, Google·Broadcom과 수 기가와트 컴퓨트 확대',
    summary:
      '앤트로픽이 구글·브로드컴과 차세대 TPU 수 기가와트 규모의 공급 계약을 ' +
      '맺었다. 새 용량은 2027년부터 가동되며, 신규 컴퓨트는 대부분 미국에 ' +
      '배치된다.',
    publishedAt: '2026-04-06',
    category: 'Infrastructure',
    signal: '컴퓨트 증설',
    url: 'https://www.anthropic.com/news/google-broadcom-partnership-compute',
  },
  {
    id: 'openai-acquires-tbpn',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 테크 토크쇼 TBPN 인수',
    summary:
      'OpenAI가 일간 라이브 테크 토크쇼 TBPN을 인수했다고 밝혔다. TBPN은 ' +
      '전략 조직 소속으로 들어가며 편성과 게스트 선정 등 편집 독립성은 계약으로 ' +
      '보장한다고 했다.',
    publishedAt: '2026-04-02',
    category: 'Corporate',
    signal: '미디어 인수',
    url: 'https://openai.com/index/openai-acquires-tbpn',
  },
  {
    id: 'introducing-flex-and-priority-inference',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini API에 Flex·Priority 추론 등급 추가',
    summary:
      '구글이 Gemini API에 Flex와 Priority 두 추론 등급을 ' +
      '추가했다. Flex는 표준가의 절반이고, Priority는 피크 부하에서도 높은 ' +
      '신뢰도를 목표로 하는 상위 등급이다.',
    publishedAt: '2026-04-02',
    category: 'Product',
    signal: '모델 경제성',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/introducing-flex-and-priority-inference/',
  },
  {
    id: 'gemma-4',
    source: 'Google DeepMind',
    kind: 'model',
    title: '바이트당 성능이 가장 뛰어난 오픈 모델 Gemma 4 공개',
    summary:
      '구글이 오픈 모델 Gemma 4를 공개했다. E2B·E4B·26B MoE·31B ' +
      '네 가지 크기로 나오며 Apache 2.0 라이선스에 140개 이상 언어를 ' +
      '지원한다.',
    publishedAt: '2026-04-02',
    category: 'Open',
    signal: '오픈 모델',
    url: 'https://deepmind.google/blog/gemma-4-byte-for-byte-the-most-capable-open-models/',
  },
  {
    id: 'codex-flexible-pricing-for-teams',
    source: 'OpenAI',
    kind: 'company',
    title: 'Codex, 팀을 위한 유연한 요금제 도입',
    summary:
      'ChatGPT 비즈니스·엔터프라이즈 워크스페이스에 고정 좌석 요금 없이 토큰 ' +
      '사용량으로만 과금하는 Codex 전용 좌석이 열렸다. 함께 ChatGPT ' +
      '비즈니스 연간 요금도 좌석당 25달러에서 20달러로 내려갔다.',
    publishedAt: '2026-04-02',
    category: 'Product',
    signal: '코딩 에이전트 요금제',
    url: 'https://openai.com/index/codex-flexible-pricing-for-teams',
  },
  {
    id: 'gemini-api-docsmcp-agent-skills',
    source: 'Google DeepMind',
    kind: 'company',
    title: '코딩 에이전트용 Gemini API Docs MCP·Agent Skills 공개',
    summary:
      '구글이 코딩 에이전트용 Gemini API Docs MCP와 개발자 스킬을 ' +
      '공개했다. 최신 문서와 SDK 정보를 에이전트에 연결해 학습 데이터 시점 때문에 ' +
      '생기는 구버전 코드 문제를 줄인다.',
    publishedAt: '2026-04-01',
    category: 'Product',
    signal: '에이전트 도구',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/gemini-api-docsmcp-agent-skills/',
  },
  {
    id: 'veo-3-1-lite',
    source: 'Google DeepMind',
    kind: 'model',
    title: '가장 저렴한 영상 생성 모델 Veo 3.1 Lite 공개',
    summary:
      '구글이 Veo 3.1 Lite를 공개했다. Veo 3.1 Fast와 같은 속도를 ' +
      '유지하면서 가격은 절반 이하이고, Gemini API 유료 등급과 Google ' +
      'AI Studio에서 프리뷰로 제공된다.',
    publishedAt: '2026-03-31',
    category: 'Multimodal',
    signal: '모델 경제성',
    url: 'https://blog.google/innovation-and-ai/technology/ai/veo-3-1-lite/',
  },
  {
    id: 'australia-mou',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 호주 정부와 AI 안전·연구 MOU 체결',
    summary:
      '앤트로픽이 호주 정부와 AI 안전·연구 협력 MOU를 체결했다. 호주 ' +
      'AI안전연구소와 공동 평가를 진행하고, 네 개 연구기관 파트너십에 300만 ' +
      '호주달러 규모의 Claude API 크레딧을 지원한다.',
    publishedAt: '2026-03-31',
    category: 'Corporate',
    signal: 'AI 정책',
    url: 'https://www.anthropic.com/news/australia-MOU',
  },
  {
    id: 'accelerating-the-next-phase-ai',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 1,220억 달러 투자 유치로 기업가치 8,520억 달러',
    summary:
      'OpenAI가 1,220억 달러 규모의 투자 유치를 마감했다고 밝혔다. 투자 후 ' +
      '기업가치는 8,520억 달러이고 아마존·엔비디아·소프트뱅크가 앵커 투자자로 ' +
      '들어왔다.',
    publishedAt: '2026-03-31',
    category: 'Corporate',
    signal: 'AI 투자 유치',
    url: 'https://openai.com/index/accelerating-the-next-phase-ai',
  },
  {
    id: 'ai-pointer',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini를 마우스 포인터에 넣은 새 인터페이스',
    summary:
      '구글 딥마인드가 마우스 포인터에 Gemini를 결합한 인터페이스를 공개했다. ' +
      '포인터가 가리키는 단어·이미지·코드 블록을 맥락으로 잡아, 음성으로 내린 지시를 ' +
      '그 대상에 적용한다.',
    publishedAt: '2026-03-29',
    category: 'Product',
    signal: 'AI 인터페이스',
    url: 'https://deepmind.google/blog/ai-pointer/',
  },
  {
    id: 'gemini-drop-updates-march-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: '3월 Gemini Drop: 대화 기록 가져오기와 Lyria 3 Pro 추가',
    summary:
      '구글이 3월 Gemini Drop을 공개했다. 다른 AI 서비스의 대화 기록 ' +
      '가져오기, 미국 무료 사용자까지 확대된 Personal Intelligence, ' +
      '최대 3분 길이 곡을 만드는 Lyria 3 Pro가 포함됐다.',
    publishedAt: '2026-03-27',
    category: 'Product',
    signal: '소비자 AI',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/gemini-drop-updates-march-2026/',
  },
  {
    id: 'switch-to-gemini-app',
    source: 'Google DeepMind',
    kind: 'company',
    title: '다른 AI 앱의 메모리와 대화 기록을 Gemini로 옮기기',
    summary:
      '구글이 다른 AI 앱의 메모리와 대화 기록을 Gemini로 옮기는 기능을 ' +
      '열었다. 설정에서 제안 프롬프트로 선호 정보를 가져오거나, 내보낸 대화 ZIP ' +
      '파일을 업로드하는 방식이다.',
    publishedAt: '2026-03-26',
    category: 'Product',
    signal: '소비자 AI',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/switch-to-gemini-app/',
  },
  {
    id: 'gemini-3-1-flash-live',
    source: 'Google DeepMind',
    kind: 'model',
    title: '음성 대화를 더 자연스럽게 만드는 Gemini 3.1 Flash Live',
    summary:
      '구글이 음성 우선 에이전트용 Gemini 3.1 Flash Live를 공개했다. ' +
      '피치와 말 속도 같은 음향 단서를 읽어 응답을 조절하고, 대화를 따라가는 길이는 ' +
      '이전의 두 배로 늘었다.',
    publishedAt: '2026-03-26',
    category: 'Multimodal',
    signal: '음성 에이전트',
    url: 'https://deepmind.google/blog/gemini-3-1-flash-live-making-audio-ai-more-natural-and-reliable/',
    model: {
      family: 'Gemini',
      name: 'Gemini 3.1 Flash Live',
      kind: '신규 모델',
      status: '제한 공개',
      useCase: '실시간 음성 에이전트',
      headline:
        '말투와 속도를 읽고 대화 도중 도구를 부르는 음성 전용 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'build-with-gemini-3-1-flash-live',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Gemini 3.1 Flash Live, Gemini API에 프리뷰 공개',
    summary:
      '구글이 Gemini 3.1 Flash Live를 Gemini API와 ' +
      'Google AI Studio에 프리뷰로 열었다. 실시간 음성·비전 에이전트를 ' +
      '만들 수 있고, 90개가 넘는 언어로 멀티모달 대화를 처리한다.',
    publishedAt: '2026-03-26',
    category: 'Multimodal',
    signal: '음성 에이전트',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/build-with-gemini-3-1-flash-live/',
  },
  {
    id: 'safety-bug-bounty',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, AI 오남용을 겨냥한 Safety Bug Bounty 시작',
    summary:
      'OpenAI가 AI 오남용과 안전 위험을 겨냥한 공개 Safety Bug ' +
      'Bounty를 시작했다. 기존 보안 버그 바운티가 다루지 못하던 에이전트 위험과 ' +
      '플랫폼 무결성 문제를 접수 대상으로 삼는다.',
    publishedAt: '2026-03-25',
    category: 'Safety',
    signal: 'AI 안전 바운티',
    url: 'https://openai.com/index/safety-bug-bounty',
  },
  {
    id: 'our-approach-to-the-model-spec',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI가 Model Spec을 쓰고 고치는 방식과 평가 세트 공개',
    summary:
      'OpenAI가 모델 행동 규범인 Model Spec을 어떤 구조로 쓰고 고치는지 ' +
      '설명하는 글을 냈다. 함께 규범 조항별 준수 여부를 재는 Model Spec ' +
      'Evals 평가 세트도 공개했다.',
    publishedAt: '2026-03-25',
    category: 'Safety',
    signal: '모델 행동 규범',
    url: 'https://openai.com/index/our-approach-to-the-model-spec',
  },
  {
    id: 'lyria-3-pro',
    source: 'Google DeepMind',
    kind: 'model',
    title: '최대 3분 트랙을 만드는 음악 생성 모델 Lyria 3 Pro',
    summary:
      '구글이 음악 생성 모델 Lyria 3 Pro를 공개했다. 최대 3분 길이 트랙을 ' +
      '만들고 인트로·버스·코러스·브리지 같은 곡 구조를 프롬프트로 지정할 수 있으며, ' +
      '3월 25일 주부터 순차 배포된다.',
    publishedAt: '2026-03-25',
    category: 'Multimodal',
    signal: '음악 생성',
    url: 'https://deepmind.google/blog/lyria-3-pro-create-longer-tracks-in-more/',
  },
  {
    id: 'lyria-3-developers',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Lyria 3, Gemini API에 퍼블릭 프리뷰로 공개',
    summary:
      '구글이 Lyria 3를 Gemini API와 Google AI Studio에 ' +
      '퍼블릭 프리뷰로 열었다. 약 3분짜리 곡을 만드는 Pro와 30초 클립을 만드는 ' +
      'Clip 두 변형을 제공하며 AI Studio 사용에는 유료 API 키가 ' +
      '필요하다.',
    publishedAt: '2026-03-25',
    category: 'Multimodal',
    signal: '오디오 생성 API',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/lyria-3-developers/',
  },
  {
    id: 'harmful-manipulation',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'AI의 유해 조작 가능성을 측정한 DeepMind 연구',
    summary:
      '구글 딥마인드가 AI의 유해 조작 가능성을 다룬 연구를 공개했다. ' +
      '영국·미국·인도에서 1만 명 넘게 참여한 아홉 건의 연구로 금융과 건강 영역에서 ' +
      '모델의 설득 효과와 조작 시도 빈도를 측정했다.',
    publishedAt: '2026-03-25',
    category: 'Research',
    signal: '조작 위험',
    url: 'https://deepmind.google/blog/protecting-people-from-harmful-manipulation/',
  },
  {
    id: 'update-on-the-openai-foundation',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI 재단, 1년간 10억 달러 이상 투입 계획 발표',
    summary:
      'OpenAI 재단이 향후 1년간 최소 10억 달러를 투입한다고 밝혔다. ' +
      '생명과학과 질병 치료, 일자리와 경제 영향, AI 회복력, 지역사회 프로그램 네 ' +
      '갈래에 나눠 쓴다.',
    publishedAt: '2026-03-24',
    category: 'Corporate',
    signal: 'AI 자선 사업',
    url: 'https://openai.com/index/update-on-the-openai-foundation',
  },
  {
    id: 'teen-safety-policies-gpt-oss-safeguard',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 개발자용 청소년 안전 정책을 프롬프트로 공개',
    summary:
      'OpenAI가 청소년 보호용 안전 정책을 프롬프트 형태로 공개했다. 오픈웨이트 ' +
      '안전 모델 gpt-oss-safeguard 등 추론 모델에 넣어 분류기로 쓸 수 ' +
      '있고, ROOST Model Community를 통해 오픈소스로 배포된다.',
    publishedAt: '2026-03-24',
    category: 'Safety',
    signal: '10대 안전 정책',
    url: 'https://openai.com/index/teen-safety-policies-gpt-oss-safeguard',
  },
  {
    id: 'powering-product-discovery-in-chatgpt',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT 쇼핑, 이미지 중심 상품 탐색과 비교 화면 도입',
    summary:
      'ChatGPT 쇼핑이 이미지 중심 탐색과 나란히 비교하는 화면으로 바뀐다. ' +
      'Agentic Commerce Protocol을 상품 탐색까지 넓혔고, ' +
      'Instant Checkout 대신 판매자 자체 결제를 허용한다.',
    publishedAt: '2026-03-24',
    category: 'Product',
    signal: '에이전틱 커머스',
    url: 'https://openai.com/index/powering-product-discovery-in-chatgpt',
  },
  {
    id: 'creating-with-sora-safely',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Sora 2의 안전장치 정리해 공개',
    summary:
      'OpenAI가 Sora 2의 안전장치를 정리해 공개했다. 모든 생성 영상에 출처 ' +
      '신호를 넣고, 실제 인물 이미지로 만드는 영상과 청소년 계정에는 더 엄격한 ' +
      '기준을 적용한다.',
    publishedAt: '2026-03-23',
    category: 'Safety',
    signal: '합성 미디어',
    url: 'https://openai.com/index/creating-with-sora-safely',
  },
  {
    id: 'openai-to-acquire-astral',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, uv·Ruff 만든 Astral 인수',
    summary:
      'OpenAI가 파이썬 도구 uv·Ruff·ty를 만든 Astral을 인수한다고 ' +
      '발표했다. 인수가 마무리되면 Astral 팀은 Codex 팀에 합류하고 오픈소스 ' +
      '프로젝트는 계속 지원한다.',
    publishedAt: '2026-03-19',
    category: 'Corporate',
    signal: '개발자 도구',
    url: 'https://openai.com/index/openai-to-acquire-astral',
  },
  {
    id: 'monitor-internal-coding-agents',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 사내 코딩 에이전트의 이탈 행동 감시 시스템 공개',
    summary:
      'OpenAI가 사내 코딩 에이전트를 감시하는 시스템을 공개했다. GPT-5.4 ' +
      'Thinking이 대화와 추론 기록을 훑어 사용자 의도에서 벗어난 행동을 30분 ' +
      '안에 분류하고 등급을 매긴다.',
    publishedAt: '2026-03-19',
    category: 'Safety',
    signal: '에이전트 안전 감시',
    url: 'https://openai.com/index/how-we-monitor-internal-coding-agents-misalignment',
  },
  {
    id: 'demand-response-data-center-milestone',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 데이터센터 수요 반응 용량 1기가와트 확보',
    summary:
      '구글이 미국 전력사들과 맺은 장기 전력 계약에 수요 반응 용량 1기가와트를 ' +
      '확보했다고 밝혔다. 피크 시간대에 데이터센터의 머신러닝 작업 일부를 줄이거나 ' +
      '시간을 옮기는 방식이다.',
    publishedAt: '2026-03-19',
    category: 'Infrastructure',
    signal: '전력망 유연성',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/global-network/demand-response-data-center-milestone/',
  },
  {
    id: 'stitch-ai-ui-design',
    source: 'Google DeepMind',
    kind: 'company',
    title: '자연어를 UI 디자인으로 바꾸는 캔버스 Stitch 공개',
    summary:
      '구글 랩스가 자연어를 고충실도 UI 디자인으로 바꾸는 디자인 캔버스 ' +
      'Stitch를 소개했다. 무한 캔버스와 디자인 에이전트, 클릭 가능한 프로토타입 ' +
      '생성 기능을 담았다.',
    publishedAt: '2026-03-18',
    category: 'Product',
    signal: 'AI 디자인 도구',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-ai-ui-design/',
  },
  {
    id: 'full-stack-vibe-coding-ai-studio',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google AI Studio, 백엔드까지 만드는 풀스택 바이브 코딩',
    summary:
      '구글이 AI Studio의 바이브 코딩 환경을 개편해 프런트엔드뿐 아니라 ' +
      '백엔드까지 프롬프트로 만들 수 있게 했다. Antigravity 코딩 에이전트가 ' +
      '이 환경을 구동하고 Firebase가 데이터베이스와 인증을 맡는다.',
    publishedAt: '2026-03-18',
    category: 'Product',
    signal: '에이전틱 코딩',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/full-stack-vibe-coding-google-ai-studio/',
  },
  {
    id: 'measuring-agi-cognitive-framework',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'DeepMind, AGI 진척도를 재는 인지 평가 체계 공개',
    summary:
      '구글 딥마인드가 AI의 인지 능력을 평가하는 인지 분류 체계 논문을 공개했다. ' +
      '지각·기억·추론 등 열 개 인지 영역을 정의하고 인간 기준선과 비교하는 3단계 ' +
      '평가 절차를 제시했다.',
    publishedAt: '2026-03-17',
    category: 'Research',
    signal: 'AGI 평가',
    url: 'https://deepmind.google/blog/measuring-progress-toward-agi-a-cognitive-framework/',
  },
  {
    id: 'japan-teen-safety-blueprint',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI 일본, Japan Teen Safety Blueprint 발표',
    summary:
      'OpenAI 일본 법인이 10대 사용자 보호 프레임워크 Japan Teen ' +
      'Safety Blueprint를 발표했다. 연령 추정, 18세 미만 정책 강화, ' +
      '보호자 도구 확대, 웰빙 중심 설계 네 축으로 구성된다.',
    publishedAt: '2026-03-17',
    category: 'Safety',
    signal: '청소년 보호 정책',
    url: 'https://openai.com/index/japan-teen-safety-blueprint',
  },
  {
    id: 'introducing-gpt-5-4-mini-and-nano',
    source: 'OpenAI',
    kind: 'model',
    title: 'OpenAI, 소형 모델 GPT-5.4 mini와 nano 공개',
    summary:
      'OpenAI가 소형 모델 GPT-5.4 mini와 nano를 공개했다. ' +
      'mini는 GPT-5 mini보다 2배 이상 빠르면서 SWE-Bench Pro ' +
      '54.4%를 기록했고, nano는 API 전용으로 분류·데이터 추출 같은 작업을 ' +
      '겨냥한다.',
    publishedAt: '2026-03-17',
    category: 'Frontier',
    signal: '소형 에이전틱 모델',
    url: 'https://openai.com/index/introducing-gpt-5-4-mini-and-nano',
    model: {
      family: 'GPT',
      name: 'GPT-5.4 mini · nano',
      kind: '모델 패밀리',
      status: '공개',
      useCase: '고빈도 코딩·서브에이전트 작업',
      headline:
        '큰 모델의 일을 나눠 맡는 저지연 소형 모델 두 종',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'gemini-api-tooling-updates',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini API, 도구 조합과 컨텍스트 순환·지도 그라운딩 추가',
    summary:
      '구글이 Gemini API에서 함수 호출과 내장 도구를 한 번의 호출로 함께 쓸 ' +
      '수 있게 했다. 도구 출력을 맥락에 남겨 다음 단계에서 재사용하는 컨텍스트 ' +
      '순환과 Gemini 3용 지도 그라운딩도 열었다.',
    publishedAt: '2026-03-17',
    category: 'Product',
    signal: '에이전트 도구',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/gemini-api-tooling-updates/',
  },
  {
    id: 'clean-energy-reliability-michigan',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 미시간에 데이터센터 짓고 청정에너지 2.7기가와트 확충',
    summary:
      '구글이 DTE 에너지와 함께 미시간에 새 데이터센터를 개발하고 청정 자원 ' +
      '2.7기가와트를 계통에 붙이기로 했다. 부지는 밴뷰런 타운십을 검토 중이며 ' +
      '에너지 임팩트 펀드 1천만 달러도 함께 조성한다.',
    publishedAt: '2026-03-17',
    category: 'Infrastructure',
    signal: '컴퓨트 증설',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/global-network/clean-energy-reliability-michigan/',
  },
  {
    id: 'ai-powered-open-source-security',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google 등 5개사, 오픈소스 보안에 1,250만 달러 출연',
    summary:
      '구글이 아마존·앤스로픽·마이크로소프트·오픈AI와 함께 오픈소스 보안에 ' +
      '1,250만 달러를 출연한다. 자금은 Alpha-Omega와 OpenSSF가 ' +
      '운용하고, Big Sleep·CodeMender 등 DeepMind 도구를 ' +
      '오픈소스로 확대한다.',
    publishedAt: '2026-03-17',
    category: 'Safety',
    signal: '오픈소스 보안',
    url: 'https://blog.google/innovation-and-ai/technology/safety-security/ai-powered-open-source-security/',
  },
  {
    id: 'more-control-over-gemini-api-costs',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini API에 월 지출 상한과 사용량 대시보드 도입',
    summary:
      '구글이 Gemini API에 프로젝트별 월 지출 상한을 도입하고 사용량 등급 ' +
      '체계를 개편했다. AI 스튜디오에는 청구 설정과 요청 한도·비용·사용량 ' +
      '대시보드가 새로 들어갔다.',
    publishedAt: '2026-03-16',
    category: 'Product',
    signal: 'API 지출 관리',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/more-control-over-gemini-api-costs/',
  },
  {
    id: 'google-industry-accord-combat-scams-fraud',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, UN 정상회의서 온라인 사기 방지 산업 협약 서명',
    summary:
      '구글이 빈에서 열린 UN 글로벌 사기 정상회의에서 온라인 사기 방지 산업 협약에 ' +
      '서명했다. 어도비·아마존·메타·마이크로소프트·오픈AI 등 11개 기업이 함께 ' +
      '이름을 올렸다.',
    publishedAt: '2026-03-16',
    category: 'Safety',
    signal: '사기 방지 협약',
    url: 'https://blog.google/innovation-and-ai/technology/safety-security/google-industry-accord-combat-scams-fraud/',
  },
  {
    id: 'claude-partner-network',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, Claude Partner Network에 1억 달러 투입',
    summary:
      '앤스로픽이 Claude 파트너 네트워크에 2026년 초기 자금 1억 달러를 ' +
      '투입한다고 밝혔다. 액센츄어·딜로이트·코그니전트·인포시스가 참여하며 가입비 없이 ' +
      '신청을 받는다.',
    publishedAt: '2026-03-12',
    category: 'Corporate',
    signal: '파트너 생태계',
    url: 'https://www.anthropic.com/news/claude-partner-network',
  },
  {
    id: 'wiz-acquisition',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 클라우드 보안 기업 Wiz 인수 완료',
    summary:
      '구글이 2025년 3월 발표한 클라우드·AI 보안 기업 Wiz 인수를 2026년 ' +
      '3월 11일 마무리했다. Wiz는 브랜드를 유지한 채 구글 클라우드에 합류하고 ' +
      '멀티클라우드 지원도 이어 간다.',
    publishedAt: '2026-03-11',
    category: 'Corporate',
    signal: '클라우드 보안',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/google-cloud/wiz-acquisition/',
  },
  {
    id: 'the-anthropic-institute',
    source: 'Anthropic',
    kind: 'company',
    title: 'The Anthropic Institute 출범, 공공정책 팀 확대',
    summary:
      '앤스로픽이 The Anthropic Institute를 출범하고 공공정책 팀을 ' +
      '확대한다고 밝혔다. 프런티어 레드팀·사회적 영향·경제 연구 팀을 한데 모아 ' +
      '강력한 AI의 사회적 영향을 연구한다.',
    publishedAt: '2026-03-11',
    category: 'Corporate',
    signal: 'AI 정책',
    url: 'https://www.anthropic.com/news/the-anthropic-institute',
  },
  {
    id: 'growing-up-digital-age-gemini-youth',
    source: 'Google DeepMind',
    kind: 'company',
    title: '청소년을 위한 더 안전한 생성형 AI 로드맵',
    summary:
      '구글이 더블린 \'Growing Up in the Digital Age\' 서밋에서 ' +
      '청소년 대상 생성형 AI 안전 방침을 공개했다. 미성년자 부적합 콘텐츠 금지와 ' +
      'AI 페르소나 제한을 명시했다.',
    publishedAt: '2026-03-11',
    category: 'Safety',
    signal: '청소년 AI 안전',
    url: 'https://blog.google/innovation-and-ai/technology/families/growing-up-digital-age-gemini-youth/',
  },
  {
    id: 'equip-responses-api-computer-environment',
    source: 'OpenAI',
    kind: 'company',
    title: 'Responses API에 셸과 컨테이너를 더해 에이전트 실행 환경 제공',
    summary:
      'OpenAI가 Responses API에 셸 도구와 호스팅 컨테이너를 붙여 만든 ' +
      '에이전트 실행 환경을 설명했다. 모델이 명령을 제안하면 API가 격리된 ' +
      '컨테이너에서 실행하고, 컴팩션으로 컨텍스트가 차도 작업을 이어 간다.',
    publishedAt: '2026-03-11',
    category: 'Product',
    signal: '에이전트 런타임',
    url: 'https://openai.com/index/equip-responses-api-computer-environment',
  },
  {
    id: 'agents-resist-prompt-injection',
    source: 'OpenAI',
    kind: 'company',
    title: '프롬프트 인젝션에 견디는 AI 에이전트 설계법',
    summary:
      'OpenAI가 프롬프트 인젝션을 사회공학 문제로 보고 방어하는 접근을 공개했다. ' +
      '입력 필터링에 기대는 대신 에이전트 권한을 제한하고, 대화에서 얻은 정보가 ' +
      '제3자로 나갈 때 Safe Url이 사용자 확인을 받거나 차단한다.',
    publishedAt: '2026-03-11',
    category: 'Research',
    signal: '에이전트 보안',
    url: 'https://openai.com/index/designing-agents-to-resist-prompt-injection',
  },
  {
    id: 'sydney-fourth-office-asia-pacific',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 아시아태평양 네 번째 거점으로 시드니 사무소',
    summary:
      '앤스로픽이 시드니에 아시아태평양 네 번째 사무소를 연다고 밝혔다. ' +
      '도쿄·벵갈루루·서울에 이은 거점으로, 몇 주 안에 문을 열고 현지 ' +
      '기업·스타트업·연구 고객을 담당한다.',
    publishedAt: '2026-03-10',
    category: 'Corporate',
    signal: '지역 확장',
    url: 'https://www.anthropic.com/news/sydney-fourth-office-asia-pacific',
  },
  {
    id: 'learn-math-and-science-in-chatgpt',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT에 수학·과학을 배우는 대화형 시각 설명 추가',
    summary:
      'ChatGPT가 수학·과학 개념을 다루는 대화형 시각 설명을 추가했다. 70개 ' +
      '이상의 핵심 개념에서 변수를 직접 조정하며 그래프와 결과가 어떻게 바뀌는지 볼 ' +
      '수 있고, 모든 요금제에 전 세계 동시 제공된다.',
    publishedAt: '2026-03-10',
    category: 'Product',
    signal: 'AI 교육',
    url: 'https://openai.com/index/new-ways-to-learn-math-and-science-in-chatgpt',
  },
  {
    id: 'instruction-hierarchy-challenge',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 지시 계층 학습 데이터셋 IH-Challenge 공개',
    summary:
      'OpenAI가 지시 계층 학습용 강화학습 데이터셋 IH-Challenge를 ' +
      '논문과 함께 공개했다. 시스템·개발자·사용자·도구 순의 신뢰 위계를 지키도록 ' +
      '훈련하면 안전 조종성과 프롬프트 인젝션 내성이 함께 오른다는 결과를 제시했다.',
    publishedAt: '2026-03-10',
    category: 'Research',
    signal: '지시 계층',
    url: 'https://openai.com/index/instruction-hierarchy-challenge',
  },
  {
    id: 'gemini-embedding-2',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Gemini Embedding 2 공개 — 첫 네이티브 멀티모달 임베딩 모델',
    summary:
      '구글이 제미나이 아키텍처 기반의 첫 완전 멀티모달 임베딩 모델 Gemini ' +
      'Embedding 2를 공개 프리뷰로 내놨다. 텍스트·이미지·영상·오디오·문서를 ' +
      '하나의 임베딩 공간에 매핑하며 Gemini API와 Vertex AI에서 ' +
      '제공된다.',
    publishedAt: '2026-03-10',
    category: 'Multimodal',
    signal: '멀티모달 임베딩',
    url: 'https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-embedding-2/',
    model: {
      family: 'Gemini',
      name: 'Gemini Embedding 2',
      kind: '신규 모델',
      status: '공개',
      useCase: '멀티모달 검색·RAG',
      headline:
        '다섯 모달리티를 하나의 벡터 공간에서 다루는 임베딩 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'openai-to-acquire-promptfoo',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, AI 보안 테스트 플랫폼 Promptfoo 인수',
    summary:
      'OpenAI가 AI 보안 테스트 플랫폼 Promptfoo를 인수한다고 밝혔다. ' +
      '인수가 마무리되면 Promptfoo 기술을 기업용 플랫폼 OpenAI ' +
      'Frontier에 넣어 배포 전 취약점 점검과 레드팀 기능을 기본으로 제공한다.',
    publishedAt: '2026-03-09',
    category: 'Corporate',
    signal: 'AI 보안 테스트',
    url: 'https://openai.com/index/openai-to-acquire-promptfoo',
  },
  {
    id: 'mozilla-firefox-security',
    source: 'Anthropic',
    kind: 'company',
    title: 'Firefox 보안 강화를 위해 Mozilla와 협업',
    summary:
      '앤스로픽이 모질라와 함께 Claude로 파이어폭스 코드의 취약점을 찾은 결과를 ' +
      '공개했다. Opus 4.6이 2주 동안 22건을 찾아냈고 모질라는 그중 14건을 ' +
      '고위험으로 분류했다.',
    publishedAt: '2026-03-06',
    category: 'Product',
    signal: 'AI 보안 연구',
    url: 'https://www.anthropic.com/news/mozilla-firefox-security',
  },
  {
    id: 'codex-security-now-in-research-preview',
    source: 'OpenAI',
    kind: 'company',
    title: '애플리케이션 보안 에이전트 Codex Security 리서치 프리뷰',
    summary:
      'OpenAI가 애플리케이션 보안 에이전트 Codex Security를 리서치 ' +
      '프리뷰로 열었다. 저장소를 분석해 위협 모델을 만들고 취약점을 샌드박스에서 ' +
      '검증한 뒤 패치를 제안하며, Codex 웹의 ' +
      'Pro·Enterprise·Business·Edu에 한 달 무료로 열린다.',
    publishedAt: '2026-03-06',
    category: 'Product',
    signal: '보안 에이전트 프리뷰',
    url: 'https://openai.com/index/codex-security-now-in-research-preview',
  },
  {
    id: 'where-stand-department-war',
    source: 'Anthropic',
    kind: 'company',
    title: '미 국방부와의 상황에 대한 Anthropic의 입장',
    summary:
      'Anthropic은 3월 4일 미 국방부(Department of War)로부터 ' +
      '자사를 국가안보 공급망 위험으로 지정한다는 서한을 받았다고 밝혔습니다. 법적 ' +
      '근거가 없다고 보고 법원에서 다투겠다는 입장입니다.',
    publishedAt: '2026-03-05',
    category: 'Corporate',
    signal: 'AI 정책',
    url: 'https://www.anthropic.com/news/where-stand-department-war',
  },
  {
    id: 'introducing-gpt-5-4',
    source: 'OpenAI',
    kind: 'model',
    title: 'GPT-5.4 공개, GPT-5.4 Pro도 함께 출시',
    summary:
      'OpenAI가 GPT-5.4를 ChatGPT·API·Codex에 공개하고 ' +
      'GPT-5.4 Pro도 함께 냈다. GDPval 83.0%, ' +
      'OSWorld-Verified 75.0%를 기록했고 컴퓨터 사용 능력을 범용 ' +
      '모델에 처음으로 기본 탑재했다.',
    publishedAt: '2026-03-05',
    category: 'Frontier',
    signal: '프런티어 모델',
    url: 'https://openai.com/index/introducing-gpt-5-4',
    model: {
      family: 'GPT',
      name: 'GPT-5.4',
      kind: '신규 모델',
      status: '공개',
      useCase: '전문 지식 작업과 컴퓨터 사용 에이전트',
      headline:
        '컴퓨터 사용을 기본으로 갖춘 첫 범용 프런티어 모델',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'gpt-5-4-thinking-system-card',
    source: 'OpenAI',
    kind: 'company',
    title: 'GPT-5.4 Thinking 시스템 카드 공개',
    summary:
      'OpenAI가 GPT-5.4 Thinking의 시스템 카드를 공개했다. ' +
      'GPT-5 계열 최신 추론 모델로, 사이버보안 High 역량에 대한 완화 조치를 ' +
      '적용한 첫 범용 모델이라고 밝혔다.',
    publishedAt: '2026-03-05',
    category: 'Safety',
    signal: '프런티어 모델 안전',
    url: 'https://openai.com/index/gpt-5-4-thinking-system-card',
  },
  {
    id: 'chatgpt-for-excel',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT for Excel 베타 공개, 금융 데이터 연동도',
    summary:
      'OpenAI가 GPT-5.4로 구동되는 Excel 추가 기능 ChatGPT ' +
      'for Excel을 베타로 내놨다. ChatGPT 안에서 쓰는 금융 데이터 ' +
      '연동도 함께 열어, 워크북 안에서 모델을 만들고 고치고 시나리오를 돌릴 수 있게 ' +
      '했다.',
    publishedAt: '2026-03-05',
    category: 'Product',
    signal: '금융 AI 도구',
    url: 'https://openai.com/index/chatgpt-for-excel',
  },
  {
    id: 'chain-of-thought-controllability',
    source: 'OpenAI',
    kind: 'company',
    title: '추론 모델은 자기 사고 사슬을 통제하지 못한다, 그게 좋은 일',
    summary:
      'OpenAI가 추론 모델이 자기 사고 사슬(CoT)을 통제하는 능력을 측정한 ' +
      '연구를 공개했다. 프런티어 모델 13종 모두 통제에 크게 실패했고, ' +
      'OpenAI는 이를 CoT 모니터링이 아직 안전장치로 유효하다는 근거로 ' +
      '제시했다.',
    publishedAt: '2026-03-05',
    category: 'Research',
    signal: '사고 사슬 감시 가능성',
    url: 'https://openai.com/index/reasoning-models-chain-of-thought-controllability',
  },
  {
    id: 'single-minus-amplitudes-gravitons',
    source: 'OpenAI',
    kind: 'company',
    title: '단일 마이너스 산란 진폭을 중력자로 확장',
    summary:
      'OpenAI가 GPT-5.2 Pro의 도움으로 얻은 양자중력 산란 진폭 결과를 ' +
      '프리프린트로 공개했다. 트리 수준에서 0이 된다고 여겨지던 단일 마이너스 중력자 ' +
      '진폭이 특정 운동학 조건에서는 0이 아님을 보였다.',
    publishedAt: '2026-03-04',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://openai.com/index/extending-single-minus-amplitudes-to-gravitons',
  },
  {
    id: 'cinematic-video-overviews-notebooklm',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'NotebookLM에 Cinematic Video Overviews 추가',
    summary:
      'NotebookLM이 자료를 애니메이션 영상으로 만드는 Cinematic ' +
      'Video Overviews를 추가했습니다. Gemini 3와 Nano ' +
      'Banana Pro, Veo 3를 함께 써서 내레이션 슬라이드를 넘어선 시각물을 ' +
      '생성합니다.',
    publishedAt: '2026-03-04',
    category: 'Product',
    signal: '생성형 미디어',
    url: 'https://blog.google/innovation-and-ai/products/notebooklm/generate-your-own-cinematic-video-overviews-in-notebooklm/',
  },
  {
    id: 'affordability-pledge-energy-growth',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 백악관 전기요금 보호 서약 서명하고 에너지 약속 공개',
    summary:
      'Google이 백악관 전기요금 보호 서약에 서명하고 에너지 성장에 관한 다섯 ' +
      '가지 약속을 공개했습니다. 데이터센터 증설로 늘어나는 전력 비용을 전액 ' +
      '부담하겠다는 내용이 핵심입니다.',
    publishedAt: '2026-03-04',
    category: 'Infrastructure',
    signal: '에너지 정책',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/global-network/affordability-pledge-responsible-energy-growth/',
  },
  {
    id: 'gpt-5-3-instant-system-card',
    source: 'OpenAI',
    kind: 'company',
    title: 'GPT-5.3 Instant 시스템 카드 공개',
    summary:
      'OpenAI가 GPT-5.3 Instant의 시스템 카드를 함께 공개했다. 안전 ' +
      '완화 접근은 GPT-5.2 시스템 카드에 적힌 GPT-5.2 Instant의 ' +
      '것과 대체로 같다고 밝혔다.',
    publishedAt: '2026-03-03',
    category: 'Safety',
    signal: '모델 안전',
    url: 'https://openai.com/index/gpt-5-3-instant-system-card',
  },
  {
    id: 'gpt-5-3-instant',
    source: 'OpenAI',
    kind: 'model',
    title: 'GPT-5.3 Instant 공개 — 더 매끄러운 일상 대화',
    summary:
      'OpenAI가 ChatGPT에서 가장 많이 쓰이는 모델을 GPT-5.3 ' +
      'Instant로 갱신했다. 불필요한 거부와 장황한 단서를 줄이고, 웹 검색 ' +
      '답변의 정리 품질과 사실 정확도를 함께 높였다.',
    publishedAt: '2026-03-03',
    category: 'Frontier',
    signal: '대화 모델 업데이트',
    url: 'https://openai.com/index/gpt-5-3-instant',
    model: {
      family: 'GPT',
      name: 'GPT-5.3 Instant',
      kind: '신규 모델',
      status: '공개',
      useCase: '일상 대화와 웹 검색 답변',
      headline:
        '거부와 군더더기를 덜어 낸 ChatGPT 기본 대화 모델',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'gemini-3-1-flash-lite',
    source: 'Google DeepMind',
    kind: 'model',
    title: '대규모 처리를 겨냥한 Gemini 3.1 Flash-Lite 공개',
    summary:
      'Google이 대규모 처리를 겨냥한 Gemini 3.1 Flash-Lite를 ' +
      '프리뷰로 공개했습니다. 100만 토큰당 입력 0.25달러, 출력 1.50달러이며 ' +
      '추론 깊이를 조절하는 thinking level을 지원합니다.',
    publishedAt: '2026-03-03',
    category: 'Frontier',
    signal: '모델 경제성',
    url: 'https://deepmind.google/blog/gemini-3-1-flash-lite-built-for-intelligence-at-scale/',
    model: {
      family: 'Gemini',
      name: 'Gemini 3.1 Flash-Lite',
      kind: '신규 모델',
      status: '제한 공개',
      useCase: '대규모 배치 처리',
      headline:
        '대량 처리와 낮은 지연을 겨냥해 단가를 낮추고 추론 깊이를 조절할 수 있게 한 ' +
        '경량 모델입니다.',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'agreement-with-department-of-war',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 미 국방부와 AI 배포 계약 체결',
    summary:
      'OpenAI가 미 국방부와 기밀 환경에서 AI 시스템을 배포하는 계약을 맺었다고 ' +
      '밝혔다. 대량 국내 감시, 자율무기 지휘, 고위험 자동 결정 세 가지를 ' +
      '금지선으로 두고 클라우드 전용으로만 배포한다.',
    publishedAt: '2026-02-28',
    category: 'Corporate',
    signal: '국방 AI 정책',
    url: 'https://openai.com/index/our-agreement-with-the-department-of-war',
  },
  {
    id: 'update-on-mental-health-related-work',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 정신건강 관련 안전 작업 현황 공개',
    summary:
      'OpenAI가 정신건강 관련 안전 작업 현황과 소송 상황을 함께 정리해 ' +
      '공개했다. 성인 이용자가 지정한 사람에게 알림이 가는 신뢰 연락처 기능을 곧 ' +
      '도입하고, 장시간 대화를 모사하는 새 평가 방법을 적용 중이라고 밝혔다.',
    publishedAt: '2026-02-27',
    category: 'Safety',
    signal: '이용자 안전',
    url: 'https://openai.com/index/update-on-mental-health-related-work',
  },
  {
    id: 'statement-comments-secretary-war',
    source: 'Anthropic',
    kind: 'company',
    title: 'Pete Hegseth 전쟁장관 발언에 대한 Anthropic 입장문',
    summary:
      '피트 헤그세스 전쟁장관이 앤트로픽을 공급망 리스크로 지정하겠다고 밝히자 ' +
      '앤트로픽이 입장문을 냈다. 대규모 국내 감시와 완전 자율 무기, 두 가지 예외 ' +
      '요구를 거부해 협상이 결렬됐다고 설명했다.',
    publishedAt: '2026-02-27',
    category: 'Corporate',
    signal: '국방 AI 정책',
    url: 'https://www.anthropic.com/news/statement-comments-secretary-war',
  },
  {
    id: 'stateful-runtime-environment-agents-bedrock',
    source: 'OpenAI',
    kind: 'company',
    title: 'Bedrock에 Stateful Runtime Environment 공개',
    summary:
      'OpenAI가 아마존과 함께 Amazon Bedrock에서 네이티브로 도는 ' +
      'Stateful Runtime Environment를 공개했다. 상태를 유지하며 ' +
      '여러 단계로 이어지는 에이전트 작업을 고객의 AWS 환경 안에서 돌리도록 만든 ' +
      '실행 환경이다.',
    publishedAt: '2026-02-27',
    category: 'Product',
    signal: '에이전트 인프라',
    url: 'https://openai.com/index/introducing-the-stateful-runtime-environment-for-agents-in-amazon-bedrock',
  },
  {
    id: 'gemini-drop-february-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: '2월 Gemini Drop — Gemini 앱에 새로 들어간 기능들',
    summary:
      '구글이 2월 제미나이 드롭에서 앱에 새로 들어간 기능을 묶어 공개했다. 음악 ' +
      '생성 모델 Lyria 3, 이미지 모델 Nano Banana 2, Gemini ' +
      '3.1 Pro와 Deep Think 추론 모드, Veo 템플릿, 과학 논문 ' +
      '인용이 포함됐다.',
    publishedAt: '2026-02-27',
    category: 'Product',
    signal: '소비자 AI 기능',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/gemini-drop-february-2026/',
  },
  {
    id: 'continuing-microsoft-partnership',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI·Microsoft 공동 성명 — 기존 계약은 그대로',
    summary:
      '마이크로소프트와 OpenAI가 같은 날 나온 새 투자·파트너십 발표가 기존 ' +
      '계약을 바꾸지 않는다는 공동 성명을 냈다. IP 독점 라이선스, 수익 배분, ' +
      '스테이트리스 API의 Azure 독점, AGI 정의와 판정 절차가 모두 ' +
      '그대로다.',
    publishedAt: '2026-02-27',
    category: 'Corporate',
    signal: '파트너십 조건',
    url: 'https://openai.com/index/continuing-microsoft-partnership',
  },
  {
    id: 'amazon-partnership',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI와 Amazon, 500억 달러 규모 전략 파트너십',
    summary:
      'OpenAI와 아마존이 다년 전략 파트너십을 맺고 아마존이 총 500억 달러를 ' +
      '투자한다. 양사는 Bedrock에서 쓸 스테이트풀 런타임 환경을 함께 만들고, ' +
      'AWS가 기업용 플랫폼 Frontier의 독점 3자 클라우드 유통사가 된다.',
    publishedAt: '2026-02-27',
    category: 'Infrastructure',
    signal: '클라우드 컴퓨트 계약',
    url: 'https://openai.com/index/amazon-partnership',
  },
  {
    id: 'statement-department-of-war',
    source: 'Anthropic',
    kind: 'company',
    title: '국방부와의 논의에 대한 Dario Amodei의 성명',
    summary:
      '앤스로픽 CEO 다리오 아모데이가 미 국방부와의 협의 상황을 공개했다. 국방부가 ' +
      '\'모든 합법적 사용\'에 대한 동의와 안전장치 두 가지 해제를 요구했고 앤스로픽은 ' +
      '이를 거부했다고 밝혔다.',
    publishedAt: '2026-02-26',
    category: 'Corporate',
    signal: '국방 AI 정책',
    url: 'https://www.anthropic.com/news/statement-department-of-war',
  },
  {
    id: 'pacific-northwest-national-laboratory',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI·PNNL, 연방 인허가 벤치마크 DraftNEPABench 공개',
    summary:
      'OpenAI가 미 에너지부 산하 태평양북서부국립연구소(PNNL) 및 ' +
      'PermitAI 팀과 함께 연방 인허가 업무용 벤치마크 ' +
      'DraftNEPABench를 만들었다. 코딩 에이전트가 환경영향평가서 초안 ' +
      '작성을 얼마나 돕는지 측정한다.',
    publishedAt: '2026-02-26',
    category: 'Research',
    signal: '정부 AI',
    url: 'https://openai.com/index/pacific-northwest-national-laboratory',
  },
  {
    id: 'nano-banana-2',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Pro 성능에 속도를 더한 이미지 모델 Nano Banana 2 공개',
    summary:
      '구글이 이미지 생성·편집 모델 나노 바나나 2(제미나이 3.1 플래시 이미지)를 ' +
      '공개했다. 제미나이 앱과 검색, AI 스튜디오, 버텍스 AI, 플로우, 구글 ' +
      '광고에 함께 들어간다.',
    publishedAt: '2026-02-26',
    category: 'Multimodal',
    signal: '이미지 모델',
    url: 'https://deepmind.google/blog/nano-banana-2-combining-pro-capabilities-with-lightning-fast-speed/',
    model: {
      family: 'Gemini',
      name: 'Nano Banana 2',
      kind: '신규 모델',
      status: '공개',
      useCase: '이미지 생성·편집',
      headline:
        '웹 검색 기반 지식과 4K 출력을 갖춘 구글의 새 이미지 모델',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'figma-partnership',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI Codex와 Figma를 잇는 코드·디자인 양방향 연동 공개',
    summary:
      'OpenAI와 Figma가 Codex와 Figma를 잇는 통합을 내놨다. ' +
      'Figma MCP 서버로 연결해 Figma 디자인을 코드로 구현하고, 반대로 ' +
      '코드의 UI를 편집 가능한 Figma 디자인으로 되돌릴 수 있다.',
    publishedAt: '2026-02-26',
    category: 'Product',
    signal: '디자인 도구',
    url: 'https://openai.com/index/figma-partnership',
  },
  {
    id: 'flow-updates-february-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Flow에 이미지 생성·편집 추가, Whisk와 ImageFX 기능 통합',
    summary:
      '구글이 영상 제작 도구 플로우에 이미지 생성과 편집 기능을 합쳤다. 위스크와 ' +
      '이미지FX의 기능이 플로우로 들어오고 나노 바나나 모델이 핵심 경험에 통합된다.',
    publishedAt: '2026-02-25',
    category: 'Product',
    signal: '창작 도구',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-labs/flow-updates-february-2026/',
  },
  {
    id: 'disrupting-malicious-ai-uses',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 2026년 2월 AI 악용 차단 위협 보고서 공개',
    summary:
      'OpenAI가 2026년 2월 위협 보고서를 내고 AI 악용을 탐지·차단한 ' +
      '사례를 공개했다. 위협 행위자들이 AI를 웹사이트·소셜 계정 같은 기존 수단과 ' +
      '함께 쓰고, 한 공작 안에서 여러 AI 모델을 나눠 쓰는 양상을 확인했다고 ' +
      '밝혔다.',
    publishedAt: '2026-02-25',
    category: 'Safety',
    signal: 'AI 위협 보고서',
    url: 'https://openai.com/index/disrupting-malicious-ai-uses',
  },
  {
    id: 'android-multi-step-tasks',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Android에서 Gemini가 여러 단계 작업을 대신 처리한다',
    summary:
      '구글이 제미나이가 안드로이드에서 여러 단계 작업을 대신 처리하는 기능을 베타로 ' +
      '내놓는다고 밝혔다. 전원 버튼을 길게 눌러 요청하면 백그라운드에서 진행되고 ' +
      '그동안 폰은 계속 쓸 수 있다.',
    publishedAt: '2026-02-25',
    category: 'Product',
    signal: '모바일 에이전트',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/android-multi-step-tasks/',
  },
  {
    id: 'acquires-vercept',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 컴퓨터 사용 능력 강화 위해 Vercept 인수',
    summary:
      '앤스로픽이 컴퓨터 사용 기술 스타트업 버셉트를 인수했다. 버셉트 팀은 앤스로픽에 ' +
      '합류해 클로드의 컴퓨터 사용 능력을 맡고 기존 외부 제품은 몇 주 안에 ' +
      '종료된다.',
    publishedAt: '2026-02-25',
    category: 'Corporate',
    signal: '컴퓨터 사용',
    url: 'https://www.anthropic.com/news/acquires-vercept',
  },
  {
    id: 'responsible-scaling-policy-v3',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 책임 있는 스케일링 정책 3.0 공개',
    summary:
      '앤트로픽이 책임있는 스케일링 정책 3.0을 공개했다. 완화 조치를 자체 이행분과 ' +
      '업계 공동 권고로 나누고, 구속력 없는 프런티어 안전 로드맵과 3~6개월 주기 ' +
      '리스크 리포트를 새로 뒀다.',
    publishedAt: '2026-02-24',
    category: 'Safety',
    signal: 'AI 정책',
    url: 'https://www.anthropic.com/news/responsible-scaling-policy-v3',
  },
  {
    id: 'producerai',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google Labs, AI 음악 제작 도구 ProducerAI 공개',
    summary:
      '구글 랩스가 생성형 AI 음악 제작 플랫폼 ProducerAI를 공개했다. ' +
      '제미나이와 음악 모델 Lyria 3에 Veo·나노 바나나를 묶어 가사 작성부터 ' +
      '멜로디 다듬기와 오디오 이펙트까지 대화로 다룬다.',
    publishedAt: '2026-02-24',
    category: 'Product',
    signal: '생성형 미디어',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-labs/producerai/',
  },
  {
    id: 'opal-agent',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Opal에 에이전트 스텝 추가 — 모델·도구를 스스로 고른다',
    summary:
      '구글 랩스가 워크플로 도구 Opal에 에이전트 스텝을 추가했다. 모델을 직접 ' +
      '고르는 대신 에이전트가 목표를 보고 도구와 모델을 스스로 정하며, 메모리·동적 ' +
      '라우팅·대화형 채팅 세 기능이 함께 들어갔다.',
    publishedAt: '2026-02-24',
    category: 'Product',
    signal: '에이전틱 워크플로',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-labs/opal-agent/',
  },
  {
    id: 'data-center-wilbarger-county',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 텍사스 윌바저 카운티에 신규 데이터센터 건설',
    summary:
      '구글이 텍사스 윌바저 카운티에 새 데이터센터를 짓는다고 밝혔다. AES가 ' +
      '개발하는 신규 청정 발전 설비와 나란히 조성되며 냉각에는 공랭 방식을 쓴다.',
    publishedAt: '2026-02-24',
    category: 'Infrastructure',
    signal: '컴퓨트 증설',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/global-network/data-center-wilbarger-county/',
  },
  {
    id: 'data-center-pine-island',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 미네소타에 데이터센터 짓고 청정전력 계약 체결',
    summary:
      '구글이 미네소타 파인아일랜드에 새 데이터센터를 짓고 엑셀에너지와 청정전력 계약 ' +
      '구조를 맺었다. 풍력 1,400MW와 태양광 200MW, 철-공기 배터리 ' +
      '저장장치 300MW를 확보하고 전력 서비스 비용은 구글이 전액 부담한다.',
    publishedAt: '2026-02-24',
    category: 'Infrastructure',
    signal: '컴퓨트 증설',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/global-network/data-center-pine-island/',
  },
  {
    id: 'arvind-kc-chief-people-officer',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 최고인사책임자에 Arvind KC 선임',
    summary:
      'OpenAI가 아빈드 KC를 최고인사책임자로 선임했다. 채용·온보딩·인재 개발의 ' +
      '기반 체계와 협업 제도를 맡고, AI로 일하는 방식이 바뀌는 과정에서 조직 운영 ' +
      '방식을 설계하는 역할을 맡는다.',
    publishedAt: '2026-02-24',
    category: 'Corporate',
    signal: '경영진 선임',
    url: 'https://openai.com/index/arvind-kc-chief-people-officer',
  },
  {
    id: 'why-we-no-longer-evaluate-swe-bench-verified',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, SWE-bench Verified 점수 보고를 중단한 이유',
    summary:
      'OpenAI가 SWE-bench Verified 점수 보고를 중단한다고 밝혔다. ' +
      '감사 결과 상당수 문제의 테스트가 정상 해법을 탈락시키고 프런티어 모델들이 정답 ' +
      '패치를 그대로 재현할 만큼 오염돼, 대신 SWE-bench Pro를 권고했다.',
    publishedAt: '2026-02-23',
    category: 'Research',
    signal: '벤치마크 오염',
    url: 'https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified',
  },
  {
    id: 'frontier-alliance-partners',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Frontier 도입 지원 파트너 프로그램 발표',
    summary:
      'OpenAI가 기업용 에이전트 플랫폼 Frontier의 도입을 돕는 파트너 ' +
      '프로그램 Frontier Alliances를 발표했다. 컨설팅 4사와 다년 ' +
      '계약을 맺고 전략 수립부터 시스템 통합, 워크플로 재설계, 글로벌 배포까지 함께 ' +
      '맡는다.',
    publishedAt: '2026-02-23',
    category: 'Corporate',
    signal: '기업용 에이전트',
    url: 'https://openai.com/index/frontier-alliance-partners',
  },
  {
    id: 'distillation-attacks',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, Claude 출력을 노린 증류 시도 적발과 차단',
    summary:
      '앤트로픽이 세 AI 연구소가 클로드 출력으로 자사 모델을 학습시킨 증류 시도를 ' +
      '적발했다고 밝혔다. 딥시크·문샷·미니맥스가 약 2만 4천 개 부정 계정으로 ' +
      '1,600만 건 넘는 대화를 수집했다.',
    publishedAt: '2026-02-23',
    category: 'Safety',
    signal: '모델 보안',
    url: 'https://www.anthropic.com/news/detecting-and-preventing-distillation-attacks',
  },
  {
    id: 'first-proof-submissions',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, First Proof 챌린지에 모델의 증명 제출',
    summary:
      'OpenAI가 연구 수준 수학 문제 10개로 구성된 First Proof ' +
      '챌린지에 내부 모델의 증명 시도를 제출했다. 전문가 피드백 기준 5개 문제가 ' +
      '맞을 가능성이 높고, 2번 문제는 처음 판단과 달리 오답으로 정정했다.',
    publishedAt: '2026-02-20',
    category: 'Research',
    signal: '수학 증명 평가',
    url: 'https://openai.com/index/first-proof-submissions',
  },
  {
    id: 'claude-code-security',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude Code에 코드 보안 점검 기능 리서치 프리뷰 공개',
    summary:
      '앤트로픽이 클로드 코드 웹에 코드 보안 점검 기능을 제한 리서치 프리뷰로 ' +
      '열었다. 코드베이스를 훑어 취약점을 찾고 패치를 제안하되 적용은 사람이 승인해야 ' +
      '한다.',
    publishedAt: '2026-02-20',
    category: 'Product',
    signal: 'AI 보안',
    url: 'https://www.anthropic.com/news/claude-code-security',
  },
  {
    id: 'pomelli-photoshoot',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Pomelli에 제품 사진을 마케팅 이미지로 바꾸는 Photoshoot',
    summary:
      'Google Labs가 Pomelli에 제품 사진을 마케팅용 이미지로 바꿔 주는 ' +
      'Photoshoot 기능을 넣었습니다. Nano Banana 이미지 모델과 ' +
      '브랜드 정보를 담은 Business DNA를 결합해 중소기업에 무료로 ' +
      '제공합니다.',
    publishedAt: '2026-02-19',
    category: 'Product',
    signal: '창작 도구',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-labs/pomelli-photoshoot/',
  },
  {
    id: 'independent-research-ai-alignment',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 독립 얼라인먼트 연구 기금에 750만 달러 지원',
    summary:
      'OpenAI가 영국 AI 보안연구소(UK AISI)가 만든 독립 얼라인먼트 연구 ' +
      '기금 The Alignment Project에 750만 달러를 낸다. 기금 ' +
      '총액은 2,700만 파운드를 넘으며 과제당 5만~100만 파운드가 지원된다.',
    publishedAt: '2026-02-19',
    category: 'Corporate',
    signal: 'AI 안전 기금',
    url: 'https://openai.com/index/advancing-independent-research-ai-alignment',
  },
  {
    id: 'gemini-3-1-pro',
    source: 'Google DeepMind',
    kind: 'model',
    title: '복잡한 작업을 겨냥한 Gemini 3.1 Pro 프리뷰 공개',
    summary:
      'Google이 Gemini 3 계열의 추론 능력을 끌어올린 Gemini 3.1 ' +
      'Pro를 프리뷰로 공개했습니다. ARC-AGI-2 검증 점수 77.1%로 3 ' +
      'Pro의 두 배를 넘겼고, 정식 출시는 추후 예정입니다.',
    publishedAt: '2026-02-19',
    category: 'Frontier',
    signal: '프런티어 추론',
    url: 'https://deepmind.google/blog/gemini-3-1-pro-a-smarter-model-for-your-most-complex-tasks/',
    model: {
      family: 'Gemini',
      name: 'Gemini 3.1 Pro',
      kind: '신규 모델',
      status: '제한 공개',
      useCase: '고난도 추론·복합 작업',
      headline:
        'ARC-AGI-2 77.1%를 기록하며 Gemini 3 계열의 추론 성능을 ' +
        '끌어올린 프리뷰 모델입니다.',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'openai-for-india',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 인도 국가 단위 프로그램 OpenAI for India 발표',
    summary:
      'OpenAI가 델리 India AI Impact Summit 2026에서 인도 ' +
      '국가 단위 프로그램 OpenAI for India를 발표했다. 타타그룹과 함께 ' +
      '데이터센터·기업 도입·인력 교육을 추진하며, 인도의 주간 ChatGPT 사용자는 ' +
      '1억 명을 넘었다.',
    publishedAt: '2026-02-18',
    category: 'Corporate',
    signal: '소버린 AI 구축',
    url: 'https://openai.com/index/openai-for-india',
  },
  {
    id: 'lyria-3',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini 앱에서 Lyria 3로 음악을 만드는 기능 베타 공개',
    summary:
      'Gemini 앱에서 Lyria 3 기반 음악 생성이 베타로 열렸습니다. 텍스트나 ' +
      '이미지·영상을 재료로 30초 트랙과 커버 아트를 만들 수 있고, 모든 결과물에 ' +
      'SynthID 워터마크가 들어갑니다.',
    publishedAt: '2026-02-18',
    category: 'Product',
    signal: '생성형 미디어',
    url: 'https://deepmind.google/blog/a-new-way-to-express-yourself-gemini-can-now-create-music/',
  },
  {
    id: 'introducing-evmbench',
    source: 'OpenAI',
    kind: 'company',
    title: '스마트 컨트랙트 보안을 재는 벤치마크 EVMbench 공개',
    summary:
      'OpenAI가 Paradigm과 함께 스마트 컨트랙트 취약점을 다루는 에이전트 ' +
      '벤치마크 EVMbench를 공개했다. 감사 40건에서 추린 취약점 117개로 ' +
      '탐지·패치·익스플로잇 세 모드를 재고, 태스크와 평가 도구를 함께 배포한다.',
    publishedAt: '2026-02-18',
    category: 'Research',
    signal: '스마트 컨트랙트 벤치마크',
    url: 'https://openai.com/index/introducing-evmbench',
  },
  {
    id: 'responsible-ai-2026-report',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google, 2026년 책임 있는 AI 진행 보고서 공개',
    summary:
      'Google이 AI 원칙을 제품과 연구에 어떻게 적용했는지 정리한 2026년 ' +
      '책임 있는 AI 진행 보고서를 냈습니다. 연구 단계부터 출시 후 모니터링까지 ' +
      '아우르는 다층 거버넌스 구조를 설명합니다.',
    publishedAt: '2026-02-17',
    category: 'Safety',
    signal: 'AI 거버넌스',
    url: 'https://blog.google/innovation-and-ai/products/responsible-ai-2026-report-ongoing-work/',
  },
  {
    id: 'claude-sonnet-4-6',
    source: 'Anthropic',
    kind: 'model',
    title: 'Anthropic, Claude Sonnet 4.6 공개',
    summary:
      'Anthropic이 Claude Sonnet 4.6을 공개했습니다. 가격은 ' +
      '100만 토큰당 3달러와 15달러로 4.5와 같고, Free·Pro 플랜의 기본 ' +
      '모델이 되며 1M 토큰 컨텍스트를 베타로 제공합니다.',
    publishedAt: '2026-02-17',
    category: 'Frontier',
    signal: '모델 경제성',
    url: 'https://www.anthropic.com/news/claude-sonnet-4-6',
    model: {
      family: 'Claude',
      name: 'Claude Sonnet 4.6',
      kind: '신규 모델',
      status: '공개',
      useCase: '코딩·컴퓨터 사용 에이전트',
      headline:
        '가격을 그대로 둔 채 코딩과 컴퓨터 사용, 장문 추론을 끌어올린 Sonnet ' +
        '최신 버전입니다.',
      logo: 'assets/claude.svg',
      tone: 'claude',
    },
  },
  {
    id: 'anthropic-rwanda-mou',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 르완다 정부와 보건·교육 AI 협력 MOU 체결',
    summary:
      'Anthropic이 르완다 정부와 3년 기간의 양해각서를 맺었습니다. 보건, ' +
      '공공부문 개발자 지원, 교육 세 영역에서 Claude 도입과 역량 강화를 함께 ' +
      '진행합니다.',
    publishedAt: '2026-02-17',
    category: 'Corporate',
    signal: '공공부문 AI',
    url: 'https://www.anthropic.com/news/anthropic-rwanda-mou',
  },
  {
    id: 'bengaluru-office-partnerships-across-india',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 벵갈루루 오피스 개소와 인도 파트너십 공개',
    summary:
      '앤트로픽이 도쿄에 이어 아시아 두 번째 거점인 벵갈루루 오피스를 열고 인도 ' +
      '파트너십을 공개했다. 인도는 Claude.ai 기준 두 번째로 큰 시장이며, ' +
      '인도 런레이트 매출은 2025년 10월 이후 두 배가 됐다.',
    publishedAt: '2026-02-16',
    category: 'Corporate',
    signal: '시장 확대',
    url: 'https://www.anthropic.com/news/bengaluru-office-partnerships-across-india',
  },
  {
    id: 'new-result-theoretical-physics',
    source: 'OpenAI',
    kind: 'company',
    title: 'GPT-5.2가 이론물리학에서 새 결과를 이끌어 냈다',
    summary:
      'OpenAI가 글루온 산란 진폭에 관한 프리프린트를 arXiv에 공개했다. ' +
      '0으로 취급되던 싱글마이너스 트리 진폭이 특정 운동량 영역에서는 0이 아님을 ' +
      '보였고, 최종 공식은 GPT-5.2 Pro가 먼저 추측했다.',
    publishedAt: '2026-02-13',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://openai.com/index/new-result-theoretical-physics',
  },
  {
    id: 'lockdown-mode-elevated-risk-labels',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT에 Lockdown Mode와 Elevated Risk 라벨 도입',
    summary:
      'OpenAI가 프롬프트 인젝션 대응으로 ChatGPT 락다운 모드와 \'높은 ' +
      '위험\' 레이블을 도입했다. 락다운 모드는 데이터 유출에 쓰일 수 있는 도구와 ' +
      '기능을 결정론적으로 비활성화한다.',
    publishedAt: '2026-02-13',
    category: 'Product',
    signal: '프롬프트 인젝션 방어',
    url: 'https://openai.com/index/introducing-lockdown-mode-and-elevated-risk-labels-in-chatgpt',
  },
  {
    id: 'chris-liddell-appointed-anthropic-board',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 이사회에 Chris Liddell 선임',
    summary:
      '앤트로픽이 크리스 리델을 이사회에 선임했다. 마이크로소프트·GM·인터내셔널 ' +
      '페이퍼에서 CFO를 지냈고 트럼프 1기 백악관 부비서실장을 맡았던 인물이다.',
    publishedAt: '2026-02-13',
    category: 'Corporate',
    signal: '기업 지배구조',
    url: 'https://www.anthropic.com/news/chris-liddell-appointed-anthropic-board',
  },
  {
    id: 'beyond-rate-limits',
    source: 'OpenAI',
    kind: 'company',
    title: 'Codex와 Sora의 사용 한도를 넘어 쓰게 하는 액세스 엔진',
    summary:
      'OpenAI가 Codex·Sora에서 사용 한도를 넘어서면 크레딧으로 이어 쓰게 ' +
      '하는 실시간 액세스 엔진을 공개했다. 한도·무료 티어·크레딧·프로모션을 하나의 ' +
      '결정 워터폴로 묶어 요청 단위로 판정한다.',
    publishedAt: '2026-02-13',
    category: 'Infrastructure',
    signal: '접근 인프라',
    url: 'https://openai.com/index/beyond-rate-limits',
  },
  {
    id: 'gtig-report-ai-cyber-attacks-feb-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: '위협 행위자의 최신 AI 악용 수법을 담은 새 보고서',
    summary:
      '구글 위협 인텔리전스 그룹이 새 AI 위협 트래커 보고서를 냈다. 공격자들이 ' +
      '정보 수집·피싱·악성코드 개발에 AI를 쓰고 있으며, 프런티어 모델을 직접 노린 ' +
      'APT 공격은 관측되지 않았다고 밝혔다.',
    publishedAt: '2026-02-12',
    category: 'Safety',
    signal: 'AI 위협 인텔리전스',
    url: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/google-cloud/gtig-report-ai-cyber-attacks-feb-2026/',
  },
  {
    id: 'gpt-5-3-codex-spark',
    source: 'OpenAI',
    kind: 'model',
    title: '초고속 경량 모델 GPT-5.3-Codex-Spark 리서치 프리뷰 공개',
    summary:
      'OpenAI가 GPT-5.3-Codex의 경량 버전인 ' +
      'GPT-5.3-Codex-Spark를 리서치 프리뷰로 공개했다. Cerebras ' +
      '하드웨어에서 초당 1000토큰 이상을 내며 실시간 코딩을 겨냥한 첫 모델이다.',
    publishedAt: '2026-02-12',
    category: 'Domain',
    signal: '저지연 코딩',
    url: 'https://openai.com/index/introducing-gpt-5-3-codex-spark',
    model: {
      family: 'GPT',
      name: 'GPT-5.3-Codex-Spark',
      kind: '연구 프리뷰',
      status: '제한 공개',
      useCase: '실시간 코딩',
      headline:
        'Cerebras 가속기 위에서 도는 Codex용 초저지연 경량 모델',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'gemini-3-deep-think',
    source: 'Google DeepMind',
    kind: 'model',
    title: '과학·연구·공학을 밀어 올리는 Gemini 3 Deep Think 공개',
    summary:
      '구글이 Gemini 3 Deep Think 추론 모드를 대폭 업데이트했다. ' +
      'Humanity\'s Last Exam 48.4%, ARC-AGI-2 84.6%를 ' +
      '기록했고 Gemini API로도 처음 열린다.',
    publishedAt: '2026-02-12',
    category: 'Frontier',
    signal: '과학 추론',
    url: 'https://deepmind.google/blog/gemini-3-deep-think-advancing-science-research-and-engineering/',
    model: {
      family: 'Gemini',
      name: 'Gemini 3 Deep Think',
      kind: '신규 모델',
      status: '제한 공개',
      useCase: '과학·연구 난제 추론',
      headline:
        'ARC-AGI-2 84.6%를 기록한 구글의 최상위 추론 모드',
      logo: 'assets/gemini.svg',
      tone: 'gemini',
    },
  },
  {
    id: 'donate-public-first-action',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, Public First Action에 2천만 달러 기부',
    summary:
      '앤스로픽이 신생 초당파 501(c)(4) 단체 퍼블릭 퍼스트 액션에 2천만 ' +
      '달러를 낸다. 이 단체는 AI 공공 교육, 안전장치 확산, 미국의 AI 주도권 ' +
      '확보를 활동 목표로 내걸었다.',
    publishedAt: '2026-02-12',
    category: 'Corporate',
    signal: 'AI 정책',
    url: 'https://www.anthropic.com/news/donate-public-first-action',
  },
  {
    id: 'anthropic-raises-30-billion-series-g',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 3800억 달러 가치로 시리즈 G 300억 달러 조달',
    summary:
      '앤트로픽이 시리즈 G로 300억 달러를 조달했다. 투자 후 기업가치는 3800억 ' +
      '달러이며, 현재 런레이트 매출은 140억 달러라고 함께 밝혔다.',
    publishedAt: '2026-02-12',
    category: 'Corporate',
    signal: '자본 확충',
    url: 'https://www.anthropic.com/news/anthropic-raises-30-billion-series-g-funding-380-billion-post-money-valuation',
  },
  {
    id: 'covering-electricity-price-increases',
    source: 'Anthropic',
    kind: 'company',
    title: '데이터센터가 올린 전기요금을 Anthropic이 부담한다',
    summary:
      '앤스로픽이 자사 데이터센터 탓에 오르는 소비자 전기요금을 회사가 떠안겠다고 ' +
      '밝혔다. 계통 연계 공사비 전액과 수요 증가에서 오는 가격 상승분을 모두 ' +
      '부담하는 구조다.',
    publishedAt: '2026-02-11',
    category: 'Infrastructure',
    signal: '컴퓨트 증설',
    url: 'https://www.anthropic.com/news/covering-electricity-price-increases',
  },
  {
    id: 'gemini-deep-think-discovery',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini Deep Think로 수학·과학 난제에 도전한 논문 두 편',
    summary:
      '구글 딥마인드가 Gemini Deep Think로 수학·물리·전산학 연구 난제를 ' +
      '다룬 논문 두 편을 냈다. 수학 연구 에이전트 Aletheia는 사람 개입 없이 ' +
      '논문 한 편을 만들어 냈다.',
    publishedAt: '2026-02-09',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://deepmind.google/blog/accelerating-mathematical-and-scientific-discovery-with-gemini-deep-think/',
  },
  {
    id: 'bringing-chatgpt-to-genaimil',
    source: 'OpenAI',
    kind: 'company',
    title: '미 전쟁부 AI 플랫폼 GenAI.mil에 ChatGPT 배포',
    summary:
      '오픈AI가 미 전쟁부의 보안 AI 플랫폼 GenAI.mil에 ChatGPT ' +
      '맞춤형 버전을 배포한다. 민간·군 인력 300만 명이 쓰는 비기밀 업무 환경이 ' +
      '대상이다.',
    publishedAt: '2026-02-09',
    category: 'Corporate',
    signal: '국방 도입',
    url: 'https://openai.com/index/bringing-chatgpt-to-genaimil',
  },
  {
    id: 'our-approach-to-localization',
    source: 'OpenAI',
    kind: 'company',
    title: '어디서나 통하는 AI — OpenAI의 현지화 원칙',
    summary:
      '오픈AI가 국가별 현지화를 어떻게 하는지 원칙 문서를 공개했다. 언어와 톤은 ' +
      '지역에 맞추되 모델 사양의 구속력 있는 규칙과 사실의 내용·균형은 바꾸지 ' +
      '않는다는 것이 골자다.',
    publishedAt: '2026-02-06',
    category: 'Corporate',
    signal: '소버린 AI',
    url: 'https://openai.com/index/our-approach-to-localization',
  },
  {
    id: 'trusted-access-for-cyber',
    source: 'OpenAI',
    kind: 'company',
    title: '사이버 모델 접근을 여는 파일럿 Trusted Access for Cyber',
    summary:
      '오픈AI가 사이버 역량이 높은 모델을 신원·신뢰 기반으로 열어 주는 파일럿 ' +
      'Trusted Access for Cyber를 시작했다. 사이버 방어 연구에는 ' +
      'API 크레딧 1,000만 달러를 함께 내건다.',
    publishedAt: '2026-02-05',
    category: 'Safety',
    signal: '사이버 방어 접근',
    url: 'https://openai.com/index/trusted-access-for-cyber',
  },
  {
    id: 'introducing-openai-frontier',
    source: 'OpenAI',
    kind: 'company',
    title: '기업용 AI 에이전트 플랫폼 OpenAI Frontier 공개',
    summary:
      '오픈AI가 기업이 AI 에이전트를 구축·배포·관리하는 플랫폼 Frontier를 ' +
      '내놨다. 사내 시스템을 잇는 비즈니스 컨텍스트, 에이전트별 신원과 권한, 성과 ' +
      '평가를 한 곳에 묶었다.',
    publishedAt: '2026-02-05',
    category: 'Product',
    signal: '기업용 에이전트',
    url: 'https://openai.com/index/introducing-openai-frontier',
  },
  {
    id: 'introducing-gpt-5-3-codex',
    source: 'OpenAI',
    kind: 'model',
    title: '코딩과 추론을 한 모델로 묶은 GPT-5.3-Codex 공개',
    summary:
      '오픈AI가 GPT-5.3-Codex를 공개했다. 직전 Codex의 코딩 능력과 ' +
      'GPT-5.2급 추론·전문 지식을 한 모델로 묶었고, 인프라 개선으로 처리 ' +
      '속도가 25% 올랐다.',
    publishedAt: '2026-02-05',
    category: 'Domain',
    signal: '에이전틱 모델',
    url: 'https://openai.com/index/introducing-gpt-5-3-codex',
    model: {
      family: 'GPT',
      name: 'GPT-5.3-Codex',
      kind: '신규 모델',
      status: '공개',
      useCase: '장기 실행 코딩 에이전트',
      headline:
        '코딩과 컴퓨터 조작을 한 모델에 묶은 Codex 최신판',
      logo: 'assets/openai.svg',
      tone: 'gpt',
    },
  },
  {
    id: 'gpt-5-lowers-protein-synthesis-cost',
    source: 'OpenAI',
    kind: 'company',
    title: 'GPT-5로 무세포 단백질 합성 비용을 40% 낮췄다',
    summary:
      '오픈AI가 긴코 바이오웍스의 클라우드 실험실에 GPT-5를 연결해 무세포 단백질 ' +
      '합성(CFPS) 조성을 최적화했다. 폐쇄 루프 실험을 여섯 번 돌려 단백질 생산 ' +
      '비용을 40% 낮췄다.',
    publishedAt: '2026-02-05',
    category: 'Research',
    signal: '과학 AI',
    url: 'https://openai.com/index/gpt-5-lowers-protein-synthesis-cost',
  },
  {
    id: 'gpt-5-3-codex-system-card',
    source: 'OpenAI',
    kind: 'company',
    title: 'GPT-5.3-Codex 시스템 카드 — 사이버보안 첫 High 분류',
    summary:
      'OpenAI가 GPT-5.3-Codex 시스템 카드를 냈다. 생물학에 이어 ' +
      '사이버보안까지 Preparedness Framework의 High ' +
      'capability로 처음 분류해 안전장치를 켰고, AI 자기개선은 High에 ' +
      '이르지 않았다고 밝혔다.',
    publishedAt: '2026-02-05',
    category: 'Safety',
    signal: '사이버 High 등급',
    url: 'https://openai.com/index/gpt-5-3-codex-system-card',
  },
  {
    id: 'claude-opus-4-6',
    source: 'Anthropic',
    kind: 'model',
    title: 'Claude Opus 4.6 공개 — 100만 토큰 컨텍스트와 적응형 사고',
    summary:
      'Anthropic이 Claude Opus 4.6을 공개했다. Opus 계열 ' +
      '처음으로 100만 토큰 컨텍스트를 베타 지원하고, 확장 사고를 모델이 알아서 ' +
      '켜는 적응형 사고와 저·중·고·최대 네 단계 노력 설정이 들어갔다.',
    publishedAt: '2026-02-05',
    category: 'Frontier',
    signal: '롱 컨텍스트 모델',
    url: 'https://www.anthropic.com/news/claude-opus-4-6',
    model: {
      family: 'Claude',
      name: 'Claude Opus 4.6',
      kind: '신규 모델',
      status: '공개',
      useCase: '장기 실행 에이전트 코딩',
      headline:
        'Opus 계열 처음으로 100만 토큰 컨텍스트를 베타에서 연다',
      logo: 'assets/claude.svg',
      tone: 'claude',
    },
  },
  {
    id: 'apple-xcode-claude-agent-sdk',
    source: 'Anthropic',
    kind: 'company',
    title: 'Apple Xcode가 Claude Agent SDK를 지원한다',
    summary:
      'Xcode 26.3에 Claude Agent SDK가 들어갔다. Claude가 ' +
      '프로젝트 전체 구조를 먼저 파악하고 고칠 파일을 스스로 고른 뒤 반복 수정하는 ' +
      '자율 작업이 Apple IDE 안에서 돌아간다.',
    publishedAt: '2026-02-03',
    category: 'Product',
    signal: 'IDE 에이전트',
    url: 'https://www.anthropic.com/news/apple-xcode-claude-agent-sdk',
  },
  {
    id: 'snowflake-partnership',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI와 Snowflake, 기업 데이터에 프런티어 모델 붙인다',
    summary:
      'OpenAI와 스노우플레이크가 2억 달러 규모의 다년 파트너십을 맺고 ' +
      'OpenAI 모델을 Cortex AI와 Snowflake ' +
      'Intelligence에 넣는다. 고객은 자사 데이터에 붙은 에이전트와 앱을 ' +
      '스노우플레이크 안에서 만들 수 있다.',
    publishedAt: '2026-02-02',
    category: 'Product',
    signal: '기업 데이터 AI',
    url: 'https://openai.com/index/snowflake-partnership',
  },
  {
    id: 'kaggle-game-arena-updates',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Kaggle Game Arena에 늑대인간·포커 벤치마크 추가',
    summary:
      'Google DeepMind가 Kaggle Game Arena에 늑대인간과 포커 ' +
      '벤치마크를 새로 열고 체스 리더보드를 갱신했다. 자연어 대화로만 진행되는 사회적 ' +
      '추리와 불완전 정보 아래의 위험 관리를 평가 축으로 넣었다.',
    publishedAt: '2026-02-02',
    category: 'Research',
    signal: '모델 평가',
    url: 'https://blog.google/innovation-and-ai/models-and-research/google-deepmind/kaggle-game-arena-updates/',
  },
  {
    id: 'introducing-the-codex-app',
    source: 'OpenAI',
    kind: 'company',
    title: '여러 에이전트를 한 번에 다루는 macOS용 Codex 앱 공개',
    summary:
      'OpenAI가 여러 에이전트를 동시에 관리하는 macOS용 Codex 앱을 ' +
      '내놨다. 스킬과 예약 실행 기능을 갖췄고, 한시적으로 무료·Go 사용자에게도 ' +
      '열면서 유료 요금제의 사용량 한도를 두 배로 올린다.',
    publishedAt: '2026-02-02',
    category: 'Product',
    signal: '코딩 에이전트',
    url: 'https://openai.com/index/introducing-the-codex-app',
  },
  {
    id: 'anthropic-allen-institute-hhmi',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, Allen Institute·HHMI와 과학 연구 협력',
    summary:
      'Anthropic이 Allen Institute, Howard Hughes ' +
      'Medical Institute와 과학 연구 협력을 맺었다. HHMI는 ' +
      'Janelia 캠퍼스를 거점으로 실험실용 에이전트를, Allen ' +
      'Institute는 데이터 분석용 다중 에이전트를 만든다.',
    publishedAt: '2026-02-02',
    category: 'Corporate',
    signal: '과학 AI',
    url: 'https://www.anthropic.com/news/anthropic-partners-with-allen-institute-and-howard-hughes-medical-institute',
  },
  {
    id: 'gemini-drop-january-2026',
    source: 'Google DeepMind',
    kind: 'company',
    title: '1월 Gemini Drop에 담긴 개인화 기능과 Chrome 자동 브라우징',
    summary:
      '구글이 1월 제미나이 드롭에서 개인화 기능 Personal ' +
      'Intelligence와 크롬 자동 브라우징을 공개했다. Veo 3.1 ' +
      '이미지-투-비디오와 SAT 모의고사 기능도 함께 들어갔다.',
    publishedAt: '2026-01-30',
    category: 'Product',
    signal: '소비자 AI',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/gemini-drop-january-2026/',
  },
  {
    id: 'retiring-gpt-4o-and-older-models',
    source: 'OpenAI',
    kind: 'model',
    title: 'ChatGPT에서 GPT-4o·GPT-4.1·o4-mini 지원 종료',
    summary:
      'OpenAI가 2026년 2월 13일 ChatGPT에서 GPT-4o, ' +
      'GPT-4.1, GPT-4.1 mini, o4-mini를 내린다. 앞서 예고한 ' +
      'GPT-5 Instant·Thinking 종료와 같은 날이며, API 쪽은 당장 ' +
      '바뀌지 않는다.',
    publishedAt: '2026-01-29',
    category: 'Frontier',
    signal: '모델 지원 종료',
    url: 'https://openai.com/index/retiring-gpt-4o-and-older-models',
  },
  {
    id: 'project-genie',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Genie 3로 세계를 실시간 생성하는 실험 웹 앱 Project Genie',
    summary:
      '구글 딥마인드가 실험용 웹 앱 Project Genie를 공개했다. Genie ' +
      '3 월드 모델로 텍스트와 이미지에서 상호작용 가능한 세계를 실시간 생성하고 ' +
      '탐색·리믹스할 수 있다.',
    publishedAt: '2026-01-29',
    category: 'Product',
    signal: '월드 모델',
    url: 'https://deepmind.google/blog/project-genie-experimenting-with-infinite-interactive-worlds/',
  },
  {
    id: 'the-next-chapter-for-ai-in-the-eu',
    source: 'OpenAI',
    kind: 'company',
    title: 'EU 경제 청사진 2.0 — OpenAI의 유럽 AI 확산 계획',
    summary:
      'OpenAI가 EU 경제 청사진 2.0을 내고 유럽의 AI 도입 확대 계획을 ' +
      '밝혔다. Booking.com과 함께 6개국 중소기업 2만 곳을 교육하는 SME ' +
      'AI 액셀러레이터와 50만 유로 규모 청소년 안전 보조금 프로그램을 시작한다.',
    publishedAt: '2026-01-28',
    category: 'Safety',
    signal: 'EU AI 정책',
    url: 'https://openai.com/index/the-next-chapter-for-ai-in-the-eu',
  },
  {
    id: 'ai-agent-link-safety',
    source: 'OpenAI',
    kind: 'company',
    title: '에이전트가 링크를 열 때 데이터를 지키는 방법',
    summary:
      'OpenAI가 에이전트가 URL을 자동으로 열 때 생기는 데이터 유출을 막는 ' +
      '방식을 공개했다. 사용자 대화와 무관한 독립 웹 인덱스가 이미 관찰한 URL만 ' +
      '자동 조회를 허용하고, 확인되지 않은 링크는 경고를 거쳐 사용자가 직접 승인하게 ' +
      '했다.',
    publishedAt: '2026-01-28',
    category: 'Safety',
    signal: '에이전트 보안',
    url: 'https://openai.com/index/ai-agent-link-safety',
  },
  {
    id: 'introducing-prism',
    source: 'OpenAI',
    kind: 'company',
    title: '과학 논문 작성·협업 워크스페이스 Prism 공개',
    summary:
      'OpenAI가 과학 논문 작성·협업 워크스페이스 Prism을 공개했다. ' +
      'GPT-5.2를 LaTeX 편집 환경에 직접 붙였고, ChatGPT 개인 계정만 ' +
      '있으면 프로젝트와 공동 작업자 수 제한 없이 무료로 쓸 수 있다.',
    publishedAt: '2026-01-27',
    category: 'Product',
    signal: '논문 작성 공간',
    url: 'https://openai.com/index/introducing-prism',
  },
  {
    id: 'gov-uk-partnership',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 영국 정부 GOV.UK에 AI 어시스턴트 공급',
    summary:
      '영국 과학혁신기술부가 GOV.UK용 AI 어시스턴트 개발사로 앤트로픽을 ' +
      '선정했다. 클로드 기반으로 구직·훈련 안내부터 시작해 정부 서비스 이용을 ' +
      '단계별로 돕는다.',
    publishedAt: '2026-01-27',
    category: 'Corporate',
    signal: '공공부문 AI',
    url: 'https://www.anthropic.com/news/gov-UK-partnership',
  },
  {
    id: 'gdp-premium-ai-pro-ultra',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Google AI Pro·Ultra 구독에 개발자 프로그램 프리미엄 포함',
    summary:
      '구글이 Google AI Pro·Ultra 구독에 개발자 프로그램 프리미엄 ' +
      '혜택을 추가 비용 없이 포함시켰다. 구독 등급에 따라 매달 구글 클라우드 ' +
      '크레딧이 함께 지급된다.',
    publishedAt: '2026-01-27',
    category: 'Product',
    signal: '개발자 요금제',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/gdp-premium-ai-pro-ultra/',
  },
  {
    id: 'agentic-vision-gemini-3-flash',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Gemini 3 Flash에 이미지를 직접 다루는 Agentic Vision 추가',
    summary:
      '구글이 Gemini 3 Flash에 Agentic Vision을 추가했다. ' +
      '모델이 파이썬 코드를 직접 실행해 이미지를 확대하거나 잘라 보고 그 결과를 다시 ' +
      '입력에 넣어 가며 추론한다.',
    publishedAt: '2026-01-27',
    category: 'Frontier',
    signal: '에이전틱 비전',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/agentic-vision-gemini-3-flash/',
  },
  {
    id: 'claude-new-constitution',
    source: 'Anthropic',
    kind: 'company',
    title: 'Claude의 새 헌법 공개, 전문은 CC0로 개방',
    summary:
      '앤스로픽이 AI 모델 클로드의 새 헌법을 공개했다. 이전의 원칙 나열 방식을 ' +
      '버리고 각 행동의 이유를 설명하는 문서로 바꿨으며, 전문을 CC0 1.0으로 ' +
      '풀어 누구나 쓸 수 있게 했다.',
    publishedAt: '2026-01-22',
    category: 'Safety',
    signal: '모델 정렬',
    url: 'https://www.anthropic.com/news/claude-new-constitution',
  },
  {
    id: 'long-term-benefit-trust',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic 장기 이익 신탁에 Cuéllar 신임 트러스티 선임',
    summary:
      '앤스로픽이 마리아노-플로렌티노 쿠에야르를 장기 이익 신탁(LTBT) 신임 ' +
      '트러스티로 선임했다. 2023년 신탁 출범 때 합류한 카니카 발과 재커리 ' +
      '로빈슨은 임기를 마치고 물러났다.',
    publishedAt: '2026-01-21',
    category: 'Corporate',
    signal: 'AI 거버넌스',
    url: 'https://www.anthropic.com/news/mariano-florentino-long-term-benefit-trust',
  },
  {
    id: 'edu-for-countries',
    source: 'OpenAI',
    kind: 'company',
    title: '국가 교육에 ChatGPT를 도입하는 Edu for Countries 출범',
    summary:
      'OpenAI가 OpenAI for Countries의 새 축으로 ' +
      'Education for Countries를 출범했다. 정부·대학 컨소시엄과 ' +
      '함께 교육 시스템에 ChatGPT Edu와 GPT-5.2를 도입하고 국가 단위 ' +
      '학습 성과 연구를 함께 진행한다.',
    publishedAt: '2026-01-21',
    category: 'Corporate',
    signal: '교육 현장 AI',
    url: 'https://openai.com/index/edu-for-countries',
  },
  {
    id: 'capability-overhang',
    source: 'OpenAI',
    kind: 'company',
    title: '각국은 AI 역량 과잉을 어떻게 끝낼 수 있나',
    summary:
      'OpenAI가 국가 간 AI 활용 격차를 다룬 보고서 \'Ending the ' +
      'Capability Gap\'을 공개했다. 세계경제포럼 행사에서 OpenAI ' +
      'for Countries를 교육·보건 등 여섯 갈래로 확대하겠다고 밝혔다.',
    publishedAt: '2026-01-21',
    category: 'Safety',
    signal: 'AI 역량 격차',
    url: 'https://openai.com/index/how-countries-can-end-the-capability-overhang',
  },
  {
    id: 'stargate-community',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, 캠퍼스 지역 주민 위한 Stargate Community 공개',
    summary:
      'OpenAI가 Stargate 캠퍼스가 들어서는 지역을 위한 Stargate ' +
      'Community 계획을 공개했다. 부지별 계획을 세우고 에너지 비용을 자체 ' +
      '부담해 주민 전기 요금이 오르지 않도록 하겠다고 밝혔다.',
    publishedAt: '2026-01-20',
    category: 'Infrastructure',
    signal: '컴퓨트 증설',
    url: 'https://openai.com/index/stargate-community',
  },
  {
    id: 'horizon-1000',
    source: 'OpenAI',
    kind: 'company',
    title: '아프리카 1차 보건 의료에 AI를 도입하는 Horizon 1000',
    summary:
      'OpenAI와 게이츠 재단이 아프리카 1차 보건 의료에 AI를 도입하는 파일럿 ' +
      'Horizon 1000을 발표했다. 5천만 달러의 자금과 기술 지원을 투입해 ' +
      '2028년까지 클리닉 1,000곳에 도달하는 것이 목표다.',
    publishedAt: '2026-01-20',
    category: 'Corporate',
    signal: '보건 의료 AI',
    url: 'https://openai.com/index/horizon-1000',
  },
  {
    id: 'age-prediction',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT에 연령 예측 도입, 미성년자 보호 조치 자동 적용',
    summary:
      'OpenAI가 ChatGPT 소비자 요금제에 연령 예측 기능을 출시했다. 계정이 ' +
      '18세 미만일 가능성을 추정해 민감한 콘텐츠 노출을 줄이는 보호 조치를 자동으로 ' +
      '적용한다.',
    publishedAt: '2026-01-20',
    category: 'Safety',
    signal: '청소년 보호',
    url: 'https://openai.com/index/our-approach-to-age-prediction',
  },
  {
    id: 'business-that-scales',
    source: 'OpenAI',
    kind: 'company',
    title: '지능의 가치와 함께 커지는 사업, OpenAI CFO의 설명',
    summary:
      'OpenAI CFO 사라 프라이어가 비즈니스 모델을 정리한 글을 냈다. 컴퓨팅이 ' +
      '2023년 0.2GW에서 2025년 약 1.9GW로 늘고 연간 반복 매출도 ' +
      '20억에서 200억 달러로 함께 커졌다고 밝혔다.',
    publishedAt: '2026-01-18',
    category: 'Corporate',
    signal: '모델 경제성',
    url: 'https://openai.com/index/a-business-that-scales-with-the-value-of-intelligence',
  },
  {
    id: 'introducing-chatgpt-go',
    source: 'OpenAI',
    kind: 'company',
    title: '저가 구독제 ChatGPT Go, 전 세계로 확대',
    summary:
      'OpenAI가 저가 구독제 ChatGPT Go를 ChatGPT가 제공되는 모든 ' +
      '국가로 확대했다. 미국 기준 월 8달러이며 무료 등급보다 메시지·업로드·이미지 ' +
      '생성이 10배 많고, 무료 등급과 Go에는 광고 테스트가 예정돼 있다.',
    publishedAt: '2026-01-16',
    category: 'Product',
    signal: '소비자 요금제',
    url: 'https://openai.com/index/introducing-chatgpt-go',
  },
  {
    id: 'd4rt-four-dimensions',
    source: 'Google DeepMind',
    kind: 'model',
    title: '2D 영상에서 4차원 장면을 복원하는 D4RT 공개',
    summary:
      '구글 딥마인드가 2D 영상에서 움직이는 3D 장면을 복원하고 픽셀을 시공간으로 ' +
      '추적하는 D4RT를 공개했다. 점 추적, 점군 복원, 카메라 자세 추정을 ' +
      '인코더-디코더 트랜스포머 하나로 처리한다.',
    publishedAt: '2026-01-16',
    category: 'Domain',
    signal: '월드 모델',
    url: 'https://deepmind.google/blog/d4rt-teaching-ai-to-see-the-world-in-four-dimensions/',
  },
  {
    id: 'anthropic-india-managing-director',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 인도 총괄 대표에 Irina Ghose 선임',
    summary:
      '앤트로픽이 이리나 고세를 인도 총괄 대표로 선임하고 벵갈루루에 첫 인도 사무소 ' +
      '개소를 준비한다고 밝혔다. 고세는 마이크로소프트 인도 대표를 지낸 30년 경력의 ' +
      '인물이다.',
    publishedAt: '2026-01-16',
    category: 'Corporate',
    signal: '시장 확대',
    url: 'https://www.anthropic.com/news/anthropic-appoints-irina-ghose-as-managing-director-of-india',
  },
  {
    id: 'advertising-and-expanding-access',
    source: 'OpenAI',
    kind: 'company',
    title: 'ChatGPT에 광고를 들이는 방식과 저가 플랜 확대',
    summary:
      'OpenAI가 저가 플랜 ChatGPT Go를 미국을 포함한 전 지역으로 ' +
      '확대하고 광고 도입 방침을 공개했다. 앞으로 몇 주 안에 미국의 Free·Go ' +
      '사용자를 대상으로 광고 테스트를 시작한다.',
    publishedAt: '2026-01-16',
    category: 'Product',
    signal: 'ChatGPT 광고 도입',
    url: 'https://openai.com/index/our-approach-to-advertising-and-expanding-access',
  },
  {
    id: 'translategemma',
    source: 'Google DeepMind',
    kind: 'model',
    title: '번역에 특화한 오픈 모델 TranslateGemma 공개',
    summary:
      '구글이 번역에 특화한 오픈 모델 TranslateGemma를 4B·12B·27B ' +
      '세 크기로 공개했다. Gemma 3를 기반으로 55개 언어를 정식 지원하고 ' +
      '이미지 속 글자 번역 능력도 이어받았다.',
    publishedAt: '2026-01-15',
    category: 'Open',
    signal: '오픈 모델',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/translategemma/',
  },
  {
    id: 'strengthening-the-us-ai-supply-chain',
    source: 'OpenAI',
    kind: 'company',
    title: '미국 내 제조로 AI 공급망 강화, OpenAI RFP 공고',
    summary:
      'OpenAI가 미국 내 AI 공급망 제조를 겨냥한 제안요청서(RFP)를 냈다. ' +
      '데이터센터 하드웨어와 소비자 전자기기, 첨단 로보틱스 부품이 대상이며 접수 ' +
      '마감은 2026년 6월이다.',
    publishedAt: '2026-01-15',
    category: 'Infrastructure',
    signal: 'AI 공급망',
    url: 'https://openai.com/index/strengthening-the-us-ai-supply-chain',
  },
  {
    id: 'investing-in-merge-labs',
    source: 'OpenAI',
    kind: 'company',
    title: '뇌-컴퓨터 인터페이스 연구소 Merge Labs에 투자',
    summary:
      'OpenAI가 뇌-컴퓨터 인터페이스 연구소 Merge Labs의 시드 라운드에 ' +
      '참여한다고 밝혔다. Merge Labs는 생물학·디바이스·AI를 결합한 고대역폭 ' +
      '인터페이스를 개발 중이며, OpenAI는 과학 파운데이션 모델로 협력한다.',
    publishedAt: '2026-01-15',
    category: 'Corporate',
    signal: '뇌 인터페이스',
    url: 'https://openai.com/index/investing-in-merge-labs',
  },
  {
    id: 'personal-intelligence',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini 앱, 내 데이터를 연결하는 Personal Intelligence',
    summary:
      '구글이 제미나이 앱에 Gmail·구글 포토·유튜브·검색을 연결하는 ' +
      'Personal Intelligence를 베타로 내놨다. 연결은 기본 꺼짐 ' +
      '상태이고 사용자가 앱을 골라 켜는 방식이다.',
    publishedAt: '2026-01-14',
    category: 'Product',
    signal: '개인 컨텍스트',
    url: 'https://blog.google/innovation-and-ai/products/gemini-app/personal-intelligence/',
  },
  {
    id: 'kaggle-community-benchmarks',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Kaggle에 누구나 만드는 평가 과제 Community Benchmarks',
    summary:
      '구글이 Kaggle에 누구나 평가 과제를 만들고 공유하는 Community ' +
      'Benchmarks를 열었다. 과제를 묶어 벤치마크로 만들면 모델 순위표가 ' +
      '만들어진다.',
    publishedAt: '2026-01-14',
    category: 'Research',
    signal: '모델 평가',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/kaggle-community-benchmarks/',
  },
  {
    id: 'cerebras-partnership',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI, Cerebras와 손잡고 750MW 컴퓨트 확보',
    summary:
      'OpenAI가 Cerebras와 손잡고 초저지연 추론용 컴퓨트 750MW를 ' +
      '확보한다고 밝혔다. 여러 차례에 나눠 2028년까지 순차적으로 가동된다.',
    publishedAt: '2026-01-14',
    category: 'Infrastructure',
    signal: '저지연 추론',
    url: 'https://openai.com/index/cerebras-partnership',
  },
  {
    id: 'veo-3-1-ingredients-to-video',
    source: 'Google DeepMind',
    kind: 'model',
    title: 'Veo 3.1 Ingredients to Video, 일관성과 제어 강화',
    summary:
      'Google이 참조 이미지로 영상을 만드는 Veo 3.1 Ingredients ' +
      'to Video를 개선해 인물과 배경의 일관성을 높였습니다. 9:16 세로 ' +
      '영상을 크롭 없이 생성하고 1080p·4K 업스케일을 지원합니다.',
    publishedAt: '2026-01-13',
    category: 'Multimodal',
    signal: '생성형 영상',
    url: 'https://deepmind.google/blog/veo-3-1-ingredients-to-video-more-consistency-creativity-and-control/',
  },
  {
    id: 'veo-3-1-gemini-api',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Veo 3.1 개선 기능, Gemini API와 AI Studio에 공개',
    summary:
      'Google이 Veo 3.1의 개선 기능을 Gemini API와 Google ' +
      'AI Studio에 열었습니다. 참조 이미지의 인물과 배경을 유지하는 합성, ' +
      '9:16 세로 원본 생성, 4K 출력을 개발자가 바로 쓸 수 있습니다.',
    publishedAt: '2026-01-13',
    category: 'Product',
    signal: '영상 생성 API',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/veo-3-1-gemini-api/',
  },
  {
    id: 'introducing-anthropic-labs',
    source: 'Anthropic',
    kind: 'company',
    title: 'Anthropic, 실험 제품 조직 Labs 확대',
    summary:
      'Anthropic이 실험적 제품을 만드는 조직 Labs를 확대한다고 밝혔습니다. ' +
      '최고제품책임자였던 마이크 크리거가 Labs에 합류하고, 아미 보라가 제품 조직을 ' +
      '이끕니다.',
    publishedAt: '2026-01-13',
    category: 'Corporate',
    signal: '제품 인큐베이션',
    url: 'https://www.anthropic.com/news/introducing-anthropic-labs',
  },
  {
    id: 'gemini-api-new-file-limits',
    source: 'Google DeepMind',
    kind: 'company',
    title: 'Gemini API 파일 한도 100MB로 확대, 외부 URL 입력 지원',
    summary:
      'Gemini API의 인라인 데이터 한도가 20MB에서 100MB로 ' +
      '올라갔습니다. 외부 HTTPS·서명 URL과 Google Cloud ' +
      'Storage의 파일을 재업로드 없이 입력으로 쓸 수 있습니다.',
    publishedAt: '2026-01-12',
    category: 'Product',
    signal: '개발자 플랫폼',
    url: 'https://blog.google/innovation-and-ai/technology/developers-tools/gemini-api-new-file-limits/',
  },
  {
    id: 'healthcare-life-sciences',
    source: 'Anthropic',
    kind: 'company',
    title: '의료·생명과학으로 넓힌 Claude, HIPAA 대응 제품군 공개',
    summary:
      'Anthropic이 HIPAA 대응 Claude for Healthcare를 ' +
      '내놓고 생명과학 제품군을 확장했습니다. PubMed, ICD-10, Apple ' +
      'Health 등 의료·연구 커넥터와 에이전트 스킬이 함께 추가됐습니다.',
    publishedAt: '2026-01-11',
    category: 'Product',
    signal: '헬스케어 AI',
    url: 'https://www.anthropic.com/news/healthcare-life-sciences',
  },
  {
    id: 'stargate-sb-energy-partnership',
    source: 'OpenAI',
    kind: 'company',
    title: 'OpenAI·SoftBank, SB Energy에 10억 달러 투자',
    summary:
      'OpenAI와 소프트뱅크가 SB Energy에 각각 5억 달러씩 총 10억 ' +
      '달러를 투자하고, OpenAI는 1.2GW 규모 밀럼 카운티 데이터센터 리스 ' +
      '계약을 맺었다. SB Energy는 Ares로부터 8억 달러 상환우선주도 ' +
      '확보했다.',
    publishedAt: '2026-01-09',
    category: 'Infrastructure',
    signal: 'Stargate 전력',
    url: 'https://openai.com/index/stargate-sb-energy-partnership',
  },
  {
    id: 'openai-for-healthcare',
    source: 'OpenAI',
    kind: 'company',
    title: '의료기관용 제품군 OpenAI for Healthcare 출시',
    summary:
      'OpenAI가 의료기관용 제품군 OpenAI for Healthcare를 ' +
      '내놨다. HIPAA 준수를 지원하는 ChatGPT for Healthcare가 ' +
      '당일부터 제공되고, BAA를 맺을 수 있는 API 경로도 함께 묶였다.',
    publishedAt: '2026-01-08',
    category: 'Product',
    signal: '의료기관 전용 플랜',
    url: 'https://openai.com/index/openai-for-healthcare',
  },
  {
    id: 'introducing-chatgpt-health',
    source: 'OpenAI',
    kind: 'company',
    title: '건강 기록을 연결하는 ChatGPT Health 공개',
    summary:
      'OpenAI가 건강·웰니스 전용 ChatGPT Health를 공개했다. 의료 ' +
      '기록과 Apple Health·MyFitnessPal 같은 앱을 연결해 대화에 ' +
      '반영하며, 대화는 별도 암호화·격리 공간에 저장되고 파운데이션 모델 학습에 ' +
      '쓰이지 않는다.',
    publishedAt: '2026-01-07',
    category: 'Product',
    signal: '소비자 건강 AI',
    url: 'https://openai.com/index/introducing-chatgpt-health',
  },
];

const byNewestFirst = (a: NewsItem, b: NewsItem) => b.publishedAt.localeCompare(a.publishedAt);

/** 뉴스 데스크가 쓰는 전체 목록. 최신순. */
export const newsItems: NewsItem[] = [...entries].sort(byNewestFirst);

/**
 * 이 항목이 '쓸 수 있는 모델이 새로 생긴 발표'인가. 답을 여기 한 곳에서만 냅니다.
 *
 * `model` 블록이 붙어 있는지만 보면 기준이 갈립니다 — 탭은 `kind`로 가르는데
 * 시스템 카드처럼 `kind: 'company'`인데도 스펙을 적어 둔 항목이 있어서, 그 항목이
 * 기업 소식에서는 '새 모델' 표시를 달고 정작 모델 탭에는 없는 상태가 됩니다.
 * `kind`가 정본입니다(CLAUDE.md — 시스템 카드·벤치마크는 전부 company).
 */
export function releaseOf(item: NewsItem): ModelRelease | undefined {
  return item.kind === 'model' ? item.model : undefined;
}

/**
 * 목록에 적는 날짜. 이 아카이브는 2026년 1월부터 지우지 않고 쌓으므로 해가
 * 넘어가면 '08.01'만으로는 언제 것인지 알 수 없습니다. 가장 최근 항목과 같은
 * 해면 월·일만 적고, 다르면 해까지 적습니다 — 흔한 경우는 짧게 두면서 아래로
 * 내려갈수록 저절로 밝혀집니다.
 *
 * 화면이 아니라 여기 있는 것은 `.news-feed-date`를 쓰는 자리가 뉴스 목록과 홈
 * 기업 소식 둘이기 때문입니다. 한쪽만 고치면 같은 크기·같은 색인데 형식만 다른
 * 날짜가 생깁니다.
 */
const LATEST_YEAR = newsItems[0]?.publishedAt.slice(0, 4) ?? '';

export function feedDate(publishedAt: string): string {
  const [year, month, day] = publishedAt.split('-');
  return year === LATEST_YEAR ? `${month}.${day}` : `${year}.${month}.${day}`;
}

/**
 * 해를 늘 적는 날짜.
 *
 * 검색 결과가 쓰는 형식입니다. `feedDate`가 올해를 생략하는 것은 **위아래가 전부
 * 날짜순 목록이라 문맥이 해를 알려 주기 때문**인데, 검색 결과에는 그 문맥이 없습니다 —
 * 글과 소식이 점수순으로 섞여 서고 해도 제각각이라 '08.19' 하나만으로는 언제 것인지
 * 알 수 없습니다. 그래서 여기서는 늘 적습니다.
 */
export function fullDate(publishedAt: string): string {
  return publishedAt.replaceAll('-', '.');
}

/**
 * 한 회사의 발표. `kind`를 주면 그 갈래만 셉니다.
 *
 * 갈래를 받게 된 이유가 있습니다. 홈의 「글로벌 AI 기업 소식」이 이 함수를
 * 출처로만 불러서 모델 발표가 섞여 들어갔습니다 — 바로 아래에 「AI 모델 소식」이
 * 따로 있는데 같은 항목이 두 곳에 서고, 머리의 'N UPDATES'도 모델을 함께 셌습니다.
 * 예전 두 번째 인자였던 `limit`은 아무도 넘기지 않았습니다.
 */
export function newsBySource(source: NewsSource, kind?: GlobalNewsKind): NewsItem[] {
  return newsItems.filter((item) => item.source === source && (!kind || item.kind === kind));
}
