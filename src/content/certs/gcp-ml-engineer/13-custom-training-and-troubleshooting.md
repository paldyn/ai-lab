---
title: "커스텀 학습과 학습 실패 해결"
description: "커스텀 학습 작업의 구조, 사전 빌드 컨테이너와 커스텀 컨테이너, Kubeflow on GKE·Tabular Workflows와의 경계, OOM·발산·느린 학습을 증상으로 가르는 법, 체크포인트로 중단에서 이어 가는 법을 봅니다."
kind: "개념"
pubDate: "2026-12-08"
---

[12편](/learn/certs/gcp-ml-engineer/12-training-data-and-pipeline-ingestion)에서 학습 데이터를 놓았으니, 이제 그 데이터를 읽는 학습 코드를 노트북 밖으로 꺼내 플랫폼에서 돌릴 차례입니다. 시험 가이드 3절(Scaling prototypes into ML models, ~21%)이 다루는 첫 자리이고, 이 노트는 학습 작업을 어떻게 싸서 내보내는지와 돌다가 서거나 망가졌을 때 무엇부터 보는지를 묶어 봅니다.

## 커스텀 학습 작업

### 작업의 구성

**커스텀 학습 작업**은 내가 쓴 학습 코드를 컨테이너에 담아 제출하면 Agent Platform이 머신을 띄워 돌리고, 끝나면 머신을 치우는 리소스입니다. 노트북에서 돌리던 코드와 다른 점은 셋입니다. 노트북을 닫아도 학습이 계속되고, 머신 크기와 가속기를 작업마다 고르며, 끝나면 과금이 멈춥니다.

작업 하나는 하나 이상의 **워커 풀**로 이루어지고, 워커 풀은 같은 머신 타입·같은 컨테이너로 도는 복제본 묶음입니다. 머신 한 대로 도는 학습이면 워커 풀도 하나이고 복제본도 하나입니다. 여러 대로 나누는 구성은 16편에서 봅니다.

```python
from google.cloud import aiplatform

aiplatform.init(project="my-proj", location="us-central1",
                staging_bucket="gs://my-proj-staging")

job = aiplatform.CustomJob(
    display_name="churn-dnn",
    worker_pool_specs=[{
        "machine_spec": {"machine_type": "n1-standard-8",
                         "accelerator_type": "NVIDIA_TESLA_T4",
                         "accelerator_count": 1},
        "replica_count": 1,
        "container_spec": {"image_uri": "us-central1-docker.pkg.dev/my-proj/train/churn:1.3"},
    }],
)
job.run()
```

### 작업이 넘겨주는 경로

플랫폼은 학습 코드에 경로 몇 개를 환경 변수로 넘깁니다. `AIP_MODEL_DIR`은 학습이 끝난 모델 파일을 쓸 Cloud Storage 경로이고, `AIP_CHECKPOINT_DIR`은 중간 저장 경로, `AIP_TENSORBOARD_LOG_DIR`은 학습 곡선 로그 경로입니다. 코드가 이 변수를 읽어 그 자리에 쓰면, 이어지는 모델 등록 단계가 경로를 따로 묻지 않고 결과물을 찾습니다. 경로를 코드에 박아 두면 작업을 다시 돌릴 때마다 결과가 같은 자리를 덮어씁니다.

## 학습 컨테이너

### 사전 빌드 컨테이너

**사전 빌드 학습 컨테이너**는 Google이 TensorFlow·PyTorch·scikit-learn·XGBoost의 버전별로 미리 만들어 둔 이미지입니다. 학습 스크립트와 추가 패키지 목록만 주면 플랫폼이 그 이미지 위에 코드를 얹어 돌립니다. [02편](/learn/certs/gcp-ml-engineer/02-training-serving-and-ops-products)의 `CustomTrainingJob` 예가 이 방식이었습니다. 이미지를 만들고 관리할 일이 없어 가장 빨리 시작합니다.

### 커스텀 컨테이너

**커스텀 컨테이너**는 내가 Dockerfile로 직접 만든 이미지입니다. 지원 목록에 없는 프레임워크나 버전을 쓰거나, 시스템 라이브러리를 깔아야 하거나, 학습과 같은 환경을 다른 곳에서도 그대로 재현해야 할 때 고릅니다. 이미지는 Artifact Registry에 올리고 작업의 `image_uri`가 그 주소를 가리킵니다.

```dockerfile
FROM pytorch/pytorch:2.4.0-cuda12.1-cudnn9-runtime
RUN apt-get update && apt-get install -y libsndfile1
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY trainer/ /app/trainer/
ENTRYPOINT ["python", "-m", "trainer.task"]
```

| 조건 | 고를 것 |
| --- | --- |
| 지원 프레임워크, pip 패키지만 더하면 됨 | 사전 빌드 컨테이너 |
| 지원 목록에 없는 버전·프레임워크 | 커스텀 컨테이너 |
| OS 패키지·드라이버 같은 시스템 의존성 | 커스텀 컨테이너 |
| 이미지 관리 부담을 최소로 | 사전 빌드 컨테이너 |

보기에 「pip 패키지 하나가 더 필요하다」만 있으면 커스텀 컨테이너는 과한 답입니다. 패키지 목록에 한 줄을 더하면 끝납니다.

## 학습을 돌리는 다른 자리

### Kubeflow on GKE

**GKE**는 Google의 관리형 쿠버네티스이고, Kubeflow는 그 위에서 학습·파이프라인을 돌리는 오픈소스 도구 모음입니다. 이미 쿠버네티스로 운영하는 팀이 클러스터와 스케줄링을 직접 쥐고 싶을 때 고르는 길입니다. 대신 클러스터 크기 조정, 노드 업그레이드, GPU 드라이버까지 팀이 맡습니다. 「운영 부담을 줄인다」가 요구 조건이면 관리형 학습 작업이 맞고, 「기존 쿠버네티스 투자를 살린다」·「클러스터를 직접 제어한다」가 붙으면 GKE 쪽입니다.

### Tabular Workflows

**Tabular Workflows**는 정형 데이터 학습을 단계별 파이프라인으로 미리 짜 둔 것입니다. 피처 선택·아키텍처 탐색·학습·앙상블 같은 단계가 나뉘어 있어, AutoML처럼 통째로 맡기지 않고 단계마다 설정을 바꾸거나 탐색 범위를 좁힐 수 있습니다. 정형 데이터인데 AutoML의 결과를 더 들여다보고 손대고 싶다는 조건이 이 자리입니다.

| 요구 | 자리 |
| --- | --- |
| 코드 없이 정형 모델 | AutoML |
| 정형 모델, 단계별 제어 | Tabular Workflows |
| 내 학습 코드, 관리형 머신 | 커스텀 학습 작업 |
| 내 학습 코드, 내 클러스터 | Kubeflow on GKE |

## 학습 실패 진단

### 메모리 부족

**OOM**(out of memory)은 학습이 가속기나 머신의 메모리보다 많은 것을 올리려다 죽는 것입니다. 로그에 `CUDA out of memory`나 `ResourceExhaustedError`가 찍히고 작업이 첫 몇 단계에서 바로 섭니다. 메모리를 가장 많이 먹는 것은 배치 하나의 중간 활성값이라, 첫 손은 배치 크기를 줄이는 것입니다. 배치를 줄이되 같은 효과를 원하면 **그래디언트 누적**을 씁니다. 작은 배치 여러 번의 기울기를 더해 두었다가 한 번에 가중치를 고치는 방법으로, 배치 16을 네 번 누적하면 배치 64로 한 번 고친 것과 같습니다. 그다음이 혼합 정밀도(16비트 연산)이고, 그래도 안 되면 메모리가 큰 가속기로 바꿉니다.

### 발산

**발산**은 손실이 줄지 않고 커지다가 `NaN`이 되는 것입니다. 원인은 대개 학습률이 너무 크거나, 입력에 `NaN`·무한대가 섞였거나, 정규화를 안 한 피처의 값 범위가 너무 넓은 경우입니다. 학습률을 낮추고, 입력을 검사하고, 기울기 크기에 상한을 두는 **그래디언트 클리핑**을 겁니다. 발산은 메모리 문제가 아니므로 머신을 키우는 보기는 오답입니다.

### 느린 학습

학습이 죽지는 않는데 예상보다 몇 배 느리면 먼저 가속기 사용률을 봅니다. 사용률이 낮으면 가속기가 데이터를 기다리는 것이고 범인은 입력 파이프라인입니다. 12편의 TFRecord 샤드, `tf.data`의 `prefetch`·병렬 읽기, PyTorch `DataLoader`의 `num_workers`가 처방입니다. 사용률이 이미 높으면 그때 가속기를 늘리거나 바꿉니다.

| 증상 | 원인 | 첫 처방 |
| --- | --- | --- |
| 첫 단계에서 메모리 오류로 종료 | OOM | 배치 축소·그래디언트 누적 |
| 손실이 커지다 `NaN` | 발산 | 학습률 축소·입력 검사·클리핑 |
| 가속기 사용률이 낮음 | 입력 병목 | 샤딩·prefetch·병렬 읽기 |
| 사용률이 높은데 느림 | 연산량 | 가속기 증설·교체 |

## 체크포인트와 재시작

### 체크포인트

**체크포인트**는 학습 도중의 가중치와 옵티마이저 상태, 몇 번째 단계였는지를 파일로 남긴 것입니다. `AIP_CHECKPOINT_DIR`의 Cloud Storage 경로에 쓰면 머신이 사라져도 남습니다. 컨테이너 안 로컬 디스크에 쓰면 작업이 끝나는 순간 함께 지워집니다.

```python
import os, torch

ckpt_dir = os.environ["AIP_CHECKPOINT_DIR"].replace("gs://", "/gcs/")
path = os.path.join(ckpt_dir, "last.pt")

start_epoch = 0
if os.path.exists(path):
    state = torch.load(path)
    model.load_state_dict(state["model"])
    optimizer.load_state_dict(state["optim"])
    start_epoch = state["epoch"] + 1

for epoch in range(start_epoch, num_epochs):
    train_one_epoch(model, optimizer)
    torch.save({"model": model.state_dict(), "optim": optimizer.state_dict(),
                "epoch": epoch}, path)
```

### 중단 뒤 재시작

학습이 중간에 끊기는 이유는 여럿입니다. 값싼 **Spot VM**은 Google이 자원을 회수하면 예고 짧게 선점되고, 긴 작업은 하드웨어 유지보수나 워커 재시작을 만납니다. 위 코드처럼 시작할 때 체크포인트가 있으면 읽어 이어 가게 짜 두면, 끊긴 자리에서 다시 돌 뿐 처음부터 다시 하지 않습니다. 작업의 스케줄링 설정에서 워커가 다시 뜰 때 작업을 재시작하게 할 수도 있는데, 그것도 코드가 체크포인트에서 이어 가도록 짜여 있어야 의미가 있습니다.

얼마나 자주 저장할지는 저울질입니다. 10시간 학습에서 1시간마다 저장하면 끊겼을 때 잃는 것은 많아야 1시간이고, 저장마다 2분이 걸리면 저장 비용은 약 $$10 \times 2 = 20$$ 분입니다. 선점이 잦은 Spot VM이라면 간격을 좁히고, 끊길 일이 드문 머신이라면 넓힙니다.

## 연습 문제

1. 학습 스크립트가 지원되는 PyTorch 버전을 쓰고 pip 패키지 두 개만 더 필요합니다. 관리 부담이 가장 적은 방법은?\
   ① 커스텀 컨테이너를 만들어 Artifact Registry에 올린다\
   ② 사전 빌드 학습 컨테이너에 패키지 목록을 넘긴다\
   ③ GKE 클러스터에 Kubeflow를 설치한다\
   ④ 노트북 인스턴스에서 직접 돌린다

   답. ②. 이미지를 만들 필요가 없습니다. ①은 시스템 의존성이나 지원 밖 버전이 있을 때의 답입니다.

2. 학습이 시작 직후 `CUDA out of memory`로 종료됩니다. 실질 배치 크기 128을 유지하려면 배치 크기 32로 줄이고 그래디언트를 몇 번 누적해야 합니까?

   답. $$\frac{128}{32}=4$$ 번입니다. 32짜리 배치 넷의 기울기를 더한 뒤 한 번 가중치를 고칩니다.

3. 손실이 처음 몇백 단계 동안 커지다가 `NaN`이 됩니다. 가장 먼저 할 조치는?\
   ① 메모리가 큰 GPU로 바꾼다\
   ② 워커 수를 늘린다\
   ③ 학습률을 낮추고 입력에 결측·무한대가 있는지 검사한다\
   ④ 체크포인트 간격을 줄인다

   답. ③. 발산은 학습률과 입력 값의 문제입니다. ①과 ②는 메모리·속도를 바꿀 뿐 손실이 커지는 원인을 건드리지 않습니다.

4. GPU 사용률이 20% 안팎에 머무는데 CPU는 거의 다 쓰이고 있습니다. 알맞은 해석은?\
   ① GPU가 너무 작다\
   ② 입력 파이프라인이 병목이다\
   ③ 학습률이 너무 작다\
   ④ 체크포인트 저장이 너무 잦다

   답. ②. GPU가 데이터를 기다립니다. 읽기를 병렬로 돌리고 prefetch를 걸어 GPU가 놀지 않게 합니다.

5. Spot VM으로 12시간짜리 학습을 돌리다 9시간째에 선점됐습니다. 체크포인트를 매 30분 Cloud Storage에 써 두었고 코드는 시작할 때 마지막 체크포인트를 읽습니다. 다시 돌리면 남은 학습은 최대 몇 시간입니까?

   답. 마지막 저장이 늦어도 8시간 30분 시점이므로 남은 학습은 많아야 $$12 - 8.5 = 3.5$$ 시간입니다. 체크포인트가 없었다면 12시간을 다시 돌려야 합니다.

6. 팀이 이미 쿠버네티스 클러스터를 운영하고 있고 학습 스케줄링을 직접 제어하길 원합니다. 알맞은 자리는?\
   ① Kubeflow on GKE\
   ② AutoML\
   ③ Tabular Workflows\
   ④ BigQuery ML

   답. ①. 클러스터를 직접 쥐는 대신 운영도 팀이 맡습니다. 나머지는 클러스터 제어를 주지 않는 관리형 길입니다.
