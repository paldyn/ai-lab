---
title: "Foundry 관리 ID·RBAC과 네트워크 보안"
description: "AI-300 「GenAIOps 인프라」에서 누가 무엇에 닿을 수 있는지를 정하는 노트입니다. 시스템·사용자 할당 관리 ID, 제어·데이터 평면 역할과 최소 권한, 키 없는 인증, 프라이빗 엔드포인트와 공용 접근 차단을 정리합니다."
kind: "개념"
pubDate: "2026-12-22"
---

[지난 노트](/learn/certs/ai-300/14-foundry-resources-projects-and-iac)에서 Foundry 리소스와 프로젝트를 템플릿으로 세웠습니다. 서 있기만 한 리소스는 아직 누구나 키 한 줄로 부를 수 있고, 인터넷 어디서나 닿습니다. 학습 가이드의 같은 하위 절이 이어서 묻는 것이 관리 ID와 RBAC로 ID·접근을 관리하는 일, 그리고 네트워크 보안과 프라이빗 네트워킹을 구성하는 일입니다. 이 노트는 「누가」를 먼저 정하고 「어디서」를 그다음에 막습니다.

## 관리 ID

### 시스템 할당과 사용자 할당

**관리 ID**(managed identity)는 Azure 리소스가 Entra ID에 갖는 신원으로, 비밀번호나 키를 코드에 두지 않고 다른 리소스에 토큰으로 접근하게 해 줍니다. 두 종류가 있고 갈리는 기준은 수명입니다.

| 구분 | 시스템 할당 | 사용자 할당 |
| --- | --- | --- |
| 만드는 법 | 리소스의 속성을 켠다 | 독립 리소스로 따로 만든다 |
| 수명 | 리소스와 함께 생기고 지워진다 | 리소스를 지워도 남는다 |
| 공유 | 그 리소스 하나만 쓴다 | 여러 리소스에 붙일 수 있다 |
| 맞는 곳 | 리소스 하나가 제 권한을 가질 때 | 미리 권한을 배정해 두고 여러 곳에 재사용할 때 |

사용자 할당 ID는 리소스보다 먼저 만들어 역할을 배정해 둘 수 있다는 점이 쓸모입니다. 시스템 할당은 리소스가 생겨야 ID가 생기므로, 템플릿 안에서 「리소스 생성 → ID 조회 → 역할 배정」 순서를 지켜야 합니다. 운영 환경을 지웠다 다시 세우는 일이 잦으면 사용자 할당 쪽이 권한 배정을 되풀이하지 않아 편합니다.

### Foundry가 쓰는 ID

Foundry에서 관리 ID가 쓰이는 자리는 둘입니다. 하나는 Foundry 리소스와 프로젝트 자신의 ID로, 에이전트가 AI Search 인덱스를 읽거나 Storage의 파일을 가져올 때 이 ID로 토큰을 받습니다. 다른 하나는 Foundry를 부르는 쪽, 곧 App Service나 Container Apps에 올린 앱의 ID입니다. 앞쪽은 Foundry가 바깥 리소스에 닿는 방향이고 뒤쪽은 앱이 Foundry에 닿는 방향이라, 역할을 배정하는 대상 리소스가 서로 반대입니다.

## RBAC

### 제어 평면과 데이터 평면

**RBAC**(역할 기반 접근 제어)은 누구에게(보안 주체), 어떤 권한 묶음을(역할), 어디에(범위) 줄지를 배정으로 정하는 Azure의 권한 체계입니다. 역할 안의 권한은 두 층으로 나뉩니다. **제어 평면**은 리소스를 만들고 설정을 바꾸고 지우는 관리 작업이고 역할 정의의 `actions`에 적힙니다. **데이터 평면**은 모델을 호출하고 에이전트를 만들고 파일을 올리는 실제 사용이고 `dataActions`에 적힙니다. 기본 제공 Owner와 Contributor는 제어 평면 권한만 들고 있어, 구독 소유자라도 데이터 평면 역할 없이는 모델 호출이 거부될 수 있습니다.

### Foundry 기본 제공 역할

Foundry 리소스에는 이 두 층을 갈라 묶은 기본 제공 역할이 있습니다.

| 역할 | 하는 일 |
| --- | --- |
| Azure AI User | 프로젝트에서 에이전트·평가 등을 만들고 모델을 쓰는 데이터 평면 권한 |
| Azure AI Project Manager | 프로젝트를 만들고 관리하며 Azure AI User 역할을 배정 |
| Azure AI Account Owner | 리소스와 프로젝트 전체 관리, Azure AI User 역할을 배정 |
| Cognitive Services OpenAI User | Azure OpenAI 모델 추론 호출 |

**최소 권한**은 일에 필요한 가장 작은 역할을 가장 좁은 범위에 배정하는 원칙입니다. 에이전트를 만드는 개발자에게는 리소스 전체가 아니라 그 프로젝트 범위에 Azure AI User를 주고, 채팅 모델만 부르는 운영 앱의 관리 ID에는 Cognitive Services OpenAI User를 줍니다. 리소스를 세우는 파이프라인의 서비스 주체에는 Contributor를 주되 데이터 평면 역할은 주지 않습니다. 배정은 템플릿에서도 선언합니다.

```bicep
param appPrincipalId string
param aiUserRoleGuid string   // Azure AI User 역할 정의의 GUID
var aiUser = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', aiUserRoleGuid)

resource assign 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: project
  name: guid(project.id, appPrincipalId, aiUser)
  properties: {
    roleDefinitionId: aiUser
    principalId: appPrincipalId
    principalType: 'ServicePrincipal'
  }
}
```

`name`을 `guid()`로 범위·주체·역할에서 만들어 두면 템플릿을 여러 번 돌려도 같은 배정이 하나만 섭니다.

## 키 없는 인증

### 키를 끄는 이유

키는 가진 사람이 누구인지 묻지 않습니다. 리포지토리에 한 번 커밋되거나 로그에 찍히면 그 키를 가진 누구나 호출할 수 있고, 누가 불렀는지도 남지 않습니다. **키 없는 인증**은 Entra ID 토큰으로만 부르게 하는 구성으로, 지난 노트의 `disableLocalAuth: true`가 리소스 쪽 스위치입니다. 이렇게 하면 호출마다 신원이 남고, 권한은 위 RBAC 배정으로만 열립니다.

### 코드에서 토큰 받기

앱 쪽은 `DefaultAzureCredential`로 토큰을 받습니다. 이 자격 증명은 개발자 노트북에서는 Azure CLI 로그인을, 운영 서버에서는 그 서버의 관리 ID를 차례로 찾아 쓰므로 코드 한 벌이 두 환경에서 그대로 돕니다.

```python
from azure.identity import DefaultAzureCredential, get_bearer_token_provider
from azure.ai.projects import AIProjectClient
from openai import AzureOpenAI

cred = DefaultAzureCredential()
project = AIProjectClient(
    endpoint="https://aif-churn-prd.services.ai.azure.com/api/projects/churn-prd",
    credential=cred,
)

token = get_bearer_token_provider(cred, "https://cognitiveservices.azure.com/.default")
client = AzureOpenAI(
    azure_endpoint="https://aif-churn-prd.openai.azure.com",
    azure_ad_token_provider=token,
    api_version="2024-10-21",
)
```

토큰 범위 `https://cognitiveservices.azure.com/.default`는 Foundry 리소스의 데이터 평면을 뜻합니다. 키가 꺼진 리소스에 `api_key`로 부르면 401이 돌아오고, 토큰은 받았는데 역할이 없으면 403이 돌아옵니다. 둘을 가르면 무엇을 고칠지가 보입니다.

## 네트워크 보안

### 공용 접근 차단

신원을 정했으면 닿는 길을 좁힙니다. 리소스의 `publicNetworkAccess`를 `Disabled`로 두면 공용 인터넷에서 오는 요청이 모두 막힙니다. 완전히 막지 않고 특정 IP 대역이나 가상 네트워크만 허용하려면 `networkAcls`의 기본 동작을 `Deny`로 두고 허용 규칙을 더합니다. 운영 리소스는 공용 접근을 끄고 아래의 프라이빗 엔드포인트로만 닿게 하는 것이 기본 설계입니다.

```bicep
properties: {
  publicNetworkAccess: 'Disabled'
  networkAcls: { defaultAction: 'Deny' }
}
```

### 프라이빗 엔드포인트와 DNS

**프라이빗 엔드포인트**는 가상 네트워크의 서브넷 안에 사설 IP를 가진 네트워크 인터페이스를 만들어, 그 IP로 리소스에 닿게 하는 구성입니다. Foundry 리소스는 그룹 ID `account`로 프라이빗 엔드포인트를 만듭니다. 주소 이름은 그대로 두고 이름 풀이만 사설 IP로 돌려야 하므로 **프라이빗 DNS 영역**을 함께 둡니다. Foundry에는 `privatelink.cognitiveservices.azure.com`, `privatelink.openai.azure.com`, `privatelink.services.ai.azure.com` 세 영역을 가상 네트워크에 연결합니다. 영역 하나가 빠지면 그 이름으로 부르는 요청만 공용 IP로 풀려 막히는 증상이 나옵니다.

### 종속 리소스와 아웃바운드

Foundry만 막고 AI Search나 Storage를 열어 두면 데이터가 새는 길이 남습니다. 표준 설정의 종속 리소스도 각자 프라이빗 엔드포인트를 두고 공용 접근을 끕니다. 그러면 이번에는 Foundry가 그 리소스들에 닿을 길이 필요하므로, 에이전트 서비스는 고객 가상 네트워크의 위임된 서브넷에 주입되는 방식으로 사설 경로를 씁니다. 허브 기반 프로젝트는 관리형 가상 네트워크를 쓰고, 아웃바운드를 「인터넷 아웃바운드 허용」 또는 「승인된 아웃바운드만 허용」으로 격리합니다.

이 절의 문항은 증상에서 원인을 고르게 하는 꼴로 물을 수 있습니다. 가상 네트워크 안에서는 되고 밖에서는 안 되면 공용 접근 차단이 정상 동작한 것이고, 안에서도 이름이 공용 IP로 풀리면 DNS 영역 연결이 빠진 것입니다.

## 연습 문제

1. 개발·검증·운영 세 환경을 자주 지웠다 다시 세웁니다. 앱이 쓸 ID의 역할 배정을 매번 다시 하지 않으려면 어떤 ID가 알맞습니까?\
   ① 시스템 할당 관리 ID\
   ② 사용자 할당 관리 ID\
   ③ 리소스 키\
   ④ 개발자 개인 계정

   답. ②. 사용자 할당 ID는 리소스와 수명이 따로라 지웠다 세워도 남고, 배정도 그대로입니다.
2. 구독의 Owner 역할을 가진 사용자가 Foundry 프로젝트에서 에이전트를 만들려다 권한 오류를 받았습니다. 알맞은 대처는?\
   ① Owner를 한 번 더 배정한다\
   ② 그 프로젝트 범위에 Azure AI User를 배정한다\
   ③ 리소스 키를 알려 준다\
   ④ 공용 네트워크 접근을 켠다

   답. ②. Owner는 제어 평면 권한이라 데이터 평면 작업에는 데이터 평면 역할이 따로 필요합니다.
3. 키 인증을 끈 리소스를 운영 앱이 부를 때 403이 돌아옵니다. 가장 먼저 의심할 것은?\
   ① 토큰은 받았지만 앱의 관리 ID에 데이터 평면 역할이 없다\
   ② 키가 만료됐다\
   ③ 미니 배치 크기가 크다\
   ④ 모델 배포 이름이 대문자다

   답. ①. 토큰이 없거나 틀리면 401, 신원은 확인됐는데 권한이 없으면 403입니다.
4. 프라이빗 엔드포인트를 만들고 공용 접근을 껐는데, 가상 네트워크 안의 VM에서도 `*.openai.azure.com` 호출만 실패합니다. `*.cognitiveservices.azure.com` 호출은 됩니다. 원인은?\
   ① 역할 배정 누락\
   ② `privatelink.openai.azure.com` 프라이빗 DNS 영역이 가상 네트워크에 연결되지 않았다\
   ③ 시스템 할당 ID가 꺼졌다\
   ④ `allowProjectManagement`가 꺼졌다

   답. ②. 그 이름만 공용 IP로 풀려 차단된 공용 경로로 나간 것입니다.
5. 다음 코드가 개발자 노트북과 운영 서버에서 수정 없이 도는 까닭은?\
   `cred = DefaultAzureCredential()`\
   ① 두 곳 모두 같은 키를 환경 변수로 읽는다\
   ② 노트북에서는 CLI 로그인을, 서버에서는 관리 ID를 차례로 찾아 쓴다\
   ③ 토큰 없이 공용 접근으로 부른다\
   ④ 운영에서는 인증을 건너뛴다

   답. ②. 자격 증명 사슬이 환경마다 쓸 수 있는 신원을 찾아 씁니다.
6. 사용자 다섯 명이 각각 프로젝트 셋에 접근해야 합니다. 프로젝트 범위로 사람마다 배정하면 배정이 몇 개 필요하고, 다섯 명을 Entra 그룹 하나로 묶어 배정하면 몇 개입니까?\
   ① 15개, 3개\
   ② 8개, 1개\
   ③ 15개, 5개\
   ④ 5개, 3개

   답. ①. 사람마다면 $$5 \times 3 = 15$$개, 그룹 하나면 프로젝트마다 하나씩 3개입니다.

다음 노트는 이렇게 막아 둔 리소스에 어떤 기반 모델을 고르고, 서버리스와 관리형 컴퓨팅 중 어디에 올릴지를 다룹니다.
