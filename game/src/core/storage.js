// localStorage com fallback em memória (iframes/sandbox podem bloquear o acesso).
const mem = new Map();
function probe() {
  try {
    const k = '__cdt_probe';
    globalThis.localStorage.setItem(k, '1');
    globalThis.localStorage.removeItem(k);
    return globalThis.localStorage;
  } catch { return null; }
}
const ls = probe();
export const storage = {
  persistent: !!ls,
  get(key) {
    try { if (ls) return ls.getItem(key); } catch { /* cai no fallback */ }
    return mem.has(key) ? mem.get(key) : null;
  },
  set(key, value) {
    mem.set(key, value);
    try { if (ls) { ls.setItem(key, value); return true; } } catch { /* cota ou bloqueio */ }
    return false;
  },
  remove(key) {
    mem.delete(key);
    try { ls?.removeItem(key); } catch { /* ignora */ }
  },
};
