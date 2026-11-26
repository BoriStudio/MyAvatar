// 온라인 모드: Firebase 익명 로그인 + Realtime Database.
// 데이터 구조
//   users/{uid}    : { nick, birth, stats }          내 프로필과 성장 기록 (본인만 쓰기)
//   players/{uid}  : { nick, birth, lv, act, x, y, tx, ty, t, sp }   지금 접속 중인 아바타 (나가면 자동 삭제)
//   memos/{id}     : { uid, nick, x, y, text, at }   땅에 붙인 메모 (모두가 봄, 쓴 사람만 삭제)
// 위치는 "클릭한 순간"에만 저장합니다. 다른 사람 화면에서는 출발점·목적지·속도로 걷는 모습을 계산해서 보여줘요.
const V = '10.12.2';
const CDN = `https://www.gstatic.com/firebasejs/${V}`;

export async function createFirebaseNet(config, emulator) {
  const base = (window.FIREBASE_CDN_OVERRIDE || CDN);
  const [{ initializeApp }, A, D] = await Promise.all([
    import(`${base}/firebase-app.js`), import(`${base}/firebase-auth.js`), import(`${base}/firebase-database.js`),
  ]);
  const app = initializeApp(config);
  const auth = A.getAuth(app);
  const db = D.getDatabase(app);
  if (emulator) { D.connectDatabaseEmulator(db, emulator.host, emulator.port); if (emulator.authPort) A.connectAuthEmulator(auth, `http://${emulator.host}:${emulator.authPort}`, { disableWarnings: true }); }
  let uid = null, offset = 0, onP = () => {};
  const players = {};
  D.onValue(D.ref(db, '.info/serverTimeOffset'), s => { offset = s.val() || 0; });

  const net = {
    mode: 'online',
    get uid() { return uid; },
    async init() {
      const cred = await A.signInAnonymously(auth);
      uid = cred.user.uid;
      return uid;
    },
    now: () => Date.now() + offset,
    async loadProfile() {
      const s = await D.get(D.ref(db, `users/${uid}`));
      return s.exists() ? s.val() : null;
    },
    async saveProfile(p) { await D.set(D.ref(db, `users/${uid}`), p); },
    setPlayer(p) {
      const r = D.ref(db, `players/${uid}`);
      D.onDisconnect(r).remove();
      D.set(r, p);
    },
    onPlayers(cb) {
      onP = cb;
      const q = D.ref(db, 'players');
      const emit = () => onP({ ...players });
      D.onChildAdded(q, s => { players[s.key] = s.val(); emit(); });
      D.onChildChanged(q, s => { players[s.key] = s.val(); emit(); });
      D.onChildRemoved(q, s => { delete players[s.key]; emit(); });
    },
    onMemos(cb) {
      const q = D.query(D.ref(db, 'memos'), D.limitToLast(300));
      D.onValue(q, s => { const l = []; s.forEach(c => { l.push({ ...c.val(), id: c.key }); }); cb(l); });
    },
    addMemo(m) { D.push(D.ref(db, 'memos'), { ...m, uid }); },
    removeMemo(id) { D.remove(D.ref(db, `memos/${id}`)); },
    onConnection(cb) { D.onValue(D.ref(db, '.info/connected'), s => cb(!!s.val())); },
  };
  return net;
}
