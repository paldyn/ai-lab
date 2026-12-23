---
title: "Foundry SDK로 챗 클라이언트 만들기"
description: "azure-ai-projects를 설치하고 DefaultAzureCredential로 프로젝트 엔드포인트에 붙어, 메시지 리스트를 짜서 채팅 완료를 부르고 스트리밍으로 받으며 대화 기록을 이어 가는 콘솔 챗 앱을 한 단계씩 만듭니다."
kind: "개념"
pubDate: "2026-12-24"
---

앞 노트에서 모델을 배포하고 플레이그라운드에서 대화해 봤습니다. 이번에는 그 대화를 우리 코드로 옮깁니다. 만들 것은 화면에 글자를 치면 모델이 답하는 콘솔 프로그램이고, 전체가 서른 줄이 안 됩니다. 짧은 코드지만 줄마다 맡은 일이 달라서, 어느 줄이 빠지면 어떤 증상이 나는지까지 함께 봅니다.

## 개발 환경

### 패키지 설치

**Foundry SDK**는 Foundry 프로젝트를 코드에서 다루게 해 주는 라이브러리 묶음이고, Python에서 그 중심이 `azure-ai-projects` 패키지입니다. 가상 환경을 만들고 두 개를 설치합니다.

```bash
python -m venv .venv
source .venv/bin/activate        # Windows는 .venv\Scripts\activate
pip install azure-ai-projects azure-identity
az login
```

| 패키지 | 맡는 일 |
| --- | --- |
| `azure-ai-projects` | 프로젝트에 붙는 클라이언트 `AIProjectClient`를 준다 |
| `azure-identity` | 누구로서 붙는지 증명하는 자격 증명 객체를 준다 |
| `openai` | 실제 대화 요청을 보낸다. `azure-ai-projects` 2.x가 함께 설치한다 |

설치하는 이름과 불러오는 이름이 다릅니다. 설치는 하이픈으로 `azure-ai-projects`, 코드에서는 점으로 `azure.ai.projects`입니다. 둘을 뒤섞은 보기를 가려낼 수 있어야 합니다.

### 설정값 두 개

코드가 알아야 하는 값은 프로젝트의 주소와 배포 이름 둘입니다. 둘 다 환경마다 달라지므로 코드에 적지 않고 **환경 변수**, 곧 프로그램 바깥에서 넣어 주는 설정값으로 둡니다.

```bash
export PROJECT_ENDPOINT="https://<리소스 이름>.services.ai.azure.com/api/projects/<프로젝트 이름>"
export MODEL_DEPLOYMENT="chat-prod"
```

둘 다 비밀번호가 아닙니다. 주소를 안다고 모델을 부를 수 있는 것이 아니라, 다음 절의 인증을 지나야 합니다.

## 인증과 연결

### DefaultAzureCredential

**DefaultAzureCredential**은 쓸 수 있는 로그인 방법을 정해진 차례로 하나씩 시도해 처음 성공한 것을 쓰는 자격 증명 객체입니다. 환경 변수와 관리 ID를 먼저 보고, 뒤쪽에서 Azure CLI 같은 개발 도구의 로그인을 봅니다. 관리 ID는 Azure가 앱에 직접 붙여 주는 신원이라 비밀번호가 없습니다.

그래서 코드 한 벌이 두 곳에서 그대로 돕니다.

- 내 노트북에서는 `az login`으로 로그인한 나의 신원으로 붙는다.
- Azure에 올린 뒤에는 그 앱의 관리 ID로 붙는다.

키가 코드에 없으니 저장소에 새어 나갈 것도 없습니다. 「코드를 바꾸지 않고 개발 환경과 운영 환경에서 모두 인증하려 한다」는 요구에 맞는 것이 이 클래스입니다.

### AIProjectClient

```python
import os
from azure.identity import DefaultAzureCredential
from azure.ai.projects import AIProjectClient

project = AIProjectClient(
    endpoint=os.environ["PROJECT_ENDPOINT"],
    credential=DefaultAzureCredential(),
)
client = project.get_openai_client()
```

**AIProjectClient**는 프로젝트 하나를 대표하는 객체입니다. 주소와 자격 증명 둘을 받고, 키 문자열을 받는 자리는 없습니다. 이 객체는 대화를 직접 하지 않습니다. `get_openai_client()`를 부르면 같은 주소와 신원이 이미 채워진 OpenAI 클라이언트가 나오고, 대화 요청은 그쪽이 보냅니다.

### 연결 오류의 갈래

| 증상 | 원인 | 고칠 곳 |
| --- | --- | --- |
| 자격 증명을 얻지 못했다는 예외 | 로그인한 신원이 없다 | `az login`, 또는 앱에 관리 ID 켜기 |
| 401 | 토큰이 없거나 맞지 않는다 | 다른 테넌트로 로그인했는지 확인 |
| 403 | 신원은 맞는데 권한이 없다 | 프로젝트에 역할 배정 |
| 404, 배포를 찾을 수 없음 | `model`에 적은 이름이 틀렸다 | 모델 이름이 아니라 배포 이름 넣기 |

401과 403을 가르는 것이 핵심입니다. 401은 「당신이 누구인지 모르겠다」이고 403은 「누구인지는 알지만 허락되지 않았다」입니다. 로그인을 다시 해도 403은 풀리지 않습니다.

## 채팅 완료 호출

### 메시지 리스트

**채팅 완료**(chat completions)는 메시지 목록을 보내면 그다음에 올 모델의 말을 돌려주는 호출입니다. 목록의 원소는 `role`과 `content`를 가진 딕셔너리이고, 역할 셋은 두 편 앞의 노트에서 본 그대로입니다.

```python
messages = [
    {"role": "system", "content": "너는 도서관 안내원이다. 두 문장 이내로 답한다."},
    {"role": "user", "content": "일요일에도 문 여나요?"},
]
```

`system`은 맨 앞에 한 번 두고, 그 뒤로 `user`와 `assistant`가 번갈아 옵니다.

### 요청과 응답

```python
response = client.chat.completions.create(
    model=os.environ["MODEL_DEPLOYMENT"],   # 배포 이름
    messages=messages,
)
print(response.choices[0].message.content)
print(response.usage.prompt_tokens, response.usage.completion_tokens)
```

답이 바로 문자열로 오지 않고 객체에 싸여 옵니다. 꺼내는 길을 말로 풀면 「후보 목록(`choices`)의 첫째(`[0]`)가 가진 메시지(`message`)의 내용(`content`)」입니다. 후보가 목록인 까닭은 한 번에 답을 여러 개 달라고 할 수 있기 때문이고, 따로 청하지 않으면 하나만 옵니다.

`usage`에는 토큰 수가 들어 있습니다. `prompt_tokens`는 보낸 쪽, `completion_tokens`는 받은 쪽입니다. 비용을 셀 때 이 둘을 봅니다.

### 응답 API

같은 클라이언트에 `client.responses.create()`라는 호출도 있습니다. **응답 API**(Responses API)는 채팅 완료보다 뒤에 나온 방식으로, 입력을 `input`으로 받고 답을 `response.output_text`로 돌려줍니다. 앞 응답의 id를 `previous_response_id`에 넣으면 서비스가 앞 대화를 이어 주고, 뒤의 노트에서 볼 에이전트도 지금은 이 호출로 부릅니다. 두 방식의 인수 이름과 답 꺼내는 길을 섞지 않으면 됩니다.

| | 채팅 완료 | 응답 API |
| --- | --- | --- |
| 호출 | `chat.completions.create` | `responses.create` |
| 입력 | `messages` 목록 | `input` |
| 답 | `choices[0].message.content` | `output_text` |
| 앞 대화 | 앱이 목록에 다시 싣는다 | 앞 응답의 id로 이을 수 있다 |

## 스트리밍 응답

### 조각 단위 수신

보통의 호출은 답이 다 만들어진 뒤에 한꺼번에 돌아옵니다. **스트리밍**은 만들어지는 대로 조각을 보내 주는 방식이고, `stream=True` 하나로 켭니다. 이때 돌아오는 것은 완성된 응답이 아니라 조각을 차례로 꺼낼 수 있는 반복자입니다.

```python
stream = client.chat.completions.create(
    model=os.environ["MODEL_DEPLOYMENT"],
    messages=messages,
    stream=True,
)
answer = ""
for chunk in stream:
    if chunk.choices and chunk.choices[0].delta.content:
        piece = chunk.choices[0].delta.content
        print(piece, end="", flush=True)
        answer += piece
print()
```

`message`가 아니라 `delta`에서 꺼냅니다. 델타는 앞 조각 뒤에 새로 붙은 부분만 담습니다. 내용이 없는 조각도 섞여 오므로 비었는지 먼저 확인하고, 조각을 `answer`에 이어 붙여 둡니다. 이 변수가 다음 절에서 필요합니다.

### 체감 속도

스트리밍은 전체 시간을 줄이지 않습니다. 답 400토큰을 초당 50토큰으로 만들고 첫 토큰까지 0.5초가 걸린다면 끝나는 시각은 0.5 + 400 ÷ 50 = 8.5초로 어느 쪽이든 같습니다. 다른 것은 첫 글자가 보이는 때입니다. 스트리밍이면 0.5초, 아니면 8.5초입니다. 토큰 수가 같으니 요금도 같습니다.

## 대화 기록 유지

### 기록 쌓기

모델은 지난 요청을 기억하지 않습니다. 앞에서 한 말을 이어 가려면 사용자의 말과 모델의 답을 모두 목록에 덧붙여 다음 요청에 다시 실어야 합니다. 지금까지의 조각을 모으면 이 앱이 됩니다.

```python
messages = [{"role": "system", "content": "너는 도서관 안내원이다. 두 문장 이내로 답한다."}]

while True:
    text = input("나> ").strip()
    if text in ("", "quit"):
        break
    messages.append({"role": "user", "content": text})
    reply = client.chat.completions.create(
        model=os.environ["MODEL_DEPLOYMENT"], messages=messages
    )
    answer = reply.choices[0].message.content
    print("안내원>", answer)
    messages.append({"role": "assistant", "content": answer})   # 빠지면 답을 잊는다
```

마지막 줄이 빠져도 오류는 안 납니다. 다만 모델이 자기가 한 말을 모르게 되어 「방금 말한 두 번째 것」 같은 물음에 엉뚱한 답을 합니다. 그리고 `messages`를 반복문 안에서 새로 만들면 매번 첫 대화가 됩니다.

### 기록 자르기

목록이 길어지면 매 요청의 입력 토큰이 늘어납니다. 시스템 메시지가 100토큰, 질문이 50토큰, 답이 150토큰이라면 첫 요청의 입력은 150토큰이지만, 열 번째 요청에는 앞의 아홉 차례가 함께 실려 100 + 9 × 200 + 50 = 1,950토큰입니다. 계속 두면 컨텍스트 윈도우를 넘어 오류가 납니다.

```python
KEEP = 6                                        # 최근 세 차례(질문+답)
messages = [messages[0]] + messages[1:][-KEEP:]
```

자를 때 첫 원소인 시스템 메시지는 남깁니다. 단순히 뒤에서 여섯 개만 남기면 시스템 메시지가 먼저 잘려 나가고, 앱은 그때부터 역할과 형식을 잊습니다. 오래된 부분을 요약해 한 메시지로 바꿔 넣는 방법도 있습니다.

## 연습 문제

1. 노트북에서는 개발자 신원으로, Azure에 올린 뒤에는 앱의 관리 ID로 인증하려 합니다. 코드는 바꾸지 않습니다. 무엇을 쓰나요?\
   ① API 키를 코드에 적는다\
   ② `DefaultAzureCredential`\
   ③ 시스템 메시지\
   ④ `stream=True`

   답. ②. 여러 인증 방법을 차례로 시도하므로 환경이 바뀌어도 코드는 그대로입니다.
2. `AIProjectClient`를 만들 때 넘기는 두 값은?\
   ① 배포 이름과 API 키\
   ② 프로젝트 엔드포인트와 자격 증명\
   ③ 구독 ID와 지역\
   ④ 시스템 메시지와 사용자 메시지

   답. ②. 배포 이름은 대화를 요청할 때 `model`에 넣고, 이 클라이언트에 API 키를 넣는 자리는 없습니다.
3. 채팅 완료의 응답 객체 `response`에서 답 문자열을 꺼내는 식은?\
   ① `response.message.content`\
   ② `response.choices[0].message.content`\
   ③ `response.choices.delta`\
   ④ `response.messages[-1]`

   답. ②. 후보 목록의 첫째가 가진 메시지의 내용입니다. `delta`는 스트리밍 조각에 있고 `choices`에는 번호가 필요합니다.
4. 챗 앱에서 사용자가 「방금 추천한 책 중 첫 번째는 누가 썼나요?」라고 묻자 모델이 추천한 적이 없다고 답합니다. 사용자의 앞 질문은 기억합니다. 가장 그럴듯한 원인은?\
   ① 모델의 답을 `assistant` 메시지로 목록에 더하지 않았다\
   ② 사용자 메시지를 목록에 더하지 않았다\
   ③ 역할 배정이 빠졌다\
   ④ 스트리밍을 켜지 않았다

   답. ①. 질문은 기억하고 자기 답만 모르므로 `assistant` 쪽이 빠진 것입니다. 권한이 없으면 답 자체가 오지 않습니다.
5. 시스템 메시지가 200토큰, 질문이 매번 40토큰, 답이 매번 160토큰입니다. 기록을 자르지 않을 때 여섯 번째 요청의 입력 토큰은 얼마인가요?

   답. 1,240토큰. 앞의 다섯 차례가 5 × (40 + 160) = 1,000이고 시스템 200과 이번 질문 40을 더합니다.
6. 스트리밍을 켜서 얻는 것은?\
   ① 출력 토큰 수가 줄어든다\
   ② 토큰당 요금이 내려간다\
   ③ 첫 글자가 화면에 나오는 때가 빨라진다\
   ④ 대화 기록이 서비스에 저장된다

   답. ③. 만드는 양과 속도는 같고, 만들어지는 대로 보여 줄 뿐입니다.
7. `az login`을 마쳤는데 요청이 403으로 거절됩니다. 할 일은?\
   ① 다시 로그인한다\
   ② 로그인한 신원에 프로젝트를 쓸 역할을 배정한다\
   ③ temperature를 낮춘다\
   ④ `messages`를 비운다

   답. ②. 403은 신원은 확인됐지만 권한이 없다는 뜻입니다.

이 앱의 뼈대는 네 단계로 남습니다. 신원을 만들고, 프로젝트에 붙고, 목록을 보내고, 돌아온 답을 다시 목록에 넣습니다.
