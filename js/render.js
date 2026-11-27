// 캔버스 그리기: 섬, 건물, 메모, 아바타.
import { WORLD } from './world-data.js';
import { ACTIONS } from './stats.js';

const TYPE = {
  hall:   { roof: '#3b6fd9', body: '#ffffff', w: 70, h: 44 },
  office: { roof: '#5b8de6', body: '#ffffff', w: 48, h: 30 },
  elem:   { roof: '#f6b93b', body: '#fff8ec', w: 46, h: 28 },
  mid:    { roof: '#5fbf73', body: '#fff8ec', w: 48, h: 30 },
  high:   { roof: '#4aa3c8', body: '#fff8ec', w: 50, h: 32 },
};
const short = n => n.replace('초등학교', '초').replace('여자중학교', '여중').replace('여자고등학교', '여고').replace('중학교', '중').replace('고등학교', '고');
export const shirt = birth => `hsl(${(birth * 47) % 360} 65% 58%)`; // 같은 출생년 = 같은 옷 색

export function createRenderer(cv, cam) {
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  // scene: null = 바깥 지도, { mark } = 학교 안 (800x600 가상 좌표, 화면에 맞춰 확대)
  let scene = null;
  const SW = 800, SH = 600;
  const K = () => Math.min(W / SW, H / SH);
  const toScr = (x, y) => scene ? [(x - SW / 2) * K() + W / 2, (y - SH / 2) * K() + H / 2] : [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + H / 2];
  const toWld = (sx, sy) => scene ? [(sx - W / 2) / K() + SW / 2, (sy - H / 2) / K() + SH / 2] : [(sx - W / 2) / cam.z + cam.x, (sy - H / 2) / cam.z + cam.y];
  const zoom = () => scene ? Math.max(1.1, K() * 1.5) : cam.z;
  function resize() { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; }
  resize(); addEventListener('resize', resize);

  function ring() { ctx.beginPath(); WORLD.ring.forEach(([x, y], i) => { const [sx, sy] = toScr(x, y); i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); }); ctx.closePath(); }
  function island() {
    const th = Math.max(6, 40 * cam.z);
    ctx.save(); ctx.translate(0, th); ring(); ctx.fillStyle = '#8fb98a'; ctx.fill(); ctx.restore();
    ring(); ctx.fillStyle = '#d7ecd2'; ctx.fill();
    ctx.save(); ctx.clip();
    const step = 200; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1;
    const [x0, y0] = toWld(0, 0), [x1, y1] = toWld(W, H);
    for (let x = Math.floor(x0 / step) * step; x < x1; x += step) { const sx = toScr(x, 0)[0]; ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, H); ctx.stroke(); }
    for (let y = Math.floor(y0 / step) * step; y < y1; y += step) { const sy = toScr(0, y)[1]; ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(W, sy); ctx.stroke(); }
    ctx.restore();
    ring(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    if (cam.z < .9) {
      ctx.font = `400 ${Math.max(13, 26 * cam.z)}px Jua,sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(60,110,70,.35)';
      for (const a of WORLD.areas) { const [sx, sy] = toScr(a.x, a.y); ctx.fillText(a.n, sx, sy); }
    }
  }
  function text(t, sx, sy, size = 13, col = '#26323a') {
    ctx.font = `400 ${size}px Jua,sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.95)';
    ctx.strokeText(t, sx, sy); ctx.fillStyle = col; ctx.fillText(t, sx, sy);
  }
  function mark(m) {
    const T = TYPE[m.t], s = Math.max(.35, cam.z), w = T.w * s, h = T.h * s, [sx, sy] = toScr(m.x, m.y);
    if (sx < -80 || sx > W + 80 || sy < -80 || sy > H + 80) return;
    ctx.fillStyle = 'rgba(30,60,40,.16)'; ctx.beginPath(); ctx.ellipse(sx + 4 * s, sy, w * .62, h * .28, 0, 0, 7); ctx.fill();
    ctx.fillStyle = T.body; ctx.strokeStyle = '#26323a'; ctx.lineWidth = Math.max(1, 1.6 * s);
    ctx.beginPath(); ctx.roundRect(sx - w / 2, sy - h, w, h, 3 * s); ctx.fill(); ctx.stroke();
    ctx.fillStyle = T.roof; ctx.beginPath(); ctx.moveTo(sx - w / 2 - 4 * s, sy - h); ctx.lineTo(sx, sy - h * 1.55); ctx.lineTo(sx + w / 2 + 4 * s, sy - h); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#bfe0f5'; const cols = m.t === 'hall' ? 5 : 3;
    for (let i = 0; i < cols; i++) { const wx = sx - w / 2 + (i + .5) * w / cols - 3 * s; ctx.fillRect(wx, sy - h * .72, 6 * s, 6 * s); ctx.strokeRect(wx, sy - h * .72, 6 * s, 6 * s); }
    ctx.fillStyle = '#26323a'; ctx.fillRect(sx - 4 * s, sy - h * .38, 8 * s, h * .38);
    if (m.t === 'hall' || m.t === 'office') { ctx.beginPath(); ctx.moveTo(sx, sy - h * 1.55); ctx.lineTo(sx, sy - h * 1.55 - 16 * s); ctx.stroke(); ctx.fillStyle = '#ef6b57'; ctx.fillRect(sx, sy - h * 1.55 - 16 * s, 10 * s, 6 * s); }
    if (m.t === 'hall' || cam.z >= .55 || (cam.z >= .3 && m.t !== 'elem')) text(m.t === 'hall' || m.t === 'office' ? m.n : short(m.n), sx, sy + 15, m.t === 'hall' ? 16 : 13);
  }
  function memo(m) {
    const s = Math.max(.5, cam.z), [sx, sy] = toScr(m.x, m.y), w = 22 * s;
    if (sx < -40 || sx > W + 40 || sy < -60 || sy > H + 40) return;
    ctx.strokeStyle = '#26323a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - 10 * s); ctx.stroke();
    ctx.save(); ctx.translate(sx, sy - 10 * s - w / 2); ctx.rotate(-.08); ctx.fillStyle = '#ffe066'; ctx.fillRect(-w / 2, -w / 2, w, w); ctx.strokeRect(-w / 2, -w / 2, w, w);
    ctx.fillStyle = '#26323a'; for (let i = 0; i < 3; i++) ctx.fillRect(-w / 2 + 4 * s, -w / 2 + (5 + i * 5) * s, w - (i === 2 ? 12 : 8) * s, 1.5 * s); ctx.restore();
  }
  // a: { x, y, moving, face, nick, birth, act, me, t }
  function avatar(a, t) {
    const s = Math.max(.6, zoom()), [sx, sy] = toScr(a.x, a.y);
    if (sx < -60 || sx > W + 60 || sy < -80 || sy > H + 40) return;
    const sleeping = a.act === 'sleep' && !a.moving;
    const fast = a.act === 'run' || a.act === 'exercise';
    const bob = a.moving ? Math.abs(Math.sin(t / 90)) * 3 * s : (!sleeping && fast ? Math.abs(Math.sin(t / 140)) * 2.5 * s : 0);
    if (a.me && a.born && t - a.born < 5000) { const r = ((t - a.born) % 1250) / 1250; ctx.strokeStyle = `rgba(255,196,0,${1 - r})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(sx, sy, 12 * s * (1 + r * 2), 5 * s * (1 + r * 2), 0, 0, 7); ctx.stroke(); }
    if (a.me) { ctx.strokeStyle = 'rgba(59,143,217,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(sx, sy, 11 * s, 4.5 * s, 0, 0, 7); ctx.stroke(); }
    ctx.fillStyle = 'rgba(30,60,40,.25)'; ctx.beginPath(); ctx.ellipse(sx, sy, 8 * s, 3 * s, 0, 0, 7); ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = '#26323a';
    if (sleeping) { // 누워 자는 모습
      ctx.fillStyle = shirt(a.birth); ctx.beginPath(); ctx.roundRect(sx - 9 * s, sy - 8 * s, 14 * s, 8 * s, 3 * s); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffe1c4'; ctx.beginPath(); ctx.arc(sx + 9 * s, sy - 5 * s, 6 * s, 0, 7); ctx.fill(); ctx.stroke();
      text('Z z', sx + 16 * s, sy - 16 * s - Math.sin(t / 400) * 3, 13, '#3b6fd9');
    } else {
      ctx.fillStyle = shirt(a.birth); ctx.beginPath(); ctx.roundRect(sx - 6 * s, sy - 15 * s - bob, 12 * s, 12 * s, 4 * s); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffe1c4'; ctx.beginPath(); ctx.arc(sx, sy - 21 * s - bob, 7 * s, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#26323a'; ctx.beginPath(); ctx.arc(sx + a.face * 2.6 * s, sy - 21.5 * s - bob, 1.3 * s, 0, 7); ctx.fill();
      if (a.act === 'study' && !a.moving) { ctx.fillStyle = '#fff'; ctx.fillRect(sx + 5 * s, sy - 13 * s, 9 * s, 7 * s); ctx.strokeRect(sx + 5 * s, sy - 13 * s, 9 * s, 7 * s); ctx.beginPath(); ctx.moveTo(sx + 9.5 * s, sy - 13 * s); ctx.lineTo(sx + 9.5 * s, sy - 6 * s); ctx.stroke(); }
      if (a.act === 'exercise' && !a.moving) { ctx.fillStyle = '#26323a'; ctx.fillRect(sx - 12 * s, sy - 17 * s - bob * 2, 24 * s, 2 * s); ctx.fillRect(sx - 13 * s, sy - 20 * s - bob * 2, 3 * s, 8 * s); ctx.fillRect(sx + 10 * s, sy - 20 * s - bob * 2, 3 * s, 8 * s); }
    }
    const top = sleeping ? sy - 14 * s : sy - 31 * s - bob;
    text(a.nick || '???', sx, top, a.me ? 14 : 13, a.me ? '#1d5fa8' : '#26323a');
    if (!sleeping && a.act && a.act !== 'rest' && !a.moving && a.act !== 'study' && a.act !== 'exercise') text(ACTIONS[a.act].label, sx, top - 15, 12, '#4b5963');
  }
  function compass() {
    const x = W - 38, y = H - (W <= 640 ? 190 : 110);
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(x, y, 20, 0, 7); ctx.fill(); ctx.strokeStyle = '#26323a'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#ef6b57'; ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x - 5, y); ctx.lineTo(x + 5, y); ctx.fill();
    ctx.fillStyle = '#26323a'; ctx.font = '400 12px Jua,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('북', x, y + 13);
  }
  // 바깥 지도에서 학교 건물을 눌렀는지
  function schoolAt(px, py) {
    if (scene) return null;
    let hit = null;
    for (const m of WORLD.marks) {
      if (!['elem', 'mid', 'high'].includes(m.t)) continue;
      const T = TYPE[m.t], s = Math.max(.35, cam.z), w = T.w * s + 8, h = T.h * s * 1.55 + 18, [sx, sy] = toScr(m.x, m.y);
      if (px > sx - w / 2 && px < sx + w / 2 && py > sy - h && py < sy + 20) hit = !hit || m.y > hit.y ? m : hit;
    }
    return hit;
  }
  // 학교 안: 앞에 운동장, 뒤에 학교 정면
  function school(m, t) {
    const R = (x, y, w, h) => { const [a, b] = toScr(x, y); const k = K(); return [a, b, w * k, h * k]; };
    const k = K(), [, wallY] = toScr(0, 252);
    const sky = ctx.createLinearGradient(0, 0, 0, wallY); sky.addColorStop(0, '#9fd3f0'); sky.addColorStop(1, '#e3f3fb');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, wallY);
    const dirt = ctx.createLinearGradient(0, wallY, 0, H); dirt.addColorStop(0, '#e9cf9f'); dirt.addColorStop(1, '#d9b47c');
    ctx.fillStyle = dirt; ctx.fillRect(0, wallY, W, H - wallY);
    // 먼 산
    ctx.fillStyle = '#b9dcc0';
    ctx.beginPath(); { const [x0, y0] = toScr(-400, 200); ctx.moveTo(x0, y0); }
    for (let x = -400; x <= 1200; x += 40) { const [a, b] = toScr(x, 150 + Math.sin(x / 90) * 22 + Math.sin(x / 37) * 8); ctx.lineTo(a, b); }
    { const [a, b] = toScr(1200, 260); ctx.lineTo(a, b); const [c, d] = toScr(-400, 260); ctx.lineTo(c, d); } ctx.fill();
    const T = TYPE[m.t], ink = '#26323a';
    ctx.lineWidth = Math.max(1.5, 2 * k); ctx.strokeStyle = ink;
    // 건물 몸통과 지붕
    let [x, y, w, h] = R(110, 72, 580, 170); ctx.fillStyle = '#fff8ec'; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
    [x, y, w, h] = R(98, 56, 604, 20); ctx.fillStyle = T.roof; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
    // 창문 두 줄
    ctx.fillStyle = '#bfe0f5';
    for (const wy of [100, 160]) for (let i = 0; i < 6; i++) for (const side of [0, 1]) {
      const wx = side ? 470 + i * 34 : 128 + i * 34; [x, y, w, h] = R(wx, wy, 24, 30);
      ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
    }
    // 가운데 탑, 시계, 이름판, 현관
    [x, y, w, h] = R(340, 22, 120, 220); ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
    [x, y, w, h] = R(330, 12, 140, 16); ctx.fillStyle = T.roof; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
    { const [cx, cy] = toScr(400, 62); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 22 * k, 0, 7); ctx.fill(); ctx.stroke();
      const d = new Date(), hr = (d.getHours() % 12 + d.getMinutes() / 60) / 12 * 2 * Math.PI, mn = d.getMinutes() / 60 * 2 * Math.PI;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(hr) * 11 * k, cy - Math.cos(hr) * 11 * k); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(mn) * 17 * k, cy - Math.cos(mn) * 17 * k); ctx.stroke(); }
    [x, y, w, h] = R(318, 98, 164, 30); ctx.fillStyle = '#26323a'; ctx.fillRect(x, y, w, h);
    { let fs = 18 * k; ctx.font = `400 ${fs}px Jua,sans-serif`; while (ctx.measureText(m.n).width > w - 12 && fs > 9) { fs -= 1; ctx.font = `400 ${fs}px Jua,sans-serif`; }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(m.n, x + w / 2, y + h / 2); ctx.textBaseline = 'alphabetic'; }
    [x, y, w, h] = R(368, 176, 64, 66); ctx.fillStyle = '#9fc9e6'; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
    ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
    // 담장과 화단
    [x, y, w, h] = R(-400, 242, 1600, 14); ctx.fillStyle = '#d8d2c4'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#6fb56b'; for (let i = -10; i < 30; i++) { if (i >= 9 && i <= 10) continue; const [a, b] = toScr(i * 40 + 20, 244); ctx.beginPath(); ctx.arc(a, b, 16 * k, Math.PI, 0); ctx.fill(); }
    // 운동장 트랙과 축구 골대
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(1.5, 3 * k);
    for (const r of [0, 22]) { const [cx, cy] = toScr(400, 440); ctx.beginPath(); ctx.ellipse(cx, cy, (300 + r) * k, (115 + r * .5) * k, 0, 0, 7); ctx.stroke(); }
    { const [a, b] = toScr(400, 325); const [c, d] = toScr(400, 555); ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); const [cx, cy] = toScr(400, 440); ctx.beginPath(); ctx.ellipse(cx, cy, 40 * k, 22 * k, 0, 0, 7); ctx.stroke(); }
    ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, 4 * k);
    for (const gx of [150, 650]) { const dir = gx < 400 ? -1 : 1; const [a, b] = toScr(gx, 400); const [c, d] = toScr(gx, 480); const [e] = toScr(gx + dir * 22, 0);
      ctx.beginPath(); ctx.moveTo(a, d); ctx.lineTo(a, b); ctx.lineTo(e, b + 8 * k); ctx.lineTo(e, d - 4 * k); ctx.stroke(); }
    // 나무와 국기 게양대
    const tree = (tx, ty, r) => { const [a, b] = toScr(tx, ty); ctx.fillStyle = 'rgba(60,40,20,.18)'; ctx.beginPath(); ctx.ellipse(a, b, r * k, r * .35 * k, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#8a6a48'; ctx.fillRect(a - 4 * k, b - 26 * k, 8 * k, 26 * k); ctx.fillStyle = '#5fae62'; ctx.strokeStyle = ink; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(a, b - 40 * k, r * k, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#7cc47a'; ctx.beginPath(); ctx.arc(a - r * .3 * k, b - 46 * k, r * .45 * k, 0, 7); ctx.fill(); };
    for (const [tx, ty] of [[20, 300], [-10, 430], [25, 570], [780, 300], [810, 440], [775, 575]]) tree(tx, ty, 24);
    { const [a, b] = toScr(250, 262); ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(a, b - 90 * k); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillRect(a, b - 90 * k, 26 * k, 17 * k); ctx.strokeRect(a, b - 90 * k, 26 * k, 17 * k);
      ctx.fillStyle = '#d64545'; ctx.beginPath(); ctx.arc(a + 13 * k, b - 81.5 * k, 4.5 * k, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#2f5fb3'; ctx.beginPath(); ctx.arc(a + 13 * k, b - 81.5 * k, 4.5 * k, 0, Math.PI); ctx.fill(); }
  }
  function frame(t, { avatars, memos, tap }) {
    if (scene) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      school(scene.mark, t);
      if (tap) { const a = (t - tap.t) / 600; if (a < 1) { const [sx, sy] = toScr(tap.x, tap.y); ctx.strokeStyle = `rgba(59,143,217,${1 - a})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(sx, sy, 6 + 14 * a, 3 + 6 * a, 0, 0, 7); ctx.stroke(); } }
      [...avatars].sort((a, b) => a.y - b.y).forEach(a => avatar(a, t));
      return;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#cfe6f2'); g.addColorStop(1, '#eef6fa'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    island();
    if (tap) { const a = (t - tap.t) / 600; if (a < 1) { const [sx, sy] = toScr(tap.x, tap.y); ctx.strokeStyle = `rgba(59,143,217,${1 - a})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(sx, sy, 6 + 14 * a, 3 + 6 * a, 0, 0, 7); ctx.stroke(); } }
    const items = [
      ...WORLD.marks.map(m => [m.y, () => mark(m)]),
      ...memos.map(m => [m.y, () => memo(m)]),
      ...avatars.map(a => [a.y + (a.me ? .01 : 0), () => avatar(a, t)]),
    ];
    items.sort((a, b) => a[0] - b[0]).forEach(i => i[1]());
    compass();
  }
  return { frame, toScr, toWld, schoolAt, setScene: v => { scene = v; }, inScene: () => !!scene, size: () => [W, H] };
}
