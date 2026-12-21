---
title: "Foundry 리소스·프로젝트와 IaC 배포"
description: "AI-300 「GenAIOps 인프라」의 첫 노트입니다. Foundry 리소스와 프로젝트의 관계, 개발·운영 분리, 연결과 종속 리소스, Bicep 템플릿과 Azure CLI로 같은 구성을 되풀이해 세우는 법을 정리합니다."
kind: "개념"
pubDate: "2026-12-22"
---

[지난 노트](/learn/certs/ai-300/13-data-drift-and-retraining-triggers)로 Azure Machine Learning 쪽 도메인이 끝났습니다. AI-300의 셋째 도메인 「GenAIOps 인프라 설계·구현」은 학습 가이드에 20~25%로 적힌 자리이고, 첫 하위 절이 Foundry 환경과 플랫폼 구성입니다. 앞 도메인에서 작업 영역을 세우고 Bicep으로 되풀이했던 일을 이번에는 생성형 AI 앱과 에이전트를 올릴 Microsoft Foundry 위에서 합니다. 이 노트는 리소스 하나를 만들 때 무엇이 생기는지에서 시작해, 그 구성을 코드로 고정하는 데까지 갑니다.

## Foundry 리소스

### 리소스와 프로젝트

**Foundry 리소스**는 Azure에 만드는 최상위 리소스로, 리소스 공급자 `Microsoft.CognitiveServices`의 `accounts` 형식에 종류(kind)가 `AIServices`인 계정입니다. 엔드포인트 주소, 인증 방식, 네트워크 설정, 그리고 모델 배포가 이 층에 붙습니다. 그 아래 자식 리소스로 서는 것이 **프로젝트**이고, 프로젝트는 개발자가 실제로 에이전트·평가·파일·인덱스 같은 작업물을 만드는 칸입니다. 리소스가 건물이라면 프로젝트는 그 안의 방이고, 전기(모델 배포)와 출입 통제(네트워크·키)는 건물 단위로 들어옵니다.

리소스를 만들 때 프로젝트 관리를 허용하는 속성(`allowProjectManagement`)을 켜야 그 아래에 프로젝트를 둘 수 있습니다. 리소스에는 기본 프로젝트 하나가 함께 생기고, 필요하면 프로젝트를 더 만듭니다.

### 허브 기반 프로젝트

Foundry에는 앞 세대의 구조도 남아 있습니다. **허브 기반 프로젝트**는 Azure Machine Learning 작업 영역을 바탕으로 한 허브(`Microsoft.MachineLearningServices/workspaces`, 종류 `Hub`) 아래에 프로젝트를 두는 방식입니다. 허브는 첫째 노트의 작업 영역처럼 Storage와 Key Vault를 필수로 끌고 오고, 관리형 컴퓨팅으로 오픈 모델을 올리거나 프롬프트 흐름을 쓸 때 필요합니다.

| 구분 | Foundry 프로젝트 | 허브 기반 프로젝트 |
| --- | --- | --- |
| 부모 리소스 | Foundry 리소스(`AIServices`) | 허브(작업 영역 종류 `Hub`) |
| 필수 종속 리소스 | 없음 | Storage·Key Vault |
| 모델 배포가 붙는 곳 | Foundry 리소스 | 허브에 연결된 AI 서비스·엔드포인트 |
| 맞는 곳 | 에이전트·Foundry 모델 중심 앱 | 관리형 컴퓨팅·프롬프트 흐름 |

문항이 「추가 Azure 리소스 없이 가장 간단하게」를 요구하면 Foundry 프로젝트이고, 오픈 모델을 관리형 컴퓨팅에 올리는 요구가 섞이면 허브 쪽을 떠올립니다.

## 프로젝트 환경

### 개발과 운영 분리

운영 앱을 개발자가 실험하는 같은 칸에 두면 실험용 에이전트를 지우다 운영 것을 지우고, 시험 트래픽이 운영 할당량을 먹습니다. 분리하는 단위는 둘입니다. 같은 리소스 안에서 개발·운영 프로젝트를 나누면 작업물과 접근 권한은 갈리지만 모델 배포와 할당량, 네트워크 설정은 공유됩니다. 리소스 자체를 환경마다 따로 세우면, 대개 리소스 그룹이나 구독까지 갈라서, 배포·할당량·네트워크·키까지 모두 갈립니다.

| 분리 단위 | 갈리는 것 | 공유되는 것 |
| --- | --- | --- |
| 프로젝트 | 에이전트·평가·파일·프로젝트 권한 | 모델 배포·할당량·네트워크 |
| 리소스 | 위 전부와 모델 배포·할당량·네트워크 | 없음 |

운영에 프라이빗 네트워크를 걸고 개발은 공용으로 열어 두려면 리소스 단위로 갈라야 합니다. 네트워크 설정이 리소스에 붙기 때문입니다.

### 명명과 환경 변수

환경을 여럿 세우면 이름이 곧 질서입니다. `aif-churn-dev`, `aif-churn-prd`처럼 접두사·워크로드·환경을 이어 붙이고, 템플릿은 하나로 두고 환경 이름만 매개변수로 바꿔 넣습니다. 앱 코드도 엔드포인트 주소와 프로젝트 이름을 하드코딩하지 않고 환경 변수에서 읽어, 같은 코드가 개발에서는 개발 프로젝트를, 운영에서는 운영 프로젝트를 부르게 합니다.

## 연결과 종속 리소스

### 연결

**연결**(connection)은 Foundry가 바깥 리소스를 쓰려고 들고 있는 주소와 인증 정보의 묶음입니다. Azure AI Search 인덱스로 RAG를 하거나, 다른 Azure OpenAI 계정의 배포를 쓰거나, Storage의 파일을 읽을 때 각각 연결을 하나씩 둡니다. 연결은 리소스 수준에 두면 그 아래 모든 프로젝트가 쓰고, 프로젝트 수준에 두면 그 프로젝트만 씁니다. 인증 방식은 키(`ApiKey`)와 Entra ID(`AAD`) 중에 고르고, 다음 노트의 키 없는 인증과 이어지는 쪽은 Entra ID입니다.

### 에이전트의 종속 리소스

에이전트 서비스는 대화 스레드, 업로드 파일, 벡터 저장소를 어딘가에 둬야 합니다. 기본 설정에서는 Microsoft가 관리하는 저장소에 두어 따로 만들 것이 없습니다. **표준 설정**(standard setup)은 이 데이터를 고객 구독의 리소스에 두는 구성으로, Cosmos DB(스레드), Storage(파일), Azure AI Search(벡터 저장소) 셋을 직접 만들어 연결합니다. 데이터가 어디에 머무는지 통제해야 하거나 고객 관리 키로 암호화해야 하는 요구에서 표준 설정을 고릅니다. 관측성을 위해 Application Insights를 붙이는 것도 리소스 구성 단계의 일이고, 품질 보증 도메인의 트레이싱이 이 위에 섭니다.

## Bicep 템플릿

### 리소스와 프로젝트 선언

포털에서 클릭으로 만든 환경은 같은 것을 다시 만들 수 없습니다. 넷째 노트에서 작업 영역을 Bicep으로 고정했듯 Foundry도 템플릿 하나로 리소스·프로젝트·모델 배포를 선언합니다.

```bicep
param env string
param location string = resourceGroup().location
var accountName = 'aif-churn-${env}'

resource account 'Microsoft.CognitiveServices/accounts@2025-06-01' = {
  name: accountName
  location: location
  kind: 'AIServices'
  sku: { name: 'S0' }
  identity: { type: 'SystemAssigned' }
  properties: {
    allowProjectManagement: true
    customSubDomainName: accountName
    disableLocalAuth: true
  }
}

resource project 'Microsoft.CognitiveServices/accounts/projects@2025-06-01' = {
  parent: account
  name: 'churn-${env}'
  location: location
  identity: { type: 'SystemAssigned' }
  properties: {}
}
```

`customSubDomainName`은 Entra ID 토큰 인증에 필요한 고유 하위 도메인이고, `disableLocalAuth`를 켜면 키 인증이 꺼집니다. 프로젝트는 `parent`로 리소스 아래에 매달립니다.

### 모델 배포 선언

모델 배포도 같은 템플릿의 자식 리소스입니다. `sku`가 배포 형식과 용량을 정하는데, 형식은 16번째 노트에서, 용량 계획은 그다음 노트에서 자세히 다룹니다.

```bicep
resource chat 'Microsoft.CognitiveServices/accounts/deployments@2025-06-01' = {
  parent: account
  name: 'gpt-4o-mini'
  sku: { name: 'GlobalStandard', capacity: 50 }
  properties: {
    model: { format: 'OpenAI', name: 'gpt-4o-mini', version: '2024-07-18' }
  }
}
```

환경마다 `env`만 바꿔 같은 템플릿을 배포하면, 개발에서 시험한 구성이 운영에 그대로 섭니다. 템플릿을 리포지토리에 두고 다섯째 노트의 GitHub Actions에서 `az deployment group create`로 배포하면 인프라 변경도 풀 요청 리뷰를 거칩니다.

## Azure CLI

### 리소스 관리 명령

템플릿 없이 손으로 하거나 스크립트에 넣을 때는 `az cognitiveservices` 명령군을 씁니다. Machine Learning 쪽이 `az ml` 확장이었던 것과 갈라 둡니다.

```bash
az cognitiveservices account create --name aif-churn-dev --resource-group rg-churn-dev \
  --kind AIServices --sku S0 --location eastus --allow-project-management
az cognitiveservices account update --name aif-churn-dev --resource-group rg-churn-dev \
  --custom-domain aif-churn-dev
az cognitiveservices account project create --name aif-churn-dev \
  --resource-group rg-churn-dev --project-name churn-dev --location eastus
```

### 배포와 조회

모델 배포와 확인도 같은 명령군입니다.

```bash
az cognitiveservices account deployment create --name aif-churn-dev \
  --resource-group rg-churn-dev --deployment-name gpt-4o-mini \
  --model-name gpt-4o-mini --model-version 2024-07-18 --model-format OpenAI \
  --sku-name GlobalStandard --sku-capacity 50
az cognitiveservices account deployment list --name aif-churn-dev --resource-group rg-churn-dev -o table
az deployment group create --resource-group rg-churn-prd --template-file main.bicep --parameters env=prd
```

마지막 줄이 앞 절의 템플릿을 운영 리소스 그룹에 배포하는 명령입니다. 템플릿 배포는 선언된 상태로 맞추는 것이라 여러 번 돌려도 결과가 같고, 이 성질 때문에 CI에서 매번 돌려도 안전합니다. 문항은 Bicep 조각이나 CLI 명령 한 줄을 보여 주고 빠진 속성이나 다음 명령을 고르게 하거나, 「같은 구성을 세 환경에 반복 배포」라는 요구에 템플릿과 매개변수를 고르게 하는 꼴로 물을 수 있습니다.

## 연습 문제

1. Foundry 리소스를 Bicep으로 선언할 때 `kind`에 넣는 값은?\
   ① `Hub`\
   ② `AIServices`\
   ③ `OpenAI`\
   ④ `Project`

   답. ②. Foundry 리소스는 `Microsoft.CognitiveServices/accounts` 형식에 종류 `AIServices`입니다. `Hub`는 허브 기반 프로젝트의 작업 영역 종류입니다.
2. 개발 환경은 공용 인터넷으로 열어 두고 운영 환경만 프라이빗 네트워크로 막으려 합니다. 알맞은 분리 단위는?\
   ① 한 리소스 안에서 프로젝트 둘로 나눈다\
   ② 환경마다 Foundry 리소스를 따로 둔다\
   ③ 한 프로젝트 안에서 에이전트 이름으로 나눈다\
   ④ 모델 배포 이름으로 나눈다

   답. ②. 네트워크 설정은 리소스에 붙으므로 프로젝트로는 갈리지 않습니다.
3. 에이전트의 대화 스레드와 파일을 회사 구독 안의 리소스에 두어야 합니다. 직접 만들어 연결할 리소스 셋은?\
   ① Key Vault·Container Registry·Storage\
   ② Cosmos DB·Storage·Azure AI Search\
   ③ Event Grid·Logic Apps·Storage\
   ④ Application Insights·Log Analytics·Key Vault

   답. ②. 표준 설정은 스레드·파일·벡터 저장소를 각각 Cosmos DB·Storage·AI Search에 둡니다.
4. 같은 Bicep 템플릿을 개발·검증·운영 세 리소스 그룹에 배포합니다. 리소스 하나당 프로젝트 둘, 모델 배포 셋을 선언했다면 세 환경에 생기는 프로젝트와 모델 배포는 모두 몇 개입니까?\
   ① 프로젝트 2, 배포 3\
   ② 프로젝트 6, 배포 9\
   ③ 프로젝트 6, 배포 3\
   ④ 프로젝트 3, 배포 9

   답. ②. 환경마다 리소스가 하나씩 서므로 프로젝트 $$2 \times 3 = 6$$, 배포 $$3 \times 3 = 9$$입니다.
5. 다음 중 Foundry 리소스 아래에 프로젝트를 만드는 명령은?\
   ① `az ml workspace create --kind project`\
   ② `az cognitiveservices account project create`\
   ③ `az cognitiveservices account deployment create`\
   ④ `az deployment group what-if`

   답. ②. ①은 허브 기반 쪽, ③은 모델 배포, ④는 템플릿 변경 미리 보기입니다.
6. 키 인증을 끄고 Entra ID 토큰으로만 부르게 하려고 Bicep에 넣을 속성 조합은?\
   ① `allowProjectManagement: false`\
   ② `disableLocalAuth: true`와 `customSubDomainName`\
   ③ `sku: { name: 'F0' }`\
   ④ `publicNetworkAccess: 'Enabled'`

   답. ②. 토큰 인증에는 고유 하위 도메인이 필요하고, `disableLocalAuth`가 키를 끕니다.

다음 노트는 같은 리소스에 관리 ID와 역할을 배정하고 프라이빗 네트워크로 막는 일을 다룹니다.
