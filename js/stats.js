// 방치 성장 스탯과 행동.
// 행동(action)을 고르면 매초 어떤 능력치가 오를지가 바뀝니다. 나중에 건설·자원 시스템을 붙일 자리.

export const ACTIONS = {
  rest:     { label: '쉬기',   doing: '쉬는 중',      perSec: { xp: 1 } },
  exercise: { label: '운동',   doing: '운동하는 중',  perSec: { xp: 1, hp: 0.25 } },
  study:    { label: '공부',   doing: '공부하는 중',  perSec: { xp: 2.2 } },
  run:      { label: '달리기', doing: '달리는 중',    perSec: { xp: 1, speed: 0.002 } },
  sleep:    { label: '잠',     doing: '자는 중',      perSec: { xp: 0.6, hp: 0.1 } },
};

export const need = lv => Math.round(20 * lv ** 1.5);

export function newStats() {
  return { lv: 1, xp: 0, hp: 100, speed: 1, act: 'rest', last: Date.now() };
}

// sec 초 만큼 성장. 레벨업 횟수 반환
export function grow(S, sec) {
  const g = (ACTIONS[S.act] || ACTIONS.rest).perSec;
  S.xp += (g.xp || 0) * sec;
  S.hp = +(S.hp + (g.hp || 0) * sec).toFixed(2);
  S.speed = +(S.speed + (g.speed || 0) * sec).toFixed(4);
  let ups = 0;
  while (S.xp >= need(S.lv)) { S.xp -= need(S.lv); S.lv++; S.hp += 10; S.speed = +(S.speed + 0.02).toFixed(4); ups++; }
  S.last = Date.now();
  return ups;
}

// 자리 비운 시간 보상 (최대 8시간, 잠 상태면 그대로, 아니면 70%)
export function offlineGain(S) {
  const away = Math.min(8 * 3600, (Date.now() - (S.last || Date.now())) / 1000);
  if (away < 30) return null;
  const before = S.lv;
  grow(S, away * (S.act === 'sleep' ? 1 : 0.7));
  return { minutes: Math.round(away / 60), levels: S.lv - before };
}
