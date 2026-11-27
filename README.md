# 영주 아바타 월드

경북 영주의 학교·관공서 위치(방향은 실제, 거리는 압축)를 바탕으로 만든 텅 빈 섬 위에서
아바타를 키우고, 메모를 남기고, 다른 사람과 함께 돌아다니는 웹 게임입니다.

## 구조

| 파일 | 역할 |
|---|---|
| `index.html`, `css/style.css` | 화면 틀 |
| `js/main.js` | 시작 흐름, 입력, 행동 메뉴, 메모, 게임 루프 |
| `js/render.js` | 캔버스 그리기 (섬, 건물, 메모, 아바타) |
| `js/stats.js` | 방치 성장 스탯과 행동(운동·공부·달리기·잠) |
| `js/net-firebase.js` | 온라인 모드: Firebase 익명 로그인 + Realtime Database |
| `js/net-local.js` | 혼자 모드: Firebase 설정이 없을 때 (같은 브라우저 탭끼리만 보임) |
| `js/config.js` | Firebase 웹 설정값 |
| `js/world-data.js` | 지도 데이터 (`tools/build_world.py` 로 생성) |
| `fonts/` | 갈무리11 픽셀 글꼴 (SIL OFL 1.1, 상업적 사용 가능) |
| `database.rules.json` | Realtime Database 보안 규칙 |

## Firebase 연결

1. Firebase 콘솔에서 Authentication → 익명 로그인 켜기
2. Realtime Database 만들기
3. `js/config.js` 의 `firebaseConfig` 에 웹 앱 설정값 붙여 넣기
4. Realtime Database → 규칙 탭에 `database.rules.json` 내용 붙여 넣고 게시

## 데이터 구조

- `users/{uid}`: 닉네임, 출생년, 성장 기록 (본인만 읽고 씀)
- `players/{uid}`: 지금 접속 중인 아바타. 클릭한 순간의 출발점·목적지·시각·속도만 저장하고, 다른 화면에서 걷는 모습을 계산해요. 접속이 끊기면 자동 삭제
- `memos/{id}`: 땅에 붙인 메모 (모두가 보고, 쓴 사람만 삭제)

## 데이터 출처

- 학교 위치: 학교알리미 공공데이터 (출시 전 공공데이터포털 '전국초중등학교위치표준데이터' 원본으로 교체 권장)
- 관공서 위치: 행정안전부 민방위대피시설 공공데이터
- 시 경계: 통계청 SGIS 행정동 경계 (공공누리 제1유형), [vuski/admdongkor](https://github.com/vuski/admdongkor) 가공본 (CC BY 4.0)

## 로컬에서 실행

```
python3 -m http.server 8000
```
후 http://localhost:8000 접속.
