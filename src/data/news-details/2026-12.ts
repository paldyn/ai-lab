import type { NewsDetail } from '../news';

/** 2026-12 발표의 모달 본문. 목록은 news.ts에 있습니다. */
export const details: Record<string, NewsDetail> = {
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
