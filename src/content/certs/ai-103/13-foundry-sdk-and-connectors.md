---
title: "Foundry SDK와 커넥터로 앱 연결하기"
description: "AI-103 생성형 AI·에이전트 도메인의 두 번째 노트입니다. 프로젝트 엔드포인트와 옛 연결 문자열, Python SDK 클라이언트 초기화, 관리 ID 인증, 연결(커넥터)로 바깥 리소스를 부르는 법, 앱에 생성 호출을 끼우는 구조와 비밀 관리를 정리합니다."
kind: "개념"
pubDate: "2026-12-15"
---

앞 노트에서 배포를 세우고 대화 완성 호출 하나를 보냈습니다. 그 코드의 첫 몇 줄 — 엔드포인트를 적고 자격 증명을 넘겨 클라이언트를 만드는 부분 — 을 이번에는 따로 떼어 봅니다. 앱이 Foundry에 닿는 길은 이 몇 줄이 전부이고, 여기서 엔드포인트를 어디서 읽는지, 누구의 신원으로 붙는지, 바깥 리소스의 주소와 키를 어디에 두는지가 정해집니다.

## 프로젝트 엔드포인트

### 엔드포인트 형식

**프로젝트 엔드포인트**는 SDK가 Foundry 프로젝트 하나를 가리키는 주소입니다. 포털의 프로젝트 개요 화면에 나오고 꼴이 정해져 있습니다.

```text
https://<리소스 이름>.services.ai.azure.com/api/projects/<프로젝트 이름>
```

앞쪽 호스트는 리소스를, 뒤쪽 경로는 그 리소스 안의 프로젝트를 가리킵니다. 첫 노트에서 본 세 층(리소스·프로젝트·연결)이 주소에 그대로 들어 있는 셈입니다. 그래서 같은 리소스 아래 프로젝트를 바꾸려면 경로 끝만 바꾸면 되고, 리소스를 바꾸면 호스트부터 바뀝니다.

이 주소와 헷갈리기 쉬운 것이 **리소스 엔드포인트**입니다. `https://<리소스 이름>.openai.azure.com/`처럼 경로가 없는 주소는 리소스에 직접 붙어 모델 배포만 부르는 길입니다. 프로젝트에 속한 것 — 연결, 에이전트, 평가 실행, 인덱스 — 을 쓰려면 프로젝트 엔드포인트가 필요합니다. 「프로젝트에 등록된 Search 연결을 코드에서 찾아야 한다」면 답은 프로젝트 엔드포인트입니다.

### 연결 문자열

예전 허브 기반 프로젝트의 미리 보기 SDK는 엔드포인트 대신 **연결 문자열**을 받았습니다. 리전 호스트·구독 ID·리소스 그룹·프로젝트 이름을 세미콜론으로 이은 한 줄이고, `AIProjectClient.from_connection_string()`으로 클라이언트를 만들었습니다.

| | 프로젝트 엔드포인트 | 연결 문자열 |
| --- | --- | --- |
| 쓰는 곳 | Foundry 프로젝트, 현행 SDK | 허브 기반 프로젝트, 미리 보기 SDK |
| 모양 | `https://…/api/projects/<이름>` | `<리전 호스트>;<구독>;<리소스 그룹>;<프로젝트>` |
| 클라이언트 생성 | 생성자에 `endpoint=` | `from_connection_string()` |

두 형식이 같은 자리에서 보기로 나란히 서면 프로젝트 종류를 먼저 봅니다. 문제가 Foundry 프로젝트를 말하는데 보기가 연결 문자열 메서드를 쓰고 있으면 그 보기는 옛 형식입니다.

## 클라이언트 초기화

### AIProjectClient

Python에서 프로젝트에 붙는 출발점은 `azure-ai-projects` 패키지의 **AIProjectClient**입니다. 엔드포인트와 자격 증명 둘을 받아 만들고, 이 객체 하나에서 연결·에이전트·평가·모델 호출 클라이언트가 갈라져 나옵니다.

```python
import os
from azure.identity import DefaultAzureCredential
from azure.ai.projects import AIProjectClient

endpoint = os.environ["PROJECT_ENDPOINT"]
credential = DefaultAzureCredential()

project = AIProjectClient(endpoint=endpoint, credential=credential)

chat = project.get_openai_client()
```

생성자에 키를 넘기는 자리가 없다는 점이 눈여겨볼 곳입니다. 프로젝트 클라이언트는 Entra ID 토큰으로만 붙습니다. 키로 붙는 길은 리소스 엔드포인트에 모델 클라이언트를 직접 만드는 쪽에만 남아 있습니다.

### 클라이언트 수명

클라이언트는 **앱이 뜰 때 한 번 만들고 요청마다 다시 쓰는** 것이 기본형입니다. 클라이언트 안에 HTTP 연결 풀과 토큰 캐시가 있어서, 요청마다 새로 만들면 매번 연결을 새로 열고 토큰을 다시 받습니다. 초당 50건 요청을 받는 서비스가 요청마다 클라이언트를 만들면 1분에 3,000번 토큰을 새로 받으려 하고, 한 번 만들어 두면 토큰이 만료될 무렵에만 갱신합니다.

자원을 다 쓰면 닫아야 합니다. 짧은 스크립트라면 `with AIProjectClient(...) as project:` 꼴로 블록이 끝날 때 닫히게 하고, 웹 서버라면 서버가 내려갈 때 닫습니다. 비동기 서버에서는 `aio` 모듈의 비동기 클라이언트와 비동기 자격 증명을 짝지어 씁니다.

## 관리 ID 인증

### DefaultAzureCredential

**DefaultAzureCredential**은 자격 증명을 정해진 차례로 하나씩 시도해 처음 성공한 것을 쓰는 연쇄입니다. 차례의 앞쪽에 환경 변수(서비스 주체), 워크로드 ID, 관리 ID가 있고 뒤쪽에 Azure CLI·개발 도구 로그인이 있습니다. 그래서 같은 코드가 개발자 노트북에서는 `az login`한 사람의 신원으로, Azure에 올라가면 그 앱의 관리 ID로 붙습니다. 코드를 환경마다 고치지 않아도 된다는 것이 이 연쇄를 쓰는 까닭입니다.

다만 어느 신원으로 붙었는지가 코드에 안 보이므로, 운영에서 신원을 못 박고 싶으면 `ManagedIdentityCredential`을 직접 씁니다.

### 사용자 할당 ID 지정

관리 ID가 사용자 할당이면 **클라이언트 ID를 알려 줘야** 합니다. 한 앱에 사용자 할당 ID가 둘 붙어 있으면 SDK가 어느 것을 쓸지 알 수 없기 때문입니다.

```python
from azure.identity import ManagedIdentityCredential

credential = ManagedIdentityCredential(client_id=os.environ["AZURE_CLIENT_ID"])
```

신원이 붙어도 권한이 없으면 403이 납니다. 앱의 관리 ID에 Foundry 리소스의 모델 호출 역할을, Search에는 인덱스 데이터 읽기 역할을 따로 배정해야 한다는 것은 다섯 번째 노트에서 본 그대로입니다. 「401이면 신원, 403이면 역할」로 가르면 진단 보기가 갈립니다.

## 연결과 커넥터

### 연결 조회

**연결**은 프로젝트에 바깥 리소스를 등록해 둔 것입니다. Search 서비스, Storage 계정, Application Insights, 다른 Azure OpenAI 리소스, 키가 필요한 외부 API가 연결로 들어갑니다. 연결에는 대상 주소와 인증 방식(키 또는 Entra ID)이 함께 적혀 있어서, 앱은 주소와 키를 따로 들고 있지 않고 연결 이름만 알면 됩니다.

```python
from azure.ai.projects.models import ConnectionType

search_conn = project.connections.get_default(ConnectionType.AZURE_AI_SEARCH)  # 기본 Search 연결
print(search_conn.name, search_conn.target)    # 연결 이름과 대상 주소

weather = project.connections.get("weather-api")                              # 이름으로 꺼내기
```

연결을 조회할 때 비밀값은 기본으로 돌아오지 않습니다. 키까지 꺼내는 선택지가 있지만 그러면 키가 앱 메모리와 로그로 흘러갈 길이 생기므로, Entra ID 인증 연결이면 그 선택지를 쓸 일이 없습니다.

### 커넥터 쓰임

연결이 등록증이라면 **커넥터**는 그 등록증을 써서 바깥 시스템과 주고받는 부품입니다. 에이전트의 Search 도구가 연결 ID를 받아 그 인덱스를 찾고, OpenAPI 도구가 연결에 든 키로 외부 API를 부르고, 문서 수집이 Storage 연결로 파일을 읽는 식입니다. 시험에서 가를 자리는 **자격 증명이 어디에 있는가**입니다.

| 구성 | 자격 증명의 자리 | 판정 |
| --- | --- | --- |
| 연결을 등록하고 도구가 연결 ID를 가리킨다 | 프로젝트의 연결 | 맞다 |
| 외부 API 키를 시스템 지시문에 적는다 | 프롬프트 | 모델 출력과 로그로 샐 수 있다 |
| 도구 코드에 키를 상수로 적는다 | 소스 코드 | 저장소에 남는다 |

연결은 프로젝트 단위로 공유되므로 같은 Search를 여러 에이전트가 함께 씁니다.

## 생성 워크플로 통합

### 요청 경로

앱에 생성 호출을 끼울 때는 요청 하나가 지나는 길을 정해 둡니다. 웹 API 한 엔드포인트를 예로 들면 이 순서입니다.

1. 사용자 입력을 받아 길이와 형식을 검사한다.
2. 필요하면 검색이나 함수로 근거를 모은다.
3. 시스템 메시지와 근거, 입력을 엮어 대화 완성을 부른다.
4. `finish_reason`과 필터 결과를 확인한다.
5. 응답과 토큰 사용량을 기록하고 돌려준다.

```python
from fastapi import FastAPI, HTTPException

app = FastAPI()

@app.post("/answer")
def answer(q: dict):
    text = q.get("question", "")[:2000]
    reply = chat.chat.completions.create(
        model=os.environ["CHAT_DEPLOYMENT"],
        messages=[{"role": "system", "content": "사내 규정만 근거로 답하세요."},
                  {"role": "user", "content": text}],
        max_tokens=400,
        timeout=30,
    )
    choice = reply.choices[0]
    if choice.finish_reason == "content_filter":
        raise HTTPException(422, "응답이 안전 정책에 걸렸습니다.")
    return {"answer": choice.message.content,
            "tokens": reply.usage.total_tokens}
```

### 오류 처리

생성 호출이 실패하는 길은 셋으로 갈립니다. 한도 초과(429)는 기다렸다 다시 보내는 자리이고 응답 헤더의 대기 시간을 따릅니다. 인증·권한 오류(401·403)는 다시 보내도 같은 결과라 바로 실패로 돌려야 합니다. 콘텐츠 필터 차단은 오류 응답이거나 `finish_reason`으로 오므로 사용자에게 다른 말로 알립니다. 재시도를 모든 오류에 똑같이 걸면 403을 몇 번이고 다시 보내 지연만 늘어납니다.

## 환경 설정과 비밀 관리

### 설정과 비밀

앱이 읽는 값은 두 갈래입니다. **설정**은 바뀌어도 위험하지 않은 값 — 프로젝트 엔드포인트, 배포 이름, API 버전, 관리 ID의 클라이언트 ID — 이고, **비밀**은 새면 누군가 그 권한을 쓸 수 있는 값 — API 키, 외부 서비스 토큰, 데이터베이스 암호 — 입니다. 설정은 환경 변수나 앱 설정에 두고, 비밀은 Key Vault에 둡니다. 관리 ID를 쓰면 Foundry와 Search에 대한 비밀이 아예 없어지므로, 남는 비밀은 Entra ID를 받지 않는 외부 서비스 것뿐입니다.

| 값 | 갈래 | 자리 |
| --- | --- | --- |
| 프로젝트 엔드포인트 | 설정 | 환경 변수 |
| 배포 이름 | 설정 | 환경 변수 |
| 외부 날씨 API 키 | 비밀 | Key Vault 또는 프로젝트 연결 |

### 환경별 값

개발·스테이징·운영은 코드가 같고 설정만 다릅니다. 로컬에서는 `.env` 파일에서 환경 변수를 읽고 그 파일을 저장소에 넣지 않으며, Azure의 App Service나 Container Apps에서는 앱 설정에 같은 이름으로 값을 두고, 비밀은 앱 설정에서 Key Vault 참조로 가리키게 합니다. 앱이 Key Vault를 직접 읽어야 한다면 관리 ID에 비밀 읽기 역할을 주고 `SecretClient`로 꺼냅니다.

```python
from azure.keyvault.secrets import SecretClient

vault = SecretClient(vault_url=os.environ["KEY_VAULT_URL"], credential=credential)
weather_key = vault.get_secret("weather-api-key").value
```

Key Vault의 값만 새 버전으로 올리면 다음 조회부터 새 값을 읽으므로 키를 돌리는 일이 배포와 떨어집니다. 이 도메인의 보기에서 「키를 코드에 적고 저장소를 비공개로 둔다」는 언제나 틀린 쪽입니다 — 비공개 저장소도 복제되고 기록이 남습니다.

## 연습 문제

1. Foundry 프로젝트에 등록된 Search 연결을 코드에서 찾아 쓰려 합니다. 클라이언트를 만들 때 넘길 주소는?\
   ① `https://contoso.openai.azure.com/`\
   ② `https://contoso.services.ai.azure.com/api/projects/support`\
   ③ Application Insights 연결 문자열\
   ④ Search 서비스의 관리 키

   답. ②. 연결은 프로젝트에 속하므로 프로젝트 엔드포인트로 붙어야 보입니다. ①은 리소스 엔드포인트라 모델 배포만 부릅니다.

2. 같은 코드가 개발자 노트북에서는 개발자 로그인으로, App Service에서는 앱의 관리 ID로 붙어야 합니다. 알맞은 자격 증명은?\
   ① `AzureKeyCredential`\
   ② `DefaultAzureCredential`\
   ③ 개발과 운영에 서로 다른 API 키\
   ④ 서비스 주체 암호를 코드에 적은 `ClientSecretCredential`

   답. ②. 정해진 차례로 시도하는 연쇄라 환경마다 다른 신원을 코드 변경 없이 씁니다.

3. App Service에 사용자 할당 관리 ID 두 개가 붙어 있고 SDK 호출이 인증에서 실패합니다. 먼저 할 일은?\
   ① 시스템 할당 ID를 하나 더 켠다\
   ② 자격 증명에 쓸 ID의 클라이언트 ID를 넘긴다\
   ③ API 키 인증으로 바꾼다\
   ④ 클라이언트를 요청마다 새로 만든다

   답. ②. 사용자 할당 ID가 여럿이면 어느 것을 쓸지 클라이언트 ID로 지정해야 합니다.

4. 초당 30건 요청을 받는 API가 요청마다 프로젝트 클라이언트를 새로 만들고 있습니다. 10분 동안 클라이언트가 몇 번 만들어지며, 고칠 방향은?\
   ① 30번, 그대로 둔다\
   ② 300번, 요청마다 닫는다\
   ③ 18,000번, 시작할 때 한 번 만들어 재사용한다\
   ④ 1,800번, 토큰을 직접 캐시한다

   답. ③. 30 × 60 × 10 = 18,000번입니다. 클라이언트 안에 연결 풀과 토큰 캐시가 있으므로 한 번 만들어 다시 씁니다.

5. 에이전트가 외부 환율 API를 불러야 하고 그 API는 키 인증만 받습니다. 키를 둘 자리로 알맞은 것은?\
   ① 시스템 지시문 끝\
   ② 도구 함수의 상수\
   ③ 프로젝트 연결 또는 Key Vault\
   ④ 사용자 메시지

   답. ③. 프롬프트에 든 키는 모델 출력과 로그로 샐 수 있고, 코드의 상수는 저장소에 남습니다.


이 노트의 문항은 **값 하나가 어느 갈래에 드는가**로 풀립니다. 주소가 리소스 것인지 프로젝트 것인지, 값이 설정인지 비밀인지, 오류가 기다리면 풀리는지를 먼저 가르면 보기 넷 중 둘이 바로 빠집니다.
