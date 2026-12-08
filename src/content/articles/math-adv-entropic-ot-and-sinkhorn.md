---
title: "엔트로피 정규화와 Sinkhorn: 미분 가능한 매칭"
description: "최적수송에 엔트로피를 더하면 해가 diag(u)K diag(v) 꼴로 나오고, 행과 열을 번갈아 맞추는 Sinkhorn 반복이 힐베르트 사영 거리에서 축약사상이 되어 수렴한다는 것을 끝까지 증명합니다. 엔트로피 편향과 Sinkhorn 발산, 로그 영역 구현, 언롤링과 암묵 미분까지 이어 균형 잡힌 MoE 라우팅을 읽습니다."
author: "PALDYN Team"
pubDate: "2026-12-08"
category: "math-for-ai"
level: "고급"
tags: ["고급", "최적수송", "엔트로피 정규화", "Sinkhorn", "대각 스케일링", "힐베르트 사영 거리", "버코프 축약 계수", "Sinkhorn 발산", "로그 영역", "암묵 미분", "SwAV", "MoE 라우팅"]
featured: false
draft: false
---

토큰 1,024개를 전문가 여덟 명에게 나누는 라우터를 하나 돌려 봅니다. 전문가마다 받을 수 있는 자리는 $$1024 / 8 = 128$$ 개이고, 넘친 토큰은 그 층을 건너뜁니다. 토큰과 전문가의 짝마다 점수가 있고(여기서는 정규화한 토큰 벡터와 전문가 벡터의 코사인), 토큰들이 0번 전문가 쪽으로 쏠려 있습니다. 토큰마다 점수가 가장 큰 전문가를 고르면 부하가 $$(481, 71, 50, 111, 61, 69, 74, 107)$$ 이 되어 0번 하나에서만 353개가 넘칩니다. 그래서 SwAV가 프로토타입에 배치를 고르게 나눌 때 쓴 처방을 그대로 가져옵니다. 점수 행렬 $$S$$ 를 $$e^{S/\varepsilon}$$ 으로 바꾸고($$\varepsilon = 0.05$$), 행의 합과 열의 합을 번갈아 맞춘 뒤 행마다 가장 큰 칸으로 보냅니다. 세 번 번갈아 맞추면 넘침이 118개로, 열 번이면 15개로 줄고, 대신 고른 짝의 평균 점수는 0.4216에서 0.3629로 내려갑니다. 그런데 같은 계산을 float32로 하면서 $$\varepsilon$$ 을 0.008로 줄였더니 결과가 통째로 NaN이 됩니다. 질문이 넷입니다. 지수를 씌워 번갈아 나누는 이 절차는 무슨 문제를 푸는가. 왜 수렴하고, 몇 번이면 되는가. $$\varepsilon$$ 은 무엇을 사고파는 손잡이이며 작게 하면 왜 수가 깨지는가. 그리고 이 절차를 손실 안에 넣으면 기울기가 그 안을 지나가는가.

![전문가 여덟 명의 부하를 세 패널로 그린 막대그림. 정원 128을 초록 점선으로 긋고 넘친 전문가를 빨간 막대로 칠했다. 왼쪽 argmax는 481, 71, 50, 111, 61, 69, 74, 107로 넘침 353, 가운데 Sinkhorn 3회는 238, 107, 102, 131, 97, 116, 100, 133으로 넘침 118, 오른쪽 Sinkhorn 10회는 133, 127, 130, 130, 122, 134, 122, 126으로 넘침 15다](/assets/posts/math-adv-entropic-ot-and-sinkhorn-routing-loads.svg)

[지난 글](/articles/math-adv-optimal-transport-duality-and-brenier)은 질량을 옮기는 가장 싼 방법을 수송 계획 위의 선형계획으로 세우고, 그 쌍대가 c-변환으로 닫히며 2차 비용에서는 최적 사상이 볼록함수의 그래디언트라는 것까지 갔습니다. 끝에서 짚은 약점이 셋이었습니다. 해가 꼭짓점에 붙은 희소한 계획이라 비용이 조금 바뀌면 뚝 끊겨 움직이고, 그래서 비용에 대한 미분이 쓸모가 없으며, 푸는 값이 표본 수의 세제곱으로 자랍니다. 이 글은 목적식에 엔트로피를 조금 더해 셋을 한꺼번에 고칩니다. 도구는 고급 1번 [거리공간·노름공간·축약사상](/articles/math-adv-metric-normed-and-fixed-points)의 바나흐 고정점 정리, 고급 12번 [르장드르–펜첼 변환과 쌍대성](/articles/math-adv-fenchel-and-lagrangian-duality)의 라그랑주 쌍대, 고급 13번 [근접 연산자와 거울 하강](/articles/math-adv-proximal-and-mirror-descent)의 브레그만 발산이고, 중급 64번 [흐름 매칭과 최적수송](/articles/math-flow-matching-and-optimal-transport)이 미니배치 짝짓기에서 이름만 꺼낸 Sinkhorn을 여기서 증명과 함께 엽니다.

## 엔트로피 정규화

### 정규화된 문제

지난 글의 이산 설정을 그대로 씁니다. 출발지 $$n$$ 곳의 질량 $$a \in \mathbb{R}^n_{>0}$$, 도착지 $$m$$ 곳의 질량 $$b \in \mathbb{R}^m_{>0}$$ 이 있고 둘 다 합이 1입니다. 수송 계획은 행의 합이 $$a$$, 열의 합이 $$b$$ 인 음 아닌 $$n \times m$$ 행렬이고, 그 모임이 $$\Pi(a, b)$$ 입니다. 단가 행렬 $$C$$ 에 대해 지난 글은 $$\langle C, P \rangle = \sum_{ij} C_{ij} P_{ij}$$ 를 최소화했습니다. 여기에 벌점을 하나 붙입니다.

$$\mathrm{OT}_\varepsilon(a, b) = \min_{P \in \Pi(a, b)} \ \langle C, P \rangle + \varepsilon \, \mathrm{KL}(P \,\|\, a b^\top), \qquad \mathrm{KL}(P \,\|\, Q) = \sum_{ij} \Big( P_{ij} \log \frac{P_{ij}}{Q_{ij}} - P_{ij} + Q_{ij} \Big)$$

$$\varepsilon > 0$$ 은 벌점의 세기이고 $$0 \log 0 = 0$$ 으로 둡니다. 이 문제를 **엔트로피 정규화 최적수송**이라 부릅니다. KL에 붙은 $$-P + Q$$ 두 항은 $$P$$ 와 $$Q$$ 의 합이 같으면 지워지는 꼬리라 $$\Pi(a, b)$$ 위에서는 중급 30번 [KL 발산](/articles/math-kl-divergence)과 같은 값이고, 뒤에서 라그랑주 쌍대를 깔끔하게 만드는 데만 쓰입니다.

벌점의 뜻은 엔트로피로 읽으면 분명합니다. 계획 $$P$$ 를 결합분포로 보면 $$\mathrm{KL}(P \,\|\, ab^\top)$$ 은 두 주변분포를 곱한 독립 결합에서 얼마나 떨어졌는지, 곧 출발지와 도착지 사이의 상호정보이고, $$\Pi(a, b)$$ 위에서는 $$H(a) + H(b) - H(P)$$ 로 적힙니다. 여기서 $$H(P) = -\sum P_{ij} \log P_{ij}$$ 는 섀넌 엔트로피입니다. $$H(a), H(b)$$ 는 주변분포만으로 정해지는 상수이니, 벌점을 더하는 것은 비용을 줄이면서 계획의 엔트로피를 키우라는 주문과 같습니다. 엔트로피가 큰 계획은 질량을 여러 칸에 흩어 두는 계획이고, 선형계획의 해처럼 몇 칸에만 몰아 두는 계획의 반대편입니다.

### 깁스 커널

벌점과 비용을 한 덩어리로 묶으면 문제의 모양이 하나 더 보입니다. $$\langle C, P \rangle = -\varepsilon \sum P_{ij} \log e^{-C_{ij}/\varepsilon}$$ 이므로

$$\langle C, P \rangle + \varepsilon \, \mathrm{KL}(P \,\|\, ab^\top) = \varepsilon \, \mathrm{KL}\big(P \,\|\, ab^\top \odot K\big) + \text{상수}, \qquad K_{ij} = e^{-C_{ij}/\varepsilon}$$

입니다($$\odot$$ 은 칸끼리의 곱이고, 상수는 $$K$$ 와 $$ab^\top$$ 에만 매입니다). 단가를 $$-\varepsilon$$ 으로 나눠 지수를 씌운 행렬 $$K$$ 를 **깁스 커널**이라 부릅니다. 고급 25번 [지수족과 최대엔트로피](/articles/math-adv-exponential-family-and-max-entropy)에서 에너지가 $$E$$ 인 상태의 확률이 $$e^{-E/T}$$ 에 비례하던 볼츠만 분포의 그 꼴이고, 단가가 에너지, $$\varepsilon$$ 이 온도입니다. 그러니 엔트로피 정규화 최적수송은 「깁스 커널에 가장 가까운(KL로 재어) 수송 계획을 찾아라」는 문제입니다. 첫머리의 $$e^{S/\varepsilon}$$ 이 이 커널이고, 점수 $$S$$ 를 음의 단가로 읽은 것입니다.

### ε의 두 극한

손잡이 $$\varepsilon$$ 을 양 끝으로 돌리면 아는 것 둘이 나옵니다. $$\varepsilon \to \infty$$ 이면 벌점이 압도해 KL을 0으로 만드는 계획, 곧 독립 결합 $$ab^\top$$ 으로 갑니다. 질량이 단가를 보지 않고 출발지의 몫대로 모든 도착지에 흩어집니다. $$\varepsilon \to 0$$ 이면 지난 글의 선형계획으로 돌아가고, 그 차이를 정확히 셀 수 있습니다.

정리 1(편향의 크기). $$P_\varepsilon$$ 을 정규화된 문제의 최적 계획, $$\mathrm{OT}$$ 를 정규화하지 않은 최솟값이라 하면

$$\mathrm{OT} \le \langle C, P_\varepsilon \rangle \le \mathrm{OT}_\varepsilon(a, b) \le \mathrm{OT} + \varepsilon \min\big(H(a), H(b)\big)$$

이다.

증명. 첫 부등호는 $$P_\varepsilon$$ 이 수송 계획 하나라서이고, 둘째는 KL이 음이 아니라서입니다. 셋째는 정규화하지 않은 문제의 최적 계획 $$P_0$$ 을 정규화된 문제에 넣으면 $$\mathrm{OT}_\varepsilon \le \mathrm{OT} + \varepsilon \, \mathrm{KL}(P_0 \,\|\, ab^\top)$$ 인데, 상호정보는 $$H(a) - H(\text{출발지} \mid \text{도착지})$$ 로도 적히고 이산 조건부 엔트로피가 음이 아니므로 $$H(a)$$ 를 넘지 못하며, 같은 이유로 $$H(b)$$ 도 넘지 못하기 때문입니다. ∎

지난 글의 3×3 예제로 봅니다. $$a = (0.5, 0.3, 0.2)$$, $$b = (0.4, 0.4, 0.2)$$, 단가 행렬은 그 글의 $$C$$ 이고 정규화하지 않은 최솟값은 1.7이었습니다. $$H(a) = 1.0297$$ 이니 상한은 $$1.7 + 1.0297\varepsilon$$ 입니다. $$\varepsilon = 10$$ 에서 계획의 비용은 2.4458로 독립 결합의 2.54에 가깝고, $$\varepsilon = 1$$ 에서 1.8643, $$\varepsilon = 0.5$$ 에서 1.7243, $$\varepsilon = 0.1$$ 에서는 1.7000으로 소수 넷째 자리까지 최적 비용과 같습니다. 이때 $$\mathrm{OT}_\varepsilon$$ 은 1.7527이라, 남은 차이 0.0527이 거의 정확히 $$\varepsilon \, \mathrm{KL}(P_0 \,\|\, ab^\top) = 0.1 \times 0.5275$$ 입니다. 비용 쪽은 지수적으로 빨리 최적에 붙고, 값 쪽은 $$\varepsilon$$ 에 비례하는 꼬리를 남깁니다.

![ε = 10, 1, 0.5, 0.1의 엔트로피 정규화 계획을 3×3 격자 넷으로 그렸다. 칸의 진하기가 질량이다. ε = 10은 (.203 .204 .094 / .103 .126 .071 / .094 .070 .036)으로 고르게 퍼져 비용 2.446, ε = 1은 (.203 .257 .041 / .014 .132 .154 / .183 .012 .005)로 비용 1.864, ε = 0.5는 비용 1.724, ε = 0.1은 (.2 .3 0 / 0 .1 .2 / .2 0 0)으로 지난 글의 최적 계획과 같고 비용 1.700이다](/assets/posts/math-adv-entropic-ot-and-sinkhorn-plans.svg)

## 대각 스케일링

### 해의 존재와 유일성

목적식을 $$F(P) = \langle C, P \rangle + \varepsilon \, \mathrm{KL}(P \,\|\, ab^\top)$$ 로 적습니다. 해의 모양을 끝까지 증명합니다.

정리 2. $$F$$ 는 $$\Pi(a, b)$$ 위에서 최소점을 정확히 하나 가지며, 그 최소점은 모든 칸이 양수이다.

증명. 존재부터. $$\Pi(a, b)$$ 는 유계이고 닫힌 집합이라 컴팩트하고, $$t \mapsto t \log t$$ 가 $$t = 0$$ 에서 0으로 이어져 $$F$$ 가 연속이니 최솟값에 닿습니다. 유일성은 $$t \log t$$ 가 순볼록이라 $$F$$ 가 순볼록이라는 데서 나옵니다. 최소점이 둘이면 그 중점에서 값이 더 작아집니다.

남은 것은 양수성입니다. 최소점 $$P^\star$$ 에 0인 칸이 있다고 합시다. 독립 결합 $$Q = ab^\top$$ 은 모든 칸이 양수인 수송 계획이고, $$P_t = P^\star + t(Q - P^\star)$$ 는 $$t \in [0, 1]$$ 에서 수송 계획입니다. $$t > 0$$ 에서 미분하면

$$\frac{d}{dt} F(P_t) = \sum_{ij} (Q - P^\star)_{ij} \Big( C_{ij} + \varepsilon \log \frac{(P_t)_{ij}}{a_i b_j} \Big)$$

입니다. $$P^\star_{ij} > 0$$ 인 칸의 항은 $$t \to 0$$ 에서 유계로 남고, $$P^\star_{ij} = 0$$ 인 칸은 $$(Q - P^\star)_{ij} = a_i b_j > 0$$ 에 $$\log (t a_i b_j) \to -\infty$$ 가 곱해집니다. 그래서 작은 $$t$$ 에서 미분이 음수이고 $$F(P_t) < F(P^\star)$$ 입니다. 모순입니다. ∎

이 증명의 마지막 단계가 엔트로피의 성질 하나에 기대고 있다는 점을 봐 둡니다. $$t \log t$$ 의 기울기가 0에서 $$-\infty$$ 라, 0인 칸에 질량을 조금 옮기는 일은 언제나 이득입니다. 선형계획이 꼭짓점의 0인 칸들에 붙어 있던 것과 정반대의 힘이고, 이 힘이 해를 내부로 밀어 넣어 미분할 수 있게 만듭니다.

### 스케일링 꼴

양수성을 얻었으니 해의 모양이 나옵니다. $$V = \{ D : D\mathbf{1} = 0,\ D^\top \mathbf{1} = 0 \}$$ 을 행 합과 열 합이 모두 0인 행렬의 부분공간이라 하면, $$P^\star$$ 의 모든 칸이 양수이므로 $$V$$ 의 아무 방향 $$D$$ 에 대해 작은 $$\lvert t \rvert$$ 에서 $$P^\star + tD$$ 가 여전히 수송 계획입니다. 그 직선 위에서 $$t = 0$$ 이 최소이니 방향미분이 0이고, $$\nabla F(P^\star)$$ 는 $$V$$ 에 직교합니다.

$$V$$ 의 직교여공간은 $$\{ f\mathbf{1}^\top + \mathbf{1}g^\top \}$$ 입니다. $$V$$ 가 선형사상 $$D \mapsto (D\mathbf{1}, D^\top\mathbf{1})$$ 의 핵이고, 핵의 직교여공간은 수반사상의 상이며, 그 수반사상이 $$(f, g) \mapsto f\mathbf{1}^\top + \mathbf{1}g^\top$$ 이기 때문입니다($$\langle D\mathbf{1}, f \rangle + \langle D^\top\mathbf{1}, g \rangle = \langle D, f\mathbf{1}^\top + \mathbf{1}g^\top \rangle$$ 를 칸별로 펼치면 됩니다). 그래서 어떤 벡터 $$f, g$$ 가 있어 모든 칸에서

$$C_{ij} + \varepsilon \log \frac{P^\star_{ij}}{a_i b_j} = f_i + g_j, \qquad \text{곧} \qquad P^\star_{ij} = a_i e^{f_i/\varepsilon} \, K_{ij} \, b_j e^{g_j/\varepsilon}$$

입니다. $$u_i = a_i e^{f_i/\varepsilon}$$, $$v_j = b_j e^{g_j/\varepsilon}$$ 로 두면

$$P^\star = \operatorname{diag}(u) \, K \, \operatorname{diag}(v)$$

이고, 이것을 **대각 스케일링** 꼴이라 부릅니다. 깁스 커널의 행마다 양수 $$u_i$$ 를, 열마다 양수 $$v_j$$ 를 곱한 것입니다.

거꾸로도 성립합니다. 양수 $$u, v$$ 에 대해 $$\operatorname{diag}(u) K \operatorname{diag}(v)$$ 가 수송 계획이면 그것이 최소점입니다. 그 꼴이면 위 식을 거꾸로 읽어 $$\nabla F$$ 가 $$f\mathbf{1}^\top + \mathbf{1}g^\top$$ 꼴이고, 아무 수송 계획 $$P'$$ 에 대해 $$P' - P \in V$$ 이므로 볼록함수의 접평면 부등식으로 $$F(P') \ge F(P) + \langle \nabla F(P), P' - P \rangle = F(P)$$ 이기 때문입니다. 스케일링 벡터도 사실상 하나뿐입니다. $$u_i K_{ij} v_j = u'_i K_{ij} v'_j$$ 가 모든 칸에서 서면 $$u'_i / u_i = v_j / v'_j$$ 가 $$i, j$$ 와 무관한 상수 $$\lambda$$ 이니, 남는 자유는 $$(\lambda u, v / \lambda)$$ 하나입니다. 모든 칸이 양수인 행렬은 원하는 양의 행 합과 열 합을 갖도록 행과 열에 곱할 수를 골라 맞출 수 있고 그 방법이 이 자유를 빼면 하나라는 이 결론이 Sinkhorn(1964)의 행렬 스케일링 정리입니다. 존재는 정리 2가 주었고, 다음 절은 그것을 실제로 찾는 반복으로 다시 얻습니다.

### 소프트 c-변환

같은 결론을 쌍대 쪽에서 봅니다. 행 합 제약에 승수 $$f$$, 열 합 제약에 승수 $$g$$ 를 걸고 칸마다 $$P_{ij} \ge 0$$ 위에서 최소화하면, 칸 하나의 문제 $$\min_{p \ge 0} p(C_{ij} - f_i - g_j) + \varepsilon\big(p \log \tfrac{p}{a_i b_j} - p + a_i b_j\big)$$ 의 답이 $$p = a_i b_j e^{(f_i + g_j - C_{ij})/\varepsilon}$$ 이고 그 값이 $$-\varepsilon a_i b_j (e^{(f_i + g_j - C_{ij})/\varepsilon} - 1)$$ 입니다. 그래서 쌍대 문제는

$$\max_{f, g} \ \langle a, f \rangle + \langle b, g \rangle - \varepsilon \sum_{ij} a_i b_j \Big( e^{(f_i + g_j - C_{ij})/\varepsilon} - 1 \Big)$$

입니다. KL에 붙인 꼬리 덕분에 상수가 깔끔하게 지워졌습니다. 고급 12번의 결론대로 선형 제약만 있는 볼록 문제이고 모든 칸이 양수인 실현 가능한 점 $$ab^\top$$ 이 있으니 쌍대 간극이 없습니다. 지난 글의 칸토로비치 쌍대와 견주면 제약 $$f_i + g_j \le C_{ij}$$ 가 사라지고 그 대신 어긴 만큼 지수로 커지는 벌점이 들어왔습니다. 제약이 단단한 벽에서 부드러운 비탈이 된 것입니다.

$$g$$ 를 고정하고 $$f_i$$ 로 미분해 0으로 두면 최적의 $$f$$ 가 닫힌 꼴로 나옵니다.

$$f_i = -\varepsilon \log \sum_j b_j \, e^{-(C_{ij} - g_j)/\varepsilon}$$

이것을 **소프트 c-변환**이라 부릅니다. 지난 글의 c-변환 $$\min_j (C_{ij} - g_j)$$ 에서 최솟값을 「가중 로그-합-지수에 $$-\varepsilon$$ 을 곱한 것」으로 바꾼 꼴이라, 최솟값을 매끄럽게 만든 **소프트민**입니다. 그 값은 언제나 $$\min_j (C_{ij} - g_j)$$ 이상이고, 최소를 내는 $$j^\star$$ 에서 $$C_{ij^\star} - g_{j^\star} + \varepsilon \log (1/b_{j^\star})$$ 이하라, $$\varepsilon \to 0$$ 에서 c-변환으로 돌아갑니다. 실제로 3×3 예제를 $$\varepsilon = 0.001$$ 로 풀면 퍼텐셜이 $$f = (1.0012, 2.0006, 1.0021)$$, $$g = (-0.0012, 0.9992, 0.0006)$$ 으로, 지난 글의 칸토로비치 퍼텐셜 $$(0, 1, 0)$$ 과 $$(1, 2, 1)$$ 에서 상수 1을 옮겨 담은 것과 거의 같습니다.

## Sinkhorn 반복

### 교대 사영

행 합 $$a$$ 와 열 합 $$b$$ 를 한꺼번에 맞추는 스케일링은 바로 못 구하지만, 하나씩은 바로 맞출 수 있습니다. $$v$$ 를 고정하면 행 합이 $$a$$ 가 되는 $$u$$ 는 $$u = a \oslash (Kv)$$ 이고($$\oslash$$ 는 칸끼리의 나눗셈), $$u$$ 를 고정하면 열 합이 $$b$$ 가 되는 $$v$$ 는 $$v = b \oslash (K^\top u)$$ 입니다. 둘을 번갈아 되풀이하는 것을 **Sinkhorn 반복**이라 부릅니다.

$$u^{(k+1)} = a \oslash \big(K v^{(k)}\big), \qquad v^{(k+1)} = b \oslash \big(K^\top u^{(k+1)}\big)$$

로그를 씌워 $$f, g$$ 로 적으면 앞 소절의 소프트 c-변환을 양쪽에 번갈아 쓰는 것이라, 쌍대 함수를 $$f$$ 블록과 $$g$$ 블록으로 번갈아 최대화하는 좌표 상승이기도 합니다.

KL의 언어로 읽으면 이것은 **교대 사영**입니다. 행렬 $$Q$$ 에서 KL로 가장 가까운, 행 합이 $$a$$ 인 행렬은 $$Q$$ 의 각 행을 제 합으로 나눠 $$a_i$$ 를 곱한 $$\operatorname{diag}(a \oslash Q\mathbf{1}) \, Q$$ 입니다. KL이 행마다 따로 더해지고, 한 행에서 합이 $$a_i$$ 로 묶인 $$P_{i\cdot}$$ 에 대해 로그합 부등식 $$\sum_j P_{ij} \log (P_{ij}/Q_{ij}) \ge a_i \log \big(a_i / \sum_j Q_{ij}\big)$$ 가 서며, 등호는 $$P_{ij}/Q_{ij}$$ 가 그 행에서 일정할 때뿐이기 때문입니다. 열도 같습니다. 그러니 Sinkhorn 반복은 깁스 커널에서 출발해 「행 합이 $$a$$ 인 집합」과 「열 합이 $$b$$ 인 집합」으로 번갈아 KL 사영하는 일이고, 고급 13번의 브레그만 발산으로 말하면 음의 엔트로피가 만드는 브레그만 사영을 두 집합에 번갈아 거는 것입니다. 같은 절차를 분할표에 쓰면 반복 비례 맞춤(IPF)이라는 이름으로 불리며, 다음 글이 그것을 경로 공간으로 올립니다.

![Sinkhorn 한 바퀴를 3×3 행렬 셋으로 그렸다. 왼쪽 K = exp(−C), ε = 1은 (.368 .135 .050 / .018 .050 .135 / .368 .007 .007)이고 행 합 .553, .203, .381과 열 합 .754, .192, .192가 모두 빨강이다. ×u 화살표 뒤 가운데는 행 합이 .500, .300, .200으로 초록이 되고 열 합 .553, .199, .248은 빨강이다. ×v 화살표 뒤 오른쪽은 열 합이 .400, .400, .200으로 초록이 되고 행 합이 .523, .328, .150으로 다시 어긋난다. 행 합의 L1 오차는 한 바퀴 뒤 0.1008, 두 바퀴 0.0344, 세 바퀴 0.0153이다](/assets/posts/math-adv-entropic-ot-and-sinkhorn-alternating-scaling.svg)

곱하는 것이 언제나 행 전체나 열 전체이므로 반복 내내 행렬은 $$\operatorname{diag}(u) K \operatorname{diag}(v)$$ 꼴을 지킵니다. 정리 2의 거꾸로 방향에 따르면 이 꼴인 채로 두 합이 다 맞는 순간이 곧 최적입니다. 그러니 수렴만 보이면 됩니다. 그림의 수로는 행 합의 L1 오차가 한 바퀴마다 대략 세 배씩 줄지만, 그것이 언제나 그렇다는 증명은 거리를 하나 잘 골라야 나옵니다.

### 힐베르트 사영 거리

Sinkhorn 반복에서 $$v$$ 의 크기는 의미가 없습니다. $$v$$ 를 $$\lambda$$ 배 하면 다음 $$u$$ 가 $$1/\lambda$$ 배가 되어 계획이 그대로입니다. 그래서 거리도 크기를 무시해야 합니다. 모든 칸이 양수인 벡터 $$x, y$$ 에 대해

$$d_H(x, y) = \log \frac{\max_i x_i / y_i}{\min_i x_i / y_i} = \max_i \log \frac{x_i}{y_i} - \min_i \log \frac{x_i}{y_i}$$

를 **힐베르트 사영 거리**라 부릅니다. 비율 $$x_i / y_i$$ 가 칸마다 얼마나 고르지 않은지를 로그로 잰 값이고, 이 글이 쓸 성질이 넷입니다.

1. 크기를 무시한다: $$d_H(\lambda x, \mu y) = d_H(x, y)$$, 그리고 $$d_H(x, y) = 0$$ 은 $$x$$ 가 $$y$$ 의 상수배일 때뿐이다.
2. 같은 양수 벡터를 칸마다 곱해도 그대로다: $$d_H(w \odot x, w \odot y) = d_H(x, y)$$.
3. 칸마다 역수를 취해도 그대로다: $$d_H(\mathbf{1} \oslash x, \mathbf{1} \oslash y) = d_H(x, y)$$. 최대와 최소가 자리를 바꿀 뿐이다.
4. 완비 거리다.

넷째가 고정점 정리를 쓸 자격이고, 증명은 고급 1번의 한 줄로 끝납니다. $$z = \log x - \log y$$ 로 두면 $$d_H(x, y) = \max_i z_i - \min_i z_i$$ 이고, 이 진폭은 상수 벡터 $$\mathbf{1}$$ 의 배수만큼의 차이를 무시하는 반노름이라 몫공간 $$\mathbb{R}^n / \mathbb{R}\mathbf{1}$$ 위의 노름입니다(삼각부등식은 $$\max(z + z') \le \max z + \max z'$$ 와 최소 쪽의 같은 부등식에서 나옵니다). 그러니 「양수 벡터를 상수배까지 같게 본 것」의 공간은 로그를 거쳐 유한차원 노름공간과 거리를 보존하며 일대일로 대응하고, 유한차원 노름공간은 완비입니다.

### 버코프 축약 계수

모든 칸이 양수인 행렬 $$K$$ 에 대해

$$\Delta(K) = \log \max_{i, k, j, l} \frac{K_{ij} K_{kl}}{K_{kj} K_{il}}$$

을 $$K$$ 의 **사영 지름**이라 부르고, $$\kappa(K) = \tanh\big(\Delta(K)/4\big) < 1$$ 을 **버코프 축약 계수**라 부릅니다. 네 칸의 엇비율이 얼마나 벌어질 수 있는지를 재는 값이라, 전치해도 그대로입니다. 깁스 커널이면 $$\Delta(K) = \max (C_{kj} + C_{il} - C_{ij} - C_{kl}) / \varepsilon$$ 이고, 단가가 0 이상 $$\lVert C \rVert_\infty$$ 이하이면 $$2\lVert C \rVert_\infty / \varepsilon$$ 을 넘지 않습니다.

정리 3(버코프). 모든 칸이 양수인 행렬 $$K$$ 와 양수 벡터 $$x, y$$ 에 대해 $$d_H(Kx, Ky) \le \kappa(K) \, d_H(x, y)$$ 이다.

증명. $$x$$ 가 $$y$$ 의 상수배이면 양쪽이 0입니다. 아니라고 하고 $$m = \min_j x_j / y_j$$, $$M = \max_j x_j / y_j$$ 로 두면 $$m < M$$ 이고, $$x - my$$ 와 $$My - x$$ 는 음이 아니면서 0이 아닌 벡터입니다. $$K$$ 의 칸이 모두 양수이니 $$p = K(x - my)$$ 와 $$q = K(My - x)$$ 는 모든 칸이 양수이고, 더하면 $$p + q = (M - m) Ky$$ 입니다. 그래서

$$\frac{(Kx)_i}{(Ky)_i} = m + (M - m) s_i, \qquad s_i = \frac{p_i}{p_i + q_i} \in (0, 1)$$

입니다. 비율이 가장 큰 행을 $$i$$, 가장 작은 행을 $$k$$ 라 하고 $$r = M/m = e^\rho$$ 로 두면 $$\rho = d_H(x, y)$$ 이고

$$d_H(Kx, Ky) = \log \frac{1 + (r - 1) s_i}{1 + (r - 1) s_k}$$

입니다. 이제 $$s_i$$ 와 $$s_k$$ 가 얼마나 벌어질 수 있는지 셉니다. 양수 가중합의 비는 항별 비의 최댓값을 넘지 못하므로 $$p_i / p_k \le \max_j K_{ij}/K_{kj}$$ 이고 $$q_k / q_i \le \max_l K_{kl}/K_{il}$$ 입니다. 곱하면 두 행의 오즈비가

$$\frac{p_i / q_i}{p_k / q_k} \le \max_{j, l} \frac{K_{ij} K_{kl}}{K_{kj} K_{il}} \le e^{\Delta}$$

입니다. $$s = \sigma(t) = 1/(1 + e^{-t})$$ 로 로짓 $$t$$ 를 두면 오즈가 $$e^t$$ 이니 $$t_i \le t_k + \Delta$$ 입니다. 여기서 항등식 하나가 일을 끝냅니다. $$\ell(t) = \log(1 + e^t)$$ 로 두면

$$1 + (e^\rho - 1)\sigma(t) = \frac{1 + e^{t + \rho}}{1 + e^t}, \qquad \text{그래서} \qquad \log\big(1 + (e^\rho - 1)\sigma(t)\big) = \ell(t + \rho) - \ell(t) = \int_0^\rho \sigma(t + \tau) \, d\tau$$

입니다($$\ell' = \sigma$$). 그러면

$$d_H(Kx, Ky) = \int_0^\rho \big( \sigma(t_i + \tau) - \sigma(t_k + \tau) \big) d\tau \le \int_0^\rho \big( \sigma(t_k + \Delta + \tau) - \sigma(t_k + \tau) \big) d\tau \le \rho \, \max_t \big( \sigma(t + \Delta) - \sigma(t) \big)$$

이고, 시그모이드의 도함수가 0에 대해 대칭인 종 모양이라 마지막 최댓값은 구간 $$[t, t + \Delta]$$ 가 0을 가운데 둘 때, 곧 $$t = -\Delta/2$$ 에서 나오며 그 값이 $$2\sigma(\Delta/2) - 1 = \tanh(\Delta/4)$$ 입니다. ∎

정리 4(Sinkhorn의 수렴). 사상 $$T(v) = b \oslash K^\top\big(a \oslash Kv\big)$$ 는 힐베르트 사영 거리에서 $$\kappa(K)^2$$-축약이다. 그래서 Sinkhorn 반복은 어떤 양수 $$v^{(0)}$$ 에서 출발하든 $$d_H(v^{(k)}, v^\star) \le \kappa^{2k} d_H(v^{(0)}, v^\star)$$ 로 고정점 $$v^\star$$ 에 다가가고, $$u^\star = a \oslash Kv^\star$$ 로 만든 $$\operatorname{diag}(u^\star) K \operatorname{diag}(v^\star)$$ 가 정리 2의 유일한 최적 계획이다.

증명. 성질 2와 3을 번갈아 쓰고 정리 3을 두 번 씁니다.

$$d_H(Tv, Tw) = d_H\big(K^\top (a \oslash Kv), K^\top (a \oslash Kw)\big) \le \kappa \, d_H(a \oslash Kv, a \oslash Kw) = \kappa \, d_H(Kv, Kw) \le \kappa^2 d_H(v, w)$$

$$T$$ 는 $$T(\lambda v) = \lambda T(v)$$ 라 상수배까지 같게 본 공간 위의 사상으로 잘 정의되고, 그 공간은 성질 4로 완비입니다. 바나흐 고정점 정리가 고정점 하나와 오차 경계를 줍니다. 다만 그 공간의 고정점은 $$T(v^\star) = \lambda v^\star$$ 라는 뜻이니 $$\lambda = 1$$ 을 확인해야 합니다. $$u^\star = a \oslash Kv^\star$$ 로 두면 $$v^\star \odot (K^\top u^\star) = b / \lambda$$ 인데, 왼쪽을 다 더하면 $$\langle u^\star, Kv^\star \rangle = \sum_i a_i = 1$$ 이고 오른쪽은 $$1/\lambda$$ 라 $$\lambda = 1$$ 입니다. 그러면 $$\operatorname{diag}(u^\star) K \operatorname{diag}(v^\star)$$ 의 행 합이 $$a$$, 열 합이 $$b$$ 이고, 정리 2의 거꾸로 방향으로 최적입니다. ∎

정리 2가 존재를 컴팩트성에서 얻었다면, 정리 4는 같은 해를 구성적으로 얻습니다. 고급 1번이 끝에서 예고한 「엔트로피 정규화와 Sinkhorn의 대각 스케일링 수렴」이 이것이고, 일의 전부가 고급 1번의 말대로 공간과 거리를 잘 고르는 데 있었습니다. 유클리드 거리에서는 $$T$$ 가 축약이 아닐 수 있습니다. 크기를 무시하는 거리, 곧 반복이 실제로 보존하는 대칭을 몫으로 나눈 거리를 골랐을 때 비로소 축약이 보입니다.

### 수렴 속도

정리 4의 속도는 깁스 커널에서 $$\kappa^2 = \tanh^2\big(\Delta/4\big)$$ 이고 $$\Delta = \max(C_{kj} + C_{il} - C_{ij} - C_{kl})/\varepsilon$$ 입니다. 3×3 예제는 그 최댓값이 6이라 $$\Delta = 6/\varepsilon$$ 이고, $$\varepsilon = 1$$ 에서 $$\kappa^2 = \tanh^2(1.5) = 0.8193$$, $$\varepsilon = 0.5$$ 에서 0.9901입니다. $$\Delta$$ 가 크면 $$1 - \kappa^2 \approx 4e^{-\Delta/2}$$ 라, 오차를 $$\delta$$ 배로 줄이는 반복 횟수의 상한이 대략 $$\tfrac14 e^{\Delta/2} \log(1/\delta)$$ 입니다. $$\varepsilon$$ 이 작아지면 상한이 $$e^{\lVert C \rVert_\infty / \varepsilon}$$ 꼴로 터집니다. $$\varepsilon = 0.1$$ 이면 $$e^{30} \approx 10^{13}$$ 이 곱해집니다.

![가로축 반복 횟수 0~30, 세로축 로그 눈금으로 힐베르트 거리 d_H(vₙ, v*)를 그렸다. ε = 1(파랑)은 한 바퀴마다 0.428배로 30회에 10⁻¹¹ 아래까지 내려가고, ε = 0.5(초록)는 0.627배, ε = 0.1(보라)은 0.679배로 내려간다. 파란 점선은 ε = 1의 버코프 상한 0.819배로, 실제 곡선보다 훨씬 완만하다](/assets/posts/math-adv-entropic-ot-and-sinkhorn-convergence.svg)

실제 반복은 대개 상한보다 훨씬 빠릅니다. 3×3 예제에서 한 바퀴마다 힐베르트 거리가 줄어드는 비율은 $$\varepsilon = 1$$ 에서 0.428, $$\varepsilon = 0.5$$ 에서 0.627, $$\varepsilon = 0.1$$ 에서 0.679입니다. 고정점 근처에서는 반복을 선형화한 것이 속도를 정하기 때문입니다. 로그 영역에서 $$f$$ 를 $$g$$ 로 미분하면 $$\partial f_i / \partial g_j = -P_{ij}/a_i$$, 곧 계획의 행을 정규화한 조건부 분포가 나오고, 한 바퀴의 야코비 행렬은 두 조건부 분포의 곱 $$\operatorname{diag}(b)^{-1} P^\top \operatorname{diag}(a)^{-1} P$$ 입니다. 이 확률행렬의 고윳값은 1(상수 방향, 곧 무시하는 크기)과 정규화한 계획 $$\operatorname{diag}(a)^{-1/2} P \operatorname{diag}(b)^{-1/2}$$ 의 특잇값 제곱들이라, 둘째 특잇값의 제곱이 국소 수렴 비율입니다. 셋을 계산하면 정확히 0.4281, 0.6270, 0.6791입니다. 상한은 어떤 출발점에서도 서는 전역 보장이고, 실제 비율은 해의 모양이 정합니다. $$\varepsilon \to 0$$ 에서 그 비율은 정규화하지 않은 최적 계획의 둘째 특잇값 제곱으로 가는데, 그 계획의 지지집합이 출발지와 도착지를 하나로 잇지 못하고 둘 이상의 덩어리로 갈리면 그 값이 1에 닿아 반복이 기어갑니다. 첫머리의 라우터처럼 동점에 가까운 짝이 많은 큰 문제에서 $$\varepsilon$$ 을 줄이면 느려지는 것이 그 모습입니다.

## 엔트로피 편향

### 자기 자신과의 값

정리 1의 꼬리는 무해하지 않습니다. 같은 분포끼리 재도 $$\mathrm{OT}_\varepsilon(a, a)$$ 는 0이 아닙니다. 대각선에 질량을 몰면 비용은 0이지만 KL이 $$H(a)$$ 만큼 커지고, 최적 계획은 대각선 근처로 질량을 조금 흩어 그 둘을 맞바꿉니다. $$x \sim N(0, 1)$$ 에서 뽑은 점 200개의 경험분포 $$\mu$$ 를 비용 $$\lvert x - y \rvert^2$$, $$\varepsilon = 0.5$$ 로 자기 자신과 재면 $$\mathrm{OT}_\varepsilon(\mu, \mu) = 0.5692$$ 입니다. 거리라면 0이어야 할 자리에 0.57이 서 있습니다. 이렇게 정규화가 값에 남기는 치우침을 **엔트로피 편향**이라 부릅니다.

값이 0이 아닌 것만이면 빼 주면 그만이지만, 더 곤란한 것은 최솟값의 위치가 옮겨 간다는 것입니다. $$\mu$$ 를 고정하고 같은 점들을 $$s$$ 배 한 구름 $$\nu_s$$ 와 재면, 진짜 거리 $$W_2^2 = 0.86(1 - s)^2$$ 은 $$s = 1$$ 에서 0으로 최소인데 $$\mathrm{OT}_\varepsilon(\mu, \nu_s)$$ 는 $$s = 0.85$$ 에서 0.5520으로 최소입니다. $$s = 1$$ 의 0.5692보다 작습니다. 이 값을 손실로 삼아 생성 분포를 데이터 쪽으로 당기면 학습은 데이터보다 15% 쪼그라든 분포에서 멈춥니다.

### 수축의 원인

왜 줄어든 쪽이 유리한지는 벌점의 모양에서 보입니다. 도착지 구름이 좁으면 출발지 점 하나가 여러 도착지 점과 비슷한 단가로 이어지므로, 계획이 질량을 여러 칸에 흩어 엔트로피를 키워도 비용이 별로 오르지 않습니다. KL 쪽에서 얻는 이득이 비용 쪽에서 잃는 손해보다 커서, 목적식은 분산을 줄이는 쪽으로 기울어집니다. $$\varepsilon$$ 이 클수록 이 기울기가 강해지고, $$\varepsilon \to \infty$$ 의 극한에서는 비용이 $$\sum a_i b_j C_{ij}$$ 가 되어 $$\nu$$ 를 한 점에 몰수록 작아집니다.

### Sinkhorn 발산

보정은 자기 자신과의 값을 빼는 것입니다.

$$S_\varepsilon(\mu, \nu) = \mathrm{OT}_\varepsilon(\mu, \nu) - \tfrac12 \mathrm{OT}_\varepsilon(\mu, \mu) - \tfrac12 \mathrm{OT}_\varepsilon(\nu, \nu)$$

이것을 **Sinkhorn 발산**이라 부릅니다(Genevay, Peyré, Cuturi, 2018). 단가가 $$\lvert x - y \rvert$$ 나 $$\tfrac12 \lvert x - y \rvert^2$$ 처럼 깁스 커널이 양의 정부호가 되는 경우에 $$S_\varepsilon \ge 0$$ 이고 $$\mu = \nu$$ 일 때만 0이며, $$\varepsilon \to 0$$ 에서 $$\mathrm{OT}$$ 로, $$\varepsilon \to \infty$$ 에서 커널 $$-C$$ 로 잰 MMD의 제곱의 절반으로 간다는 것이 알려져 있습니다(Feydy 등, 2019. 증명은 싣지 않습니다). 손잡이 하나로 최적수송과 고급 20번 [MMD](/articles/math-adv-mmd-and-kernel-two-sample-tests) 사이를 오가는 셈입니다.

![가로축 배율 s ∈ [0.5, 1.5], 세로축 값. 보라 곡선 OT_ε(μ, νₛ)는 s = 0.85에서 최소 0.552이고 s = 1에서 0.5692다. 파란 곡선 S_ε(μ, νₛ)는 s = 1에서 0으로 최소이고, 회색 점선 W₂² = 0.86(1 − s)²와 거의 겹친다. s = 1에서 0.5692까지 세운 빨간 점선이 자기 자신과의 값이 0이 아님을 표시한다](/assets/posts/math-adv-entropic-ot-and-sinkhorn-debias.svg)

같은 실험에서 $$S_\varepsilon$$ 은 $$s = 1$$ 에서 정확히 0이고, $$s = 0.8, 0.9, 1.1$$ 에서 0.0339, 0.0085, 0.0085로 진짜 $$W_2^2$$ 의 0.0344, 0.0086, 0.0086과 거의 같습니다. 자기 자신과의 값 두 개가 수축을 일으키던 「좁을수록 유리함」을 양쪽에서 똑같이 빼 주기 때문입니다. 손실로 쓸 때는 $$\mathrm{OT}_\varepsilon$$ 이 아니라 $$S_\varepsilon$$ 을 쓰는 것이 맞고, 생성 모델이나 도메인 적응에서 「Sinkhorn 손실」이라 부르는 것이 대개 이것입니다. 대가는 Sinkhorn을 세 번 돌리는 것입니다.

## 수치 계산

### 계산 복잡도

Sinkhorn 한 바퀴는 $$Kv$$ 와 $$K^\top u$$ 두 번의 행렬–벡터 곱, 곧 곱셈 $$2nm$$ 번이고 기억 장소는 $$K$$ 의 $$nm$$ 칸입니다. 점 $$n = m = 1000$$ 이면 한 바퀴에 곱셈 200만 번이고, GPU에서는 배치 전체를 한 번에 곱하므로 미니배치마다 짝을 짓는 용도에 맞습니다. 정규화하지 않은 선형계획을 네트워크 단체법이나 헝가리안 방법으로 정확히 풀면 대략 $$n^3$$ 에 로그가 붙고 분기가 많아 병렬화가 어렵습니다. 비용 근사 오차 $$\delta$$ 를 목표로 $$\varepsilon$$ 을 $$\delta$$ 에 맞춰 고르면 전체 연산이 $$n^2$$ 에 $$1/\delta^2$$ 과 로그 인자를 곱한 정도라는 분석이 있습니다(Altschuler 등 2017, Dvurechensky 등 2018). 점들이 격자 위에 있고 단가가 좌표별로 나뉘면 $$Kv$$ 를 축마다의 합성곱으로 바꿔 $$nm$$ 보다 훨씬 싸게 할 수도 있습니다.

### 언더플로와 오버플로

곱셈 영역의 Sinkhorn은 $$K = e^{-C/\varepsilon}$$ 과 스케일링 벡터 $$u, v$$ 를 그대로 들고 다닙니다. 그런데 스케일링 꼴의 유도에서 $$u_i = a_i e^{f_i/\varepsilon}$$ 이었고, 퍼텐셜 $$f$$ 는 단가와 같은 자릿수의 보통 수입니다. 3×3 예제의 퍼텐셜이 1과 2 근처였으니 $$u$$ 는 대략 $$e^{2/\varepsilon}$$ 자릿수입니다. 실제로 재면 $$u$$ 의 최댓값이 $$\varepsilon = 0.05$$ 에서 $$4.05 \times 10^{16}$$, $$\varepsilon = 0.02$$ 에서 $$4.63 \times 10^{42}$$, $$\varepsilon = 0.005$$ 에서 $$8.99 \times 10^{172}$$ 입니다.

부동소수의 한계는 지수로 적으면 외우기 쉽습니다. float32가 담는 가장 큰 수가 $$3.4 \times 10^{38} = e^{88.7}$$ 이고, float64는 $$e^{709.8}$$ 입니다. 그러니 퍼텐셜이 2 근처일 때 float32는 $$2/\varepsilon < 88.7$$, 곧 $$\varepsilon$$ 이 대략 0.0225보다 커야 하고, float64는 0.0028보다 커야 합니다. 실험이 정확히 그렇습니다. float32는 $$\varepsilon = 0.05$$ 에서 멀쩡하다가 0.02에서 $$u$$ 가 무한대가 되고, 그다음 $$K^\top u$$ 가 무한대라 $$v$$ 가 0, $$Kv$$ 가 0이라 $$u = a / 0$$ 이 무한대, 마지막에 $$\infty \times 0$$ 이 NaN을 냅니다. float64는 $$\varepsilon = 0.005$$ 까지 버티고 0.002에서 같은 길로 무너집니다. 반대쪽 끝도 있습니다. 단가가 큰 칸에서 $$K_{ij} = e^{-C_{ij}/\varepsilon}$$ 이 float64에서 $$e^{-745}$$ 아래로 내려가면 0이 되고, 한 행이 통째로 0이 되면 같은 0 나누기가 생깁니다. 첫머리의 라우터는 점수의 최댓값이 0.8398이라 $$e^{S/0.008}$$ 이 점수 0.71을 넘는 21칸에서 float32의 $$e^{88.7}$$ 을 넘었고, 그 21칸이 계산 전체를 NaN으로 만들었습니다.

### 로그 영역

해결은 $$u, v$$ 대신 퍼텐셜 $$f, g$$ 를 들고 다니는 것입니다. 소프트 c-변환

$$f_i = -\varepsilon \log \sum_j \exp\Big( \frac{g_j - C_{ij}}{\varepsilon} + \log b_j \Big)$$

를 계산할 때 괄호 안의 최댓값 $$M_i$$ 를 먼저 빼고 지수를 씌운 뒤 로그를 취하고 다시 더합니다. $$\log \sum_j e^{z_j} = M + \log \sum_j e^{z_j - M}$$ 에서 오른쪽의 지수는 전부 1 이하이고 적어도 하나가 정확히 1이라 합이 1 이상이니, 오버플로도 0의 로그도 생기지 않습니다. 이것을 **로그 영역** 구현이라 부릅니다. 3×3 예제를 $$\varepsilon = 0.001$$ 로 풀면 곱셈 영역은 $$e^{2000}$$ 을 담아야 해서 불가능하지만, 로그 영역은 퍼텐셜이 1과 2 근처의 수로 남아 행 합 오차 $$2.6 \times 10^{-14}$$ 까지 수렴하고 비용 1.7을 냅니다.

대가는 바퀴마다 $$nm$$ 개의 지수와 로그입니다. 곱셈 영역의 행렬–벡터 곱보다 몇 배 느리므로, 실무에서는 $$\varepsilon$$ 이 넉넉하면 곱셈 영역을 쓰고, 작으면 로그 영역을 쓰거나 커진 스케일링 벡터를 주기적으로 퍼텐셜 쪽에 흡수해 커널을 새로 만드는 절충을 씁니다. 큰 $$\varepsilon$$ 에서 시작해 풀고 그 퍼텐셜을 초기값으로 $$\varepsilon$$ 을 줄여 가는 담금질도 흔합니다. 앞 절의 수렴 속도가 $$\varepsilon$$ 이 클수록 좋았으니, 쉬운 문제의 답에서 어려운 문제를 시작하는 셈입니다.

## 미분

### 엔벨로프 정리

손실로 쓰려면 기울기가 필요합니다. 가장 흔한 것은 값 $$\mathrm{OT}_\varepsilon$$ 의 단가에 대한 기울기이고, 이것은 반복을 미분할 필요 없이 답이 나옵니다. 최적 계획을 $$P^\star$$ 라 하면 다른 단가 $$C'$$ 에서도 $$P^\star$$ 는 수송 계획이니

$$\mathrm{OT}_\varepsilon(C') \le \langle C', P^\star \rangle + \varepsilon \, \mathrm{KL}(P^\star \,\|\, ab^\top) = \mathrm{OT}_\varepsilon(C) + \langle C' - C, P^\star \rangle$$

입니다. 곧 $$C \mapsto \mathrm{OT}_\varepsilon(C)$$ 는 선형함수들의 하한이라 오목하고, $$P^\star$$ 가 그 상위기울기입니다. 최적 계획이 하나뿐이고 단가에 연속으로 움직이므로 상위기울기도 하나로 정해져

$$\frac{\partial \, \mathrm{OT}_\varepsilon}{\partial C} = P^\star$$

입니다. 지난 글에서 비평가의 기울기를 얻은 엔벨로프 정리의 이산판이고, 3×3 예제에서 중앙 차분과 $$P^\star$$ 의 차가 소수 여덟째 자리까지 0입니다. 정규화하지 않은 선형계획에서는 최적 계획이 여럿일 수 있어 이 기울기가 갈라지고, 하나여도 단가가 지나가다 꼭짓점이 바뀌는 순간 뚝 끊깁니다. 엔트로피가 해를 하나로, 내부로 밀어 넣은 덕분에 매끄러워진 것입니다. 점들의 위치 $$x_i$$ 가 학습 변수이고 단가가 $$\lvert x_i - y_j \rvert^2$$ 이면 연쇄법칙으로 $$\partial \, \mathrm{OT}_\varepsilon / \partial x_i = \sum_j 2 P^\star_{ij} (x_i - y_j)$$ 이고, 도메인 적응의 Sinkhorn 손실이 특징 벡터로 흘려보내는 기울기가 이것입니다. 같은 논리로 질량 $$a$$ 에 대한 기울기는 퍼텐셜 $$f$$ 입니다(상수만큼의 자유를 빼고).

### 언롤링

값이 아니라 계획 자체가 손실에 들어가면 사정이 다릅니다. 계획을 소프트 할당으로 쓰고 그 할당과 어떤 목표의 차이를 손실로 삼는 경우입니다. 가장 쉬운 방법은 Sinkhorn을 $$L$$ 바퀴 돌리는 코드 전체를 자동 미분에 맡기는 것이고, 이것을 **언롤링**이라 부릅니다. 반복의 한 바퀴가 나눗셈과 행렬–벡터 곱뿐이라 그대로 미분됩니다.

정직한 방법이지만 두 가지 값을 치릅니다. 역전파가 각 바퀴의 중간값을 기억해야 하므로 기억 장소가 $$L$$ 에 비례해 늘고, 얻는 것은 수렴한 계획의 기울기가 아니라 $$L$$ 바퀴에서 멈춘 근사 계획의 기울기입니다. 3×3 예제에서 $$\varepsilon = 0.5$$, 손실을 $$\ell(P) = P_{12} + P_{23} + P_{31}$$, 곧 가중치 행렬 $$W$$ 를 순열 하나로 둔 $$\langle W, P \rangle$$ 로 잡고 단가에 대한 기울기를 재면, 언롤링의 기울기와 수렴한 계획의 기울기의 최대 차가 $$L = 3$$ 에서 $$6.8 \times 10^{-2}$$, $$L = 10$$ 에서 $$2.4 \times 10^{-3}$$, $$L = 20$$ 에서 $$2.3 \times 10^{-5}$$, $$L = 40$$ 에서 $$4.1 \times 10^{-9}$$ 입니다. 반복이 수렴하는 속도 그대로 기울기도 수렴합니다. 반복이 느린 작은 $$\varepsilon$$ 에서는 그만큼 많은 바퀴를 기억해야 합니다.

### 암묵 미분

수렴한 계획만 쓴다면 반복의 경로를 잊고 최적성 조건만 미분하면 됩니다. 이것을 **암묵 미분**이라 부릅니다. 해는 다음 두 식으로 정해집니다.

$$P_{ij} = a_i b_j \, e^{(f_i + g_j - C_{ij})/\varepsilon}, \qquad P\mathbf{1} = a, \quad P^\top \mathbf{1} = b$$

단가를 $$dC$$ 만큼 움직이면 첫 식에서 $$dP_{ij} = P_{ij}(df_i + dg_j - dC_{ij})/\varepsilon$$ 이고, 둘째 식들의 오른쪽이 고정이라 $$dP\mathbf{1} = 0$$, $$dP^\top\mathbf{1} = 0$$ 입니다. 대입하면 퍼텐셜의 변화가 연립방정식으로 나옵니다.

$$\begin{pmatrix} \operatorname{diag}(a) & P \\ P^\top & \operatorname{diag}(b) \end{pmatrix} \begin{pmatrix} df \\ dg \end{pmatrix} = \begin{pmatrix} (P \odot dC)\mathbf{1} \\ (P \odot dC)^\top \mathbf{1} \end{pmatrix}$$

왼쪽 행렬을 $$H$$ 라 하면 $$H$$ 는 대칭이고 $$(\mathbf{1}, -\mathbf{1})$$ 방향 하나만 0으로 보냅니다. 바로 $$(f + \lambda, g - \lambda)$$ 의 자유입니다. 오른쪽 벡터의 위 칸 합과 아래 칸 합이 같아 그 방향과 직교하므로 해가 있고, 자유 하나는 계획에 영향이 없습니다. 최적성 조건을 해와 단가 사이의 방정식으로 보고 음함수 정리를 건 것입니다.

손실 $$\ell = \langle W, P \rangle$$ 의 기울기는 수반 방법으로 한 번의 풀이에 끝납니다. $$r = (P \odot W)\mathbf{1}$$, $$c = (P \odot W)^\top\mathbf{1}$$ 로 두고 $$H \begin{pmatrix} \lambda \\ \mu \end{pmatrix} = \begin{pmatrix} r \\ c \end{pmatrix}$$ 를 풀면

$$\frac{\partial \ell}{\partial C_{ij}} = \frac{P_{ij}}{\varepsilon} \big( \lambda_i + \mu_j - W_{ij} \big)$$

입니다. $$d\ell = \langle W, dP \rangle$$ 에 $$dP$$ 를 넣고 $$H$$ 의 대칭성으로 $$df, dg$$ 를 $$\lambda, \mu$$ 쪽으로 옮기면 나옵니다. 3×3 예제에서 이 식이 중앙 차분과 $$10^{-10}$$ 까지 맞고, 앞 소절의 언롤링이 $$L$$ 을 키울수록 다가가던 극한이 바로 이 값입니다. 기억 장소는 반복 횟수와 무관하고, 대가는 $$(n + m) \times (n + m)$$ 연립방정식 하나입니다. 크면 $$H$$ 를 곱하는 데 $$P$$ 만 있으면 되므로 켤레기울기법 같은 반복 풀이로 바꿉니다. 대신 순전파가 실제로 수렴했어야 이 기울기가 맞습니다. 세 바퀴에서 멈춘 계획에 암묵 미분을 쓰면 그 계획이 만족하지 않는 조건을 미분하는 셈입니다.

## 다시 라우터로

### 균형 라우팅

첫머리의 장면을 이 글의 말로 다시 적습니다. 토큰이 출발지, 전문가가 도착지이고, 질량은 토큰마다 $$1/1024$$, 전문가마다 $$1/8$$ 입니다. 단가는 음의 점수 $$-S$$ 이고, $$e^{S/\varepsilon}$$ 은 그 깁스 커널입니다. 행과 열을 번갈아 나누는 것은 행 합과 열 합을 맞추는 교대 KL 사영이고, 수렴한 계획은 「전문가마다 정확히 128개 분량을 받으면서 점수 합에서 엔트로피 벌점을 뺀 것을 가장 크게 하는」 소프트 할당입니다. argmax가 정원을 무시한 채 각 토큰의 최선을 고른다면, 이 계획은 정원이라는 제약을 문제 안에 넣고 그 대가로 짝의 평균 점수를 조금 내줍니다.

손잡이 $$\varepsilon$$ 의 거래가 수로 보입니다. $$\varepsilon = 0.2$$ 로 30바퀴 돌리면 행 합 오차가 $$7.1 \times 10^{-17}$$ 으로 완전히 수렴하지만, 계획이 흐릿해서 행마다 가장 큰 칸으로 반올림하면 여전히 27개가 넘칩니다. $$\varepsilon = 0.05$$ 는 10바퀴에 오차 $$2.0 \times 10^{-2}$$ 로 덜 수렴했는데 넘침은 15개입니다. $$\varepsilon = 0.02$$ 는 100바퀴를 돌아야 오차 $$4.3 \times 10^{-6}$$ 에 닿지만 넘침이 8개입니다. 큰 $$\varepsilon$$ 은 빨리 수렴하는 흐릿한 답을, 작은 $$\varepsilon$$ 은 천천히 수렴하는 선명한 답을 주고, 그보다 더 줄이면 로그 영역 없이는 수가 깨집니다. SwAV가 세 바퀴로 멈추는 것은 이 거래에서 할당이 완벽할 필요가 없는 자리에 선 선택이고, Sinkhorn으로 라우팅을 고르게 하는 MoE(Clark 등 2022의 S-BASE)도 같은 손잡이를 돌립니다.

### 코드로 확인하기

3×3 예제로 $$\varepsilon$$ 에 따른 계획과 정리 1의 상한, 힐베르트 거리의 수렴 비율과 버코프 계수, 곱셈 영역이 무너지는 자리와 로그 영역, 편향과 Sinkhorn 발산, 엔벨로프·암묵 미분·언롤링을 차례로 확인하고, 마지막에 라우터를 다시 돌립니다. numpy만 씁니다.

```python
import numpy as np

def sinkhorn(C, a, b, eps, iters, dtype=np.float64):
    """곱셈 영역: u ← a/(Kv), v ← b/(Kᵀu). P = diag(u) K diag(v)"""
    with np.errstate(all="ignore"):
        K = np.exp(-C.astype(dtype) / dtype(eps))
        a, b, v = a.astype(dtype), b.astype(dtype), np.ones(len(b), dtype)
        for _ in range(iters):
            u = a / (K @ v); v = b / (K.T @ u)
        return u[:, None] * K * v[None, :], u, v

def lse(M, axis):                                  # 안정한 log Σ exp
    m = M.max(axis=axis, keepdims=True)
    return (m + np.log(np.exp(M - m).sum(axis=axis, keepdims=True))).squeeze(axis)

def sinkhorn_log(C, a, b, eps, iters):
    """로그 영역: f, g 는 퍼텐셜. P_ij = a_i b_j exp((f_i + g_j − C_ij)/ε)"""
    f, g = np.zeros(len(a)), np.zeros(len(b))
    for _ in range(iters):
        f = -eps * lse((g[None, :] - C) / eps + np.log(b)[None, :], 1)   # 소프트 c-변환
        g = -eps * lse((f[:, None] - C) / eps + np.log(a)[:, None], 0)
    P = np.outer(a, b) * np.exp((f[:, None] + g[None, :] - C) / eps)
    return P, f, g, a @ f + b @ g                  # 마지막 값이 OT_ε

kl = lambda P, Q: np.sum(P * np.log(P / Q))

# 1) 3×3 예제: ε 에 따라 계획이 퍼지는 모양과 편향 상한
a = np.array([0.5, 0.3, 0.2]); b = np.array([0.4, 0.4, 0.2])
C = np.array([[1., 2., 3.], [4., 3., 2.], [1., 5., 5.]])
Ha = -np.sum(a * np.log(a))
for eps in [10, 1, 0.5, 0.1]:
    P, f, g, val = sinkhorn_log(C, a, b, eps, 5000)
    print(f"ε={eps:>4}: 비용 {np.sum(P*C):.4f}  KL {kl(P, np.outer(a, b)):.4f}"
          f"  OT_ε {val:.4f}  상한 1.7+εH(a) {1.7 + eps*Ha:.4f}")
print("ε=1 계획\n", sinkhorn_log(C, a, b, 1.0, 5000)[0].round(4))

# 2) 수렴: 힐베르트 거리 d_H(v_n, v*) 와 버코프 계수
dH = lambda x, y: np.ptp(np.log(x / y))
for eps in [1.0, 0.5]:
    K = np.exp(-C / eps)
    Delta = max((C[k, j] + C[i, l] - C[i, j] - C[k, l]) / eps
                for i in range(3) for k in range(3) for j in range(3) for l in range(3))
    vs = sinkhorn(C, a, b, eps, 20000)[2]
    v, err = np.ones(3), []
    for n in range(12):
        u = a / (K @ v); v = b / (K.T @ u); err.append(dH(v, vs))
    print(f"ε={eps}: Δ={Delta:.0f}  κ²={np.tanh(Delta/4)**2:.4f}  관측 비율 {err[10]/err[9]:.4f}"
          f"  오차 {np.round(err[:4], 4)}")

# 3) 언더플로와 오버플로: 곱셈 영역은 u = a·e^{f/ε} 를 직접 들고 다닌다
for dt in [np.float32, np.float64]:
    for eps in [0.05, 0.02, 0.005, 0.002]:
        P, u, v = sinkhorn(C, a, b, eps, 2000, dt)
        print(f"{dt.__name__} ε={eps}: max u = {np.max(u):.3g}  NaN {np.isnan(P).any()}")
P, f, g, _ = sinkhorn_log(C, a, b, 0.001, 2000)
print("로그 영역 ε=0.001: f =", f.round(4), " g =", g.round(4), " 비용", np.sum(P * C).round(4),
      " 행 오차", f"{np.abs(P.sum(1) - a).sum():.1e}")

# 4) 편향과 Sinkhorn 발산: x ~ N(0,1) 200개를 s 배로 줄이거나 늘린 구름과 견준다
rng = np.random.default_rng(1)
x = np.sort(rng.normal(size=200)); w = np.full(200, 1 / 200)
OTe = lambda p, q: sinkhorn_log((p[:, None] - q[None, :])**2, w, w, 0.5, 300)[3]
self_x = OTe(x, x)
print("OT_ε(μ, μ) =", round(self_x, 4))
for s in [0.8, 0.85, 0.9, 1.0, 1.1]:
    y = s * x; v1 = OTe(x, y); S = v1 - 0.5 * self_x - 0.5 * OTe(y, y)
    print(f"s={s}: OT_ε {v1:.4f}  S_ε {S:.4f}  W2² {np.mean((x - y)**2):.4f}")

# 5) 미분: 값의 기울기는 계획(엔벨로프), 계획의 기울기는 암묵 미분 또는 언롤링
eps = 0.5
P = sinkhorn(C, a, b, eps, 4000)[0]
W = np.array([[0, 1, 0], [0, 0, 1], [1, 0, 0.]])   # 손실 ℓ(P) = <W, P>
Hm = np.block([[np.diag(a), P], [P.T, np.diag(b)]])
lam = np.linalg.pinv(Hm) @ np.r_[(P * W).sum(1), (P * W).sum(0)]
G_imp = P * (lam[:3, None] + lam[None, 3:] - W) / eps
def fd(fun, h=1e-6):                                # 중앙 차분
    G = np.zeros((3, 3))
    for i in range(3):
        for j in range(3):
            E = np.zeros((3, 3)); E[i, j] = h
            G[i, j] = (fun(C + E) - fun(C - E)) / (2 * h)
    return G
val = lambda Cc: sinkhorn_log(Cc, a, b, eps, 4000)[3]
print("∂OT_ε/∂C − P 최대 차", np.abs(fd(val) - P).max().round(8))
print("암묵 미분\n", G_imp.round(4))
for L in [3, 10, 20, 40]:
    G_L = fd(lambda Cc: np.sum(W * sinkhorn(Cc, a, b, eps, L)[0]))
    print(f"언롤링 L={L}: 암묵 미분과의 최대 차 {np.abs(G_L - G_imp).max():.1e}")

# 6) 라우팅: 토큰 1,024개를 전문가 8명에게, 전문가마다 128칸
N, E = 1024, 8
cen = rng.normal(size=(E, 16)); cen /= np.linalg.norm(cen, axis=1, keepdims=True)
z = rng.normal(size=(N, 16)) + 1.2 * cen[0]; z /= np.linalg.norm(z, axis=1, keepdims=True)
Sc = z @ cen.T                                      # 코사인 점수
load = lambda k: np.bincount(k, minlength=E)
k0 = Sc.argmax(1)
print("argmax 부하", load(k0), "넘침", np.maximum(load(k0) - 128, 0).sum(),
      " 평균 점수", Sc[np.arange(N), k0].mean().round(4))
for eps, its in [(0.05, 3), (0.05, 10), (0.2, 30), (0.02, 100)]:
    P = sinkhorn(-Sc, np.full(N, 1/N), np.full(E, 1/E), eps, its)[0]
    k = P.argmax(1)
    print(f"ε={eps} {its}회: 부하 {load(k)}  넘침 {np.maximum(load(k) - 128, 0).sum()}"
          f"  행 오차 {np.abs(P.sum(1) - 1/N).sum():.1e}  평균 점수 {Sc[np.arange(N), k].mean():.4f}")
P = sinkhorn(-Sc, np.full(N, 1/N), np.full(E, 1/E), 0.008, 3, np.float32)[0]
print("float32 ε=0.008: NaN", np.isnan(P).any())
```

```text
ε=  10: 비용 2.4458  KL 0.0047  OT_ε 2.4929  상한 1.7+εH(a) 11.9965
ε=   1: 비용 1.8643  KL 0.2773  OT_ε 2.1416  상한 1.7+εH(a) 2.7297
ε= 0.5: 비용 1.7243  KL 0.4665  OT_ε 1.9576  상한 1.7+εH(a) 2.2148
ε= 0.1: 비용 1.7000  KL 0.5275  OT_ε 1.7527  상한 1.7+εH(a) 1.8030
ε=1 계획
 [[0.2025 0.2568 0.0407]
 [0.0141 0.1317 0.1543]
 [0.1834 0.0116 0.005 ]]
ε=1.0: Δ=6  κ²=0.8193  관측 비율 0.4281  오차 [0.2884 0.1308 0.0564 0.0242]
ε=0.5: Δ=12  κ²=0.9901  관측 비율 0.6268  오차 [0.769  0.4878 0.3027 0.1881]
float32 ε=0.05: max u = 4.05e+16  NaN False
float32 ε=0.02: max u = nan  NaN True
float32 ε=0.005: max u = nan  NaN True
float32 ε=0.002: max u = nan  NaN True
float64 ε=0.05: max u = 4.05e+16  NaN False
float64 ε=0.02: max u = 4.63e+42  NaN False
float64 ε=0.005: max u = 8.99e+172  NaN False
float64 ε=0.002: max u = nan  NaN True
로그 영역 ε=0.001: f = [1.0012 2.0006 1.0021]  g = [-1.200e-03  9.992e-01  6.000e-04]  비용 1.7  행 오차 2.6e-14
OT_ε(μ, μ) = 0.5692
s=0.8: OT_ε 0.5535  S_ε 0.0339  W2² 0.0344
s=0.85: OT_ε 0.5520  S_ε 0.0191  W2² 0.0194
s=0.9: OT_ε 0.5540  S_ε 0.0085  W2² 0.0086
s=1.0: OT_ε 0.5692  S_ε 0.0000  W2² 0.0000
s=1.1: OT_ε 0.5995  S_ε 0.0085  W2² 0.0086
∂OT_ε/∂C − P 최대 차 0.0
암묵 미분
 [[ 0.0057 -0.0374  0.0317]
 [-0.0021  0.0347 -0.0326]
 [-0.0037  0.0028  0.0009]]
언롤링 L=3: 암묵 미분과의 최대 차 6.8e-02
언롤링 L=10: 암묵 미분과의 최대 차 2.4e-03
언롤링 L=20: 암묵 미분과의 최대 차 2.3e-05
언롤링 L=40: 암묵 미분과의 최대 차 4.1e-09
argmax 부하 [481  71  50 111  61  69  74 107] 넘침 353  평균 점수 0.4216
ε=0.05 3회: 부하 [238 107 102 131  97 116 100 133]  넘침 118  행 오차 2.7e-01  평균 점수 0.3937
ε=0.05 10회: 부하 [133 127 130 130 122 134 122 126]  넘침 15  행 오차 2.0e-02  평균 점수 0.3629
ε=0.2 30회: 부하 [137 123 125 137 116 135 130 121]  넘침 27  행 오차 7.1e-17  평균 점수 0.3643
ε=0.02 100회: 부하 [126 127 130 131 126 131 125 128]  넘침 8  행 오차 4.3e-06  평균 점수 0.3607
float32 ε=0.008: NaN True
```

읽을 것은 다섯입니다. 첫째, 네 $$\varepsilon$$ 모두에서 $$\mathrm{OT}_\varepsilon$$ 이 정리 1의 상한 $$1.7 + \varepsilon H(a)$$ 아래에 있고, 비용은 $$\varepsilon = 0.1$$ 에서 이미 1.7000인데 $$\mathrm{OT}_\varepsilon$$ 에는 $$\varepsilon \times 0.5275$$ 의 꼬리가 남습니다. 둘째, 힐베르트 거리의 실제 수렴 비율 0.4281과 0.6268은 버코프 상한 0.8193과 0.9901보다 한참 작고, 둘째 특잇값 제곱(0.4281, 0.6270)과 맞습니다. 셋째, 곱셈 영역은 float32에서 $$\varepsilon = 0.02$$, float64에서 0.002에 무너지는데 그 직전까지 $$u$$ 가 $$e^{2/\varepsilon}$$ 자릿수로 부풀고, 로그 영역은 $$\varepsilon = 0.001$$ 에서도 퍼텐셜을 1과 2 근처의 수로 들고 수렴합니다. 넷째, $$\mathrm{OT}_\varepsilon(\mu, \nu_s)$$ 는 $$s = 0.85$$ 에서 $$s = 1$$ 보다 작아 데이터를 줄이는 쪽을 가리키고, $$S_\varepsilon$$ 은 $$s = 1$$ 에서 0이며 $$W_2^2$$ 를 소수 셋째 자리 근처까지 따라갑니다. 다섯째, 값의 기울기는 계획 그 자체이고, 계획의 기울기는 암묵 미분 한 번으로 나오며, 언롤링은 반복이 수렴하는 속도로 그 값에 다가갑니다.

### 연습

1. 출발지 둘과 도착지 둘의 질량이 모두 $$(0.5, 0.5)$$ 이고 단가 행렬이 $$\begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}$$ 입니다. $$\varepsilon = 1$$ 에서 엔트로피 정규화 계획을 구하세요. 대각 스케일링은 엇비율 $$P_{11}P_{22}/(P_{12}P_{21})$$ 을 바꾸지 않는다는 것을 쓰면 됩니다.

   답. 대칭이라 $$P = \begin{pmatrix} p & 0.5 - p \\ 0.5 - p & p \end{pmatrix}$$ 이고, 엇비율이 커널의 것 $$e^{0} e^{0} / (e^{-1} e^{-1}) = e^2$$ 과 같아야 하므로 $$p / (0.5 - p) = e$$ 입니다. $$p = 0.5 e / (1 + e) = 0.3655$$ 이고 계획은 대각 0.3655, 비대각 0.1345입니다.
2. 1번 문제에서 $$\varepsilon$$ 을 일반으로 두고 계획의 비용 $$\langle C, P_\varepsilon \rangle$$ 을 $$\varepsilon$$ 의 식으로 적으세요. $$\varepsilon = 0.5$$ 에서의 값과 $$\varepsilon \to 0$$, $$\varepsilon \to \infty$$ 의 극한도 구하세요.

   답. $$p / (0.5 - p) = e^{1/\varepsilon}$$ 이라 $$p = 0.5\,\sigma(1/\varepsilon)$$ 이고 비용은 $$2(0.5 - p) = 1 - \sigma(1/\varepsilon)$$ 입니다. $$\varepsilon = 0.5$$ 이면 $$1 - \sigma(2) = 0.1192$$, $$\varepsilon \to 0$$ 이면 최적 비용 0, $$\varepsilon \to \infty$$ 이면 독립 결합의 비용 0.5입니다.
3. 행렬 $$Q = \begin{pmatrix} 0.2 & 0.2 \\ 0.1 & 0.5 \end{pmatrix}$$ 에서 KL로 가장 가까운, 행 합이 $$(0.6, 0.4)$$ 인 행렬을 구하세요.

   답. 행마다 제 합으로 나눠 목표 합을 곱합니다. 행 합이 0.4와 0.6이라 첫 행은 1.5배, 둘째 행은 $$2/3$$ 배가 되어 $$\begin{pmatrix} 0.3 & 0.3 \\ 0.0667 & 0.3333 \end{pmatrix}$$ 입니다.
4. $$x = (1, 2, 4)$$, $$y = (2, 2, 1)$$ 의 힐베르트 사영 거리를 구하고, $$d_H(3x, y/2)$$ 가 같은 값인지 확인하세요.

   답. 비율이 $$(0.5, 1, 4)$$ 라 $$d_H = \log(4 / 0.5) = \log 8 = 2.0794$$ 입니다. $$3x$$ 와 $$y/2$$ 의 비율은 모두 6배가 되어 최대와 최소의 비가 그대로이니 같은 값입니다.
5. $$K = \begin{pmatrix} 1 & 0.5 \\ 0.5 & 1 \end{pmatrix}$$ 의 사영 지름 $$\Delta(K)$$ 와 버코프 축약 계수 $$\kappa(K)$$ 를 구하세요. 이 $$K$$ 로 Sinkhorn을 한 바퀴 돌릴 때 힐베르트 거리가 줄어드는 배수의 상한은 얼마인가요.

   답. 엇비율의 최대가 $$(1 \cdot 1)/(0.5 \cdot 0.5) = 4$$ 라 $$\Delta = \log 4 = 1.3863$$ 이고 $$\kappa = \tanh(\log 4 / 4) = (\sqrt4 - 1)/(\sqrt4 + 1) = 1/3$$ 입니다. 한 바퀴는 $$K$$ 와 $$K^\top$$ 을 한 번씩 지나므로 상한은 $$\kappa^2 = 1/9$$ 입니다.
6. 1번의 단가 행렬로 $$\varepsilon = 0.5$$ 에서 Sinkhorn을 돌립니다. 정리 4의 상한만으로 힐베르트 거리를 처음의 $$10^{-6}$$ 배 아래로 줄이려면 몇 바퀴면 충분한가요.

   답. $$\Delta = (1 + 1 - 0 - 0)/0.5 = 4$$ 라 $$\kappa = \tanh(1) = 0.7616$$, $$\kappa^2 = 0.5800$$ 입니다. $$0.58^k \le 10^{-6}$$ 은 $$k \ge \log(10^{-6}) / \log 0.58 = 25.36$$ 이라 26바퀴면 충분합니다.
7. 네 점 위의 균등분포 둘 사이에서 $$\varepsilon = 0.1$$ 로 엔트로피 정규화 최적수송을 풉니다. 단가 행렬을 모르더라도 $$\mathrm{OT}_\varepsilon - \mathrm{OT}$$ 가 넘지 못하는 값을 구하세요.

   답. 정리 1의 상한은 $$\varepsilon \min(H(a), H(b)) = 0.1 \log 4 = 0.1386$$ 입니다.
8. $$C_{ij} - g_j$$ 가 $$j$$ 에 따라 $$(1, 2, 4)$$ 이고 $$b = (1/3, 1/3, 1/3)$$, $$\varepsilon = 0.5$$ 일 때 소프트 c-변환의 값을 구하고, 소프트민의 두 경계와 견주세요.

   답. $$-0.5 \log\big((e^{-2} + e^{-4} + e^{-8})/3\big) = 1.4848$$ 입니다. 아래 경계는 최솟값 1, 위 경계는 $$1 + 0.5 \log 3 = 1.5493$$ 이라 그 사이에 있습니다.
9. 퍼텐셜의 크기가 3 근처까지 가는 문제를 곱셈 영역 Sinkhorn으로 풉니다. float32와 float64에서 스케일링 벡터가 넘치지 않으려면 $$\varepsilon$$ 이 대략 얼마보다 커야 하나요. float32의 최댓값은 $$e^{88.72}$$, float64는 $$e^{709.78}$$ 로 잡으세요.

   답. 스케일링 벡터가 $$e^{3/\varepsilon}$$ 자릿수이니 $$3/\varepsilon < 88.72$$ 에서 float32는 $$\varepsilon > 0.0338$$, $$3/\varepsilon < 709.78$$ 에서 float64는 $$\varepsilon > 0.0042$$ 입니다.
10. 1번 문제($$\varepsilon = 1$$)에서 단가 $$C_{12}$$ 를 아주 조금 올리면 $$\mathrm{OT}_\varepsilon$$ 은 단가가 오른 만큼의 몇 배로 변하나요.

    답. 엔벨로프 정리로 $$\partial \, \mathrm{OT}_\varepsilon / \partial C_{12} = P_{12} = 0.5 - 0.3655 = 0.1345$$ 배입니다.

첫머리의 네 질문으로 돌아갑니다. 점수에 $$e^{S/\varepsilon}$$ 을 씌워 행과 열을 번갈아 나누는 절차는 음의 점수를 단가로 하는 엔트로피 정규화 최적수송을 풉니다. 해가 언제나 깁스 커널의 행과 열에 양수를 곱한 $$\operatorname{diag}(u) K \operatorname{diag}(v)$$ 꼴이라, 행 합과 열 합을 번갈아 맞추는 것이 그 $$u, v$$ 를 찾는 일이고, 둘이 동시에 맞는 순간이 곧 유일한 최적입니다. 수렴은 반복이 보존하는 크기의 자유를 몫으로 나눈 힐베르트 사영 거리에서 한 바퀴가 버코프 계수의 제곱 $$\tanh^2(\Delta/4)$$ 배 축약이라는 데서 나오고, 고급 1번의 고정점 정리가 나머지를 닫습니다. 그 상한은 $$\varepsilon$$ 이 작아지면 $$e^{\lVert C \rVert_\infty/\varepsilon}$$ 꼴로 나빠지며, 실제 속도는 계획의 둘째 특잇값이 정합니다. 손잡이 $$\varepsilon$$ 은 선명함과 속도와 수치 안정을 맞바꿉니다. 작게 하면 할당이 정원에 딱 맞는 대신 반복이 느려지고, 스케일링 벡터가 $$e^{(\text{퍼텐셜})/\varepsilon}$$ 으로 부풀어 float32에서 먼저 터지니 로그 영역으로 옮겨야 합니다. 크게 하면 빨리 수렴하지만 할당이 흐려지고, 그 값을 손실로 쓰면 엔트로피 편향이 분포를 쪼그라뜨리므로 Sinkhorn 발산으로 자기 자신과의 값을 빼야 합니다. 그리고 기울기는 지나갑니다. 값의 기울기는 계획 그 자체이고, 계획의 기울기는 반복을 통째로 펼친 언롤링이나 최적성 조건 하나를 푸는 암묵 미분으로 얻으며, 두 길은 반복이 수렴하는 만큼 같은 값에 닿습니다. 이 글의 교대 사영은 두 주변분포 사이의 정적인 짝짓기였습니다. 같은 사영을 시간 위의 경로 전체에 걸면 브라운 운동에 가장 가까우면서 두 분포를 잇는 확률 과정을 찾는 문제가 되는데, 그 이야기는 측도 위의 경사흐름과 함께 다음 편 고급 36번 · 바서슈타인 경사흐름과 평균장 극한: 확산·학습·흐름 매칭이 한 정리 아래 모인다에서 이어집니다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [최적수송: 몽주–칸토로비치 쌍대성과 브레니에 정리](/articles/math-adv-optimal-transport-duality-and-brenier)

**다음 글:** [바서슈타인 경사흐름과 평균장 극한: 확산·학습·흐름 매칭이 한 정리 아래 모인다](/articles/math-adv-wasserstein-gradient-flow-and-mean-field)
