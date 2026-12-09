import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const esquema = {
  type: 'object',
  properties: {
    abertura: { type: 'string', description: 'Uma frase curta que abre o encontro: o eu alternativo se manifesta ao viajante. 1 frase.' },
    dialogo: {
      type: 'array',
      description: 'De quatro a seis linhas de diálogo entre o eu alternativo (que fala) e o viajante (que responde). Comece pelo eu alternativo.',
      items: {
        type: 'object',
        properties: {
          quem: { type: 'string', enum: ['eu', 'voce'], description: '"eu" = o eu alternativo fala; "voce" = o viajante responde' },
          fala: { type: 'string', description: 'A fala, em primeira pessoa, 1 a 2 frases' }
        },
        required: ['quem', 'fala']
      }
    },
    escolhas: {
      type: 'array',
      description: 'Duas a três escolhas exclusivas que só existem neste encontro, abertas pelo eu alternativo',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Identificador curto: "x", "y" ou "z"' },
          texto: { type: 'string', description: 'A ação que o viajante toma, em primeira pessoa, 1 frase' },
          consequencia: { type: 'string', description: 'O que acontece imediatamente ao escolher, 1 frase' },
          destino: { type: 'string', description: 'A premissa do mundo que esta escolha abre, 1 a 2 frases. Servirá de semente para a próxima realidade.' }
        },
        required: ['id', 'texto', 'consequencia', 'destino']
      }
    }
  },
  required: ['abertura', 'dialogo', 'escolhas']
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const realidadeId = typeof body?.realidade_id === 'string' ? body.realidade_id : '';

    let realidade = null;
    if (realidadeId) {
      realidade = await base44.asServiceRole.entities.Realidade.get(realidadeId).catch(() => null);
    }
    if (!realidade) {
      return Response.json({ error: 'Realidade não encontrada' }, { status: 404 });
    }

    const contexto = [
      `Mundo: ${realidade.nome}.`,
      realidade.subtitulo ? `Subtítulo: ${realidade.subtitulo}` : '',
      realidade.divergencia ? `Divergência: ${realidade.divergencia}` : '',
      realidade.historia ? `História: ${realidade.historia}` : '',
      realidade.desafio ? `Desafio: ${realidade.desafio}` : '',
      realidade.eu_alternativo ? `Quem é o viajante neste mundo: ${realidade.eu_alternativo}` : ''
    ].filter(Boolean).join('\n');

    const prompt = `Você é o narrador de um simulador de realidades paralelas no estilo de "Matéria Escura", de Blake Crouch.

O viajante atravessou uma porta e chegou a um mundo paralelo. Agora ele encontra a sua própria versão daquele mundo — o eu alternativo que viveu a vida que ele não viveu.

Contexto do mundo e do viajante:
${contexto}

Crie um encontro curto e incômodo entre o viajante e o seu eu alternativo. O eu alternativo revela um dilema que só existe porque aquela versão tomou um caminho diferente. O diálogo deve ser honesto, melancólico, sem villainizar o eu alternativo.

Regras:
- O eu alternativo fala em primeira pessoa. O viajante responde em primeira pessoa.
- O diálogo começa com o eu alternativo se apresentando ou dizendo algo que só aquela versão saberia.
- Termina revelando um dilema e abrindo escolhas exclusivas que só surgem deste encontro.
- As escolhas devem levar a mundos bem diferentes entre si, distintos das escolhas já existentes no mundo.
- Escreva em português do Brasil, tom cinematográfico, frases curtas e concretas.
- Os ids das escolhas devem ser "x", "y" ou "z" para não conflitar com as escolhas já existentes.`;

    const encontro = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: esquema
    });

    if (!encontro || !encontro.dialogo) {
      return Response.json({ error: 'O encontro não se concretizou' }, { status: 502 });
    }

    const escolhas = Array.isArray(encontro.escolhas)
      ? encontro.escolhas.slice(0, 3).map((e, i) => ({
          id: (e.id || ['x', 'y', 'z'][i]).slice(0, 3),
          texto: e.texto || '',
          consequencia: e.consequencia || '',
          destino: e.destino || ''
        })).filter((e) => e.texto && e.destino)
      : [];

    return Response.json({
      abertura: encontro.abertura || '',
      dialogo: encontro.dialogo.slice(0, 8).map((l) => ({
        quem: l.quem === 'voce' ? 'voce' : 'eu',
        fala: l.fala || ''
      })).filter((l) => l.fala),
      escolhas
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}