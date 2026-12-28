---
title: "Lakebase로 세션을 넘는 메모리 구성"
description: "Lakebase PostgreSQL에 연결 풀을 세우고, AsyncPostgresSaver를 LangGraph 체크포인터로 등록해 대화 스레드 상태를 저장했다가 다시 이어 가는 구성을 코드로 읽는 법을 정리합니다."
kind: "개념"
pubDate: "2026-12-29"
---

12번 노트는 정보를 어느 원천에 둘지 골랐습니다. 이 노트는 그 가운데 Lakebase를 골랐을 때 실제로 무엇을 어떤 차례로 세우는지를 코드로 봅니다. 넷째 영역(비중 18%)에서 코드를 가장 직접 읽게 되는 목표라, 클래스 이름과 호출 차례를 눈에 익혀 두는 것이 이 노트의 일입니다. 부품은 넷입니다. 상태가 저장되는 Lakebase, 거기로 가는 연결 풀, 상태를 읽고 쓰는 체크포인터, 그리고 어느 대화의 상태인지 가리키는 스레드 번호입니다.

## Lakebase 영속 저장소

### PostgreSQL 연결

Lakebase는 Databricks가 관리하는 Postgres 호환 데이터베이스이므로(01번 노트), 파이썬에서는 보통의 Postgres 드라이버로 붙습니다. 그래서 Postgres용으로 만들어진 메모리 도구를 고치지 않고 그대로 쓸 수 있습니다. 에이전트 프로세스의 메모리에 상태를 두면 프로세스가 다시 뜨거나 요청이 다른 복제본으로 가는 순간 사라지지만, Lakebase에 두면 어느 프로세스가 요청을 받든 같은 상태를 읽습니다. 이렇게 프로세스가 끝나도 남는 저장소를 영속 저장소라고 부릅니다.

### 토큰 인증

보통의 Postgres와 다른 곳은 비밀번호 자리입니다. Databricks 신원으로 붙을 때는 고정 비밀번호 대신 **OAuth 토큰**, 곧 정해진 시간이 지나면 만료되는 임시 자격 증명을 비밀번호 자리에 넣습니다. 토큰을 연결 문자열에 한 번 적어 두고 끝내면 처음에는 잘 되다가, 토큰이 만료된 뒤 새 연결을 여는 순간부터 인증이 실패합니다. 새 연결을 열 때마다 유효한 토큰을 받아 오도록 만들어야 하고, 뒤에서 볼 Databricks 쪽 클래스가 그 일을 대신합니다.

## 연결 풀

### 연결 재사용

**연결 풀**은 데이터베이스 연결을 미리 몇 개 열어 두고 요청마다 빌려줬다가 돌려받는 장치입니다. 에이전트는 한 턴 안에서도 상태를 여러 번 읽고 쓰는데, 그때마다 연결을 새로 열면 인증과 접속 과정이 되풀이됩니다. 풀은 그 값을 덜고, 동시에 열리는 연결 수에 위쪽 한계를 둡니다. 비동기 코드에서는 `psycopg_pool`의 `AsyncConnectionPool`을 씁니다.

풀의 크기는 프로세스마다 따로 셉니다. `max_size=10`인 앱을 복제본 넷으로 띄우면 데이터베이스가 받는 연결은 최대 40개입니다. 풀 하나의 숫자만 보고 데이터베이스 한계 안이라고 판단하면 어긋납니다.

### 두 연결 옵션

LangGraph의 Postgres 체크포인터에 풀을 넘길 때는 연결 옵션 둘을 함께 지정합니다.

| 옵션 | 하는 일 | 빠졌을 때 |
| --- | --- | --- |
| `autocommit=True` | 문장마다 바로 확정한다 | `setup()`이 인덱스를 만들다 실패한다 |
| `row_factory=dict_row` | 행을 컬럼 이름으로 읽게 한다 | 이름으로 값을 꺼내는 코드가 깨진다 |

앞쪽은 이유까지 알아 둘 만합니다. `setup()`은 인덱스를 `CREATE INDEX CONCURRENTLY`로 만드는데, Postgres는 이 문장을 트랜잭션 블록 안에서 실행하지 못하게 막습니다. `autocommit`이 꺼진 연결은 첫 문장부터 트랜잭션을 열어 두므로 거기서 오류가 납니다.

## LangGraph 체크포인터

### 체크포인터의 자리

**LangGraph**는 에이전트의 단계를 노드로, 단계 사이의 흐름을 간선으로 적는 프레임워크입니다. **체크포인터**는 그 그래프가 단계를 하나 마칠 때마다 상태 전체를 저장소에 남기는 부품이고, 그렇게 남은 스냅샷 하나하나가 체크포인트입니다. 체크포인터는 그래프를 실행할 때가 아니라 컴파일할 때 등록합니다. `compile()`에 넘기지 않으면 풀과 테이블을 다 만들어 두어도 아무 상태도 저장되지 않습니다.

### AsyncPostgresSaver

`AsyncPostgresSaver`는 체크포인트를 Postgres에 쓰는 비동기 체크포인터입니다. 네 부품을 이으면 이렇게 됩니다.

```python
from psycopg.rows import dict_row
from psycopg_pool import AsyncConnectionPool
from langgraph.checkpoint.postgres.aio import AsyncPostgresSaver

async def main():
    async with AsyncConnectionPool(
        conninfo=LAKEBASE_URI,
        max_size=10,
        open=False,
        kwargs={"autocommit": True, "row_factory": dict_row},
    ) as pool:
        checkpointer = AsyncPostgresSaver(pool)
        await checkpointer.setup()                          # 테이블 준비
        graph = builder.compile(checkpointer=checkpointer)  # 등록

        config = {"configurable": {"thread_id": "trip-42"}}
        await graph.ainvoke({"messages": [("user", "오사카 출장 잡아 줘")]}, config)
```

짝을 맞춰 읽습니다. `AsyncPostgresSaver`는 비동기 풀과 `ainvoke`에, 이름이 비슷한 `PostgresSaver`는 동기 풀과 `invoke`에 붙습니다. 그리고 `InMemorySaver`는 같은 자리에 꽂히지만 프로세스 메모리에만 쓰므로, 재시작 뒤에도 남아야 한다는 요구에는 맞지 않습니다.

### setup()

`setup()`은 체크포인트를 담을 테이블과 인덱스를 만들고, 라이브러리가 올라가며 바뀐 스키마를 반영합니다. 처음 쓰기 전에 직접 불러야 하고, 비동기 클래스에서는 `await`를 붙입니다. 빠뜨리면 첫 실행에서 `relation "checkpoints" does not exist` 오류가 납니다. 이미 만들어진 뒤 다시 불러도 적용한 판을 기록해 두고 건너뛰므로 데이터가 지워지지 않습니다. 테이블을 만드는 권한이 필요한 일이라, 매 요청이 아니라 배포나 앱 시작 때 한 번 부르는 자리에 둡니다.

### Databricks 제공 클래스

`databricks-langchain` 패키지의 `AsyncCheckpointSaver`는 `AsyncPostgresSaver`를 물려받아 Lakebase용 풀을 안에 품은 클래스입니다. 새 연결마다 토큰을 넣는 일과 위의 두 옵션을 스스로 처리하므로, Lakebase 이름만 넘기면 됩니다.

```python
from databricks_langchain import AsyncCheckpointSaver

async with AsyncCheckpointSaver(instance_name="agent-memory") as checkpointer:
    await checkpointer.setup()
    graph = builder.compile(checkpointer=checkpointer)
```

등록하는 자리와 `setup()`, 스레드 번호를 넘기는 법은 똑같습니다. 달라지는 것은 연결을 누가 관리하는가뿐입니다.

## 대화 스레드

### 스레드 상태 저장

**스레드**는 이어지는 대화 하나를 가리키는 단위이고, `thread_id`가 그 이름입니다. 체크포인터는 이 값을 열쇠로 상태를 쓰고 읽습니다. 같은 `thread_id`로 부르면 저장된 상태 위에 새 메시지가 얹히고, 다른 값으로 부르면 빈 상태에서 시작합니다. 체크포인터를 등록한 그래프를 `thread_id` 없이 부르면 오류가 납니다.

그래서 「저장은 되는데 이어지지 않는다」는 증상의 원인은 저장소보다 열쇠 쪽에 있기 쉽습니다. 요청마다 새 UUID를 만들어 `thread_id`로 넘기면 테이블에는 행이 꾸준히 쌓이는데 에이전트는 매번 처음 만난 사람처럼 굽니다. 거꾸로 모든 사용자가 같은 값을 쓰면 남의 대화가 섞입니다.

### 중단과 재개

단계마다 상태가 남으므로 중간에 멈춘 실행도 이어 갈 수 있습니다. 조회 노드가 끝나고 답변 노드에서 오류가 났다면, 입력 자리에 `None`을 넣고 같은 `thread_id`로 다시 부릅니다.

```python
state = await graph.aget_state(config)
print(state.next)                       # ('reply',) — 아직 안 끝난 노드
await graph.ainvoke(None, config)       # 새 입력 없이 이어 간다
```

끝난 조회 노드는 다시 돌지 않고 답변 노드부터 실행됩니다. 다만 실패한 노드는 처음부터 다시 돕니다. 그 노드가 결제나 메일 발송처럼 바깥을 바꾸는 일을 한다면, 두 번 실행돼도 결과가 같게 만들어 두어야 합니다.

### 스레드와 장기 메모리

체크포인터가 지키는 것은 한 스레드의 상태입니다. 창을 닫았다가 다음 날 같은 스레드를 열면 이어지지만, 새 스레드를 만들면 어제 말한 선호는 보이지 않습니다. 스레드를 가로지르는 사실은 같은 Lakebase 안에 두더라도 다른 테이블에, 스레드가 아니라 사용자를 열쇠로 남깁니다. LangGraph에서는 이것을 스토어라고 부르며, 등록하는 인자도 `compile(checkpointer=..., store=...)`로 갈립니다.

| | 체크포인터 | 스토어 |
| --- | --- | --- |
| 열쇠 | `thread_id` | 사용자 등으로 나눈 네임스페이스 |
| 담는 것 | 단계마다의 그래프 상태 전체 | 골라서 쓴 사실과 선호 |
| 쓰는 시점 | 저절로, 단계마다 | 코드나 도구가 명시적으로 |
| 맞는 요구 | 멈춘 대화를 이어 간다 | 새 대화에서도 기억한다 |

두 요구는 모두 「세션을 넘는다」로 읽히므로, 시나리오가 같은 대화로 돌아오는지 새 대화를 여는지를 먼저 확인합니다. 스토어에 남긴 것을 어떻게 꺼내는지는 14번 노트가 이어받습니다.

## 연습 문제

1. LangGraph 에이전트에 `AsyncPostgresSaver(pool)`을 만들고 `compile(checkpointer=checkpointer)`까지 했습니다. 새 Lakebase 데이터베이스에서 첫 요청을 보내자 `relation "checkpoints" does not exist` 오류가 납니다. 고칠 방법은?\
   ① `thread_id`를 새 값으로 바꾼다\
   ② 첫 사용 전에 `await checkpointer.setup()`을 부른다\
   ③ 풀의 `max_size`를 늘린다\
   ④ `ainvoke`를 `invoke`로 바꾼다

   답. ②. 체크포인트 테이블을 만드는 것은 `setup()`이고 처음 쓰기 전에 직접 불러야 합니다. 나머지는 테이블이 없다는 사실을 바꾸지 못합니다.
2. Lakebase의 체크포인트 테이블에는 행이 늘고 있는데, 사용자가 메시지를 보낼 때마다 에이전트가 앞 대화를 모릅니다. 가장 먼저 확인할 것은?\
   ① 요청마다 `thread_id`를 새로 만들고 있지 않은지\
   ② `setup()`을 두 번 부르지 않았는지\
   ③ 임베딩 모델의 차원이 맞는지\
   ④ 풀을 닫지 않았는지

   답. ①. 쓰기는 되고 있으므로 저장소와 테이블은 멀쩡합니다. 읽을 때 다른 열쇠를 쓰면 빈 상태에서 시작합니다. `setup()`은 여러 번 불러도 해가 없습니다.
3. 앱 복제본이 6개이고 각 복제본이 `AsyncConnectionPool`을 하나씩 가집니다. 이 앱에 쓸 수 있는 데이터베이스 연결이 모두 50개일 때, 풀마다 줄 수 있는 `max_size`의 최댓값과 그때 남는 연결 수는?

   답. 8개, 2개. $$50 \div 6$$ 은 8.33…이므로 한 풀에 8개까지 줄 수 있고, 최대 $$8 \times 6 = 48$$ 개를 써서 2개가 남습니다. 9개를 주면 $$9 \times 6 = 54$$ 개로 한도를 넘습니다.
4. 다음 가운데 `AsyncPostgresSaver`에 넘기는 연결 풀에 지정해야 하는 연결 옵션 **둘**을 고르시오.\
   ① `autocommit=True`\
   ② `embedding_dims=1024`\
   ③ `row_factory=dict_row`\
   ④ `pipeline_type="TRIGGERED"`\
   ⑤ `thread_id="default"`

   답. ①과 ③. ②는 임베딩 설정, ④는 AI Search 인덱스 설정이고, ⑤는 연결이 아니라 실행할 때 `config`로 넘기는 값입니다.
5. 조회 → 요약 → 답변 세 노드로 된 그래프가 요약 노드에서 오류로 멈췄습니다. 체크포인터가 등록되어 있을 때 `await graph.ainvoke(None, config)`를 같은 `thread_id`로 부르면 어떤 노드가 실행됩니까?\
   ① 조회, 요약, 답변\
   ② 요약, 답변\
   ③ 답변\
   ④ 아무것도 실행되지 않는다

   답. ②. 조회까지의 상태는 체크포인트에 남아 있어 다시 돌지 않고, 실패한 요약 노드부터 이어집니다.
6. 사용자가 지난주 대화에서 「보고서는 항상 표로」라고 말했습니다. 이번 주에 새 대화를 열어도 이 선호가 적용되어야 합니다. 체크포인터만 등록된 지금 구성에 필요한 변경은?\
   ① 체크포인터를 `InMemorySaver`로 바꾼다\
   ② 연결 풀의 크기를 늘린다\
   ③ 사용자를 열쇠로 하는 스토어를 두고 선호를 거기에 쓴다\
   ④ `setup()`을 요청마다 부른다

   답. ③. 체크포인터는 스레드 하나의 상태만 이어 줍니다. 새 스레드에서도 읽히려면 스레드가 아니라 사용자를 열쇠로 남긴 장기 메모리가 있어야 합니다.
7. Lakebase에 붙는 에이전트가 배포 직후에는 잘 돌다가, 시간이 지나 새 연결을 열 때부터 인증 오류를 냅니다. 연결 문자열의 비밀번호 자리에는 배포할 때 받은 OAuth 토큰이 적혀 있습니다. 알맞은 해결은?\
   ① 새 연결을 열 때마다 유효한 토큰을 받아 넣게 한다\
   ② `row_factory`를 뺀다\
   ③ 스레드 수를 줄인다\
   ④ 체크포인트 테이블을 지우고 다시 만든다

   답. ①. 토큰은 만료되므로 한 번 적어 둔 값으로는 새 연결을 열 수 없습니다. `AsyncCheckpointSaver`처럼 토큰 교체를 맡는 클래스를 쓰는 것도 같은 해결입니다.
