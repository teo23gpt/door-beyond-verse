export const CLIMAS_AMBIENTE = [
  { id: "calmo", label: "Calmo" },
  { id: "neblina", label: "Neblina densa" },
  { id: "tempestade", label: "Tempestade" },
  { id: "pulso", label: "Pulso cósmico" },
];

export const DESCRICAO_TIPOS = {
  cidade: {
    titulo: "Metrópole em vigília",
    mecanica: "Clique na cena para irradiar um pulso pela torre central",
    climaPadrao: "neblina",
  },
  oceano: {
    titulo: "Oceano suspenso",
    mecanica: "Mova o cursor para agitar as correntes aéreas",
    climaPadrao: "tempestade",
  },
  estacao: {
    titulo: "Estação de trânsito",
    mecanica: "Clique na cena para disparar ressonância nos arcos",
    climaPadrao: "calmo",
  },
  anomalia: {
    titulo: "Anomalia de núcleo",
    mecanica: "Clique na cena para expandir a onda de choque orbital",
    climaPadrao: "pulso",
  },
  anomalia_temporal: {
    titulo: "Anomalia · Fenda Temporal",
    mecanica: "Clique na anomalia para inverter o fluxo do tempo",
    climaPadrao: "pulso",
  },
  anomalia_gravidade: {
    titulo: "Anomalia · Poço Gravitacional",
    mecanica: "Aproxime o cursor para atrair matéria ou clique para pulsar",
    climaPadrao: "tempestade",
  },
  anomalia_cristal: {
    titulo: "Anomalia · Matriz Prismática",
    mecanica: "Clique para propagar ondas de luz pelos prismas",
    climaPadrao: "calmo",
  },
};

export function tipoDeMundo(realidade) {
  const texto = `${realidade?.nome || ""} ${(realidade?.atmosfera || []).join(" ")} ${realidade?.divergencia || ""} ${realidade?.subtitulo || ""}`.toLowerCase();
  if (/observatório|superposição|relógio|temporal|tempo|biblioteca|futuro/.test(texto)) return "anomalia_temporal";
  if (/partidas|cais|fenda|singularidade|gravidade|abismo|horizonte|vazio|alerta/.test(texto)) return "anomalia_gravidade";
  if (/torre dos sonhos|cristal|prisma|espelho|farol|sinal|jardim/.test(texto)) return "anomalia_cristal";
  if (/oceano|mar|sal|azul|corrente|água/.test(texto)) return "oceano";
  if (/cidade|metrópole|âmbar|vigília|torre/.test(texto)) return "cidade";
  if (/estação|trilho|trem/.test(texto)) return "estacao";
  return "anomalia";
}

export function descreverAmbiente(realidade, estabilidade = 60) {
  const tipo = tipoDeMundo(realidade);
  const meta = DESCRICAO_TIPOS[tipo] || DESCRICAO_TIPOS.anomalia;
  const climaSugerido = estabilidade < 40 ? "tempestade" : meta.climaPadrao;
  return { tipo, ...meta, climaSugerido };
}
