---
title: "pyfunc으로 전·후처리를 낀 체인"
description: "mlflow.pyfunc.PythonModel의 load_context와 predict가 각각 언제 불리는지, 전처리와 후처리에서 하는 일, 요구사항대로 단순 체인을 코딩하는 법, 다른 flavor 대신 pyfunc을 고르는 기준을 정리합니다."
kind: "개념"
pubDate: "2026-12-23"
---

LangChain으로 짠 체인은 `mlflow.langchain`으로 그대로 기록할 수 있습니다. 그런데 요구사항이 「입력의 개인정보를 가리고, 체인을 돌리고, 출력을 정해진 JSON으로 고쳐 내보낸다」라면 체인 앞뒤에 코드가 붙습니다. 시험 가이드의 Assembling and Deploying Applications 영역은 pyfunc 모델로 전·후처리를 낀 체인을 코딩하고, 요구사항대로 단순 체인을 짜는 것을 목표로 둡니다. 이 노트는 `PythonModel`의 두 메서드, 전처리와 후처리, 요구사항을 코드로 옮기는 순서, pyfunc을 고르는 기준을 다룹니다.

## PythonModel

### pyfunc flavor

MLflow의 **flavor**는 모델을 어떤 형태로 저장하고 다시 불러올지 정한 포장 방식입니다. `mlflow.sklearn`·`mlflow.transformers`·`mlflow.langchain`은 저마다 한 라이브러리의 객체를 포장하고, **pyfunc**은 그 모두가 공통으로 따르는 파이썬 함수 모양입니다. 어느 flavor로 기록했든 `mlflow.pyfunc.load_model`로 불러 `predict`를 부를 수 있는 이유가 이것입니다. 그리고 pyfunc에는 라이브러리 객체 없이 우리가 쓴 클래스를 그대로 포장하는 길이 있습니다. 그 클래스의 부모가 `mlflow.pyfunc.PythonModel`입니다.

### 두 메서드

`PythonModel`을 상속한 클래스는 메서드 둘을 씁니다. `load_context`는 모델이 메모리에 올라올 때 한 번 불리고, `predict`는 요청이 올 때마다 불립니다.

| 메서드 | 불리는 때 | 하는 일 |
| --- | --- | --- |
| `load_context(self, context)` | 모델을 불러올 때 한 번 | 무거운 것을 준비한다 — 클라이언트, 프롬프트 파일, 사전 |
| `predict(self, context, model_input, params=None)` | 요청마다 | 전처리 → 체인 → 후처리 |

`context.artifacts`는 기록할 때 `artifacts`로 넘긴 파일들이 서빙 환경의 어디에 풀렸는지를 이름별로 알려 주는 사전입니다. 프롬프트 템플릿이나 금칙어 목록을 파일로 같이 실어 보내고 `load_context`에서 그 경로로 읽습니다.

## load_context와 predict

### 준비는 한 번

요청마다 할 필요가 없는 일을 `predict`에 넣으면 요청마다 그 값을 치릅니다. 엔드포인트 클라이언트를 만들고, 프롬프트 파일을 읽고, 정규식을 컴파일하는 일은 모두 `load_context`의 몫입니다. 서빙 엔드포인트는 모델을 한 번 올려 두고 요청을 계속 받으므로, `load_context`에 둔 일은 엔드포인트가 뜰 때 한 번만 치릅니다.

```python
import re
import mlflow

class SupportChain(mlflow.pyfunc.PythonModel):
    def load_context(self, context):
        from mlflow.deployments import get_deploy_client
        self.client = get_deploy_client("databricks")
        self.endpoint = "databricks-meta-llama-3-3-70b-instruct"
        with open(context.artifacts["prompt"], encoding="utf-8") as f:
            self.template = f.read()
        self.phone = re.compile(r"01[0-9]-?\d{3,4}-?\d{4}")
```

### 요청마다 도는 것

`predict`는 `model_input`을 받습니다. 서빙 엔드포인트를 거쳐 들어오면 대개 pandas `DataFrame`이고, 행 하나가 요청 하나입니다. 그래서 `predict`는 행마다 같은 처리를 하고 결과를 같은 길이의 목록으로 돌려줍니다.

```python
    def predict(self, context, model_input, params=None):
        answers = []
        for question in model_input["question"]:
            clean = self._preprocess(question)
            raw = self._call_llm(clean)
            answers.append(self._postprocess(raw))
        return answers
```

세 단계를 도우미 메서드로 나눠 두면 각 단계를 따로 시험할 수 있습니다.

## 전처리

### 입력 정리

**전처리**는 사용자의 입력을 모델에 넘기기 전에 고치는 단계입니다. 하는 일은 셋으로 묶입니다.

- 정리 — 앞뒤 공백을 걷고, 지나치게 긴 입력을 자르고, 빈 입력을 걸러 냅니다.
- 가리기 — 전화번호·주민등록번호 같은 개인정보를 자리표시자로 바꿔 모델과 로그에 남지 않게 합니다.
- 채우기 — 템플릿의 변수 자리에 질문과 부가 정보를 넣어 프롬프트를 완성합니다.

```python
    def _preprocess(self, question: str) -> str:
        q = question.strip()[:2000]
        q = self.phone.sub("[전화번호]", q)
        return self.template.format(question=q)
```

### 가드레일과의 관계

가리기는 가드레일 노트에서 본 입력 가드레일과 하는 일이 겹칩니다. 차이는 놓이는 자리입니다. Model Serving의 AI Gateway가 거는 가드레일은 엔드포인트 앞에서 모든 요청에 같은 규칙을 걸고, pyfunc 안의 전처리는 이 체인만의 규칙(이 체인만 쓰는 사내 코드 형식을 가리는 것)을 겁니다. 둘은 서로를 대신하지 않고 겹쳐 씁니다.

## 후처리

### 출력 다듬기

**후처리**는 모델의 원시 출력을 받아 호출하는 쪽이 바라는 모양으로 바꾸는 단계입니다. LLM은 JSON을 바랐는데 앞에 「다음은 답변입니다」를 붙이거나, 코드 펜스로 감싸거나, 필드 하나를 빠뜨리기도 합니다. 후처리가 이런 출력을 걸러 내고 모양을 고정합니다.

```python
    def _call_llm(self, prompt: str) -> str:
        resp = self.client.predict(endpoint=self.endpoint, inputs={
            "messages": [{"role": "user", "content": prompt}], "max_tokens": 400})
        return resp["choices"][0]["message"]["content"]

    def _postprocess(self, raw: str) -> str:
        import json
        text = raw.strip().removeprefix("```json").removesuffix("```").strip()
        try:
            data = json.loads(text)
        except json.JSONDecodeError:
            return json.dumps({"answer": None, "error": "format"}, ensure_ascii=False)
        return json.dumps({"answer": data.get("answer"), "sources": data.get("sources", [])},
                          ensure_ascii=False)
```

### 실패의 모양

후처리가 정할 것 가운데 가장 중요한 것은 실패했을 때 무엇을 내보내는가입니다. 위 코드는 파싱에 실패하면 예외를 던지지 않고 `error` 필드를 단 정해진 모양을 돌려줍니다. 호출하는 쪽 프로그램이 응답을 언제나 같은 모양으로 읽을 수 있고, 실패한 비율은 추론 테이블에서 `error` 필드로 셀 수 있습니다. 출력 쪽 가드레일이 걸러 낸 답을 대체 문구로 바꾸는 일도 이 자리에 둡니다.

## 요구사항을 코드로

### 옮기는 순서

요구사항 한 문단을 받으면 문장마다 세 단계 가운데 어디에 들어갈지 먼저 나눕니다. 「질문에서 전화번호를 가린다」는 전처리, 「사내 FAQ 톤으로 답한다」는 프롬프트, 「답과 근거 문서 목록을 JSON으로 돌려준다」는 후처리입니다. 나눈 뒤에는 무거운 준비를 `load_context`로 올리고, 남은 것을 `predict`의 세 단계로 엮습니다.

| 요구사항의 문장 | 자리 |
| --- | --- |
| 「모델 엔드포인트는 하나로 고정한다」 | `load_context`의 클라이언트와 이름 |
| 「질문은 2,000자까지만 받는다」 | 전처리 |
| 「프롬프트는 파일로 관리한다」 | `artifacts` + `load_context` |
| 「응답은 answer·sources 두 필드다」 | 후처리 |

### 기록과 시험

다 쓴 클래스는 `mlflow.pyfunc.log_model`로 기록합니다. 프롬프트 파일은 `artifacts`로, 필요한 패키지는 `pip_requirements`로, 입력 모양은 `input_example`로 함께 적습니다.

```python
import pandas as pd

with mlflow.start_run():
    info = mlflow.pyfunc.log_model(
        artifact_path="support_chain",
        python_model=SupportChain(),
        artifacts={"prompt": "prompts/support.txt"},
        pip_requirements=["mlflow", "pandas"],
        input_example=pd.DataFrame({"question": ["주문을 취소하고 싶어요"]}),
    )

loaded = mlflow.pyfunc.load_model(info.model_uri)
print(loaded.predict(pd.DataFrame({"question": ["010-1234-5678로 연락 주세요"]})))
```

기록한 직후 `load_model`로 다시 불러 `predict`를 부르는 것이 가장 싼 시험입니다. 서빙 환경과 같은 경로(`load_context` → `predict`)를 타므로, 아티팩트 경로를 잘못 적었거나 패키지가 빠진 문제가 배포 전에 드러납니다.

## pyfunc을 고르는 기준

### flavor와의 비교

체인을 기록하는 길은 둘입니다. 라이브러리 전용 flavor(`mlflow.langchain`)로 체인 객체를 그대로 기록하거나, pyfunc으로 감싸 기록하는 것입니다.

| 기준 | 전용 flavor | pyfunc |
| --- | --- | --- |
| 코드 양 | 적다, 체인을 그대로 넘긴다 | 클래스를 쓴다 |
| 체인 앞뒤의 코드 | 체인 안에 끼워 넣어야 한다 | 전처리·후처리에 자유롭게 |
| 입력·출력 모양 | 라이브러리가 정한 모양 | 우리가 정한다 |
| 라이브러리 | 그 flavor가 지원하는 것만 | 아무것이나 |

### 고르는 자리

체인이 LangChain 하나로 끝나고 입력·출력이 그 모양 그대로여도 되면 전용 flavor가 간단합니다. 체인 앞뒤에 개인정보 가리기나 출력 형식 고정처럼 라이브러리 밖의 코드가 붙거나, 여러 라이브러리를 섞어 쓰거나, 응답 모양을 우리가 정해야 하면 pyfunc입니다. 요구사항에 「전처리」·「후처리」·「사용자 정의 로직」이 보이는 상황 문항이라면 보기에서 `PythonModel`을 상속하는 쪽을 찾고, 그 안에서 준비 작업이 `predict`에 들어가 있는 보기는 지웁니다.

## 연습 문제

1. `mlflow.pyfunc.PythonModel`을 상속한 클래스에서 프롬프트 템플릿 파일을 읽어 두기에 알맞은 자리는?\
   ① `predict`의 첫 줄\
   ② `load_context`\
   ③ `__del__`\
   ④ 후처리 함수 안

   답. ②. 모델을 불러올 때 한 번 불리므로 요청마다 파일을 다시 읽지 않습니다.
2. 기록할 때 `artifacts={"rules": "conf/rules.yaml"}`로 넘긴 파일을 서빙 환경에서 읽으려면 어떤 값을 써야 합니까?\
   ① `"conf/rules.yaml"`\
   ② `context.artifacts["rules"]`\
   ③ `model_input["rules"]`\
   ④ `params["rules"]`

   답. ②. 서빙 환경에서는 파일이 다른 경로에 풀리므로, 기록 때의 경로가 아니라 `context.artifacts`가 알려 주는 경로를 씁니다.
3. 다음 요구사항 가운데 후처리에 들어갈 것은?\
   ① 질문의 주민등록번호를 가린다\
   ② 질문을 1,000자에서 자른다\
   ③ 응답을 answer·sources 두 필드의 JSON으로 고정한다\
   ④ 프롬프트 템플릿에 질문을 넣는다

   답. ③. ①②④는 모델에 넘기기 전에 하는 일이라 전처리입니다.
4. 다음 `predict`의 문제로 알맞은 것은?\
   `def predict(self, context, model_input, params=None):`\
   `    client = get_deploy_client("databricks")`\
   `    return [call(client, q) for q in model_input["question"]]`\
   ① 결과를 목록으로 돌려주면 안 된다\
   ② 클라이언트를 요청마다 새로 만든다\
   ③ `model_input`은 DataFrame일 수 없다\
   ④ `params`를 반드시 써야 한다

   답. ②. 클라이언트 생성은 `load_context`로 옮겨 한 번만 치릅니다.
5. 다음 가운데 `mlflow.langchain` 대신 pyfunc을 고를 근거가 되는 요구사항을 **둘** 고르시오.\
   ① 체인 실행 전에 사내 사번 형식을 가려야 한다\
   ② LangChain 체인 하나를 그대로 서빙하면 된다\
   ③ 응답을 호출하는 시스템이 정한 필드 구조로 바꿔야 한다\
   ④ 코드 양을 가장 적게 하고 싶다\
   ⑤ 체인이 `ChatDatabricks`를 쓴다

   답. ①과 ③. 체인 앞뒤에 라이브러리 밖의 코드가 붙는 자리입니다. ②④는 전용 flavor 쪽이고 ⑤는 어느 쪽이든 됩니다.
6. 질문 1,000건을 처리하는데 `load_context`에 두면 한 번만 드는 준비 작업(0.8초)을 `predict` 안에서 행마다 하도록 짰습니다. 체인 자체는 질문당 1.2초입니다. 두 구현의 총 처리 시간 차이는? (엔드포인트에 모델은 한 번 올라온다)\
   ① 0.8초\
   ② 799.2초\
   ③ 800초\
   ④ 1,200초

   답. ②. 행마다 하면 $$1000 \times (0.8 + 1.2) = 2000$$ 초, 한 번이면 $$0.8 + 1000 \times 1.2 = 1200.8$$ 초라 차이는 $$799.2$$ 초입니다.

무거운 준비는 `load_context`에 한 번, 요청마다 도는 것은 `predict`의 전처리 → 체인 → 후처리에 두고, 실패해도 정해진 모양을 내보내게 짭니다.
