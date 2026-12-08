---
title: "에너지 기반 모델과 스타인: 정규화 상수를 피하는 방법들"
description: "p ∝ exp(−E)의 분배함수 Z를 끝내 계산하지 않고 학습·표집·검정하는 네 갈래를 엽니다. 대조 발산의 사라진 항과 고정점 편향, NCE의 일치성, 히베리넨 항등식과 헤세 대각합, 원형과 디노이징 점수 매칭의 등가를 완전히 증명하고, 스타인 항등식에서 커널 스타인 불일치와 SVGD까지 잇습니다."
author: "PALDYN Team"
pubDate: "2026-12-08"
category: "math-for-ai"
level: "고급"
tags: ["고급", "에너지 기반 모델", "분배함수", "대조 발산", "노이즈 대조 추정", "점수 매칭", "디노이징 점수 매칭", "MALA", "스타인 항등식", "커널 스타인 불일치", "SVGD", "DPO"]
featured: false
draft: false
---

DPO로 언어 모델을 정렬하는 장면에서 시작합니다. 중급 57번에서 본 대로 KL 제약 아래 보상을 최대화한 정책은 닫힌 꼴 $$\pi^*(y \mid x) = \pi_{\text{ref}}(y \mid x)\, e^{r(x, y)/\beta} / Z(x)$$ 로 적힙니다. 이 식은 응답 $$y$$ 위의 분포를 에너지 $$-\log \pi_{\text{ref}}(y \mid x) - r(x, y)/\beta$$ 의 지수로 정하고 전체 합 $$Z(x)$$ 로 나눈 것이라, 모양이 이 글의 주인공인 에너지 기반 모델과 똑같습니다. 문제는 $$Z(x)$$ 입니다. 어휘가 128,256개인 모델에서 길이 100토큰짜리 응답만 세어도 더할 항이 $$128256^{100} \approx 10^{510.8}$$ 개입니다. 그런데 DPO는 이 합을 한 번도 계산하지 않습니다. 같은 프롬프트에 대한 두 응답, 고른 것 $$y_w$$ 와 버린 것 $$y_l$$ 을 놓고 $$\beta = 0.1$$ 에서 정책과 참조 모델의 로그 비가 각각 $$+2.3$$ 과 $$-1.2$$ 이면, 암묵적 보상의 차가 $$0.1 \times 3.5 = 0.35$$ 이고 브래들리–테리 확률이 $$\sigma(0.35) = 0.587$$ 입니다. 차를 잡는 순간 두 응답이 공유하는 $$\log Z(x)$$ 가 지워지기 때문입니다. 질문이 넷입니다. 둘을 견주어 $$Z$$ 를 지우는 이 수법은 언제 통하고, 비교할 짝이 없는 연속 공간에서는 무엇으로 대신하는가. $$Z$$ 를 모르는 분포에서 표본은 어떻게 뽑는가. 뽑은 표본이 그 분포를 따르는지 $$Z$$ 없이 어떻게 확인하는가. 그리고 이 우회로들은 각각 무엇을 대가로 치르는가.

[지난 글](/articles/math-adv-wasserstein-gradient-flow-and-mean-field)은 포커–플랑크 방정식이 KL을 바서슈타인 거리로 내려가는 경사흐름이라는 것을 세웠고, 그 흐름의 속도장이 $$\nabla \log p - \nabla \log q_t$$ 라는 것, 곧 목표의 스코어와 현재 분포의 스코어의 차라는 것을 보였습니다. 그 식에도 목표의 정규화 상수는 나오지 않았습니다. 이 글은 그 관찰을 출발점으로 삼아, 정규화 상수를 피하는 네 갈래를 차례로 엽니다. 배경은 고급 25번 [지수족과 최대엔트로피](/articles/math-adv-exponential-family-and-max-entropy)의 로그 분배함수, 고급 32번 [랑주뱅 동역학의 수렴](/articles/math-adv-langevin-and-log-sobolev)의 ULA와 MALA, 고급 20번 [MMD와 커널 두 표본 검정](/articles/math-adv-mmd-and-kernel-two-sample-tests)이 끝에서 소개한 스타인 항등식이고, 중급 61번 [스코어](/articles/math-score-matching)가 결과만 쓰고 지나간 디노이징 점수 매칭의 등가를 여기서 증명합니다.

## 에너지 기반 모델

### 분배함수

실수값 함수 $$E_\theta(x)$$ 를 하나 정하고, 그 값이 낮은 곳일수록 확률을 크게 주는 분포

$$p_\theta(x) = \frac{e^{-E_\theta(x)}}{Z(\theta)}, \qquad Z(\theta) = \int e^{-E_\theta(x)}\, dx$$

를 **에너지 기반 모델**이라 부르고, 줄여서 EBM이라 씁니다. $$E_\theta$$ 가 에너지이고, 분모 $$Z(\theta)$$ 를 **분배함수**라 부릅니다. 이름은 통계역학에서 왔습니다. 에너지가 낮은 상태일수록 자주 나타난다는 볼츠만 분포의 모양 그대로이고, 고급 25번은 이 모양이 모멘트 제약 아래 엔트로피를 최대화하면 반드시 나오는 지수족이라는 것을 증명했습니다. 신경망 에너지는 $$\theta$$ 에 대해 선형이 아니라 엄밀히는 지수족이 아니지만, 분배함수를 다루는 계산은 같은 줄을 밟습니다.

모형을 에너지로 적는 이유는 자유도에 있습니다. 밀도를 직접 신경망으로 두려면 출력이 음이 아니고 적분이 1이어야 하는데, 에너지는 아무 실수나 내도 됩니다. 정규화의 짐을 전부 $$Z(\theta)$$ 하나가 집니다. 그 대가로 $$Z(\theta)$$ 는 고차원 적분이라 계산이 안 됩니다. 이미지 하나가 3만 차원이면 격자를 한 축에 열 칸만 둬도 $$10^{30000}$$ 칸이고, 언어 모델의 응답 공간은 첫머리에서 센 대로 $$10^{510.8}$$ 개입니다. 밀도값 $$p_\theta(x)$$ 를 한 점에서 읽는 일조차 안 됩니다.

이 글 내내 쓸 장난감이 하나 있습니다. 수직선 위에서

$$E_b(x) = \frac{x^2}{2} - \log \cosh\Big(3x + \frac{b}{2}\Big)$$

로 둡니다. $$\cosh$$ 를 지수 둘로 풀면 $$e^{-x^2/2} \cosh(3x + b/2)$$ 가 $$e^{9/2}$$ 를 곱한 두 가우시안 $$e^{b/2} e^{-(x-3)^2/2}$$ 과 $$e^{-b/2} e^{-(x+3)^2/2}$$ 의 합의 절반이라

$$Z(b) = \sqrt{2\pi}\, e^{9/2} \cosh(b/2), \qquad p_b = \sigma(b)\, N(3, 1) + \sigma(-b)\, N(-3, 1)$$

입니다. 여기서 $$\sigma$$ 는 로지스틱 함수입니다. 파라미터 $$b$$ 하나가 두 봉우리의 몫을 정하고, 오른쪽 봉우리의 몫이 $$\sigma(b)$$ 입니다. 분배함수가 닫힌 꼴이라 정답을 알 수 있다는 것이 이 예를 고른 이유입니다. 데이터는 오른쪽에 0.8, 왼쪽에 0.2를 둔 혼합에서 2만 개를 뽑습니다.

### 양의 단계와 음의 단계

최대우도는 데이터 평균 로그우도 $$\mathbb{E}_{\text{데이터}}[\log p_\theta] = -\mathbb{E}_{\text{데이터}}[E_\theta] - \log Z(\theta)$$ 를 키웁니다. 둘째 항의 기울기는 적분 안으로 미분을 넣어

$$\nabla_\theta \log Z(\theta) = \frac{1}{Z(\theta)} \int \big(-\nabla_\theta E_\theta(x)\big)\, e^{-E_\theta(x)}\, dx = -\mathbb{E}_{p_\theta}\big[\nabla_\theta E_\theta(X)\big]$$

이고, 그래서

$$\nabla_\theta\, \mathbb{E}_{\text{데이터}}[\log p_\theta] = -\mathbb{E}_{\text{데이터}}\big[\nabla_\theta E_\theta\big] + \mathbb{E}_{p_\theta}\big[\nabla_\theta E_\theta\big]$$

입니다. 고급 25번에서 로그 분배함수의 기울기가 충분통계량의 기댓값이라고 했던 정리를 신경망 에너지에 옮긴 것입니다. 첫 항은 데이터가 놓인 자리의 에너지를 내리고, 둘째 항은 모형이 지금 확률을 주는 자리의 에너지를 올립니다. 앞의 것을 양의 단계, 뒤의 것을 음의 단계라 부르는 관습이 볼츠만 기계 시절부터 이어집니다.

양의 단계는 데이터 평균이라 문제가 없습니다. 어려운 것은 음의 단계의 기댓값입니다. $$p_\theta$$ 에서 표본을 뽑을 수 있으면 표본 평균으로 어림하면 되지만, $$Z$$ 를 모르는 분포에서 표본을 뽑는 것이 또 하나의 어려운 문제입니다. 장난감에서는 닫힌 꼴이 있어 최대우도의 조건이 $$\mathbb{E}_{\text{데이터}}[\tanh(3x + b/2)] = \tanh(b/2)$$ 로 줄고, 이것을 풀면 $$b = 1.3778$$, 오른쪽 몫 0.7986입니다. 표본 2만 개가 실제 몫 0.8, 곧 $$b = \log 4 = 1.3863$$ 에 그만큼 가깝게 맞춘 것이고, 이 숫자가 아래 우회로들을 재는 기준입니다.

### 네 갈래

$$Z$$ 를 피하는 방법은 크게 넷입니다. 어느 것을 쓰든 $$Z$$ 는 끝내 계산되지 않는데, 어떻게 피하느냐가 대가를 정합니다.

![정규화 상수 Z를 피하는 네 갈래. 가운데 상자에 p(x) = exp(−E(x))/Z와 'Z는 고차원에서 계산할 수 없다'가 적혀 있고, 화살표 넷이 네 상자로 나간다. 대조 발산은 ∇log Z = −E_p[∇E]를 데이터에서 출발한 MCMC k걸음으로 어림하고 봉우리 비율을 못 보며 고정점이 휜다. 노이즈 대조 추정은 −log Z를 파라미터 c로 두고 데이터와 잡음 q를 가르는 로지스틱 회귀를 풀며, q가 데이터에서 멀면 분산이 커진다. 점수 매칭은 ∇log p = −∇E에서 Z가 지워지고, 원형은 헤세 대각합이 필요하며 디노이징은 잡음 σ로 대각합을 피한다. 스타인 방법은 E_p[sᵀf + ∇·f] = 0을 써서 커널 스타인 불일치로 검정하고 SVGD로 입자를 옮긴다](/assets/posts/math-adv-energy-based-models-and-stein-four-routes.svg)

첫째는 음의 단계의 기댓값을 짧은 마르코프 연쇄로 어림하는 대조 발산입니다. 둘째는 $$\log Z$$ 를 아예 모르는 파라미터 하나로 두고, 데이터와 우리가 고른 잡음을 가르는 분류 문제로 바꾸는 노이즈 대조 추정입니다. 첫머리의 DPO가 이 갈래의 친척입니다. 셋째는 $$x$$ 로 미분하면 상수 $$\log Z$$ 가 지워진다는 데 기대어 로그 밀도의 기울기만 맞추는 점수 매칭입니다. 넷째는 그 기울기만으로 기댓값이 0인 함수족을 만드는 스타인 방법이고, 학습보다 검정과 표집에 쓰입니다. 넷이 모두 같은 장난감 위에서 서로 다른 얼굴을 보입니다.

## 대조 발산

### 음의 표본

음의 단계를 어림할 표본을 얻는 정석은 $$p_\theta$$ 를 불변분포로 갖는 마르코프 연쇄를 오래 돌리는 것이고, 에너지가 미분 가능하면 랑주뱅 연쇄가 자연스럽습니다. 고급 32번에서 본 대로 한 걸음은

$$x_{k+1} = x_k - h\, \nabla_x E_\theta(x_k) + \sqrt{2h}\, z_k, \qquad z_k \sim N(0, I)$$

이고, 이것을 그대로 쓰는 것이 보정 없는 랑주뱅 알고리즘 ULA입니다. 갱신에 에너지의 기울기만 들어가니 $$Z$$ 가 필요 없습니다. 문제는 매 학습 걸음마다 연쇄를 섞일 때까지 돌릴 수 없다는 것입니다. 힌턴(2002)의 답은 연쇄를 데이터 점에서 출발시켜 $$k$$ 걸음만 돌리는 것이었습니다. 데이터에서 출발한 연쇄의 $$k$$ 걸음 뒤 분포를 $$p_k$$ 로 적으면($$p_0$$ 은 데이터 분포) 갱신은

$$\Delta\theta \propto -\mathbb{E}_{p_0}\big[\nabla_\theta E_\theta\big] + \mathbb{E}_{p_k}\big[\nabla_\theta E_\theta\big]$$

입니다. 이것을 **대조 발산**이라 부르고, $$k$$ 를 붙여 CD-$$k$$ 로 적습니다. 모형이 이미 데이터를 잘 맞추면 데이터에서 출발한 연쇄는 거의 안 움직여 두 항이 같아지고, 모형이 어긋나 있으면 연쇄가 데이터에서 모형 쪽으로 미끄러지며 그 차이가 에너지를 고칩니다.

연쇄의 핵을 ULA로 두면 이산화 편향이 남습니다. 고급 32번의 계산대로 표준정규 목표에서 ULA의 정상 분산은 $$1/(1 - h/2)$$ 라 걸음이 $$h = 0.5$$ 이면 1.3333입니다. 메트로폴리스–헤이스팅스 받아들임 단계를 붙이면 불변분포가 정확히 $$p_\theta$$ 가 되는데, 이것이 MALA입니다. 받아들임 확률에 에너지 값의 차 $$E_\theta(y) - E_\theta(x)$$ 가 들어가는 것이 요점입니다. 차라서 $$Z$$ 는 지워지지만 에너지 값 자체는 있어야 하고, 스코어만 학습하는 확산 모델은 이것이 없어 MALA를 못 씁니다. 에너지 기반 모델은 에너지를 직접 가지고 있으니 보정을 쓸 수 있고, 이 차이가 아래 고정점 계산에서 숫자로 드러납니다.

### 사라진 항

CD 갱신은 어떤 목적함수의 기울기일까요. 최대우도의 기울기는 $$-\nabla_\theta \mathrm{KL}(p_0 \,\|\, p_\theta)$$ 이고, 힌턴은 CD를 두 KL의 차

$$\mathrm{CD}_k(\theta) = \mathrm{KL}(p_0 \,\|\, p_\theta) - \mathrm{KL}(p_k \,\|\, p_\theta)$$

를 줄이는 것으로 설명했습니다. 마르코프 핵은 KL을 늘리지 않으므로 이 값은 음이 아니고, $$p_\theta = p_0$$ 이면 0입니다. 그런데 이것을 정직하게 미분하면 $$p_k$$ 자체가 $$\theta$$ 에 의존해서(연쇄의 핵이 $$p_\theta$$ 에서 만들어지니까요) 항이 하나 더 나옵니다.

$$-\nabla_\theta \mathrm{CD}_k = -\mathbb{E}_{p_0}\big[\nabla_\theta E_\theta\big] + \mathbb{E}_{p_k}\big[\nabla_\theta E_\theta\big] + \frac{\partial\, \mathrm{KL}(p_k \,\|\, p_\theta)}{\partial p_k} \frac{\partial p_k}{\partial \theta}$$

CD는 마지막 항을 버린 것입니다. 힌턴은 실험에서 이 항이 작다는 것을 보였지만, 버린 순간 CD 갱신은 일반적으로 어떤 함수의 기울기도 아니게 되고, 그래서 고정점이 최대우도의 해와 같다는 보장도 사라집니다. 카레이라-페르피냔과 힌턴(2005)이 제한 볼츠만 기계에서 그 고정점이 실제로 최대우도에서 비켜나는 예를 보였습니다.

걸음이 작은 랑주뱅 핵에서는 버려진 항이 무엇을 남기는지가 분명해집니다. 함수 $$f$$ 의 기댓값이 랑주뱅 한 걸음에서 바뀌는 양은 $$h$$ 가 작을 때 $$h\, \mathbb{E}[\Delta f - \nabla E \cdot \nabla f]$$ 이고, 이것을 $$f = \nabla_\theta E_\theta$$ 에 넣고 정리하면 CD-1의 갱신이 $$h$$ 곱하기 다음 절의 점수 매칭 목적함수의 기울기와 같아집니다(히베리넨, 2007). 작은 걸음의 CD-1은 크기만 $$h$$ 배로 줄어든 점수 매칭입니다. 그러니 점수 매칭이 못 보는 것은 CD-1도 못 봅니다.

### 봉우리 비율

장난감에서 그 맹점이 보입니다. 데이터에서 출발해 MALA로 $$h = 0.1$$ 한 걸음을 가면 점 하나가 움직이는 폭이 $$\sqrt{2h} \approx 0.45$$ 입니다. 그런데 두 봉우리 사이의 장벽, 곧 $$b = 0$$ 에서 $$E_0(0) - E_0(\pm 3) = 0 - (4.5 - \log\cosh 9) = 3.81$$ 은 그 폭으로는 넘을 수 없습니다. 연쇄는 각자 출발한 봉우리 안에서만 흔들립니다.

![b = 0인 봉우리 둘 EBM의 에너지 곡선 E(x) = x²/2 − log cosh(3x)를 x ∈ [−6, 6]에 그렸다. x = 0에서 에너지 0인 꼭대기, x = ±3에서 −3.81인 바닥이 있고 그 사이 장벽 높이 3.81을 점선으로 표시했다. 왼쪽 바닥 위에 '데이터 몫 0.2', 오른쪽 바닥 위에 '데이터 몫 0.8'이 적혀 있고, 바닥마다 ±0.45 폭의 빨간 양방향 화살표가 MALA 한 걸음(h = 0.1)의 움직임을 보여 준다. 아래에 b = 0에서 b의 기울기가 최대우도 +0.2974, CD-1 +0.0003이라고 적었다](/assets/posts/math-adv-energy-based-models-and-stein-cd-barrier.svg)

$$b$$ 가 에너지에 들어가는 자리는 $$\tanh(3x + b/2)$$ 하나인데, 이 함수는 봉우리 근처에서 $$\pm 1$$ 에 붙어 거의 안 변합니다. 그래서 봉우리 안에서만 흔들린 음의 표본은 데이터와 같은 $$\partial_b E$$ 값을 내고, 두 항이 거의 지워집니다. 코드가 $$b = 0$$ 에서 잰 기울기는 최대우도가 $$+0.29740$$, CD-1이 $$+0.00029$$ 로 천 배 차이입니다. $$b = 1$$ 에서는 $$+0.06726$$ 대 $$+0.00004$$ 입니다. 방향은 맞지만 크기가 신호로 쓸 수 없을 만큼 작습니다. 몫을 옮기려면 질량이 장벽을 넘어야 하고, 그것을 아는 것은 섞인 연쇄뿐입니다.

이 문제를 덜려고 나온 것이 연쇄를 매번 데이터에서 새로 출발시키지 않고 지난 걸음의 음의 표본에서 이어 가는 **지속 대조 발산**입니다(티엘레만, 2008). 학습률이 작으면 모형이 천천히 바뀌는 동안 연쇄가 계속 섞여, 오래 돌린 연쇄를 흉내 냅니다. 이미지 EBM을 학습하는 근래의 방법들도 대개 이 꼴로, 표본 저장소에서 꺼낸 점을 랑주뱅 수십 걸음 돌려 음의 표본으로 씁니다. 다만 장벽이 높으면 지속 연쇄도 몇 걸음 안에 넘지 못하는 것은 같아서, 몫을 맞추는 일은 끝까지 어렵습니다.

### 이산화 편향의 고정점

CD의 고정점이 실제로 최대우도에서 비켜나는 것을 닫힌 꼴로 볼 수 있는 예가 있습니다. 에너지를 $$E_\nu(x) = \nu x^2/2$$, 곧 분산 $$1/\nu$$ 인 정규분포로 두고, 분산 $$s^2$$ 인 데이터에서 CD를 ULA 핵으로 돌립니다. $$\partial_\nu E = x^2/2$$ 이니 고정점은 한 걸음 뒤의 둘째 적률이 데이터와 같은 곳입니다. ULA 한 걸음은 $$x' = (1 - h\nu)x + \sqrt{2h}\, z$$ 라 그 둘째 적률이 $$(1 - h\nu)^2 s^2 + 2h$$ 이고, 이것을 $$s^2$$ 와 같다고 놓으면

$$\nu s^2 (2 - h\nu) = 2$$

입니다. 모형 분산 $$v = 1/\nu$$ 로 바꿔 적으면 $$v^2 - s^2 v + h s^2/2 = 0$$, 곧

$$v = \frac{s^2 + \sqrt{s^4 - 2h s^2}}{2}$$

입니다. $$s^2 = 1$$, $$h = 0.2$$ 이면 $$v = (1 + \sqrt{0.6})/2 = 0.8873$$ 입니다. 데이터 분산은 1인데 CD가 배운 모형의 분산은 0.8873입니다. 이유는 위의 조건식이 말합니다. 그 $$\nu$$ 에서 ULA의 정상 분산 $$v/(1 - h\nu/2)$$ 가 정확히 1이라, CD는 모형 자체가 아니라 「모형을 ULA로 돌린 연쇄」가 데이터를 맞추도록 에너지를 고칩니다. 연쇄가 분산을 부풀리는 만큼 모형을 미리 좁혀 두는 것입니다. 이 고정점은 $$k$$ 와도 무관합니다. $$k$$ 걸음 뒤의 분산이 $$s^2$$ 와 ULA 정상 분산 사이를 기하급수로 잇는 값이라, 둘이 같아야만 $$s^2$$ 에 머물기 때문입니다.

받아들임 단계를 붙인 MALA 핵에서는 이 편향이 사라집니다. 핵이 $$p_\nu$$ 를 정확히 보존하니, $$\nu = 1/s^2$$ 에서 데이터가 곧 정상분포이고 한 걸음 뒤 분포도 그대로입니다. 코드에서 같은 학습을 돌리면 ULA 핵의 고정점이 $$\nu = 1.1278$$, 모형 분산 0.8867로 닫힌 식 0.8873에 붙고, MALA 핵은 모형 분산 1.0025로 1에 붙습니다. 에너지 값을 가진 EBM이 보정 단계를 쓸 수 있다는 차이가 학습된 모형의 분산 11%로 나타난 것입니다.

## 노이즈 대조 추정

### 분류로 바꾸기

대조 발산은 음의 단계를 표본으로 어림했습니다. 거트만과 히베리넨(2010)은 다른 길로 갔습니다. 정규화 상수를 모르면 그것도 학습할 파라미터 하나로 두자는 것입니다. 모형을

$$\log p_{\theta, c}(x) = -E_\theta(x) + c$$

로 적고 $$c$$ 를 $$\theta$$ 와 함께 배웁니다. 정상적인 최대우도라면 $$c$$ 를 키울수록 우도가 끝없이 커지므로 이런 파라미터는 의미가 없습니다. 그래서 목적함수를 바꿉니다. 밀도를 아는 잡음 분포 $$q$$ 를 하나 고르고, 데이터 표본과 잡음 표본을 같은 수만큼 섞어 놓은 뒤 어느 쪽에서 왔는지 맞히는 로지스틱 회귀를 풉니다. 로짓은

$$G(x) = \log p_{\theta, c}(x) - \log q(x)$$

로 둡니다. 데이터일 확률을 $$\sigma(G(x))$$ 로 매기는 분류기이고, 목적함수는

$$J(\theta, c) = \mathbb{E}_{x \sim p_{\text{d}}}\big[\log \sigma(G(x))\big] + \mathbb{E}_{x \sim q}\big[\log \sigma(-G(x))\big]$$

입니다. 여기서 $$p_{\text{d}}$$ 는 데이터 분포입니다. 이것을 **노이즈 대조 추정**이라 부르고 줄여서 NCE라 씁니다. 잡음 표본의 수를 데이터의 $$\nu$$ 배로 두면 로짓에 $$-\log \nu$$ 가 더해지는 것 말고는 같습니다. 우리는 $$q$$ 를 골랐으니 $$\log q(x)$$ 를 계산할 수 있고, 모형 쪽에는 정규화되지 않은 $$-E_\theta + c$$ 만 들어가므로 어디에도 적분이 없습니다.

### 일치성

$$c$$ 가 왜 진짜 $$-\log Z$$ 로 가는지가 NCE의 핵심이고, 증명은 점마다의 최적화 한 번입니다.

정리 1(NCE의 모집단 해). $$q(x) > 0$$ 이 $$p_{\text{d}}(x) > 0$$ 인 모든 곳에서 성립한다고 하자. 로짓 $$G$$ 를 아무 가측 함수로 풀어 두면 $$J$$ 는 $$G = \log(p_{\text{d}}/q)$$ 에서, 그리고 거기서만(거의 어디서나) 최대이다. 그래서 모형족이 $$p_{\text{d}}$$ 를 포함하면 최대점에서 $$e^{-E_\theta + c} = p_{\text{d}}$$ 이고, $$c = -\log Z(\theta)$$ 이다.

증명. 기댓값을 적분으로 쓰면 $$J = \int \big[ p_{\text{d}}(x) \log \sigma(G(x)) + q(x) \log \sigma(-G(x)) \big]\, dx$$ 이고, 적분하는 함수는 점 $$x$$ 마다 따로 정해지므로 점마다 최대화하면 됩니다. 실수 $$g$$ 의 함수 $$\phi(g) = a \log \sigma(g) + b \log \sigma(-g)$$ 를 $$a, b > 0$$ 에서 보면, $$\sigma'(g) = \sigma(g)\sigma(-g)$$ 라

$$\phi'(g) = a\, \sigma(-g) - b\, \sigma(g), \qquad \phi''(g) = -(a + b)\, \sigma(g)\sigma(-g) < 0$$

입니다. 순오목이니 극대점이 하나뿐이고, $$\phi'(g) = 0$$ 은 $$\sigma(g)/\sigma(-g) = e^g = a/b$$, 곧 $$g = \log(a/b)$$ 입니다. $$a = p_{\text{d}}(x)$$, $$b = q(x)$$ 로 두면 점마다의 최대점이 $$\log(p_{\text{d}}/q)$$ 입니다($$p_{\text{d}}(x) = 0$$ 인 점에서는 $$G \to -\infty$$ 쪽이 좋지만 그 점들은 데이터 쪽 기댓값에 안 들어가므로 상관없습니다). 모형족이 $$p_{\text{d}}$$ 를 포함하면 이 최대점이 족 안에서 달성되고, 그 점에서 $$-E_\theta + c = \log p_{\text{d}}$$ 입니다. 양변을 지수로 올려 적분하면 왼쪽이 $$Z(\theta)\, e^c$$, 오른쪽이 1이니 $$c = -\log Z(\theta)$$ 입니다. ∎

증명이 보여 주는 것은 정규화가 제약으로 걸리지 않고 저절로 나온다는 점입니다. $$c$$ 가 진짜 값보다 크면 모형이 어디서나 확률을 과하게 매겨 잡음 표본까지 데이터라고 부르고, 작으면 그 반대로 틀립니다. 분류기가 가장 잘 가르는 자리가 정규화된 자리입니다. 표본 목적함수의 최대점이 모집단 최대점으로 간다는 것, 곧 추정량의 일치성은 여기에 큰 수의 법칙과 식별 가능성, 그리고 파라미터 공간의 조건을 더해 M-추정량의 표준 논법으로 나오고, 거트만과 히베리넨이 그 조건을 정리로 적었습니다.

코드에서 데이터 $$N(1, 0.5^2)$$ 1만 개를 $$\log p = -\lambda x^2/2 + \lambda\mu x + k$$ 꼴로 맞춥니다. 정답은 $$\lambda = 4$$, $$\mu = 1$$, $$-\log Z = \tfrac12 \log(4/2\pi) = -0.2258$$ 입니다. 잡음을 $$N(0, 2^2)$$ 로 두고 스무 번 되풀이하면 평균이 $$\lambda = 3.9967$$, $$\mu = 0.9968$$, $$c = -0.2294$$ 이고 표준편차가 $$\lambda$$ 에서 0.0834, $$c$$ 에서 0.0195입니다. 정규화 상수를 적분 없이 소수 둘째 자리까지 맞춘 것입니다.

### 잡음의 선택

일치성은 $$q$$ 가 데이터의 지지집합을 덮기만 하면 서지만, 효율은 $$q$$ 에 크게 달려 있습니다. 같은 실험에서 잡음을 $$N(3, 0.5^2)$$, 곧 데이터 옆에 비켜선 좁은 분포로 바꾸면 평균은 $$\lambda = 4.0993$$, $$c = -0.2222$$ 로 여전히 정답 근처인데 표준편차가 $$\lambda$$ 에서 0.7608, $$c$$ 에서 0.4121로 각각 9배, 21배 커집니다. 데이터와 잡음이 너무 쉽게 갈리면 분류기는 대부분의 점에서 확신해 버리고, 확신하는 점은 기울기에 거의 아무것도 보태지 않습니다. 남는 정보는 두 분포가 겹치는 좁은 띠에서만 나옵니다.

거트만과 히베리넨이 보인 것도 같은 방향입니다. 잡음이 데이터에 가까울수록, 그리고 잡음 표본이 많을수록 추정량의 분산이 줄고, $$q = p_{\text{d}}$$ 이고 잡음이 무한히 많은 극한에서 최대우도의 효율에 닿습니다. 실무의 처방은 그래서 잡음을 데이터를 대충 흉내 내는 다른 모형으로 두는 것입니다. 덩 등(2020)의 잔차 EBM이 이 처방의 한 예입니다. 언어 모델이 낸 문장을 잡음으로, 사람이 쓴 문장을 데이터로 두고 둘을 가르는 에너지 $$E$$ 를 NCE로 배워 $$p \propto p_{\text{LM}}\, e^{-E}$$ 를 만듭니다. 잡음이 데이터와 비슷하니 분류가 어렵고, 어려운 분류일수록 에너지에 많은 정보가 남습니다.

### 대조학습의 후예

NCE를 「하나의 진짜와 여럿의 가짜 가운데 진짜 고르기」로 바꾸면 중급 31번 [상호정보량과 InfoNCE](/articles/math-mutual-information)의 InfoNCE가 됩니다. 후보 $$K$$ 개 가운데 진짜일 확률을 $$e^{G(x_i)} / \sum_j e^{G(x_j)}$$ 로 매기는 소프트맥스 분류이고, 여기서는 $$c$$ 조차 필요 없습니다. 모든 후보의 로짓에 같은 상수가 더해지면 소프트맥스에서 지워지기 때문입니다. CLIP의 대조 손실이 이 꼴입니다.

첫머리의 DPO도 같은 줄에 섭니다. $$\pi^*$$ 를 에너지 모형으로 보면 고른 응답 $$y_w$$ 와 버린 응답 $$y_l$$ 사이의 브래들리–테리 확률은 두 에너지의 차에 대한 로지스틱이고, 두 응답이 같은 프롬프트 $$x$$ 를 공유하니 $$\log Z(x)$$ 는 차에서 정확히 지워집니다. 중급 57번 [KL 제약 최적 정책과 DPO](/articles/math-kl-constrained-optimum-and-dpo)가 손실을 유도한 길이 이것입니다. NCE가 $$c$$ 를 배워야 했던 것은 데이터와 잡음이 서로 다른 분포에서 와서 정규화 상수를 공유하지 않았기 때문이고, 같은 조건 아래의 두 후보를 견줄 때는 그마저 필요 없어집니다. 비교가 $$Z$$ 를 지운다는 것, 이것이 이 갈래의 한 줄 요약입니다.

## 점수 매칭

### 피셔 발산

셋째 갈래는 비교 대신 미분으로 $$Z$$ 를 지웁니다. 로그 밀도를 $$x$$ 로 미분한 $$s_\theta(x) = \nabla_x \log p_\theta(x) = -\nabla_x E_\theta(x)$$ 에는 $$\log Z(\theta)$$ 가 $$x$$ 와 무관한 상수라 들어가지 않습니다. 중급 61번이 이 벡터장을 스코어라 불렀습니다. 그렇다면 모형의 스코어가 데이터의 스코어와 같아지게 학습하면 됩니다. 두 분포의 스코어 차를 데이터 분포 아래에서 평균낸 양

$$D_F(p_{\text{d}} \,\|\, p_\theta) = \frac12\, \mathbb{E}_{p_{\text{d}}}\Big[\big\lVert s_\theta(X) - \nabla \log p_{\text{d}}(X) \big\rVert^2\Big]$$

을 **피셔 발산**이라 부릅니다. 이름은 고급 32번의 상대 피셔 정보와 같은 양이라서 붙었습니다. 그 글에서 KL이 랑주뱅 흐름을 따라 줄어드는 속도가 정확히 이 양(의 두 배)이었으니, 피셔 발산은 KL의 시간 미분 자리에 서는 「국소적인」 차이입니다.

$$D_F = 0$$ 이면 두 스코어가 거의 어디서나 같고, 데이터 분포의 지지집합이 연결된 열린 집합이면 두 로그 밀도가 상수 하나만큼 다릅니다. 두 분포 모두 적분이 1이니 그 상수는 0이어서 $$p_\theta = p_{\text{d}}$$ 입니다. 정규화가 다시 한 번 저절로 정해진 것입니다. 다만 「연결된」이라는 단서가 나중에 대가로 돌아옵니다.

### 히베리넨 항등식

피셔 발산에는 우리가 모르는 $$\nabla \log p_{\text{d}}$$ 가 들어 있습니다. 히베리넨(2005)은 부분적분으로 그것을 없앴습니다.

정리 2(히베리넨). $$p_{\text{d}}$$ 와 $$s_\theta$$ 가 미분 가능하고, $$\mathbb{E}_{p_{\text{d}}} \lVert s_\theta \rVert^2$$ 와 $$\mathbb{E}_{p_{\text{d}}} \lVert \nabla \log p_{\text{d}} \rVert^2$$ 가 유한하며, 각 좌표 $$i$$ 에 대해 $$\lvert x_i \rvert \to \infty$$ 일 때 $$p_{\text{d}}(x)\, s_{\theta, i}(x) \to 0$$ 이라 하자. 그러면

$$D_F(p_{\text{d}} \,\|\, p_\theta) = \mathbb{E}_{p_{\text{d}}}\Big[\frac12 \lVert s_\theta(X) \rVert^2 + \nabla \cdot s_\theta(X)\Big] + \frac12\, \mathbb{E}_{p_{\text{d}}} \lVert \nabla \log p_{\text{d}}(X) \rVert^2$$

이다. 여기서 $$\nabla \cdot s_\theta = \sum_i \partial s_{\theta, i}/\partial x_i$$ 는 발산이다.

증명. 제곱을 풀면

$$\frac12 \lVert s_\theta - \nabla \log p_{\text{d}} \rVert^2 = \frac12 \lVert s_\theta \rVert^2 - s_\theta \cdot \nabla \log p_{\text{d}} + \frac12 \lVert \nabla \log p_{\text{d}} \rVert^2$$

이고, 가정으로 세 항의 기댓값이 각각 유한합니다(가운데 항은 코시–슈바르츠로 앞뒤 둘에 눌립니다). 첫 항과 셋째 항은 그대로 결론에 나타나므로 가운데 항만 보면 됩니다. $$p_{\text{d}} \nabla \log p_{\text{d}} = \nabla p_{\text{d}}$$ 이니

$$\mathbb{E}_{p_{\text{d}}}\big[s_\theta \cdot \nabla \log p_{\text{d}}\big] = \int s_\theta(x) \cdot \nabla p_{\text{d}}(x)\, dx = \sum_{i=1}^d \int s_{\theta, i}(x)\, \partial_i p_{\text{d}}(x)\, dx$$

입니다. 좌표 $$i$$ 하나를 잡고 나머지 좌표를 $$x_{-i}$$ 로 적어 푸비니 정리로 적분을 나누면, 안쪽은 수직선 위의 적분이라 곱의 미분 공식을 거꾸로 쓰는 1차원 부분적분이 됩니다.

$$\int_{-\infty}^{\infty} s_{\theta, i}\, \partial_i p_{\text{d}}\, dx_i = \lim_{R \to \infty} \Big[ s_{\theta, i}\, p_{\text{d}} \Big]_{x_i = -R}^{x_i = R} - \int_{-\infty}^{\infty} p_{\text{d}}\, \partial_i s_{\theta, i}\, dx_i$$

경계항은 가정에 따라 0이고, 남은 항을 $$x_{-i}$$ 로 다시 적분해 $$i$$ 에 대해 더하면

$$\mathbb{E}_{p_{\text{d}}}\big[s_\theta \cdot \nabla \log p_{\text{d}}\big] = -\int p_{\text{d}}(x)\, \nabla \cdot s_\theta(x)\, dx = -\mathbb{E}_{p_{\text{d}}}\big[\nabla \cdot s_\theta\big]$$

입니다. 가운데 항의 부호를 바꿔 넣으면 결론이 나옵니다. ∎

마지막 항은 $$\theta$$ 와 무관하니, 피셔 발산을 줄이는 것은

$$J(\theta) = \mathbb{E}_{p_{\text{d}}}\Big[\frac12 \lVert s_\theta(X) \rVert^2 + \nabla \cdot s_\theta(X)\Big]$$

를 줄이는 것과 같습니다. 이것이 **원형 점수 매칭**의 목적함수이고, 데이터 표본의 평균으로 바로 어림됩니다. 데이터의 스코어는 어디에도 나오지 않습니다. 부분적분이 미분을 모르는 쪽($$p_{\text{d}}$$)에서 아는 쪽($$s_\theta$$)으로 옮겨 준 것이고, 그 대가가 발산 항입니다.

### 헤세 대각합

에너지 기반 모델에서 이 발산 항이 무엇인지 적으면 계산의 무게가 보입니다. $$s_\theta = -\nabla_x E_\theta$$ 이니

$$\nabla \cdot s_\theta = -\sum_i \frac{\partial^2 E_\theta}{\partial x_i^2} = -\operatorname{tr} \nabla_x^2 E_\theta(x)$$

이고, 목적함수는

$$J(\theta) = \mathbb{E}_{p_{\text{d}}}\Big[\frac12 \lVert \nabla_x E_\theta(X) \rVert^2 - \operatorname{tr} \nabla_x^2 E_\theta(X)\Big]$$

입니다. 에너지의 헤세 행렬의 대각합, 곧 라플라시안이 들어갑니다. 첫 항은 기울기가 작은 곳, 곧 에너지의 평평한 곳에 데이터를 두라고 하고, 둘째 항은 그 평평한 곳이 위로 볼록한 골짜기여야 한다고 합니다. 데이터가 에너지 골짜기의 바닥에 놓이도록 깎는 것입니다.

가우시안 에너지 $$E = \tfrac12 (x - \mu)^\top P (x - \mu)$$ 에서는 손으로 풀립니다. 기울기가 $$P(x - \mu)$$, 헤세가 $$P$$ 이니

$$J(P, \mu) = \frac12 \operatorname{tr}\big(P\, \hat\Sigma_\mu P\big) - \operatorname{tr} P, \qquad \hat\Sigma_\mu = \mathbb{E}_{p_{\text{d}}}\big[(X - \mu)(X - \mu)^\top\big]$$

입니다. $$\mu$$ 에 대한 최소는 $$\hat\Sigma_\mu$$ 를 가장 작게 하는 표본 평균이고, 대칭 $$P$$ 에 대해 미분하면 $$\tfrac12(\hat\Sigma P + P \hat\Sigma) - I = 0$$ 이라 $$P = \hat\Sigma^{-1}$$ 입니다. 최대우도의 해와 정확히 같습니다. 코드에서 평균 $$(1, -1)$$, 공분산 $$\Sigma = \begin{pmatrix} 2 & 1 \\ 1 & 1 \end{pmatrix}$$ 인 표본 40만 개로 풀면 $$P$$ 가 $$(0.998, -0.995, -0.995, 1.994)$$ 로 참값 $$\Sigma^{-1} = \begin{pmatrix} 1 & -1 \\ -1 & 2 \end{pmatrix}$$ 에 붙습니다.

신경망 에너지에서는 이 대각합이 비쌉니다. 기울기 $$\nabla_x E$$ 는 역전파 한 번이지만, 대각합은 기울기의 각 성분을 다시 제 좌표로 미분해야 해서 역전파가 차원 수 $$d$$ 번 듭니다. 64×64 컬러 이미지면 12,288번입니다. 무작위 벡터 $$v$$ 로 $$\mathbb{E}_v[v^\top \nabla^2 E\, v] = \operatorname{tr} \nabla^2 E$$ 를 쓰는 허친슨 추정은 이것을 한 번의 헤세–벡터 곱으로 줄이고, 그것을 목적함수에 넣은 것이 슬라이스드 점수 매칭입니다. 불편이지만 분산을 얹습니다. 대각합을 아예 안 만나는 길이 다음 절입니다.

### 국소성의 대가

장난감에 원형 점수 매칭을 걸면 피셔 발산이 왜 「국소적」인지가 숫자로 보입니다. 스코어가 $$s_b(x) = -x + 3\tanh(3x + b/2)$$ 라 $$b$$ 는 $$\tanh$$ 가 포화되지 않는 좁은 띠, 곧 $$\lvert 3x + b/2 \rvert$$ 가 2 안쪽인 $$x \approx 0$$ 근처에서만 스코어를 바꿉니다. 그런데 거기는 데이터 밀도가 $$\varphi(3) \approx 0.0044$$ 인 골짜기라 표본이 거의 안 떨어집니다. 코드가 잰 값으로, 정답에 가까운 $$b = 1.3778$$ 과 몫을 반반으로 둔 $$b = 0$$ 의 점수 매칭 목적함수는 $$-0.47820$$ 과 $$-0.47588$$ 로 0.0023 차이이고, 음의 로그우도는 1.92430과 2.11433으로 0.19 차이입니다. 점수 매칭이 보는 차이가 우도가 보는 차이의 80분의 1입니다.

앞 절의 「지지집합이 연결된」이라는 단서가 여기서 돌아옵니다. 두 봉우리가 완전히 떨어져 있으면 각 봉우리 안에서 스코어를 맞추는 것만으로 피셔 발산이 0이 되고, 봉우리 사이의 몫은 아무것도 정하지 않습니다. 떨어져 있지 않고 얇게 이어져 있으면 몫은 정해지지만 그 신호가 위처럼 얇습니다. 작은 걸음의 CD-1이 점수 매칭과 같다고 했으니, 앞 절에서 CD-1이 천 배 작은 기울기를 낸 것도 같은 사정입니다.

## 디노이징 점수 매칭

### 잡음 섞인 분포

빈센트(2011)는 대각합을 피하려고 데이터에 일부러 잡음을 섞었습니다. 데이터 $$x \sim p_{\text{d}}$$ 에 $$\tilde x = x + \sigma \varepsilon$$, $$\varepsilon \sim N(0, I)$$ 를 더하면 $$\tilde x$$ 의 조건부 분포는 $$q(\tilde x \mid x) = N(\tilde x;\, x, \sigma^2 I)$$ 이고 주변분포는

$$q_\sigma(\tilde x) = \int p_{\text{d}}(x)\, q(\tilde x \mid x)\, dx$$

입니다. 데이터 분포를 가우시안으로 흐린 것입니다. 조건부 분포의 스코어는 우리가 섞은 잡음이라 정확히 압니다.

$$\nabla_{\tilde x} \log q(\tilde x \mid x) = -\frac{\tilde x - x}{\sigma^2} = -\frac{\varepsilon}{\sigma}$$

그래서 모형 스코어를 이 값에 회귀시키는 목적함수

$$J_{\text{DSM}}(\theta) = \frac12\, \mathbb{E}_{x \sim p_{\text{d}},\ \tilde x \sim q(\cdot \mid x)}\Big[\big\lVert s_\theta(\tilde x) - \nabla_{\tilde x} \log q(\tilde x \mid x) \big\rVert^2\Big]$$

는 데이터만 있으면 계산됩니다. 미분은 모형을 한 번 돌리는 것 말고는 없습니다. 이것을 **디노이징 점수 매칭**이라 부릅니다. 잡음 섞인 점에서 원래 점 쪽을 가리키는 화살표를 맞히는 것이라, 이름 그대로 잡음을 걷어 내는 법을 배우는 것입니다.

### 등가 증명

정답 화살표 $$-(\tilde x - x)/\sigma^2$$ 는 원래 점 $$x$$ 를 알아야 나옵니다. 같은 $$\tilde x$$ 가 여러 $$x$$ 에서 올 수 있으니 이 목표는 시끄럽습니다. 그런데도 이 회귀가 흐린 분포의 스코어를 배운다는 것이 다음 정리입니다. 비교 대상으로, 흐린 분포에 대한 피셔 발산을 $$J_{\text{ESM}}(\theta) = \tfrac12\, \mathbb{E}_{q_\sigma} \lVert s_\theta(\tilde x) - \nabla \log q_\sigma(\tilde x) \rVert^2$$ 로 적습니다.

정리 3(빈센트). $$\mathbb{E}_{q_\sigma} \lVert s_\theta \rVert^2 < \infty$$ 이고 $$p_{\text{d}}$$ 의 둘째 적률이 유한하면, $$\theta$$ 와 무관한 상수 $$C$$ 가 있어

$$J_{\text{ESM}}(\theta) = J_{\text{DSM}}(\theta) + C$$

이다. 따라서 히베리넨 정리와 합치면, 흐린 분포 $$q_\sigma$$ 위의 원형 점수 매칭과 디노이징 점수 매칭은 상수만큼만 다른 같은 목적함수이다.

증명. 두 목적함수를 각각 풀어 적습니다.

$$
\begin{aligned}
J_{\text{ESM}} &= \tfrac12\, \mathbb{E}_{q_\sigma} \lVert s_\theta \rVert^2 - \mathbb{E}_{q_\sigma}\big[s_\theta \cdot \nabla \log q_\sigma\big] + C_1 \\
J_{\text{DSM}} &= \tfrac12\, \mathbb{E}_{p_{\text{d}}, q} \lVert s_\theta(\tilde x) \rVert^2 - \mathbb{E}_{p_{\text{d}}, q}\big[s_\theta(\tilde x) \cdot \nabla_{\tilde x} \log q(\tilde x \mid x)\big] + C_2
\end{aligned}
$$

여기서 $$C_1 = \tfrac12\, \mathbb{E}_{q_\sigma} \lVert \nabla \log q_\sigma \rVert^2$$, $$C_2 = \tfrac12\, \mathbb{E} \lVert \varepsilon/\sigma \rVert^2 = d/(2\sigma^2)$$ 이고 둘 다 $$\theta$$ 와 무관합니다. $$C_1$$ 이 유한하다는 것은 아래 셋째 걸음의 표현과 조건부 옌센 부등식으로 $$C_1 \le C_2$$ 이기 때문입니다.

첫째 항끼리는 같습니다. $$(x, \tilde x)$$ 를 결합분포에서 뽑고 $$\tilde x$$ 만 보면 그 주변분포가 $$q_\sigma$$ 이니, $$\tilde x$$ 만의 함수 $$\lVert s_\theta(\tilde x) \rVert^2$$ 의 기댓값은 어느 쪽으로 재도 같습니다.

둘째 항끼리도 같다는 것이 증명의 본체입니다. $$q_\sigma \nabla \log q_\sigma = \nabla q_\sigma$$ 이니

$$\mathbb{E}_{q_\sigma}\big[s_\theta \cdot \nabla \log q_\sigma\big] = \int s_\theta(\tilde x) \cdot \nabla_{\tilde x} q_\sigma(\tilde x)\, d\tilde x = \int s_\theta(\tilde x) \cdot \nabla_{\tilde x} \int p_{\text{d}}(x)\, q(\tilde x \mid x)\, dx\, d\tilde x$$

입니다. 안쪽 적분 아래로 미분을 넣습니다. $$\lVert \nabla_{\tilde x} q(\tilde x \mid x) \rVert = q(\tilde x \mid x) \lVert \tilde x - x \rVert/\sigma^2$$ 은 $$x$$ 에 대해 유계인 함수 $$\sup_r r e^{-r^2/2\sigma^2} / ((2\pi\sigma^2)^{d/2}\sigma^2)$$ 로 눌리고 $$p_{\text{d}}$$ 는 확률밀도라, 지배수렴정리가 미분과 적분의 교환을 허락합니다(고급 3번의 조건 그대로입니다). 그러면

$$\nabla_{\tilde x} q_\sigma(\tilde x) = \int p_{\text{d}}(x)\, \nabla_{\tilde x} q(\tilde x \mid x)\, dx = \int p_{\text{d}}(x)\, q(\tilde x \mid x)\, \nabla_{\tilde x} \log q(\tilde x \mid x)\, dx$$

이고, 이것을 위 식에 넣어 두 적분을 한데 모으면

$$\mathbb{E}_{q_\sigma}\big[s_\theta \cdot \nabla \log q_\sigma\big] = \iint p_{\text{d}}(x)\, q(\tilde x \mid x)\, s_\theta(\tilde x) \cdot \nabla_{\tilde x} \log q(\tilde x \mid x)\, dx\, d\tilde x = \mathbb{E}_{p_{\text{d}}, q}\big[s_\theta(\tilde x) \cdot \nabla_{\tilde x} \log q(\tilde x \mid x)\big]$$

입니다. 마지막 적분이 절대수렴한다는 것은 코시–슈바르츠로 $$\mathbb{E}\lVert s_\theta \rVert^2$$ 와 $$\mathbb{E}\lVert \varepsilon \rVert^2/\sigma^2$$ 의 곱의 제곱근 이하라서 나오고, 그래서 두 적분의 순서를 바꾼 것도 정당합니다. 두 목적함수의 항이 하나씩 같으니 $$J_{\text{ESM}} - J_{\text{DSM}} = C_1 - C_2$$ 입니다. 히베리넨 정리를 $$q_\sigma$$ 에 적용하면 $$J_{\text{ESM}}$$ 이 $$q_\sigma$$ 위의 원형 점수 매칭 목적함수와 $$C_1$$ 만큼 다르므로, 세 목적함수가 모두 상수만큼씩만 다릅니다. ∎

증명에서 부분적분이 사라진 자리를 봐 둡니다. 원형 점수 매칭은 모르는 밀도를 미분해야 해서 부분적분으로 미분을 모형 쪽으로 넘겼고, 그 대가가 대각합이었습니다. 디노이징은 모르는 밀도의 미분을 가우시안 핵의 미분으로 바꿨습니다. 가우시안 핵은 아는 함수라 그 미분은 그냥 계산되고, 모형은 미분할 필요가 없습니다.

같은 결론을 회귀의 눈으로 다시 보면 최소점이 바로 나옵니다. 제곱 오차를 최소화하는 함수는 조건부 기댓값이니 $$J_{\text{DSM}}$$ 의 최소점은

$$s^*(\tilde x) = \mathbb{E}\Big[-\frac{\tilde x - x}{\sigma^2} \,\Big|\, \tilde x\Big] = \frac{\mathbb{E}[x \mid \tilde x] - \tilde x}{\sigma^2}$$

이고, 정리 3에 따라 이것이 $$\nabla \log q_\sigma(\tilde x)$$ 와 같습니다. 이 등식을 **트위디 공식**이라 부릅니다. 잡음 섞인 점의 스코어는 「그 점이 어디서 왔을지의 평균」 쪽을 가리키는 화살표입니다. 한 표본이 주는 목표는 제 원래 점을 가리키지만, 평균을 내면 사후 평균을 가리킵니다.

![디노이징 점수 매칭. 수평선 위에 데이터 점 다섯이 있고, 그 위의 주황 점 x̃ = x + σε에서 원래 점 x로 가는 빨간 점선 화살표가 한 표본의 목표 ∇log q(x̃ | x) = −(x̃ − x)/σ²이다. 다른 데이터 점들로 가는 옅은 점선을 거쳐 평균을 낸 파란 실선 화살표가 주변 스코어 ∇log q_σ(x̃) = (E[x | x̃] − x̃)/σ²이다. 아래 왼쪽 상자는 원형 점수 매칭 ½|s(x)|² + ∇·s(x)로 대각합에 역전파 d번이 들고 2차원 예의 해가 Σ̂⁻¹ = [1, −1; −1, 2]이다. 오른쪽 상자는 디노이징 점수 매칭 ½|s(x̃) + (x̃ − x)/σ²|²로 역전파 한 번이고 σ = 0.5의 해가 (Σ + σ²I)⁻¹ = [0.69, −0.55; −0.55, 1.24]이다](/assets/posts/math-adv-energy-based-models-and-stein-dsm.svg)

코드가 상수를 직접 잽니다. 앞 소절의 2차원 가우시안 데이터에 $$\sigma = 0.5$$ 를 섞으면 $$q_\sigma = N(m, \Sigma + \sigma^2 I)$$ 라 $$J_{\text{ESM}}$$ 을 정확한 스코어로 계산할 수 있습니다. $$Q = (\Sigma + \sigma^2 I)^{-1}$$ 로 두면 $$C_1 = \tfrac12 \operatorname{tr} Q = 0.9655$$, $$C_2 = 2/(2 \times 0.25) = 4$$ 이고, 정리는 $$J_{\text{DSM}} - J_{\text{ESM}} = 3.0345$$, $$J_{\text{ISM}} - J_{\text{ESM}} = -0.9655$$ 를 예언합니다. 서로 다른 세 파라미터에서 목적함수 값은 4.7450, 3.3866, 15.4237처럼 크게 다른데, 차는 3.0329, 3.0462, 3.0288과 $$-0.9639$$, $$-0.9667$$, $$-0.9647$$ 로 표본의 흔들림 안에서 일정합니다.

### 잡음의 대가

디노이징 점수 매칭이 배우는 것은 $$p_{\text{d}}$$ 가 아니라 흐린 $$q_\sigma$$ 의 스코어입니다. 가우시안 예에서는 해가 정확히 보입니다. $$q_\sigma$$ 의 공분산이 $$\Sigma + \sigma^2 I$$ 이니 학습된 정밀도 행렬은 $$(\Sigma + \sigma^2 I)^{-1}$$ 이고, 코드가 $$(0.687, -0.551, -0.542, 1.24)$$ 로 닫힌 값 $$(0.690, -0.552, -0.552, 1.241)$$ 에 붙습니다. 원형의 해 $$\Sigma^{-1}$$ 와는 대각 원소가 1 대 0.69, 2 대 1.24로 뚜렷이 다릅니다. 분포를 넓게 본 만큼 정밀도가 줄어든 것입니다.

그러면 $$\sigma$$ 를 줄이면 되느냐 하면, 이번에는 분산이 대가입니다. 회귀 목표 $$\varepsilon/\sigma$$ 의 크기가 $$\sqrt{d}/\sigma$$ 로 커지고, 목표의 대부분은 $$\tilde x$$ 에서 예측할 수 없는 잡음이라 $$C_2 = d/(2\sigma^2)$$ 가 그대로 표본 손실의 바닥에 깔립니다. 위 예에서 쓸모 있는 신호 $$J_{\text{ESM}}$$ 은 0.34인데 손실 값은 3.39였습니다. $$\sigma$$ 를 열 배 줄이면 그 바닥이 백 배 오르고, 기울기의 분산도 함께 오릅니다.

확산 모델이 하나의 $$\sigma$$ 대신 잡음 수준의 사다리를 두는 이유가 이 두 대가의 맞섬입니다. 큰 $$\sigma$$ 에서는 흐린 분포가 공간 전체에 퍼져 봉우리 사이에도 표본이 떨어지고 스코어가 몫을 봅니다. 앞 절의 국소성이 거기서 풀립니다. 작은 $$\sigma$$ 에서는 원래 분포에 가까운 세부를 배웁니다. 중급 61번이 손실의 가중치 $$\sigma^2$$ 를 곱해 모든 수준의 목표를 $$\varepsilon$$ 의 크기로 맞춘다고 했던 것이 바로 이 분산을 고르게 하는 처방이고, 트위디 공식으로 스코어 예측과 잡음 예측과 원본 예측이 서로 옮겨 적힌다는 것이 정리 3의 다른 얼굴입니다.

## 스타인 방법

### 스타인 항등식

넷째 갈래는 학습보다 검정과 표집에 쓰입니다. 고급 20번이 1차원에서 소개한 것을 $$d$$ 차원으로 적습니다. 매끄러운 벡터장 $$f : \mathbb{R}^d \to \mathbb{R}^d$$ 와 스코어 $$s_p = \nabla \log p$$ 에 대해

$$\mathcal{A}_p f(x) = s_p(x)^\top f(x) + \nabla \cdot f(x)$$

로 두면, $$\lVert x \rVert \to \infty$$ 에서 $$p f$$ 가 충분히 빨리 0으로 가는 한

$$\mathbb{E}_{p}\big[\mathcal{A}_p f(X)\big] = 0$$

입니다. 증명은 한 줄입니다. $$p\, \mathcal{A}_p f = \nabla p \cdot f + p\, \nabla \cdot f = \nabla \cdot (p f)$$ 이고, 발산의 적분은 발산 정리로 무한히 먼 경계 위의 유량이라 0입니다. 이것이 **스타인 항등식**이고, $$\mathcal{A}_p$$ 를 스타인 연산자라 부릅니다. 히베리넨 정리의 증명에서 부분적분으로 지운 경계항과 같은 경계항이 여기서도 0이 되는 것이고, 실제로 히베리넨의 교차항 계산은 $$f = s_\theta$$ 에 대한 스타인 항등식을 데이터 분포에 쓴 것입니다.

연산자에 $$p$$ 가 스코어로만 들어간다는 것이 요점입니다. $$Z$$ 를 모르는 에너지 모형에서도 $$s_p = -\nabla E$$ 는 계산되니, $$\mathcal{A}_p f$$ 는 아무 $$f$$ 에 대해서나 계산할 수 있습니다. 그리고 $$p$$ 가 아닌 분포 $$q$$ 에서는 이 평균이 대개 0이 아닙니다. 그러니 「$$q$$ 가 $$p$$ 인가」를 묻는 데 $$p$$ 에서 표본을 뽑을 필요도, $$p$$ 의 기댓값을 계산할 필요도 없습니다.

### 커널 스타인 불일치

시험 함수 $$f$$ 를 RKHS 단위공에서 고르면 상한이 닫힌 꼴로 풀립니다. 고급 20번에서 유도한 대로 재생 성질로 $$\mathcal{A}_p f(x) = \langle f, \xi_p(x, \cdot) \rangle$$, $$\xi_p(x, \cdot) = s_p(x) k(x, \cdot) + \nabla_x k(x, \cdot)$$ 이고, 그래서

$$\mathrm{KSD}(q \,\|\, p) = \sup_{\lVert f \rVert_{\mathcal{H}} \le 1} \mathbb{E}_q\big[\mathcal{A}_p f\big] = \big\lVert \mathbb{E}_{X \sim q}\, \xi_p(X, \cdot) \big\rVert_{\mathcal{H}}$$

입니다. 제곱은 커널 하나로 적히는 이중 기댓값

$$\mathrm{KSD}^2 = \mathbb{E}_{X, X' \sim q}\Big[s_p(X)^\top s_p(X')\, k + s_p(X)^\top \nabla_{X'} k + s_p(X')^\top \nabla_X k + \operatorname{tr}\big(\nabla_X \nabla_{X'}^\top k\big)\Big]$$

이고, 여기서 $$k = k(X, X')$$ 입니다. 이것을 **커널 스타인 불일치**라 부르고, $$q$$ 의 표본만으로 U-통계량을 만들어 적합도 검정에 씁니다. 표본이 하나뿐이고 모형은 스코어만 아는 경우, 곧 에너지 기반 모델이 낸 표본이나 그 모델 자체가 데이터를 맞추는지 확인하는 데 맞는 도구입니다.

장난감에서 재 보면 다시 국소성이 보입니다. 데이터 2,000개와 모형 $$p_b$$ 의 $$\mathrm{KSD}^2$$ 가 정답에 가까운 $$b = 1.3778$$ 에서 0.00034, 몫을 반반으로 둔 $$b = 0$$ 에서 0.00033입니다. 몫이 0.8과 0.5로 다른 두 모형을 이 검정은 가르지 못합니다. KSD의 시험 함수는 스코어를 통해서만 $$p$$ 를 보고, 그 스코어가 봉우리 사이의 얇은 띠에서만 $$b$$ 를 담기 때문입니다. 반면 평균과 분산을 데이터와 똑같이 맞춘 단봉 정규분포 $$N(1.8, 6.76)$$ 에 대해서는 0.11935로 350배 큰 값을 냅니다. 봉우리 안의 모양이 틀린 것은 잘 보고, 봉우리 사이의 몫이 틀린 것은 못 보는 것입니다. 웬리앙과 가나가와(2020)가 점수 기반 방법 전체의 이 맹점을 정리했고, 해법도 디노이징과 같은 방향, 곧 분포를 흐려 봉우리를 이어 주는 쪽입니다.

### SVGD

스타인 연산자는 표집에도 쓰입니다. 리우와 왕(2016)은 입자 무리를 $$p$$ 쪽으로 옮기는 방향을 이 연산자에서 끌어냈습니다. 입자들의 분포가 $$q$$ 이고, 모든 입자를 작은 사상 $$T_\varepsilon(x) = x + \varepsilon \phi(x)$$ 로 옮기면 새 분포는 $$(T_\varepsilon)_\# q$$ 입니다. 그 KL이 $$\varepsilon$$ 에 따라 어떻게 변하는지 계산합니다.

정리 4. 매끄럽고 적분 조건을 만족하는 $$\phi$$ 에 대해

$$\frac{d}{d\varepsilon}\, \mathrm{KL}\big((T_\varepsilon)_\# q \,\big\|\, p\big)\Big|_{\varepsilon = 0} = -\,\mathbb{E}_{q}\big[\mathcal{A}_p \phi\big]$$

이다.

증명. 작은 $$\varepsilon$$ 에서 $$T_\varepsilon$$ 은 가역이고, 변수 변환 공식으로 $$(T_\varepsilon)_\# q$$ 의 밀도는 $$T_\varepsilon(x)$$ 에서 $$q(x)/\lvert \det \nabla T_\varepsilon(x) \rvert$$ 입니다. 그래서

$$\mathrm{KL}\big((T_\varepsilon)_\# q \,\|\, p\big) = \mathbb{E}_{X \sim q}\Big[\log q(X) - \log \big\lvert \det\big(I + \varepsilon \nabla \phi(X)\big) \big\rvert - \log p\big(X + \varepsilon \phi(X)\big)\Big]$$

입니다. 첫 항은 $$\varepsilon$$ 과 무관합니다. 둘째 항은 $$\tfrac{d}{d\varepsilon} \log \det(I + \varepsilon A)\big|_0 = \operatorname{tr} A$$ 라 $$\nabla \cdot \phi$$ 를 주고, 셋째 항은 연쇄법칙으로 $$\nabla \log p \cdot \phi$$ 를 줍니다. 부호를 붙여 더하면 $$-\mathbb{E}_q[s_p^\top \phi + \nabla \cdot \phi]$$ 입니다. ∎

KL을 가장 빨리 줄이는 $$\phi$$ 는 $$\mathbb{E}_q[\mathcal{A}_p \phi]$$ 를 가장 크게 하는 것입니다. 이것을 RKHS 단위공에서 고르면 앞 소절의 계산이 그대로 답을 줍니다. 최적 방향은 $$\mathbb{E}_q \xi_p(X, \cdot)$$ 의 방향, 곧

$$\phi^*(x) = \mathbb{E}_{Y \sim q}\big[k(Y, x)\, s_p(Y) + \nabla_Y k(Y, x)\big]$$

이고, 그때 KL이 줄어드는 속도가 정확히 $$\mathrm{KSD}(q \,\|\, p)$$ 입니다. $$q$$ 를 입자 $$x_1, \dots, x_n$$ 의 경험분포로 바꾸면 갱신이

$$x_i \leftarrow x_i + \varepsilon\, \frac{1}{n} \sum_{j=1}^n \Big[k(x_j, x_i)\, s_p(x_j) + \nabla_{x_j} k(x_j, x_i)\Big]$$

이 됩니다. 이것을 **스타인 변분 경사하강**이라 부르고 줄여서 SVGD라 씁니다. 첫 항은 이웃 입자들의 스코어를 커널로 평균낸 것이라 입자를 확률이 높은 쪽으로 끌어당깁니다. 둘째 항은 가우스 커널에서 $$\nabla_{x_j} k(x_j, x_i) = -2(x_j - x_i)k/h$$ 라 이웃에서 멀어지는 쪽을 가리키고, 입자들을 서로 밀어냅니다. 스코어만 쓰니 $$Z$$ 는 필요 없고, 무작위성이 없는 결정적 갱신입니다.

![SVGD의 끌어당김과 밀어냄. 맨 위에 갱신식 φ(x) = 평균ⱼ[끌어당김 + 밀어냄], 끌어당김 = k(xⱼ, x)∇log p(xⱼ), 밀어냄 = ∇ₓⱼ k(xⱼ, x)가 적혀 있다. 목표 p = ⅓N(−2, 1) + ⅔N(2, 1)의 밀도 곡선을 x ∈ [−6, 6]에 칠해 그렸다. 그 아래 '밀어냄 있음' 줄에는 N(−10, 1)에서 출발한 입자 100개가 3,000걸음 뒤 선 자리가 초록 눈금으로 두 봉우리에 퍼져 있고, '밀어냄 없음' 줄에는 100개가 x = −2.00 한 점에 겹친 빨간 굵은 눈금 하나뿐이다. 아래에 밀어냄 있음의 오른쪽 몫 0.65, 평균 0.636, 분산 4.571과 목표의 오른쪽 몫 0.67, 평균 0.667, 분산 4.556이 적혀 있다](/assets/posts/math-adv-energy-based-models-and-stein-svgd.svg)

코드는 목표 $$\tfrac13 N(-2, 1) + \tfrac23 N(2, 1)$$ 에 입자 100개를 $$N(-10, 1)$$ 에서 출발시켜 3,000걸음 돌립니다. 대역폭은 쌍별 거리 제곱의 중앙값을 $$\log(n + 1)$$ 로 나눈 값입니다. 밀어냄이 있으면 오른쪽 봉우리의 몫이 0.65, 평균 0.6363, 분산 4.5706으로 목표의 0.67, 0.6667, 4.5556에 붙습니다. 밀어냄 항을 빼면 100개가 전부 $$x = -1.9973$$ 한 점에 모입니다. 끌어당김만 남은 갱신은 커널로 흐린 경사상승이라, 먼저 닿은 왼쪽 봉우리의 꼭대기로 다 같이 올라가 버립니다. 입자 하나짜리 SVGD도 같은 이유로 $$\nabla_x k(x, x) = 0$$ 이라 로그 밀도의 경사상승, 곧 최대사후추정이 됩니다. 분포를 그리는 일은 전부 밀어냄 항이 맡습니다.

### 바서슈타인 경사흐름의 커널 근사

밀어냄 항이 무엇인지는 지난 글의 경사흐름과 맞대면 드러납니다. KL을 바서슈타인 거리로 내려가는 흐름의 속도장은 $$v_q(x) = \nabla \log p(x) - \nabla \log q(x)$$ 였습니다. 한편 SVGD 방향의 둘째 항을 부분적분하면, 경계항이 사라지는 한

$$\mathbb{E}_{Y \sim q}\big[\nabla_Y k(Y, x)\big] = \int q(y)\, \nabla_y k(y, x)\, dy = -\int k(y, x)\, \nabla q(y)\, dy = -\,\mathbb{E}_{Y \sim q}\big[k(Y, x)\, \nabla \log q(Y)\big]$$

이라

$$\phi^*(x) = \mathbb{E}_{Y \sim q}\Big[k(Y, x)\, \big(\nabla \log p(Y) - \nabla \log q(Y)\big)\Big] = \big(\mathcal{K}_q v_q\big)(x)$$

입니다. $$\mathcal{K}_q$$ 는 함수 $$g$$ 를 $$\int k(y, \cdot)\, g(y)\, q(y)\, dy$$ 로 보내는 적분 연산자입니다. SVGD는 바서슈타인 경사흐름의 속도장을 커널로 흐린 것으로 입자를 미는 방법입니다. 흐리지 않은 흐름은 $$\nabla \log q$$ 가 필요한데, 입자의 경험분포에는 밀도가 없어 그 항을 계산할 수 없습니다. 커널로 흐리면 부분적분이 그 항을 커널의 미분 $$\nabla k$$ 로 바꿔 주고, 커널의 미분은 입자 위치만으로 계산됩니다. 밀어냄 항은 엔트로피의 힘, 곧 $$-\nabla \log q$$ 를 커널로 흐린 것입니다.

이 그림에서 SVGD는 바서슈타인 거리 대신 커널이 정하는 다른 계량을 쓴 경사흐름이기도 합니다(리우, 2017; 덩컨 등, 2019). 속도장의 크기를 $$L^2(q)$$ 가 아니라 RKHS 노름으로 재면 가장 가파른 내리막이 정확히 $$\mathcal{K}_q v_q$$ 가 되고, 그 흐름의 소산률이 KSD의 제곱입니다. 고급 32번에서 KL이 상대 피셔 정보만큼 줄었던 것의 커널판입니다. 커널이 디랙 델타로 좁아지는 극한에서는 $$\mathcal{K}_q v_q \to q\, v_q$$ 라, 점마다 밀도 $$q(x)$$ 를 곱한 만큼 시간이 느려진 원래의 흐름이 나옵니다. 지난 글의 평균장 극한이 입자 수를 무한대로 보낸 쪽이라면 SVGD의 커널은 그 사이를 유한한 입자로 메우는 다리입니다. 그리고 SVGD도 스코어로만 목표를 보니 점수 기반 방법의 맹점을 물려받습니다. 위 실험은 1차원에서 입자가 왼쪽 봉우리를 지나 오른쪽까지 밀려 가는 길에 놓였기 때문에 몫이 맞았고, 고차원에서는 밀어냄 항의 커널이 약해져 입자가 한 봉우리로 무너지는 일이 알려져 있습니다.

## 다시 DPO로

### 코드로 확인하기

장면의 셈, 대조 발산의 기울기와 고정점, NCE, 원형과 디노이징 점수 매칭의 등가, 커널 스타인 불일치, SVGD를 한 번에 돌립니다. numpy만 씁니다.

```python
import numpy as np
rng = np.random.default_rng(0)

# 1) 장면: 응답 100토큰, 어휘 128,256 — 분배함수가 더해야 하는 항의 수
print("Z(x)의 항 수 ≈ 10^%.1f" % (100 * np.log10(128256)))

# 2) 봉우리 둘 EBM: E_b(x) = x²/2 − log cosh(3x + b/2). 데이터는 0.8·N(3,1) + 0.2·N(−3,1)
a, n = 3.0, 20000
X = np.where(rng.random(n) < 0.8, rng.normal(a, 1, n), rng.normal(-a, 1, n))
E   = lambda x, b: x**2 / 2 - np.log(np.cosh(a * x + b / 2))
dE  = lambda x, b: x - a * np.tanh(a * x + b / 2)          # ∇_x E = −스코어
dbE = lambda x, b: -0.5 * np.tanh(a * x + b / 2)           # ∂_b E
b = 0.0
for _ in range(200):                                       # 최대우도: E_data tanh(3x+b/2) = tanh(b/2)
    b += np.tanh(a * X + b / 2).mean() - np.tanh(b / 2)
b_mle = b
print(f"최대우도 b = {b_mle:.4f}, +봉우리 몫 {1 / (1 + np.exp(-b_mle)):.4f}")

def mala(x, b, h, k=1):
    for _ in range(k):
        y = x - h * dE(x, b) + np.sqrt(2 * h) * rng.normal(size=x.shape)
        lq = lambda u, v: -(u - v + h * dE(v, b))**2 / (4 * h)
        ok = np.log(rng.random(x.shape)) < E(x, b) - E(y, b) + lq(x, y) - lq(y, x)
        x = np.where(ok, y, x)
    return x
for bb in [0.0, 1.0, b_mle]:
    cd = np.mean([dbE(mala(X, bb, 0.1), bb).mean() - dbE(X, bb).mean() for _ in range(20)])
    ml = 0.5 * (np.tanh(a * X + bb / 2).mean() - np.tanh(bb / 2))
    print(f"b={bb:.4f}: CD-1 기울기 {cd:+.5f}   최대우도 기울기 {ml:+.5f}")

# 3) CD의 고정점: 가우시안 EBM E = νx²/2, 데이터 N(0,1), 한 걸음 h = 0.2
Xg = rng.normal(0, 1, 200000)
for name in ["ULA", "MALA"]:
    nu = 1.0
    for _ in range(3000):
        x = Xg + 0.0
        y = x - 0.2 * nu * x + np.sqrt(0.4) * rng.normal(size=x.shape)
        if name == "MALA":
            lq = lambda u, v: -(u - v + 0.2 * nu * v)**2 / 0.8
            ok = np.log(rng.random(x.shape)) < nu * (x**2 - y**2) / 2 + lq(x, y) - lq(y, x)
            y = np.where(ok, y, x)
        nu += 0.5 * ((y**2).mean() - (Xg**2).mean()) / 2        # −E_data[∂_ν E] + E_음[∂_ν E]
    print(f"CD-1({name}) 고정점 ν = {nu:.4f} → 모형 분산 {1 / nu:.4f} (데이터 분산 1)")

# 4) NCE: log p_m(x) = −λx²/2 + λμx + k 에서 k 까지 파라미터로 둔다. 데이터 N(1, 0.5²)
F = lambda x: np.c_[-x**2 / 2, x, np.ones_like(x)]             # w = (λ, λμ, k)
def nce(Xd, Xn, qlog, w):
    A, B, ld, ln = F(Xd), F(Xn), qlog(Xd), qlog(Xn)
    for _ in range(100):                                       # 로지스틱 회귀를 뉴턴법으로
        pd = 1 / (1 + np.exp(-(A @ w - ld)))                   # 데이터라고 볼 확률
        pn = 1 / (1 + np.exp(-(B @ w - ln)))
        grad = A.T @ (1 - pd) - B.T @ pn
        H = (A * (pd * (1 - pd))[:, None]).T @ A + (B * (pn * (1 - pn))[:, None]).T @ B
        w = w + np.linalg.solve(H, grad)
    lam, mu = w[0], w[1] / w[0]
    return lam, mu, w[2] + lam * mu**2 / 2                    # c = k + λμ²/2 = −log Z 의 추정
Xd = rng.normal(1, 0.5, 10000)
print("참값 λ=4, μ=1, −log Z =", round(0.5 * np.log(4 / (2 * np.pi)), 4))
for m, s in [(0, 2.0), (3, 0.5)]:
    qlog = lambda x: -(x - m)**2 / (2 * s**2) - np.log(s * np.sqrt(2 * np.pi))
    runs = np.array([nce(Xd if r == 0 else rng.normal(1, 0.5, 10000), rng.normal(m, s, 10000),
                         qlog, np.array([1 / s**2, m / s**2, qlog(0.0)])) for r in range(20)])
    print(f"잡음 N({m},{s}²): 평균 λ={runs[:,0].mean():.4f} μ={runs[:,1].mean():.4f} "
          f"c={runs[:,2].mean():.4f}  표준편차 λ {runs[:,0].std():.4f} c {runs[:,2].std():.4f}")

# 5) 점수 매칭: 2차원 가우시안 EBM E = ½(x−μ)ᵀP(x−μ), 스코어 −P(x−μ), 발산 −tr P
m0, S = np.array([1., -1.]), np.array([[2., 1.], [1., 1.]])
Xs = rng.multivariate_normal(m0, S, 400000)
def ism(P, mu, x):   # J = E[½|s|² + ∇·s]
    return np.mean(0.5 * np.sum(((x - mu) @ P)**2, 1)) - np.trace(P)
C = np.cov(Xs.T, bias=True)
print("원형 점수 매칭의 해 P = Σ̂⁻¹:", np.linalg.inv(C).round(3).ravel(),
      "  참 Σ⁻¹:", np.linalg.inv(S).round(3).ravel())
sig = 0.5
Z = rng.normal(size=Xs.shape); Xt = Xs + sig * Z                   # x̃ = x + σε
def dsm(P, mu):      # E|s(x̃) + (x̃ − x)/σ²|²  (½ 붙여 같은 눈금으로)
    return np.mean(0.5 * np.sum((-(Xt - mu) @ P + Z / sig)**2, 1))
def esm(P, mu):      # E_qσ ½|s − ∇log qσ|², qσ = N(m0, S + σ²I) 를 알고 있으므로 직접
    Q = np.linalg.inv(S + sig**2 * np.eye(2))
    return np.mean(0.5 * np.sum((-(Xt - mu) @ P + (Xt - m0) @ Q)**2, 1))
for P, mu in [(np.eye(2), np.zeros(2)), (np.linalg.inv(S), m0),
              (np.array([[3., 0.], [0., 0.5]]), np.array([2., 0.]))]:
    print(f"DSM {dsm(P, mu):8.4f}  ESM {esm(P, mu):8.4f}  ISM(x̃) {ism(P, mu, Xt):8.4f}"
          f"  | DSM−ESM {dsm(P, mu) - esm(P, mu):.4f}  ISM−ESM {ism(P, mu, Xt) - esm(P, mu):.4f}")
# DSM 의 최소해: 최소제곱 (x̃ − μ)P ≈ ε/σ
D = Xt - Xt.mean(0)
Pd = np.linalg.lstsq(D, Z / sig, rcond=None)[0]
print("DSM 의 해:", Pd.round(3).ravel(), "  (Σ+σ²I)⁻¹:", np.linalg.inv(S + sig**2 * np.eye(2)).round(3).ravel())

# 6) 봉우리 몫에 대한 눈: 점수 매칭 J(b) 와 음의 로그우도, 그리고 KSD
sc  = lambda x, b: -x + a * np.tanh(a * x + b / 2)               # 스코어 −∇E
dsc = lambda x, b: -1 + a**2 * (1 - np.tanh(a * x + b / 2)**2)   # 스코어의 도함수 = −E''
logZ = lambda b: 0.5 * np.log(2 * np.pi) + a**2 / 2 + np.log(np.cosh(b / 2))
for bb in [0.0, b_mle]:
    J = np.mean(0.5 * sc(X, bb)**2 + dsc(X, bb))
    nll = np.mean(E(X, bb)) + logZ(bb)
    print(f"b={bb:.4f}: 점수 매칭 J {J:.5f}   음의 로그우도 {nll:.5f}")
def ksd2(x, s, h=1.0):  # 가우스 커널 U-통계량, 1차원
    d = x[:, None] - x[None, :]; k = np.exp(-d**2 / (2 * h**2))
    u = (s[:, None] * s[None, :] * k + s[:, None] * (d / h**2) * k
         - s[None, :] * (d / h**2) * k + (1 / h**2 - d**2 / h**4) * k)
    np.fill_diagonal(u, 0); return u.sum() / (len(x) * (len(x) - 1))
xs = X[:2000]
for bb in [0.0, b_mle]:
    print(f"KSD²(데이터 ‖ p_b), b={bb:.4f}: {ksd2(xs, sc(xs, bb)):.5f}")
print("KSD²(데이터 ‖ 평균·분산이 같은 단봉 N(1.8, 6.76)):", round(ksd2(xs, -(xs - 1.8) / 6.76), 5))

# 7) SVGD: 목표 ⅓N(−2,1) + ⅔N(2,1), 입자 100개를 N(−10,1)에서 출발
def score_mix(x):
    w1, w2 = np.exp(-(x + 2)**2 / 2) / 3, 2 * np.exp(-(x - 2)**2 / 2) / 3
    return (w1 * (-(x + 2)) + w2 * (-(x - 2))) / (w1 + w2)
def svgd(x, steps, eps, repulse=True):
    for _ in range(steps):
        d = x[:, None] - x[None, :]                          # d[j, i] = x_j − x_i
        h = np.median(d**2) / np.log(len(x) + 1)             # 중앙값 대역폭
        k = np.exp(-d**2 / h)
        phi = (k * score_mix(x)[:, None]).mean(0)            # 끌어당김: Σ_j k(x_j,x_i) s(x_j)
        if repulse:
            phi += (-2 * d / h * k).mean(0)                  # 밀어냄:  Σ_j ∇_{x_j} k(x_j,x_i)
        x = x + eps * phi
    return x
x0 = rng.normal(-10, 1, 100)
for rep in [True, False]:
    xf = svgd(x0.copy(), 3000, 0.5, rep)
    print(f"밀어냄 {'있음' if rep else '없음'}: 오른쪽 몫 {np.mean(xf > 0):.2f}  평균 {xf.mean():.4f}"
          f"  분산 {xf.var():.4f}  고유한 위치 {len(np.unique(xf.round(3)))}")
print("목표: 오른쪽 몫 0.67  평균 0.6667  분산", round(5 - (2/3)**2, 4))
```

```text
Z(x)의 항 수 ≈ 10^510.8
최대우도 b = 1.3778, +봉우리 몫 0.7986
b=0.0000: CD-1 기울기 +0.00029   최대우도 기울기 +0.29740
b=1.0000: CD-1 기울기 +0.00004   최대우도 기울기 +0.06726
b=1.3778: CD-1 기울기 +0.00001   최대우도 기울기 +0.00000
CD-1(ULA) 고정점 ν = 1.1278 → 모형 분산 0.8867 (데이터 분산 1)
CD-1(MALA) 고정점 ν = 0.9975 → 모형 분산 1.0025 (데이터 분산 1)
참값 λ=4, μ=1, −log Z = -0.2258
잡음 N(0,2.0²): 평균 λ=3.9967 μ=0.9968 c=-0.2294  표준편차 λ 0.0834 c 0.0195
잡음 N(3,0.5²): 평균 λ=4.0993 μ=0.9955 c=-0.2222  표준편차 λ 0.7608 c 0.4121
원형 점수 매칭의 해 P = Σ̂⁻¹: [ 0.998 -0.995 -0.995  1.994]   참 Σ⁻¹: [ 1. -1. -1.  2.]
DSM   4.7450  ESM   1.7120  ISM(x̃)   0.7481  | DSM−ESM 3.0329  ISM−ESM -0.9639
DSM   3.3866  ESM   0.3404  ISM(x̃)  -0.6263  | DSM−ESM 3.0462  ISM−ESM -0.9667
DSM  15.4237  ESM  12.3949  ISM(x̃)  11.4302  | DSM−ESM 3.0288  ISM−ESM -0.9647
DSM 의 해: [ 0.687 -0.551 -0.542  1.24 ]   (Σ+σ²I)⁻¹: [ 0.69  -0.552 -0.552  1.241]
b=0.0000: 점수 매칭 J -0.47588   음의 로그우도 2.11433
b=1.3778: 점수 매칭 J -0.47820   음의 로그우도 1.92430
KSD²(데이터 ‖ p_b), b=0.0000: 0.00033
KSD²(데이터 ‖ p_b), b=1.3778: 0.00034
KSD²(데이터 ‖ 평균·분산이 같은 단봉 N(1.8, 6.76)): 0.11935
밀어냄 있음: 오른쪽 몫 0.65  평균 0.6363  분산 4.5706  고유한 위치 99
밀어냄 없음: 오른쪽 몫 0.00  평균 -1.9973  분산 0.0000  고유한 위치 1
목표: 오른쪽 몫 0.67  평균 0.6667  분산 4.5556
```

읽을 것은 다섯입니다. 첫째, 봉우리 둘 모형에서 최대우도는 몫 0.7986을 찾는데, 작은 걸음의 CD-1이 내는 기울기는 최대우도의 천분의 일이라 몫을 옮길 힘이 없습니다. 둘째, 같은 CD-1이 ULA 핵에서는 분산 0.8867의 모형에 멈춰 닫힌 식 0.8873을 따르고, MALA 핵에서는 1.0025로 데이터의 분산에 닿습니다. 셋째, NCE는 적분 한 번 없이 $$-\log Z = -0.2258$$ 을 $$-0.2294$$ 로 맞히되, 잡음이 데이터 옆으로 비켜서면 같은 표본 수에서 $$c$$ 의 표준편차가 21배가 됩니다. 넷째, 세 파라미터에서 디노이징과 정확한 점수 매칭의 차가 3.03 근처, 원형과 정확한 쪽의 차가 $$-0.96$$ 근처로 머물러 정리 3의 상수 3.0345와 $$-0.9655$$ 를 따르고, 디노이징의 해는 $$\Sigma^{-1}$$ 이 아니라 $$(\Sigma + \sigma^2 I)^{-1}$$ 입니다. 다섯째, 점수 매칭과 KSD는 봉우리 몫을 0.8에서 0.5로 바꾼 모형을 거의 구별하지 못하는데, SVGD는 밀어냄 항 덕분에 몫 0.65로 목표 0.67을 따라가고 밀어냄이 없으면 100개 입자가 한 점에 무너집니다.

### 연습

1. $$E_b(x) = \tfrac{x^2}{2} - \log\cosh(2x + \tfrac{b}{2})$$ 에서 $$b = 1$$ 일 때 분배함수 $$Z$$ 와 오른쪽 봉우리의 몫을 구하세요.

   답. 본문과 같은 계산으로 $$Z = \sqrt{2\pi}\, e^{2^2/2} \cosh(1/2) = 2.5066 \times 7.3891 \times 1.1276 = 20.885$$ 이고, 분포는 $$\sigma(1) N(2, 1) + \sigma(-1) N(-2, 1)$$ 이라 오른쪽 몫이 $$\sigma(1) = 0.7311$$ 입니다.
2. 분산 $$s^2 = 2$$ 인 데이터에 에너지 $$\nu x^2/2$$ 를 ULA 핵($$h = 0.5$$)의 CD로 맞추면 모형 분산 $$1/\nu$$ 는 어디에 멈추나요. 그 모형을 같은 ULA로 돌린 연쇄의 정상 분산도 구해 확인하세요.

   답. $$v = (s^2 + \sqrt{s^4 - 2hs^2})/2 = (2 + \sqrt{2})/2 = 1.7071$$ 입니다. 정상 분산은 $$v/(1 - h/(2v)) = 1.7071/(1 - 0.5/3.4142) = 1.7071/0.85355 = 2$$ 로 데이터 분산과 같습니다.
3. 1차원 에너지 $$E_\theta(x) = \theta x^2/2$$ 를 표본 $$-1, 0, 2$$ 에 원형 점수 매칭으로 맞추세요. 목적함수 $$J(\theta)$$ 를 쓰고 최소점을 구하세요.

   답. 스코어가 $$-\theta x$$, 그 도함수가 $$-\theta$$ 라 $$J(\theta) = \tfrac12 \theta^2 \cdot \overline{x^2} - \theta$$ 이고 $$\overline{x^2} = (1 + 0 + 4)/3 = 5/3$$ 입니다. $$J'(\theta) = \tfrac53 \theta - 1 = 0$$ 에서 $$\theta = 0.6$$ 이고, 평균을 0으로 고정한 최대우도의 정밀도 $$1/\overline{x^2}$$ 와 같습니다.
4. 3차원에서 $$E(x) = \lVert x \rVert^4/4$$ 일 때 $$\operatorname{tr}\nabla^2 E$$ 를 $$\lVert x \rVert$$ 로 적고, $$x = (1, 1, 0)$$ 에서 원형 점수 매칭의 피적분함수 $$\tfrac12 \lVert \nabla E \rVert^2 - \operatorname{tr}\nabla^2 E$$ 의 값을 구하세요.

   답. $$\nabla E = \lVert x \rVert^2 x$$, $$\nabla^2 E = \lVert x \rVert^2 I + 2 x x^\top$$ 이라 대각합이 $$(d + 2)\lVert x \rVert^2 = 5\lVert x \rVert^2$$ 입니다. $$\lVert x \rVert^2 = 2$$ 에서 $$\tfrac12 \lVert x \rVert^6 - 5 \lVert x \rVert^2 = 4 - 10 = -6$$ 입니다.
5. NCE에서 어느 점의 데이터 밀도가 0.3, 잡음 밀도가 0.1입니다. 그 점에서 최적 로짓과 분류기가 매기는 「데이터일 확률」을 구하세요. 모형의 $$c$$ 가 정답보다 0.5 크면 그 점의 로짓과 확률은 어떻게 되나요.

   답. 최적 로짓은 $$\log(0.3/0.1) = \log 3 = 1.0986$$ 이고 확률은 $$0.3/(0.3 + 0.1) = 0.75$$ 입니다. $$c$$ 가 0.5 크면 로짓이 1.5986, 확률이 $$\sigma(1.5986) = 0.832$$ 로 데이터를 과신하고, 잡음 표본에도 같은 방향으로 틀려 목적함수가 줄어듭니다.
6. 1차원 데이터 $$N(0, 1)$$ 에 $$\sigma = 0.5$$ 의 잡음을 섞습니다. $$J_{\text{DSM}} - J_{\text{ESM}}$$ 의 상수와 디노이징 점수 매칭의 최소점 $$s^*(\tilde x)$$ 를 구하세요.

   답. $$q_\sigma = N(0, 1.25)$$ 라 $$C_1 = \tfrac12 \mathbb{E}[(\tilde x/1.25)^2] = \tfrac12 \cdot \tfrac{1}{1.25} = 0.4$$, $$C_2 = 1/(2 \times 0.25) = 2$$ 이고 차는 $$C_2 - C_1 = 1.6$$ 입니다. 최소점은 $$\nabla \log q_\sigma(\tilde x) = -\tilde x/1.25 = -0.8\tilde x$$ 입니다.
7. 데이터가 $$+1$$ 과 $$-1$$ 에 반씩 놓인 이산 분포이고 $$\sigma = 1$$ 입니다. $$\tilde x = 0.5$$ 에서 사후 평균 $$\mathbb{E}[x \mid \tilde x]$$ 와 흐린 분포의 스코어를 트위디 공식으로 구하세요.

   답. 사후 가중치는 $$e^{-(0.5 - 1)^2/2}$$ 와 $$e^{-(0.5 + 1)^2/2}$$ 에 비례해 $$+1$$ 쪽이 $$1/(1 + e^{-1}) = 0.7311$$ 입니다. 사후 평균은 $$0.7311 - 0.2689 = 0.4621$$, 곧 $$\tanh(0.5)$$ 이고, 스코어는 $$(0.4621 - 0.5)/1 = -0.0379$$ 입니다.
8. $$p = N(0, 1)$$, $$f(x) = x^3$$ 에 대해 $$\mathbb{E}_p[\mathcal{A}_p f]$$ 가 0임을 확인하고, 같은 값을 $$q = N(0, 2)$$ 아래에서 계산하세요.

   답. $$\mathcal{A}_p f = -x \cdot x^3 + 3x^2 = -x^4 + 3x^2$$ 입니다. $$N(0, 1)$$ 에서 $$-3 + 3 = 0$$ 이고, 분산 2인 $$N(0, 2)$$ 에서는 $$\mathbb{E}x^4 = 3 \cdot 2^2 = 12$$, $$\mathbb{E}x^2 = 2$$ 라 $$-12 + 6 = -6$$ 입니다.
9. 입자가 하나뿐인 SVGD는 무엇이 되나요. 목표 $$N(2, 1)$$, 걸음 $$\varepsilon = 0.5$$, 입자가 $$-1$$ 에 있을 때 한 걸음 뒤의 위치를 구하세요.

   답. 밀어냄 항이 $$\nabla_x k(x, x) = 0$$ 이고 $$k(x, x) = 1$$ 이라 갱신이 $$x \leftarrow x + \varepsilon\, \nabla \log p(x)$$, 곧 로그 밀도의 경사상승입니다. $$\nabla \log p(-1) = -(-1 - 2) = 3$$ 이라 $$-1 + 0.5 \times 3 = 0.5$$ 입니다.
10. $$q = N(0, \tau^2)$$, $$p = N(0, 1)$$ 이고 입자를 $$T_\varepsilon(x) = x + \varepsilon x$$ 로 늘립니다. 정리 4로 $$\tfrac{d}{d\varepsilon}\mathrm{KL}$$ 을 구하고, $$\mathrm{KL}(N(0, \tau^2(1 + \varepsilon)^2) \,\|\, N(0, 1))$$ 의 닫힌 식을 미분한 값과 견주세요. $$\tau^2 = 2$$ 이면 늘리는 것과 줄이는 것 가운데 어느 쪽이 KL을 줄이나요.

    답. $$\phi(x) = x$$ 라 $$\mathcal{A}_p\phi = -x^2 + 1$$ 이고 $$-\mathbb{E}_q[\mathcal{A}_p\phi] = \tau^2 - 1$$ 입니다. 닫힌 식 $$\tfrac12\big(\tau^2(1 + \varepsilon)^2 - 1 - \log(\tau^2(1 + \varepsilon)^2)\big)$$ 을 $$\varepsilon = 0$$ 에서 미분해도 $$\tfrac12(2\tau^2 - 2) = \tau^2 - 1$$ 입니다. $$\tau^2 = 2$$ 이면 도함수가 $$+1$$ 이라 늘리면 KL이 커지고, 줄이는 쪽($$\varepsilon < 0$$)이 KL을 줄입니다.

첫머리의 네 질문으로 돌아갑니다. 둘을 견주어 $$Z$$ 를 지우는 수법이 통하는 것은 두 후보가 같은 정규화 상수를 공유할 때이고, DPO의 두 응답은 같은 프롬프트 $$x$$ 를 공유하니 $$\log Z(x)$$ 가 브래들리–테리 로짓의 차에서 정확히 지워집니다. 짝이 없는 연속 공간에서는 NCE가 우리가 고른 잡음을 짝으로 세우고 $$\log Z$$ 를 파라미터 $$c$$ 로 두는데, 정리 1에 따라 분류를 가장 잘하는 자리에서 $$c$$ 가 저절로 $$-\log Z$$ 가 됩니다. 언어 모델 쪽에서는 잔차 EBM이 바로 이 방법으로 사람이 쓴 문장과 언어 모델의 문장을 가릅니다. 표본은 에너지의 기울기만 쓰는 랑주뱅 연쇄로 뽑고, 에너지 값까지 가진 EBM은 MALA 보정으로 이산화 편향을 지울 수 있어 CD의 고정점이 분산 0.8867에서 1로 돌아왔습니다. DPO가 처음부터 정책을 정규화된 자기회귀 모델로 두는 것은 이 표집 문제를 통째로 피하는 선택이기도 합니다. 뽑은 표본을 $$Z$$ 없이 확인하는 것은 스타인 연산자이고, 커널 스타인 불일치가 스코어만으로 적합도를 재며 SVGD는 같은 연산자로 바서슈타인 경사흐름을 커널로 흐려 입자를 옮깁니다. 대가는 갈래마다 다릅니다. CD는 버린 항 때문에 고정점이 휘고, NCE는 잡음이 데이터에서 멀수록 분산을 치르며, 점수 매칭과 스타인 방법은 미분에 기대는 탓에 국소적이라 봉우리 사이의 몫을 못 보고, 디노이징은 그 맹점과 대각합을 흐린 분포를 배우는 값으로 바꿉니다. 이 글의 방법들은 모두 정규화 상수를 아예 모른 채 지나갔는데, 잠재변수 모형에서는 그 상수가 증거 $$\log p(x)$$ 로 다시 나타나고, 그것을 하한으로 누르는 것이 변분추론입니다. 그 하한이 얼마나 조여질 수 있는지를 다음 편 고급 38번 [변분추론의 이론: 하한을 얼마나 조일 수 있는가](/articles/math-adv-variational-inference-theory)에서 봅니다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [바서슈타인 경사흐름과 평균장 극한: 확산·학습·흐름 매칭이 한 정리 아래 모인다](/articles/math-adv-wasserstein-gradient-flow-and-mean-field)

**다음 글:** [변분추론의 이론: 하한을 얼마나 조일 수 있는가](/articles/math-adv-variational-inference-theory)
