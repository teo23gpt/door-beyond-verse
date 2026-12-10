let ctx = null;
let masterGain = null;
let musica = null;
let muted = true;
let ambienteAtual = null;
let nodesAmbiente = null;
let cenaAtual = "corredor";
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
    const AC = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : 1;
    masterGain.connect(ctx.destination);
  }
  return ctx;
}

function notify() {
  listeners.forEach((listener) => listener(muted));
}

function pararAmbiente() {
  if (!nodesAmbiente) return;
  try { nodesAmbiente.stop(); } catch (_) { /* noop */ }
  nodesAmbiente = null;
}

function iniciarAmbiente(tipo) {
  const c = getCtx();
  if (!c || !tipo) return;
  pararAmbiente();

  const osciladores = [];
  const criarDrone = (frequencia, onda, volume) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = onda;
    o.frequency.value = frequencia;
    g.gain.value = volume;
    o.connect(g);
    g.connect(masterGain);
    o.start();
    osciladores.push(o);
  };

  if (tipo === "mapa") {
    const ambienteGain = c.createGain();
    ambienteGain.gain.value = 1;
    ambienteGain.connect(masterGain);
    const criarDroneMapa = (frequencia, onda, volume) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = onda;
      o.frequency.value = frequencia;
      g.gain.value = volume;
      o.connect(g);
      g.connect(ambienteGain);
      o.start();
      osciladores.push(o);
    };
    criarDroneMapa(55, "sine", 0.018);
    criarDroneMapa(110, "triangle", 0.008);
    criarDroneMapa(164.81, "sine", 0.004);
    const lfo = c.createOscillator();
    const lfoGain = c.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 0.16;
    lfo.connect(lfoGain);
    lfoGain.connect(ambienteGain.gain);
    lfo.start();
    nodesAmbiente = { stop: () => { osciladores.forEach((o) => { try { o.stop(); } catch (_) {} }); try { lfo.stop(); } catch (_) {} } };
    return;
  }

  if (tipo === "anomalia_temporal" || tipo === "anomalia_gravidade" || tipo === "anomalia_cristal" || tipo === "anomalia") {
    const ambienteGain = c.createGain();
    ambienteGain.gain.value = 0.9;
    ambienteGain.connect(masterGain);
    const perfis = {
      anomalia_temporal: {
        drones: [[73.42, "sine", 0.015], [146.83, "triangle", 0.007], [220, "sine", 0.004]],
        lfoFreq: 0.42,
        lfoAmp: 0.22,
      },
      anomalia_gravidade: {
        drones: [[36.71, "sine", 0.026], [55, "triangle", 0.014], [82.41, "sine", 0.005]],
        lfoFreq: 0.07,
        lfoAmp: 0.25,
      },
      anomalia_cristal: {
        drones: [[220, "sine", 0.008], [329.63, "sine", 0.006], [493.88, "triangle", 0.0035]],
        lfoFreq: 0.18,
        lfoAmp: 0.18,
      },
      anomalia: {
        drones: [[65.41, "sine", 0.018], [98, "triangle", 0.009], [155.56, "sine", 0.004]],
        lfoFreq: 0.14,
        lfoAmp: 0.2,
      },
    };
    const perfil = perfis[tipo];
    perfil.drones.forEach(([freq, onda, vol]) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = onda;
      o.frequency.value = freq;
      g.gain.value = vol;
      o.connect(g);
      g.connect(ambienteGain);
      o.start();
      osciladores.push(o);
    });
    const lfo = c.createOscillator();
    const lfoGain = c.createGain();
    lfo.frequency.value = perfil.lfoFreq;
    lfoGain.gain.value = perfil.lfoAmp;
    lfo.connect(lfoGain);
    lfoGain.connect(ambienteGain.gain);
    lfo.start();
    nodesAmbiente = {
      stop: () => {
        osciladores.forEach((o) => { try { o.stop(); } catch (_) {} });
        try { lfo.stop(); } catch (_) {}
      },
    };
    return;
  }

  criarDrone(tipo === "radio" ? 110 : tipo === "oceano" ? 64 : 52, tipo === "radio" ? "triangle" : "sine", tipo === "radio" ? 0.018 : 0.012);
  nodesAmbiente = { stop: () => { osciladores.forEach((o) => { try { o.stop(); } catch (_) {} }); } };
}

function tocarTom(frequencia, duracao = 0.32, volume = 0.07, onda = "sine", atraso = 0) {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  if (c.state === "suspended") c.resume().catch(() => {});
  const agora = c.currentTime + atraso;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = onda;
  o.frequency.setValueAtTime(frequencia, agora);
  g.gain.setValueAtTime(0.0001, agora);
  g.gain.exponentialRampToValueAtTime(volume, agora + 0.025);
  g.gain.exponentialRampToValueAtTime(0.0001, agora + duracao);
  o.connect(g);
  g.connect(masterGain);
  o.start(agora);
  o.stop(agora + duracao + 0.04);
}

function tocarDesbloqueio() {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  if (c.state === "suspended") c.resume().catch(() => {});
  tocarTom(110, 0.9, 0.06, "triangle", 0);
  const acorde = [220, 329.63, 440, 554.37, 659.25];
  acorde.forEach((nota, index) => {
    tocarTom(nota, 0.58 + index * 0.08, 0.055 - index * 0.005, index % 2 === 0 ? "sine" : "triangle", index * 0.075);
  });
  tocarTom(880, 0.72, 0.032, "sine", 0.34);
}

function tocarBloqueado() {
  tocarTom(132, 0.16, 0.055, "triangle", 0);
  tocarTom(96, 0.22, 0.048, "sine", 0.08);
}

function tocarCamera() {
  tocarTom(196, 0.22, 0.032, "sine", 0);
  tocarTom(261.63, 0.28, 0.028, "sine", 0.06);
}

function tocarFavorito(ativo) {
  if (ativo) {
    tocarTom(392, 0.18, 0.045, "sine", 0);
    tocarTom(523.25, 0.26, 0.048, "triangle", 0.065);
  } else {
    tocarTom(440, 0.16, 0.04, "sine", 0);
    tocarTom(329.63, 0.2, 0.035, "sine", 0.06);
  }
}

function tocarVarredura(freqInicio, freqFim, duracao = 0.55, volume = 0.055, onda = "sine") {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  if (c.state === "suspended") c.resume().catch(() => {});
  const agora = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = onda;
  o.frequency.setValueAtTime(freqInicio, agora);
  o.frequency.exponentialRampToValueAtTime(Math.max(freqFim, 24), agora + duracao);
  g.gain.setValueAtTime(0.0001, agora);
  g.gain.exponentialRampToValueAtTime(volume, agora + duracao * 0.28);
  g.gain.exponentialRampToValueAtTime(0.0001, agora + duracao);
  o.connect(g);
  g.connect(masterGain);
  o.start(agora);
  o.stop(agora + duracao + 0.05);
}

function tocarTransicaoAnomalia(direcao = "entrar") {
  if (direcao === "mergulhar") {
    tocarVarredura(130, 340, 0.65, 0.05, "sine");
    tocarTom(440, 0.48, 0.032, "triangle", 0.16);
    return;
  }
  if (direcao === "sair") {
    tocarVarredura(310, 96, 0.52, 0.048, "sine");
    tocarTom(164.81, 0.35, 0.028, "sine", 0.08);
    return;
  }
  tocarVarredura(92, 220, 0.6, 0.042, "triangle");
  tocarTom(293.66, 0.44, 0.025, "sine", 0.14);
}

function tocarPulsoAnomalia(tipo = "anomalia", invertido = false) {
  if (tipo === "anomalia_temporal") {
    const notas = invertido ? [587.33, 440, 293.66] : [293.66, 440, 587.33];
    notas.forEach((n, idx) => tocarTom(n, 0.26, 0.045, "triangle", idx * 0.065));
    return;
  }
  if (tipo === "anomalia_gravidade") {
    tocarVarredura(160, 42, 0.72, 0.075, "sine");
    tocarTom(73.42, 0.55, 0.042, "triangle", 0.1);
    return;
  }
  if (tipo === "anomalia_cristal") {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, idx) =>
      tocarTom(n, 0.48, 0.036 - idx * 0.004, "sine", idx * 0.055)
    );
    return;
  }
  tocarVarredura(180, 360, 0.4, 0.045, "sine");
  tocarTom(329.63, 0.34, 0.038, "triangle", 0.08);
}

function tocarPulsoClima(clima = "calmo") {
  if (clima === "tempestade") {
    tocarVarredura(110, 38, 0.85, 0.06, "triangle");
    return;
  }
  if (clima === "pulso") {
    tocarTom(392, 0.42, 0.035, "sine", 0);
    tocarTom(587.33, 0.52, 0.03, "sine", 0.09);
    return;
  }
  if (clima === "neblina") {
    tocarVarredura(140, 118, 0.5, 0.03, "sine");
    return;
  }
  tocarTom(246.94, 0.28, 0.028, "sine", 0);
}

function tocarMapa(tipo, nivel = 0) {
  const escalas = {
    foco: [220, 277.18],
    selecionar: [261.63, 329.63, 392],
    modo: [174.61, 233.08],
    abrir: [146.83, 220, 293.66, 440],
  };
  const notas = escalas[tipo] || escalas.foco;
  const multiplicador = 1 + Math.min(Math.max(Number(nivel) || 0, 0), 5) * 0.035;
  notas.forEach((nota, index) => tocarTom(nota * multiplicador, tipo === "abrir" ? 0.62 : 0.24, tipo === "foco" ? 0.035 : 0.06, tipo === "abrir" ? "triangle" : "sine", index * 0.045));
}

function tocarPorta() {
  tocarTom(120, 0.5, 0.25, "sine");
  tocarTom(45, 0.5, 0.14, "sine", 0.02);
}

function volumeDaCena(cena) {
  return cena === "mapa" ? 0.28 : 0.34;
}

function iniciarMusica() {
  const c = getCtx();
  if (!c || musica) return;
  musica = new Audio("/audio/doorverse-suspense.mp3");
  musica.loop = true;
  musica.volume = volumeDaCena(cenaAtual);
  musica.playbackRate = cenaAtual === "mapa" ? 0.96 : 1;
  musica.preload = "auto";
  musica.addEventListener("canplay", () => {
    if (!muted) musica.play().catch(() => {});
  }, { once: true });
  if (!muted) musica.play().catch(() => {});
}

function pararMusica() {
  if (!musica) return;
  musica.pause();
  musica.currentTime = 0;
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
    if (c?.state === "suspended") await c.resume().catch(() => {});
    iniciarMusica();
    if (masterGain && c) masterGain.gain.setTargetAtTime(muted ? 0 : 1, c.currentTime, 0.05);
    if (muted) {
      pararAmbiente();
      pararMusica();
    } else {
      if (ambienteAtual) iniciarAmbiente(ambienteAtual);
      musica?.play().catch(() => {});
    }
    notify();
  },
  async toggle() {
    await this.setMuted(!muted);
  },
  setCena(cena) {
    cenaAtual = cena || "corredor";
    if (musica) {
      musica.volume = volumeDaCena(cenaAtual);
      musica.playbackRate = cenaAtual === "mapa" ? 0.96 : 1;
    }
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
  mapaFoco(nivel = 0) {
    tocarMapa("foco", nivel);
  },
  mapaSelecionar(nivel = 0) {
    tocarMapa("selecionar", nivel);
  },
  mapaModo(nivel = 0) {
    tocarMapa("modo", nivel);
  },
  mapaAbrir() {
    tocarMapa("abrir");
  },
  mapaDesbloquear() {
    tocarDesbloqueio();
  },
  mapaBloqueado() {
    tocarBloqueado();
  },
  mapaCamera() {
    tocarCamera();
  },
  mapaFavorito(ativo = true) {
    tocarFavorito(ativo);
  },
  transicaoAnomalia(direcao = "entrar") {
    tocarTransicaoAnomalia(direcao);
  },
  pulsoAnomalia(tipo = "anomalia", invertido = false) {
    tocarPulsoAnomalia(tipo, invertido);
  },
  pulsoClima(clima = "calmo") {
    tocarPulsoClima(clima);
  },
  porta() {
    tocarPorta();
  },
};
