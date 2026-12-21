---
title: "평가 데이터셋의 약관: 우리가 쓴 데이터로 점수를 내걸어도 되는가 — BeIR 저장소 열넷이 모두 CC BY-SA 4.0이라 적었고, 원 출처와 같은 값은 HotpotQA 하나였다"
description: "이 실험대가 쓴 평가 데이터와 BEIR 데이터셋 21개의 라이선스를 허깅페이스 메타데이터·카드 본문·원 출처 세 겹으로 대조했다. 상업 서비스의 내부 평가 판정이 갈린 것이 9개였고, SciFact 하나에 세 답이 나왔다."
author: "PALDYN Team"
pubDate: "2026-12-22"
category: "tools"
level: "중급"
tags: ["라이선스", "데이터셋", "허깅페이스", "BEIR", "평가"]
featured: false
draft: false
---

[오픈 웨이트 라이선스 대조](/articles/spec-open-model-licenses)는 모델의 약관을, [모델 카드의 학습 데이터](/articles/spec-embedding-model-cards)는 모델이 무엇으로 학습했는지를 봤다. 둘 다 저울에 올라가는 쪽이었다. 이 글은 저울 쪽을 본다. 이 실험대는 [검색 실험대](/articles/lab-retrieval-testbed)를 세운 날부터 BeIR/scifact와 KorQuAD로 점수를 재고, 그 점수를 글마다 표로 내걸었다. 그 데이터를 어떤 조건으로 받았는지는 한 번도 적지 않았다.

물음은 셋이다. 상업 서비스를 만드는 팀이 이 데이터로 사내 평가를 돌려도 되는가, 그 점수를 밖에 내걸어도 되는가, 이 데이터를 학습에 넣어도 되는가. 셋을 가르는 근거는 라이선스 문장인데, 같은 데이터셋의 라이선스가 적힌 자리가 여럿이다. 허깅페이스 저장소의 메타데이터, 같은 저장소의 카드 본문, 그리고 데이터를 처음 만든 쪽의 문서다. 이 셋이 같은 말을 하는지를 잰다.

결과를 먼저 적는다. 데이터셋 21개 중 9개에서 「상업 서비스의 내부 평가」 판정이 메타데이터로 볼 때와 원 출처로 볼 때 달랐다. BEIR을 옮겨 올린 저장소 열넷은 메타데이터에 모두 `cc-by-sa-4.0`을 적었는데, BEIR 논문 부록이 적은 원 출처 라이선스와 그 값이 글자까지 같은 것은 HotpotQA 하나였다. 우리가 가장 많이 쓴 SciFact에는 답이 셋 나왔다.

## 표본

### 고르는 규칙

고른 것은 두 무리다. 하나는 이 실험대의 글들이 `load_dataset`으로 실제로 부른 저장소 전부다. 리서치 글의 코드 펜스를 훑어 나온 여덟 곳이고, SciFact는 문서·질의 저장소와 정답(qrels) 저장소가 따로 있어 둘로 셌다. 다른 하나는 BEIR 벤치마크의 나머지 데이터셋이다. BEIR이 묶은 18개 이름을 그대로 `BeIR/` 아래에서 찾았다. [BEIR 정독](/articles/paper-beir-zero-shot)이 다룬 그 목록이고, 우리 점수가 그 벤치마크의 한 칸이라 같은 저장소 묶음의 사정을 함께 봐야 SciFact가 예외인지 아닌지가 보인다.

라이선스가 적힌 자리는 세 겹으로 나눠 읽었다. **메타데이터**는 카드 머리의 YAML에 적힌 `license` 값이다. 허깅페이스의 검색 필터와 목록 화면이 이 값을 쓴다. **카드 본문**은 같은 README의 「Licensing Information」 절이다. 데이터셋 카드 틀이 이 절을 기본으로 깔아 두므로 비어 있어도 머리글은 남는다. **원 출처**는 데이터를 처음 만든 쪽의 저장소나 논문이다. BEIR 쪽은 BEIR 논문 부록 E가 데이터셋마다 원 라이선스를 한 줄씩 적어 두었고, 나머지는 각 데이터의 GitHub 저장소를 열었다.

모든 요청은 토큰 없이 보냈다. 데이터 본문은 받지 않고 `dataset_info`의 메타데이터와 README 한 파일만 받는다. 게이트가 걸린 데이터셋은 이 표본에 없었다.

### 수집 스크립트

`licenses.py`가 앞의 두 겹을 찍는다. 저장소마다 리비전 앞 여덟 자, 메타데이터의 `license`, 카드 본문 「Licensing Information」 절의 첫 줄이다. 끝에 BEIR 논문(arXiv 2104.08663)의 부록 E를 ar5iv에서 받아 항목별로 나눠 찍고, SciFact 원저자가 직접 올린 저장소의 메타데이터를 한 줄 더 찍는다.

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install huggingface_hub==2.8.0
python licenses.py
python judge.py
```

```python
import os, re, html, urllib.request
os.environ.pop("HF_TOKEN", None)
from huggingface_hub import dataset_info, hf_hub_download
from huggingface_hub.errors import RepositoryNotFoundError
USED = ["BeIR/scifact", "BeIR/scifact-qrels", "KorQuAD/squad_kor_v1", "klue/klue", "facebook/belebele",
        "papluca/language-identification", "sentence-transformers/stsb", "lmsys/mt_bench_human_judgments"]
BEIR = ["msmarco", "trec-covid", "nfcorpus", "nq", "hotpotqa", "fiqa", "arguana", "webis-touche2020", "cqadupstack",
        "quora", "dbpedia-entity", "scidocs", "fever", "climate-fever", "trec-news", "robust04", "signal1m", "bioasq"]
def section(readme):  # 카드 본문의 Licensing Information 절 첫 줄
    m = re.search(r"#+ *Licensing Information\s*\n+([^\n#]+)", readme)
    return re.sub(r"\]\([^)]*\)", "]", m.group(1).strip()) if m else "-"
print(f"{'repo':34s} {'rev':8s} {'메타데이터 license':22s} 카드 본문의 Licensing Information")
for rid in USED + [f"BeIR/{b}" for b in BEIR]:
    try:
        info = dataset_info(rid)
    except RepositoryNotFoundError:
        print(f"{rid:34s} {'-':8s} 저장소 없음 (RepositoryNotFoundError)"); continue
    cd = info.card_data.to_dict() if info.card_data else {}
    lic = cd.get("license"); lic = ",".join(lic) if isinstance(lic, list) else lic
    readme = open(hf_hub_download(rid, "README.md", repo_type="dataset", cache_dir="cache")).read()
    print(f"{rid:34s} {info.sha[:8]} {str(lic or '없음'):22s} {section(readme)}")
def text(url):
    t = urllib.request.urlopen(url, timeout=30).read().decode("utf-8", "ignore")
    return html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", t)))
ar = text("https://ar5iv.labs.arxiv.org/html/2104.08663")
i = ar.index("Appendix E Dataset Licenses"); app = ar[i:ar.index("Appendix F", i)]
print("\n[BEIR 논문 부록 E]", app.split("∙")[0].replace("Appendix E Dataset Licenses", "").strip())
for s in app.split("∙")[1:]: print(" -", s.replace("\\bullet", "").strip())
cd = dataset_info("allenai/scifact").card_data  # 원저자가 직접 올린 저장소
print("\n[원저자 저장소] allenai/scifact license =", (cd.to_dict() if cd else {}).get("license"))
```

```text
repo                               rev      메타데이터 license          카드 본문의 Licensing Information
BeIR/scifact                       b3b53356 cc-by-sa-4.0           -
BeIR/scifact-qrels                 2938d17d cc-by-sa-4.0           [Needs More Information]
KorQuAD/squad_kor_v1               01aad238 cc-by-nd-4.0           [CC BY-ND 2.0 KR]
klue/klue                          349481ec cc-by-sa-4.0           [Needs More Information]
facebook/belebele                  c8e56b6f cc-by-sa-4.0           -
papluca/language-identification    aa56583b 없음                     [More Information Needed]
sentence-transformers/stsb         ab7a5ac0 없음                     -
lmsys/mt_bench_human_judgments     f7d2896d cc-by-4.0              -
BeIR/msmarco                       a918e0d1 cc-by-sa-4.0           -
BeIR/trec-covid                    7e16fde3 cc-by-sa-4.0           -
BeIR/nfcorpus                      b5026a0e cc-by-sa-4.0           -
BeIR/nq                            b7253e6c cc-by-sa-4.0           -
BeIR/hotpotqa                      a7e8bab2 cc-by-sa-4.0           -
BeIR/fiqa                          979c07a7 cc-by-sa-4.0           -
BeIR/arguana                       9bcf8fc0 cc-by-sa-4.0           -
BeIR/webis-touche2020              7ebed360 cc-by-sa-4.0           -
BeIR/cqadupstack                   e84b7220 cc-by-sa-4.0           -
BeIR/quora                         54934c6f cc-by-sa-4.0           -
BeIR/dbpedia-entity                6029bd92 cc-by-sa-4.0           -
BeIR/scidocs                       acebceec cc-by-sa-4.0           -
BeIR/fever                         426aea4d cc-by-sa-4.0           -
BeIR/climate-fever                 d4edc15f cc-by-sa-4.0           -
BeIR/trec-news                     -        저장소 없음 (RepositoryNotFoundError)
BeIR/robust04                      -        저장소 없음 (RepositoryNotFoundError)
BeIR/signal1m                      -        저장소 없음 (RepositoryNotFoundError)
BeIR/bioasq                        -        저장소 없음 (RepositoryNotFoundError)

[BEIR 논문 부록 E] The authors of 4 out of the 19 datasets in the beir benchmark (NFCorpus, FiQA-2018, Quora, Climate-Fever) do not report the dataset license in the paper or a repository; We overview the rest:
 - MSMARCO: Provided under “MIT License” for non-commercial research purposes.
 - FEVER, NQ, DBPedia, Signal-1M: All provided under CC BY-SA 3.0 license.
 - TREC-NEWS, Robust04, BioASQ: Data collection archives are under Copyright .
 - ArguAna, Touché-2020: Provided under CC BY 4.0 license.
 - CQADupStack: Provided under Apache License 2.0 license.
 - SciFact: Provided under the CC BY-NC 2.0 license.
 - SCIDOCS: Provided under the GNU General Public License v3.0 license.
 - HotpotQA: Provided under the CC BY-SA 4.0 license.
 - TREC-COVID: Provided under the “Dataset License Agreement”.

[원저자 저장소] allenai/scifact license = ['cc-by-nc-2.0']
```

표준 오류로는 허깅페이스의 「unauthenticated requests」 경고가 한 줄 나온다. 토큰 없이 돌았다는 확인이다. 전체가 5초 안팎이다.

## 세 겹의 라이선스

### 메타데이터

메타데이터 열은 거의 한 값이다. BeIR 아래 열네 저장소가 남김없이 `cc-by-sa-4.0`이고, 우리가 부른 저장소 여덟 가운데 다섯도 Creative Commons 계열 값을 적었다. 비어 있는 것은 둘이다. 언어 판별에 쓴 `papluca/language-identification`은 `license: []`라 「없음」으로 찍혔고, `sentence-transformers/stsb`는 그 키가 아예 없다.

BeIR 열넷이 한 값인 것은 우연으로 보기 어렵다. HotpotQA처럼 원래 CC BY-SA 4.0인 것도, MS MARCO처럼 원래 비상업 연구용인 것도, SCIDOCS처럼 GPL인 것도 같은 줄을 받았다. 옮겨 올린 쪽이 저장소 묶음 전체에 한 값을 붙였다고 읽는 것이 자연스럽다. BEIR GitHub README의 「Disclaimer」 절도 같은 방향을 말한다. 자기들은 공개 데이터를 받아 형식만 맞춰 배포할 뿐이고, 그 데이터셋의 라이선스로 쓸 권리가 있는지는 쓰는 사람이 정할 일이라고 적었다. 그 절은 탐색할 때 따로 열어 확인했고 위 스크립트에는 넣지 않았다.

BEIR 목록 18개 중 넷(TREC-NEWS·Robust04·Signal-1M·BioASQ)은 `BeIR/` 아래에 저장소가 없다(`RepositoryNotFoundError`). 부록 E는 그중 셋을 「Data collection archives are under Copyright」라고 적었다. 재배포할 수 없는 데이터는 처음부터 올라오지 않았고, 올라온 열넷에는 모두 같은 표가 붙었다.

### 카드 본문

카드 본문은 대부분 비어 있다. 절이 아예 없는 것이 다수이고(「-」), 있는 것도 `[Needs More Information]`·`[More Information Needed]` 같은 틀의 자리표시다. 카드 틀이 깔아 둔 머리글만 남고 아무도 채우지 않은 자리다. KLUE는 메타데이터에 `cc-by-sa-4.0`을 적고 본문은 「Needs More Information」으로 두었다.

글자가 들어 있는 본문은 KorQuAD 하나였고, 그것이 메타데이터와 달랐다. 메타데이터는 `cc-by-nd-4.0`인데 본문은 `CC BY-ND 2.0 KR`이다. 같은 파일 안에서 버전이 4.0과 2.0으로, 관할이 국제판과 한국판으로 갈린다. 둘 다 「변경 금지」(ND)라 아래 판정 갈래는 같지만, 어느 문구가 실제 조건인지는 이 파일만으로는 못 정한다. 원 출처인 KorQuAD 누리집(`korquad.github.io`)은 이 컨테이너에서 연결이 거부돼(CONNECT 403) 대조하지 못했다.

### 원 출처

원 출처 쪽은 값이 제각각이다. 부록 E가 적은 BEIR 쪽만 봐도 「비상업 연구용 MIT」(MS MARCO), CC BY-SA 3.0(FEVER·NQ·DBPedia), CC BY 4.0(ArguAna·Touché-2020), Apache 2.0(CQADupStack), CC BY-NC 2.0(SciFact), GPL v3.0(SCIDOCS), CC BY-SA 4.0(HotpotQA), 별도 「Dataset License Agreement」(TREC-COVID)로 여덟 갈래다. 넷(NFCorpus·FiQA-2018·Quora·Climate-Fever)은 원 저자가 라이선스를 적지 않았다고 부록 첫 문장이 밝힌다.

이 여덟 갈래가 HF에서는 한 줄이 됐다. 열넷 가운데 원 출처와 글자까지 같은 값(CC BY-SA 4.0)은 HotpotQA 하나다. FEVER·NQ·DBPedia는 같은 SA 계열이지만 버전이 3.0이고, 나머지는 계열부터 다르다.

## 판정

### 세 가지 이용

이용은 세 가지로 나눴다. 상업 서비스를 만드는 팀이 사내에서 모델을 고르려고 점수를 재는 일(내부 평가), 그 점수를 블로그·발표·제품 페이지에 싣는 일(점수 게시), 데이터를 학습이나 파인튜닝에 넣는 일(학습)이다. 점수 게시는 데이터 자체를 다시 퍼뜨리지 않는다는 점에서 학습과 다르고, 남에게 보이는 결과물을 낸다는 점에서 내부 평가와 다르다.

등급은 넷이다. 허용·조건부·금지·불명이다. 라이선스 갈래마다 한 줄로 정한 규칙을 그대로 적용했다(`judge.py`의 `RULE`).

- BY 계열(CC BY·ODC-By·Apache 2.0)은 셋 다 허용이다. 출처 표시는 재배포할 때의 의무라 이 셋에서는 조건이 되지 않는다고 봤다.
- SA·ND·GPL은 내부 평가와 점수 게시가 허용이고 학습이 조건부다. 이 셋은 변형물을 다시 낼 때의 조건을 다는데, 학습한 모델이 변형물에 드는지는 문장만으로 정해지지 않는다.
- NC와 「비상업 연구용」은 내부 평가와 학습이 금지, 점수 게시가 조건부다. 상업 서비스의 사내 평가는 상업적 이용 안에 든다고 읽었고, 점수 게시는 비상업 연구 발표라는 맥락이 설 때만 남는다.
- 라이선스가 안 적혔거나 약관 원문에 닿지 못한 것은 셋 다 불명이다.

이 규칙은 해석이 아니라 갈래의 이름표를 기계적으로 옮긴 것이다. 그래서 같은 데이터셋에 출처가 둘이면 판정도 둘이 나온다. 그 차이가 이 글이 재려는 것이다.

### 판정 스크립트

`judge.py`는 데이터셋마다 메타데이터 갈래와 원 출처 갈래를 놓고 두 판정을 나란히 찍는다. 근거 문장은 손으로 골랐고, 스크립트가 원 출처 문서를 다시 받아 그 문장이 글자 그대로 들어 있는지를 검산한다(마지막 열). 출처가 둘인 데이터셋(SciFact·언어 판별)은 첫 줄로 한 번만 센다. 끝에는 연 문서마다 크기와 `licen`이 나온 횟수를 찍는다.

```python
import re, html, urllib.request
def text(url):
    t = urllib.request.urlopen(url, timeout=30).read().decode("utf-8", "ignore")
    return html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", t)))
GH, HF = "https://raw.githubusercontent.com/", "https://huggingface.co/datasets/"
SRC = {"BEIR": "https://ar5iv.labs.arxiv.org/html/2104.08663", "allenai": GH + "allenai/scifact/master/LICENSE.md",
       "msmarco": GH + "microsoft/msmarco/master/README.md", "KLUE": GH + "KLUE-benchmark/KLUE/main/README.md",
       "belebele": GH + "facebookresearch/belebele/main/README.md", "XNLI": GH + "facebookresearch/XNLI/main/LICENSE",
       "amazon": HF + "defunct-datasets/amazon_reviews_multi/raw/main/README.md",
       "korquad": HF + "KorQuAD/squad_kor_v1/raw/main/README.md", "fastchat": GH + "lm-sys/FastChat/main/fastchat/llm_judge/README.md"}
# 이용 세 가지: 상업 서비스의 내부 평가 / 점수 공개 게시 / 학습 데이터 — 적힌 라이선스 갈래만 보고 매긴다
RULE = {"BY": "허용 허용 허용", "SA": "허용 허용 조건부", "ND": "허용 허용 조건부", "GPL": "허용 허용 조건부",
        "NC": "금지 조건부 금지", "?": "불명 불명 불명"}
# (데이터셋, HF 메타데이터 갈래, 원 출처 갈래, 출처, 근거 문장)
ROWS = [("scifact", "SA", "NC", "BEIR", "SciFact: Provided under the CC BY-NC 2.0 license."),
        ("scifact", "SA", "BY", "allenai", "are licensed under [ODC-By 1.0]"),
        ("squad_kor_v1", "ND", "ND", "korquad", "[CC BY-ND 2.0 KR]"),
        ("klue", "SA", "SA", "KLUE", "Creative Commons Attribution-ShareAlike 4.0 International License"),
        ("belebele", "SA", "SA", "belebele", "The Belebele dataset is licensed under the license found in the LICENSE_CC-BY-SA4.0 file"),
        ("language-identification", "?", "NC", "amazon", "for non-commercial research usage only"),
        ("language-identification", "?", "NC", "XNLI", "Attribution-NonCommercial 4.0 International"),
        ("stsb", "?", "?", None, None), ("mt_bench_human_judgments", "BY", "?", None, None),
        ("msmarco", "SA", "NC", "msmarco", "intended for non-commercial research purposes only"),
        ("trec-covid", "SA", "?", "BEIR", "TREC-COVID: Provided under the “Dataset License Agreement”."),
        ("nfcorpus/fiqa/quora/climate-fever", "SA", "?", "BEIR", "(NFCorpus, FiQA-2018, Quora, Climate-Fever) do not report the dataset license"),
        ("nq/fever/dbpedia-entity", "SA", "SA", "BEIR", "FEVER, NQ, DBPedia, Signal-1M: All provided under CC BY-SA 3.0 license."),
        ("hotpotqa", "SA", "SA", "BEIR", "HotpotQA: Provided under the CC BY-SA 4.0 license."),
        ("arguana/webis-touche2020", "SA", "BY", "BEIR", "ArguAna, Touché-2020: Provided under CC BY 4.0 license."),
        ("cqadupstack", "SA", "BY", "BEIR", "CQADupStack: Provided under Apache License 2.0 license."),
        ("scidocs", "SA", "GPL", "BEIR", "SCIDOCS: Provided under the GNU General Public License v3.0 license.")]
docs = {k: text(u) for k, u in SRC.items()}
print(f"{'데이터셋':34s} {'출처':8s} {'HF 메타데이터로':16s} {'원 출처로':16s} 근거 문장 확인")
n = changed = 0; seen = set()
for name, hf, orig, src, quote in ROWS:
    ok = "출처 없음" if src is None else ("있음" if quote in docs[src] else "**없음**")
    a, b = RULE[hf], RULE[orig]
    k = 0 if name in seen else len(name.split("/")); seen.add(name)  # 출처가 둘인 데이터셋은 첫 줄로 한 번만 센다
    n += k; changed += k * (a.split()[0] != b.split()[0])
    print(f"{name:34s} {src or '-':8s} {a:16s} {b:16s} {ok}")
print(f"\n데이터셋 {n}개 중 「상업 서비스의 내부 평가」 판정이 HF 메타데이터와 원 출처에서 갈린 것: {changed}개")
for k, u in SRC.items(): print(f"  {k:9s} {len(docs[k]):>7,}자 · 'licen' {len(re.findall('licen', docs[k], re.I)):3d}번  {u}")
```

```text
데이터셋                               출처       HF 메타데이터로        원 출처로            근거 문장 확인
scifact                            BEIR     허용 허용 조건부        금지 조건부 금지        있음
scifact                            allenai  허용 허용 조건부        허용 허용 허용         있음
squad_kor_v1                       korquad  허용 허용 조건부        허용 허용 조건부        있음
klue                               KLUE     허용 허용 조건부        허용 허용 조건부        있음
belebele                           belebele 허용 허용 조건부        허용 허용 조건부        있음
language-identification            amazon   불명 불명 불명         금지 조건부 금지        있음
language-identification            XNLI     불명 불명 불명         금지 조건부 금지        있음
stsb                               -        불명 불명 불명         불명 불명 불명         출처 없음
mt_bench_human_judgments           -        허용 허용 허용         불명 불명 불명         출처 없음
msmarco                            msmarco  허용 허용 조건부        금지 조건부 금지        있음
trec-covid                         BEIR     허용 허용 조건부        불명 불명 불명         있음
nfcorpus/fiqa/quora/climate-fever  BEIR     허용 허용 조건부        불명 불명 불명         있음
nq/fever/dbpedia-entity            BEIR     허용 허용 조건부        허용 허용 조건부        있음
hotpotqa                           BEIR     허용 허용 조건부        허용 허용 조건부        있음
arguana/webis-touche2020           BEIR     허용 허용 조건부        허용 허용 허용         있음
cqadupstack                        BEIR     허용 허용 조건부        허용 허용 허용         있음
scidocs                            BEIR     허용 허용 조건부        허용 허용 조건부        있음

데이터셋 21개 중 「상업 서비스의 내부 평가」 판정이 HF 메타데이터와 원 출처에서 갈린 것: 9개
  BEIR       97,698자 · 'licen'  16번  https://ar5iv.labs.arxiv.org/html/2104.08663
  allenai       535자 · 'licen'   8번  https://raw.githubusercontent.com/allenai/scifact/master/LICENSE.md
  msmarco     3,134자 · 'licen'  13번  https://raw.githubusercontent.com/microsoft/msmarco/master/README.md
  KLUE        7,000자 · 'licen'   3번  https://raw.githubusercontent.com/KLUE-benchmark/KLUE/main/README.md
  belebele   15,176자 · 'licen'  13번  https://raw.githubusercontent.com/facebookresearch/belebele/main/README.md
  XNLI       17,457자 · 'licen' 168번  https://raw.githubusercontent.com/facebookresearch/XNLI/main/LICENSE
  amazon      8,513자 · 'licen'  12번  https://huggingface.co/datasets/defunct-datasets/amazon_reviews_multi/raw/main/README.md
  korquad     5,073자 · 'licen'   5번  https://huggingface.co/datasets/KorQuAD/squad_kor_v1/raw/main/README.md
  fastchat    6,618자 · 'licen'   0번  https://raw.githubusercontent.com/lm-sys/FastChat/main/fastchat/llm_judge/README.md
```

근거 문장 열이 모두 「있음」이거나 「출처 없음」이다. 손으로 옮긴 인용이 원문과 한 글자도 어긋나지 않았다는 뜻이다. 문서 여덟 곳과 FastChat README를 받는 데 1초 남짓 걸렸다.

## 어긋남의 모양

### 한 값으로 덮인 BEIR

갈린 아홉 중 일곱이 BeIR 저장소다. SciFact는 아래 소절에 따로 적는다. MS MARCO는 메타데이터로 보면 내부 평가가 허용인데, 원 출처 README의 「Terms and Conditions」 첫 문장은 「intended for non-commercial research purposes only」다. 부록 E도 「“MIT License” for non-commercial research purposes」로 적었다. MIT라는 말만 떼어 보면 가장 너그러운 라이선스인데 바로 뒤에 목적 제한이 붙어 있다.

TREC-COVID와 원 저자가 라이선스를 안 적은 넷은 메타데이터로는 허용, 원 출처로는 불명이다. 이 다섯은 금지로 바뀐 것이 아니라 근거가 사라진 것이다. 메타데이터의 `cc-by-sa-4.0`은 원 저자가 정한 값이 아니라 옮긴 쪽이 붙인 값이라, 원 저자가 아무 말도 안 한 데이터에 옮긴 쪽이 라이선스를 준 모양이 된다.

반대 방향도 있다. ArguAna·Touché-2020·CQADupStack은 원 출처로 보면 학습까지 허용인데 메타데이터의 SA가 오히려 조건을 하나 더 붙였다. 한 값으로 덮으면 느슨한 쪽과 엄한 쪽이 함께 틀린다.

### SciFact의 세 답

SciFact는 출처마다 답이 다르다. 옮겨 올린 `BeIR/scifact`는 CC BY-SA 4.0, BEIR 부록 E는 CC BY-NC 2.0이다. 원저자가 직접 올린 허깅페이스 저장소 `allenai/scifact`도 메타데이터에 `cc-by-nc-2.0`을 적었다(수집 출력의 마지막 줄). 그런데 지금 원저자의 GitHub `LICENSE.md`는 또 다르다. 주장과 근거 주석(`claims_*.jsonl`)은 CC BY 4.0, 문서 초록(`corpus.jsonl`)은 S2ORC의 일부로 ODC-By 1.0이라고 적었다.

판정으로 옮기면 내부 평가가 허용·금지·허용으로 세 번 뒤집힌다. 부록 E가 적은 NC는 논문을 쓴 시점의 값이고, GitHub의 BY·ODC-By는 그 뒤에 원저자가 바꾼 값으로 읽힌다. 그러면 가장 최근의 원 출처가 가장 너그럽고, 그 중간에 옮겨 올린 저장소가 SA를 붙여 학습을 조건부로 만든 셈이다. 어느 쪽이 맞는지는 이 글이 정하지 않는다. 다만 SciFact처럼 원저자가 문서를 고친 데이터에서는 부록이나 재배포본의 값이 낡을 수 있다는 것은 확인됐다.

이 실험대가 가장 많이 내건 숫자가 SciFact nDCG@10이다. 그 숫자의 근거 데이터가 세 출처에서 세 라이선스를 갖고 있었다는 것을, 실험대를 세운 지 넉 달 반 만에 처음 적는다.

### 원 출처 쪽 공백

나머지 셋은 BEIR 밖이다. 언어 판별에 쓴 `papluca/language-identification`은 메타데이터가 비어 불명인데, 카드의 `source_datasets`가 가리키는 원천 셋 중 둘이 비상업이다. Amazon 다국어 리뷰 말뭉치의 카드는 「non-commercial research usage only」라 적었고, XNLI의 `LICENSE` 첫 줄은 「Attribution-NonCommercial 4.0 International」이다. 재배포본이 빈칸으로 둔 자리에 원천의 금지가 숨어 있었다.

`lmsys/mt_bench_human_judgments`는 거꾸로다. 메타데이터는 `cc-by-4.0`인데, 그 데이터를 소개하는 FastChat의 `llm_judge` README에는 `licen`이 한 번도 안 나온다. 원 출처 쪽 문장이 없어서 불명으로 내려간 것이고, 메타데이터가 틀렸다는 증거는 아니다. `sentence-transformers/stsb`는 메타데이터도 원 출처도 비었다. STS 벤치마크의 원래 위키(ixa2.si.ehu.eus)는 이 컨테이너에서 연결되지 않았다.

어긋나지 않은 쪽도 적어 둔다. KLUE는 메타데이터와 GitHub README가 같은 CC BY-SA 4.0이고, Belebele도 HF와 GitHub가 CC BY-SA 4.0으로 같다. 다만 Belebele README는 학습 세트가 다른 라이선스이고 대부분 CC-BY-NC라고 따로 적었다. 우리가 [교차 언어 검색](/articles/lab-cross-lingual-retrieval)에서 쓴 것은 test 분할이라 그 문장에 걸리지 않는다.

## 결정 규칙

### 꺾이는 지점

갈림은 메타데이터를 믿느냐에서 난다. 메타데이터만 보면 21개 중 불명이 둘이고 금지가 하나도 없다. 원 출처까지 가면 금지가 셋(SciFact의 부록 판정·MS MARCO·언어 판별), 불명이 일곱으로 늘어난다. 「상업 서비스의 내부 평가」 판정이 갈린 것이 9개, 43%다. 데이터셋 둘 중 하나 가까이는 메타데이터 한 줄로 결정하면 판정이 바뀐다.

갈림이 몰린 자리도 분명하다. 남이 만든 데이터를 모으거나 형식을 바꿔 다시 올린 저장소(BeIR 묶음, `papluca`)에서 아홉 중 여덟이 나왔다. 원저자가 직접 올린 저장소(KLUE·Belebele)는 원 출처와 같았다. 재배포본의 메타데이터는 원 출처 약관의 사본이 아니라 재배포한 사람의 기입값이다.

### 판별표

| 상황 | 할 일 | 근거 |
| --- | --- | --- |
| 재배포 저장소(`BeIR/*` 꼴)다 | 메타데이터를 버리고 원 논문·원 저장소의 문장을 찾는다 | BeIR 열넷 중 원 출처와 같은 값은 하나 |
| 카드 본문이 비어 있다 | `source_datasets`를 따라 원천마다 라이선스를 본다 | 언어 판별 데이터의 원천 셋 중 둘이 비상업 |
| 메타데이터와 본문이 다르다 | 둘을 다 적고 원 출처로 가린다 | KorQuAD의 4.0과 2.0 KR |
| 원 출처가 여럿이다 | 가장 최근 문서를 기준으로 하되 날짜를 함께 적는다 | SciFact의 NC 2.0과 BY·ODC-By |
| 원 출처에 문장이 없다 | 불명으로 두고 점수만 내부에서 쓴다 | 부록 E가 밝힌 넷, FastChat README |
| 점수를 밖에 내건다 | 판정이 금지·불명인 데이터는 표에서 빼거나 근거를 단다 | 이 글의 세 이용 구분 |

이 표의 첫 줄이 가장 값이 싸고 가장 많이 걸린다. 원 출처를 여는 데는 파일 한두 개, 1초 남짓이 든다. 그 1초가 21개 중 9개의 판정을 바꿨다.

## 한계

### 대조의 성격

이 글은 법률 판단이 아니라 적힌 문장의 대조다. 허용·조건부·금지·불명은 라이선스 갈래의 이름표를 한 줄 규칙으로 옮긴 것이고, 학습한 모델이 SA·ND의 변형물에 드는지, 사내 평가가 NC의 「상업적 이용」에 드는지 같은 물음은 문장만으로 답이 정해지지 않는다. 그래서 규칙을 스크립트에 그대로 적어 두었다. 규칙을 바꾸면 판정 열이 바로 다시 나온다.

근거 문장도 손으로 골랐다. 스크립트가 검산하는 것은 그 문장이 원문에 글자 그대로 있는지뿐이고, 같은 문서의 다른 문장이 그 뜻을 뒤집는지는 보지 않는다. Belebele의 학습 세트 문장처럼 데이터의 일부에만 걸리는 조건을 일일이 따라가지도 못했다.

### 닿지 못한 출처

원 출처 가운데 셋은 열지 못했다. KorQuAD 누리집, MS MARCO 누리집(`microsoft.github.io`), STS 벤치마크 위키다. MS MARCO는 GitHub의 `microsoft/msmarco` README가 같은 약관 문장을 싣고 있어 그것으로 대신했다. TREC-COVID의 「Dataset License Agreement」는 이름만 확인했고 원문을 열지 않아 불명으로 두었다.

시점도 한계다. 위 출력은 2026-12-22에 받은 리비전의 값이고, SciFact처럼 원저자가 라이선스 문서를 고치면 같은 스크립트가 다른 판정을 낸다. 리비전 앞 여덟 자를 출력에 남겨 둔 것이 그 때문이다. 표본도 이 실험대가 쓴 것과 BEIR로 정했다. 한국어 평가 데이터 전반이나 MTEB의 다른 과제로 넓히면 비율이 달라질 수 있다.

### 측정 환경

| 항목 | 값 |
| --- | --- |
| 측정 날짜 | 2026-12-22 (KST) |
| OS | Ubuntu 24.04.5 LTS (리눅스 컨테이너, x86_64) |
| CPU | Intel Xeon @ 2.10GHz, 4코어 |
| Python | 3.13.18 |
| 패키지 | `huggingface_hub` 2.8.0, 나머지는 표준 라이브러리 |
| 실행 시간 | `licenses.py` 5초, `judge.py` 1초 남짓 (네트워크 포함) |
| 표본 | 실험대가 부른 저장소 8 · BEIR 나머지 18(그중 HF에 없는 넷) |

발행 전에 가상환경을 새로 만들어 위 pip 줄을 그대로 깔고 두 스크립트를 다시 돌렸다. 위에 실은 출력이 그 재실행의 출력이다. 자기검사 전에 고친 것이 셋이다. 첫 판의 `judge.py`는 출처가 둘인 언어 판별 데이터를 두 번 세어 「22개 중 10개」를 냈다. 부록 E를 자르는 기준을 목차에 먼저 나오는 「Appendix F」로 잡아 빈 목록이 나왔다. 그리고 FastChat README에 라이선스 문장이 없다는 것을 출력으로 보이려고 그 문서를 검산 목록에 더했다.

---

읽어주셔서 감사합니다. 😊

**지난 글:** [재순위 API와 CPU 자체 호스팅의 손익분기 — 처리량이 아니라 월 질의 수가 갈랐고, 요청당 요금이면 월 5만~13만 건이 경계였다](/articles/cost-rerank-api-vs-cpu)

**다음 글:** [메시지마다 붙는 보이지 않는 토큰: 채팅 템플릿의 고정 비용 — 메시지당 1.5~7토큰은 작았고, 크게 문 것은 템플릿이 몰래 넣는 시스템 프롬프트였다](/articles/cost-chat-template-overhead)
