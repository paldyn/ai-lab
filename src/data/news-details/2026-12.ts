import type { NewsDetail } from '../news';

/** 2026-12 발표의 모달 본문. 목록은 news.ts에 있습니다. */
export const details: Record<string, NewsDetail> = {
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
