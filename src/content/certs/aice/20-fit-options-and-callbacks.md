---
title: "fit 옵션과 콜백으로 학습 돌리기"
description: "AICE Associate AI 모델링에서 케라스 모델을 학습시키는 단계입니다. epochs와 batch_size, 검증 데이터 두 방식, EarlyStopping의 patience와 restore_best_weights, ModelCheckpoint를 연습 문제 7개로 확인합니다."
kind: "개념"
pubDate: "2026-12-29"
---

층을 쌓고 컴파일까지 마쳤으면 남은 것은 `fit`입니다. 사이킷런의 `fit`은 학습 데이터와 정답만 받으면 끝났지만, 케라스의 `fit`은 데이터를 몇 번 되풀이해 보여 줄지, 한 번에 몇 행씩 볼지, 무엇을 보고 멈출지를 함께 받습니다. 이번 노트는 그 옵션을 하나씩 가르고, 가장 좋았던 순간에 멈추는 장치를 답니다.

완성된 꼴을 먼저 보고 시작합니다.

```python
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint

es = EarlyStopping(monitor='val_loss', patience=5, restore_best_weights=True)
mc = ModelCheckpoint('best.keras', monitor='val_loss', save_best_only=True)

history = model.fit(X_train, y_train,
                    epochs=100, batch_size=32,
                    validation_data=(X_valid, y_valid),
                    callbacks=[es, mc], verbose=1)
```

## 에포크와 배치

### epochs

**에포크**는 학습 데이터 전체를 한 번 다 보는 단위입니다. 파라미터는 조금씩 옮겨 가며 고쳐지므로 한 번 봐서는 덜 배우고, 여러 번 되풀이해야 손실이 내려갑니다. `epochs=100`은 전체를 백 번 본다는 뜻입니다. 안 적으면 1이라 한 번 보고 끝납니다.

많을수록 좋은 것은 아닙니다. 어느 지점부터는 학습 데이터를 외우기 시작해 새 데이터에서는 오히려 나빠집니다. 그 지점을 미리 알 수 없어 뒤의 `EarlyStopping`이 필요합니다.

### batch_size

전체를 한꺼번에 보고 한 번 고치는 대신, 몇 행씩 묶어 볼 때마다 고칩니다. 그 묶음이 **배치**이고 `batch_size`가 묶음의 행 수입니다. 기본값은 32입니다.

한 에포크 동안 파라미터를 고치는 횟수는 이렇습니다.

$$\text{에포크당 갱신 횟수} = \lceil \text{학습 행 수} / \text{배치 크기} \rceil$$

800행을 32행씩 보면 25번입니다. 딱 나누어떨어지지 않으면 남은 행으로 한 번 더 고치므로 올림합니다. 에포크가 10이면 모두 250번 고칩니다.

배치를 키우면 한 에포크가 빨리 끝나지만 고치는 횟수가 줄고 메모리를 더 씁니다. 줄이면 자주 고치는 대신 묶음마다 방향이 들쭉날쭉해집니다.

### verbose

`verbose`는 학습 과정을 얼마나 찍을지입니다. 결과에는 영향이 없습니다.

| 값 | 찍는 것 |
| --- | --- |
| 0 | 아무것도 안 찍음 |
| 1 | 진행 막대와 손실·지표 |
| 2 | 에포크마다 한 줄 |

진행 막대 앞의 `25/25`는 행 수가 아니라 배치의 수입니다. 800행인데 25가 찍혔다고 데이터가 빠진 것이 아닙니다.

## 검증 데이터

### validation_data

학습 손실만 보면 외우고 있는지 배우고 있는지 알 수 없습니다. 그래서 학습에 쓰지 않은 데이터로 에포크마다 한 번씩 재 보는데, 이것이 **검증 데이터**입니다. 재기만 하고 파라미터는 고치지 않습니다. 이미 떼어 둔 것이 있으면 튜플로 넘깁니다.

```python
model.fit(X_train, y_train, epochs=20, validation_data=(X_valid, y_valid))
```

로그에 `val_`로 시작하는 값이 생깁니다. `loss`와 `accuracy`가 학습 데이터 것이고 `val_loss`와 `val_accuracy`가 검증 데이터 것입니다.

### validation_split

떼어 둔 것이 없으면 비율을 적어 학습 데이터에서 잘라 쓰게 합니다.

```python
model.fit(X_train, y_train, epochs=20, validation_split=0.2)
```

1,000행에 0.2면 800행으로 학습하고 200행으로 검증합니다. 조심할 것은 자르는 자리입니다. 섞지 않고 맨 뒤에서 잘라 냅니다. `fit`의 `shuffle=True`는 자르고 남은 학습 행을 에포크마다 섞는 것이라 이 자르기를 돕지 않습니다. 타깃 순으로 정렬된 데이터라면 검증 쪽에 한 갈래만 몰릴 수 있습니다. `train_test_split`을 거친 `X_train`은 이미 섞여 있어 괜찮습니다.

| | `validation_data` | `validation_split` |
| --- | --- | --- |
| 받는 것 | `(X, y)` 튜플 | 0과 1 사이 비율 |
| 고르는 행 | 내가 넘긴 것 | 학습 데이터의 맨 뒤 |
| 학습 행 수 | 그대로 | 비율만큼 줄어듦 |

둘 다 적으면 `validation_data`가 이깁니다.

### 평가 데이터와의 구분

검증 점수를 보며 멈출 때를 정했다면 그 데이터는 모델 고르기에 이미 쓰인 것입니다. 엄밀하게는 마지막 점수를 낼 평가 데이터를 따로 남겨 둡니다. 다만 시험 문항이 `validation_data`에 `X_test`를 넣으라고 적었으면 문항의 지시를 따릅니다.

## EarlyStopping

### monitor와 patience

**콜백**은 학습 도중 정해진 때마다 케라스가 불러 주는 부품입니다. `EarlyStopping`은 에포크가 끝날 때마다 값 하나를 지켜보다가 더 나아지지 않으면 학습을 멈춥니다. 지켜볼 값이 `monitor`이고 기본은 `'val_loss'`입니다.

`patience`는 나아지지 않는 것을 몇 에포크까지 참을지입니다. 기준은 직전 에포크가 아니라 지금까지의 최고 기록입니다. `patience=3`으로 따라가 봅니다.

| 에포크 | 검증 손실 | 최고 기록 | 참은 횟수 |
| --- | --- | --- | --- |
| 1 | 0.60 | 0.60 | 0 |
| 2 | 0.52 | 0.52 | 0 |
| 3 | 0.47 | 0.47 | 0 |
| 4 | 0.49 | 0.47 | 1 |
| 5 | 0.45 | 0.45 | 0 |
| 6 | 0.46 | 0.45 | 1 |
| 7 | 0.48 | 0.45 | 2 |
| 8 | 0.47 | 0.45 | 3 → 멈춤 |

4번째에서 한 번 참았지만 5번째가 기록을 새로 써 횟수가 0으로 돌아갔습니다. 8번째는 7번째보다 나아졌는데도 최고 기록을 못 넘어 참은 것으로 셉니다. 기본값은 `patience=0`이라 한 번만 나빠져도 멈추므로 대개 따로 적습니다.

### restore_best_weights

위에서 멈춘 것은 8번째이고 가장 좋았던 것은 5번째입니다. 아무 말도 안 하면 모델에는 8번째의 파라미터가 남습니다. `restore_best_weights=True`를 적으면 5번째의 것으로 되돌립니다. 기본값은 `False`입니다.

차이는 작아도 실제로 납니다. 1,000행짜리 연습 데이터로 `patience=5`를 걸고 돌려 보니 8번째가 최고였고 13번째에서 멈췄는데, 되돌린 모델의 검증 손실은 0.374, 안 되돌린 모델은 0.382였습니다.

### 검증 데이터 누락

`val_loss`를 지켜보라 하고 검증 데이터를 안 넘기면 지켜볼 값이 없습니다. 오류로 서지 않고 ``Early stopping conditioned on metric `val_loss` which is not available`` 경고만 뜬 채 정한 에포크를 끝까지 돕니다. 멈출 줄 알았는데 안 멈추면 `validation_data`나 `validation_split`이 있는지부터 봅니다.

## ModelCheckpoint

### 저장 조건

`ModelCheckpoint`는 에포크가 끝날 때마다 모델을 파일로 저장하는 콜백입니다. `save_best_only=True`면 지켜보는 값이 기록을 새로 쓸 때만 저장하므로 파일에는 가장 좋았던 모델이 남습니다. 기본값은 `False`라 매번 덮어써 마지막 모델이 남습니다.

파일 이름은 케라스 3에서 `.keras`로 끝나야 하고, 아니면 `ValueError`가 납니다. 옛 판의 예제에는 `.h5`가 많으니 오류가 나면 확장자를 봅니다.

### load_model

저장한 모델은 구조와 파라미터를 함께 담고 있어 층을 다시 쌓지 않고 바로 씁니다.

```python
from tensorflow.keras.models import load_model

best = load_model('best.keras')
print(best.evaluate(X_valid, y_valid, verbose=0))   # [손실, 정확도]
```

### 두 콜백의 구분

| | `EarlyStopping` | `ModelCheckpoint` |
| --- | --- | --- |
| 하는 일 | 학습을 멈춘다 | 파일로 저장한다 |
| 최고 모델이 남는 곳 | 메모리의 `model` | 디스크의 파일 |
| 켜는 옵션 | `restore_best_weights=True` | `save_best_only=True` |

하는 일이 달라 함께 쓸 수 있고, `callbacks`에 목록으로 넣습니다. `ModelCheckpoint`만 걸면 저장은 되지만 학습은 끝까지 돕니다.

이 자리는 에포크·배치 크기와 콜백 조건을 주고 `fit` 코드를 쓰게 하거나, 검증 손실의 흐름을 주고 멈추는 에포크를 묻는 꼴로 나올 수 있습니다.

## 연습 문제

1. 2,000행짜리 `X_train`으로 `validation_split=0.25`, `batch_size=64`, `epochs=10`을 돌렸다. 파라미터는 모두 몇 번 고쳐지는가?

   답. 240번입니다. 학습에 쓰는 것은 1,500행이고 $$1500 / 64 \approx 23.4$$라 에포크마다 24번, 열 에포크면 240번입니다.

2. 검증 손실이 차례로 0.70, 0.61, 0.55, 0.56, 0.54, 0.55, 0.57, 0.58이다. `restore_best_weights=True`일 때 `patience=1`과 `patience=2`는 각각 몇 번째에서 멈추고 몇 번째의 파라미터를 남기는가?

   답. `patience=1`은 4번째에서 멈추고 3번째를 남깁니다. `patience=2`는 7번째에서 멈추고 5번째를 남깁니다. 참을성이 짧으면 잠깐 나빠진 자리에서 멈춰 뒤의 더 좋은 0.54를 못 봅니다.

3. 타깃이 0인 행이 앞에 700개, 1인 행이 뒤에 300개 모여 있는 데이터에 `validation_split=0.2`를 썼다. 검증 데이터의 구성은?

   답. 200행이 모두 1입니다. 맨 뒤 20%를 섞지 않고 자르기 때문입니다. 먼저 섞거나 `train_test_split(..., stratify=y)`로 떼어 `validation_data`에 넘깁니다.

4. `callbacks=[EarlyStopping(monitor='val_loss', patience=3)]`을 넣었는데 100 에포크를 끝까지 돌았고 경고가 떴다. 가장 먼저 확인할 것은?\
   ① `batch_size`가 너무 큰지\
   ② 검증 데이터를 넘겼는지\
   ③ `verbose`가 0인지\
   ④ `optimizer`가 adam인지

   답. ②. 검증 데이터가 없으면 `val_loss`가 만들어지지 않아 지켜볼 값이 없습니다. 나머지는 멈추는 조건과 관계가 없습니다.

5. `EarlyStopping(monitor='val_loss', patience=4)`로 돌렸더니 12번째에서 멈췄다. 가장 좋았던 에포크와 지금 모델에 남은 파라미터는?

   답. 가장 좋았던 것은 $$12 - 4 = 8$$번째이고, 남은 것은 12번째의 파라미터입니다. `restore_best_weights`를 안 적으면 `False`라 되돌리지 않습니다.

6. `ModelCheckpoint('best.keras', monitor='val_loss')`로 저장했다. 파일에 남는 모델은 언제의 것인가?

   답. 마지막 에포크의 것입니다. `save_best_only`의 기본값이 `False`라 에포크마다 덮어씁니다. 가장 좋았던 것을 남기려면 `save_best_only=True`를 적습니다.

7. `model`을 50 에포크, 배치 크기 16으로 학습시킨다. 검증 데이터는 `X_valid`·`y_valid`이고, 검증 손실이 5 에포크 동안 나아지지 않으면 멈추고 가장 좋았던 파라미터로 되돌린다. 결과를 `history`에 담는 코드를 쓰시오.

   답. 콜백은 목록으로 넘깁니다.

   ```python
   from tensorflow.keras.callbacks import EarlyStopping

   es = EarlyStopping(monitor='val_loss', patience=5, restore_best_weights=True)
   history = model.fit(X_train, y_train, epochs=50, batch_size=16,
                       validation_data=(X_valid, y_valid), callbacks=[es])
   ```

`epochs`는 넉넉히 적고 멈출 때는 `EarlyStopping`에 맡기는 것이 기본 꼴입니다. `fit`이 돌려준 `history`에는 에포크마다의 손실이 들어 있고, 다음 노트에서 그것을 곡선으로 그려 과적합을 읽습니다.
