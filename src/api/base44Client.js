import { createClient } from '@base44/sdk';
import { appParams } from '@/lib/app-params';

const remoteClient = createClient({
  appId: appParams.appId,
  token: appParams.token,
  functionsVersion: appParams.functionsVersion,
  serverUrl: '',
  appBaseUrl: appParams.appBaseUrl,
});

const STORAGE_KEY = 'door-beyond-verse-state-v1';
const now = () => new Date().toISOString();
const uid = (prefix) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`;

const seed = {
  Realidade: [
    {
      id: 'realidade-001', numero_porta: 1, codigo: 'PORTA 001', nome: 'A cidade que dorme de olhos abertos',
      subtitulo: 'Uma metrópole silenciosa sob um céu âmbar', divergencia: 'Nesta realidade, ninguém aprendeu a sonhar.',
      descricao: 'As avenidas continuam acesas, mas todos caminham como se obedecessem a uma lembrança que não é sua. Nos prédios, relógios marcam horas diferentes e as janelas respiram em uníssono.',
      historia: 'Você encontra uma versão sua que coleciona sonhos alheios em pequenas caixas de fósforo.',
      personagens: [{ nome: 'Iara-07', papel: 'A arquivista dos sonhos que nunca nasceram.' }],
      desafio: 'Escolha qual memória devolver à cidade: a primeira ou a última.',
      escolhas: [
        { id: 'luz', texto: 'Acender a torre central.', consequencia: 'A cidade lembrará como sonhar.', destino: 'cidade-luz' },
        { id: 'eco', texto: 'Seguir o eco sob a estação.', consequencia: 'Você encontra uma porta que não deveria existir.', destino: 'estacao-eco' },
      ],
      eu_alternativo: 'Seu outro eu oferece uma caixa vazia. Diz que o conteúdo é você antes de escolher.',
      atmosfera: ['silêncio', 'âmbar', 'vigília'], frase: 'Toda realidade começa com uma pequena desobediência.', cor: '#c99a5b', estabilidade: 72,
      habilidades: [{ id: 'ouvir-portas', nome: 'Ouvir as portas', descricao: 'Perceba qual escolha está escondendo uma passagem.', condicao: 'Vencer o desafio da memória.' }], desafio_vencido: false, visitada: true, origem_id: null, created_date: now(),
    },
    {
      id: 'realidade-002', numero_porta: 2, codigo: 'PORTA 002', nome: 'O oceano acima', subtitulo: 'A gravidade é apenas uma sugestão', divergencia: 'O mar subiu e agora cobre o céu.',
      descricao: 'Peixes atravessam as nuvens como pássaros e as casas foram ancoradas ao chão por cabos de cobre. Cada respiração tem gosto de sal.',
      historia: 'Você aprendeu a nadar antes de aprender a andar.', personagens: [{ nome: 'Noa', papel: 'Cartógrafa das correntes aéreas.' }], desafio: 'Atravesse a correnteza sem esquecer onde fica o chão.', escolhas: [{ id: 'mergulho', texto: 'Mergulhar para cima.', consequencia: 'O horizonte se abre sob seus pés.', destino: 'correnteza' }], eu_alternativo: 'Seu outro eu vive em uma bóia e jura que o mundo sempre foi assim.', atmosfera: ['sal', 'vertigem', 'azul'], frase: 'O alto também pode ser profundo.', cor: '#5ca8b8', estabilidade: 61, habilidades: [{ id: 'bussola-mare', nome: 'Bússola de maré', descricao: 'Lê a direção das correntes antes que mudem.', condicao: 'Vencer o desafio da memória.' }], desafio_vencido: false, visitada: false, origem_id: null, created_date: now(),
    },
    {
      id: 'realidade-003', numero_porta: 3, codigo: 'PORTA 003', nome: 'A torre dos sonhos despertos', subtitulo: 'Farol metálico acima da metrópole em vigília', divergencia: 'Quando a torre central acendeu, os sonhos passaram a orbitar a cidade como satélites.',
      descricao: 'Passarelas de aço escovado conectam antenas de vidro onde memórias descartadas pulsam em luz ciano. Cada andar guarda um horário que o resto do mundo pulou.',
      historia: 'Iara-07 deixou as chaves da cúpula sobre o console, esperando alguém capaz de sustentar a frequência sem fechar os olhos.',
      personagens: [{ nome: 'Iara-07', papel: 'Guardiã da frequência central.' }, { nome: 'O Sintonizador', papel: 'Voz que responde apenas em ecos metálicos.' }],
      desafio: 'Sincronize a torre antes que os sonhos devolvidos se dispersem no horizonte.',
      escolhas: [
        { id: 'avancar', texto: 'Transmitir o pulso para o observatório do eco.', consequencia: 'Uma terceira camada da cadeia se alinha no espaço profundo.', destino: 'observatorio-eco' },
        { id: 'escutar', texto: 'Abrir o arquivo silencioso da base.', consequencia: 'Um ramo esquecido volta a respirar.', destino: 'arquivo-silencioso' },
      ],
      eu_alternativo: 'Seu outro eu ajusta os espelhos da torre e diz que você sempre volta quando a luz muda de cor.',
      atmosfera: ['torre', 'ciano', 'sinal', 'vigília'], frase: 'O que não é sonhado procura outra arquitetura para existir.', cor: '#34dbe5', estabilidade: 78,
      habilidades: [{ id: 'eco-farol', nome: 'Ressonância de farol', descricao: 'Revela rotas ocultas entre etapas consecutivas do mapa.', condicao: 'Vencer o desafio desta torre.' }],
      desafio_vencido: false, visitada: false, origem_id: 'realidade-001', porta_origem: 'luz', requer_desafio_origem: true, created_date: now(),
    },
    {
      id: 'realidade-004', numero_porta: 4, codigo: 'PORTA 004', nome: 'O cais das correntes partidas', subtitulo: 'Zona de baixa estabilidade sob maré invertida', divergencia: 'Os cabos de cobre se romperam e metade do horizonte ficou suspensa em queda lenta.',
      descricao: 'Plataformas metálicas flutuam inclinadas entre gotas que sobem para o escuro. Alarmes âmbar piscam em ritmo irregular nas docas suspensas.',
      historia: 'Noa marcou este cais em vermelho no caderno: quem atravessa sem estabilizar o núcleo escuta o próprio nome chegando atrasado.',
      personagens: [{ nome: 'Noa', papel: 'Cartógrafa das correntes aéreas.' }],
      desafio: 'Contenha a instabilidade do cais antes que o vínculo com o oceano acima se rompa.',
      escolhas: [
        { id: 'ancorar', texto: 'Reforçar os cabos da doca norte.', consequencia: 'Uma passagem lateral surge entre as nuvens densas.', destino: 'doca-norte' },
      ],
      eu_alternativo: 'Seu outro eu segura um relógio parado há três marés e pergunta se você ouviu o estalo do cabo.',
      atmosfera: ['sal', 'fenda', 'maré', 'alerta'], frase: 'Toda instabilidade é uma porta pedindo âncora.', cor: '#e06c55', estabilidade: 34,
      habilidades: [{ id: 'ancora-mare', nome: 'Âncora de maré', descricao: 'Reduz o desgaste de realidades frágeis ao abrir novos ramos.', condicao: 'Estabilizar esta realidade acima de 40%.' }],
      desafio_vencido: false, visitada: true, origem_id: 'realidade-002', porta_origem: 'mergulho', requer_desafio_origem: false, created_date: now(),
    },
    {
      id: 'realidade-005', numero_porta: 5, codigo: 'PORTA 005', nome: 'O observatório do eco', subtitulo: 'Estação orbital onde decisões coexistem em superposição', divergencia: 'Aqui, cada porta aberta em outras etapas deixa um rastro luminoso visível a olho nu.',
      descricao: 'Anéis concêntricos de metal escuro giram ao redor de um núcleo violeta-ciano. Telescópios apontam não para estrelas, mas para versões anteriores da sua própria jornada.',
      historia: 'O observatório só responde quando as etapas anteriores atingem coerência suficiente.',
      personagens: [{ nome: 'A Testemunha', papel: 'Observadora da terceira etapa.' }],
      desafio: 'Mantenha duas lembranças opostas estáveis ao mesmo tempo.',
      escolhas: [
        { id: 'convergir', texto: 'Cruzar o limiar da decoerência.', consequencia: 'Uma nova etapa da física do portal se revela.', destino: 'limiar-decoerencia' },
      ],
      eu_alternativo: 'Seu outro eu aponta para o mapa celeste e mostra que todas as suas rotas terminam olhando de volta para você.',
      atmosfera: ['estação', 'eco', 'superposição', 'cosmos'], frase: 'Observar o caminho também altera o destino.', cor: '#9b7cff', estabilidade: 84,
      habilidades: [{ id: 'leitura-convergencia', nome: 'Leitura de convergência', descricao: 'Permite prever o peso narrativo da próxima bifurcação.', condicao: 'Vencer o desafio do observatório.' }],
      desafio_vencido: false, visitada: false, origem_id: 'realidade-003', porta_origem: 'avancar', requer_desafio_origem: true, created_date: now(),
    },
  ],
  Artefato: [
    { id: 'artefato-001', nome: 'Caixa de fósforos vazia', tipo: 'item', descricao: 'Uma caixa que pesa mais quando você mente.', raridade: 'incomum', uso_investigacao: 'Indica quando uma testemunha omite uma memória.', origem_mundo: 'A cidade que dorme de olhos abertos', origem_codigo: 'PORTA 001', realidade_id: 'realidade-001', cor: '#c99a5b', created_date: now() },
  ],
  Dossie: [],
};

function loadState() {
  if (typeof window === 'undefined') return structuredClone(seed);
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.Realidade)) {
      const ids = new Set(saved.Realidade.map((item) => item.id));
      const temCadeia = saved.Realidade.some((item) => Boolean(item.origem_id));
      if (!temCadeia && saved.Realidade.length <= 2 && ids.has('realidade-001') && ids.has('realidade-002')) {
        const extras = seed.Realidade.filter((item) => !ids.has(item.id));
        const mesclado = {
          ...saved,
          Realidade: [
            ...saved.Realidade.map((item) =>
              item.id === 'realidade-001' && item.visitada === undefined ? { ...item, visitada: true } : item
            ),
            ...extras,
          ],
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(mesclado));
        return mesclado;
      }
      return saved;
    }
  } catch {}
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
  return structuredClone(seed);
}

let state = loadState();
const persist = () => typeof window !== 'undefined' && window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
const matches = (item, filters = {}) => Object.entries(filters).every(([key, value]) => item[key] === value);
const sortItems = (items, options = {}) => {
  const sort = options.sort || '';
  const desc = sort.startsWith('-');
  const key = desc ? sort.slice(1) : sort;
  return [...items].sort((a, b) => {
    if (!key) return 0;
    const av = a[key] ?? 0; const bv = b[key] ?? 0;
    return (av > bv ? 1 : av < bv ? -1 : 0) * (desc ? -1 : 1);
  }).slice(0, options.limit || 100);
};

function entityApi(name) {
  return {
    async filter(filters = {}, options = {}) { return { items: sortItems(state[name].filter((item) => matches(item, filters)), options) }; },
    async get(id) { const item = state[name].find((entry) => entry.id === id); if (!item) throw new Error('not found'); return item; },
    async create(payload) { const item = { ...payload, id: payload.id || uid(name.toLowerCase()), created_date: payload.created_date || now() }; state[name].push(item); persist(); return item; },
    async bulkCreate(payloads) { const created = await Promise.all(payloads.map((payload) => this.create(payload))); return created; },
    async update(id, patch) { const index = state[name].findIndex((entry) => entry.id === id); if (index < 0) throw new Error('not found'); state[name][index] = { ...state[name][index], ...patch }; persist(); return state[name][index]; },
    async delete(id) { state[name] = state[name].filter((entry) => entry.id !== id); persist(); return { success: true }; },
  };
}

function localFunction(name, payload = {}) {
  if (name === 'abrirPorta') {
    const numero = payload.numero || state.Realidade.length + 1;
    const templates = [
      ['A biblioteca dos futuros', 'Todos os livros foram escritos amanhã.', '#9a78c7'],
      ['A estação sem chegada', 'Trens passam levando versões suas que desistiram.', '#b76565'],
      ['O jardim das decisões', 'Cada flor guarda uma escolha que você não fez.', '#6d9c78'],
    ];
    const [nome, divergencia, cor] = templates[Math.abs(numero - 1) % templates.length];
    return { realidade: { nome, subtitulo: 'Uma anomalia recém-aberta no corredor', divergencia, descricao: 'A paisagem parece reconhecer seus passos. Há marcas no chão, mas nenhuma delas aponta para trás.', historia: 'Você sente que este mundo esperava por você antes que a porta fosse construída.', personagens: [{ nome: 'A testemunha', papel: 'Alguém que se lembra de todas as versões.' }], desafio: 'Escolha uma direção e aceite perder as outras.', escolhas: [{ id: 'avancar', texto: 'Avançar sem olhar para trás.', consequencia: 'A porta seguinte se aproxima.', destino: 'avanco' }, { id: 'observar', texto: 'Observar a anomalia.', consequencia: 'A realidade revela uma segunda camada.', destino: 'observacao' }], eu_alternativo: 'Seu outro eu deixou uma frase na parede: não confie na primeira versão do mundo.', atmosfera: ['anomalia', 'futuro', 'eco'], frase: 'O impossível também deixa pegadas.', cor, estabilidade: 68, habilidades: [{ id: `eco-${numero}`, nome: 'Ressonância de passagem', descricao: 'Estabiliza novas bifurcações ligadas a esta coordenada.', condicao: 'Vencer um desafio neste mundo.' }], desafio_vencido: false, visitada: false, origem_id: payload.origem_id || null } };
  }
  if (name === 'gerarDossie') return { dossie: { numero: payload.numero, titulo: 'O caso da porta entreaberta', vitima_nome: 'A visitante sem sombra', vitima_idade: '29', vitima_contexto: 'Encontrada no corredor entre duas realidades.', relato: 'Uma porta foi encontrada aberta por dentro. Três testemunhas afirmam ter visto a visitante, mas cada depoimento descreve um rosto diferente.', suspeitos: [{ id: 's1', nome: 'Iara-07', relacao: 'Arquivista', alibi: 'Estava na torre central.', motivo: 'Queria recuperar um sonho.', depoimento: 'Eu só guardei o que me pediram.' }, { id: 's2', nome: 'Noa', relacao: 'Cartógrafa', alibi: 'Mapeava as correntes.', motivo: 'Precisava de uma nova rota.', depoimento: 'A correnteza nunca mente.' }, { id: 's3', nome: 'A testemunha', relacao: 'Viajante', alibi: 'Diz não ter sombra.', motivo: 'Ninguém sabe.', depoimento: 'A porta não estava aberta. Você que chegou tarde.' }], evidencias: [{ id: 'e1', titulo: 'Fósforo queimado', descricao: 'Ainda conserva calor.' }, { id: 'e2', titulo: 'Mapa incompleto', descricao: 'Uma rota foi apagada à mão.' }], culpado_id: 's3', solucao: 'A testemunha apagou a própria passagem para permanecer entre mundos.', reflexao: 'Investigar também é escolher qual versão merece continuar existindo.', status: 'aberto' } };
  if (name === 'coletarArtefato') return { artefatos: [{ nome: 'Fragmento de horizonte', tipo: 'item', descricao: 'Uma lasca azul que aponta sempre para o impossível.', raridade: 'raro', uso_investigacao: 'Revela caminhos ocultos em mapas.', origem_mundo: 'Mundo atual', origem_codigo: 'PORTA', cor: '#5ca8b8', realidade_id: payload.realidade_id }] };
  if (name === 'orientarGuia') return { resposta: 'Observe a estabilidade antes de escolher. Mundos frágeis escondem atalhos, mas cobram caro por eles.' };
  if (name === 'conversarEuAlternativo') return { resposta: 'Eu já fiz essa escolha. A parte difícil não foi perder um mundo; foi continuar chamando o que restou de casa.' };
  return {};
}

const localClient = {
  app: { async getPublicSettings() { return { id: 'standalone', public_settings: {} }; } },
  auth: { async me() { return { id: 'traveler', name: 'Viajante', email: 'viajante@corredor.local' }; }, logout() {}, redirectToLogin() {}, },
  entities: { Realidade: entityApi('Realidade'), Artefato: entityApi('Artefato'), Dossie: entityApi('Dossie') },
  functions: { async invoke(name, payload) { return { data: localFunction(name, payload) }; } },
};

export const base44 = appParams.appId ? remoteClient : localClient;
