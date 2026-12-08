---
title: "SQL 트레이스와 응답 시간 분석"
description: "SQLP 3과목의 여섯째 자리입니다. SQL 트레이스와 10046 이벤트로 수집하고 TKPROF 리포트의 call·cpu·elapsed·disk·query·current·rows를 읽으며, 응답 시간을 서비스 시간과 대기 시간으로 가르고 대기 이벤트·v$ 뷰·AWR·ASH를 다룹니다."
kind: "개념"
pubDate: "2026-12-08"
---

앞의 두 노트는 실행계획을 들여다봤습니다. 계획은 SQL 하나가 「어떤 경로로」 데이터를 읽는지를 보여 주지만, 그 SQL이 몇 번 파싱되었는지, 클라이언트와 몇 번 오갔는지, 시간이 CPU에서 쓰였는지 디스크를 기다리며 쓰였는지는 보여 주지 않습니다. 그 빈자리를 채우는 것이 **SQL 트레이스**, 곧 세션이 수행한 SQL마다 호출 단위의 수행 통계와 대기 내역을 파일로 남기는 기능입니다.

## 트레이스 수집

### SQL_TRACE와 10046 이벤트

가장 단순한 수집은 세션에서 트레이스를 켜고 SQL을 돌린 뒤 끄는 것입니다.

```sql
ALTER SESSION SET TRACEFILE_IDENTIFIER = 'tune01';
ALTER SESSION SET SQL_TRACE = TRUE;
-- 분석할 SQL 실행
ALTER SESSION SET SQL_TRACE = FALSE;
```

`TRACEFILE_IDENTIFIER`는 트레이스 파일 이름에 꼬리표를 붙여 서버의 트레이스 디렉터리에서 찾기 쉽게 합니다. `SQL_TRACE = TRUE`는 호출 통계만 남깁니다. 바인드 변수 값과 대기 이벤트까지 남기려면 **10046 이벤트**를 수준과 함께 켭니다. 10046은 SQL 트레이스의 내부 이벤트 번호이고, 수준이 무엇을 더 남길지를 정합니다.

| 수준 | 남기는 것 |
| --- | --- |
| 1 | 기본 호출 통계(`SQL_TRACE = TRUE`와 같다) |
| 4 | 기본 + 바인드 변수 값 |
| 8 | 기본 + 대기 이벤트 |
| 12 | 기본 + 바인드 + 대기 이벤트 |

```sql
ALTER SESSION SET EVENTS '10046 trace name context forever, level 12';
-- 분석할 SQL 실행
ALTER SESSION SET EVENTS '10046 trace name context off';
```

### 다른 세션 추적

운영 중인 다른 세션은 `DBMS_MONITOR` 패키지로 켭니다. `SESSION_TRACE_ENABLE`에 SID·시리얼 번호와 `waits => TRUE, binds => TRUE`를 주면 수준 12와 같은 내용을 남깁니다. 서비스·모듈·액션 단위로 켜는 `SERV_MOD_ACT_TRACE_ENABLE`도 있어, 커넥션 풀처럼 요청마다 세션이 바뀌는 환경에서도 한 업무 화면의 SQL만 골라 모을 수 있습니다.

## TKPROF 리포트

### 리포트 만들기

트레이스 원본은 사람이 읽기 어려운 줄의 나열입니다. **TKPROF**는 그 파일을 SQL별로 묶어 호출 통계 표로 정리하는 유틸리티입니다.

```bash
tkprof ORCL_ora_12345_tune01.trc report.prf sys=no sort=exeela,fchela
```

`sys=no`는 SYS 사용자가 내부적으로 수행한 재귀 SQL을 빼고, `sort`는 실행·패치 경과 시간이 큰 SQL부터 늘어놓게 합니다. 같은 트레이스를 여러 번 다른 정렬로 뽑아 볼 수 있습니다.

### 표의 칼럼

리포트의 SQL마다 이런 표가 섭니다.

```text
call     count       cpu    elapsed       disk      query    current        rows
------- ------  -------- ---------- ---------- ---------- ----------  ----------
Parse        1      0.01       0.01          0          0          0           0
Execute      1      0.00       0.00          0          0          0           0
Fetch      201      0.84       3.10       1520      24860          0       20000
------- ------  -------- ---------- ---------- ---------- ----------  ----------
total      203      0.85       3.11       1520      24860          0       20000

Misses in library cache during parse: 1
```

| 칼럼 | 뜻 |
| --- | --- |
| call | 호출 단계(Parse·Execute·Fetch)와 합계 |
| count | 그 단계의 호출 횟수 |
| cpu | CPU 사용 시간(초) |
| elapsed | 경과 시간(초) |
| disk | 디스크에서 읽은 블록 수(물리적 I/O) |
| query | Consistent 모드로 읽은 블록 수 |
| current | Current 모드로 읽은 블록 수 |
| rows | 그 단계에서 처리한 행 수 |

query와 current를 더한 것이 논리적 I/O입니다. **Consistent 모드**는 쿼리가 시작된 시점의 일관된 버전으로 블록을 읽는 방식이고, **Current 모드**는 지금 이 순간의 최신 버전을 읽는 방식으로 주로 DML이 변경할 블록을 찾을 때 씁니다. 그래서 SELECT는 current가 거의 0이고 UPDATE·DELETE에서 커집니다. `Misses in library cache during parse`가 1이면 그 파싱이 하드 파싱이었다는 뜻입니다.

## 세 호출 단계

### Parse·Execute·Fetch

SQL 한 번의 수행은 세 호출로 나뉩니다. **Parse**는 SQL을 해석하고 실행계획을 얻는 단계, **Execute**는 실행하는 단계, **Fetch**는 결과 행을 클라이언트로 가져오는 단계입니다. SELECT는 실제 읽기 대부분이 Fetch에서 일어나 rows가 Fetch 줄에 찍히고, INSERT·UPDATE·DELETE는 Fetch 없이 Execute에서 일을 끝내 rows가 Execute 줄에 찍힙니다.

### 호출 횟수가 말하는 것

위 표에서 Fetch가 201번에 20,000행이므로 한 번에 평균 100행 가까이 가져왔습니다. 클라이언트의 Array Size가 작으면 같은 행 수에 Fetch 호출이 몇 배로 늘고, 호출마다 네트워크 왕복이 붙습니다. Parse count가 Execute count와 같다면 실행할 때마다 다시 파싱했다는 뜻이고, 그중 하드 파싱이 많으면 바인드 변수를 안 쓴 리터럴 SQL을 의심합니다. 실행계획에는 이런 호출 횟수가 한 줄도 나오지 않습니다.

## 응답 시간 분석

### 서비스 시간과 대기 시간

**응답 시간 분석**은 SQL이 쓴 시간을 일한 시간과 기다린 시간으로 가르는 방법입니다.

$$
\text{응답 시간} = \text{서비스 시간} + \text{대기 시간}
$$

서비스 시간은 CPU를 쓰며 실제로 일한 시간이고, 대기 시간은 디스크 I/O·락·래치·네트워크처럼 무언가를 기다린 시간입니다. TKPROF에서는 elapsed가 응답 시간, cpu가 서비스 시간에 해당하므로 그 차이가 대기 시간의 근사치입니다. 위 표는 $$3.11 - 0.85 = 2.26$$ 초를 기다렸고, disk가 1,520이니 디스크 읽기를 먼저 의심합니다. 수준 8 이상으로 수집했다면 리포트 아래에 대기 이벤트별 합계가 붙어 짐작이 아니라 숫자로 확인됩니다.

### 대기 이벤트

| 대기 이벤트 | 뜻 | 흔히 따라오는 오퍼레이션 |
| --- | --- | --- |
| db file sequential read | 블록 하나를 읽는 Single Block I/O 대기 | 인덱스 스캔, ROWID로 테이블 액세스 |
| db file scattered read | 여러 블록을 한 번에 읽는 Multiblock I/O 대기 | 테이블 전체 스캔, 인덱스 빠른 전체 스캔 |
| latch: cache buffers chains | 버퍼 캐시의 같은 해시 체인을 여러 세션이 다툼 | 같은 블록을 집중해서 읽는 논리적 I/O |
| latch: shared pool | 공유 풀 메모리 할당 다툼 | 잦은 하드 파싱 |
| log file sync | 커밋 시 리두 로그가 디스크에 쓰이기를 기다림 | 너무 잦은 커밋 |

**래치**는 공유 메모리 구조를 아주 짧게 보호하는 잠금 장치로, 트랜잭션이 걸고 오래 쥐는 락과는 다른 것입니다. 이름이 sequential인데 단일 블록이고 scattered인데 다중 블록이라 헷갈리기 쉬운데, scattered는 여러 블록을 버퍼 캐시의 흩어진 자리에 나눠 담는다는 뜻으로 기억하면 갈립니다.

## 성능 뷰와 저장소

### v$ 성능 뷰

트레이스가 SQL 하나를 깊이 보는 도구라면, **동적 성능 뷰**(v$ 뷰)는 인스턴스와 세션의 누적 상태를 넓게 보는 창입니다.

| 뷰 | 보이는 것 |
| --- | --- |
| `V$SYSSTAT` / `V$SESSTAT` | 인스턴스·세션의 누적 통계(논리적 읽기, 파싱 횟수 등) |
| `V$SYSTEM_EVENT` / `V$SESSION_EVENT` | 인스턴스·세션의 대기 이벤트 누계 |
| `V$SESSION_WAIT` | 세션이 지금 이 순간 기다리는 이벤트 |
| `V$SQL` / `V$SQLAREA` | 공유 풀에 있는 SQL별 수행 통계 |

누적값이라 두 시점의 값을 떠서 차이를 봐야 그 구간에 일어난 일이 보입니다.

### AWR과 ASH

**AWR**(Automatic Workload Repository)은 그 두 시점 뜨기를 자동으로 하는 저장소입니다. 정해진 주기마다 v$ 뷰의 누적값을 스냅샷으로 저장하고, 두 스냅샷 사이의 차이를 리포트로 뽑습니다(`awrrpt.sql`). 기본 주기는 1시간, 보관 기간은 8일입니다. **ASH**(Active Session History)는 활성 세션의 상태를 1초마다 표본으로 떠서 메모리의 `V$ACTIVE_SESSION_HISTORY`에 두고, 그 일부를 AWR로 넘겨 `DBA_HIST_ACTIVE_SESS_HISTORY`에 남깁니다. AWR이 구간 합계를 보여 준다면 ASH는 특정 시각에 어느 세션이 어떤 SQL로 무엇을 기다렸는지를 짚게 해 줍니다.

### 트레이스가 필요한 자리

실행계획만으로 안 풀리고 트레이스를 봐야 하는 상황은 이렇습니다.

- 계획은 그럴듯한데 느리다 — 시간이 대기에서 쓰이는지 CPU에서 쓰이는지를 갈라야 한다.
- PL/SQL이나 애플리케이션이 같은 SQL을 수천 번 호출한다 — 한 번의 계획은 좋아도 호출 횟수가 문제다.
- 파싱 부하나 Fetch 호출 수가 의심된다 — 계획에는 호출 횟수가 없다.
- 바인드 값에 따라 성능이 갈린다 — 수준 4 이상 트레이스가 실제 값을 보여 준다.

SQLP 3과목 「SQL 고급활용 및 튜닝」은 TKPROF 표를 주고 하드 파싱 여부, 한 번의 Fetch에 가져온 행 수, 대기 시간의 몫 같은 것을 읽어 내게 하는 꼴로 물을 수 있습니다. 칼럼마다 단위가 블록인지 행인지 초인지를 먼저 가르면 계산이 흔들리지 않습니다.

## 연습 문제

1. TKPROF의 total 줄이 cpu 1.20, elapsed 5.00, disk 3,000, query 40,000, current 500이다. 대기 시간의 근사치와 논리적 I/O 블록 수로 옳은 것은?\
   ① 3.80초, 40,500블록\
   ② 6.20초, 43,500블록\
   ③ 3.80초, 43,500블록\
   ④ 1.20초, 40,000블록

   답. ①. 대기는 $$5.00 - 1.20 = 3.80$$ 초이고, 논리적 I/O는 $$40{,}000 + 500 = 40{,}500$$ 블록입니다. disk는 그중 디스크에서 올린 수라 더하지 않습니다.

2. SELECT 문의 Fetch count가 51, rows가 5,000이다. 한 번의 Fetch에 가져온 평균 행 수에 가장 가까운 것은?\
   ① 51\
   ② 98\
   ③ 255\
   ④ 5,000

   답. ②. $$5{,}000 / 51 \approx 98$$ 행입니다.

3. 10046 이벤트에서 바인드 변수 값과 대기 이벤트를 모두 남기는 수준은?\
   ① 1\
   ② 4\
   ③ 8\
   ④ 12

   답. ④. 4가 바인드, 8이 대기이고 12가 둘 다입니다.

4. 테이블 전체 스캔이 많은 SQL에서 주로 보이는 대기 이벤트는?\
   ① db file sequential read\
   ② db file scattered read\
   ③ log file sync\
   ④ latch: shared pool

   답. ②. 전체 스캔은 Multiblock I/O라 scattered read로 기다립니다. sequential read는 단일 블록 읽기입니다.

5. TKPROF 표에서 UPDATE 문을 읽은 설명으로 옳은 것은?\
   ① 처리한 행 수가 Fetch 줄의 rows에 찍힌다\
   ② 처리한 행 수가 Execute 줄의 rows에 찍히고 current가 커진다\
   ③ query가 늘 0이다\
   ④ Parse count가 1이면 하드 파싱이 일어났다는 뜻이다

   답. ②. DML은 Execute에서 일을 끝내고, 변경할 블록을 Current 모드로 읽습니다. 하드 파싱 여부는 Parse count가 아니라 `Misses in library cache during parse`가 알려 줍니다.

6. 특정 시각에 어느 세션이 어떤 SQL로 무엇을 기다렸는지를 1초 단위 표본으로 보여 주는 것은?\
   ① `V$SYSSTAT`\
   ② AWR 스냅샷 리포트\
   ③ `V$ACTIVE_SESSION_HISTORY`\
   ④ `PLAN_TABLE`

   답. ③. ASH가 활성 세션을 표본으로 뜹니다. AWR 리포트는 두 스냅샷 사이의 합계라 시각별 세션 상태는 안 보입니다.
