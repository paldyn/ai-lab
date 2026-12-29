---
title: "LLM 서비스 배포: API 서버부터 모니터링까지"
description: "8B 모델을 24GB 카드에 올려 서비스로 내보내는 과정입니다. 스트리밍이 끊기는 자리, 동시 요청과 대기열의 계산, 레이트 리밋, 배포 중 종료, 지표 넷을 숫자로 따라갑니다."
author: "PALDYN Team"
pubDate: "2026-05-29"
category: "ml-ops"
level: "중급"
tags: ["LLM배포", "FastAPI", "스트리밍", "Docker", "모니터링", "프로덕션", "프로젝트"]
featured: false
draft: false
---
[지난 글](/articles/project-finetune-pipeline)에서 데이터 준비부터 학습과 평가까지 파인튜닝 파이프라인을 세웠다. 이번에는 그렇게 만든 모델을 서비스로 내보낸다. 노트북에서 잘 돌던 코드를 서버에 올리면 새로 생기는 문제는 모델의 똑똑함과 거의 관계가 없다. 토큰이 화면에 한꺼번에 쏟아지고, 요청이 몰리면 전부 함께 느려지고, 배포할 때마다 누군가의 답변이 중간에 끊긴다.

여기서는 작은 구성 하나를 끝까지 따라간다. 24GB 카드 한 장에 8B 모델을 올리고, 그 앞에 API 서버 두 대와 로드 밸런서를 세운다. 숫자를 하나로 고정해 두면 대기열 길이나 종료 유예 시간 같은 설정값이 어디서 나오는지 계산으로 보일 수 있다.

## 서비스 구조

### 구성 요소

요청은 네 단계를 지난다. 로드 밸런서인 nginx가 API 서버 둘 가운데 하나로 요청을 보내고, API 서버가 인증과 한도를 확인한 뒤 추론 엔진에 넘기고, 추론 엔진이 GPU에서 토큰을 만든다. 엔진으로는 vLLM을 쓴다.

![요청이 지나는 길과 상태가 사는 곳](/assets/posts/project-deploying-llm-architecture.svg)

API 서버와 추론 엔진을 한 프로세스에 합치지 않는 까닭은 둘이 바뀌는 속도가 달라서다. API 쪽은 하루에도 몇 번 고쳐 올리지만, 추론 엔진은 뜨는 데 몇 분이 걸린다. 합쳐 두면 오류 문구 하나를 고칠 때마다 모델을 다시 읽어야 한다. 하는 일도 다르다. API 서버는 대부분의 시간을 남의 응답을 기다리며 보내므로 GPU가 없는 값싼 기계에서 돌아도 된다.

### 무상태 서버

서버가 다음 요청을 처리하는 데 필요한 기억을 제 안에 갖고 있지 않은 것을 **무상태**(stateless)라 한다. API 서버는 이렇게 만든다. 요청 횟수, 대화 이력, 캐시는 전부 바깥의 Redis에 둔다.

안 그러면 생기는 오차를 셈해 볼 수 있다. 사용자마다 분당 10회로 제한하면서 횟수를 각 서버의 메모리에 센다고 하자. 서버가 둘이면 한 사용자가 두 서버에 고루 닿을 때 분당 20회까지 통과한다. 트래픽이 늘어 서버를 넷으로 늘리면 40회가 된다. 서버를 늘렸더니 한도가 느슨해지는 것이다. 반대로 서버 하나를 재시작하면 그 서버가 세던 횟수가 0으로 돌아간다.

Redis에 모아 두면 서버가 몇 대든 같은 숫자를 본다. 대신 Redis가 새 약점이 되므로, 죽었을 때 어떻게 할지를 미리 정한다. 한도 검사라면 Redis에 닿지 않을 때 통과시키는 쪽이 보통 낫다. 잠깐 한도 없이 받는 손해가 서비스 전체가 멈추는 손해보다 작다.

### 연결의 수명

API 서버는 Redis와 추론 엔진에 계속 말을 건다. 요청마다 연결을 새로 맺으면 왕복이 몇 번씩 덧붙으므로, 앱이 뜰 때 연결 묶음을 한 번 만들어 끝날 때까지 돌려쓴다. FastAPI에서는 `lifespan`이 그 자리다.

```python
from contextlib import asynccontextmanager
import httpx
import redis.asyncio as aioredis
from fastapi import FastAPI

@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.redis = aioredis.from_url("redis://redis:6379", decode_responses=True)
    app.state.llm = httpx.AsyncClient(
        base_url="http://vllm:8000",
        timeout=httpx.Timeout(10.0, read=60.0),   # read: 토큰과 토큰 사이의 최대 간격
    )
    yield                                          # 여기서 앱이 요청을 받는다
    await app.state.llm.aclose()
    await app.state.redis.aclose()

app = FastAPI(lifespan=lifespan)
```

`read` 제한은 응답 전체가 아니라 데이터가 한 조각도 오지 않는 시간을 잰다. 2분 걸리는 답변도 토큰이 꾸준히 오면 끊기지 않고, 엔진이 멈추면 60초 만에 알아챈다. 응답 전체에 제한을 걸면 긴 답변이 멀쩡히 나오다가 잘린다.

## 스트리밍

### 첫 토큰 시간

답변 전체가 나오는 데 10초가 걸리는 모델도 첫 토큰은 0.3초면 낸다. 다 만들어질 때까지 기다렸다 보내면 사용자는 10초 동안 빈 화면을 보고, 나오는 대로 보내면 0.3초 뒤부터 읽기 시작한다. 요청을 보내고 첫 토큰을 받을 때까지의 시간을 **TTFT**(Time To First Token)라 하는데, 체감 속도는 거의 이 값이 정한다. 사람이 읽는 속도보다 빠르게만 이어지면 나머지 9.7초는 기다림으로 느껴지지 않는다.

토큰을 흘려보내는 형식으로는 **SSE**(Server-Sent Events)를 쓴다. HTTP 응답 하나를 닫지 않고 열어 둔 채 `data: …` 줄과 빈 줄을 한 묶음으로 계속 이어 쓰는 약속이다. 양방향이 필요 없는 답변 전송에는 웹소켓보다 단순하고, 보통의 HTTP라 로드 밸런서와 인증을 그대로 지난다.

```python
import json

async def relay(app, payload: dict):
    """vLLM의 스트림을 받아 그대로 흘려보낸다."""
    finished = False
    try:
        async with app.state.llm.stream(
            "POST", "/v1/chat/completions", json={**payload, "stream": True}
        ) as upstream:
            upstream.raise_for_status()
            async for line in upstream.aiter_lines():
                if line:
                    finished = finished or line == "data: [DONE]"
                    yield f"{line}\n\n"
    except httpx.HTTPError:
        pass                      # 아래에서 오류 이벤트로 알린다
    if not finished:
        yield f"event: error\ndata: {json.dumps({'code': 'upstream_failed'})}\n\n"
```

### 중간 버퍼

가장 흔한 사고는 코드는 맞는데 화면에서 스트리밍이 사라지는 것이다. 로컬에서는 한 글자씩 나오던 답이 서버에 올리면 한참 뒤에 뭉텅이로 나온다. 범인은 대개 중간에 선 nginx다. nginx는 뒤쪽 서버의 응답을 모아 두었다가 보내는 버퍼링을 기본으로 켠다. 보통의 웹 페이지에는 이득이지만 토큰 한 조각은 수십 바이트라, 몇 킬로바이트짜리 버퍼가 찰 때까지 수십에서 수백 개가 갇힌다.

![버퍼가 있을 때와 없을 때 사용자가 토큰을 받는 시각](/assets/posts/project-deploying-llm-streaming.svg)

두 곳에서 끌 수 있다. nginx 설정에 `proxy_buffering off`를 적거나, 응답에 `X-Accel-Buffering: no` 헤더를 단다. 헤더 쪽이 덜 잊힌다. 스트리밍하는 응답에만 붙고, nginx 설정을 다른 팀이 관리해도 코드가 제 요구를 스스로 말한다. 압축도 같은 일을 하므로 `text/event-stream`은 압축에서 뺀다. 회사 프록시나 CDN이 더 있으면 거기서도 확인한다.

### 끊긴 연결

사용자가 답을 읽다 창을 닫는 일은 흔하다. 이때 API 서버만 손을 떼고 추론 엔진은 계속 돌면, 아무도 안 읽을 토큰을 만드느라 GPU 자리를 붙잡는다. 1,000토큰짜리 답을 200토큰에서 닫았다면 800토큰이 버려진다.

위 코드에서는 이 취소가 저절로 이어진다. 브라우저가 끊으면 nginx가 뒤쪽 연결을 닫고, FastAPI가 `relay`를 취소하고, `async with`를 빠져나오며 vLLM과의 연결이 닫히고, vLLM은 끊긴 요청의 생성을 멈춘다. 고리 하나만 빠져도 끊긴다. 토큰을 따로 도는 작업에서 받아 큐에 쌓는 구조로 바꾸거나, 취소 예외를 `except Exception`보다 넓게 잡아 삼키는 순간이 그렇다. 배포 뒤에 실제로 창을 닫아 보고 엔진의 실행 중 요청 수가 줄어드는지 확인한다.

### 200 뒤의 오류

스트리밍에서는 첫 조각을 보내는 순간 상태 코드 200이 이미 나갔다. 그 뒤에 엔진이 죽어도 500으로 바꿀 수 없다. 그래서 오류를 본문 안의 이벤트로 알리고, 정상 종료에는 끝났다는 표시(`[DONE]`)를 반드시 붙인다. 받는 쪽은 그 표시 없이 연결이 닫히면 실패로 여긴다. 이 약속이 없으면 중간에 잘린 답이 완성된 답처럼 저장된다.

길이 제한에 걸려 끝난 답도 겉으로는 정상이다. 엔진이 마지막 조각에 담아 주는 종료 사유(`finish_reason`)가 `stop`인지 `length`인지까지 넘겨야 화면에서 「이어서 쓰기」를 띄울 수 있다.

## 동시성과 대기열

### 동시 요청 수

GPU가 한꺼번에 처리할 수 있는 요청 수는 **KV 캐시**가 정한다. 모델이 지금까지 읽고 쓴 토큰의 중간 계산을 담아 두는 메모리로, 요청마다 토큰 수에 비례해 자란다.

24GB 카드에 8B 모델을 16비트로 올리면 가중치가 16GB를 쓰고, 이것저것 빼면 KV 캐시 몫이 6GB쯤 남는다. Llama 3 8B는 토큰 하나에 약 131KB를 쓰므로 6GB에는 4만 5천 토큰쯤 들어간다. 요청 하나가 입력 2,000에 출력 1,000으로 평균 3,000토큰이라면 동시에 열다섯 건이 한계다.

그 이상을 보낸다고 엔진이 곧바로 죽지는 않는다. vLLM은 자리가 없으면 뒤로 세우고, 이미 돌던 요청을 밀어냈다가 다시 계산하기도 한다. 전부 조금씩 느려질 뿐 오류는 안 나서 더 늦게 알아챈다. 그래서 앞단에서 세어 막는다.

동시에 들어갈 수 있는 수를 정해 두고 자리가 날 때까지 기다리게 하는 장치를 **세마포어**라 한다. API 서버가 두 대이고 세마포어는 각자의 메모리에 있으므로 15를 둘로 나눠 한 대에 7을 준다. 서버를 세 대로 늘리면 5로 고쳐야 한다. 이 값을 코드가 아니라 환경 변수로 빼 두는 이유다.

### 대기열 상한

일곱 자리가 다 차면 뒤의 요청은 기다린다. 얼마나 기다리게 할지도 계산이다. 요청 하나에 10초가 걸리고 자리가 일곱이면 1초에 0.7건이 빠진다. 스물한 건이 줄을 서 있으면 맨 뒤 사람은 30초를 기다린 다음에야 첫 토큰을 본다.

30초면 대부분이 새로 고침을 누른다. 그러면 원래 요청은 버려지고 새 요청이 줄 끝에 다시 붙어 줄이 더 길어진다. 그래서 상한을 동시 처리 수의 세 배인 21로 두고, 넘으면 기다리게 하지 않고 바로 503을 돌려준다. 세 배라는 수 자체가 정답은 아니다. 「한 요청의 시간 × 배수」가 사용자가 참는 시간 안에 들게 거꾸로 정한다.

![일곱 자리와 스물한 자리 줄, 그 뒤의 거절](/assets/posts/project-deploying-llm-queue.svg)

```python
import asyncio, os
from fastapi import HTTPException

LIMIT = int(os.environ.get("LLM_CONCURRENCY", "7"))
slots = asyncio.Semaphore(LIMIT)
waiting = 0

def reject_if_full():
    """응답을 시작하기 전에 부른다. 그래야 상태 코드를 503으로 바꿀 수 있다."""
    if waiting >= LIMIT * 3:
        raise HTTPException(503, "server_overloaded", headers={"Retry-After": "10"})

async def with_slot(app, payload: dict):
    global waiting
    waiting += 1
    try:
        await slots.acquire()
    finally:
        waiting -= 1          # 자리를 얻었든 기다리다 끊겼든 정확히 한 번만 뺀다
    try:
        async for chunk in relay(app, payload):
            yield chunk
    finally:
        slots.release()
```

엔드포인트는 한도를 확인하고, `reject_if_full()`을 부르고, `with_slot`을 스트리밍 응답에 물리면 끝난다. 자리를 기다리는 일이 스트림 안에 있으므로 기다리던 사용자가 창을 닫으면 그 자리에서 줄을 떠난다.

### 무한 대기의 비용

상한이 없으면 줄은 길어지기만 한다. 기다리는 요청마다 연결과 본문이 메모리에 남고, 클라이언트는 이미 시간 초과로 떠났는데 서버는 그 요청을 차례가 오면 성실히 처리한다. 가장 바쁜 시간에 GPU가 떠난 사람들의 답을 만드는 셈이다.

빨리 거절하면 적어도 클라이언트가 다른 길을 고를 수 있다. 다른 지역으로 보내거나, 더 작은 모델로 돌리거나, 잠시 뒤에 오라고 안내한다. 30초 뒤에 실패하는 것보다 0.01초 만에 실패하는 편이 어느 쪽에나 낫다.

## 레이트 리밋

### 슬라이딩 윈도우

사용자마다 일정 시간에 보낼 수 있는 양을 묶는 것이 **레이트 리밋**이다. 대기열 상한이 서버를 지킨다면 이쪽은 한 사용자가 남의 몫까지 쓰는 것을 막는다.

여기서는 슬라이딩 윈도우를 쓴다. 요청 시각을 Redis의 정렬 집합에 넣고, 지금부터 60초보다 오래된 것을 지운 뒤 남은 개수를 센다. 매분 0초에 횟수를 0으로 되돌리는 방식이라면 59초에 열 번, 다음 분 1초에 열 번을 보내 2초 만에 스무 번을 쓸 수 있는데, 창이 함께 움직이면 그 틈이 없다. 다른 유명한 방식인 토큰 버킷은 일정한 속도로 채워지는 통에서 꺼내 쓰는 것이라 순간적인 몰림을 허용하는 정도까지 조절할 수 있다. 대신 남은 양과 마지막으로 채운 시각을 한꺼번에 고쳐야 해서 스크립트가 필요하다. 분당 횟수만 지키면 되는 자리에는 앞의 것이 단순하다.

```python
import time, uuid

async def check_rate(redis, user_id: str, per_min: int):
    key, now = f"rl:{user_id}", time.time()
    async with redis.pipeline(transaction=True) as p:
        p.zremrangebyscore(key, 0, now - 60)
        p.zadd(key, {uuid.uuid4().hex: now})
        p.zcard(key)
        p.zrange(key, 0, 0, withscores=True)
        p.expire(key, 120)
        _, _, count, oldest, _ = await p.execute()
    if count > per_min:
        wait = max(1, int(oldest[0][1] + 60 - now) + 1)
        raise HTTPException(429, "rate_limited", headers={"Retry-After": str(wait)})
```

이 구현은 거절한 요청도 횟수에 넣는다. 막혔는데도 계속 두드리는 클라이언트는 계속 막힌다. 그게 싫으면 거절할 때 방금 넣은 것을 지운다. Redis의 메모리가 찼을 때 아무 키나 지우도록 설정돼 있으면(`allkeys-lru`) 횟수가 조용히 사라지니, 응답 캐시와 한도는 Redis를 따로 두는 편이 안전하다.

### 재시도 간격

429를 돌려줄 때 언제 다시 오면 되는지를 `Retry-After`에 적는다. 이 헤더가 없으면 많은 클라이언트가 실패하자마자 다시 보낸다. 백 대가 동시에 막혔다면 백 대가 동시에 다시 오고, 또 함께 막힌다.

모두에게 똑같이 60이라고 적어도 60초 뒤에 한꺼번에 돌아온다. 위 코드처럼 그 사용자의 가장 오래된 요청이 창을 벗어나는 시각을 적으면 돌아올 때가 저절로 흩어진다. 우리가 만드는 클라이언트라면 기다리는 시간에 무작위 값을 조금 섞는다.

### 토큰 한도

요청 횟수만 세면 LLM에서는 구멍이 생긴다. 한 줄짜리 질문과 5만 토큰짜리 문서 요약이 똑같이 한 번이다. 분당 10회 한도 안에서도 후자는 50만 토큰을 쓸 수 있다. 그래서 두 가지를 함께 건다. 분당 횟수는 몰림을 막고, 하루 토큰 수는 비용을 묶는다.

토큰은 요청이 끝나야 정확히 안다. 시작할 때 입력 토큰과 최대 출력 토큰을 더해 미리 깎아 두고, 끝나면 쓰지 않은 만큼 돌려준다. 끝난 뒤에만 깎으면 한도가 거의 찬 사용자가 긴 요청 스무 개를 한꺼번에 보내 전부 통과시킬 수 있다.

## 헬스체크와 종료

### 생존과 준비

상태 확인 주소는 둘로 나눈다. 살아 있는지를 묻는 `/health`와, 새 요청을 받아도 되는지를 묻는 `/ready`다. 쿠버네티스는 앞의 것이 실패하면 컨테이너를 다시 띄우고, 뒤의 것이 실패하면 트래픽만 끊고 그대로 둔다. 대응이 다르니 섞으면 사고가 난다.

대기열이 찼다고 `/health`가 실패를 돌려주면 어떻게 되는가. 바쁜 서버가 재시작되고, 처리하던 답변이 전부 끊기고, 남은 서버로 요청이 몰려 그쪽도 실패한다. 바쁜 것은 고장이 아니다. `/health`는 프로세스가 응답할 수 있는지만 본다.

### 의존성 확인

추론 엔진과 Redis에 닿는지는 `/ready`에서 본다. 엔진에 닿지 않는 API 서버는 요청을 받아도 할 일이 없지만, API 서버를 다시 띄운다고 엔진이 살아나지는 않기 때문이다.

```python
@app.get("/health")
async def health():
    return {"alive": True}

@app.get("/ready")
async def ready():
    if waiting > LIMIT * 2:
        raise HTTPException(503, "queue_high")
    try:
        r = await app.state.llm.get("/health", timeout=2.0)
        r.raise_for_status()
    except httpx.HTTPError:
        raise HTTPException(503, "llm_unreachable")
    return {"ready": True}
```

줄이 14를 넘으면 준비 신호를 내려 새 요청이 옆 서버로 가게 하고, 그래도 21에 닿으면 거절한다. Redis는 일부러 뺐다. 닿지 않을 때 한도 없이 통과시키기로 했으니 준비가 안 된 것이 아니다. 여러 서버가 함께 기대는 것을 `/ready`에 넣으면 그것이 흔들릴 때 모든 서버가 동시에 빠진다는 점도 알고 넣는다.

### 배포 중의 생성

서버를 새 판으로 바꿀 때 옛 서버는 종료 신호를 받는다. 신호를 받자마자 꺼지면 쓰던 답이 끊기므로, 새 요청은 그만 받되 하던 생성은 끝까지 보내고 꺼진다. 이것을 **우아한 종료**(graceful shutdown)라 부른다.

![종료 신호부터 마지막 토큰까지](/assets/posts/project-deploying-llm-shutdown.svg)

쿠버네티스는 종료를 시작한 뒤 30초를 기다리고, 그래도 안 끝나면 강제로 죽인다. 웹 서버에는 넉넉하지만 LLM에는 짧다. 가장 긴 답변이 2분이라면 배포할 때마다 30초보다 오래 걸리는 답변이 전부 잘린다. `terminationGracePeriodSeconds`를 가장 긴 생성에 여유를 더한 값으로 올리고, uvicorn의 `--timeout-graceful-shutdown`은 그보다 조금 짧게 둔다.

순서에도 틈이 하나 있다. 서버를 목록에서 빼는 일과 종료 신호를 보내는 일은 거의 동시에 일어나서, 목록이 퍼지기 전 몇 초 동안은 꺼지는 서버로 새 요청이 온다. 종료 직전에 5초쯤 쉬는 `preStop`을 넣어 그 틈을 메운다. 그래서 그림의 유예 시간은 5초에 120초, 여유 10초를 더한 135초다.

## 로그와 지표

### 요청 번호

로그는 사람이 읽는 문장이 아니라 JSON 한 줄로 남긴다. 그래야 사용자나 상태 코드로 걸러 볼 수 있다. 줄마다 꼭 들어갈 것은 요청 번호다. nginx에서 만들어 API 서버와 추론 엔진까지 같은 번호를 넘기고, 응답 헤더에도 실어 보낸다. 사용자가 「답이 이상하게 끊겼다」며 번호를 알려 주면 세 군데의 로그가 한 줄로 이어진다.

기록하는 시점에 함정이 있다. 미들웨어에서 응답 객체를 받은 순간의 시간을 재면 스트리밍에서는 거의 0초로 나온다. 그때는 헤더만 준비됐고 토큰은 아직 하나도 안 나갔다. 끝난 시각과 토큰 수, 종료 사유는 토큰을 흘려보내는 함수가 끝나는 자리에서 남긴다. 질문과 답변의 본문은 기본으로 남기지 않는다. 필요하면 보관 기간과 볼 수 있는 사람을 정한 뒤 따로 둔다.

### 네 지표

매일 볼 것은 넷이면 된다. 옆의 기준은 이 구성에서 시작할 때 쓸 만한 값이고, 두 주쯤 지켜본 뒤 우리 숫자로 바꾼다.

| 지표 | 무엇을 말하나 | 알림 기준 |
| --- | --- | --- |
| TTFT의 p95 | 기다림이 길어졌는가 | 5초를 넘은 채 5분 |
| 초당 출력 토큰 | GPU가 일하고 있는가 | 평소의 절반 아래 |
| 오류율 | 실패가 섞이는가 | 1%를 넘은 채 5분 |
| 대기 중인 요청 | 곧 느려질 것인가 | 서버 한 대에서 20 |

넷은 앞뒤가 있다. 대기열이 먼저 늘고, TTFT가 따라 늘고, 마지막에 503이 나온다. 대기열에 건 알림이 가장 일찍 울린다. HTTP 지표는 라이브러리가 저절로 만들어 주지만 토큰 수와 대기열과 TTFT는 우리가 정의해야 한다. 엔진 쪽 값은 vLLM이 `/metrics`로 내보내는 `vllm:kv_cache_usage_perc`와 `vllm:num_requests_running`을 함께 긁어 온다. 오류율에는 200으로 나간 뒤 스트림 안에서 난 오류도 더해야 한다. 상태 코드만 세면 이 몫이 빠진다.

### 백분위

**p95**는 요청을 빠른 순서로 세웠을 때 95%째에 있는 값이다. 평균 대신 이것을 보는 이유는 셈해 보면 분명하다. 100건 가운데 90건이 0.4초, 7건이 3초, 3건이 12초였다면 평균은 0.93초다. 아무도 겪지 않은 숫자다. p50은 0.4초, p95는 3초, p99는 12초로, 보통은 괜찮은데 백에 셋은 심하게 기다린다는 것이 보인다.

셋을 함께 보면 원인도 좁혀진다. 전부 함께 오르면 부하가 는 것이고, p99만 튀면 유난히 긴 입력이나 밀려난 요청을 찾아본다. 서버마다 낸 p95를 평균 내서는 안 된다. 백분위는 합쳐지지 않으므로, 프로메테우스에 구간별 개수(히스토그램)로 모은 뒤 합친 것에서 계산한다. 알림을 5초에 걸었으면 구간의 경계에도 5초가 있어야 한다.

## 컨테이너와 로드 밸런서

### 프로세스 하나

API 컨테이너는 uvicorn을 `--workers 1`로 띄운다. 앞의 세마포어와 대기 숫자가 한 프로세스 안에서만 맞기 때문이다. 작업자를 넷으로 늘리면 각자 7자리를 가져 한 컨테이너가 28건을 엔진에 밀어 넣는다. 늘릴 때는 프로세스가 아니라 컨테이너를 늘리고, 그때 `LLM_CONCURRENCY`를 함께 고친다.

```yaml
services:
  nginx:
    image: nginx:alpine
    ports: ["80:80"]
    volumes: ["./nginx.conf:/etc/nginx/nginx.conf:ro"]
    depends_on: [api1, api2]
  api1: &api
    build: .
    command: uvicorn main:app --host 0.0.0.0 --port 8000 --workers 1 --timeout-graceful-shutdown 120
    environment: { LLM_CONCURRENCY: "7" }
    stop_grace_period: 135s
    depends_on: [redis, vllm]
  api2: *api
  vllm:
    image: vllm/vllm-openai:latest      # 운영에서는 버전을 못 박는다
    command: ["--model", "meta-llama/Meta-Llama-3-8B-Instruct"]
    ipc: host
    deploy:
      resources:
        reservations:
          devices: [{ driver: nvidia, count: 1, capabilities: [gpu] }]
  redis:
    image: redis:7-alpine
```

### 분배 방식

nginx의 기본 분배는 차례대로 하나씩 주는 라운드로빈이다. 요청마다 걸리는 시간이 비슷할 때는 공평하지만, LLM은 1초짜리와 2분짜리가 섞인다. 차례대로 주다 보면 긴 요청이 우연히 한쪽에 몰리고, 그 뒤에도 똑같은 몫을 계속 받는다. `least_conn`은 지금 열린 연결이 적은 쪽으로 보낸다. 스트리밍에서는 열린 연결 하나가 진행 중인 생성 하나이므로, 연결 수가 곧 바쁜 정도가 된다.

```nginx
events {}
http {
  upstream llm_api {
    least_conn;
    server api1:8000 max_fails=3 fail_timeout=30s;
    server api2:8000 max_fails=3 fail_timeout=30s;
  }
  server {
    listen 80;
    location / {
      proxy_pass http://llm_api;
      proxy_http_version 1.1;
      proxy_set_header Connection "";
      proxy_set_header X-Request-ID $request_id;
      proxy_read_timeout 120s;
    }
  }
}
```

공개판 nginx는 `/ready`를 스스로 찾아가 보지 않는다. 실제 요청이 실패한 것을 보고 30초쯤 빼 두는 데 그친다. 준비 신호로 트래픽을 옮기는 일까지 필요하면 쿠버네티스처럼 신호를 읽는 쪽이 앞에 서야 한다.

### 배포 전 점검

컨테이너에서 GPU를 쓰려면 호스트에 NVIDIA 드라이버와 Container Toolkit이 있어야 한다. 안 뜰 때는 바깥에서 안으로 좁힌다. 호스트에서 `nvidia-smi`가 되는지, `docker run --rm --gpus all ubuntu nvidia-smi`가 되는지, 그다음에 vLLM의 로그를 본다. 첫째가 안 되면 드라이버, 둘째가 안 되면 Toolkit이다.

전체가 뜨면 정상 동작보다 망가지는 모습을 확인한다.

1. `curl -N`으로 요청해 토큰이 하나씩 나오는지 nginx를 거쳐서 본다
2. 생성 도중에 끊고 엔진의 실행 중 요청 수가 줄어드는지 본다
3. 한 사용자로 한도보다 하나 더 보내 429와 `Retry-After`가 오는지 본다
4. 동시에 60건을 보내 일부가 503으로 빠르게 거절되는지 본다. 두 대가 받는 최대는 56건이다
5. 생성 도중에 API 컨테이너를 멈추고 답이 끝까지 오는지 본다

다섯 가지가 모두 통과하면 서비스가 바쁠 때와 바뀔 때를 견딘다는 뜻이다. 나머지는 지표를 보며 숫자를 고쳐 가는 일이다. 다음 글에서는 이 구조가 당연하게 여긴 전제, 곧 요청이 서버까지 다녀온다는 전제를 내려놓고 모델을 기기 안에서 돌리는 쪽을 본다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [파인튜닝 파이프라인 구축: 데이터부터 배포까지](/articles/project-finetune-pipeline)

**다음 글:** [기기에서 모델을 돌린다는 것](/articles/ondevice-inference-basics)
