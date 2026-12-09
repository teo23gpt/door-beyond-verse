import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const esquema = {
  type: 'object',
  properties: {
    titulo: { type: 'string', description: 'Título curto do caso (nome ou apelido da investigação)' },
    vitima_nome: { type: 'string', description: 'Nome fictício da vítima' },
    vitima_idade: { type: 'string', description: 'Idade ou faixa etária' },
    vitima_contexto: { type: 'string', description: 'Quem ela era, rotina, relacionamentos, em 2-3 frases' },
    relato: { type: 'string', description: 'Relato inicial do caso: o que se sabe, onde foi encontrada, circunstâncias. Sem descrição gráfica da violência. 3-5 frases.' },
    suspeitos: {
      type: 'array',
      description: 'Três suspeitos',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Identificador curto: "a", "b" ou "c"' },
          nome: { type: 'string', description: 'Nome fictício' },
          relacao: { type: 'string', description: 'Relação com a vítima' },
          alibi: { type: 'string', description: 'O álibi apresentado, 1 frase' },
          motivo: { type: 'string', description: 'Motivo aparente, 1 frase' },
          depoimento: { type: 'string', description: 'Depoimento do suspeito em primeira pessoa, 2-3 frases. Pode conter mentiras ou contradições.' }
        },
        required: ['id', 'nome', 'relacao', 'alibi', 'motivo', 'depoimento']
      }
    },
    evidencias: {
      type: 'array',
      description: 'Três evidências',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Identificador curto' },
          titulo: { type: 'string', description: 'Nome curto da evidência' },
          descricao: { type: 'string', description: 'Descrição da evidência e o que ela sugere, 2-3 frases' }
        },
        required: ['id', 'titulo', 'descricao']
      }
    },
    culpado_id: { type: 'string', description: 'O id do suspeito culpado (um dos ids de suspeitos)' },
    solucao: { type: 'string', description: 'Narrativa final: quem matou, como e por quê, dedutível a partir das evidências e depoimentos. 3-5 frases.' },
    reflexao: { type: 'string', description: 'Nota educativa sobre sinais de alerta da violência contra a mulher (ciúme controlador, ameaças, isolamento), o ciclo da violência e a importância de denunciar. Cite o Ligue 180. 3-5 frases.' }
  },
  required: ['titulo', 'vitima_nome', 'relato', 'suspeitos', 'evidencias', 'culpado_id', 'solucao', 'reflexao']
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const numero = Number(body?.numero);
    if (!Number.isFinite(numero) || numero < 1 || numero > 999) {
      return Response.json({ error: 'Número de caso inválido' }, { status: 400 });
    }

    const prompt = `Você é roteirista de um jogo educativo de investigação criminal, no Brasil. Gere um dossiê FICTÍCIO de um caso de feminicídio para o jogador investigar.

Regras de tom:
- O caso é fictício. Use nomes inventados. Ambientação brasileira.
- Trate o tema com seriedade e respeito. NÃO descreva a violência de forma gráfica, sensacionalista ou explícita. Foque no mistério, nas pistas e no contexto.
- O caso deve refletir padrões reais de violência contra a mulher (ciúme possessivo, controle, ameaças prévias, isolamento) para fins educativos.
- O jogador é o investigador.

Estrutura:
- A vítima tem nome, idade e um contexto de vida.
- O relato inicial apresenta o caso sem revelar o culpado.
- Três suspeitos, cada um com relação, álibi, motivo e um depoimento em primeira pessoa. Um deles é o culpado; os depoimentos podem conter mentiras e contradições.
- Três evidências que, cruzadas com os depoimentos, apontam para o culpado. Inclua ao menos uma pista que leve a um inocente (falsa pista) para dificultar.
- O culpado deve ser dedutível a partir das evidências e depoimentos, não aleatório.
- A solução explica quem, como e por quê.
- A reflexão é uma nota educativa sobre sinais de alerta e a importância de denunciar, citando o Ligue 180.

Use ids "a", "b", "c" para suspeitos e evidências. O culpado_id deve ser um dos ids de suspeitos.`;

    const dossie = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: esquema
    });

    if (!dossie || !dossie.titulo) {
      return Response.json({ error: 'Não foi possível montar o dossiê' }, { status: 502 });
    }

    const suspeitos = (Array.isArray(dossie.suspeitos) ? dossie.suspeitos : [])
      .slice(0, 4)
      .map((s, i) => ({
        id: (s.id || String.fromCharCode(97 + i)).slice(0, 3),
        nome: s.nome || '',
        relacao: s.relacao || '',
        alibi: s.alibi || '',
        motivo: s.motivo || '',
        depoimento: s.depoimento || ''
      }))
      .filter((s) => s.nome);

    const evidencias = (Array.isArray(dossie.evidencias) ? dossie.evidencias : [])
      .slice(0, 4)
      .map((e, i) => ({
        id: (e.id || String.fromCharCode(97 + i)).slice(0, 3),
        titulo: e.titulo || '',
        descricao: e.descricao || ''
      }))
      .filter((e) => e.titulo);

    const culpado_id = suspeitos.some((s) => s.id === dossie.culpado_id)
      ? dossie.culpado_id
      : (suspeitos[0]?.id || '');

    return Response.json({
      dossie: {
        numero,
        titulo: dossie.titulo,
        vitima_nome: dossie.vitima_nome || '',
        vitima_idade: dossie.vitima_idade || '',
        vitima_contexto: dossie.vitima_contexto || '',
        relato: dossie.relato || '',
        suspeitos,
        evidencias,
        culpado_id,
        solucao: dossie.solucao || '',
        reflexao: dossie.reflexao || '',
        status: 'aberto'
      }
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}