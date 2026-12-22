---
title: "RAG 구성요소 선택과 모델 등록"
description: "RAG 체인을 기록할 때 고르는 model flavor, 임베딩 모델과 retriever, pip_requirements, input_example과 signature, Unity Catalog의 3단 이름과 alias로 등록하는 순서를 정리합니다."
kind: "개념"
pubDate: "2026-12-23"
---

체인을 다 짰으면 배포할 수 있는 단위로 포장해야 합니다. 시험 가이드의 Assembling and Deploying Applications 영역은 RAG 애플리케이션을 등록하는 데 필요한 요소 — model flavor, embedding model, retriever, dependencies, input examples, model signature — 를 고르고, MLflow로 모델을 Unity Catalog에 등록하는 것을 목표로 둡니다. 이 노트는 그 요소를 하나씩 짚고, 등록과 별칭으로 끝맺습니다.

## model flavor

### 고르는 기준

**model flavor**는 모델을 어떤 라이브러리의 형태로 저장할지 정한 포장 방식입니다. RAG 애플리케이션에서 만나는 flavor는 셋이고, 체인을 무엇으로 짰는가와 앞뒤에 코드가 붙는가가 고르는 기준입니다.

| flavor | 담는 것 | 고르는 자리 |
| --- | --- | --- |
| `mlflow.langchain` | LangChain 체인·LangGraph 그래프 | 체인이 LangChain으로 끝나고 입출력 모양을 그대로 써도 될 때 |
| `mlflow.pyfunc` | `PythonModel` 클래스, `ChatAgent` | 전·후처리가 붙거나 여러 라이브러리를 섞을 때, 에이전트 |
| `mlflow.transformers` | Hugging Face 파이프라인 | 모델 하나를 직접 띄울 때 — 체인이 아니라 부품 |

### models-from-code

요즘 MLflow는 체인 객체 대신 체인을 정의한 코드 파일을 기록하는 models-from-code를 권합니다. 체인 객체를 피클로 굳히면 retriever 안의 클라이언트처럼 직렬화가 안 되는 부분에서 막히는데, 코드 파일을 기록하면 서빙 쪽이 그 파일을 다시 실행해 체인을 세우므로 그 문제가 없습니다. 코드 파일의 마지막 줄에서 `mlflow.models.set_model(chain)`으로 어느 객체가 모델인지 지정합니다.

```python
mlflow.langchain.log_model(lc_model="chain.py", artifact_path="rag_chain", ...)
```

## 임베딩 모델과 retriever

### 질의와 색인은 같은 모델

RAG 체인 안에서 **임베딩 모델**은 질의를 벡터로 바꾸고, **retriever**는 그 벡터로 Vector Search 인덱스에서 가까운 청크를 찾아 돌려주는 부품입니다. 둘이 지켜야 할 규칙은 하나입니다 — 질의를 임베딩하는 모델이 인덱스를 만들 때 청크를 임베딩한 모델과 같아야 합니다. 모델이 다르면 두 벡터가 서로 다른 공간에 있어 거리가 뜻을 잃습니다. Databricks가 임베딩을 계산하는 Delta Sync 인덱스는 인덱스에 임베딩 엔드포인트가 적혀 있어 질의도 같은 모델로 자동 임베딩되므로 이 어긋남이 일어나지 않습니다.

```python
from databricks_langchain import DatabricksVectorSearch

retriever = DatabricksVectorSearch(
    index_name="main.rag.policy_chunks_index",
    columns=["chunk_id", "chunk_text", "source_path"],
).as_retriever(search_kwargs={"k": 5})
```

### resources

체인이 부르는 인덱스와 엔드포인트는 기록할 때 `resources`로 적습니다. 배포할 때 그 자원에 접근할 자격 증명이 자동으로 붙어서, 토큰을 코드나 환경 변수에 직접 넣지 않아도 됩니다.

```python
from mlflow.models.resources import DatabricksVectorSearchIndex, DatabricksServingEndpoint

resources = [
    DatabricksVectorSearchIndex(index_name="main.rag.policy_chunks_index"),
    DatabricksServingEndpoint(endpoint_name="databricks-gte-large-en"),
    DatabricksServingEndpoint(endpoint_name="databricks-meta-llama-3-3-70b-instruct"),
]
```

임베딩 엔드포인트도 넣습니다. retriever가 질의를 임베딩하려고 그 엔드포인트를 부르기 때문입니다.

## dependencies

### pip_requirements

**dependencies**는 서빙 환경이 모델을 다시 세우는 데 필요한 패키지 목록입니다. 노트북에서 돌던 체인이 엔드포인트에서 `ModuleNotFoundError`로 서는 일은 대개 여기가 빠진 탓입니다. 적는 방법이 둘입니다.

| 인자 | 하는 일 |
| --- | --- |
| `pip_requirements` | 목록 전체를 이것으로 대신한다 — MLflow가 추론한 목록을 버린다 |
| `extra_pip_requirements` | MLflow가 추론한 목록에 더한다 |

둘을 한 번에 함께 줄 수는 없습니다. 추론이 잘 맞고 몇 개만 빠졌다면 `extra_pip_requirements`가, 버전을 전부 못 박아 재현성을 지키고 싶다면 `pip_requirements`가 맞습니다.

### 버전 고정

버전은 노트북에서 실제로 돌린 것과 같게 고정합니다. `langchain`처럼 판이 빨리 바뀌는 패키지를 버전 없이 적으면, 오늘 기록한 모델이 다음 달 다시 배포될 때 다른 판을 받아 동작이 달라질 수 있습니다. 체인이 우리가 쓴 도우미 모듈을 불러 쓴다면 그 파이썬 파일은 패키지가 아니므로 `code_paths`로 함께 싣습니다.

## input_example과 signature

### input_example

**input_example**은 모델이 받는 입력의 실제 예시 하나입니다. 기록할 때 함께 넘기면 MLflow가 그 예시를 모델과 같이 저장해 두어, 모델 화면에서 무엇을 넣어야 하는지 바로 보이고 서빙 엔드포인트의 시험 화면에도 채워집니다. 그리고 MLflow는 이 예시로 모델을 한 번 돌려 출력 모양까지 알아냅니다.

```python
input_example = {"messages": [{"role": "user", "content": "연차는 몇 년 차부터 늘어나나요?"}]}
```

### model signature

**model signature**는 모델이 받는 입력과 내는 출력의 이름과 자료형을 적은 명세입니다. input_example이 「예를 들면 이런 것」이라면 signature는 「반드시 이런 모양」입니다. 서빙 엔드포인트는 signature와 맞지 않는 요청을 모델에 넘기기 전에 거절하므로, 잘못된 요청이 체인 깊은 곳에서 알아보기 힘든 오류로 터지는 일을 막습니다.

```python
from mlflow.models import infer_signature

signature = infer_signature(input_example, chain.invoke(input_example))
```

Unity Catalog에 등록하는 모델은 signature가 반드시 있어야 합니다. 그래서 input_example을 넘겨 MLflow가 signature를 추론하게 하거나, `infer_signature`로 직접 만들어 `signature=`로 넘깁니다. 둘 다 없으면 Unity Catalog 등록에서 오류가 납니다.

| 구분 | input_example | signature |
| --- | --- | --- |
| 담는 것 | 실제 입력값 하나 | 입력·출력의 이름과 자료형 |
| 쓰이는 곳 | 화면의 예시, signature 추론 | 요청 검증, UC 등록 조건 |
| 없으면 | 예시가 안 보인다 | UC에 등록할 수 없다 |

## Unity Catalog 등록

### 3단 이름

모델을 Unity Catalog에 등록하려면 먼저 레지스트리를 Unity Catalog로 지정하고, `카탈로그.스키마.모델` **3단 이름**으로 등록합니다. 이름이 3단이 아니면 등록이 거절됩니다. 지금까지의 요소를 한 번에 모으면 다음과 같습니다.

```python
import mlflow

mlflow.set_registry_uri("databricks-uc")
with mlflow.start_run():
    info = mlflow.langchain.log_model(
        lc_model="chain.py",
        artifact_path="rag_chain",
        input_example=input_example,
        resources=resources,
        pip_requirements=["langchain==0.3.25", "databricks-langchain==0.5.1", "mlflow==2.22.0"],
        registered_model_name="main.rag.policy_bot",
    )
```

`registered_model_name`을 주면 기록과 등록이 한 번에 일어나고, 같은 이름으로 다시 기록할 때마다 버전이 1, 2, 3으로 늘어납니다. 기록만 해 둔 run의 모델을 나중에 등록하려면 `mlflow.register_model(info.model_uri, "main.rag.policy_bot")`을 씁니다. 등록하는 사람에게는 그 스키마의 `CREATE MODEL` 권한과 카탈로그·스키마의 `USE` 권한이 있어야 합니다.

### 권한

등록된 모델은 Unity Catalog의 다른 객체와 같은 권한 체계를 따릅니다. 서빙 엔드포인트를 만드는 사람에게는 그 모델의 `EXECUTE` 권한이 필요하고, 카탈로그·스키마에 대한 `USE CATALOG`·`USE SCHEMA` 권한도 함께 있어야 합니다.

## alias

### 버전에 붙는 이름

Unity Catalog의 모델 레지스트리에는 예전 워크스페이스 레지스트리의 단계(Staging·Production)가 없습니다. 대신 버전에 **alias**를 붙입니다. alias는 특정 버전을 가리키는 바꿀 수 있는 이름표이고, 한 alias는 한 번에 한 버전만 가리킵니다.

```python
from mlflow import MlflowClient

client = MlflowClient()
client.set_registered_model_alias("main.rag.policy_bot", "champion", 3)

model = mlflow.pyfunc.load_model("models:/main.rag.policy_bot@champion")
```

### 교체와 되돌리기

배포하는 쪽이 버전 번호 대신 `@champion`을 가리키게 해 두면, 새 버전을 검증한 뒤 alias만 옮겨 교체하고 문제가 생기면 alias를 이전 버전으로 되돌립니다. 검증 중인 버전에는 `challenger` 같은 alias를 따로 붙입니다. 「Production 단계로 전환한다」는 보기는 Unity Catalog 레지스트리에서는 성립하지 않는다는 점을 기억해 두면, 등록을 묻는 상황 문항에서 그 보기를 먼저 지울 수 있습니다.

## 연습 문제

1. LangChain으로 짠 RAG 체인 앞에 사내 사번을 가리는 코드를, 뒤에 응답을 정해진 JSON으로 고치는 코드를 붙여야 합니다. 알맞은 flavor는?\
   ① `mlflow.transformers`\
   ② `mlflow.pyfunc`\
   ③ `mlflow.sklearn`\
   ④ `mlflow.langchain`만으로 충분하다

   답. ②. 체인 앞뒤에 라이브러리 밖의 코드가 붙으면 `PythonModel`로 감쌉니다.
2. 인덱스는 `databricks-gte-large-en`으로 임베딩해 만들었는데, 체인의 retriever가 질의를 다른 임베딩 모델로 바꾸도록 짜였습니다. 결과로 알맞은 것은?\
   ① 검색 속도만 느려진다\
   ② 벡터 공간이 달라 검색 결과가 뜻을 잃는다\
   ③ 차원이 같으면 아무 문제 없다\
   ④ 인덱스가 자동으로 다시 만들어진다

   답. ②. 질의와 청크는 같은 모델로 임베딩해야 거리가 의미를 가집니다. 차원이 같아도 공간은 다릅니다.
3. MLflow가 추론한 패키지 목록은 대체로 맞는데 `pypdf` 하나만 빠졌습니다. 알맞은 인자는?\
   ① `pip_requirements=["pypdf"]`\
   ② `extra_pip_requirements=["pypdf"]`\
   ③ `code_paths=["pypdf"]`\
   ④ `artifacts={"pypdf": "pypdf"}`

   답. ②. ①은 추론한 목록을 통째로 버리고 `pypdf` 하나만 남깁니다.
4. RAG 체인을 Unity Catalog에 등록하는 데 필요한 것을 **둘** 고르시오.\
   ① `mlflow.set_registry_uri("databricks-uc")`\
   ② 모델 이름을 `main.rag.policy_bot` 같은 3단 이름으로 준다\
   ③ 모델을 Production 단계로 전환한다\
   ④ 워크스페이스 레지스트리에 먼저 등록한다\
   ⑤ 모델 이름에서 카탈로그를 뺀다

   답. ①과 ②. Unity Catalog 레지스트리에는 단계가 없고(③), 이름은 카탈로그까지 포함한 3단이어야 합니다(⑤).
5. `input_example`도 `signature`도 주지 않고 `registered_model_name="main.rag.policy_bot"`으로 기록했습니다. 일어날 일로 알맞은 것은?\
   ① 버전 1로 정상 등록된다\
   ② signature가 없어 Unity Catalog 등록에서 오류가 난다\
   ③ 워크스페이스 레지스트리로 대신 등록된다\
   ④ alias가 자동으로 붙는다

   답. ②. Unity Catalog에 등록하는 모델은 signature가 있어야 하고, 둘 다 없으면 추론할 근거도 없습니다.
6. `main.rag.policy_bot`의 버전 4를 검증했고, 서빙은 `models:/main.rag.policy_bot@champion`을 가리킵니다. 지금 `champion`은 버전 3입니다. 버전 4로 교체하는 가장 알맞은 방법은?\
   ① 엔드포인트 설정의 버전 번호를 4로 고친다\
   ② `set_registered_model_alias("main.rag.policy_bot", "champion", 4)`\
   ③ 버전 3을 지운다\
   ④ 모델을 새 이름으로 다시 등록한다

   답. ②. alias만 옮기면 교체되고, 문제가 생기면 같은 호출로 3으로 되돌립니다.

flavor·resources·패키지·signature가 함께 실려야 서빙 환경이 노트북의 체인을 그대로 다시 세우고, 그 위에서 3단 이름과 alias가 거버넌스와 교체를 맡습니다.
