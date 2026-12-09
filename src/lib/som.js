let ctx = null;
let masterGain = null;
let musica = null;
let muted = true;
let ambienteAtual = null;
let nodesAmbiente = null;
const listeners = new Set();
const STORAGE_KEY = "multiverso:som:mudo";
try { const salvo = localStorage.getItem(STORAGE_KEY); if (salvo === "false") muted = false; } catch (_) {}

function getCtx() {
  if (!ctx) { const AC = window.AudioContext || /** @type {any} */ (window).webkitAudioContext; if (!AC) return null; ctx = new AC(); masterGain = ctx.createGain(); masterGain.gain.value = muted ? 0 : 1; masterGain.connect(ctx.destination); }
  return ctx;
}
function notify() { listeners.forEach((listener) => listener(muted)); }
function pararAmbiente() { if (nodesAmbiente) { try { nodesAmbiente.stop(); } catch (_) {} nodesAmbiente = null; } }
function iniciarAmbiente(tipo) { const c = getCtx(); if (!c || !tipo) return; pararAmbiente(); const o = c.createOscillator(); const g = c.createGain(); o.type = tipo === "radio" ? "triangle" : "sine"; o.frequency.value = tipo === "radio" ? 110 : 52; g.gain.value = tipo === "radio" ? 0.018 : 0.012; o.connect(g); g.connect(masterGain); o.start(); nodesAmbiente = { stop: () => { try { o.stop(); } catch (_) {} } }; }
function tocarPorta() { const c = getCtx(); if (!c) return; const tempo = c.currentTime; const o = c.createOscillator(); const g = c.createGain(); o.type = "sine"; o.frequency.setValueAtTime(120, tempo); o.frequency.exponentialRampToValueAtTime(45, tempo + 0.4); g.gain.setValueAtTime(0.0001, tempo); g.gain.exponentialRampToValueAtTime(0.25, tempo + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, tempo + 0.5); o.connect(g); g.connect(masterGain); o.start(tempo); o.stop(tempo + 0.55); }
function iniciarMusica() { const c = getCtx(); if (!c || musica) return; musica = new Audio("/audio/doorverse-suspense.mp3"); musica.loop = true; musica.volume = 0.34; musica.preload = "auto"; musica.addEventListener("canplay", () => { if (!muted) musica.play().catch(() => {}); }, { once: true }); if (!muted) musica.play().catch(() => {}); }
function pararMusica() { if (!musica) return; musica.pause(); musica.currentTime = 0; }

export const Som = {
  subscribe(fn) { listeners.add(fn); fn(muted); return () => listeners.delete(fn); },
  isMuted() { return muted; },
  async setMuted(valor) { muted = !!valor; try { localStorage.setItem(STORAGE_KEY, String(muted)); } catch (_) {} const c = getCtx(); if (c?.state === "suspended") await c.resume().catch(() => {}); iniciarMusica(); if (masterGain && c) masterGain.gain.setTargetAtTime(muted ? 0 : 1, c.currentTime, 0.05); if (muted) { pararAmbiente(); pararMusica(); } else { if (ambienteAtual) iniciarAmbiente(ambienteAtual); musica?.play().catch(() => {}); } notify(); },
  async toggle() { await this.setMuted(!muted); },
  setAmbiente(tipo) { ambienteAtual = tipo; pararAmbiente(); if (!muted) iniciarAmbiente(tipo); },
  limparAmbiente() { ambienteAtual = null; pararAmbiente(); },
  porta() { if (!muted) tocarPorta(); },
};
