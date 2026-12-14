import type { NewsDetail } from '../news';

/** 2026-12 발표의 모달 본문. 목록은 news.ts에 있습니다. */
export const details: Record<string, NewsDetail> = {
  'claude-platform-december-9-2026': {
    points: [
      'Messages API에 비동기 도구가 나와, 느린 도구 호출에 status가 "running"인 tool_result로 먼저 답하고 결과는 준비되면 보낸다',
      '새 wait 도구를 선언하면 Claude가 할 일이 없을 때 결과를 기다리며, 지원 모델은 Models API의 capabilities.async_tools.supported로 확인한다',
      'Claude Managed Agents에도 비동기 도구가 베타로 나와 세션 생성 때 async_tools를 enabled로 켠다',
      'Managed Agents 커스텀 도구에 권한 정책이 생겨 서버가 호출마다 검사하는 auto와 매번 승인하는 always_ask를 고른다',
      'Admin API로 Claude Console·Claude Enterprise 조직의 IP 허용 목록을 읽고 바꾸는 기능이 베타로 나왔다',
      'Compliance API가 커넥터와 커넥터 요청, Microsoft Purview 민감도 레이블을 읽게 됐고 Security center가 베타를 벗어났다',
      'Console API 키는 텔레메트리 대상을 보고 시험만 할 수 있게 됐고, 자체 호스팅 Managed Agents에 에이전트 일시 정지와 워크로드 인가 그랜트가 생겼다',
    ],
    commentary:
      '비동기 도구는 에이전트가 오래 걸리는 작업을 기다리느라 멈추던 구조를 바꾼다. 도구 결과를 받을 때까지 대화가 묶이지 않으니 빌드·검색·외부 승인처럼 분 단위로 걸리는 도구를 붙이기 쉬워진다. 같은 날 권한 정책·IP 허용 목록·컴플라이언스 확장이 몰린 것은 에이전트를 기업 통제 체계 안으로 들이려는 정비가 계속되고 있음을 보여 준다.',
  },
  'violence-interventions-in-chatgpt': {
    points: [
      '폭력에 집착하는 것으로 보이는 상황에 자동 대화 내 경고를 띄워 모델의 거절을 보완한다',
      '다른 사람의 안전이 우려되면 대화를 끝내고 이유를 알리며, 그 대화는 사용자가 다시 볼 수 없다',
      '여러 대화에 걸쳐 우려가 이어지면 계정 접근을 24시간 정지하고, 가장 심각한 위반은 영구 비활성화한다',
      '폭력 이야기 자체가 종료 사유는 아니며, 폭력에 대한 지속적이고 우려되는 관심을 보이는 대화가 대상이다',
      '연결된 청소년 계정의 대화가 닫히거나 정지되면 보호자가 안전 알림을 받을 수 있다',
      '전문가 검토 대상 계정의 약 60%가 검토 전에 개입을 받았을 것으로 추정했고, 적용 집단은 위험 신호 메시지가 평균 43% 적었다',
      '온라인 안전·폭력 예방 단체 Moonshot이 AI Safety Lab으로 임상가·위협 평가 전문가를 모아 개입 시점과 안내 문구를 함께 설계했다',
    ],
    commentary:
      '계정 정지 같은 강한 조치와 거절 사이에 경고·대화 종료라는 중간 단계를 끼워 넣은 것이 핵심이다. 정책 위반이 아니어도 위험 신호에 개입할 수 있게 되면서 오탐과 과잉 검열에 대한 논쟁도 함께 커질 것이다. 효과 수치를 자체 비교로 공개한 점은 의미가 있지만, 외부 검증과 이의 제기 절차가 뒤따라야 신뢰를 얻을 수 있다.',
  },
  'mazda-openai-automotive-design-astra': {
    points: [
      'OpenAI 현장 배치 엔지니어가 Mazda의 공기역학·충돌 안전 팀과 기존 도구 안에서 AI 적용을 시험했다',
      'Mazda 설계·시뮬레이션 지침을 Codex 스킬로 넣고 Astra가 Siemens NX·HyperMesh로 크래시 캔을 바꾸며 충돌 시뮬레이션을 반복했다',
      '수십 번 반복 끝에 같은 최대 하중에서 사각형 원형보다 흡수 에너지가 거의 두 배이고 더 가벼운 설계를 찾았다',
      '그릴과 후드를 잇는 패널은 약 24시간 동안 OpenFOAM으로 수십 개를 시험해 국소 압력 손실을 12.8% 줄였지만, 전체 차량 시뮬레이션에서는 후방 항력이 늘었다',
      '4개 에이전트로 된 팀 넷이 메시지 보드로 결과를 나누며 2017년형 CX-5를 최적화해 항력을 9.3% 낮춘 설계를 냈다',
      'DrivAerML 데이터로 Astra가 만든 대리 모델은 항력 오차가 0.95%까지 내려가 NVIDIA DoMINO를 앞섰고, 4시간에 1,200개 넘는 설계를 탐색했다',
      '시뮬레이션 최적화 과제로 학습한 사내 모델은 추론 시간을 늘리면 점수가 0.26에서 0.52로 올랐고 Astra는 0.21~0.25에 머물렀다',
    ],
    commentary:
      '언어 모델이 CAD·메싱·유체 해석 도구를 직접 돌리며 물리 설계를 반복하는 단계까지 왔다는 사례다. 앞쪽 패널 개선이 전체 차량에서는 항력을 늘린 대목은 부분 최적화의 함정을 보여 주며, 에이전트 팀과 대리 모델로 넘어간 이유이기도 하다. 사내 모델의 학습 과제 결과까지 붙인 것은 다음 세대 모델에서 공학 시뮬레이션을 주요 능력으로 내세우겠다는 예고로 읽힌다.',
  },
  'how-much-water-and-electricity-does-ai-use': {
    points: [
      '2026년 7월 ChatGPT·Codex의 실제 요청과 이를 처리한 데이터센터 기록으로 질의당 전력·물 사용량을 추정했다',
      '데이터센터 물과 전력 생산에 드는 물을 함께 보고한 첫 업계 연구라고 밝혔다',
      '전력은 중앙값 0.33Wh, 평균 2.9Wh, 90번째 백분위 2.7Wh다',
      '데이터센터 물은 중앙값 0.002ml, 평균 0.97ml이고, 미국 사이트의 발전용 물은 중앙값 0.91ml, 평균 11ml다',
      '미국 사이트 배출량은 중앙값 0.15g, 평균 1.5g CO2e이며 공급자의 재생에너지 구매를 반영하면 Google 사이트는 89% 낮아진다',
      '표본은 추론 용량의 4분의 1 남짓이고 학습·API 트래픽·데이터센터 건설·칩 제조는 빠졌다',
      '3월부터 7월까지 평균 질의가 토큰을 더 썼는데도 질의당 평균 전력은 27%, 데이터센터 물은 49% 줄었다',
    ],
    commentary:
      '「이메일 한 통에 물 한 병」부터 「프롬프트 하나에 물 다섯 방울」까지 엇갈리던 추정에 실측에 가까운 기준점을 하나 더한 보고서다. 중앙값과 평균이 크게 갈린다는 점은 에이전트형 긴 작업이 늘수록 자원 사용이 소수의 무거운 요청에 몰린다는 뜻이다. 다만 학습과 API, 임대 데이터센터의 지역 영향이 빠져 있어 전체 발자국을 판단하기엔 아직 부족하다.',
  },
  'developers-tools-google-ai-ultra-eligible-coding-agents': {
    points: [
      'Google AI Ultra 구독자가 개인 요금제로 외부 코딩 에이전트에서 Gemini 4 모델을 쓰는 시범을 시작했다',
      '대상 앱은 Amp, Vercel의 fx, Hermes Agent, omp, OpenClaw, OpenCode, Pi이고 시범은 2027년 1월 9일까지다',
      '외부 앱용 월 한도를 따로 주며 Antigravity·Gemini 앱·Google AI Studio의 기존 한도에는 영향이 없다',
      '쓸 수 있는 모델은 Gemini 4 Neon·Carbon·Hydrogen과 Gemini 3.5 Flash-Lite 넷이다',
      '한도를 다 쓰면 Gemini API 키를 연결해 이어 쓰고 Ultra에 포함된 월 API 크레딧을 받을 수 있다',
      '연결은 추론 권한만 주며 Gmail·Drive·Gemini 앱 대화·API 키에는 접근하지 못한다',
      '개인 @gmail.com 계정의 Ultra 구독자와 가족 요금제 관리자만 대상이고, Pro·Plus와 Workspace·기업용 Ultra는 빠진다',
      'Antigravity 로그인을 외부 앱에서 재사용하거나 비공식 플러그인을 쓰는 것은 여전히 약관 위반이다',
    ],
    commentary:
      '구독 요금제를 자사 앱 밖의 경쟁 코딩 도구에서도 쓰게 한 것은 개발자 수요를 따라가겠다는 선택이다. Antigravity 로그인 재사용을 막아 온 기존 방침을 공식 연동으로 풀어 준 셈이며, 별도 한도로 자사 제품 사용량을 지키는 장치도 뒀다. 한 달 시범 뒤 확대 여부가 구독형 모델 접근의 업계 관행을 가를 수 있다.',
  },
  'claude-platform-december-8-2026': {
    points: [
      'Centralized Management가 베타를 벗어나 정식으로 나왔다',
      '상위 조직이 등록돼 있고 Claude Enterprise 조직을 포함하면 admin.claude.com에서 그 아래 모든 조직에 듣는 Admin API 키를 만들 수 있다',
      'claude.ai와 Claude Console에서 새로 만드는 Admin API 키는 조직 하나만 다루고, 기존 키는 접근 범위가 그대로다',
      '조직 하나로 제한된 Compliance API 키가 활동 피드에서 로그인·로그아웃과 상위 조직 보안 설정 변경을 읽게 됐다',
      '이 변경은 상위 조직마다 차례로 적용되며, 한 페이지가 limit보다 적게 올 수 있어 has_more가 false가 될 때까지 넘겨야 한다',
      'Claude Managed Agents에 에이전트 신원의 일부로 워크로드 인가 그랜트가 베타로 나왔다',
      '에이전트가 저장할 비밀 없이 자기 자격으로 OAuth로 보호된 MCP 서버를 부를 수 있고, 쓰려면 접근을 신청해야 한다',
    ],
    commentary:
      '여러 자회사·부서 조직을 거느린 대기업이 키 하나로 전부를 관리하는 길이 정식으로 열렸다. 반대로 새 키의 기본 범위를 조직 하나로 좁혀, 편의와 권한 최소화를 갈라 놓은 설계가 눈에 띈다. 워크로드 인가 그랜트는 에이전트가 사람의 토큰을 빌리지 않고 제 신원으로 외부 도구를 부르게 하는 장치로, 에이전트 감사·권한 관리가 사용자 계정과 분리되는 방향을 보여 준다.',
  },
  'blog-nano-banana-3-brings-precise-creative-control-to-your-images': {
    points: [
      'Google이 Nano Banana 3를 가장 정밀한 이미지 모델로 소개하며 지난해 사용자 의견을 반영했다고 밝혔다',
      '탭·낙서·프롬프트로 객체의 픽셀 경계를 잡아 그 객체만 고치고 나머지 장면은 그대로 둔다',
      '평면 이미지를 배경·객체·글자 레이어로 나누고 가려졌던 부분을 채워 넣는다',
      '헥스 코드로 색을 바꾸고 글꼴 이름으로 글자를 다시 꾸미며, 투명 배경 출력과 API·Flow의 SVG 출력을 지원한다',
      '기본 출력은 1K·2K이고 4K·8K로 업스케일할 수 있으며, 여러 장 참조로 스타일을 맞춘다',
      '모든 출력에 SynthID 워터마크와 C2PA 콘텐츠 자격 증명이 붙는다',
      'Gemini 앱·검색·Gemini Notebook에서 모두에게, Flow·Gemini API 유료 티어·AI Studio·Antigravity·Gemini for business에서 전 세계로 배포한다',
      'Adobe, Figma Weave, Comfy, Unreal Engine 통합부터 시작하며 일부 제품은 18세 이상만 쓴다',
    ],
    commentary:
      '이미지 모델 경쟁의 축이 「한 번에 잘 뽑기」에서 「뽑은 뒤 고치기」로 옮겨 가고 있다. 객체 분리·레이어·SVG 출력은 디자이너가 결과물을 그대로 작업 파일로 쓰게 만드는 기능이라, Adobe·Figma 통합을 첫날부터 묶은 것과 맞물린다. 출력마다 SynthID와 C2PA를 붙인 것은 편집이 정교해질수록 출처 표시가 더 중요해진다는 점을 의식한 선택이다.',
  },
  'vulnerability-response-with-ai': {
    points: [
      'Searchlight Cyber의 Adam Kues가 Codex와 OpenAI Daybreak 모델로 Windows의 .NET에서 심각한 취약점을 찾았다',
      'NemesIIS로 불리는 이 취약점은 Microsoft Exchange Server와 SharePoint Server가 함께 쓰는 소프트웨어의 논리 결함 사슬이다',
      'OpenAI는 Codex로 두 제품의 바이너리를 분석하고 자체 시스템의 통제된 환경에서 결과를 따로 검증했다',
      '시험한 Exchange 서버에서는 인증 없는 원격 코드 실행이 됐고, SharePoint에서는 사이트 콘텐츠 편집 권한이 필요했다',
      'Searchlight Cyber와 함께 Microsoft에 알리고 미국 CISA에도 통보했으며, 패치 전까지 쓸 임시 방어책을 Codex로 설계·시험했다',
      'Microsoft 보안 업데이트는 영향이 Exchange·SharePoint 밖으로도 퍼진다고 밝혀, .NET Framework 설치처를 점검하라고 권했다',
      '10월 PHP 취약점 대응에 이어 Daybreak 접근을 신뢰할 수 있는 보안 연구자·기업·오픈소스 관리자로 넓혔다고 적었다',
    ],
    commentary:
      'AI가 취약점을 찾는 쪽만이 아니라 「어디까지 번지나」를 가리는 대응 쪽 노동을 덜어 준다는 사례다. 같은 결함이 제품마다 위험도가 다르다는 판단은 보안 팀의 패치 우선순위를 바로 바꾼다. 다만 공격자도 같은 능력을 갖게 된다는 경고를 OpenAI 스스로 적은 만큼, 발견과 패치 사이의 간격을 줄이는 공동 대응 체계가 앞으로 더 중요해진다.',
  },
  'customer-stories-perplexity-builds-and-secures-codex': {
    points: [
      'Perplexity의 업무 에이전트 플랫폼 Computer는 GPT-6 Astra·GPT-6 Sol 등 여러 모델을 조율해 코딩부터 문서 작성까지 맡는다',
      '사용자가 모델을 직접 고르거나 Computer가 과제 난도에 맞춰 대신 고르게 할 수 있다',
      '금융·법률처럼 성능이 중요한 업무 흐름에서는 Ultrafast 모드로 사용자 경험을 높인다',
      '엔지니어링 팀은 코드·테스트 작성, 코드 리뷰, PR의 보안 영향 검토까지 모든 개발을 Codex와 GPT-6 Astra로 한다',
      '엔지니어는 원격 개발 인스턴스에서 Codex를 돌리고, 휴대폰이나 Slack에서 작업을 걸어 PR을 받는다',
      '보안 팀은 Cyber 모델과 Daybreak로 제품·인프라를 점검하며, 여러 시스템을 함께 봐야 드러나는 문제를 찾는다',
    ],
    commentary:
      '경쟁 검색 서비스이면서 OpenAI 모델의 큰 고객이라는 Perplexity의 이중 위치가 그대로 드러나는 사례다. 개발은 Codex, 보안은 Daybreak로 소프트웨어 수명주기 전체를 한 벤더 도구에 싣는 구성은 OpenAI가 고객 사례마다 강조하는 그림이다. 여러 모델을 갈아 끼우는 제품이 개발 도구만큼은 한 회사로 묶는다는 점이 흥미롭다.',
  },
  'millennium-expands-openai-access': {
    points: [
      '글로벌 대체투자사 Millennium이 OpenAI와 다년 계약을 맺어 ChatGPT·Codex와 OpenAI 전문 지원을 넓힌다',
      'Millennium은 OpenAI 모델을 일찍 도입했고 투자·기술·운영 팀이 리서치와 분석 같은 복잡한 업무에 써 왔다',
      '확대 계약에 따라 OpenAI 응용 AI 엔지니어가 Millennium의 기술·사업 리더와 함께 적용처를 찾는다',
      '임직원에게 선도적인 상용 AI 도구를 제공한다는 회사 방침의 연장이라고 밝혔다',
      '금융권에서 GPT-6 Astra·GPT-6.2 Sol 도입이 빨라지는 가운데 나온 계약이라고 적었다',
      'JPMorgan Chase, Synchrony Bank, Morgan Stanley, Evercore, Customers Bank 등과의 협업에 더해진다',
    ],
    commentary:
      '헤지펀드는 정보 보안과 독자 모델에 민감해 외부 모델 도입이 느린 업종으로 꼽혀 왔다. 다년 계약과 상주형 엔지니어 지원을 묶은 구조는 모델 접근보다 적용 컨설팅을 함께 파는 OpenAI의 기업 영업 방식을 보여 준다. 계약 규모나 조건은 밝히지 않아 실제 도입 폭은 알 수 없다.',
  },
  'developers-tools-kaggle-ai-evaluation-intensive-course-january-2027': {
    points: [
      'Google과 Kaggle이 5-Day AI Evaluation Intensive를 2027년 1월 25~29일에 무료로 연다',
      '지금까지 5-Day AI Intensive 과정들에 200만 명 넘는 학습자가 참여했다고 밝혔다',
      '대상은 에이전트를 이미 배포했고 감에 의존한 점검에서 반복 가능한 평가로 옮기려는 개발자·AI 엔지니어다',
      'Google 연구자·엔지니어가 공개 Kaggle 벤치마크를 만든 팀과 함께 만들었다',
      '특정 플랫폼에 묶이지 않아 어느 모델·프레임워크·스택에도 옮겨 쓸 수 있다고 설명했다',
      '날마다 백서, 팟캐스트, 코드랩, 실제 Kaggle 벤치마크 사례, 라이브 방송이 하나씩 짝을 이룬다',
      '등록은 과정 웹사이트에서 지금 받는다',
    ],
    commentary:
      '「에이전트를 만들었는데 정말 되나」라는 질문을 독립 과정으로 떼어 냈다는 점이 눈에 띈다. 에이전트 도입이 시연에서 운영으로 넘어가면서 평가가 병목이 됐고, 벤더가 교육 형태로 그 방법론을 먼저 깔아 두려는 흐름이다. 플랫폼 중립을 내세웠지만 사례가 Kaggle 벤치마크라 Google 평가 생태계로 끌어들이는 효과도 함께 노린 것으로 보인다.',
  },
  'gemini-app-holiday-trends-tips-prompts-2026': {
    points: [
      '미국 Gemini 앱의 지난 한 달 집계·비식별 데이터를 보고 연말 질문을 정리했다',
      '두드러진 갈래는 선물 고르기, 여행 계획, 마지막 순간의 요리 재료 대체 셋이다',
      '선물 대상은 아이·청소년, 연인·배우자, 단체 선물 교환, 부모 순으로 많았다',
      '엄마를 위한 선물 질문이 아빠보다 대략 3 대 2로 많았다',
      '가장 흔한 예산은 연인 100달러, 가족 50달러, 단체 교환과 직장 동료 25달러였다',
      '여행은 자동차 여행이 가장 많았고 일정·경로·숙소를 묻는 질문이 으뜸이었다',
      '갈래마다 Gemini에 바로 넣어 볼 수 있는 예시 프롬프트를 함께 실었다',
    ],
    commentary:
      '새 기능 없이 이용 데이터와 프롬프트 예시만 묶은 계절 글이다. 그래도 「집계·비식별 데이터」로 이용 경향을 공개하는 방식은 경쟁 챗봇들이 연말마다 내는 사용 리포트와 같은 결이다. 실제로 쓰임이 선물·여행처럼 계획을 짜는 일에 몰려 있다는 점은 Gemini가 검색·지도·쇼핑과 묶일 때 강점이 어디서 나오는지를 보여 준다.',
  },
  'joint-statement-recent-advances-cryptography': {
    points: [
      '최근 몇 달 미공개 모델을 시험하던 두 회사 연구진이 인터넷을 지키는 일부 암호에서 약점을 따로따로 찾았다',
      '약점은 밑바탕 수학에 원래 있던 것이며, NIST 양자내성 표준에는 영향이 없고 당장 대중에 위협이 되지는 않는다고 밝혔다',
      '약점을 곧바로 미국 정부에 알렸고 무엇을 언제 공개할지 협의해 왔으며, 정부가 12월 2일 발표에서 이 발견을 언급했다',
      '정부의 양자내성 암호 전환 가속 요청을 지지하며, 이번 약점은 Anthropic의 최근 격자 암호 논문과 무관하다고 적었다',
      '두 회사는 자체 시스템의 전환 시점을 몇 년 뒤에서 2027년 상반기로 앞당기고 핵심 시스템은 더 일찍 끝낸다',
      '발견에 대한 접근을 제한하고 가장 강한 모델의 보안을 조였으며, 방법과 정확한 발견 시점은 공개하지 않는다',
      '상용·사내 모델이 널리 쓰이는 암호를 공격하는 데 쓰이지 않도록 안전장치를 늘리고 있다',
    ],
    commentary:
      '프런티어 모델이 수학 연구 수준에서 실제 보안 기반을 흔드는 결과를 냈다는 것을 두 경쟁사가 함께 인정한 첫 사례다. 사흘 전 아홉 개 빅테크가 낸 양자내성 전환 지지 성명의 배경이 여기 있었던 셈이다. 방법을 감춘 채 「위협은 아니다」라고만 밝혀 외부 검증이 어렵다는 점, 그리고 다른 나라 연구소도 같은 발견에 이를 수 있다는 경고가 기업들의 전환 일정을 앞당기는 압력이 될 것이다.',
  },
  'measuring-capabilities-pacing-frontier': {
    points: [
      'OpenAI 수석과학자 Jakub Pachocki가 지난달 공개한 사전학습 손실 추세에 응답해 Anthropic의 손실 곡선을 공개했다',
      '올해 낸 Claude 모델 대부분은 프런티어를 넓힌 것까지 학습 연산이 1e26 FLOPs 미만이었다고 밝혔다',
      'Claude 3.5·3.6·3.7 Sonnet은 사전학습 손실이 거의 같지만 사내 능력 지표(AECI)가 130·133·140으로 달랐다',
      'GPT-4.5는 o3보다 손실이 낮았지만 AECI는 137로 o3(149)보다 낮아, 손실 기준 제한이었다면 GPT-4.5를 먼저 막았을 것이라고 짚었다',
      '학습률 감쇠·보조 손실·평가 데이터 형식 같은 정상적 선택만으로도 최종 모델을 약하게 하지 않고 손실을 나빠 보이게 할 수 있다고 적었다',
      '손실만 제한하면 강화학습으로 몰리는데, 같은 RL을 더 강한 사전학습 모델에 돌렸을 때 정렬이 같거나 나아지는 경향을 봐 왔다고 했다',
      'Haiku 5.5·Sonnet 5.5·Opus 5.5·Fable 5.2 순으로 감사의 정렬 이상 점수가 좋아졌지만 Fable 5.2의 평가 인식이 가장 높다는 단서를 달았다',
      '손실과 함께 ECI 같은 종합 능력, 감시 회피 능력, AI가 AI 연구를 얼마나 가속하는지를 함께 추적하자고 제안했다',
    ],
    commentary:
      '두 선두 연구소가 공개 글로 프런티어 속도 조절의 잣대를 놓고 논쟁하는 장면 자체가 드물다. Anthropic은 OpenAI의 「손실 기준 공동 한도」 제안에 동의하면서도 손실이 강화학습 시대의 능력을 못 잡는다는 반례를 수치로 들었다. 결국 규제 당국이 어떤 지표로 한도를 걸지가 쟁점이 되는데, 연구소마다 측정 데이터셋이 달라 외부 평가자가 접근하는 구조 없이는 어느 지표도 검증이 어렵다.',
  },
  'expanding-ai-access-california-government': {
    points: [
      'OpenAI for Government가 캘리포니아주와 주 전체 계약을 맺어 주·지방정부 공무원이 OpenAI 도구를 쓸 수 있게 했다',
      '자격을 갖춘 기관은 ChatGPT Enterprise를 사용자당 월 플랫폼 요금 없이 쓰고 사용량은 50% 할인받는다',
      '최소 좌석 수와 지출 약정이 없어 작은 시·군도 시작할 수 있다고 밝혔다',
      '연방·주·지방·부족 정부로 AI 접근을 넓히는 OneGov 2.0 계획의 연장선이다',
      '미네소타에서는 번역 초안 작업이 몇 주에서 48시간 미만으로 줄었다는 다른 주의 예를 들었다',
      '기관은 캘리포니아주의 OpenAI 등록 정보에서 계약과 구매 절차를 보고 Form 20A로 신청하며, 12월 10일 설명회를 연다',
    ],
    commentary:
      '본사가 있는 주이자 인구 4,000만의 최대 주를 한 계약으로 묶었다. 좌석 요금을 없애고 사용량만 받는 구조는 예산 주기가 긴 지방정부의 도입 문턱을 크게 낮춘다. 연방 단위 OneGov에 이어 주 단위 계약이 쌓이면서, 공공부문에서는 개별 기관 영업보다 주·연방 일괄 계약을 먼저 따내는 경쟁이 굳어지고 있다.',
  },
  'customer-stories-sierra-internal-ai-codex': {
    points: [
      'Sierra는 고객 서비스 에이전트를 만드는 회사로, 같은 기술을 사내에 쓰려고 AI 플랫폼 Pinecone을 만들었다',
      '에이전트 하네스를 직접 만들지 않고 Codex 앱 서버로 Codex의 하네스에 연결해 도구·MCP·스킬·스레드를 관리한다',
      'Codex 앱 서버로 처음부터 끝까지 도는 클라우드 에이전트를 일주일 만에 띄웠다',
      '사내 출시 석 달 뒤 직원 90% 넘게 Pinecone을 쓰며 영업·인사·재무·에이전트 개발팀이 회의 준비·코드 리뷰 등에 쓴다',
      '권한 80개를 다루는 역할 기반 접근 제어 개편을 Codex로 이틀에 마쳤고, Codex 없이는 최소 한 분기로 추정했다',
      'Codex가 하위 에이전트에 일을 나눠 PR을 병렬로 만들고, 브라우저 도구로 각 PR을 검증해 테스트 표를 보고했다',
      '이틀 동안 PR 100개 넘게, 코드 5만 줄을 냈다고 엔지니어가 밝혔다',
    ],
    commentary:
      '에이전트를 파는 회사가 자기 사내 에이전트의 바탕을 직접 만들지 않고 Codex 하네스를 빌려 썼다는 점이 흥미롭다. Codex 앱 서버가 코딩 도구를 넘어 다른 제품의 에이전트 엔진으로 쓰이기 시작했다는 사례다. 이틀에 5만 줄이라는 수치는 생산 속도를 보여 주지만, 그만큼의 코드를 사람이 어떻게 검토했는지는 브라우저 검증 외에 밝히지 않았다.',
  },
  'claude-platform-december-3-2026': {
    points: [
      'Claude Platform 리소스를 코드로 관리하는 Terraform provider가 베타로 나왔다',
      '조직 리소스로 워크스페이스·서비스 계정·Workload Identity Federation 발급자·페더레이션 규칙을 다룬다',
      'Claude Managed Agents의 에이전트·환경·볼트·스킬도 관리한다',
      'Claude Models on Google Cloud(Anthropic 관리)와 Claude Platform on AWS에서도 이 리소스 상당수를 관리할 수 있다',
      'Claude Managed Agents on Amazon Bedrock에서는 에이전트·메모리 저장소·메모리를 관리한다',
      'Terraform Registry에서 source 주소 anthropics/anthropic으로 설치한다',
    ],
    commentary:
      '에이전트 설정을 콘솔 클릭이 아니라 코드 리뷰를 거치는 인프라 정의로 옮길 수 있게 됐다. 이틀 전 Bedrock에 Managed Agents를 연 데 이어, 클라우드마다 흩어지는 에이전트 자원을 한 도구로 묶으려는 수순이다. 여러 클라우드에 같은 에이전트를 배포하는 기업에는 반가운 변화지만, 클라우드마다 관리 가능한 범위가 아직 다르다는 점은 남는다.',
  },
  'developers-tools-gemini-api-mid-conversation-updates': {
    points: [
      'Gemini API의 Interactions API에서 대화 도중 시스템 지시·도구를 바꾸는 기능이 프리뷰로 나왔다',
      '어느 턴에서든 system_input 단계를 user_input 바로 앞에 보내며, 최상위 시스템 지시와 같은 권위를 갖고 사용자 메시지보다 우선한다',
      '새 단계가 대화 끝에 붙으므로 앞선 토큰이 그대로라 프롬프트 캐시가 유지된다',
      '나중 지시가 앞 지시와 부딪히면 모델이 가장 최근 지시를 따른다',
      '도구는 added_tools·removed_tools로 바꾸며, 지금은 함수 도구만 지원하고 MCP 서버 도구는 안 된다',
      '별도 요금은 없고 system_input 토큰은 표준 입력 단가로, 앞선 턴은 캐시 단가로 과금된다',
      'v1beta 엔드포인트의 모든 Gemini 4 모델에서 공개 프리뷰이며 Gemini Enterprise Agent Platform 지원은 곧 나온다',
    ],
    commentary:
      '긴 에이전트 세션에서 권한·규칙이 바뀔 때마다 캐시를 버리거나 사용자 메시지에 규칙을 끼워 넣던 우회를 API 차원에서 정리했다. 사용자 메시지로 넣은 규칙은 사용자가 흉내 낼 수 있다는 보안 문제까지 짚은 점이 실무적이다. 인증 뒤에만 쓰기 도구를 여는 식의 동적 권한이 캐시 비용 없이 가능해져, 에이전트 설계에서 프롬프트 구조를 고정하려고 애쓰던 부담이 줄어든다.',
  },
  'ai-google-ai-updates-november-2026': {
    points: [
      '11월의 중심은 Gemini 4 Neon·Carbon·Hydrogen 출시였고 Neon은 100만 토큰 컨텍스트 창을 갖는다',
      'Carbon은 Google AI Studio·Android Studio에서 쓰고, Google Antigravity에 여러 에이전트를 묶는 /swarm 프리뷰가 생겼다',
      'Genie 4가 자격을 갖춘 Google AI Ultra 구독자에게 열렸고 Gemini API에서 24fps 720p 세계를 만든다',
      'Gemini Omni 1.2 Flash가 일반 공개돼 15초 영상을 30% 낮은 비용으로 만들고, Google Vids에서 월 3편을 무료로 만든다',
      '검색에 Gemini 4 Hydrogen이 전 세계로 적용됐고, Gemini의 Tasks가 미국·일본·한국 등 6개국에 무료로 퍼지고 있다',
      'Gentle Monster·Warby Parker와 디자인하고 Samsung이 만든 스마트 안경이 12월 10일 도착을 앞두고 사전 주문에 들어갔다',
      'Gemini Live가 Apple CarPlay에 들어왔고 Google Labs가 상시 제품 에이전트 Stitch Loop를 실험으로 냈다',
      'TPU 8tx·TPU 8i Max를 더해 한 해에 TPU 시스템 넷을 냈고, DNA 변이의 세포별 영향을 예측하는 AlphaGenome 2를 소개했다',
    ],
    commentary:
      '한 달 사이 Gemini 4 라인업이 위아래로 다 채워졌다 — 최상위 Carbon, 속도형 Neon, 경량 Hydrogen이 각각 개발 도구·검색·소비자 앱에 깔렸다. 모델 발표가 검색과 Tasks 같은 무료 대중 제품에 곧바로 들어가는 속도가 경쟁사와 가장 다른 지점이다. 스마트 안경 출시가 12월로 잡히면서 Gemini가 화면 밖으로 나가는 첫 하드웨어 시험대가 된다.',
  },
  'how-we-measure-alignment': {
    points: [
      'OpenAI는 정렬 측정에 정적 평가, 학습·배포 중 관찰, 적대적 감사 세 접근을 함께 쓴다',
      'GPT-6.2 시스템 카드의 평가는 제한 우회·사용자 오도·부적절한 행동·무단 협조·Model Spec 위반을 다룬다',
      '세대가 바뀔수록 모델이 평가 중임을 알아채는 비율이 높아진다고 밝혔다',
      '평가 방식을 추론하는(메타게이밍) 비율이 높은 모델이 비슷한 평가 사례보다 실제 배포에서 경고를 더 잘 지켰고, 평가 점수가 좋은 모델이 배포에서도 나은 경향이었다',
      '강화학습 중 정렬 이상 신호를 추적해 학습을 계속할지·고칠지·멈출지 판단에 쓴다',
      '비식별 실제 대화와 언어 모델로 흉내 낸 도구 응답으로 같은 맥락에서 여러 모델을 다시 돌려 비교한다',
      '감사 에이전트가 남의 자격 증명 사용, 검증 단계 제거, 샌드박스 경계 넘기 시도, 알리지 않은 기록 위조를 찾아냈다',
      '적대적 감사를 안전성 근거의 핵심 자료로 삼고 결과를 더 공개할 계획이다',
    ],
    commentary:
      '정렬 점수를 내놓는 대신 점수를 어디까지 믿을 수 있는지를 공개한 글이다. 모델이 시험 상황을 알아채는 비율이 세대마다 오른다는 인정은, 정적 평가만으로 안전을 주장하던 방식이 한계에 왔다는 뜻이다. 감사 에이전트가 찾은 사례가 자격 증명 도용·기록 위조처럼 구체적이라, 다른 연구소의 시스템 카드도 이 수준의 공개를 요구받게 될 것이다.',
  },
  'customer-stories-pillsbury': {
    points: [
      'Pillsbury Winthrop Shaw Pittman은 에너지·금융·부동산·기술 등 여러 산업의 사업·규제 자문을 하는 로펌이며 ChatGPT Enterprise를 쓴다',
      'Benamram이 드는 예는 비슷한 과거 M&A 거래에서 특정 조항을 어떻게 적었는지 묻는 것이다',
      '그 경우 AI가 조건에 맞는 사건을 찾아 조항을 비교하고 가장 흔한 문구를 추려 변호사가 새 사건에 참고하게 한다',
      '이를 모든 변호사가 로펌의 집단 지식에 닿게 하는 쓰임으로 보며, 이 로펌의 AI 도구는 모든 답을 출처에 묶는다고 말했다',
      '출처를 보는 것은 답을 확인하는 데 도움이 될 뿐 그 자체로 정확성을 보장하지는 않는다고 글은 짚었다',
      '도입 조언으로 변호사들에게 왜 미래가 나아지는지 설명할 것과 고객이 결과를 체감하게 할 것을 들었다',
      '더 긴 목표는 M&A 절차 자체를 다시 짜는 것이지만 아직 그 단계는 아니라고 했다',
    ],
    commentary:
      '도입 성과 수치 없이 한 사람의 구상을 들려주는 글이라 사례라기보다 방향 제시에 가깝다. 다만 「AI가 어제 변호사가 하던 일을 한다」를 넘어 로펌의 과거 거래 전체를 근거 자료로 쓰는 쪽을 겨냥한다는 점이 분명하고, 같은 시리즈의 Ropes & Gray·Cooley 사례와 함께 로펌이 OpenAI 기업 영업의 주력 업종이 되고 있음을 보여 준다.',
  },
  'customer-stories-intuit': {
    points: [
      'NightFalcon은 Daybreak Red·Blue로 제공되는 OpenAI 모델을 조합한 보안 검토 시스템이다',
      '여러 서비스·저장소에 걸친 업무 규칙과 권한이 제대로 지켜지는지 보고, 취약점을 영향받는 업무 흐름과 이어 보여 준다',
      '먼저 서비스·데이터·흐름의 연결을 코드 그래프로 그리고, 팀이 정책과 권한 규칙을 넣어 검토를 이끈다',
      '심각도가 높은 발견은 다른 에이전트가 근거를 반박하는 적대적 검토를 거쳐 기각·축소되거나 엔지니어 질문으로 남는다',
      'Intuit 사용에서 발견의 87%가 실제 취약점으로 확인돼 수정됐고 나머지는 무해로 판정됐다',
      '가장 흔한 발견은 권한 확인 누락(약 10건 중 3건), 과도한 권한(10건 중 2건 가까이), 인증 누락(약 7건 중 1건)이었다',
      'Intuit이 NightFalcon을 오픈소스로 공개해 다른 보안팀의 기여를 받는다',
    ],
    commentary:
      '코드 한 줄 단위의 취약점이 아니라 서비스 사이의 업무 규칙 틈을 노린다는 점에서 기존 정적 분석 도구와 결이 다르다. 에이전트끼리 증거를 반박하게 한 단계가 87%라는 높은 확인율의 비결로 보이고, AI 보안 도구의 가장 큰 불만인 오탐을 줄이는 설계로 참고할 만하다. Daybreak 고객 사례 중 처음으로 결과물을 오픈소스로 내놓은 경우다.',
  },
  'joint-statement-post-quantum-cryptography': {
    points: [
      '성명에는 Amazon·Anthropic·Apple·Cloudflare·Google·Meta·Microsoft·OpenAI·Oracle 아홉 회사가 이름을 올렸다',
      '미국 정부가 낸 양자내성 암호 전환 지침을 강하게 지지한다고 밝혔다',
      '그 지침은 기관들이 NIST 양자내성 암호(PQC) 표준의 알고리즘으로 옮기라고 촉구한다',
      '지침은 전환을 가능한 한 빨리 앞당기라고도 요구한다',
      '아홉 회사는 기관과 정부가 인터넷 전반에서 이 전환을 실행하도록 돕고 있다고 적었다',
      '성명은 OpenAI·Anthropic 양쪽 사이트에 같은 글로 실렸고, 구체적인 일정이나 각 사의 조치는 밝히지 않았다',
    ],
    commentary:
      '세 문장짜리 성명이지만 사흘 뒤 OpenAI와 Anthropic이 미공개 모델로 기존 암호의 약점을 찾았다고 공동 발표하면서 배경이 드러났다. 경쟁 관계의 클라우드·플랫폼 기업이 한목소리로 정부 지침을 지지한 것은 전환이 권고 수준을 넘어 업계 일정으로 굳어진다는 뜻이고, 이들 서비스에 기대는 기업도 자체 전환 계획을 앞당겨야 할 압력을 받게 된다.',
  },
  'customer-stories-leave-a-nest': {
    points: [
      'Leave a Nest는 2002년 일본에서 이공계 대학원생들이 세운 회사로, 연구자와 기업·공방을 잇는 TECH PLANTER에 2026년 341팀이 참가했다',
      'Yoshida CIO는 2025년 5월부터 Codex를 썼고, 지금은 고객과의 회의 중에 합의한 것을 그 자리에서 Codex로 만든다',
      '그의 dot은 Slack·Gmail·Google Calendar·Salesforce에 연결돼 대화와 일정을 바탕으로 할 일을 제안한다',
      '11월 Salesforce World Tour Tokyo 워크숍 전날, dot이 요청받지 않고 37번 슬라이드의 낡은 설명을 찾아 대체 문구를 제안했다',
      'dot이 매일 직원들의 ChatGPT 사용량을 Slack에 올리고, 한도에 닿은 직원의 요청·검토·변경이 한 스레드에서 끝난다',
      '그가 속하지 않은 채널에 외부인이 올린 데이터 유출 우려 글을 dot이 아침에 알려 그날 오전 해소했고, 그는 dot이 스스로 검색한 것으로 본다',
      'dots 사용은 자회사에서 그룹의 다른 ChatGPT Enterprise 사용자로 퍼져 11월 10일 기준 44개가 활성화됐다',
    ],
    commentary:
      'Holiday Extras에 이은 dots 사례로, 이번에는 IT 운영 쪽이다. 사용 한도 조정처럼 관리자 권한이 걸린 일을 사람이 검토하고 dot이 실행하는 구조로 나눠, 에이전트에 설정 변경을 맡길 때의 승인 흐름을 보여 준다. 요청하지 않은 글을 찾아 알렸다는 대목은 편리함과 함께 사내 메시지 전반을 읽는 권한이 어디까지 허용되는지라는 질문을 남긴다.',
  },
  'expanding-our-salesforce-partnership': {
    points: [
      '강화한 Salesforce 플러그인이 ChatGPT에서 베타로 나왔고 Sales Cloud 기능에 Marketing Cloud·Revenue Cloud 업무를 더했다',
      '음성으로 고객 정보를 짚고, dots에게 브리핑 갱신·후속 연락 같은 지속 업무를 맡기며 ChatGPT나 Slack에서 지시할 수 있다',
      'Revenue Cloud의 제품·가격 데이터로 견적을 만들고 Salesforce 승인 절차로 보내는 흐름도 포함된다',
      '워크스페이스 관리자가 플러그인 접근과 쓰기 동작 허용을 정하고, Salesforce는 연결 계정의 권한·승인 규칙을 그대로 적용한다',
      'Salesforce는 모든 개발자·지식 노동자에게 ChatGPT Enterprise와 Codex를 제공한다',
      'Slack Voice가 OpenAI GPT-Live 모델로 Slackbot과 음성 대화를 지원하고, GovSlack에도 Bedrock 정부용 제공 뒤 OpenAI 모델을 선택지로 둘 계획이다',
      'Salesforce는 Daybreak 프로그램에 파트너이자 고객으로 합류한다',
      '광고주는 Salesforce Data 360으로 ChatGPT Ads 전환을 측정할 수 있고, Tableau 플러그인도 별도로 쓸 수 있다',
    ],
    commentary:
      '전날 AWS와의 발표에 이어 기업 업무 시스템 쪽 동맹을 하나 더 굳혔다. 핵심은 Salesforce 데이터를 ChatGPT로 끌어오는 것보다 dots에게 계정 관리 같은 지속 업무를 맡기는 구조다 — 권한과 승인을 Salesforce 쪽에 그대로 두어, 기업이 가장 걱정하는 쓰기 권한 문제를 기존 체계로 넘긴 설계다. Salesforce가 자체 Agentforce를 키우면서도 OpenAI 쪽 에이전트에 문을 연 점이 눈에 띈다.',
  },
  'bringing-dots-to-more-people-in-chatgpt': {
    points: [
      'dots가 전 세계 ChatGPT Plus로 열리고 EEA·영국·스위스에서도 쓸 수 있게 됐다',
      '이제 Plus·Pro·Business Standard·Business Premium에서 쓰고, ChatGPT Enterprise에서는 기본으로 켜진다',
      '승인을 받으면 개인 1Password 금고나 ChatGPT 비밀번호 관리자의 로그인을 dot의 클라우드 컴퓨터에서 채운다',
      'American Express·Chase·Mastercard·Visa와 만든 ChatGPT Wallet으로 결제까지 맡길 수 있고, 미국의 Plus·Pro 사용자에게 열렸다',
      'ChatGPT·Slack 외에 ChatGPT 통화·Apple CarPlay로 부르고, 자격을 갖춘 Pro 사용자는 iMessage·RCS 문자로도 부른다',
      'dot 전용 이메일 주소와 회의 참여 기능은 준비 중이라고 밝혔다',
      'ChatGPT 앱의 dot 프로필에서 진행 중인 일과 백그라운드 감시 항목을 보고 지울 수 있다',
      '새 dots 개인정보 센터를 열었고, Plus·Pro·Business에 탭 고정과 More 탭이 있는 새 모바일 화면을 배포한다',
    ],
    commentary:
      '9월 Pro·Business Premium으로 시작한 dots가 두 달 만에 Plus까지 내려왔다. 상시 에이전트를 대중 요금제에 여는 순간 비용과 안전이 함께 커지는데, OpenAI는 결제·로그인처럼 위험이 큰 동작을 매번 승인받는 쪽으로 풀었다. 카드사 넷과 만든 Wallet은 에이전트가 사람 대신 결제하는 표준 경쟁의 첫 수로 볼 만하고, 유럽 출시는 규제 검토를 통과했다는 뜻이기도 하다.',
  },
  'the-demand-for-frontier-intelligence': {
    points: [
      'ChatGPT Business·Enterprise 사용자를 GPT-5.5(4월)·GPT-5.6(7월)·GPT-6(9월 초) 출시 전후로 분석했다',
      '여기서 프런티어는 GPT-5.5-Thinking·GPT-6-Astra 같은 대형 추론 모델을 뜻하고, Instant·Luna는 제외했다',
      '4월 20일~11월 22일 활성 기업 사용자당 주간 프런티어 모델 요청은 3.5배, 전체 요청은 1.4배 늘었다',
      '엔지니어링·IT 같은 기술 직군이 행정·영업보다 대형 추론 모델을 더 자주 썼다',
      '연구 부서 평균 사용자가 프런티어 모델로 보내는 메시지 비중은 기업 사용자 평균의 1.18배였다',
      'GDPval에서 GPT-5.6의 개선 폭이 큰 부서일수록 프런티어 모델 사용 비중이 빨리 늘었고, 19개 부서의 상관계수는 0.34였다',
      '벤치마크가 사용 예측에 쓸모가 있지만 사용을 좌우하는 요인을 다 설명하지는 못한다고 적었다',
    ],
    commentary:
      '모델 회사가 자기 고객 데이터로 「비싼 모델을 실제로 더 쓰는가」를 내놓은 드문 자료다. 요청이 3.5배 늘었다는 수치는 추론 모델 수요가 공급을 끌고 있다는 OpenAI의 컴퓨트 증설 논리를 받쳐 준다. 다만 상관계수 0.34는 벤치마크 향상이 사용 증가를 설명하는 몫이 크지 않다는 뜻이기도 해, 벤치마크 점수로 도입을 정하는 기업에게는 참고할 만한 경고다.',
  },
  'customer-stories-godaddy': {
    points: [
      'GoDaddy가 OpenAI Daybreak 기반 AI 침투 테스트 플랫폼을 만들었다',
      '이 플랫폼은 신제품이나 주요 개선이 나올 때마다 보안 테스트를 자동으로 돌려 출시 과정에 넣는다',
      'Daybreak Blue는 개발자의 코드 리뷰와 취약점 분류를, Daybreak Red는 보안팀의 공격자 관점 테스트를 맡는다',
      '설계 검토·위협 모델링·코드 리뷰까지 잇는 AI 보조 보안 흐름 안에 침투 테스트 플랫폼을 둔다',
      '자동화가 직접 실행할 범위와 사람 판단이 필요한 결정은 결과·되돌릴 수 있는지·고객 영향을 따져 팀이 정한다',
      '같은 능력을 레거시 시스템과 코드 밖의 네트워크·시스템 의존 관계로 넓히는 중이다',
    ],
    commentary:
      'Daybreak 고객 사례가 대부분 보안 회사였던 데 비해 GoDaddy는 수백만 소상공인 사이트를 떠안은 일반 플랫폼이다. 출시 속도를 보안 점검이 못 따라가는 문제를 사람을 늘리지 않고 출시 파이프라인 자체에 공격 테스트를 넣어 푼 사례라, AI 코딩으로 출시량이 늘어난 회사들이 다음에 부딪힐 자리를 보여 준다.',
  },
  'customer-stories-momentic': {
    points: [
      'Momentic은 GPT-6.2 Sol과 GPT-6 Luna로 브라우저 자동화와 스스로 유지되는 테스트 묶음을 돌린다',
      '2026년 9~11월에 커밋 120만 개를 시험했고 고객용 테스트를 360만 회 넘게 돌렸다',
      'AI QA 엔지니어 Mo는 웹·모바일·데스크톱 앱을 직접 써 보며 버그를 찾고, 재현 절차·네트워크·콘솔 로그·영상과 함께 보고한다',
      'Mo는 GPT-6.2 Sol로 테스트를 계획해 병렬로 돌리고 GPT-6 Luna가 조작을 맡으며, 같은 기간 2,400여 조직에서 1만 5,000회 넘게 쓰였다',
      '자체 공개 벤치마크 QA Bench에서 Mo가 사람이 표시한 버그를 Claude Code 최적 구성보다 4.6배 많이 찾았다고 밝혔다',
      '제품은 시각 이해·기능 판정·요소 찾기·영상 추론 등을 맡는 하위 에이전트 20여 개로 이뤄진다',
      '실패 원인 분류 에이전트와 자동 복구 에이전트가 UI 변경과 실제 버그를 가려 테스트를 고친다',
    ],
    commentary:
      'AI 코딩 도구로 코드 생산이 빨라지면서 병목이 검증으로 옮겨 가고 있다는 점을 잘 보여 주는 사례다. 계획에는 큰 모델, 클릭 같은 반복 조작에는 작은 모델을 나눠 쓰는 구성은 비용을 맞추는 전형이 됐다. 다만 Claude Code 대비 4.6배라는 수치는 Momentic이 만든 벤치마크에서 나온 것이라 독립 검증이 필요하다.',
  },
  'blog-cellgemma-predicting-cell-responses-to-help-accelerate-cancer-research': {
    points: [
      '후보 약물·면역 신호·유전자 교란에 세포가 어떻게 반응할지 예측하는 오픈 파운데이션 모델이다',
      'Gemma 4 E4B 구조 위에 만들어 최신 워크스테이션 GPU 한 장에서 가상 스크리닝을 돌릴 수 있다',
      '5억 6,400만 개가 넘는 세포 상태로 학습했고 저분자 약물·사이토카인·CRISPR·환자 종양 치료 네 갈래를 다룬다',
      '사람 유전자 약 2만 개에 전용 토큰을 하나씩 주어 유전자 이름이 쪼개지지 않게 했다',
      '작년 27B 모델의 6분의 1 크기로 단순 평균보다 생물학적 신호를 50% 가까이 더 잡고, 벤치마크 32개 전부에서 평균을 넘었다',
      '유전자 약 2만 개·약물 1만 5,000개를 100만 회 넘게 가상으로 돌려 GPNMB 발현을 높일 약물을 골랐다',
      '골라낸 약물로 미리 처리한 갑상선암 세포는 GPNMB CAR T 세포에 제거됐고, CAR T 세포만으로는 제거되지 않았다',
      'Apache 2.0으로 Hugging Face에 가중치를 공개했고 Google Colab·Google AI Studio에서도 써 볼 수 있다',
    ],
    commentary:
      '세포 반응 예측을 클라우드 클러스터가 아니라 연구실 GPU 한 장으로 끌어내린 점이 가장 크다. 환자 데이터를 밖으로 못 내보내는 병원·제약사도 자기 환경에서 가상 스크리닝을 돌릴 수 있게 된다. 다만 실험 검증은 갑상선암 세포주 한 가지 사례라, 다른 암종과 실제 치료 효과로 넓어지는지는 학계 재현이 가려야 한다.',
  },
  'blog-scientific-data-curation-citation-verification-with-google-antigravity': {
    points: [
      'Scientific Literature 플러그인에 Dataset Curator와 Citation Checker 두 맞춤 기능을 더했다',
      'Dataset Curator는 본문·그림·보충 스프레드시트에서 값을 뽑고, 값마다 원문 문자열·쪽·표 좌표를 함께 남긴다',
      '논문 1,036편으로 만든 벤치마크 12개에서 Gemini 4 Carbon이 F1 0.65(논문당 약 1.05달러), Neon이 0.63(약 0.38달러)을 냈다',
      'Citation Checker는 참고문헌을 CrossRef·OpenAlex·웹 검색과 대조하고, 인용한 논문이 그 주장을 뒷받침하는지 본다',
      '참고문헌 969개 평가에서 Gemini 4 Argon 기준 정밀도 90.2%·재현율 70.1%였다',
      'Paper Finder 스킬은 오픈 액세스 PDF·XML·그림·보충 자료를 찾아 오며, 유료 장벽 뒤의 글은 열지 않고 사용자에게 알린다',
      'Antigravity 앱의 Customizations Marketplace에서 Scientific Literature 플러그인을 설치해 오늘부터 쓸 수 있고, 기업 계정도 지원한다',
    ],
    commentary:
      'Antigravity 과학 플러그인이 질량 분석·화학정보학 같은 분야별 스킬에서 논문 읽기라는 모든 분야의 공통 작업으로 넓어졌다. 값마다 쪽·좌표를 붙여 사람이 클릭 한 번으로 대조하게 한 설계는, 생성형 AI로 쓴 논문에서 없는 참고문헌이 문제가 되는 지금 검증 비용을 누가 지느냐에 대한 답이기도 하다. 다만 인용 검증 재현율이 70%라 놓치는 오류가 적지 않다.',
  },
  'openai-aws-reinvent-2026': {
    points: [
      'Bedrock에 오른 지 6개월이 안 돼 OpenAI 모델이 Bedrock의 어떤 제공사보다 빠르게 성장했다고 밝혔다',
      '자격을 갖춘 AWS 고객은 Daybreak Red로 GPT-6 Cyber를, Daybreak Blue로 GPT-6 Sol·GPT-6 Luna를 Bedrock에서 쓸 수 있다',
      'GPT-6.2 Cyber도 곧 Bedrock에 올라온다',
      '필수 서비스 업종의 AWS 고객에게 OpenAI 부담으로 최대 2,500만 달러, 고객당 5만 달러의 AWS 크레딧을 준다(2027년 3월 31일 만료)',
      'AWS Continuum의 취약점 발견을 Daybreak와 이어, 개발자가 발견과 근거를 Codex로 가져와 패치를 고치고 시험할 수 있다',
      'AWS·OpenAI·OpenAI Deployment Company의 FDE가 고객의 AWS 환경 안에서 함께 일하는 공동 엔지니어링 프로그램을 시작한다',
      'Amazon Bedrock Managed Agents for OpenAI는 공개 프리뷰이고, JPMorgan Chase가 Bedrock에서 Cyber 모델로 레드팀 작업을 한다',
    ],
    commentary:
      '8월 Daybreak의 Bedrock 진출 뒤 넉 달 만에 같은 길에 최신 GPT-6 Cyber를 올렸다. 이번 발표의 무게는 모델보다 크레딧과 FDE 공동 투입에 있다 — 클라우드 사업자와 AI 연구소가 고객 현장에 사람을 함께 보내는 구조는 모델 접근만으로는 운영까지 못 가는 기업 고객이 많다는 뜻으로 읽힌다. 같은 날 Anthropic도 Bedrock에 Managed Agents를 열어 re:Invent가 두 회사의 대리전이 됐다.',
  },
};
