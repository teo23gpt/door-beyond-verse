import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const esquema = {
  type: 'object',
  properties: {
    nome: { type: 'string', description: 'Nome curto e evocativo da realidade (2 a 5 palavras)' },
    subtitulo: { type: 'string', description: 'Uma linha de subtítulo, no máximo 12 palavras' },
    divergencia: { type: 'string', description: 'O desvio histórico/científico que criou esta linha do tempo, em 1 ou 2 frases' },
    descricao: { type: 'string', description: 'Retrato sensorial do mundo: arquitetura, céu, som, cheiro, como as pessoas vivem. 3 a 5 frases.' },
    historia: { type: 'string', description: 'A história viva deste mundo: o que está em jogo agora, quais forças se enfrentam, para onde o mundo caminha. 3 a 5 frases.' },
    personagens: {
      type: 'array',
      description: 'Dois a três personagens que habitam este mundo',
      items: {
        type: 'object',
        properties: {
          nome: { type: 'string', description: 'Nome do personagem' },
          papel: { type: 'string', description: 'Quem ele é neste mundo e como se cruza com o viajante, em 1 frase' }
        },
        required: ['nome', 'papel']
      }
    },
    desafio: { type: 'string', description: 'O desafio único que o viajante enfrenta ao chegar: uma escolha, um enigma, um perigo ou um dilema moral. 2 a 3 frases.' },
    escolhas: {
      type: 'array',
      description: 'Duas ou três escolhas que o viajante pode fazer diante do desafio',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Identificador curto: "a", "b" ou "c"' },
          texto: { type: 'string', description: 'A ação que o viajante toma, em primeira pessoa, 1 frase' },
          consequencia: { type: 'string', description: 'O que acontece imediatamente ao escolher, 1 frase' },
          destino: { type: 'string', description: 'A premissa do mundo que esta escolha abre, 1 a 2 frases. Servirá de semente para a próxima realidade.' }
        },
        required: ['id', 'texto', 'consequencia', 'destino']
      }
    },
    eu_alternativo: { type: 'string', description: 'Quem o viajante é neste mundo: profissão, rotina, o que ganhou e o que perdeu. 2 a 4 frases.' },
    atmosfera: { type: 'array', items: { type: 'string' }, description: 'Três palavras-chave de atmosfera' },
    frase: { type: 'string', description: 'Uma frase de efeito sussurrada por alguém deste mundo' },
    cor: { type: 'string', description: 'Cor hex dominante da luz deste mundo, formato #rrggbb' },
    estabilidade: { type: 'number', description: 'Estabilidade desta realidade de 0 a 100' },
    habilidades: {
      type: 'array',
      description: 'Duas habilidades únicas que este mundo oferece ao viajante',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Identificador curto: "h1" ou "h2"' },
          nome: { type: 'string', description: 'Nome curto da habilidade, 2 a 4 palavras' },
          descricao: { type: 'string', description: 'O que a habilidade permite fazer, 1 frase' },
          condicao: { type: 'string', description: 'Como se conquista esta habilidade neste mundo, 1 frase' }
        },
        required: ['id', 'nome', 'descricao', 'condicao']
      }
    }
  },
  required: ['nome', 'subtitulo', 'divergencia', 'descricao', 'historia', 'personagens', 'desafio', 'escolhas', 'eu_alternativo', 'atmosfera', 'frase', 'cor', 'estabilidade', 'habilidades']
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const numero = Number(body?.numero);
    if (!Number.isFinite(numero) || numero < 1 || numero > 999) {
      return Response.json({ error: 'Número da porta inválido' }, { status: 400 });
    }
    const semente = typeof body?.semente === 'string' ? body.semente.slice(0, 400).trim() : '';
    const evitar = Array.isArray(body?.evitar)
      ? body.evitar.slice(0, 12).map((n) => String(n).slice(0, 60))
      : [];

    const evitarTexto = evitar.length
      ? `Não repita nem se aproxime destes mundos já visitados: ${evitar.join('; ')}.`
      : '';

    const origemTexto = semente
      ? `Esta realidade é o desdobramento de uma escolha feita no mundo anterior. Construa o mundo a partir desta premissa, levando-a às suas últimas consequências: "${semente}". A divergência deve ser a raiz disso.`
      : 'Esta é a primeira porta do corredor. Crie a realidade inicial, livre e original.';

    const prompt = `Você é o narrador de um simulador de realidades paralelas no estilo do livro "Matéria Escura", de Blake Crouch.

O viajante está abrindo a porta número ${numero} de um corredor infinito. Atrás de cada porta existe uma versão inteira do mundo, resultado de uma única escolha diferente.

${origemTexto}

Crie UMA realidade inédita, coerente internamente e com tom cinematográfico, melancólico e inteligente. Nada de fantasia mágica: o desvio deve soar científico, histórico ou pessoal, plausível o suficiente para dar arrepio.

Regras:
- Cada mundo tem consequência: algo se ganhou, algo se perdeu. Nada de utopia perfeita nem apocalipse genérico.
- A história precisa ter conflito vivo e tensão: forças em oposição, algo em risco agora.
- Os personagens devem ser gente concreta deste mundo. Cada um se cruza com o viajante de um jeito.
- O desafio é o que o viajante enfrenta ao atravessar a porta: uma escolha, enigma ou dilema, específico deste mundo.
- As escolhas são caminhos reais e diferentes que o viajante pode tomar diante do desafio. Cada escolha abre um mundo futuro distinto, descrito em "destino". Os destinos devem levar a realidades bem diferentes entre si.
- A versão alternativa do viajante deve ser reconhecível, mas visivelmente moldada por esse mundo.
- Escreva em português do Brasil, segunda pessoa para o viajante ("você").
- A descrição e a história devem ter imagens concretas e sensoriais, não adjetivos vagos.
- A cor deve combinar com a luz dominante descrita.
- O mundo oferece duas habilidades únicas, ligadas à sua física, cultura ou divergência, que o viajante pode conquistar ao dominar a realidade. Cada habilidade tem nome, descrição e uma condição de conquista específica deste mundo.
${evitarTexto}`;

    const mundo = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: esquema
    });

    if (!mundo || !mundo.nome) {
      return Response.json({ error: 'Não foi possível estabilizar a realidade' }, { status: 502 });
    }

    const cena = `${mundo.descricao || mundo.nome}`.slice(0, 420);
    const imagem = await base44.asServiceRole.integrations.Core.GenerateImage({
      prompt: `Cinematic film still from a parallel-universe story. ${cena} Mood: "${mundo.subtitulo || ''}". Dominant light color ${mundo.cor || '#c99a5b'}. Shot on 35mm anamorphic, deep shadows, volumetric haze, atmospheric depth, desaturated palette with one warm light source, no text, no lettering, no watermark, photographic realism.`
    });

    const escolhas = Array.isArray(mundo.escolhas)
      ? mundo.escolhas.slice(0, 3).map((e, i) => ({
          id: (e.id || String.fromCharCode(97 + i)).slice(0, 3),
          texto: e.texto || '',
          consequencia: e.consequencia || '',
          destino: e.destino || ''
        })).filter((e) => e.texto && e.destino)
      : [];

    return Response.json({
      realidade: {
        nome: mundo.nome,
        subtitulo: mundo.subtitulo || '',
        divergencia: mundo.divergencia || '',
        descricao: mundo.descricao || '',
        historia: mundo.historia || '',
        personagens: Array.isArray(mundo.personagens)
          ? mundo.personagens.slice(0, 3).map((p) => ({ nome: p.nome || '', papel: p.papel || '' })).filter((p) => p.nome)
          : [],
        desafio: mundo.desafio || '',
        escolhas,
        eu_alternativo: mundo.eu_alternativo || '',
        atmosfera: Array.isArray(mundo.atmosfera) ? mundo.atmosfera.slice(0, 4) : [],
        frase: mundo.frase || '',
        cor: /^#[0-9a-fA-F]{6}$/.test(mundo.cor || '') ? mundo.cor : '#c99a5b',
        estabilidade: Math.max(0, Math.min(100, Math.round(Number(mundo.estabilidade) || 50))),
        habilidades: Array.isArray(mundo.habilidades)
          ? mundo.habilidades.slice(0, 2).map((h, i) => ({
              id: (h.id || `h${i + 1}`).slice(0, 4),
              nome: h.nome || '',
              descricao: h.descricao || '',
              condicao: h.condicao || ''
            })).filter((h) => h.nome)
          : [],
        desafio_vencido: false,
        imagem_url: imagem?.url || ''
      }
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}