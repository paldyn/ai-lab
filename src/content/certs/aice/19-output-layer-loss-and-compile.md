---
title: "출력층·손실함수 고르기와 컴파일"
description: "AICE Associate AI 모델링에서 출력층과 손실함수의 짝을 정리합니다. sigmoid와 softmax, 세 가지 크로스엔트로피, mse를 문제와 타깃 모양으로 가르고 model.compile까지 연습 문제 7개로 확인합니다."
kind: "개념"
pubDate: "2026-12-29"
---

은닉층의 수와 노드 수는 조금 달라도 모델이 돌아갑니다. 출력층과 손실함수는 그렇지 않습니다. 문제의 갈래와 타깃의 모양이 정해지면 답이 거의 하나로 좁혀지고, 어긋나면 오류가 나거나 오류 없이 엉뚱한 것을 배웁니다. 이번 노트는 그 짝을 고르는 기준을 세웁니다.

기준은 두 물음입니다. 무엇을 맞히는가, 그리고 타깃이 정수인가 원핫인가.

## 출력층

### 회귀의 출력층

집값처럼 이어지는 수를 맞히면 노드 하나에 활성화 함수를 두지 않습니다.

```python
Dense(1)
```

여기에 `sigmoid`를 붙이면 답이 0과 1 사이에 갇혀 3억도 5억도 낼 수 없습니다. 은닉층에 쓰던 `relu`를 붙이면 음수를 낼 수 없습니다. 아무 수나 나와야 하는 자리이므로 그대로 내보냅니다.

### sigmoid

두 갈래를 가를 때는 노드 하나에 **sigmoid**를 답니다. 로지스틱 회귀에서 본 그 시그모이드로, 어떤 수든 0과 1 사이로 눌러 양성일 확률로 읽게 합니다.

```python
Dense(1, activation='sigmoid')
```

확률 하나면 충분한 까닭은 나머지가 저절로 정해지기 때문입니다. 양성일 확률이 0.8이면 음성일 확률은 0.2입니다.

### softmax

갈래가 셋 이상이면 갈래 수만큼 노드를 두고 **softmax**를 답니다. 노드들이 낸 값을 모두 양수로 바꾼 뒤 합으로 나누어, 합이 1인 확률 묶음으로 만드는 함수입니다.

$$\text{softmax}(z_k) = \frac{e^{z_k}}{\sum_j e^{z_j}}$$

세 노드가 2·1·0을 냈다면 $$e^2 \approx 7.389$$, $$e^1 \approx 2.718$$, $$e^0 = 1$$이고 합이 11.107이라 확률은 약 0.665·0.245·0.090입니다. 값의 크기 순서는 그대로 남습니다.

```python
Dense(3, activation='softmax')
```

두 함수를 가르는 것은 노드 사이의 관계입니다. sigmoid는 노드마다 따로 누르고, softmax는 노드 전체를 함께 보고 나눕니다. 그래서 `Dense(1, activation='softmax')`는 자기를 자기로 나누는 셈이라 무엇이 들어와도 1만 냅니다. 오류는 나지 않고 모든 행을 양성이라 부르는 모델이 됩니다.

## 손실함수

**손실함수**는 예측이 정답에서 얼마나 벗어났는지를 수 하나로 매기는 함수이고, 학습은 이 수가 줄어드는 쪽으로 파라미터를 고칩니다. 그래서 출력층이 내는 것(수인지 확률인지)에 맞는 함수를 골라야 합니다.

### mse

회귀는 앞에서 지표로 본 MSE를 그대로 손실로 씁니다. 정답 3·5에 예측이 2·7이면 $$(1 + 4) / 2 = 2.5$$입니다. 이상치가 많아 큰 오차에 휘둘리는 것이 걱정이면 `'mae'`로 바꿀 수 있습니다.

### binary_crossentropy

확률을 내는 모델은 **크로스엔트로피**로 채점합니다. 정답 쪽에 준 확률 $$p$$에 로그를 씌우고 부호를 바꾼 값입니다.

$$\text{손실} = -\ln(p)$$

실제가 양성인 행에 0.8을 줬으면 $$-\ln 0.8 \approx 0.223$$이고, 0.1을 줬으면 $$-\ln 0.1 \approx 2.303$$입니다. 확신을 갖고 틀릴수록 벌이 가파르게 커집니다. 실제가 음성인 행이면 정답 쪽 확률이 $$1 - p$$이므로 그것에 로그를 씌웁니다.

`binary_crossentropy`는 노드 하나와 sigmoid가 내는 확률을 이 식으로 채점합니다.

### categorical_crossentropy

`categorical_crossentropy`는 softmax가 낸 확률 묶음에서 정답 갈래의 확률만 골라 같은 식을 씁니다. 확률이 0.2·0.7·0.1이고 정답이 둘째 갈래면 $$-\ln 0.7 \approx 0.357$$입니다. 어느 칸이 정답인지를 원핫, 곧 `[0, 1, 0]` 꼴로 받습니다.

### sparse_categorical_crossentropy

`sparse_categorical_crossentropy`는 계산이 똑같고 정답을 받는 꼴만 다릅니다. `[0, 1, 0]` 대신 갈래 번호 `1`을 받습니다. 위의 예를 이것으로 재도 0.357로 같습니다. 무엇이 더 정확한 손실인지를 고르는 것이 아니라 타깃이 이미 어떤 모양인지를 보고 고르는 것입니다.

## 타깃의 모양

### 정수 라벨과 원핫 라벨

`LabelEncoder`를 거친 타깃은 0·1·2 같은 정수 열 하나이고, `to_categorical`이나 `get_dummies`를 거친 타깃은 갈래 수만큼의 열입니다. `y_train.shape`가 `(600,)`이면 정수, `(600, 3)`이면 원핫입니다.

```python
from tensorflow.keras.utils import to_categorical

print(y_train.shape)                       # (600,)   → sparse_categorical_crossentropy
y_oh = to_categorical(y_train, num_classes=3)
print(y_oh.shape)                          # (600, 3) → categorical_crossentropy
```

### 짝표

| 문제 | 타깃 | 출력층 | 손실함수 |
| --- | --- | --- | --- |
| 회귀 | 수 | `Dense(1)` | `mse` |
| 이진 분류 | 0 또는 1 | `Dense(1, activation='sigmoid')` | `binary_crossentropy` |
| 다중 분류 | 정수 | `Dense(갈래 수, activation='softmax')` | `sparse_categorical_crossentropy` |
| 다중 분류 | 원핫 | `Dense(갈래 수, activation='softmax')` | `categorical_crossentropy` |

이진 분류를 `Dense(2, activation='softmax')`와 `sparse_categorical_crossentropy`로 풀어도 됩니다. 갈래가 둘인 다중 분류로 보는 것입니다. 섞어서 `Dense(2, softmax)`에 `binary_crossentropy`와 정수 타깃을 주는 것이 안 되는 짝입니다.

### 어긋났을 때의 오류

- 정수 타깃에 `categorical_crossentropy`를 쓰면 모양이 다르다는 오류가 납니다. 케라스 3은 `Received target shape (32,) and prediction shape (32, 3)`처럼 두 모양을 함께 찍어 줍니다.
- 원핫 타깃에 `sparse_categorical_crossentropy`를 써도 마찬가지로 모양 오류입니다.
- 정수 타깃이 1·2·3으로 시작하는데 노드를 3개 두면 `label value of 3 which is outside the valid range of [0, 3)`이 납니다. 갈래 번호는 0부터 시작해야 하므로 `LabelEncoder`로 다시 매깁니다.

첫째와 둘째는 손실함수를 바꾸거나 타깃을 바꾸거나 한쪽만 고치면 됩니다. 둘 다 고치면 다시 어긋납니다.

## 컴파일

### model.compile

층을 쌓은 모델은 아직 어떻게 배울지를 모릅니다. `compile`이 그것을 정합니다.

```python
model.compile(optimizer='adam',
              loss='binary_crossentropy',
              metrics=['accuracy'])
```

이 줄을 빼고 `fit`을 부르면 ``You must call `compile()` before using the model.`` 오류가 납니다. 손실함수 이름은 글자 하나만 틀려도 안 되므로 `crossentropy`에 밑줄이 없다는 것까지 눈에 익혀 둡니다.

### adam

**옵티마이저**는 손실이 줄어드는 쪽으로 파라미터를 얼마나, 어떻게 옮길지 정하는 방법입니다. `adam`은 파라미터마다 옮기는 폭을 스스로 조절해, 따로 정해진 것이 없으면 먼저 써 볼 만합니다. 한 번에 옮기는 폭의 기준이 **학습률**이고 기본값은 0.001입니다. 바꾸려면 글자 대신 객체를 넣습니다.

```python
from tensorflow.keras.optimizers import Adam

model.compile(optimizer=Adam(learning_rate=0.0005), loss='mse', metrics=['mae'])
```

### metrics

`metrics`는 학습 중에 함께 찍어 볼 지표입니다. 손실은 파라미터를 고치는 데 쓰이고, 지표는 사람이 읽으려고 찍을 뿐 학습에 영향을 주지 않습니다. 분류에서 정확도를 손실로 못 쓰는 까닭이 여기 있습니다. 파라미터를 조금 옮겨도 맞힌 개수는 대개 그대로라 어느 쪽으로 옮겨야 할지 알려 주지 못합니다.

분류면 `['accuracy']`, 회귀면 `['mae']`를 적습니다. 목록이라 대괄호로 싸고, 회귀에 `accuracy`를 넣으면 오류는 안 나지만 뜻 없는 수가 찍힙니다. 케라스가 예측을 0.5를 기준으로 0과 1로 바꾼 뒤 정답과 같은지 세기 때문에, 모든 행을 정확히 맞혀도 1이 안 나올 수 있습니다.

이 자리는 문제 상황과 타깃을 주고 출력층과 손실함수를 적게 하거나, 지정한 조건으로 `compile` 줄을 쓰게 하는 꼴로 물을 수 있습니다.

## 연습 문제

1. 손글씨 숫자 0~9를 맞힌다. `y_train.shape`는 `(60000,)`이다. 출력층과 손실함수는?

   답. `Dense(10, activation='softmax')`와 `sparse_categorical_crossentropy`입니다. 갈래가 열이라 노드가 10개이고, 타깃이 열 하나짜리 정수입니다.

2. 1번에서 `y_train = to_categorical(y_train)`을 한 줄 더 실행했다. 무엇을 바꿔야 하는가?

   답. 손실함수만 `categorical_crossentropy`로 바꿉니다. 타깃이 `(60000, 10)`인 원핫이 됐고, 출력층은 갈래 수가 그대로라 바뀌지 않습니다.

3. 어떤 행의 정답이 1인데 sigmoid 출력이 0.6이었다. 이 행의 `binary_crossentropy`를 구하고, 정답이 0이었다면 얼마인지 쓰시오. ($$\ln 0.6 \approx -0.511$$, $$\ln 0.4 \approx -0.916$$)

   답. 정답이 1이면 약 0.511, 0이면 약 0.916입니다. 정답이 0일 때는 정답 쪽 확률이 $$1 - 0.6 = 0.4$$이므로 그것에 로그를 씌웁니다.

4. 아파트 가격을 예측하는 모델의 출력층으로 맞는 것은?\
   ① `Dense(1, activation='sigmoid')`\
   ② `Dense(1)`\
   ③ `Dense(1, activation='softmax')`\
   ④ `Dense(2, activation='softmax')`

   답. ②. 가격은 0과 1 사이가 아니므로 그대로 내보내야 합니다. ③은 언제나 1만 냅니다.

5. 이진 분류 모델의 출력층을 실수로 `Dense(1, activation='softmax')`라 적었다. 학습 데이터의 30%가 양성이면 학습 정확도는 얼마에 머무는가?

   답. 0.3입니다. 출력이 언제나 1이라 모든 행을 양성이라 부르고, 맞는 것은 실제 양성인 30%뿐입니다. 파라미터를 고쳐도 출력이 안 바뀌므로 에포크를 늘려도 그대로입니다.

6. 타깃이 1·2·3·4 네 등급인 데이터에 `Dense(4, activation='softmax')`와 `sparse_categorical_crossentropy`를 썼더니 라벨 값이 범위를 벗어났다는 오류가 났다. 까닭과 고치는 법은?

   답. 노드가 4개면 받는 번호는 0·1·2·3인데 타깃에 4가 있습니다. `LabelEncoder`를 쓰거나 타깃에서 1을 빼 0부터 시작하게 합니다.

7. 회귀 모델을 옵티마이저 adam, 손실 MSE, 지표 MAE로 컴파일하는 코드를 쓰시오.

   답. 지표는 목록으로 적습니다.

   ```python
   model.compile(optimizer='adam', loss='mse', metrics=['mae'])
   ```

문제의 갈래가 출력층을 정하고, 타깃의 모양이 손실함수를 정합니다. 이제 모델은 배울 준비가 됐고, 다음 노트에서 데이터를 몇 번, 몇 행씩 보여 주고 언제 멈출지를 정합니다.
