---
title: "Bedrock 동기·비동기·스트리밍 호출"
description: "Bedrock API의 동기 호출, SDK와 SQS로 짜는 비동기 처리, API Gateway 요청 검증, 스트리밍 API와 WebSocket·SSE·청크 전송, 토큰 한도와 모델 타임아웃 재시도를 정리합니다."
kind: "개념"
pubDate: "2026-12-22"
---

앞 두 노트는 GenAI 기능을 기업 시스템에 엮는 Task 2.3이었고, 이 노트부터 Task 2.4 「FM API 통합」입니다. 같은 모델이라도 부르는 방식에 따라 사용자가 겪는 지연, 실패했을 때 잃는 것, 앞단 서비스의 제한 시간이 모두 달라집니다. 호출 방식은 셋 — 응답이 다 만들어질 때까지 기다리는 동기, 요청을 맡기고 나중에 결과를 받는 비동기, 만들어지는 대로 조금씩 받는 스트리밍 — 이고, 시험 가이드가 Task 2.5에 둔 API Gateway의 스트리밍·토큰 한도·타임아웃 재시도도 같은 이야기라 여기서 함께 봅니다.

## 동기 호출

### InvokeModel과 Converse

**동기 호출**은 요청을 보내고 모델이 출력 전체를 만들 때까지 연결을 붙든 채 기다리는 방식입니다. Bedrock 런타임에는 동기 호출 API가 둘 있습니다. `InvokeModel`은 모델마다 다른 요청 본문을 그대로 보내고, `Converse`는 모든 모델에 같은 메시지 형식을 씁니다. 모델을 바꿔도 코드가 그대로이므로 새로 짜는 코드는 `Converse`를 기본으로 둡니다.

```python
import boto3

rt = boto3.client("bedrock-runtime")
resp = rt.converse(
    modelId=MODEL_ID,
    messages=[{"role": "user", "content": [{"text": "이 문의를 세 줄로 요약해 줘: ..."}]}],
    inferenceConfig={"maxTokens": 300, "temperature": 0.2},
)
text = resp["output"]["message"]["content"][0]["text"]
usage = resp["usage"]          # inputTokens, outputTokens
stop = resp["stopReason"]      # end_turn, max_tokens 등
```

### 동기 호출의 한계

동기 호출은 짧은 분류나 짧은 답변에 맞습니다. 출력이 길면 사용자는 빈 화면을 오래 봅니다. 앞단에 API Gateway REST API를 두면 통합 제한 시간이 기본 29초라, 긴 생성은 모델이 답을 만드는 도중에 게이트웨이가 먼저 504를 돌려줍니다. 응답이 빨리 끝나지 않는 일은 아래 두 방식 가운데 하나로 옮깁니다 — 사람이 결과를 기다리지 않아도 되면 비동기, 사람이 화면 앞에서 기다리면 스트리밍입니다.

## 비동기 처리

### SQS 기반 비동기

**비동기 처리**는 요청을 받아 작업 ID만 돌려주고, 실제 모델 호출은 뒤에서 따로 하는 방식입니다. 가장 흔한 구성은 이렇습니다.

1. API Gateway가 요청을 받아 Lambda나 직접 통합으로 Amazon SQS 큐에 넣고, 작업 ID를 202 응답으로 돌려준다.
2. 큐에 붙은 작업자 Lambda가 메시지를 꺼내 Bedrock을 부른다.
3. 결과를 DynamoDB나 S3에 작업 ID로 쓴다.
4. 클라이언트는 상태 조회 API로 묻거나, 완료 알림을 SNS·WebSocket으로 받는다.

큐가 앞에 있으므로 요청이 몰려도 작업자는 자기 속도로 처리하고, Bedrock이 제한 오류를 내도 메시지는 큐에 남아 다시 처리됩니다. 몇 번을 실패한 메시지는 **배달 못 한 메시지 큐**(DLQ)로 옮겨 따로 살핍니다.

### 언어별 SDK와 처리 설정

작업자는 어느 언어로 짜도 됩니다. AWS SDK가 Python(boto3)·JavaScript·Java·Go 등에 같은 API를 주므로 팀이 쓰는 언어를 고르면 됩니다. 설정 두 가지가 결과를 좌우합니다. 하나는 큐의 **가시성 제한 시간**입니다. 작업자가 메시지를 꺼내면 그 시간 동안 다른 작업자에게 안 보이는데, 처리가 그보다 길면 메시지가 다시 보여 두 번 처리됩니다. AWS는 Lambda 이벤트 소스로 쓰는 큐의 가시성 제한 시간을 함수 제한 시간의 여섯 배 이상으로 잡으라고 권합니다. 함수 제한 시간이 120초면 720초 이상입니다. 다른 하나는 SDK의 읽기 제한 시간으로, 긴 생성이 끝나기 전에 SDK가 먼저 끊지 않게 늘려 둡니다.

사람이 결과를 기다리지 않는 대량 처리라면 Bedrock의 배치 추론(`CreateModelInvocationJob`)도 고릅니다. 요청을 JSONL 파일로 S3에 두고 작업 하나로 맡기면 결과도 S3에 쓰이고, 온디맨드보다 단가가 낮습니다.

## API Gateway 요청 검증

### 요청 검증기와 모델

모델 호출은 비싸므로 형식이 틀린 요청은 모델에 닿기 전에 버립니다. API Gateway REST API의 **요청 검증기**는 본문·쿼리 문자열·헤더를 미리 정해 둔 조건에 맞춰 보고, 맞지 않으면 통합을 부르지 않고 400을 돌려줍니다. 본문의 꼴은 JSON 스키마로 적은 **모델**로 정합니다.

```json
{
  "type": "object",
  "required": ["question"],
  "properties": {
    "question": { "type": "string", "minLength": 1, "maxLength": 4000 },
    "language": { "type": "string", "enum": ["ko", "en"] }
  },
  "additionalProperties": false
}
```

### 검증 위치의 분담

게이트웨이 검증은 꼴만 봅니다. 질문의 길이 상한은 잡지만 그 안에 프롬프트 주입이 있는지, 토큰으로 몇 개인지는 모릅니다. 그래서 둘을 나눕니다. 게이트웨이는 형식·필수 필드·길이 상한을 싸게 걸러 Lambda 호출 자체를 줄이고, Lambda는 입력의 토큰 수를 어림해 한도를 넘는지 보고 Bedrock Guardrails로 내용을 검사합니다. 5번 노트의 입력 검증이 Lambda 쪽 몫입니다.

## 스트리밍 응답

### 스트리밍 API

**스트리밍 호출**은 모델이 토큰을 만드는 대로 조각을 보내 주는 방식입니다. `InvokeModelWithResponseStream`과 `ConverseStream`이 그 API입니다. 출력 전체에 걸리는 시간은 같아도 첫 조각이 빨리 오므로 사용자가 느끼는 지연이 줄어듭니다. 이때 재는 값이 **첫 토큰까지의 시간**(TTFT)입니다. 출력 400토큰을 초당 50토큰으로 만든다면 생성에만 $$400 / 50 = 8$$ 초가 걸리지만, 첫 토큰이 0.6초에 오면 사용자는 0.6초부터 글을 읽기 시작합니다.

```python
resp = rt.converse_stream(
    modelId=MODEL_ID,
    messages=messages,
    inferenceConfig={"maxTokens": 800},
)
for event in resp["stream"]:
    if "contentBlockDelta" in event:
        send_to_client(event["contentBlockDelta"]["delta"]["text"])
    elif "messageStop" in event:
        stop = event["messageStop"]["stopReason"]
```

### 클라이언트 전달 방식

Lambda가 받은 조각을 브라우저까지 흘려보내는 길은 셋입니다.

| 방식 | 연결 | 맞는 자리 |
| --- | --- | --- |
| WebSocket | 양방향, 오래 유지 | 채팅처럼 주고받기가 이어지는 화면. API Gateway WebSocket API의 연결 ID로 조각을 보낸다 |
| 서버 전송 이벤트(SSE) | 서버에서 클라이언트로 한 방향 | 답 하나를 흘려보내는 화면. `data:` 줄을 빈 줄로 끊어 보낸다 |
| 청크 전송 인코딩 | HTTP/1.1 응답 하나를 조각으로 | 크기를 모르는 본문을 바로 보내기 시작할 때 |

**청크 전송 인코딩**은 `Transfer-Encoding: chunked` 헤더를 달고 본문을 길이가 붙은 조각으로 나눠 보내는 HTTP의 방식이고, SSE도 대개 그 위에서 흐릅니다. Lambda에서는 함수 URL의 호출 모드를 `RESPONSE_STREAM`으로 두면 응답을 흘려보낼 수 있습니다.

## 토큰 한도와 타임아웃

### 토큰 한도

모델에는 입력과 출력을 합친 컨텍스트 창이 있고, 요청마다 `maxTokens`로 출력 상한을 줍니다. 입력이 너무 길면 `ValidationException`이 나고, 출력이 상한에 닿으면 응답은 오되 `stopReason`이 `max_tokens`로 옵니다. 뒤의 경우를 성공으로 처리하면 잘린 답이 나갑니다. 잘렸을 때는 이어 쓰기를 한 번 더 요청하거나, 상한을 올리거나, 사용자에게 잘렸다고 알립니다. 입력 쪽은 보내기 전에 길이를 재어, 넘치면 대화 앞부분을 요약하거나 검색 청크 수를 줄입니다.

### 모델 타임아웃 재시도

모델이 제때 답하지 못하면 `ModelTimeoutException`, 일시적 과부하면 `ThrottlingException`이나 `ServiceUnavailableException`이 납니다. 이들은 다시 보내면 성공할 수 있는 오류이고, `ValidationException`처럼 요청이 틀린 오류는 몇 번을 보내도 실패합니다. 재시도는 앞의 셋에만 겁니다. boto3에서는 클라이언트 설정으로 읽기 제한 시간과 재시도 방식을 함께 정합니다.

```python
from botocore.config import Config

rt = boto3.client("bedrock-runtime", config=Config(
    read_timeout=300,
    retries={"max_attempts": 4, "mode": "adaptive"},
))
```

스트리밍은 재시도가 까다롭습니다. 조각을 이미 사용자에게 보낸 뒤 끊기면 처음부터 다시 보내야 하므로, 클라이언트에 「다시 생성」 신호를 보내고 화면을 비운 뒤 새로 흘립니다. 시험 가이드는 Task 2.4에 동기 요청, SDK와 SQS 비동기, API Gateway 요청 검증, 스트리밍 API, WebSocket·SSE·청크 전송을 적고, Task 2.5에 API Gateway의 스트리밍·토큰 한도·타임아웃 재시도를 적고 있어, 작업의 길이와 사용자가 기다리는지를 주고 호출 방식이나 전달 방식을 고르게 하는 꼴로 물을 수 있습니다.

## 연습 문제

1. 사용자가 계약서 전체 요약을 요청하면 생성에 40초쯤 걸리는데, API Gateway REST API 뒤의 Lambda가 동기로 Bedrock을 불러 504가 납니다. 사용자는 결과를 나중에 받아도 됩니다. 알맞은 구성은?\
   ① Lambda 메모리를 늘린다\
   ② 요청을 SQS에 넣고 작업 ID를 돌려준 뒤, 작업자가 결과를 저장하고 완료를 알린다\
   ③ `maxTokens`를 줄여 요약을 짧게 만든다\
   ④ API Gateway 캐싱을 켠다

   답. ②. 통합 제한 시간을 넘는 일은 비동기로 옮깁니다. ①은 모델 생성 시간과 무관하고, ③은 요구를 바꾸며, ④는 요청마다 다른 문서에 맞지 않습니다.
2. 작업자 Lambda의 제한 시간이 150초일 때, AWS 권고에 따른 SQS 가시성 제한 시간의 최솟값은?

   답. 함수 제한 시간의 여섯 배이므로 $$150 \times 6 = 900$$ 초, 15분입니다.
3. 출력 600토큰을 초당 40토큰으로 생성하고 첫 토큰이 0.8초에 옵니다. 동기 호출이면 사용자가 첫 글자를 보기까지 약 몇 초이고, 스트리밍이면 몇 초인가?

   답. 동기 호출은 출력 전체가 끝나야 보이므로 첫 토큰 시점에 나머지 생성 $$600 / 40 = 15$$ 초를 더해 약 15.8초입니다. 스트리밍은 0.8초입니다.
4. 다음 가운데 재시도하면 성공할 수 있는 Bedrock 오류를 **둘** 고르시오.\
   ① `ThrottlingException`\
   ② `ValidationException`\
   ③ `ModelTimeoutException`\
   ④ `AccessDeniedException`

   답. ①과 ③. ②는 요청 자체가 틀렸고 ④는 권한이 없어, 몇 번을 보내도 같은 오류가 납니다.
5. 응답이 왔는데 `stopReason`이 `max_tokens`입니다. 이 응답을 그대로 사용자에게 보내면 생기는 문제와 대응은?

   답. 출력이 상한에서 잘린 답이 완성된 답처럼 나갑니다. 이어 쓰기를 한 번 더 요청하거나 `maxTokens`를 올리고, 그래도 잘리면 잘렸다고 표시합니다.
6. 채팅 화면에서 사용자가 답을 받는 도중에도 「그만」이나 후속 질문을 보낼 수 있어야 합니다. SSE와 WebSocket 중 무엇이 맞는가?

   답. WebSocket입니다. SSE는 서버에서 클라이언트로 한 방향이라 도중에 보내는 신호는 별도 요청이 필요하지만, WebSocket은 한 연결로 양쪽이 주고받습니다.
