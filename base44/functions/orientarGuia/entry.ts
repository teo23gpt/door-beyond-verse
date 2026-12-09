import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const esquemaOrientacao = {
  type: 'object',
  properties: {
    orientacao: {
      type: 'string',
      description: 'Duas a três frases que situam o viajante no mundo atual: o que está em jogo, o tom do lugar e o peso das escolhas que se aproximam. Sem revelar desfechos.'
    },
    consideracoes: {
      type: 'array',
      description: 'Duas a três notas curtas sobre o que cada tipo de escolha pode significar tematicamente (conservar, arriscar, observar, intervir). Sem spoilers de consequência.',
      items: { type: 'string' }
    }
  },
  required: ['orientacao', 'consideracoes']
};

const esquemaPergunta = {
  type: 'object',
  properties: {
    resposta: {
      type: 'string',
      description: 'Resposta curta, em português do Brasil, à pergunta do viajante. Orienta sem decidir por ele e sem revelar desfechos. 2 a 4 frases.'
    }
  },
  required: ['resposta']
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const realidadeId = typeof body?.realidade_id === 'string' ? body.realidade_id : '';
    const pergunta = typeof body?.pergunta === 'string' ? body.pergunta.trim() : '';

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
      realidade.eu_alternativo ? `Quem é o viajante neste mundo: ${realidade.eu_alternativo}` : '',
      realidade.estabilidade != null ? `Estabilidade: ${realidade.estabilidade}%` : '',
      Array.isArray(realidade.escolhas) && realidade.escolhas.length
        ? `Escolhas disponíveis: ${realidade.escolhas.map((e) => e.texto).join(' | ')}`
        : ''
    ].filter(Boolean).join('\n');

    if (pergunta) {
      const prompt = `Você é o Guia, uma presença narrativa que acompanha um viajante por realidades paralelas no estilo de "Matéria Escura", de Blake Crouch.

Contexto do mundo e do viajante:
${contexto}

O viajante perguntou: "${pergunta}"

Responda como o Guia: curto, honesto, cinematográfico. Oriente a reflexão, mas nunca decida por ele e nunca revele o desfecho de uma escolha. Fale em português do Brasil, em segunda pessoa, 2 a 4 frases.`;
      const out = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: esquemaPergunta
      });
      if (!out || !out.resposta) {
        return Response.json({ error: 'O guia permaneceu em silêncio' }, { status: 502 });
      }
      return Response.json({ modo: 'pergunta', resposta: out.resposta });
    }

    const prompt = `Você é o Guia, uma presença narrativa que acompanha um viajante por realidades paralelas no estilo de "Matéria Escura", de Blake Crouch.

Contexto do mundo e do viajante:
${contexto}

O viajante acabou de chegar a este mundo e precisa de orientação antes de escolher. Ofereça uma leitura curta do lugar e do que está em jogo, e considereções temáticas sobre os tipos de caminho que se abrem. Nunca decida por ele e nunca revele desfechos.

Escreva em português do Brasil, tom cinematográfico, frases curtas e concretas.`;
    const out = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: esquemaOrientacao
    });
    if (!out || !out.orientacao) {
      return Response.json({ error: 'O guia permaneceu em silêncio' }, { status: 502 });
    }
    return Response.json({
      modo: 'orientacao',
      orientacao: out.orientacao,
      consideracoes: Array.isArray(out.consideracoes) ? out.consideracoes.slice(0, 3).filter((c) => typeof c === 'string' && c) : []
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}