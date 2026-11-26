// Firebase 웹 앱 설정. Firebase 콘솔 → 프로젝트 설정 → 내 앱 → firebaseConfig 를 그대로 붙여 넣으세요.
// null 이면 "혼자 모드"로 동작합니다 (같은 브라우저의 다른 탭끼리만 서로 보임).
// 이 값들은 웹에 공개되는 값이라 저장소에 올려도 됩니다. 보안은 database.rules.json 규칙이 담당합니다.
export const firebaseConfig = null;

// 테스트용: 로컬 Firebase 에뮬레이터에 붙을 때만 사용 (예: { host: '127.0.0.1', port: 9000 })
export const emulator = null;
