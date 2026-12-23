---
title: "에이전트용 경량 클라이언트 앱 만들기"
description: "AgentsClient로 스레드를 만들고 메시지를 더해 실행을 시작한 뒤, 상태를 폴링하고 함수 호출에 답하고 응답을 읽고 정리하기까지를 한 스크립트로 만들며, 같은 흐름의 새 이름인 대화와 응답까지 짝지어 정리합니다."
kind: "개념"
pubDate: "2026-12-24"
---

에이전트를 만들고 도구까지 붙였으면 남은 일은 사용자가 쓸 앱입니다. 생각하고 기억하고 도구를 고르는 일은 서비스가 하므로 앱은 가볍습니다. 말을 전하고, 끝났는지 묻고, 답을 보여 주면 됩니다. 이 노트는 그 왕복을 Python으로 밟습니다. 중간에 앱이 꼭 나서야 하는 자리가 한 번 있는데, 함수 호출입니다.

## 클라이언트와 에이전트

### AgentsClient

**AgentsClient**는 에이전트·스레드·메시지·실행을 다루는 클라이언트이고 `azure-ai-agents` 패키지에 들어 있습니다. 아홉 번째 노트의 `AIProjectClient`처럼 프로젝트 엔드포인트와 자격 증명 둘로 만듭니다.

```bash
pip install azure-ai-agents azure-identity
```

```python
import os
from azure.identity import DefaultAzureCredential
from azure.ai.agents import AgentsClient

agents = AgentsClient(
    endpoint=os.environ["PROJECT_ENDPOINT"],
    credential=DefaultAzureCredential(),
)
```

에이전트 정의는 이 객체에서 바로 `create_agent`·`get_agent`·`delete_agent`로 다루고, 나머지는 `agents.threads`·`agents.messages`·`agents.runs`처럼 이름대로 갈라져 있습니다.

### 에이전트 다시 쓰기

에이전트는 요청마다 만들지 않습니다. 한 번 만들어 id를 설정에 적어 두고, 앱은 그 id로 부릅니다.

```python
agent = agents.get_agent(os.environ["AGENT_ID"])
```

챗 창을 열 때마다 `create_agent`를 부르면 똑같은 에이전트가 계속 쌓입니다. 만드는 코드는 배포할 때 한 번 돌리는 쪽에 두고, 경량 앱에는 불러오는 코드만 둡니다.

## 스레드와 메시지

### 스레드 생성

```python
thread = agents.threads.create()
```

**스레드**는 대화 한 갈래의 이력을 서비스에 담아 두는 그릇입니다. 만들 때는 에이전트를 지정하지 않습니다. 누가 이 대화를 처리할지는 실행을 시작할 때 정합니다.

앱이 기억해야 하는 것은 `thread.id`입니다. 사용자가 내일 돌아와 이어서 말하려면 그 사용자의 스레드 id를 저장해 두었다가 다시 써야 합니다.

### 메시지 추가

```python
agents.messages.create(
    thread_id=thread.id,
    role="user",
    content="A-1042 언제 도착하나요?",
)
```

채팅 완료에서는 앞의 메시지 전부를 매번 다시 보냈습니다. 여기서는 새 메시지 하나만 보냅니다.

| | 챗 클라이언트 | 에이전트 클라이언트 |
| --- | --- | --- |
| 이력을 드는 쪽 | 앱의 `messages` 목록 | 서비스의 스레드 |
| 매번 보내는 것 | 목록 전체 | 새 메시지 하나 |
| 규칙이 있는 곳 | 목록 맨 앞의 시스템 메시지 | 에이전트의 지시문 |
| 답이 오는 법 | 호출이 곧 답을 돌려준다 | 실행이 끝난 뒤 스레드에서 읽는다 |

## 실행과 폴링

### 실행 시작

```python
run = agents.runs.create(thread_id=thread.id, agent_id=agent.id)
print(run.status)   # 대개 queued
```

**실행**은 스레드 하나를 에이전트 하나에게 맡겨 처리하게 하는 작업입니다. 그래서 id 둘이 모두 필요합니다. 이 호출은 일을 접수했다는 답만 하고 곧바로 돌아옵니다. 이때 메시지를 읽으면 아직 내가 쓴 말뿐입니다.

### 상태 확인

끝났는지는 앱이 물어봐야 합니다. 일정한 간격으로 상태를 다시 묻는 것을 **폴링**(polling)이라 합니다.

```python
import time

while run.status in ("queued", "in_progress"):
    time.sleep(1)
    run = agents.runs.get(thread_id=thread.id, run_id=run.id)
```

반복문 안에서 `run`을 새로 받아 오는 줄이 중요합니다. 처음 받은 객체는 그 순간의 사진이라 저절로 바뀌지 않습니다. 이 줄이 빠지면 실행이 끝나도 반복문은 영원히 돕니다.

| 상태 | 뜻 | 앱이 할 일 |
| --- | --- | --- |
| `queued` | 차례를 기다린다 | 기다린다 |
| `in_progress` | 처리하고 있다 | 기다린다 |
| `requires_action` | 함수 결과를 기다린다 | 함수를 실행해 결과를 낸다 |
| `completed` | 답을 스레드에 적었다 | 메시지를 읽는다 |
| `failed` | 오류로 끝났다 | `run.last_error`를 본다 |
| `cancelled` · `expired` | 취소되었거나 제때 못 끝냈다 | 새 실행을 시작한다 |

### 한 줄 처리와 스트리밍

폴링을 직접 쓰지 않아도 되는 길이 둘 있습니다. `create_and_process`는 시작부터 폴링까지 대신 하고 끝난 실행을 돌려줍니다.

```python
run = agents.runs.create_and_process(thread_id=thread.id, agent_id=agent.id)
```

`agents.runs.stream(...)`은 답을 조각으로 받아 글자가 나오는 대로 보여 줄 때 씁니다.

## 함수 호출 응답

### 결과 제출

함수 도구가 있는 에이전트는 실행 도중 `requires_action`에서 멈춥니다. 모델은 요청만 하고 실행은 앱이 하기 때문입니다. 앞의 반복문에 이 처리를 넣습니다. `get_order`는 앞 노트에서 정의해 에이전트에 등록한 함수입니다.

```python
from azure.ai.agents.models import FunctionTool, ToolOutput

functions = FunctionTool(functions={get_order})

while run.status in ("queued", "in_progress", "requires_action"):
    if run.status == "requires_action":
        outputs = []
        for call in run.required_action.submit_tool_outputs.tool_calls:
            result = functions.execute(call)
            outputs.append(ToolOutput(tool_call_id=call.id, output=result))
        agents.runs.submit_tool_outputs(
            thread_id=thread.id, run_id=run.id, tool_outputs=outputs
        )
    time.sleep(1)
    run = agents.runs.get(thread_id=thread.id, run_id=run.id)
```

호출마다 `tool_call_id`가 붙어 있습니다. 모델이 주문 둘을 한꺼번에 조회해 달라고 할 수도 있으므로, 어느 결과가 어느 요청의 답인지 이 id로 짝을 맞춥니다. 요청이 둘이면 결과도 둘을 한 번에 냅니다. 결과를 안 내고 시간이 지나면 실행은 `expired`가 됩니다.

### 자동 처리

함수를 실행해 결과를 내는 일도 SDK에 맡길 수 있습니다.

```python
from azure.ai.agents.models import ToolSet

toolset = ToolSet()
toolset.add(functions)
agents.enable_auto_function_calls(toolset)
run = agents.runs.create_and_process(thread_id=thread.id, agent_id=agent.id)
```

이때도 함수는 서비스가 아니라 이 스크립트가 도는 컴퓨터에서 실행됩니다. 실행 전에 사용자에게 확인을 받거나 인자를 검사해야 하면 앞의 반복문을 직접 쓰는 편이 맞습니다.

## 응답과 정리

### 메시지 읽기

`completed`를 확인한 다음 스레드에서 답을 읽습니다.

```python
from azure.ai.agents.models import ListSortOrder

if run.status == "completed":
    for m in agents.messages.list(thread_id=thread.id, order=ListSortOrder.ASCENDING):
        if m.text_messages:
            print(f"{m.role.value}: {m.text_messages[-1].text.value}")
else:
    print("실행 실패:", run.status, run.last_error)
```

차례를 정하지 않으면 최신 메시지가 먼저 옵니다. 대화를 읽는 차례로 보여 주려면 오름차순을 지정합니다.

이어서 물을 때는 같은 스레드에 메시지를 더하고 실행을 새로 시작합니다. 스레드는 그대로, 실행은 물음마다 하나입니다.

### 스레드와 에이전트 삭제

시험하며 만든 것은 지웁니다.

```python
agents.threads.delete(thread.id)
agents.delete_agent(agent.id)
```

둘은 따로 지웁니다. 에이전트를 지워도 스레드에 쌓인 대화는 남고, 스레드를 지워도 에이전트는 남습니다. 올린 파일과 벡터 저장소도 각자 지워야 합니다. 운영에서는 대화가 끝난 스레드를 보관 기간에 맞춰 지우고, 에이전트는 다른 사용자가 계속 쓰므로 두어야 합니다. 앱을 닫을 때마다 `delete_agent`를 부르면 다음 사용자가 부를 에이전트가 없습니다.

## 새 에이전트 서비스

### 이름의 짝

지금까지의 스레드·실행 방식을 Microsoft는 **클래식 에이전트**라 부르고, 2027년 3월 31일에 종료한다고 알리고 있습니다. 새 서비스는 응답 API 위에 서고 `azure-ai-projects` 2.x로 다룹니다. 하는 일의 짝은 이렇습니다.

| 하는 일 | 클래식(`AgentsClient`) | 새 서비스(`AIProjectClient`) |
| --- | --- | --- |
| 에이전트 정의 | `create_agent` | `agents.create_version` |
| 대화 이력 | 스레드 `threads.create` | 대화 `conversations.create` |
| 한 번 처리하기 | 실행 `runs.create` | 응답 `responses.create` |
| 답 읽기 | `messages.list` | `response.output_text` |
| 에이전트를 가리키는 값 | 에이전트 id | 에이전트 이름과 버전 |

### 새 방식의 코드

```python
from azure.ai.projects import AIProjectClient

project = AIProjectClient(
    endpoint=os.environ["PROJECT_ENDPOINT"], credential=DefaultAzureCredential()
)
client = project.get_openai_client()

conversation = client.conversations.create()
response = client.responses.create(
    conversation=conversation.id,
    input="A-1042 언제 도착하나요?",
    extra_body={"agent_reference": {"name": "order-agent", "type": "agent_reference"}},
)
print(response.output_text)
```

폴링이 사라지고 호출이 곧 답을 돌려줍니다. 그래도 앱이 함수를 실행한다는 점은 그대로입니다. 응답의 출력에 함수 호출 항목이 들어 있으면 실행해서 그 결과를 다음 입력으로 보냅니다. `thread`와 `run`이 보이면 클래식, `conversation`과 `response`가 보이면 새 방식입니다.

## 연습 문제

1. 다음을 에이전트에게 물어 답을 받는 차례로 늘어놓으세요.\
   가. 실행이 끝날 때까지 상태를 확인한다\
   나. 스레드를 만든다\
   다. 스레드의 메시지를 읽는다\
   라. 사용자 메시지를 더한다\
   마. 실행을 시작한다

   답. 나 → 라 → 마 → 가 → 다. 그릇을 만들고, 말을 넣고, 맡기고, 기다리고, 읽습니다.
2. `runs.create` 바로 다음 줄에서 메시지를 읽었더니 사용자가 쓴 말만 나옵니다. 까닭은?\
   ① 실행이 아직 끝나지 않았다\
   ② 스레드가 지워졌다\
   ③ 에이전트에 지시문이 없다\
   ④ 자격 증명이 틀렸다

   답. ①. 이 호출은 접수만 하고 돌아옵니다. `completed`를 확인한 다음에 읽습니다.
3. `while run.status in ("queued", "in_progress"):` 아래에 `time.sleep(1)` 한 줄만 두었더니 실행이 끝난 뒤에도 반복문이 멈추지 않습니다. 무엇을 더해야 하나요?

   답. 반복문 안에서 `run = agents.runs.get(thread_id=thread.id, run_id=run.id)`로 상태를 새로 받아 오는 줄입니다. 처음 받은 객체의 상태는 저절로 바뀌지 않습니다.
4. 실행 상태가 `requires_action`입니다. 앱이 할 일은?\
   ① 스레드를 새로 만든다\
   ② 요청받은 함수를 실행해 호출 id와 함께 결과를 제출한다\
   ③ 메시지 목록에서 답을 읽는다\
   ④ 그대로 기다린다

   답. ②. 이 상태는 앱의 결과를 기다리는 것이라 가만히 두면 만료됩니다.
5. 모델이 한 실행에서 `get_order`를 두 번 요청했습니다. 두 결과가 뒤바뀌지 않게 하는 값은?\
   ① `thread_id`\
   ② `agent_id`\
   ③ `tool_call_id`\
   ④ `run_id`

   답. ③. 나머지 셋은 두 호출이 같은 값을 가지므로 구별에 쓸 수 없습니다.
6. 챗 앱에 하루 사용자 300명이 각각 대화 하나를 열어 네 번씩 묻습니다. 에이전트는 하나를 함께 씁니다. 그날 생기는 스레드와 실행은 각각 몇 개인가요?

   답. 스레드 300개, 실행 300 × 4 = 1,200개. 스레드는 대화마다, 실행은 물음마다 하나입니다.
7. 클래식 방식의 실행에 해당하는 새 서비스의 개념은?\
   ① 대화(conversation)\
   ② 응답(response)\
   ③ 에이전트 버전\
   ④ 연결(connection)

   답. ②. 이력이 쌓이는 대화는 스레드의 짝이고, 한 번 처리하는 응답이 실행의 짝입니다.

앱이 쥐는 것은 결국 id 셋입니다. 에이전트 id는 누구에게, 스레드 id는 어느 대화를, 실행 id는 이번 처리가 어디까지 왔는지를 가리킵니다.
