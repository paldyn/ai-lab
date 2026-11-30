---
title: "랜덤포레스트와 부스팅 계열 모델"
description: "AICE Associate AI 모델링에서 트리를 묶는 배깅과 부스팅을 갈라 봅니다. RandomForestClassifier의 n_estimators, XGBoost·LightGBM 쓰는 법, feature_importances_ 읽기를 연습 문제 7개로 짚습니다."
kind: "개념"
pubDate: "2026-12-01"
---

앞 노트의 결정트리는 이해하기 쉽지만 혼자서는 불안정합니다. 학습 데이터가 몇 행만 바뀌어도 첫 갈림이 달라지고, 그 아래가 통째로 바뀝니다. 그래서 실무에서도 시험에서도 트리는 대개 여러 그루를 묶어 씁니다. 모델 여럿의 예측을 모아 하나의 답을 내는 방법을 **앙상블**이라 부릅니다.

트리를 묶는 방식은 크게 둘입니다. 서로 모르는 트리를 나란히 세우는 배깅과, 앞 트리의 실수를 뒤 트리가 메우도록 차례로 잇는 부스팅입니다. 랜덤포레스트가 앞쪽, XGBoost와 LightGBM이 뒤쪽의 대표입니다.

## 배깅과 부스팅

### 배깅

**배깅**은 학습 데이터에서 행을 **복원 추출**로 다시 뽑아 여러 벌의 데이터를 만들고, 벌마다 모델을 따로 학습시킨 뒤 예측을 모으는 방식입니다. 복원 추출은 한 번 뽑은 행을 다시 넣고 뽑는 것이라, 한 벌 안에 같은 행이 두 번 들어가기도 하고 어떤 행은 빠지기도 합니다. 이렇게 뽑은 표본을 부트스트랩 표본이라 부르고, 배깅(bagging)이라는 이름이 bootstrap aggregating의 줄임입니다.

모델들이 서로 다른 데이터를 보고 따로 배우므로 저마다의 실수가 제각각이고, 모으면 실수가 서로 상쇄됩니다. 그래서 배깅은 모델이 데이터에 따라 흔들리는 정도, 곧 **분산**을 줄입니다. 따로 학습하므로 여러 코어에서 동시에 돌릴 수도 있습니다.

### 부스팅

**부스팅**은 모델을 하나씩 차례로 만들되, 다음 모델이 앞 모델들이 틀린 부분을 더 잘 맞히도록 학습시키는 방식입니다. 회귀라면 앞 모델의 예측과 정답의 차이, 곧 잔차를 다음 트리가 맞히고, 그 예측을 조금씩 더해 갑니다. 조금씩 더할 때 곱하는 비율이 `learning_rate`입니다.

예를 들어 정답이 50이고 첫 단계 예측이 40이면 잔차가 10입니다. 둘째 트리가 그 10을 맞히고 `learning_rate`가 0.1이면 예측은 $$40 + 0.1 \times 10 = 41$$로 한 걸음 다가갑니다. 이 걸음을 수백 번 되풀이합니다.

부스팅은 단순한 모델이 놓치는 것을 계속 메우므로 모델이 정답에서 체계적으로 빗나가는 정도, 곧 **편향**을 줄입니다. 대신 앞 트리가 끝나야 다음 트리를 만들 수 있어 트리 사이는 차례로 돌아갑니다.

### 두 방식 견주기

| 구분 | 배깅 | 부스팅 |
| --- | --- | --- |
| 트리 사이 관계 | 독립, 나란히 | 차례로, 앞의 실수를 메움 |
| 데이터 | 복원 추출로 다시 뽑은 표본 | 전체를 쓰되 틀린 쪽에 무게 |
| 주로 줄이는 것 | 분산 | 편향 |
| 모으는 법 | 투표·평균 | 단계별 예측을 더함 |
| 대표 | `RandomForestClassifier` | `XGBClassifier`, `LGBMClassifier` |

## RandomForestClassifier

### 피처 뽑기

랜덤포레스트는 배깅에 무작위를 하나 더 얹습니다. 트리가 마디에서 갈림을 고를 때 모든 피처를 살피지 않고 피처 일부만 무작위로 뽑아 그 안에서 고릅니다. 분류에서는 기본으로 피처 수의 제곱근만큼을 뽑습니다(`max_features='sqrt'`). 강한 피처 하나가 모든 트리의 첫 갈림을 차지하면 트리들이 서로 닮아 모으는 효과가 줄어드는데, 피처를 뽑으면 트리들이 서로 달라집니다.

### n_estimators

`n_estimators`는 묶는 트리의 수이고 기본값은 100입니다. 늘릴수록 예측이 안정되지만 어느 수부터는 점수가 거의 멎고 학습 시간만 늘어납니다. 트리가 많다고 과적합이 심해지지는 않는다는 점이 부스팅과 다릅니다.

```python
from sklearn.ensemble import RandomForestClassifier

rf = RandomForestClassifier(n_estimators=200, max_depth=8, random_state=42)
rf.fit(X_train, y_train)
print(rf.score(X_test, y_test))
```

### 투표

분류 랜덤포레스트는 트리마다 갈래 확률을 내고 그 평균이 `predict_proba`가 됩니다. `predict`는 평균 확률이 가장 큰 갈래입니다. 트리들이 저마다 확실하게 한 갈래를 말하는 경우라면 다수결과 같습니다 — 트리 다섯 중 셋이 1이라 하면 1일 확률이 0.6이고 답은 1입니다.

## XGBoost

### XGBClassifier

**XGBoost**는 부스팅을 빠르고 규제가 들어간 꼴로 구현한 라이브러리입니다. 사이킷런 밖의 패키지라 `xgboost`에서 가져오지만, 사이킷런과 같은 `fit`·`predict`·`predict_proba`·`score` 틀을 따릅니다.

```python
from xgboost import XGBClassifier

xgb = XGBClassifier(n_estimators=300, learning_rate=0.05, max_depth=4,
                    random_state=42)
xgb.fit(X_train, y_train)
print(xgb.score(X_test, y_test))
```

회귀는 `XGBRegressor`로 바꾸면 됩니다. 하나 조심할 것은 타깃입니다. `XGBClassifier`는 타깃이 0부터 시작하는 정수여야 해서 「Yes/No」 같은 문자열 타깃을 그대로 넣으면 「Invalid classes inferred」 오류가 납니다. 앞 노트의 `LabelEncoder`나 `map`으로 0·1로 바꾸고 넣습니다.

### learning_rate와 n_estimators

부스팅의 두 손잡이는 짝으로 움직입니다. `learning_rate`를 작게 두면 한 걸음이 작아 트리를 더 많이 쌓아야 정답에 닿고, 크게 두면 적은 트리로 빨리 닿지만 지나쳐 과적합하기 쉽습니다. 그래서 「`learning_rate`를 낮추고 `n_estimators`를 늘린다」가 한 묶음의 조정입니다. 랜덤포레스트와 달리 부스팅은 트리를 지나치게 쌓으면 학습 데이터의 잡음까지 메워 과적합합니다.

## LightGBM

### LGBMClassifier

**LightGBM**은 같은 부스팅을 더 빠르게 돌리도록 만든 라이브러리입니다. 패키지 이름은 `lightgbm`이고 모델 이름은 `LGBMClassifier`·`LGBMRegressor`입니다. 「LightGBMClassifier」가 아니라는 점이 임포트 줄에서 헷갈리기 쉽습니다.

```python
from lightgbm import LGBMClassifier

lgbm = LGBMClassifier(n_estimators=300, learning_rate=0.05, random_state=42)
lgbm.fit(X_train, y_train)
print(lgbm.score(X_test, y_test))
```

### 잎 중심 성장

LightGBM이 빠른 까닭 하나는 트리를 키우는 순서입니다. XGBoost는 기본으로 같은 깊이의 마디를 고르게 갈라 한 층씩 내려가는데, LightGBM은 오차를 가장 많이 줄이는 잎 하나를 골라 그 잎부터 가릅니다. 이것을 잎 중심 성장(leaf-wise)이라 부릅니다. 같은 수의 갈림으로 오차를 더 빨리 줄이지만 한쪽으로 깊게 자라 과적합하기 쉬워서, 크기를 잎의 수 `num_leaves`(기본값 31)로 묶습니다.

| 라이브러리 | 패키지 | 분류 모델 | 트리 성장 |
| --- | --- | --- | --- |
| XGBoost | `xgboost` | `XGBClassifier` | 층 단위(깊이 순) |
| LightGBM | `lightgbm` | `LGBMClassifier` | 잎 단위 |

## feature_importances_

### 중요도 읽기

트리 계열 모델은 학습 뒤 `feature_importances_` 속성을 가집니다. 피처마다 갈림에 쓰여 불순도나 오차를 얼마나 줄였는지를 모아 합이 1이 되도록 나눈 값이고, 차례는 학습에 넣은 열 차례입니다. 랜덤포레스트·XGBoost·LightGBM 모두 이 이름을 씁니다. 선형 모델에는 없고 대신 `coef_`가 있습니다.

값이 클수록 모델이 그 피처에 많이 기댔다는 뜻이지, 그 피처가 타깃을 올리는지 내리는지는 말하지 않습니다. 방향이 없는 크기라는 점이 선형 모델의 계수와 다릅니다.

### 열 이름 짝짓기

배열만 찍으면 어느 피처인지 모르므로 열 이름과 짝지어 정렬합니다.

```python
import pandas as pd

imp = pd.Series(rf.feature_importances_, index=X_train.columns)
print(imp.sort_values(ascending=False).head(5))
```

`X_train`이 스케일러를 거쳐 넘파이 배열이 되었으면 `.columns`가 없으니 분할 전 데이터프레임 `X`의 `.columns`를 씁니다. 막대그래프로 보이라는 요구라면 `imp.sort_values().plot(kind='barh')`처럼 판다스의 그리기를 이어 붙입니다.

이 자리는 이런 꼴로 물을 수 있습니다. 배깅과 부스팅의 설명을 짝짓게 하거나, 패키지와 모델 이름을 채우게 하거나, 중요도 상위 피처를 뽑는 코드를 쓰게 하는 식입니다.

## 연습 문제

1. 다음 중 배깅에 대한 설명은?\
   ① 앞 모델이 틀린 데이터에 무게를 실어 다음 모델을 학습한다\
   ② 복원 추출로 뽑은 표본마다 모델을 따로 학습해 결과를 모은다\
   ③ `learning_rate`만큼 예측을 조금씩 더해 간다\
   ④ 주로 편향을 줄인다

   답. ②. ①·③·④는 부스팅의 설명입니다. 배깅은 모델을 서로 독립으로 학습시켜 주로 분산을 줄입니다.

2. 트리 다섯으로 된 랜덤포레스트에서 트리들이 한 행에 대해 1·1·0·1·0이라 답했다(각 트리는 한 갈래에 확률 1을 준다). `predict_proba`의 1일 확률과 `predict`의 답은?

   답. 1이라 한 트리가 셋이므로 1일 확률은 $$3 / 5 = 0.6$$이고 `predict`는 1입니다.

3. 회귀 부스팅에서 한 행의 정답이 80, 지금까지의 예측이 70이다. 다음 트리가 잔차를 정확히 맞히고 `learning_rate`가 0.2라면 갱신된 예측은?

   답. 잔차가 $$80 - 70 = 10$$이므로 $$70 + 0.2 \times 10 = 72$$입니다.

4. 피처 넷인 랜덤포레스트의 `feature_importances_`가 `[0.42, 0.25, 0.18, ㉠]`이다. ㉠은?

   답. 중요도의 합은 1이므로 $$1 - (0.42 + 0.25 + 0.18) = 0.15$$입니다.

5. 다음 코드의 빈칸을 채우시오.\
   `from ㉠ import LGBMClassifier`\
   `from xgboost import ㉡`

   답. ㉠ `lightgbm`, ㉡ `XGBClassifier`. LightGBM의 분류 모델은 `LGBMClassifier`이고 패키지는 `lightgbm`입니다.

6. 타깃이 「Yes」·「No」 문자열인 데이터로 `XGBClassifier().fit(X_train, y_train)`을 돌렸더니 오류가 났다. 원인과 고치는 코드 한 줄을 쓰시오.

   답. `XGBClassifier`는 타깃이 0부터 시작하는 정수여야 하는데 문자열이 들어갔습니다. 학습 전에 0·1로 바꿉니다.

   ```python
   y_train = y_train.map({'No': 0, 'Yes': 1})
   ```

7. 학습된 랜덤포레스트 `rf`에서 중요도가 가장 큰 피처 세 개의 이름과 값을 찍는 코드를 쓰시오. 피처 이름은 `X_train.columns`에 있다.

   답. 중요도를 열 이름과 짝지어 큰 순으로 정렬합니다.

   ```python
   imp = pd.Series(rf.feature_importances_, index=X_train.columns)
   print(imp.sort_values(ascending=False).head(3))
   ```

나란히 세워 흔들림을 줄이는 배깅, 차례로 이어 빗나감을 메우는 부스팅 — 이 한 줄이 서면 하이퍼파라미터가 왜 그렇게 움직이는지가 따라옵니다. 모델을 만들었으면 다음은 그 예측이 얼마나 맞는지를 숫자로 재는 일이고, 회귀 지표부터 봅니다.
