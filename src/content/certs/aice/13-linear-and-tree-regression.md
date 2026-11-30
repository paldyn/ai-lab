---
title: "선형 회귀와 트리 기반 회귀"
description: "AICE Associate AI 모델링에서 숫자를 맞히는 모델 다섯을 갈라 봅니다. LinearRegression의 coef_·intercept_, Ridge·Lasso 규제, 회귀 트리와 랜덤포레스트를 한 틀로 돌리고 연습 문제 7개로 확인합니다."
kind: "개념"
pubDate: "2026-12-01"
---

앞 노트에서 타깃을 세어 회귀인지 분류인지 갈랐습니다. 이번에는 회귀 쪽, 곧 집값이나 사용량처럼 숫자의 크기를 맞히는 모델을 하나씩 꺼냅니다. 사이킷런의 회귀 모델은 크게 두 집안으로 나뉩니다. 피처에 무게를 곱해 더하는 **선형 모델**과, 조건으로 데이터를 갈라 내려가는 **트리 모델**입니다.

두 집안은 쓰는 틀이 같습니다 — 만들고, `fit`하고, `predict`하고, `score`로 R²를 봅니다. 다른 것은 모델 안에 무엇이 남는가입니다. 선형 모델은 계수라는 숫자 몇 개를 남기고, 트리 모델은 갈림 규칙의 나무를 남깁니다. 그 차이가 해석하는 법과 잘 맞는 데이터를 가릅니다.

## 선형 회귀

### 직선의 식

**선형 회귀**는 피처마다 무게를 하나씩 붙여 곱하고 다 더한 값으로 타깃을 맞히는 모델입니다. 피처가 면적 하나뿐이면 식은 직선입니다.

$$\hat{y} = w x + b$$

여기서 $$w$$는 면적이 1 늘 때 예측이 얼마 느는지를 말하는 기울기이고, $$b$$는 면적이 0일 때의 값, 곧 절편입니다. 피처가 여럿이면 각자의 무게를 곱해 더할 뿐 틀은 같습니다.

$$\hat{y} = w_1 x_1 + w_2 x_2 + \cdots + w_k x_k + b$$

학습은 이 무게들을 정하는 일입니다. `LinearRegression`은 학습 데이터에서 예측과 정답의 차이를 제곱해 더한 값이 가장 작아지는 무게를 찾는데, 이 방식을 **최소제곱법**이라 부릅니다. 정해진 무게는 이후 예측 때 읽기만 합니다.

### coef_와 intercept_

학습이 끝난 모델은 찾은 무게를 속성으로 들고 있습니다. 이름 끝의 밑줄은 「`fit`을 거친 뒤에야 생기는 값」이라는 사이킷런의 표시입니다.

```python
from sklearn.linear_model import LinearRegression

lr = LinearRegression()
lr.fit(X_train, y_train)
print(lr.coef_)        # 피처마다 하나씩, 열 차례대로
print(lr.intercept_)   # 숫자 하나
print(lr.score(X_test, y_test))   # R²
```

`coef_`는 피처 수만큼의 값이 든 배열이고 차례는 `X_train`의 열 차례를 따릅니다. 그래서 어느 피처의 계수인지 보려면 열 이름과 짝지어 찍습니다.

```python
import pandas as pd
print(pd.Series(lr.coef_, index=X_train.columns))
```

### 계수 읽기

계수의 부호는 방향을, 크기는 세기를 말합니다. 면적의 계수가 0.8이면 면적이 1 늘 때 다른 피처를 그대로 둔 채 예측이 0.8 오릅니다. 다만 크기를 피처끼리 견줄 때는 조심합니다. 면적은 수십, 방 수는 한 자리라 단위가 다르면 계수의 크기도 단위를 따라 달라지기 때문입니다. 앞 노트의 `StandardScaler`로 피처를 같은 눈금에 맞춘 뒤라야 계수 크기를 중요도처럼 견줄 수 있습니다.

## 규제

### Ridge

피처가 많거나 서로 비슷한 피처가 섞여 있으면 선형 회귀의 계수가 지나치게 커지며 학습 데이터에만 맞춰집니다. 학습 데이터 점수는 높은데 평가 데이터 점수가 떨어지는 이 현상이 **과적합**입니다. 이를 누르려고 계수의 크기 자체에 벌점을 매기는 것이 **규제**입니다.

`Ridge`는 계수를 제곱해 더한 값을 벌점으로 겁니다. 이것을 L2 규제라 부릅니다. 오차를 줄이면서 계수도 작게 두어야 하므로 계수가 전체적으로 0 쪽으로 줄어들지만, 정확히 0이 되는 일은 드뭅니다.

### Lasso

`Lasso`는 계수의 절댓값을 더한 값을 벌점으로 겁니다. 이것이 L1 규제입니다. 절댓값 벌점은 쓸모가 적은 피처의 계수를 정확히 0으로 만들어 버리는 성질이 있어서, 학습이 끝난 뒤 `coef_`에 0이 섞여 나옵니다. 계수가 0인 피처는 예측에 아무 몫도 안 하므로 Lasso는 피처를 저절로 골라 주는 셈입니다.

| 모델 | 벌점 | 계수의 모습 | 쓰임 |
| --- | --- | --- | --- |
| `LinearRegression` | 없음 | 그대로 | 기준선 |
| `Ridge` | 계수 제곱의 합(L2) | 고르게 줄어든다 | 비슷한 피처가 많을 때 |
| `Lasso` | 계수 절댓값의 합(L1) | 일부가 0이 된다 | 쓸 피처를 추리고 싶을 때 |

### alpha

벌점의 세기는 `alpha`가 정하고, 두 모델 다 기본값이 1.0입니다. `alpha`를 키우면 계수가 더 작아지고, 너무 키우면 모든 계수가 0 근처로 눌려 예측이 평균 하나에 가까워집니다. 0에 가깝게 두면 벌점이 사라져 `LinearRegression`과 같아집니다.

```python
from sklearn.linear_model import Ridge, Lasso

ridge = Ridge(alpha=1.0).fit(X_train, y_train)
lasso = Lasso(alpha=0.1).fit(X_train, y_train)
print((lasso.coef_ == 0).sum())   # 0이 된 계수의 수
```

규제는 계수 크기에 벌점을 매기므로 피처의 눈금이 다르면 공평하지 않습니다. 단위가 큰 피처는 계수가 원래 작아 벌점을 덜 받기 때문입니다. 그래서 Ridge와 Lasso 앞에는 스케일링을 거는 것이 기본입니다.

## 결정트리 회귀

### 가지와 잎

**결정트리**는 「면적 ≤ 84」처럼 피처 하나와 기준값 하나로 데이터를 둘로 가르고, 갈린 쪽을 다시 가르기를 되풀이하는 모델입니다. 갈림이 일어나는 자리를 마디, 더는 안 갈리는 끝을 **잎**이라 부릅니다. 회귀에서 잎의 예측값은 그 잎에 떨어진 학습 데이터 타깃의 평균입니다. 새 행이 들어오면 조건을 따라 내려가 도착한 잎의 평균을 답합니다.

갈 기준은 갈린 두 쪽 안에서 타깃이 얼마나 고르게 모이는가로 정합니다. 회귀 트리는 기본으로 각 쪽의 제곱오차가 가장 작아지는 갈림을 고릅니다.

```python
from sklearn.tree import DecisionTreeRegressor

dt = DecisionTreeRegressor(max_depth=4, random_state=42)
dt.fit(X_train, y_train)
print(dt.score(X_test, y_test))
```

### 계단 모양 예측

잎마다 값이 하나이므로 트리의 예측은 매끈한 직선이 아니라 계단입니다. 잎이 여덟이면 내놓을 수 있는 값도 여덟 가지뿐이고, 학습 데이터의 범위 밖 값은 맞히지 못합니다. 대신 「면적이 일정 크기를 넘으면 값이 뛴다」처럼 직선으로는 못 그리는 관계를 잡고, 피처의 눈금에 영향을 받지 않아 스케일링이 없어도 됩니다.

### max_depth

트리는 내버려 두면 잎마다 학습 데이터가 한두 행만 남을 때까지 갈라 학습 데이터를 거의 외워 버립니다. 그래서 `max_depth`로 내려갈 깊이의 상한을 둡니다. 깊이가 $$d$$면 잎은 최대 $$2^d$$개입니다. `min_samples_leaf`로 잎에 남을 최소 행 수를 정해 같은 효과를 낼 수도 있습니다.

## 랜덤포레스트 회귀

### 트리의 평균

트리 하나는 데이터가 조금만 바뀌어도 갈림이 크게 달라지는 불안정한 모델입니다. **랜덤포레스트**는 트리를 여럿 만들되 저마다 학습 데이터를 무작위로 다시 뽑아 쓰게 하고, 그 예측을 모아 답하는 모델입니다. 회귀에서는 트리들의 예측을 평균합니다. 트리 하나하나는 들쭉날쭉해도 평균을 내면 흔들림이 서로 상쇄됩니다.

```python
from sklearn.ensemble import RandomForestRegressor

rf = RandomForestRegressor(n_estimators=100, random_state=42)
rf.fit(X_train, y_train)
print(rf.score(X_test, y_test))
```

모듈이 `sklearn.tree`가 아니라 `sklearn.ensemble`인 것은 트리 여러 개를 묶은 앙상블이기 때문입니다. 묶는 방식의 자세한 이야기는 다음다음 노트에서 분류 모델과 함께 다룹니다.

### 하이퍼파라미터

학습이 정하는 계수와 달리 사람이 모델을 만들 때 정해 주는 값을 **하이퍼파라미터**라 부릅니다. 랜덤포레스트에서 먼저 만지는 것은 셋입니다.

- `n_estimators` — 묶는 트리의 수. 기본값 100
- `max_depth` — 트리 하나하나의 깊이 상한
- `random_state` — 무작위 뽑기를 고정해 실행할 때마다 같은 결과를 낸다

트리를 늘리면 점수가 오르다가 어느 수부터 멎고 시간만 늘어납니다. 답안 코드에 `random_state`를 적으라는 요구가 있으면 빼먹지 않습니다. 빼면 돌릴 때마다 점수가 조금씩 달라집니다.

## 모델 비교

### 한 틀로 돌리기

다섯 모델이 같은 메서드를 쓰므로 사전에 담아 한 반복문으로 견줄 수 있습니다.

```python
models = {
    'linear': LinearRegression(),
    'ridge': Ridge(alpha=1.0),
    'lasso': Lasso(alpha=0.1),
    'tree': DecisionTreeRegressor(max_depth=4, random_state=42),
    'forest': RandomForestRegressor(n_estimators=100, random_state=42),
}
for name, m in models.items():
    m.fit(X_train, y_train)
    print(name, round(m.score(X_test, y_test), 3))
```

점수는 반드시 평가 데이터로 봅니다. 학습 데이터 점수만 보면 깊은 트리가 늘 1.0에 가깝게 나와 가장 좋아 보입니다.

### 고르는 기준

| 갈래 | 모델 | 스케일링 | 남는 것 |
| --- | --- | --- | --- |
| 선형 | `LinearRegression` `Ridge` `Lasso` | 규제가 있으면 필요 | `coef_` `intercept_` |
| 트리 | `DecisionTreeRegressor` `RandomForestRegressor` | 필요 없음 | `feature_importances_` |

계수로 「무엇이 얼마만큼」을 설명해야 하면 선형 쪽이고, 관계가 굽어 있거나 점수가 먼저면 트리 쪽입니다. 트리 계열에는 `coef_`가 없고 대신 피처마다 갈림에 쓰인 몫을 담은 `feature_importances_`가 있습니다.

이 자리는 이런 꼴로 물을 수 있습니다. 모델 이름을 주고 임포트 줄과 학습 코드를 쓰게 하거나, `coef_`·`intercept_`를 주고 예측값을 계산하게 하거나, Ridge와 Lasso 중 계수를 0으로 만드는 쪽을 고르게 하는 식입니다.

## 연습 문제

1. 피처가 면적 하나인 `LinearRegression`의 `coef_`가 `[3.0]`, `intercept_`가 `10.0`이다. 면적이 4인 집의 예측값은?

   답. $$3.0 \times 4 + 10.0 = 22.0$$입니다.

2. 피처가 둘인 선형 회귀의 `coef_`가 `[2.0, -1.5]`, `intercept_`가 `5.0`이다. 피처 값이 `(10, 4)`인 행의 예측값은?

   답. $$2.0 \times 10 + (-1.5) \times 4 + 5.0 = 20 - 6 + 5 = 19.0$$입니다.

3. 학습이 끝난 뒤 `coef_`의 일부가 정확히 0이 되는 성질로 피처를 저절로 골라 주는 모델은?\
   ① `LinearRegression`\
   ② `Ridge`\
   ③ `Lasso`\
   ④ `DecisionTreeRegressor`

   답. ③. Lasso의 절댓값 벌점(L1)은 쓸모가 적은 피처의 계수를 0으로 만듭니다. Ridge는 계수를 줄이기만 하고, 트리에는 `coef_`가 없습니다.

4. `DecisionTreeRegressor`의 한 잎에 학습 데이터 타깃 12·15·18이 떨어졌다. 이 잎에 도착한 새 행의 예측값은?

   답. 잎에 떨어진 타깃의 평균이므로 $$(12 + 15 + 18) / 3 = 15$$입니다.

5. 트리 셋으로 된 `RandomForestRegressor`가 한 행에 대해 각 트리에서 20·24·25를 예측했다. 모델의 최종 예측값은?

   답. 회귀 랜덤포레스트는 트리들의 예측을 평균하므로 $$(20 + 24 + 25) / 3 = 23$$입니다.

6. `max_depth=3`인 결정트리가 가질 수 있는 잎의 최대 수는?

   답. 마디마다 둘로 갈리므로 $$2^3 = 8$$개입니다.

7. 다음 코드의 빈칸 ㉠·㉡에 들어갈 것을 쓰시오.\
   `from sklearn.㉠ import RandomForestRegressor`\
   `rf = RandomForestRegressor(㉡=200, random_state=42)`

   답. ㉠ `ensemble`, ㉡ `n_estimators`. 트리를 묶은 앙상블이라 `sklearn.ensemble`에 있고, 묶는 트리의 수가 `n_estimators`입니다.

선형 모델은 계수를, 트리 모델은 갈림을 남긴다는 것 하나만 쥐고 있으면 나머지가 따라옵니다. 다음 노트는 같은 두 집안이 갈래를 맞히는 분류 쪽에서 어떻게 바뀌는지 봅니다.
