---
title: "교차 검증과 train-validation 분할"
description: "k-겹 교차 검증의 절차와 Spark의 CrossValidator·TrainValidationSplit을 견주고, 파이프라인과 함께 쓰는 순서, 그리드와 결합했을 때 학습되는 모델 수, 최종 재학습까지 계산으로 확인합니다."
kind: "개념"
pubDate: "2026-12-29"
---

지표를 정했으면 다음 질문은 어느 데이터에서 재느냐입니다. 학습에 쓴 데이터로 재면 외운 것을 다시 묻는 셈이라 점수가 부풀고, 따로 떼어 둔 데이터로 재면 그 조각이 우연히 쉬웠는지 어려웠는지에 점수가 흔들립니다. 교차 검증은 뒤쪽의 흔들림을 줄이는 방법이고, 그 값은 학습 횟수로 치릅니다. 이 노트의 계산은 거의 다 「모델을 몇 번 학습하는가」 하나로 모입니다.

## 데이터 분할

### 세 조각

모델을 만드는 데이터는 하는 일이 다른 셋으로 나뉩니다. 학습 데이터로는 모델의 계수를 배우고, **검증 데이터**로는 여러 설정 가운데 하나를 고르고, **테스트 데이터**로는 고른 모델의 성능을 마지막에 한 번 잽니다. 학습 전에 사람이 정하는 트리 깊이나 규제 강도 같은 설정을 **하이퍼파라미터**라 하며, 검증 데이터가 고르는 대상이 바로 이것입니다.

검증과 테스트를 가르는 까닭은 고르는 행위 자체가 점수를 부풀리기 때문입니다. 설정 100개를 검증 데이터로 재서 1등을 뽑으면, 그 1등에는 실력과 함께 그 조각에 우연히 잘 맞은 운도 섞여 있습니다. 한 번도 고르는 데 쓰지 않은 테스트 데이터만 그 운을 걷어 냅니다.

### 한 번 나누기의 약점

검증 조각을 한 번만 떼면 결과가 어느 행이 그 조각에 들어갔는지에 달립니다. 데이터가 수백만 행이면 어떻게 떼어도 비슷하지만, 수천 행이면 `seed`만 바꿔도 1등 설정이 바뀔 수 있습니다. 이 흔들림을 줄이려고 검증을 여러 번 되풀이하는 것이 교차 검증입니다.

## k-겹 교차 검증

### 절차

**k-겹 교차 검증**은 학습 데이터를 크기가 비슷한 k개의 조각으로 나누고, 조각마다 한 번씩 검증 역할을 맡기는 방법입니다. 이 조각 하나를 **폴드**라 부릅니다.

1. 학습 데이터를 무작위로 k개 폴드로 나눈다.
2. 첫 폴드를 빼 두고 나머지 k-1개로 모델을 학습한다.
3. 빼 둔 폴드에서 지표를 잰다.
4. 빼 두는 폴드를 바꿔 가며 k번 되풀이한다.
5. 지표 k개를 평균해 그 설정의 점수로 삼는다.

모든 행이 검증에 정확히 한 번, 학습에 k-1번 쓰입니다. 5겹이면 모델 하나가 데이터의 80%로 학습하고, 3겹이면 약 67%로 학습합니다. 테스트 데이터는 이 과정에 들어가지 않습니다.

### 평균 점수

두 설정을 3겹으로 재서 RMSE가 이렇게 나왔다고 합시다.

| 설정 | 폴드 1 | 폴드 2 | 폴드 3 | 평균 |
| --- | --- | --- | --- | --- |
| A | 20 | 22 | 24 | 22 |
| B | 18 | 19 | 32 | 23 |

첫 폴드만 봤다면 B를 골랐을 것이고, 셋을 평균하면 A가 낫습니다. 폴드 사이의 벌어짐도 정보입니다. A는 4, B는 14만큼 벌어져 있어 B는 데이터에 따라 성능이 크게 출렁이는 설정입니다.

### 무작위 폴드의 한계

폴드를 무작위로 나누는 것은 행끼리 서로 독립이라는 가정 위에 섭니다. 시간 순서가 있는 데이터를 무작위로 나누면 다음 달 기록으로 배워 지난달을 맞히는 꼴이 되고, 같은 고객의 기록이 학습과 검증에 갈라져 들어가면 그 고객을 외운 덕을 봅니다. 이럴 때는 폴드를 직접 정해야 하며, `CrossValidator`에는 폴드 번호가 든 열을 가리키는 `foldCol` 인자가 있습니다.

## Spark 튜닝 도구

### CrossValidator

**CrossValidator**는 k-겹 교차 검증을 하이퍼파라미터 조합마다 돌리고 가장 좋은 조합을 고르는 Spark ML의 추정기입니다. 넘기는 것이 셋입니다 — 학습할 추정기, 조합의 목록, 점수를 잴 평가기입니다.

```python
from pyspark.ml.tuning import CrossValidator, ParamGridBuilder
from pyspark.ml.evaluation import BinaryClassificationEvaluator

grid = (ParamGridBuilder()
        .addGrid(lr.regParam, [0.01, 0.1, 1.0])
        .addGrid(lr.elasticNetParam, [0.0, 0.5])
        .build())

cv = CrossValidator(
    estimator=pipeline,
    estimatorParamMaps=grid,
    evaluator=BinaryClassificationEvaluator(labelCol="churned"),
    numFolds=3,
    parallelism=3,
    seed=42,
)
cv_model = cv.fit(train_df)

cv_model.avgMetrics      # 조합마다 폴드 평균, 길이 6
cv_model.bestModel       # 가장 좋은 조합으로 다시 학습한 PipelineModel
```

`numFolds`의 기본값은 3이고, 동시에 학습할 모델 수인 `parallelism`의 기본값은 1입니다. `parallelism`을 올려도 학습되는 모델 수는 그대로이고 걸리는 시간만 줄어듭니다. 지표의 방향은 평가기가 알고 있어 따로 적지 않습니다.

### TrainValidationSplit

**TrainValidationSplit**은 데이터를 한 번만 나눠 조합마다 한 번씩만 재는 추정기입니다. 인자는 거의 같고 `numFolds` 자리에 학습 쪽 비율인 `trainRatio`(기본값 0.75)가 들어갑니다.

```python
from pyspark.ml.tuning import TrainValidationSplit

tvs = TrainValidationSplit(
    estimator=pipeline,
    estimatorParamMaps=grid,
    evaluator=BinaryClassificationEvaluator(labelCol="churned"),
    trainRatio=0.8,
    seed=42,
)
tvs_model = tvs.fit(train_df)
tvs_model.validationMetrics   # 조합마다 값 하나, 길이 6
```

### 비용과 분산

| | CrossValidator | TrainValidationSplit |
| --- | --- | --- |
| 조합마다 학습 횟수 | k번 | 1번 |
| 점수의 흔들림 | 작다(k번의 평균) | 크다(한 조각의 결과) |
| 검증에 쓰이는 행 | 모든 행 | 떼어 둔 조각만 |
| 점수를 담는 속성 | `avgMetrics` | `validationMetrics` |
| 맞는 상황 | 데이터가 적고 학습이 싸다 | 데이터가 크고 학습이 비싸다 |

둘은 비용과 추정의 분산을 맞바꿉니다. k를 키우면 모델 하나가 더 많은 데이터로 배워 실제 성능에 가까운 점수가 나오지만 학습 횟수가 그만큼 늘어납니다. 데이터가 아주 크면 한 조각만으로도 점수가 안정되므로 k배의 값을 치를 까닭이 줄어듭니다.

## 모델 수 계산

### 곱셈과 덧셈

그리드 탐색과 결합하면 학습 횟수는 조합 수와 폴드 수의 곱입니다. 여기에 마지막 재학습 한 번이 더해집니다.

$$
\text{학습 횟수} = (\text{조합 수}) \times k + 1
$$

위 코드는 조합이 $$3 \times 2 = 6$$ 개이고 3겹이므로 $$6 \times 3 = 18$$ 번 재고, 재학습까지 19번 학습합니다. TrainValidationSplit이면 $$6 \times 1 + 1 = 7$$ 번입니다. 문제가 「교차 검증 동안 학습되는 모델」을 물으면 18이고 「전부 합해」를 물으면 19이므로, 재학습을 넣는지 문장에서 확인합니다.

### 최종 재학습

폴드에서 학습한 모델들은 모두 데이터의 일부만 본 모델이라 점수를 재고 나면 버립니다. 가장 좋은 조합을 고른 뒤 그 조합으로 학습 데이터 전체에서 한 번 더 학습하는 일이 **재학습**(refit)이고, `bestModel`에 담기는 것이 이 모델입니다. 폴드 모델 가운데 점수가 가장 높은 하나를 꺼내 오는 것이 아닙니다.

scikit-learn의 `GridSearchCV`도 같습니다. `refit=True`가 기본값이라 끝나면 `best_estimator_`에 전체로 다시 학습한 모델이 담기고, `refit=False`를 주면 이 속성이 아예 생기지 않습니다. 재학습한 모델은 마지막으로 테스트 데이터에서 한 번 평가합니다.

```python
test_auc = BinaryClassificationEvaluator(labelCol="churned").evaluate(
    cv_model.transform(test_df)
)
```

## 파이프라인과 교차 검증

### 파이프라인을 감싸는 교차 검증

앞 노트의 `Pipeline`은 그 자체가 추정기이므로 `CrossValidator`의 `estimator`에 통째로 넣을 수 있습니다. 그러면 폴드마다 대치값·범주 번호·스케일러까지 학습 쪽 폴드에서만 새로 배웁니다. 검증 폴드의 통계가 전처리에 새지 않아 점수가 정직합니다. 값은 전처리도 학습 횟수만큼 되풀이된다는 것입니다. 위 예에서는 전처리도 19번 돕니다.

### 파이프라인 안의 교차 검증

거꾸로 `CrossValidator`를 파이프라인의 마지막 단계로 넣을 수도 있습니다.

```python
cv_lr = CrossValidator(estimator=lr, estimatorParamMaps=grid,
                       evaluator=BinaryClassificationEvaluator(labelCol="churned"), numFolds=3)
fast_pipeline = Pipeline(stages=[imputer, indexer, encoder, assembler, scaler, cv_lr])
```

전처리는 학습 데이터 전체로 한 번만 배우고 모델만 여러 번 학습하므로 빠릅니다. 대신 대치값과 스케일러가 나중에 검증이 될 행까지 보고 배운 상태라 데이터 누수가 생깁니다.

| | 교차 검증이 파이프라인을 감쌈 | 파이프라인 안에 교차 검증 |
| --- | --- | --- |
| 전처리 학습 횟수(6조합·3겹) | 19 | 1 |
| 누수 | 없다 | 있다 |
| 고르는 기준 | 점수의 정직함이 먼저일 때 | 전처리가 비싸고 누수의 영향이 작을 때 |

「누수를 막으려면」이라는 조건이 붙으면 앞쪽, 「전처리를 되풀이하지 않고 빠르게」라는 조건이 붙으면 뒤쪽입니다.

## 연습 문제

1. 랜덤 포레스트에서 `maxDepth` 3개, `numTrees` 3개, `minInstancesPerNode` 2개 값을 그리드로 묶고 `numFolds=5`인 `CrossValidator`를 돌립니다. 최종 재학습까지 합해 모델은 몇 번 학습됩니까?\
   ① 18\
   ② 41\
   ③ 90\
   ④ 91

   답. ④. 조합은 $$3 \times 3 \times 2 = 18$$ 개, 교차 검증 학습은 $$18 \times 5 = 90$$ 번, 재학습 한 번을 더해 91번입니다.

2. 1번과 같은 그리드를 `TrainValidationSplit`으로 돌리면 재학습까지 합해 몇 번입니까?\
   ① 18\
   ② 19\
   ③ 36\
   ④ 91

   답. ②. 조합마다 한 번씩 18번에 재학습 한 번입니다.

3. 4겹 교차 검증에서 모델 하나가 학습에 쓰는 데이터의 비율은?\
   ① 25%\
   ② 50%\
   ③ 75%\
   ④ 100%

   답. ③. 네 폴드 중 셋으로 학습하고 하나로 검증합니다.

4. `CrossValidatorModel`의 `bestModel`에 대한 설명으로 옳은 것은?\
   ① 폴드 모델 중 검증 점수가 가장 높은 하나다\
   ② 모든 폴드 모델의 예측을 평균하는 앙상블이다\
   ③ 가장 좋은 조합으로 학습 데이터 전체에서 다시 학습한 모델이다\
   ④ 테스트 데이터까지 합쳐 다시 학습한 모델이다

   답. ③. 폴드 모델은 점수를 재는 데만 쓰입니다. 테스트 데이터는 `fit`에 넘긴 적이 없습니다.

5. 데이터가 2억 행이고 모델 한 번 학습에 두 시간이 걸립니다. 조합 8개를 견주는 데 먼저 고려할 도구는?\
   ① `numFolds=10`인 `CrossValidator`\
   ② `TrainValidationSplit`\
   ③ 테스트 데이터로 조합 8개를 직접 견주기\
   ④ 학습 데이터에서 점수를 재기

   답. ②. 데이터가 커서 한 조각의 점수도 안정적이고, 학습이 비싸 10겹은 80번을 학습해야 합니다. ③은 테스트 데이터를 고르는 데 써 버립니다.

6. `StandardScaler`와 `LogisticRegression`을 묶은 파이프라인을 튜닝합니다. 스케일러가 검증 폴드의 통계를 보지 않게 하는 구성은?\
   ① 전체 데이터에 스케일러를 `fit`한 뒤 `CrossValidator(estimator=lr)`\
   ② `Pipeline(stages=[scaler, CrossValidator(estimator=lr)])`\
   ③ `CrossValidator(estimator=Pipeline(stages=[scaler, lr]))`\
   ④ `parallelism`을 폴드 수와 같게 맞춘다

   답. ③. 파이프라인을 통째로 감싸야 폴드마다 스케일러를 새로 배웁니다. ①과 ②는 스케일러가 검증이 될 행까지 봅니다.

7. 교차 검증에 대한 설명으로 옳은 것을 **둘** 고르시오.\
   ① 폴드 수를 늘리면 학습되는 모델 수가 늘어난다\
   ② `parallelism`을 올리면 학습되는 모델 수가 줄어든다\
   ③ 각 행은 검증에 정확히 한 번 쓰인다\
   ④ 교차 검증을 하면 테스트 데이터가 필요 없다\
   ⑤ 시간 순서가 있는 데이터일수록 무작위 폴드가 알맞다

   답. ①과 ③. `parallelism`은 시간만 줄입니다. 조합을 고르는 데 쓴 점수는 부풀어 있으므로 테스트 데이터가 따로 필요하고, 시계열에 무작위 폴드를 쓰면 미래로 과거를 맞히게 됩니다.

교차 검증은 학습 횟수를 k배로 치르고 점수의 흔들림을 줄이는 거래입니다. 조합 수에 폴드 수를 곱하고 재학습 한 번을 더하는 계산과, 파이프라인을 통째로 감싸야 누수가 막힌다는 순서를 함께 챙깁니다.
