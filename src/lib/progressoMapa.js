const STORAGE_KEY = "door-beyond-verse-progresso-v1";
const listeners = new Set();

export const ESTADOS_FASE = {
  descoberta: {
    id: "descoberta",
    label: "Descoberta",
    curto: "Descoberta",
    descricao: "Coordenada mapeada no corredor, aguardando a primeira travessia.",
    cor: "#5ca8b8",
    hex: 0x5ca8b8,
  },
  visitada: {
    id: "visitada",
    label: "Visitada",
    curto: "Visitada",
    descricao: "Realidade já atravessada; desafios ainda em aberto.",
    cor: "#c99a5b",
    hex: 0xc99a5b,
  },
  concluida: {
    id: "concluida",
    label: "Desafio concluído",
    curto: "Concluída",
    descricao: "Ressonância estabilizada e conexões derivadas liberadas.",
    cor: "#34dbe5",
    hex: 0x34dbe5,
  },
  instavel: {
    id: "instavel",
    label: "Instável",
    curto: "Instável",
    descricao: "Estabilidade abaixo de 40%. Conclua um desafio para conter a fenda.",
    cor: "#e06c55",
    hex: 0xe06c55,
  },
  bloqueada: {
    id: "bloqueada",
    label: "Bloqueada",
    curto: "Bloqueada",
    descricao: "Conexão selada até vencer o desafio da realidade de origem.",
    cor: "#7a8699",
    hex: 0x5c6778,
  },
};

export const ORDEM_ESTADOS = ["concluida", "visitada", "descoberta", "instavel", "bloqueada"];

function estadoInicial() {
  return {
    favoritos: {},
    notas: {},
    visitadas: {},
    desafiosConcluidos: {},
    conexoesDesbloqueadas: {},
    rotaAtiva: {
      selecionadaId: null,
      caminhoIds: [],
      proximoId: null,
      atualizadaEm: null,
    },
    preferenciasMapa: {
      mostrarLabels: true,
      filtroEstado: "todos",
      apenasFavoritos: false,
    },
  };
}

function normalizarProgresso(bruto) {
  const base = estadoInicial();
  if (!bruto || typeof bruto !== "object") return base;
  return {
    favoritos: bruto.favoritos && typeof bruto.favoritos === "object" ? { ...bruto.favoritos } : {},
    notas: bruto.notas && typeof bruto.notas === "object" ? { ...bruto.notas } : {},
    visitadas: bruto.visitadas && typeof bruto.visitadas === "object" ? { ...bruto.visitadas } : {},
    desafiosConcluidos:
      bruto.desafiosConcluidos && typeof bruto.desafiosConcluidos === "object"
        ? { ...bruto.desafiosConcluidos }
        : {},
    conexoesDesbloqueadas:
      bruto.conexoesDesbloqueadas && typeof bruto.conexoesDesbloqueadas === "object"
        ? { ...bruto.conexoesDesbloqueadas }
        : {},
    rotaAtiva: {
      ...base.rotaAtiva,
      ...(bruto.rotaAtiva && typeof bruto.rotaAtiva === "object" ? bruto.rotaAtiva : {}),
      caminhoIds: Array.isArray(bruto.rotaAtiva?.caminhoIds) ? [...bruto.rotaAtiva.caminhoIds] : [],
    },
    preferenciasMapa: {
      ...base.preferenciasMapa,
      ...(bruto.preferenciasMapa && typeof bruto.preferenciasMapa === "object" ? bruto.preferenciasMapa : {}),
    },
  };
}

export function carregarProgresso() {
  if (typeof window === "undefined") return estadoInicial();
  try {
    const salvo = window.localStorage.getItem(STORAGE_KEY);
    if (!salvo) return estadoInicial();
    return normalizarProgresso(JSON.parse(salvo));
  } catch {
    return estadoInicial();
  }
}

let cacheProgresso = carregarProgresso();

function emitir(proximo) {
  cacheProgresso = normalizarProgresso(proximo);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cacheProgresso));
    } catch {
      /* localStorage indisponível ou cheio */
    }
  }
  listeners.forEach((fn) => {
    try {
      fn(cacheProgresso);
    } catch {
      /* noop */
    }
  });
  return cacheProgresso;
}

export function obterProgresso() {
  return cacheProgresso;
}

export function inscreverProgresso(listener) {
  listeners.add(listener);
  listener(cacheProgresso);
  const onStorage = (event) => {
    if (event.key === STORAGE_KEY) {
      cacheProgresso = carregarProgresso();
      listener(cacheProgresso);
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

export function chaveConexao(origemId, destinoId) {
  return `${origemId}:${destinoId}`;
}

export function estabilidadeRealidade(realidade) {
  return Math.max(0, Math.min(100, Number(realidade?.estabilidade) || 50));
}

export function estaDesafioConcluido(realidade, progresso = cacheProgresso) {
  if (!realidade) return false;
  if (realidade.desafio_vencido) return true;
  const registro = progresso?.desafiosConcluidos?.[realidade.id];
  return Boolean(registro?.memoria || registro?.sequencia);
}

export function foiVisitada(realidade, progresso = cacheProgresso) {
  if (!realidade) return false;
  if (realidade.visitada) return true;
  if (progresso?.visitadas?.[realidade.id]) return true;
  return estaDesafioConcluido(realidade, progresso);
}

export function motivoBloqueio(realidade, porId = {}, progresso = cacheProgresso) {
  if (!realidade || !realidade.origem_id) {
    return { bloqueada: false, origem: null, texto: "" };
  }

  const visitados = new Set();
  let atual = realidade;
  while (atual && atual.origem_id && !visitados.has(atual.id)) {
    visitados.add(atual.id);
    const pai = porId[atual.origem_id];
    if (!pai) break;

    const exigeDesafio = Boolean(atual.requer_desafio_origem || atual.bloqueada);
    const chave = chaveConexao(pai.id, atual.id);
    const liberadaLocal = Boolean(progresso?.conexoesDesbloqueadas?.[chave]);
    const paiConcluido = estaDesafioConcluido(pai, progresso);

    if (exigeDesafio && !liberadaLocal && !paiConcluido) {
      return {
        bloqueada: true,
        origem: pai,
        texto: `Conclua um desafio em ${pai.codigo || pai.nome} para liberar esta conexão.`,
      };
    }
    atual = pai;
  }

  return { bloqueada: false, origem: null, texto: "" };
}

export function estaBloqueada(realidade, porId = {}, progresso = cacheProgresso) {
  return motivoBloqueio(realidade, porId, progresso).bloqueada;
}

export function calcularEstadoFase(realidade, porId = {}, progresso = cacheProgresso) {
  if (!realidade) return "descoberta";
  if (estaBloqueada(realidade, porId, progresso)) return "bloqueada";
  if (estabilidadeRealidade(realidade) < 40) return "instavel";
  if (estaDesafioConcluido(realidade, progresso)) return "concluida";
  if (foiVisitada(realidade, progresso)) return "visitada";
  return "descoberta";
}

export function estadoConexao(deRealidade, paraRealidade, porId = {}, progresso = cacheProgresso) {
  if (!deRealidade || !paraRealidade) return "ativa";
  if (estaBloqueada(paraRealidade, porId, progresso)) return "bloqueada";
  const chave = chaveConexao(deRealidade.id, paraRealidade.id);
  const registro = progresso?.conexoesDesbloqueadas?.[chave];
  if (registro && !registro.vistaNoMapa) return "recem_desbloqueada";
  if (registro || (paraRealidade.requer_desafio_origem && estaDesafioConcluido(deRealidade, progresso))) {
    return "desbloqueada";
  }
  if (estabilidadeRealidade(paraRealidade) < 40 || estabilidadeRealidade(deRealidade) < 40) {
    return "instavel";
  }
  return "ativa";
}

export function montarCadeiaRota(ativoId, porId = {}, filhosPorOrigem = {}, progresso = cacheProgresso) {
  if (!ativoId || !porId[ativoId]) return null;

  const ancestrais = [];
  const vistos = new Set();
  let cur = ativoId;
  while (cur && !vistos.has(cur)) {
    vistos.add(cur);
    const item = porId[cur];
    if (!item) break;
    ancestrais.unshift(item);
    cur = item.origem_id;
  }

  const ordenarFilhos = (lista) =>
    [...(lista || [])].sort((a, b) => {
      const aBloq = estaBloqueada(a, porId, progresso) ? 1 : 0;
      const bBloq = estaBloqueada(b, porId, progresso) ? 1 : 0;
      if (aBloq !== bBloq) return aBloq - bBloq;
      return (Number(a.numero_porta) || 0) - (Number(b.numero_porta) || 0);
    });

  const filhosDiretos = ordenarFilhos(filhosPorOrigem[ativoId] || []);
  const salvos = progresso?.rotaAtiva?.caminhoIds || [];

  const proximos = [];
  let cursor = ativoId;
  const vistosAvanco = new Set(ancestrais.map((r) => r.id));

  while (cursor) {
    const candidatos = ordenarFilhos(filhosPorOrigem[cursor] || []).filter((c) => !vistosAvanco.has(c.id));
    if (!candidatos.length) break;
    const preferidoSalvo = candidatos.find((c) => salvos.includes(c.id));
    const escolhido = preferidoSalvo || candidatos[0];
    vistosAvanco.add(escolhido.id);
    proximos.push(escolhido);
    cursor = escolhido.id;
  }

  const caminhoCompleto = [...ancestrais, ...proximos];
  const selecionado = porId[ativoId];
  const mundoAnterior = ancestrais.length > 1 ? ancestrais[ancestrais.length - 2] : null;
  const proximoMundo = proximos[0] || null;

  return {
    selecionado,
    ancestrais,
    filhosDiretos,
    proximos,
    caminhoCompleto,
    mundoAnterior,
    proximoMundo,
  };
}

export function registrarVisita(realidadeId) {
  if (!realidadeId) return cacheProgresso;
  const atual = obterProgresso();
  if (atual.visitadas[realidadeId]) return atual;
  return emitir({
    ...atual,
    visitadas: {
      ...atual.visitadas,
      [realidadeId]: new Date().toISOString(),
    },
  });
}

export function registrarDesafioConcluido(realidadeId, tipo = "memoria", todasRealidades = []) {
  if (!realidadeId) return { progresso: cacheProgresso, desbloqueadas: [] };
  const atual = obterProgresso();
  const agora = new Date().toISOString();
  const registroAtual = atual.desafiosConcluidos[realidadeId] || {};
  const novosDesafios = {
    ...atual.desafiosConcluidos,
    [realidadeId]: {
      ...registroAtual,
      [tipo]: true,
      concluidoEm: registroAtual.concluidoEm || agora,
      ultimoTipo: tipo,
    },
  };

  const porId = {};
  (todasRealidades || []).forEach((r) => {
    porId[r.id] = r;
  });

  const novasConexoes = { ...atual.conexoesDesbloqueadas };
  const desbloqueadas = [];

  (todasRealidades || []).forEach((r) => {
    if (r.origem_id !== realidadeId) return;
    if (!r.requer_desafio_origem && !r.bloqueada) return;
    const chave = chaveConexao(realidadeId, r.id);
    if (!novasConexoes[chave]) {
      const origem = porId[realidadeId];
      const info = {
        chave,
        origemId: realidadeId,
        destinoId: r.id,
        origemCodigo: origem?.codigo || "ORIGEM",
        destinoCodigo: r.codigo || "PORTA",
        destinoNome: r.nome || "Nova realidade",
        desbloqueadaEm: agora,
        vistaNoMapa: false,
      };
      novasConexoes[chave] = info;
      desbloqueadas.push(info);
    }
  });

  const progresso = emitir({
    ...atual,
    visitadas: {
      ...atual.visitadas,
      [realidadeId]: atual.visitadas[realidadeId] || agora,
    },
    desafiosConcluidos: novosDesafios,
    conexoesDesbloqueadas: novasConexoes,
  });

  return { progresso, desbloqueadas };
}

export function obterDesbloqueiosPendentes(progresso = cacheProgresso) {
  return Object.values(progresso?.conexoesDesbloqueadas || {}).filter((item) => item && !item.vistaNoMapa);
}

export function marcarDesbloqueiosVistos() {
  const atual = obterProgresso();
  const pendentes = obterDesbloqueiosPendentes(atual);
  if (!pendentes.length) return atual;
  const atualizadas = {};
  Object.entries(atual.conexoesDesbloqueadas || {}).forEach(([chave, valor]) => {
    atualizadas[chave] = valor ? { ...valor, vistaNoMapa: true } : valor;
  });
  return emitir({
    ...atual,
    conexoesDesbloqueadas: atualizadas,
  });
}

export function alternarFavorito(realidadeId) {
  if (!realidadeId) return false;
  const atual = obterProgresso();
  const proximoValor = !atual.favoritos[realidadeId];
  const favoritos = { ...atual.favoritos };
  if (proximoValor) {
    favoritos[realidadeId] = true;
  } else {
    delete favoritos[realidadeId];
  }
  emitir({ ...atual, favoritos });
  return proximoValor;
}

export function salvarNota(realidadeId, texto) {
  if (!realidadeId) return cacheProgresso;
  const atual = obterProgresso();
  const notas = { ...atual.notas };
  if (texto && texto.trim().length > 0) {
    notas[realidadeId] = texto;
  } else {
    delete notas[realidadeId];
  }
  return emitir({ ...atual, notas });
}

export function salvarRotaAtiva({ selecionadaId, caminhoIds = [], proximoId = null }) {
  const atual = obterProgresso();
  const mesma =
    atual.rotaAtiva?.selecionadaId === selecionadaId &&
    atual.rotaAtiva?.proximoId === proximoId &&
    JSON.stringify(atual.rotaAtiva?.caminhoIds || []) === JSON.stringify(caminhoIds);
  if (mesma) return atual;
  return emitir({
    ...atual,
    rotaAtiva: {
      selecionadaId: selecionadaId || null,
      caminhoIds: [...caminhoIds],
      proximoId: proximoId || null,
      atualizadaEm: new Date().toISOString(),
    },
  });
}

export function salvarPreferenciasMapa(patch) {
  const atual = obterProgresso();
  return emitir({
    ...atual,
    preferenciasMapa: {
      ...atual.preferenciasMapa,
      ...patch,
    },
  });
}
