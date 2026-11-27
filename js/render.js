// 캔버스 그리기 (픽셀 2D 스타일).
// 그림은 작은 캔버스(lo)에 P배 작게 그린 뒤, 계단 모양 그대로 확대해서 도트 느낌을 냅니다.
// 글자(이름표)는 확대한 다음 큰 캔버스에 픽셀 글꼴(갈무리)로 따로 씁니다.
import { WORLD } from './world-data.js';
import { ACTIONS } from './stats.js';

const FONT = 'Galmuri11, monospace';
const INK = '#2b2433';

// ---------- 도트 그림(스프라이트) ----------
// 글자 하나 = 도트 하나. '.' 은 투명.
const SPR = {
  building: [
    '......kkkkkk......',
    '....kkrrrrrrkk....',
    '..kkrrrrrrrrrrkk..',
    'kkrrrrrrrrrrrrrrkk',
    'kRRRRRRRRRRRRRRRRk',
    'kkkkkkkkkkkkkkkkkk',
    'kwwwwwwwwwwwwwwwwk',
    'kwbbwbbwwwwbbwbbwk',
    'kwBBwBBwwwwBBwBBwk',
    'kwwwwwwwwwwwwwwwwk',
    'kwbbwbbkkkkbbwbbwk',
    'kwBBwBBkddkBBwBBwk',
    'kWWWWWWkddkWWWWWWk',
    'kkkkkkkkkkkkkkkkkk',
  ],
  mini: ['.krk.', 'krrrk', 'kwwwk', 'kwdwk', 'kkkkk'],
  tree: [
    '....kkkk....',
    '..kkgggGkk..',
    '.kggggggGGk.',
    '.kgLggggggk.',
    'kgLLggggGggk',
    'kggggggggGgk',
    'kgggggGggggk',
    '.kgggggggGk.',
    '..kkggggkk..',
    '....kttk....',
    '....kttk....',
    '....kttk....',
    '...kkkkkk...',
  ],
  memo: ['kkkkkkk', 'kyyyyyk', 'kyllyyk', 'kyyyyyk', 'kyllllk', 'kyyyyyk', 'kkkkkkk', '...k...', '...k...'],
  flag: ['k', 'kfff', 'kfff', 'k', 'k', 'k'],
  avatar: [
    '..kkkk..',
    '.khhhhk.',
    'khhhhhhk',
    'khsssesk',
    'kssssssk',
    '.kssssk.',
    '.kcccck.',
    'kcccccck',
    'kcccccck',
    '.kpkkpk.',
    '.kk..kk.',
  ],
  avatarStep: ['..kppk..', '..kkkk..'],
  zzz: ['kkkk', '..k.', '.k..', 'kkkk'],
  book: ['kkkkkk', 'kwwkwk', 'kwwkwk', 'kkkkkk'],
  dumbbell: ['kk....kk', 'kkkkkkkk', 'kk....kk'],
};
const PAL = { k: INK, w: '#fff3d6', W: '#e8d5ae', b: '#7ec8f0', B: '#4a8fc4', d: '#7a5236', g: '#5fae4e', G: '#3f8a3c', L: '#8fd46a', t: '#8a5a36', y: '#ffd84a', l: '#8a6d1e', f: '#e04b4b', h: '#4a3326', s: '#ffd3a8', e: INK, p: '#3e4a7a' };
const ROOF = { hall: ['#3f6fd8', '#2c50a8'], office: ['#5b8de6', '#3f6cc0'], elem: ['#f6b93b', '#cf8f1f'], mid: ['#5fbf73', '#3f9654'], high: ['#4aa3c8', '#2f7ea3'] };
const short = n => n.replace('초등학교', '초').replace('여자중학교', '여중').replace('여자고등학교', '여고').replace('중학교', '중').replace('고등학교', '고');
export const shirt = birth => `hsl(${(birth * 47) % 360} 62% 56%)`; // 같은 출생년 = 같은 옷 색

// g: 그릴 ctx, rows: 스프라이트, x,y: 왼쪽 위(도트 좌표), s: 배율, pal: 덧칠할 색, flip: 좌우 뒤집기
function sprite(g, rows, x, y, s, pal = {}, flip = false) {
  x = Math.round(x); y = Math.round(y);
  const w = Math.max(...rows.map(r => r.length));
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    g.fillStyle = pal[ch] || PAL[ch] || ch; const ii = flip ? w - 1 - i : i;
    g.fillRect(x + ii * s, y + j * s, s, s);
  }));
}
const sprW = rows => Math.max(...rows.map(r => r.length));

// 반복 무늬 타일 (잔디, 물, 흙)
function tile(draw) { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); draw(g); return c; }
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const GRASS = tile(g => {
  g.fillStyle = '#8fd16a'; g.fillRect(0, 0, 16, 16);
  for (let i = 0; i < 26; i++) { g.fillStyle = rnd() < .6 ? '#7fc25c' : '#a3df7b'; g.fillRect(rnd() * 16 | 0, rnd() * 16 | 0, 1, 1); }
  g.fillStyle = '#6fb34f'; g.fillRect(3, 5, 1, 2); g.fillRect(4, 4, 1, 2); g.fillRect(11, 12, 1, 2); g.fillRect(12, 11, 1, 2);
});
const FLOWERS = tile(g => { g.fillStyle = '#ffffff'; g.fillRect(8, 2, 1, 1); g.fillStyle = '#ffd84a'; g.fillRect(1, 10, 1, 1); });
const WATER = tile(g => { g.fillStyle = '#4aa3df'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#7cc4ef'; g.fillRect(2, 4, 4, 1); g.fillRect(10, 11, 4, 1); g.fillStyle = '#3d8fca'; g.fillRect(6, 8, 3, 1); });
const CLIFF = tile(g => { g.fillStyle = '#b07f4f'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#946642'; for (let y = 2; y < 16; y += 5) g.fillRect(0, y, 16, 1); g.fillStyle = '#c99764'; g.fillRect(4, 0, 2, 1); g.fillRect(12, 7, 2, 1); });
const DIRT = tile(g => { g.fillStyle = '#e2c08b'; g.fillRect(0, 0, 16, 16); for (let i = 0; i < 18; i++) { g.fillStyle = rnd() < .5 ? '#d4ae76' : '#ecd2a4'; g.fillRect(rnd() * 16 | 0, rnd() * 16 | 0, 1, 1); } });

export function createRenderer(cv, cam) {
  const ctx = cv.getContext('2d');
  const lo = document.createElement('canvas'), g = lo.getContext('2d');
  let W = 0, H = 0, dpr = 1, LW = 0, LH = 0;
  let scene = null; // null = 바깥 지도, { mark } = 학교 안 (800x600 가상 좌표)
  const SW = 800, SH = 600;
  const K = () => Math.min(W / SW, H / SH);
  // 흔들림 방지: 모든 좌표를 "도트 격자"에 맞춰 같은 방식으로 반올림합니다.
  // 카메라 위치도 도트 단위로 한 번만 반올림해서, 건물·땅·아바타·글자가 서로 어긋나지 않게 해요.
  let P = 3, D = 6; // P: 도트 1칸의 CSS 픽셀 크기, D: 도트 1칸의 실제 화면 픽셀 수(항상 정수)
  const toLo = (x, y) => {
    if (scene) { const k = K() / P; return [Math.round((x - SW / 2) * k) + (LW >> 1), Math.round((y - SH / 2) * k) + (LH >> 1)]; }
    const k = cam.z / P;
    return [Math.round(x * k) - Math.round(cam.x * k) + (LW >> 1), Math.round(y * k) - Math.round(cam.y * k) + (LH >> 1)];
  };
  const toScr = (x, y) => { const [a, b] = toLo(x, y); return [a * P, b * P]; };
  const toWld = (sx, sy) => scene ? [(sx / P - (LW >> 1)) * P / K() + SW / 2, (sy / P - (LH >> 1)) * P / K() + SH / 2] : [(sx / P - (LW >> 1)) * P / cam.z + cam.x, (sy / P - (LH >> 1)) * P / cam.z + cam.y];
  const avScale = () => scene ? Math.max(1, Math.round(K() * 1.6)) : Math.max(1, Math.min(4, Math.round(cam.z)));
  const bScale = () => cam.z < .45 ? 0 : Math.max(1, Math.min(4, Math.round(cam.z)));
  function resize() {
    dpr = devicePixelRatio || 1; W = innerWidth; H = innerHeight;
    D = Math.max(2, Math.round(3 * dpr)); P = D / dpr; // 도트 1칸 = 정수 개의 화면 픽셀 (1.5배 화면 등에서 줄무늬 흔들림 방지)
    LW = Math.ceil(W / P); LH = Math.ceil(H / P); lo.width = LW; lo.height = LH;
    cv.width = LW * D; cv.height = LH * D;
    cv.style.width = LW * P + 'px'; cv.style.height = LH * P + 'px';
  }
  resize(); addEventListener('resize', resize);

  const pat = (img, ox, oy) => { const p = g.createPattern(img, 'repeat'); p.setTransform(new DOMMatrix().translate(Math.round(ox), Math.round(oy))); return p; };
  let labels = [];
  const label = (t, sx, sy, o = {}) => labels.push({ t, sx, sy, ...o });

  // ---------- 바깥 지도 ----------
  function ring(dy = 0) { g.beginPath(); WORLD.ring.forEach(([x, y], i) => { const [a, b] = toLo(x, y); i ? g.lineTo(a, b + dy) : g.moveTo(a, b + dy); }); g.closePath(); }
  function island(t) {
    const [ox, oy] = toLo(0, 0);
    g.fillStyle = pat(WATER, ox + Math.floor(t / 400) % 16, oy); g.fillRect(0, 0, LW, LH);
    const th = Math.max(3, Math.round(12 * cam.z));
    for (let d = th; d > 0; d--) { ring(d); g.fillStyle = pat(CLIFF, ox, oy + d); g.fill(); }
    ring(th + 1); g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.globalAlpha = .5; g.stroke(); g.globalAlpha = 1;
    ring(); g.fillStyle = pat(GRASS, ox, oy); g.fill(); g.fillStyle = pat(FLOWERS, ox + 5, oy + 3); g.fill();
    ring(); g.strokeStyle = '#5c9a3e'; g.lineWidth = 1; g.stroke();
    if (cam.z < .9) for (const a of WORLD.areas) { const [sx, sy] = toScr(a.x, a.y); label(a.n, sx, sy, { color: 'rgba(43,36,51,.45)', plain: true }); }
  }
  function shadow(x, y, w) { g.fillStyle = 'rgba(30,50,20,.28)'; g.fillRect(Math.round(x - w / 2), Math.round(y), Math.round(w), 1); g.fillRect(Math.round(x - w / 2 + 1), Math.round(y + 1), Math.round(w - 2), 1); }
  function mark(m) {
    const [lx, ly] = toLo(m.x, m.y); const s0 = bScale(); const [r, R] = ROOF[m.t];
    if (lx < -40 || lx > LW + 40 || ly < -40 || ly > LH + 40) return;
    if (!s0) { sprite(g, SPR.mini, lx - 2, ly - 5, 1, { r }); return; }
    const s = m.t === 'hall' ? s0 + 1 : s0, w = 18 * s, h = 14 * s;
    shadow(lx + s, ly, w + 2 * s);
    sprite(g, SPR.building, lx - w / 2, ly - h, s, { r, R });
    if (m.t === 'hall' || m.t === 'office') sprite(g, SPR.flag, lx - s / 2, ly - h - 6 * s, s);
    const [sx, sy] = toScr(m.x, m.y);
    if (m.t === 'hall' || cam.z >= .55 || (cam.z >= .3 && m.t !== 'elem')) label(m.t === 'hall' || m.t === 'office' ? m.n : short(m.n), sx, sy + (m.t === 'hall' ? 26 : 15), { big: m.t === 'hall' });
  }
  function memo(m) {
    const [lx, ly] = toLo(m.x, m.y); const s = Math.max(1, bScale());
    if (lx < -20 || lx > LW + 20 || ly < -30 || ly > LH + 20) return;
    sprite(g, SPR.memo, lx - 3 * s, ly - 9 * s, s);
  }
  // a: { x, y, moving, face, nick, birth, act, me, born }
  function avatar(a, t) {
    const s = avScale(); const [lx, ly] = toLo(a.x, a.y);
    if (lx < -30 || lx > LW + 30 || ly < -40 || ly > LH + 20) return;
    const sleeping = a.act === 'sleep' && !a.moving, busy = !a.moving && (a.act === 'run' || a.act === 'exercise');
    const step = a.moving && Math.floor(t / 140) % 2, bob = (a.moving ? step : busy ? Math.floor(t / 220) % 2 : 0) * s;
    const pal = { c: shirt(a.birth) };
    if (a.me && a.born && t - a.born < 5000) { const r = Math.floor(((t - a.born) % 1200) / 1200 * 4); g.strokeStyle = '#ffd84a'; g.lineWidth = 1; g.strokeRect(lx - 5 * s - r * 2, ly - s - r, 10 * s + r * 4, 2 * s + r * 2); }
    if (a.me) { g.fillStyle = '#4aa3df'; g.fillRect(lx - 5 * s, ly + s, 10 * s, Math.max(1, s >> 1)); }
    shadow(lx, ly - 1, 8 * s);
    if (sleeping) {
      g.save(); g.translate(lx + 5 * s, ly - 8 * s); g.rotate(Math.PI / 2); sprite(g, SPR.avatar, 0, 0, s, pal); g.restore();
      sprite(g, SPR.zzz, lx + 5 * s, ly - 14 * s - (Math.floor(t / 400) % 2) * s, Math.max(1, s - 1), { k: '#3f6fd8' });
    } else {
      const rows = step ? [...SPR.avatar.slice(0, 9), ...SPR.avatarStep] : SPR.avatar;
      sprite(g, rows, lx - 4 * s, ly - 11 * s - bob, s, pal, a.face < 0);
      if (a.act === 'study' && !a.moving) sprite(g, SPR.book, lx + 2 * s, ly - 5 * s, s);
      if (a.act === 'exercise' && !a.moving) sprite(g, SPR.dumbbell, lx - 4 * s, ly - 13 * s - bob * 2, s);
    }
    const [sx, sy] = toScr(a.x, a.y);
    const top = sy - (sleeping ? 12 : 14) * s * P - bob * P;
    label(a.nick || '???', sx, top, { color: a.me ? '#ffe066' : '#ffffff' });
    if (!sleeping && a.act === 'run' && !a.moving) label(ACTIONS.run.label, sx, top - 14, { plain: true, color: INK });
  }

  // ---------- 학교 안 ----------
  function school(m) {
    const k = K() / P, ink = INK, [r, R] = ROOF[m.t];
    const L = toLo;
    const box = (x, y, w, h, fill, line = true) => { const [a, b] = L(x, y), [c, d] = L(x + w, y + h); if (line) { g.fillStyle = ink; g.fillRect(a - 1, b - 1, c - a + 2, d - b + 2); } g.fillStyle = fill; g.fillRect(a, b, c - a, d - b); };
    const [, wallY] = L(0, 252);
    // 하늘 (띠 세 개)
    ['#8fd0f0', '#a9dcf4', '#c6e8f8'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, Math.round(wallY * i / 3), LW, Math.ceil(wallY / 3) + 1); });
    // 구름
    for (const [cx, cy] of [[60, 40], [700, 70], [-150, 90], [950, 30]]) { box(cx, cy, 70, 14, '#ffffff', false); box(cx + 14, cy - 10, 40, 12, '#ffffff', false); }
    // 먼 산 (계단 모양)
    g.fillStyle = '#9fcf8c';
    for (let x = -500; x < 1300; x += 8) { const hgt = 60 + Math.sin(x / 90) * 22 + Math.sin(x / 37) * 8; const [a, b] = L(x, 252 - hgt); const [c] = L(x + 8, 0); g.fillRect(a, b, c - a, wallY - b); }
    // 운동장 흙
    const [ox, oy] = L(0, 0);
    g.fillStyle = pat(DIRT, ox, oy); g.fillRect(0, wallY, LW, LH - wallY);
    // 건물
    box(110, 72, 580, 170, '#fff3d6');
    box(98, 56, 604, 20, r); box(98, 70, 604, 6, R, false);
    for (const wy of [100, 160]) for (let i = 0; i < 6; i++) for (const side of [0, 1]) {
      const wx = side ? 470 + i * 34 : 128 + i * 34; box(wx, wy, 24, 30, '#7ec8f0'); box(wx, wy + 18, 24, 12, '#4a8fc4', false); box(wx + 11, wy, 2, 30, ink, false);
    }
    box(340, 22, 120, 220, '#ffffff'); box(330, 12, 140, 16, r);
    box(382, 40, 36, 36, '#ffffff'); box(398, 46, 4, 14, ink, false); box(398, 56, 12, 4, ink, false); // 시계
    box(318, 98, 164, 30, '#3a3346');
    box(368, 176, 64, 66, '#9fc9e6'); box(398, 176, 4, 66, ink, false);
    // 담장과 화단
    box(-500, 242, 1800, 14, '#d8d0bf', false); box(-500, 254, 1800, 3, '#b9b09c', false);
    for (let i = -12; i < 32; i++) { if (i >= 9 && i <= 10) continue; box(i * 40 + 4, 230, 32, 14, '#5fae4e', false); box(i * 40 + 8, 226, 24, 6, '#79c25f', false); }
    // 트랙과 골대 (흰 선)
    g.strokeStyle = '#ffffff'; g.lineWidth = 1;
    for (const rr of [0, 22]) { const [cx, cy] = L(400, 440); g.beginPath(); g.ellipse(cx, cy, Math.round((300 + rr) * k), Math.round((115 + rr * .5) * k), 0, 0, 7); g.stroke(); }
    box(399, 325, 2, 230, '#ffffff', false);
    { const [cx, cy] = L(400, 440); g.beginPath(); g.ellipse(cx, cy, Math.round(40 * k), Math.round(22 * k), 0, 0, 7); g.stroke(); }
    for (const gx of [150, 650]) { const dir = gx < 400 ? -1 : 1; box(gx - 2, 400, 4, 80, '#ffffff', false); box(Math.min(gx, gx + dir * 22), 400, 22, 4, '#ffffff', false); box(gx + dir * 22 - 2, 404, 4, 72, '#e6e6e6', false); }
    // 국기 게양대
    box(248, 172, 4, 90, '#6b6378', false); box(252, 172, 26, 17, '#ffffff'); box(259, 176, 12, 5, '#e04b4b', false); box(259, 181, 12, 4, '#3f6fd8', false);
    // 나무
    const ts = Math.max(1, Math.round(K() * 1.6));
    for (const [tx, ty] of [[20, 300], [-10, 430], [25, 570], [780, 300], [810, 440], [775, 575]]) { const [a, b] = L(tx, ty); shadow(a, b - 1, 12 * ts); sprite(g, SPR.tree, a - 6 * ts, b - 13 * ts, ts); }
    // 이름판 글자
    const [sx, sy] = toScr(400, 113); label(m.n, sx, sy + 5, { sign: true, max: (164 - 12) * K() });
  }

  // ---------- 한 장면 그리기 ----------
  function drawLabels() {
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    for (const l of labels) {
      const size = l.big ? 22 : 11; ctx.font = `${size}px ${FONT}`;
      if (l.sign) { let s = 22; ctx.font = `${s}px ${FONT}`; if (ctx.measureText(l.t).width > l.max) { s = 11; ctx.font = `${s}px ${FONT}`; } ctx.fillStyle = '#ffffff'; ctx.fillText(l.t, Math.round(l.sx), Math.round(l.sy)); continue; }
      const x = Math.round(l.sx), y = Math.round(l.sy);
      if (!l.plain) { ctx.fillStyle = INK; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) ctx.fillText(l.t, x + dx, y + dy); }
      ctx.fillStyle = l.color || '#ffffff'; ctx.fillText(l.t, x, y);
    }
  }
  function compass() {
    const x = W - 38, y = H - (W <= 640 ? 190 : 110);
    ctx.fillStyle = '#fff3d6'; ctx.fillRect(x - 18, y - 18, 36, 36); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(x - 18, y - 18, 36, 36);
    ctx.fillStyle = '#e04b4b'; for (let i = 0; i < 4; i++) ctx.fillRect(x - i * 2 - 1, y - 13 + i * 3, i * 4 + 2, 3);
    ctx.fillStyle = INK; ctx.font = `11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('북', x, y + 13);
  }
  function tapMark(tap, t) {
    if (!tap) return; const a = (t - tap.t) / 600; if (a >= 1) return;
    const [lx, ly] = toLo(tap.x, tap.y), r = 2 + Math.floor(a * 4);
    g.fillStyle = '#ffffff'; g.fillRect(lx - r, ly, 1, 1); g.fillRect(lx + r, ly, 1, 1); g.fillRect(lx, ly - (r >> 1), 1, 1); g.fillRect(lx, ly + (r >> 1), 1, 1);
  }
  function frame(t, { avatars, memos, tap }) {
    labels = [];
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    if (scene) {
      school(scene.mark);
      tapMark(tap, t);
      [...avatars].sort((a, b) => a.y - b.y).forEach(a => avatar(a, t));
    } else {
      island(t);
      tapMark(tap, t);
      const items = [...WORLD.marks.map(m => [m.y, () => mark(m)]), ...memos.map(m => [m.y, () => memo(m)]), ...avatars.map(a => [a.y + (a.me ? .01 : 0), () => avatar(a, t)])];
      items.sort((a, b) => a[0] - b[0]).forEach(i => i[1]());
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(lo, 0, 0, LW * D, LH * D);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawLabels();
    if (!scene) compass();
  }

  // ---------- 누른 곳 찾기 ----------
  function schoolAt(px, py) {
    if (scene) return null;
    const s0 = bScale(); let hit = null;
    for (const m of WORLD.marks) {
      if (!['elem', 'mid', 'high'].includes(m.t)) continue;
      const [sx, sy] = toScr(m.x, m.y), w = (s0 ? 18 * s0 : 6) * P + 8, h = (s0 ? 14 * s0 : 6) * P + 8;
      if (px > sx - w / 2 && px < sx + w / 2 && py > sy - h && py < sy + 22) hit = !hit || m.y > hit.y ? m : hit;
    }
    return hit;
  }
  function avatarHit(x, y, px, py) { const s = avScale() * P, [sx, sy] = toScr(x, y); return px > sx - 6 * s && px < sx + 6 * s && py > sy - 13 * s && py < sy + 2 * s; }
  function memoHit(m, px, py) { const s = Math.max(1, bScale()) * P, [sx, sy] = toScr(m.x, m.y); return px > sx - 5 * s && px < sx + 5 * s && py > sy - 10 * s && py < sy; }
  function markTop(m) { const s0 = bScale(), [sx, sy] = toScr(m.x, m.y); return [sx, sy - (s0 ? 14 * s0 : 6) * P - 6]; }
  return { frame, toScr, toWld, schoolAt, avatarHit, memoHit, markTop, setScene: v => { scene = v; }, inScene: () => !!scene, size: () => [W, H] };
}
