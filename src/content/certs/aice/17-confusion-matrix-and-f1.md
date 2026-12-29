---
title: "혼동행렬과 정밀도·재현율·F1"
description: "AICE Associate AI 모델링에서 분류 모델을 재는 법을 정리합니다. confusion_matrix 읽기, 정확도·정밀도·재현율·F1 계산, classification_report, macro와 weighted 평균의 차이를 연습 문제 7개로 확인합니다."
kind: "개념"
pubDate: "2026-12-29"
---

회귀 모델은 얼마나 빗나갔는지를 재면 됐습니다. 분류 모델은 맞거나 틀리거나 둘 중 하나라 거리로 잴 수 없고, 대신 어떻게 맞고 어떻게 틀렸는지를 셉니다. 해지할 고객을 놓친 것과 멀쩡한 고객을 해지할 것이라 부른 것은 둘 다 한 번 틀린 것이지만 치르는 값이 다릅니다. 이번 노트는 그 네 갈래를 한 표에 세고, 표의 칸 넷에서 지표 넷을 끌어냅니다.

예시는 하나로 갑니다. 열 명의 실제 해지 여부와 모델의 예측이고, 1이 해지입니다.

```python
import numpy as np

y_test = np.array([1, 1, 1, 1, 0, 0, 0, 0, 0, 0])
pred   = np.array([1, 1, 1, 0, 1, 1, 0, 0, 0, 0])
```

## 혼동행렬

### TP·FP·FN·TN

찾으려는 쪽 갈래를 **양성**, 나머지를 음성이라 부릅니다. 위 예에서는 해지(1)가 양성입니다. 양성은 좋은 쪽이라는 뜻이 아니라 모델이 찾아내려는 쪽이라는 뜻입니다.

실제와 예측이 각각 둘이므로 경우는 넷입니다. 이름의 뒤 글자가 모델이 무엇이라 불렀는지(P는 양성, N은 음성)이고, 앞 글자가 그 말이 맞았는지(T는 맞음, F는 틀림)입니다.

| 이름 | 모델의 말 | 실제 | 예에서 센 수 |
| --- | --- | --- | --- |
| TP | 양성 | 양성 | 3 |
| FP | 양성 | 음성 | 2 |
| FN | 음성 | 양성 | 1 |
| TN | 음성 | 음성 | 4 |

FP는 잘못 울린 경보이고 FN은 놓친 양성입니다. 둘이 헷갈리면 뒤 글자부터 읽습니다. FN은 「음성이라 불렀는데(N) 틀렸다(F)」이니 실제는 양성입니다.

### confusion_matrix

이 네 수를 실제와 예측을 교차시켜 적은 표가 **혼동행렬**입니다. 사이킷런은 `sklearn.metrics`의 `confusion_matrix`로 만듭니다.

```python
from sklearn.metrics import confusion_matrix

cm = confusion_matrix(y_test, pred)
print(cm)
tn, fp, fn, tp = cm.ravel()
```

```text
[[4 2]
 [1 3]]
```

행이 실제이고 열이 예측이며, 둘 다 라벨이 작은 쪽부터 섭니다. 그래서 0과 1이면 왼쪽 위가 TN, 오른쪽 위가 FP, 왼쪽 아래가 FN, 오른쪽 아래가 TP입니다. 교과서 그림은 TP를 왼쪽 위에 놓는 것이 많아 그대로 외우면 뒤집혀 읽습니다. `ravel()`로 펴면 TN·FP·FN·TP 차례로 나옵니다.

인자 차례는 회귀 지표와 같이 정답이 먼저입니다. 거꾸로 넣어도 오류가 나지 않고 행과 열만 뒤바뀌어 FP와 FN이 서로 자리를 바꿉니다.

### 히트맵

표를 그림으로 요구하면 `seaborn`의 `heatmap`에 넣습니다. `annot=True`가 칸에 수를 적고 `fmt='d'`가 정수로 찍게 합니다.

```python
import seaborn as sns
import matplotlib.pyplot as plt

sns.heatmap(cm, annot=True, fmt='d', cmap='Blues')
plt.xlabel('predicted')
plt.ylabel('actual')
plt.show()
```

## 정확도

### accuracy_score

**정확도**는 전체 가운데 맞힌 비율입니다. 혼동행렬에서는 왼쪽 위에서 오른쪽 아래로 가는 대각선의 합을 전체로 나눈 값입니다.

$$\text{정확도} = \frac{TP + TN}{TP + FP + FN + TN} = \frac{3 + 4}{10} = 0.7$$

```python
from sklearn.metrics import accuracy_score

print(accuracy_score(y_test, pred))   # 0.7
```

분류 모델의 `score`가 돌려주는 값이 이것이라 `model.score(X_test, y_test)`와 같습니다.

### 불균형 데이터

정확도는 갈래의 수가 한쪽으로 쏠리면 쓸모를 잃습니다. 100명 중 해지가 5명뿐이면, 아무도 해지하지 않는다고만 답하는 모델도 95명을 맞혀 정확도가 0.95입니다. 정작 찾으려던 다섯은 하나도 못 찾았습니다. 음성을 맞힌 TN이 분자를 채워 주기 때문이고, 그래서 다음 두 지표는 식에서 TN을 아예 뺍니다.

## 정밀도와 재현율

### precision_score

**정밀도**는 모델이 양성이라 부른 것 중 실제 양성의 비율입니다. 분모가 모델의 말입니다.

$$\text{정밀도} = \frac{TP}{TP + FP} = \frac{3}{3 + 2} = 0.6$$

경보가 잘못 울리면 손해가 큰 문제에서 봅니다. 정상 메일을 스팸함에 넣으면 안 되는 스팸 필터가 그렇습니다.

### recall_score

**재현율**은 실제 양성 중 모델이 찾아낸 비율입니다. 분모가 실제입니다.

$$\text{재현율} = \frac{TP}{TP + FN} = \frac{3}{3 + 1} = 0.75$$

놓치면 손해가 큰 문제, 이를테면 질병 검사나 설비 고장 탐지에서 봅니다.

```python
from sklearn.metrics import precision_score, recall_score

print(precision_score(y_test, pred))   # 0.6
print(recall_score(y_test, pred))      # 0.75
```

두 식은 분자가 TP로 같고 분모에 더해지는 것만 다릅니다. 정밀도에는 FP, 재현율에는 FN이 들어갑니다. 양성을 하나도 부르지 않으면 정밀도의 분모가 0이 되는데, 사이킷런은 오류 대신 `UndefinedMetricWarning` 경고와 함께 0을 돌려줍니다.

### 문턱값에 따른 맞바꿈

앞에서 `predict_proba`의 확률을 문턱값과 견주어 갈래를 정한다고 했습니다. 문턱값을 낮추면 양성이라 부르는 행이 늘어 놓치는 것이 줄고 재현율은 오르거나 그대로입니다. 대신 잘못 부르는 행도 섞이므로 정밀도는 대체로 내려갑니다. 문턱값을 올리면 반대입니다. 모두를 양성이라 부르면 재현율은 1이 되지만, 정밀도는 전체에서 양성이 차지하는 비율까지 떨어집니다.

## F1

### 조화평균

둘 중 하나만 보면 속기 쉬우니 한 수로 묶은 것이 **F1**이고, 정밀도와 재현율의 조화평균입니다.

$$F1 = \frac{2 \times \text{정밀도} \times \text{재현율}}{\text{정밀도} + \text{재현율}} = \frac{2 \times 0.6 \times 0.75}{0.6 + 0.75} = \frac{0.9}{1.35} \approx 0.667$$

조화평균은 작은 쪽으로 끌려갑니다. 정밀도가 1이고 재현율이 0.1이면 보통 평균은 0.55이지만 F1은 $$0.2 / 1.1 \approx 0.18$$입니다. 한쪽만 높여서는 올라가지 않습니다.

### f1_score

```python
from sklearn.metrics import f1_score

print(f1_score(y_test, pred))   # 0.6666...
```

혼동행렬의 수에서 바로 구할 때는 $$F1 = 2TP / (2TP + FP + FN)$$이 빠릅니다. 예에서는 $$6 / (6 + 2 + 1) = 6/9$$로 같은 값입니다.

`precision_score`·`recall_score`·`f1_score`는 기본으로 라벨 1을 양성으로 봅니다. 타깃이 `'yes'`·`'no'` 같은 글자로 남아 있으면 `pos_label=1 is not a valid label` 오류가 나므로, 0과 1로 인코딩하거나 `pos_label='yes'`를 적습니다.

## 다중 분류의 평균

### classification_report

갈래가 셋 이상이면 갈래마다 자기를 양성, 나머지를 음성으로 놓고 지표를 따로 냅니다. `classification_report`가 그 결과를 한 표로 찍습니다. 세 등급을 맞히는 모델의 결과가 이렇게 나왔다고 합시다.

```python
from sklearn.metrics import classification_report

print(classification_report(y_test, pred, digits=3))
```

```text
              precision    recall  f1-score   support

           a      0.750     0.900     0.818        50
           b      0.686     0.800     0.738        30
           c      1.000     0.250     0.400        20

    accuracy                          0.740       100
   macro avg      0.812     0.650     0.652       100
weighted avg      0.781     0.740     0.711       100
```

`support`는 그 갈래의 실제 행 수입니다. c는 정밀도가 1이지만 재현율이 0.25라, 불렀을 때는 다 맞았는데 스무 개 중 다섯만 찾았다는 뜻입니다.

### macro와 weighted

갈래별 값을 하나로 모으는 방법이 `average` 인자입니다.

| 값 | 모으는 법 | 위 표의 F1 |
| --- | --- | --- |
| `'macro'` | 갈래마다 같은 무게로 평균 | $$(0.818 + 0.738 + 0.400) / 3 \approx 0.652$$ |
| `'weighted'` | support를 무게로 평균 | $$0.818 \times 0.5 + 0.738 \times 0.3 + 0.400 \times 0.2 \approx 0.711$$ |

수가 적은 c를 잘 못 맞힌 것이 `'macro'`에는 그대로 드러나고 `'weighted'`에서는 옅어집니다. 드문 갈래도 똑같이 중요하면 `'macro'`, 전체 행을 기준으로 보려면 `'weighted'`입니다.

기본값은 `'binary'`라 갈래가 셋 이상인데 `average`를 안 적으면 `Target is multiclass but average='binary'` 오류가 납니다. 시험에서는 혼동행렬을 주고 지표를 계산하게 하거나, 지정한 `average`로 점수를 내는 코드를 쓰게 하는 꼴로 물을 수 있습니다.

## 연습 문제

1. `confusion_matrix(y_test, pred)`가 `[[50, 10], [5, 35]]`다. 라벨 1이 양성일 때 정확도·정밀도·재현율·F1은?

   답. 행이 실제이므로 TN 50, FP 10, FN 5, TP 35입니다. 정확도는 $$85/100 = 0.85$$, 정밀도는 $$35/45 \approx 0.778$$, 재현율은 $$35/40 = 0.875$$, F1은 $$70/(70 + 10 + 5) \approx 0.824$$입니다.

2. 공장 설비의 고장을 미리 찾는 모델이다. 고장을 놓치면 라인 전체가 서고, 잘못 울린 경보는 점검 5분으로 끝난다. 먼저 볼 지표는?\
   ① 정확도\
   ② 정밀도\
   ③ 재현율\
   ④ R²

   답. ③. 놓친 고장이 FN이고, FN을 분모에 둔 지표가 재현율입니다. 정밀도는 잘못 울린 경보(FP)를 보는 지표이고, R²는 회귀 지표입니다.

3. 실수로 `confusion_matrix(pred, y_test)`라 적었다. 이 행렬을 원래대로 (실제, 예측)이라 믿고 지표를 구하면 정확도·정밀도·재현율·F1 중 무엇이 틀리는가?

   답. 정밀도와 재현율이 서로 뒤바뀝니다. 행과 열이 바뀌면 FP와 FN이 자리를 바꾸기 때문입니다. 정확도는 대각선만 쓰고, F1은 FP와 FN을 더해서만 쓰므로 그대로입니다.

4. 1,000행 중 양성이 30행이다. 모델이 양성이라 부른 것은 6행이고 그중 3행이 맞았다. 정확도와 재현율을 구하고, 정확도를 믿어도 되는지 쓰시오.

   답. TP 3, FP 3, FN 27, TN 967이라 정확도는 $$970/1000 = 0.97$$, 재현율은 $$3/30 = 0.1$$입니다. 모두 음성이라 답해도 정확도가 0.97이므로 이 값은 모델이 무엇을 배웠는지 말해 주지 못합니다.

5. 세 갈래의 F1과 행 수가 0.9(80행), 0.6(15행), 0.3(5행)이다. `average='macro'`와 `average='weighted'`의 F1은?

   답. macro는 $$(0.9 + 0.6 + 0.3)/3 = 0.6$$, weighted는 $$0.9 \times 0.8 + 0.6 \times 0.15 + 0.3 \times 0.05 = 0.825$$입니다. 행이 적은 갈래의 낮은 점수가 weighted에서는 거의 안 보입니다.

6. 타깃이 0·1·2인 데이터에서 `f1_score(y_test, pred)`가 `ValueError`를 냈다. 까닭과 고치는 법은?

   답. `average`의 기본값이 두 갈래용인 `'binary'`이기 때문입니다. `f1_score(y_test, pred, average='macro')`처럼 모으는 법을 적습니다.

7. 이진 분류 모델 `model`로 평가 데이터를 예측해 혼동행렬과 갈래별 지표 표를 출력하는 코드를 쓰시오.

   답. 정답을 앞에 넣는 것만 지키면 됩니다.

   ```python
   from sklearn.metrics import confusion_matrix, classification_report

   pred = model.predict(X_test)
   print(confusion_matrix(y_test, pred))
   print(classification_report(y_test, pred))
   ```

분모가 모델의 말이면 정밀도, 실제이면 재현율입니다. 이 하나만 붙들면 나머지 식은 표에서 읽어 낼 수 있습니다. 사이킷런 모델은 여기까지이고, 다음 노트부터는 케라스로 신경망을 쌓습니다.
