---
title: "Agent Framework와 멀티에이전트"
description: "Mosaic AI Agent Framework로 에이전트를 짜는 순서, MLflow ChatAgent 인터페이스, 도구를 붙여 로컬에서 돌리는 법, Genie Space와 conversational API로 테이블 데이터를 가져오는 법, 감독자-작업자 구조를 정리합니다."
kind: "개념"
pubDate: "2026-12-23"
---

도구 정의 노트가 화면에서 만드는 Agent Bricks를 다뤘다면, 이 노트는 코드로 에이전트를 짜는 길입니다. 시험 가이드의 Application Development 영역은 Agent Framework로 에이전트를 만들고, Genie Space와 conversational API로 데이터를 가져오고, 여러 에이전트를 묶는 구조를 이해하는 것을 목표로 둡니다.

## Mosaic AI Agent Framework

### 맡는 범위

**Mosaic AI Agent Framework**는 에이전트를 코드로 짜고, MLflow로 기록하고, 평가하고, 서빙 엔드포인트로 배포하기까지를 묶은 Databricks의 도구 한 벌입니다. 안쪽은 LangGraph든 OpenAI SDK든 순수 파이썬이든 상관없습니다. 프레임워크가 요구하는 것은 바깥 모양 하나, 곧 정해진 인터페이스에 맞춰 입력을 받고 출력을 내는 것입니다.

| 단계 | 쓰는 것 |
| --- | --- |
| 작성 | `ChatAgent`를 상속한 클래스, 안쪽은 아무 라이브러리 |
| 기록 | `mlflow.pyfunc.log_model`(코드 파일을 넘기는 models-from-code) |
| 등록 | Unity Catalog의 3단 이름 |
| 평가 | MLflow 평가와 리뷰 앱 |
| 배포 | `databricks.agents.deploy` |

### Agent Bricks와의 경계

화면에서 만드는 Agent Bricks와 코드로 짜는 Agent Framework는 같은 서빙·평가 인프라 위에 섭니다. 갈리는 것은 손이 닿는 깊이입니다. Agent Bricks는 정해진 모양(지식 질의응답, 정보 추출, 다중 에이전트 감독자)에 맞으면 빠르고, 도구 호출 순서를 직접 정하거나 상태를 따로 들고 가야 하면 Agent Framework로 내려옵니다.

## ChatAgent 인터페이스

### 입력과 출력

**ChatAgent**는 MLflow가 정한 대화형 에이전트의 인터페이스입니다. `mlflow.pyfunc.ChatAgent`를 상속하고 `predict`를 구현하면, 입력은 메시지 목록으로 들어오고 출력은 `ChatAgentResponse`로 나갑니다. 메시지마다 `role`과 `content`가 있고, 도구를 부른 흔적도 메시지로 남습니다.

```python
import uuid
from mlflow.pyfunc import ChatAgent
from mlflow.types.agent import ChatAgentMessage, ChatAgentResponse, ChatContext

class FaqAgent(ChatAgent):
    def predict(self, messages: list[ChatAgentMessage],
                context: ChatContext | None = None,
                custom_inputs: dict | None = None) -> ChatAgentResponse:
        question = messages[-1].content
        answer = run_graph(question)          # 안쪽은 LangGraph든 무엇이든 된다
        return ChatAgentResponse(messages=[
            ChatAgentMessage(id=str(uuid.uuid4()), role="assistant", content=answer)
        ])
```

`custom_inputs`는 메시지 말고 따로 넘길 값(사용자 부서, 실험 플래그 같은 것)을 담는 자리이고, 출력 쪽 짝은 `custom_outputs`입니다.

### 인터페이스를 지키는 값

인터페이스를 맞추면 세 가지가 저절로 따라옵니다. 서빙 엔드포인트가 그 요청을 받고, 리뷰 앱이 대화를 그리고, 추적(tracing)이 도구 호출을 단계별로 남깁니다. 스트리밍이 필요하면 `predict_stream`을 함께 구현해 조각(`ChatAgentChunk`)을 차례로 내보냅니다.

## 도구와 로컬 실행

### 도구 붙이기

도구는 Unity Catalog 함수로 등록해 두면 여러 에이전트가 같은 것을 권한과 함께 나눠 씁니다. `databricks_langchain`의 `UCFunctionToolkit`이 함수 이름을 받아 LangChain 도구로 바꿔 주고, LangGraph의 `create_react_agent`가 모델과 도구를 엮어 도구 호출 루프를 만듭니다.

```python
from databricks_langchain import ChatDatabricks, UCFunctionToolkit
from langgraph.prebuilt import create_react_agent

llm = ChatDatabricks(endpoint="databricks-meta-llama-3-3-70b-instruct")
tools = UCFunctionToolkit(function_names=["main.hr.lookup_leave_policy"]).tools
graph = create_react_agent(llm, tools)
```

모델은 도구의 이름과 설명을 보고 부를지와 인자를 정합니다.

### 로컬에서 돌리기

배포 전에 노트북에서 직접 불러 봅니다. 에이전트 코드를 `agent.py` 같은 파일에 두고 마지막 줄에서 `mlflow.models.set_model(AGENT)`로 기록할 객체를 지정해 두면, 노트북에서 바로 불러 시험합니다.

```python
from agent import AGENT

result = AGENT.predict({"messages": [{"role": "user", "content": "올해 연차 이월 한도는?"}]})
print(result.messages[-1].content)
```

이 단계에서 MLflow 추적을 켜 두면 모델이 어느 도구를 어떤 인자로 불렀고 무엇을 받았는지가 단계별로 남습니다.

## Genie Space 연동

### Genie Space

**Genie Space**는 테이블 몇 개와 그 설명, 예시 질의를 묶어 두고 자연어 질문을 SQL로 바꿔 답하게 하는 Databricks의 공간입니다. 「지난 분기 지역별 매출 합계」 같은 질문은 문서를 검색해 청크를 읽을 일이 아니라 테이블에 질의할 일이므로, RAG 대신 Genie의 자리입니다. 에이전트는 Genie Space를 도구나 작업자 하나로 붙여 숫자 질문을 넘깁니다.

```python
from databricks_langchain.genie import GenieAgent

sales_genie = GenieAgent(
    genie_space_id="01ef0000000000000000000000000000",
    genie_agent_name="sales_genie",
    description="매출·주문 테이블에 대한 집계 질문에 답한다",
)
```

### conversational API

**conversational API**는 Genie Space와 대화를 주고받는 REST 인터페이스입니다. 대화를 열고, 답이 준비될 때까지 메시지 상태를 확인하고, 생성된 SQL의 결과를 받는 순서입니다.

1. `POST /api/2.0/genie/spaces/{space_id}/start-conversation` — 첫 질문으로 대화를 연다. 대화 id와 메시지 id가 돌아온다
2. `GET .../conversations/{conversation_id}/messages/{message_id}` — 상태가 완료가 될 때까지 확인한다
3. 완료된 메시지의 첨부(attachment)에서 SQL과 그 질의 결과를 받는다
4. 이어지는 질문은 `POST .../conversations/{conversation_id}/messages`로 같은 대화에 보낸다

파이썬 SDK는 이 순서를 `WorkspaceClient().genie.start_conversation_and_wait(space_id, content)` 한 줄로 감쌉니다. 같은 대화 id로 이어 물으면 Genie가 앞 질문의 맥락(「그중 서울만」)을 이어받습니다. 새 대화를 열면 그 맥락이 끊깁니다.

## 감독자-작업자 구조

### 역할 나누기

에이전트 하나에 도구를 스무 개 붙이면 모델이 도구를 고르는 정확도가 떨어지고 프롬프트도 길어집니다. **감독자-작업자 구조**는 요청을 받아 어느 작업자에게 넘길지만 정하는 감독자 에이전트와, 좁은 일 하나씩을 맡은 작업자 에이전트들로 나누는 방식입니다. 작업자는 문서 검색 에이전트, Genie 에이전트, 티켓 발행 에이전트처럼 저마다 도구 몇 개만 들고, 감독자는 작업자의 이름과 설명만 봅니다.

| 구분 | 단일 에이전트 | 감독자-작업자 |
| --- | --- | --- |
| 도구 수 | 한 모델이 전부 | 작업자마다 몇 개 |
| 라우팅 | 모델이 도구를 직접 고름 | 감독자가 작업자를 고름 |
| 바꾸기 | 프롬프트 하나를 고침 | 작업자 하나를 갈아 끼움 |
| 비용 | 호출이 적다 | 감독자 호출이 한 번 더 든다 |

### 쓰는 자리와 안 쓰는 자리

감독자-작업자 구조는 갈래가 뚜렷이 다른 요청이 섞여 들어올 때 값을 합니다 — 문서 질문과 숫자 질문과 처리 요청이 한 창구로 들어오는 사내 도우미 같은 자리입니다. 요청이 한 갈래뿐이면 감독자는 언제나 같은 작업자를 고르는 호출 한 번을 더 쓸 뿐이라 단일 에이전트나 체인이 낫습니다. 화면에서는 Agent Bricks의 Multi-Agent Supervisor가, 코드로는 LangGraph의 감독자 노드가 이 일을 합니다.

## 로깅과 배포

### models-from-code

에이전트는 객체를 피클로 굳히는 대신 코드 파일을 그대로 기록합니다. 이것을 **models-from-code**라 부릅니다. 피클로 안 굳는 LangGraph 그래프도 이렇게 기록합니다.

```python
import mlflow
from mlflow.models.resources import DatabricksServingEndpoint, DatabricksGenieSpace

mlflow.set_registry_uri("databricks-uc")
with mlflow.start_run():
    info = mlflow.pyfunc.log_model(
        artifact_path="agent",
        python_model="agent.py",
        resources=[DatabricksServingEndpoint(endpoint_name="databricks-meta-llama-3-3-70b-instruct"),
                   DatabricksGenieSpace(genie_space_id="01ef0000000000000000000000000000")],
        registered_model_name="main.hr.helpdesk_agent",
    )
```

`resources`에 에이전트가 부르는 엔드포인트와 Genie Space를 적어 두면 배포할 때 그 자원에 접근할 자격 증명이 자동으로 붙습니다.

### deploy

등록한 버전은 `databricks.agents.deploy("main.hr.helpdesk_agent", 1)`로 배포합니다. 이 한 줄이 서빙 엔드포인트를 만들고, 리뷰 앱을 열고, 요청과 응답을 추론 테이블에 남기는 설정까지 함께 겁니다. 일반 모델 서빙과 다른 점이 이 덤들입니다.

## 연습 문제

1. Mosaic AI Agent Framework에서 에이전트를 MLflow `ChatAgent` 인터페이스에 맞춰 작성할 때 얻는 것으로 알맞은 것을 **둘** 고르시오.\
   ① 서빙 엔드포인트가 표준 대화 요청을 그대로 받는다\
   ② 에이전트 안쪽을 반드시 LangChain으로 짜야 한다\
   ③ 리뷰 앱과 추적이 메시지와 도구 호출을 그대로 보여 준다\
   ④ 도구 정의가 필요 없어진다\
   ⑤ 벡터 인덱스가 자동으로 만들어진다

   답. ①과 ③. 인터페이스는 바깥 모양만 정하므로 안쪽 라이브러리는 자유이고(②), 도구 정의나 인덱스와는 무관합니다.
2. `ChatAgent`의 `predict`에서 메시지가 아닌 값(사용자 부서 같은 것)을 받는 자리는?\
   ① `context`\
   ② `custom_inputs`\
   ③ `params`\
   ④ `model_input`

   답. ②. 출력 쪽에도 같은 짝인 `custom_outputs`가 있습니다.
3. 사용자가 Genie Space에 「지난달 지역별 주문 수」를 물은 뒤 「그중 부산만 보여 줘」라고 이어 물었습니다. conversational API에서 두 번째 질문을 보내는 방법으로 알맞은 것은?\
   ① `start-conversation`으로 새 대화를 연다\
   ② 같은 `conversation_id`의 `messages`에 보낸다\
   ③ SQL을 직접 써서 SQL 웨어하우스에 보낸다\
   ④ 첫 질문과 두 번째 질문을 합쳐 새 대화를 연다

   답. ②. 같은 대화에 보내야 「그중」이 가리키는 앞 결과를 Genie가 이어받습니다.
4. 사내 도우미에 문서 질문, 매출 집계 질문, 휴가 신청 처리가 한 창구로 들어옵니다. 도구가 스무 개로 늘면서 도구를 잘못 고르는 일이 잦아졌습니다. 알맞은 구조는?\
   ① 도구 스무 개를 그대로 두고 시스템 프롬프트를 길게 쓴다\
   ② 감독자가 문서·Genie·처리 작업자 중 하나를 고르게 나눈다\
   ③ 도구를 모두 빼고 RAG 체인 하나로 답한다\
   ④ 컨텍스트 창이 더 긴 모델로만 바꾼다

   답. ②. 갈래가 다른 요청이 섞인 자리라 작업자마다 도구를 좁히는 쪽입니다.
5. 다음 단계를 에이전트 개발 순서대로 늘어놓은 것은?\
   (가) `databricks.agents.deploy`로 배포\
   (나) 노트북에서 `AGENT.predict`로 로컬 실행\
   (다) `ChatAgent`를 상속해 `agent.py` 작성\
   (라) `mlflow.pyfunc.log_model`로 기록하고 Unity Catalog에 등록\
   ① 다 → 라 → 나 → 가\
   ② 다 → 나 → 라 → 가\
   ③ 나 → 다 → 라 → 가\
   ④ 다 → 나 → 가 → 라

   답. ②. 작성하고, 로컬에서 시험하고, 기록·등록한 뒤 배포합니다. 배포는 등록된 버전을 가리키므로 등록보다 앞설 수 없습니다.
6. 에이전트가 LangGraph 그래프라 피클로 직렬화되지 않습니다. 기록 방법으로 알맞은 것은?\
   ① `python_model`에 코드 파일 경로를 넘기는 models-from-code\
   ② 그래프를 JSON으로 바꿔 아티팩트로 저장\
   ③ 기록하지 않고 노트북에서 바로 서빙\
   ④ `mlflow.transformers.log_model`로 기록

   답. ①. 코드 파일을 기록하고 서빙 쪽에서 그 파일을 다시 실행해 에이전트를 세웁니다.

Agent Framework는 바깥 모양만 정합니다. 숫자 질문은 Genie로, 갈래가 섞인 요청은 감독자-작업자로, 배포는 등록한 버전을 `agents.deploy`로 보냅니다.
