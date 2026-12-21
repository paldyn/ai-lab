---
title: "데이터 드리프트와 재학습 트리거"
description: "AI-300 「모델 수명 주기·운영」의 마지막 노트입니다. 데이터 수집기와 참조 데이터, 모니터링 신호와 드리프트 지표, 성능 지표 모니터링, 임계값 알림과 Event Grid로 거는 재학습 트리거를 정리합니다."
kind: "개념"
pubDate: "2026-12-22"
---

[지난 노트](/learn/certs/ai-300/12-batch-endpoints-and-troubleshooting)까지 모델을 엔드포인트에 올리고 고장 났을 때 고치는 법을 봤습니다. 그런데 고장 나지 않고도 모델은 나빠집니다. 학습할 때 본 고객과 지금 요청을 보내는 고객이 달라지면 같은 코드가 같은 속도로 돌면서 틀린 답을 냅니다. 학습 가이드의 「프로덕션 모니터링·유지」 하위 절은 이 변화를 감지하고, 배포된 모델의 성능을 지켜보고, 임계값을 넘으면 알림과 재학습을 거는 일을 묻습니다. 이 노트는 그 세 불릿을 한 흐름으로 묶습니다.

## 드리프트

### 데이터 드리프트와 개념 드리프트

**데이터 드리프트**는 모델에 들어오는 입력의 분포가 학습 때와 달라지는 현상입니다. 학습 데이터에서 30대가 절반이던 고객이 운영에서는 20대가 절반이 되면, 모델의 규칙은 그대로인데 그 규칙이 덜 맞는 영역에 요청이 몰립니다. 이와 달리 입력은 그대로인데 입력과 정답의 관계가 바뀌는 것을 **개념 드리프트**라 합니다. 같은 소득·연령의 고객이 경기가 나빠지자 더 자주 이탈하는 식입니다.

| 구분 | 바뀌는 것 | 정답 없이 감지 | 예 |
| --- | --- | --- | --- |
| 데이터 드리프트 | 입력 분포 | 된다 | 신규 가입 연령대가 젊어짐 |
| 예측 드리프트 | 출력 분포 | 된다 | 이탈 예측 비율이 10%→25% |
| 개념 드리프트 | 입력과 정답의 관계 | 안 된다 | 같은 조건인데 이탈이 늘어남 |

정답이 늦게 도착하는 업무가 많다는 점이 이 구분의 쓸모입니다. 이탈 여부는 한 달 뒤에야 알 수 있으므로, 그동안은 정답 없이 볼 수 있는 입력과 출력의 분포로 먼저 경고를 받고, 정답이 쌓이면 성능 지표로 확인합니다.

### 분포를 견주는 지표

두 분포가 얼마나 다른지는 숫자 하나로 요약합니다. Azure Machine Learning 모델 모니터링은 수치형 특징에 Jensen-Shannon 거리, PSI, 정규화된 Wasserstein 거리, 두 표본 Kolmogorov-Smirnov 검정을, 범주형 특징에 Jensen-Shannon 거리, PSI, Pearson 카이제곱 검정을 고를 수 있게 합니다. **PSI**(Population Stability Index)는 구간마다 운영 비율과 참조 비율의 차에 그 비의 로그를 곱해 더한 값입니다.

$$
\mathrm{PSI} = \sum_i (p_i - q_i)\ln\frac{p_i}{q_i}
$$

여기서 $$q_i$$는 참조 데이터의 구간 비율, $$p_i$$는 운영 데이터의 구간 비율입니다. 연령을 세 구간으로 나눠 참조가 0.2·0.5·0.3이고 운영이 0.3·0.4·0.3이면 $$0.1\ln 1.5 + (-0.1)\ln 0.8 + 0 \approx 0.0405 + 0.0223 = 0.063$$입니다. 두 분포가 같으면 0이고 멀어질수록 커지며, 모든 항이 0 이상이라 차이가 서로 상쇄되지 않습니다.

## 모니터링 신호

### 신호의 종류

모델 모니터링은 무엇을 볼지를 **신호**(signal) 단위로 정합니다. 신호 하나가 지표 하나 이상과 임계값을 들고, 일정마다 계산되어 임계값을 넘었는지 판정됩니다.

| 신호 | 보는 것 | 필요한 데이터 |
| --- | --- | --- |
| 데이터 드리프트 | 입력 특징의 분포 변화 | 운영 입력·참조 데이터 |
| 예측 드리프트 | 출력 분포의 변화 | 운영 출력·참조 데이터 |
| 데이터 품질 | 결측·범위 밖 값·자료형 오류 | 운영 입력·참조 데이터 |
| 특징 기여도 드리프트 | 특징 중요도 순위의 변화 | 정답 열이 있는 학습 데이터 |
| 모델 성능 | 정확도·정밀도·RMSE 등 | 운영 출력과 정답 |
| 사용자 지정 | 직접 쓴 구성 요소의 지표 | 구성 요소가 정한다 |

데이터 품질은 분포가 아니라 값 자체의 이상을 봅니다. 나이에 -3이 들어오는 것은 드리프트로는 작게 잡혀도 모델에는 치명적입니다.

### 참조 데이터와 운영 데이터

모든 신호는 두 데이터를 견줍니다. 지금 들어오는 것이 **운영 데이터**(production data)이고, 견줄 기준이 **참조 데이터**(reference data)입니다. 참조는 보통 학습 데이터이고, 학습 데이터가 없거나 계절성이 크면 운영 데이터의 과거 구간, 예를 들어 「지난 4주」를 참조로 둡니다.

운영 데이터는 온라인 배포의 **데이터 수집기**(data collector)가 모읍니다. 배포에 `model_inputs`와 `model_outputs` 수집을 켜면 요청과 응답이 작업 영역의 Blob 저장소에 쌓이고, 모니터링은 이를 데이터 자산으로 읽습니다. 입력과 출력에는 상관 ID가 붙어, 나중에 도착한 정답을 같은 요청에 이어 붙일 수 있습니다.

```python
from azure.ai.ml.entities import DataCollector, DeploymentCollection

collector = DataCollector(collections={
    "model_inputs": DeploymentCollection(enabled="true"),
    "model_outputs": DeploymentCollection(enabled="true"),
})
blue.data_collector = collector
ml_client.online_deployments.begin_create_or_update(blue).result()
```

배치 엔드포인트나 Azure 밖에서 돈 모델도 감시할 수 있습니다. 그때는 수집기 대신 운영 데이터를 직접 데이터 자산으로 등록해 넘깁니다.

## 모니터 일정

### 모니터 정의

모니터는 **일정**(schedule)에 걸린 작업입니다. 언제 돌지(트리거), 무엇을 대상으로 할지(대상 배포와 작업 종류), 어떤 신호를 볼지, 누구에게 알릴지를 하나의 `MonitorSchedule`에 담습니다. 스튜디오에서 배포의 모니터링을 켜면 데이터 드리프트·예측 드리프트·데이터 품질 셋을 기본 설정으로 묶은 모니터가 만들어지고, 신호와 지표를 직접 고르려면 SDK나 CLI YAML로 정의합니다.

```python
from azure.ai.ml import Input
from azure.ai.ml.constants import MonitorDatasetContext
from azure.ai.ml.entities import (
    AlertNotification, DataDriftSignal, DataDriftMetricThreshold,
    NumericalDriftMetrics, CategoricalDriftMetrics, MonitorDefinition,
    MonitorSchedule, MonitoringTarget, ReferenceData, RecurrenceTrigger,
    RecurrencePattern, ServerlessSparkCompute,
)

reference = ReferenceData(
    input_data=Input(type="mltable", path="azureml:churn-train:4"),
    data_context=MonitorDatasetContext.TRAINING,
)
drift = DataDriftSignal(
    reference_data=reference,
    metric_thresholds=DataDriftMetricThreshold(
        numerical=NumericalDriftMetrics(jensen_shannon_distance=0.01),
        categorical=CategoricalDriftMetrics(pearsons_chi_squared_test=0.02),
    ),
)
definition = MonitorDefinition(
    compute=ServerlessSparkCompute(instance_type="standard_e4s_v3", runtime_version="3.4"),
    monitoring_target=MonitoringTarget(
        ml_task="classification",
        endpoint_deployment_id="azureml:churn-online:blue",
    ),
    monitoring_signals={"input_drift": drift},
    alert_notification=AlertNotification(emails=["mlops@contoso.com"]),
)
schedule = MonitorSchedule(
    name="churn-monitor",
    trigger=RecurrenceTrigger(frequency="day", interval=1,
                              schedule=RecurrencePattern(hours=3, minutes=15)),
    create_monitor=definition,
)
ml_client.schedules.begin_create_or_update(schedule).result()
```

### 계산 자원과 주기

모니터의 계산은 **서버리스 Spark 컴퓨팅**에서 돕니다. 클러스터를 따로 만들어 둘 필요는 없지만 돌 때마다 비용이 들기 때문에, 주기는 데이터가 얼마나 빨리 쌓이고 얼마나 빨리 대응해야 하는지로 정합니다. 요청이 적은 모델을 자주 돌리면 구간마다 표본이 적어 거짓 경보가 늘어납니다. 반대로 사기 탐지처럼 하루 늦은 대응이 곧 손실인 모델은 주기를 좁힙니다.

## 성능 지표 모니터링

### 정답 데이터 결합

드리프트는 「무언가 달라졌다」는 신호이지 「모델이 틀린다」는 증거가 아닙니다. 젊은 고객이 늘었어도 모델이 그 구간에서 잘 맞으면 대응할 이유가 없습니다. 그래서 정답이 도착하면 **모델 성능 신호**로 실제 지표를 계산합니다. 정답은 업무 시스템에서 따로 모아 데이터 자산으로 등록하고, 수집기가 남긴 상관 ID로 예측과 같은 줄에 붙입니다. 분류는 정확도·정밀도·재현율, 회귀는 MAE·RMSE 같은 지표를 고르고 각각 임계값을 둡니다.

### 운영 지표와의 구분

엔드포인트에는 모델 품질과 다른 층의 지표도 있습니다. 요청 수, 지연 시간, 오류율, CPU·메모리·GPU 사용률은 Azure Monitor 지표로 바로 보이고, 로그는 Log Analytics에서 질의합니다. 지연이 늘거나 5xx가 늘면 그건 지난 노트의 문제 해결 쪽이고, 정확도가 떨어지면 이 노트의 재학습 쪽입니다. 두 층을 섞으면 지연 경보에 재학습을 돌리는 엉뚱한 대응이 나오므로, 문항이 주는 증상이 어느 층인지부터 가르는 것이 이 절에서 물을 수 있는 꼴입니다.

## 알림과 재학습

### 임계값 알림

모니터 작업이 끝날 때 어느 신호든 임계값을 넘으면 `AlertNotification`에 적은 주소로 메일이 갑니다. 메일은 사람을 부르는 데 그치므로, 자동으로 무언가를 돌리려면 이벤트를 씁니다. 모니터 작업이 끝나면 작업 영역이 **Event Grid**로 실행 상태 변경 이벤트(`Microsoft.MachineLearningServices.RunStatusChanged`)를 내보내고, 임계값을 넘긴 실행에는 그 사실을 적은 태그(`azureml_modelmonitor_threshold_breached`)가 붙습니다. 이벤트 구독에서 이 태그로 고급 필터를 걸면 위반한 실행만 골라 받을 수 있습니다.

### 재학습 트리거

이벤트 구독의 끝점이 재학습을 겁니다. 흔한 연결은 셋입니다.

1. Event Grid 구독이 Logic Apps나 Azure Functions를 부른다
2. 그 함수가 학습 파이프라인 작업을 제출하거나 GitHub Actions 워크플로를 `workflow_dispatch`로 깨운다
3. 파이프라인이 새 데이터로 학습·평가하고, 기준을 넘은 모델만 등록해 롤아웃 절차로 넘긴다

드리프트와 상관없이 정해진 주기로 다시 학습하려면 학습 파이프라인 자체에 `JobSchedule`을 겁니다. 어느 쪽이든 새 모델을 바로 운영에 올리지 않고 평가 문턱과 승인, 그리고 11번째 노트의 점진적 롤아웃을 거치게 하는 것이 안전한 설계입니다. 문항은 「드리프트가 감지되면 자동으로 재학습을 시작하고 싶다」는 요구를 주고 메일 알림·Event Grid 구독·주기 일정 가운데 고르게 하거나, 정답이 없는 상황에서 쓸 수 있는 신호를 고르게 하는 꼴로 물을 수 있습니다.

## 연습 문제

1. 이탈 모델의 정답은 고객이 실제로 떠났는지가 확인되는 30일 뒤에야 도착합니다. 배포 직후 며칠 동안 이상을 감지하려면 어떤 신호가 알맞습니까?\
   ① 모델 성능 신호\
   ② 데이터 드리프트 신호\
   ③ 특징 기여도 드리프트 신호만\
   ④ 엔드포인트 지연 시간 지표

   답. ②. 데이터 드리프트는 정답 없이 입력 분포만으로 계산됩니다. 모델 성능은 정답이 있어야 합니다.
2. 한 범주형 특징의 참조 비율이 0.5·0.5이고 운영 비율이 0.6·0.4입니다. PSI는 약 얼마입니까? ($$\ln 1.2 \approx 0.182$$, $$\ln 0.8 \approx -0.223$$)\
   ① 0.004\
   ② 0.041\
   ③ 0.405\
   ④ 0.200

   답. ②. $$0.1 \times 0.182 + (-0.1) \times (-0.223) = 0.0182 + 0.0223 \approx 0.041$$입니다.
3. 온라인 배포의 입력과 출력을 모니터링에 쓰려고 운영 데이터를 모으려 합니다. 무엇을 켭니까?\
   ① 배포의 데이터 수집기(`model_inputs`·`model_outputs`)\
   ② 엔드포인트의 트래픽 미러링\
   ③ 작업 영역의 진단 설정\
   ④ 배치 엔드포인트의 `append_row`

   답. ①. 수집기가 요청과 응답을 작업 영역 Blob 저장소에 쌓고 모니터가 그것을 읽습니다.
4. 모니터가 드리프트 임계값을 넘으면 사람 개입 없이 학습 파이프라인이 돌게 하려 합니다. 알맞은 구성은?\
   ① `AlertNotification`에 메일 주소를 더 넣는다\
   ② 실행 상태 변경 이벤트를 임계값 위반 태그로 거른 Event Grid 구독이 함수를 불러 파이프라인을 제출한다\
   ③ 모니터 주기를 시간 단위로 줄인다\
   ④ 참조 데이터를 지난 1주로 바꾼다

   답. ②. 메일은 사람에게만 가고, 자동 실행은 Event Grid 구독이 끝점을 부르는 방식으로 겁니다.
5. 엔드포인트의 응답 지연이 평소의 세 배가 됐고 정확도는 변하지 않았습니다. 첫 대응으로 알맞은 것은?\
   ① 즉시 재학습 파이프라인을 돌린다\
   ② 참조 데이터를 바꾼다\
   ③ 인스턴스 사용률과 배포 로그를 보고 크기 조정이나 코드를 점검한다\
   ④ 데이터 드리프트 임계값을 낮춘다

   답. ③. 지연은 운영 지표 층의 문제라 재학습이 아니라 용량·코드 쪽을 봅니다.
6. 특징 12개 중 3개가 드리프트 임계값을 넘었습니다. 위반한 특징의 비율은?\
   ① 15%\
   ② 25%\
   ③ 33%\
   ④ 4%

   답. ②. $$3 / 12 = 0.25$$입니다.

다음 노트부터 도메인이 GenAIOps 인프라로 넘어가, 같은 운영 패턴을 Foundry 위에서 세우는 일을 Foundry 리소스와 프로젝트부터 다룹니다.
