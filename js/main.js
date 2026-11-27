// 게임 시작점: 네트워크 고르기 → 닉네임/출생년 → 소환 → 루프
import { WORLD } from './world-data.js';
import { firebaseConfig, emulator } from './config.js';
import { ACTIONS, need, newStats, grow, offlineGain } from './stats.js';
import { createLocalNet } from './net-local.js';
import { createRenderer } from './render.js';

const $ = id => document.getElementById(id);
const hall = WORLD.marks.find(m => m.t === 'hall');
const WALK = 120; // 이속 1.0 일 때 초당 이동 거리

function inIsland(x, y) {
  const r = WORLD.ring; let o = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) != (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; }
  return o;
}
for (const m of WORLD.marks) { let k = 0; while (!inIsland(m.x, m.y - 10) && k++ < 40) { m.x += (hall.x - m.x) * .04; m.y += (hall.y - m.y) * .04; } }

// 출발점·목적지·출발시각·속도로 지금 위치 계산 (내 아바타와 다른 사람 모두 같은 방식)
function posAt(p, now) {
  const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
  if (d < 1) return { x: p.tx, y: p.ty, moving: false, face: 1 };
  const f = Math.min(1, Math.max(0, (now - p.t) / 1000 * WALK * (p.sp || 1)) / d);
  return { x: p.x + dx * f, y: p.y + dy * f, moving: f < 1, face: dx >= 0 ? 1 : -1 };
}

let toastT = 0;
function toast(m) { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 3500); }
function setNet(on, txt) { $('netDot').classList.toggle('on', on); $('netText').textContent = txt; }

async function pickNet() {
  if (firebaseConfig) {
    try {
      const { createFirebaseNet } = await import('./net-firebase.js');
      const n = await createFirebaseNet(firebaseConfig, emulator);
      await n.init();
      return n;
    } catch (e) { console.error(e); toast('서버 연결에 실패해서 혼자 모드로 시작해요'); }
  }
  const n = createLocalNet(); await n.init(); return n;
}

function askProfile() {
  const sel = $('birth'), y = new Date().getFullYear();
  sel.innerHTML = '<option value="">선택해 주세요</option>' + Array.from({ length: y - 1930 + 1 }, (_, i) => y - i).map(v => `<option value="${v}">${v}년</option>`).join('');
  $('join').hidden = false; setTimeout(() => $('nick').focus(), 50);
  return new Promise(res => {
    $('joinForm').onsubmit = e => {
      e.preventDefault();
      const nick = $('nick').value.trim(), birth = +$('birth').value;
      if (nick.length < 2 || nick.length > 10) return ($('joinErr').textContent = '닉네임은 2~10자로 적어 주세요');
      if (!birth) return ($('joinErr').textContent = '출생년을 골라 주세요');
      $('join').hidden = true; res({ nick, birth });
    };
  });
}

async function main() {
  const net = await pickNet();
  setNet(net.mode === 'online', net.mode === 'online' ? '온라인 · 접속자 1명' : '혼자 모드');
  net.onConnection?.(c => setNet(c, c ? '온라인' : '재연결 중…'));

  const cam = { x: hall.x, y: hall.y + 90, z: innerWidth < 640 ? .8 : 1 };
  const R = createRenderer($('cv'), cam);
  R.frame(0, { avatars: [], memos: [] });

  let profile = await net.loadProfile();
  if (!profile?.nick) { const p = await askProfile(); profile = { ...p, stats: newStats() }; await net.saveProfile(profile); }
  const S = profile.stats || newStats();
  const off = offlineGain(S);
  if (off) toast(`자리 비운 ${off.minutes}분 동안 성장했어요${off.levels ? ` · ${off.levels}레벨 업!` : ''}`);
  $('myNick').textContent = profile.nick;

  // 소환: 시청 앞 아무 데나
  const spawn = () => { for (let i = 0; i < 30; i++) { const x = hall.x + (Math.random() - .5) * 160, y = hall.y + 70 + Math.random() * 80; if (inIsland(x, y)) return [x, y]; } return [hall.x, hall.y + 90]; };
  const [sx0, sy0] = spawn();
  const me = { nick: profile.nick, birth: profile.birth, lv: S.lv, act: S.act, x: sx0, y: sy0, tx: sx0, ty: sy0, t: net.now(), sp: +S.speed.toFixed(3), sc: '' };
  const publish = () => { me.lv = S.lv; me.act = S.act; me.sp = +S.speed.toFixed(3); net.setPlayer({ ...me }); };
  publish();
  const born = performance.now();

  let players = {}, memos = [];
  net.onPlayers(p => { players = p; const n = Object.keys(p).length; if (net.mode === 'online') setNet(true, `온라인 · 접속자 ${n}명`); else setNet(false, n > 1 ? `혼자 모드 · 이 브라우저 탭 ${n}개` : '혼자 모드'); });
  net.onMemos(l => { memos = l; });

  cam.x = me.x; cam.y = me.y;
  let follow = true, tap = null;

  // ---- 학교 들어가기 / 돌아가기 ----
  // sc: '' = 바깥 지도, 학교 이름 = 그 학교 안. 같은 sc 에 있는 사람끼리만 보여요.
  const PLAY = { x0: 40, x1: 760, y0: 275, y1: 590 }; // 학교 안 운동장에서 걸을 수 있는 범위
  const inPlay = (x, y) => x > PLAY.x0 && x < PLAY.x1 && y > PLAY.y0 && y < PLAY.y1;
  let picked = null, inside = null;
  const enterBtn = $('enterBtn');
  const pickSchool = m => { picked = m; enterBtn.hidden = !m; if (m) enterBtn.setAttribute('aria-label', `${m.n} 들어가기`); };
  const enter = m => {
    pickSchool(null); openMenu(false); $('write').hidden = $('read').hidden = $('peek').hidden = true;
    inside = m; R.setScene({ mark: m }); document.body.classList.add('inside'); $('backBtn').hidden = false;
    Object.assign(me, { sc: m.n, x: 400, y: 450, tx: 400, ty: 450, t: net.now() }); publish();
    toast(`${m.n}에 들어왔어요. 운동장을 눌러 걸어 보세요`);
  };
  const leave = () => {
    const m = inside; if (!m) return;
    inside = null; R.setScene(null); document.body.classList.remove('inside'); $('backBtn').hidden = true; openMenu(false);
    Object.assign(me, { sc: '', x: m.x, y: m.y + 52, tx: m.x, ty: m.y + 52, t: net.now() }); publish();
    cam.x = me.x; cam.y = me.y; follow = true;
  };
  enterBtn.onclick = () => picked && enter(picked);
  $('backBtn').onclick = leave;

  const save = () => { profile.stats = S; net.saveProfile(profile); };
  setInterval(save, net.mode === 'online' ? 20000 : 3000);
  addEventListener('pagehide', save);

  // ---- 행동 메뉴 (아바타를 누르면 주위에 동그랗게) ----
  const ICON = {
    exercise: '<path d="M3 10h14M5 6v8M15 6v8M2 8v4M18 8v4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
    study: '<path d="M3 4h6a2 2 0 0 1 1 1v11a2 2 0 0 0-1-1H3zM17 4h-6a2 2 0 0 0-1 1v11a2 2 0 0 1 1-1h6z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/>',
    run: '<path d="M11 3a1.6 1.6 0 1 1 0 .1M8 17l2-5 3 2v4M6 9l3-2 3 1 2 3h3M10 12l-4 1" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    sleep: '<path d="M15 12.5A6 6 0 1 1 8 4a5 5 0 0 0 7 8.5z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/>',
    memo: '<path d="M4 3h12v10l-4 4H4zM12 17v-4h4M7 7h6M7 10h4" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/>',
    rest: '<path d="M5 10h10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  };
  const ITEMS = [['exercise', '운동'], ['study', '공부'], ['run', '달리기'], ['sleep', '잠'], ['memo', '메모'], ['rest', '그만']];
  const radial = $('radial'); let menuOpen = false;
  radial.innerHTML = ITEMS.map(([k, l]) => `<button data-k="${k}" aria-label="${l}"><span>${'<svg viewBox="0 0 20 20" aria-hidden="true">' + ICON[k] + '</svg>'}${l}</span></button>`).join('');
  const placeMenu = () => {
    const p = posAt(me, net.now()); const [sx, sy] = R.toScr(p.x, p.y);
    radial.style.transform = `translate(${sx}px,${sy - 18}px)`;
    const r = 76; [...radial.children].forEach((b, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / ITEMS.length; b.style.left = Math.cos(a) * r + 'px'; b.style.top = Math.sin(a) * r + 'px'; b.classList.toggle('on', b.dataset.k === S.act); });
  };
  const openMenu = v => { menuOpen = v; radial.classList.toggle('open', v); radial.style.pointerEvents = v ? 'auto' : 'none'; if (v) placeMenu(); };
  openMenu(false);
  radial.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; openMenu(false);
    if (k === 'memo') return inside ? toast('메모는 바깥 지도에서 붙일 수 있어요') : openWrite();
    S.act = k; grow(S, 0); publish(); save(); hud();
    toast(k === 'rest' ? '하던 일을 멈췄어요' : `${ACTIONS[k].label} 시작! ${k === 'study' ? '경험치가 2배 넘게 올라요' : k === 'exercise' ? '체력이 올라요' : k === 'run' ? '이속이 올라요' : '자는 동안 체력이 조금씩 올라요'}`);
  };

  // ---- 메모 ----
  let reading = null;
  const openWrite = () => { $('read').hidden = true; $('peek').hidden = true; $('write').hidden = false; $('memoText').value = ''; $('memoText').focus(); };
  $('cancelW').onclick = () => ($('write').hidden = true);
  $('saveW').onclick = () => {
    const text = $('memoText').value.trim(); if (!text) return $('memoText').focus();
    const p = posAt(me, net.now());
    net.addMemo({ nick: profile.nick, x: Math.round(p.x + 16), y: Math.round(p.y - 2), text, at: net.now() });
    $('write').hidden = true; toast('메모를 붙였어요');
  };
  const openMemo = m => {
    reading = m; $('write').hidden = true; $('peek').hidden = true;
    $('rTitle').textContent = `${m.nick || '누군가'}의 메모`; $('rText').textContent = m.text;
    $('rWhen').textContent = new Date(m.at).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + '에 붙임';
    $('delR').hidden = !!(m.uid && m.uid !== net.uid); $('read').hidden = false;
  };
  $('closeR').onclick = () => ($('read').hidden = true);
  $('delR').onclick = () => { net.removeMemo(reading.id); $('read').hidden = true; toast('메모를 떼어냈어요'); };

  // ---- 다른 사람 살짝 보기 ----
  let peekT = 0;
  const peek = (p) => {
    const same = p.birth === profile.birth;
    const el = $('peek'); el.innerHTML = '';
    const b = document.createElement('b'); b.textContent = p.nick; el.append(b);
    el.append(document.createTextNode(`${p.birth}년생 · Lv.${p.lv} · ${(ACTIONS[p.act] || ACTIONS.rest).doing}${same ? ' · 동갑이에요!' : ''}`));
    el.hidden = false; clearTimeout(peekT); peekT = setTimeout(() => (el.hidden = true), 4000);
  };

  // ---- 입력 ----
  const cv = $('cv'), ptrs = new Map(); let pinch = 0, dragged = 0;
  const clampZ = z => Math.max(.12, Math.min(3, z));
  const zoomAt = (f, sx, sy) => { const [wx, wy] = R.toWld(sx, sy); cam.z = clampZ(cam.z * f); cam.x = wx - (sx - innerWidth / 2) / cam.z; cam.y = wy - (sy - innerHeight / 2) / cam.z; };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); dragged = 0; });
  cv.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return; const [px, py] = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 1) { dragged += Math.abs(e.clientX - px) + Math.abs(e.clientY - py); if (dragged > 8 && !inside) { cam.x -= (e.clientX - px) / cam.z; cam.y -= (e.clientY - py) / cam.z; follow = false; } }
    else { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch && !inside) zoomAt(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; dragged = 99; }
  });
  cv.addEventListener('pointerup', e => {
    ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = 0; if (dragged > 8 || ptrs.size) return;
    const now = net.now(), s = Math.max(.6, cam.z);
    const hitAv = (x, y) => { const [ax, ay] = R.toScr(x, y); return Math.hypot(e.clientX - ax, e.clientY - (ay - 16 * s)) < 22 * s; };
    const mp = posAt(me, now);
    if (hitAv(mp.x, mp.y)) return openMenu(!menuOpen);
    if (menuOpen) return openMenu(false);
    if (inside) {
      for (const [id, p] of Object.entries(players)) { if (id === net.uid || p.sc !== me.sc) continue; const q = posAt(p, now); if (hitAv(q.x, q.y)) return peek(p); }
      const [wx, wy] = R.toWld(e.clientX, e.clientY);
      const x = Math.min(PLAY.x1 - 5, Math.max(PLAY.x0 + 5, wx)), y = Math.min(PLAY.y1 - 5, Math.max(PLAY.y0 + 5, wy));
      if (!inPlay(wx, wy) && wy < PLAY.y0) return toast('학교 건물 안은 아직 준비 중이에요');
      Object.assign(me, { x: mp.x, y: mp.y, tx: x, ty: y, t: now }); if (S.act === 'sleep') S.act = 'rest';
      publish(); tap = { x, y, t: performance.now() }; return;
    }
    const sc = R.schoolAt(e.clientX, e.clientY);
    if (sc) return pickSchool(picked === sc ? null : sc);
    if (picked) pickSchool(null);
    for (const [id, p] of Object.entries(players)) { if (id === net.uid || (p.sc || '') !== '') continue; const q = posAt(p, now); if (hitAv(q.x, q.y)) return peek(p); }
    const [wx, wy] = R.toWld(e.clientX, e.clientY);
    const m = memos.find(m => { const [mx, my] = R.toScr(m.x, m.y); return Math.abs(e.clientX - mx) < 16 * Math.max(.5, cam.z) && e.clientY < my - 4 && e.clientY > my - 40 * Math.max(.5, cam.z); });
    if (m) return openMemo(m);
    if (!inIsland(wx, wy)) return toast('섬 밖으로는 못 가요');
    // 클릭한 곳으로만 이동
    Object.assign(me, { x: mp.x, y: mp.y, tx: wx, ty: wy, t: now });
    if (S.act === 'sleep') S.act = 'rest';
    publish(); follow = true; tap = { x: wx, y: wy, t: performance.now() };
  });
  cv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); pinch = 0; });
  cv.addEventListener('wheel', e => { e.preventDefault(); if (!inside) zoomAt(Math.exp(-e.deltaY * .0015), e.clientX, e.clientY); }, { passive: false });
  $('zin').onclick = () => zoomAt(1.4, innerWidth / 2, innerHeight / 2);
  $('zout').onclick = () => zoomAt(1 / 1.4, innerWidth / 2, innerHeight / 2);
  $('home').onclick = () => { follow = true; cam.z = Math.max(cam.z, 1); };

  function hud() {
    const p = S.xp / need(S.lv);
    $('lv').textContent = `Lv.${S.lv} · ${profile.birth}년생`; $('hp').textContent = Math.floor(S.hp); $('sp').textContent = S.speed.toFixed(2); $('xp').textContent = Math.floor(p * 100) + '%';
    $('xpBar').style.width = p * 100 + '%'; $('hpBar').style.width = Math.min(100, S.hp / 5) + '%'; $('spBar').style.width = Math.min(100, S.speed / 3 * 100) + '%';
    $('doing').textContent = S.act === 'rest' ? '쉬는 중 · 아바타를 눌러 행동을 고르세요' : `${ACTIONS[S.act].doing} · 아바타를 눌러 바꾸기`;
  }
  hud();

  let acc = 0, prev = 0;
  function loop(t) {
    const dt = Math.min(.1, (t - (prev || t)) / 1000); prev = t;
    acc += dt; if (acc >= 1) { acc -= 1; const lvBefore = S.lv; if (grow(S, 1)) { toast(`레벨 업! Lv.${S.lv}`); publish(); } else if (Math.abs(me.sp - S.speed) > .02) publish(); hud(); if (lvBefore !== S.lv) save(); }
    const now = net.now();
    const avatars = [];
    for (const [id, p] of Object.entries(players)) { if (id === net.uid || (p.sc || '') !== me.sc) continue; avatars.push({ ...p, ...posAt(p, now) }); }
    const mp = posAt(me, now); avatars.push({ ...me, ...mp, me: true, born });
    if (picked) { const [bx, by] = R.toScr(picked.x, picked.y); enterBtn.style.left = bx + 'px'; enterBtn.style.top = by - Math.max(.35, cam.z) * 52 - 8 + 'px'; }
    if (follow && !inside) { cam.x += (mp.x - cam.x) * .08; cam.y += (mp.y - cam.y) * .08; if (Math.hypot(mp.x - cam.x, mp.y - cam.y) < .3) { cam.x = mp.x; cam.y = mp.y; } }
    R.frame(t, { avatars, memos, tap });
    if (menuOpen) placeMenu();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  toast(off ? $('toast').textContent : `${profile.nick}님, 영주시청 앞에 소환! 땅을 누르면 걸어가요`);
}

main().catch(e => { console.error(e); toast('시작하지 못했어요. 새로고침해 주세요.'); });
