// Som ambiente sintetizado via Web Audio API.
// Mudo por padrão. Sem arquivos externos: tudo gerado em tempo real.
// Prefers-reduced-motion/respect: não toca nada enquanto mudo.

let ctx = null;
let masterGain = null;
let muted = true;
let ambienteAtual = null; // 'vento' | 'radio' | null
let nodesAmbiente = null;
const listeners = new Set();

const STORAGE_KEY = "multiverso:som:mudo";

try {
  const salvo = localStorage.getItem(STORAGE_KEY);
  if (salvo === "false") muted = false;
} catch (_) {
  /* localStorage indisponível */
}

function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : 1;
    masterGain.connect(ctx.destination);
  }
  return ctx;
}

function notify() {
  listeners.forEach((l) => l(muted));
}

function noiseBuffer(c, tipo) {
  const len = c.sampleRate * 2;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  if (tipo === "brown") {
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
  } else {
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

function pararAmbiente() {
  if (nodesAmbiente) {
    try {
      nodesAmbiente.stop();
    } catch (_) {
      /* noop */
    }
    nodesAmbiente = null;
  }
}

function iniciarAmbiente(tipo) {
  const c = getCtx();
  if (!c || !tipo) return;
  pararAmbiente();

  if (tipo === "vento") {
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, "brown");
    src.loop = true;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 420;
    lp.Q.value = 0.6;
    const g = c.createGain();
    g.gain.value = 0.14;
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.08;
    const lfoGain = c.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);
    src.connect(lp);
    lp.connect(g);
    g.connect(masterGain);
    src.start();
    lfo.start();
    nodesAmbiente = {
      stop: () => {
        try { src.stop(); } catch (_) { /* noop */ }
        try { lfo.stop(); } catch (_) { /* noop */ }
      },
    };
  } else if (tipo === "radio") {
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, "white");
    src.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1100;
    bp.Q.value = 0.7;
    const g = c.createGain();
    g.gain.value = 0.045;
    src.connect(bp);
    bp.connect(g);
    g.connect(masterGain);
    src.start();
    nodesAmbiente = {
      stop: () => {
        try { src.stop(); } catch (_) { /* noop */ }
      },
    };
  }
}

function tocarPorta() {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime;

  const o = c.createOscillator();
  o.type = "sine";
  o.frequency.setValueAtTime(120, now);
  o.frequency.exponentialRampToValueAtTime(45, now + 0.4);
  const og = c.createGain();
  og.gain.setValueAtTime(0.0001, now);
  og.gain.exponentialRampToValueAtTime(0.25, now + 0.02);
  og.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
  o.connect(og);
  og.connect(masterGain);
  o.start(now);
  o.stop(now + 0.55);

  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, "white");
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(800, now);
  bp.frequency.linearRampToValueAtTime(380, now + 0.3);
  bp.Q.value = 8;
  const ng = c.createGain();
  ng.gain.setValueAtTime(0.0001, now);
  ng.gain.linearRampToValueAtTime(0.06, now + 0.05);
  ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
  src.connect(bp);
  bp.connect(ng);
  ng.connect(masterGain);
  src.start(now);
  src.stop(now + 0.4);
}

export const Som = {
  subscribe(fn) {
    listeners.add(fn);
    fn(muted);
    return () => listeners.delete(fn);
  },
  isMuted() {
    return muted;
  },
  async setMuted(valor) {
    muted = !!valor;
    try { localStorage.setItem(STORAGE_KEY, String(muted)); } catch (_) { /* noop */ }
    const c = getCtx();
    if (c) {
      if (c.state === "suspended") {
        try { await c.resume(); } catch (_) { /* noop */ }
      }
      masterGain.gain.setTargetAtTime(muted ? 0 : 1, c.currentTime, 0.05);
    }
    if (muted) pararAmbiente();
    else if (ambienteAtual) iniciarAmbiente(ambienteAtual);
    notify();
  },
  async toggle() {
    await this.setMuted(!muted);
  },
  setAmbiente(tipo) {
    ambienteAtual = tipo;
    pararAmbiente();
    if (!muted) iniciarAmbiente(tipo);
  },
  limparAmbiente() {
    ambienteAtual = null;
    pararAmbiente();
  },
  porta() {
    if (!muted) tocarPorta();
  },
};