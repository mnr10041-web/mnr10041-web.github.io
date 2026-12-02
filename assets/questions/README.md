# 문제 은행 — 학년·과목당 2,000제

2022 개정 교육과정 기준으로 만든 학습 문제 은행입니다. 학습앱(`study.html`)과 게임앱(`game.html`)이
같은 파일을 나눠 쓰고, 같은 14일 출제 기록(`jaemin_shared_quiz_history_v1`)을 공유합니다.

## 구성
- 12개 학년(초1~고3) × 5개 과목(국어·수학·영어·사회·과학) = **60개 파일, 각 2,000문항(총 120,000문항)**
- 파일 이름: `{학년}_{과목}.json` (예: `e4_math.json`, `h1_soc.json`)
- `index.json`: 파일 목록·문항 수·바이트·SHA-256 앞 12자리

## 문항 형식
```json
{
  "v": 1, "grade": "e4", "gradeName": "초등학교 4학년",
  "subject": "math", "subjectName": "수학",
  "curriculum": "2022 개정 교육과정", "count": 2000,
  "levels": {"basic": 700, "normal": 700, "advanced": 600},
  "units": [{"id": "e4-math-u1", "name": "큰 수"}],
  "q": [
    {"id": "e4-math-0001", "t": "mc", "lv": "basic", "u": 0,
     "s": "발문", "p": "자료 지문(선택)", "o": ["보기1","보기2","보기3","보기4"],
     "a": 2, "w": "해설", "k": ["유형"]},
    {"id": "e4-math-0002", "t": "sa", "lv": "normal", "u": 3,
     "s": "발문", "a": "정답", "ac": ["함께 인정하는 답"], "w": "해설"}
  ]
}
```
- `t`: `mc`(객관식 4지선다) / `sa`(주관식)
- `lv`: `basic` / `normal` / `advanced`
- `u`: `units` 배열의 인덱스
- `id`: 전 은행에서 고유 (예: `e4-math-0001`)

## 출처와 라이선스
- 국어 어휘의 뜻풀이·예문: 국립국어원 **한국어기초사전**(CC BY-SA 2.0 KR)을 가공한
  `basickorean/basickorean-vocab` 데이터를 사용했습니다.
- 영어 어휘의 영-한 짝: 같은 한국어기초사전의 영어 대역, 그리고 `jhseo1211/open-english-korean-dict`
  (CC BY-SA 4.0)와 `iryna-dolid/tano-word-list`(CC BY-SA 4.0)를 참고했습니다.
- 수학·사회·과학 문항과 속담·사자성어·문법·회화·독해 자료는 이 프로젝트에서 새로 작성했습니다.
- 위 CC BY-SA 자료에서 파생된 문제 은행은 **CC BY-SA 2.0 KR** 조건을 따릅니다.
