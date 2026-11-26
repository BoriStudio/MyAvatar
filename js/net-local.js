// 혼자 모드 네트워크: Firebase 설정이 없을 때 사용.
// 같은 브라우저의 다른 탭끼리 BroadcastChannel 로 서로 보이게 해서 멀티플레이 화면을 시험할 수 있습니다.
export function createLocalNet() {
  const uid = (() => {
    let id = sessionStorage.getItem('yj-tab-uid');
    if (!id) { id = 'local-' + Math.random().toString(36).slice(2, 9); sessionStorage.setItem('yj-tab-uid', id); }
    return id;
  })();
  const ch = 'BroadcastChannel' in window ? new BroadcastChannel('yj-world') : null;
  const players = {}; const seen = {};
  let me = null, onP = () => {}, onM = () => {};
  const readMemos = () => { try { return JSON.parse(localStorage.getItem('yj-memos') || '[]'); } catch { return []; } };
  const writeMemos = l => { try { localStorage.setItem('yj-memos', JSON.stringify(l)); } catch {} ch?.postMessage({ type: 'memos' }); onM(l); };
  const emit = () => onP({ ...players });
  ch && (ch.onmessage = ({ data }) => {
    if (data.type === 'player') { players[data.uid] = data.p; seen[data.uid] = Date.now(); emit(); }
    if (data.type === 'bye') { delete players[data.uid]; emit(); }
    if (data.type === 'hello' && me) ch.postMessage({ type: 'player', uid, p: me });
    if (data.type === 'memos') onM(readMemos());
  });
  setInterval(() => {
    if (me) ch?.postMessage({ type: 'player', uid, p: me });
    for (const k in seen) if (Date.now() - seen[k] > 12000) { delete players[k]; delete seen[k]; emit(); }
  }, 4000);
  addEventListener('pagehide', () => ch?.postMessage({ type: 'bye', uid }));
  return {
    mode: 'local',
    uid,
    async init() { return uid; },
    now: () => Date.now(),
    async loadProfile() { try { return JSON.parse(localStorage.getItem('yj-profile') || 'null'); } catch { return null; } },
    async saveProfile(p) { try { localStorage.setItem('yj-profile', JSON.stringify(p)); } catch {} },
    setPlayer(p) { me = p; players[uid] = p; ch?.postMessage({ type: 'player', uid, p }); emit(); },
    onPlayers(cb) { onP = cb; ch?.postMessage({ type: 'hello' }); emit(); },
    onMemos(cb) { onM = cb; cb(readMemos()); },
    addMemo(m) { writeMemos([...readMemos(), { ...m, id: 'm' + Date.now() }]); },
    removeMemo(id) { writeMemos(readMemos().filter(m => m.id !== id)); },
  };
}
