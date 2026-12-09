import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { realidade_id } = await req.json().catch(() => ({}));
    if (!realidade_id) return Response.json({ error: 'realidade_id é obrigatório' }, { status: 400 });

    const r = await base44.entities.Realidade.get(realidade_id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!r) return Response.json({ error: 'Realidade não encontrada' }, { status: 404 });

    const prompt = `No simulador imersivo "Multiverso: O Portal", o viajante acaba de explorar a realidade "${r.nome}" (código ${r.codigo}).
Divergência: ${r.divergencia || ''}.
Descrição: ${r.descricao || ''}.
Eu alternativo: ${r.eu_alternativo || ''}.
Atmosfera: ${(r.atmosfera || []).join(', ')}.
Desafio: ${r.desafio || ''}.

Gere exatamente 3 artefatos coletáveis — objetos físicos ou evidências — que o viajante encontra neste mundo e guarda na Caixa para usar depois na investigação de dossiês de feminicídios. Misture tipos (item e evidencia) e raridades. Cada artefato deve sentir-se pertencente a este mundo específico.
Para cada artefato:
- nome: curto e evocativo
- tipo: "item" ou "evidencia"
- descricao: 1 a 2 frases, sensorial, concreta
- raridade: um de "comum", "incomum", "raro", "lendario"
- uso_investigacao: 1 frase dizendo como pode ajudar a resolver um dossiê (examinar prova, confrontar depoimento, revelar mentira)

Responda estritamente em JSON conforme o schema.`;

    const res = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: "object",
        properties: {
          artefatos: {
            type: "array",
            items: {
              type: "object",
              properties: {
                nome: { type: "string" },
                tipo: { type: "string", enum: ["item", "evidencia"] },
                descricao: { type: "string" },
                raridade: { type: "string", enum: ["comum", "incomum", "raro", "lendario"] },
                uso_investigacao: { type: "string" }
              },
              required: ["nome", "tipo", "descricao", "raridade", "uso_investigacao"]
            }
          }
        },
        required: ["artefatos"]
      }
    });

    const artefatos = (res.artefatos || []).map((a) => ({
      ...a,
      origem_mundo: r.nome,
      origem_codigo: r.codigo,
      realidade_id: r.id,
      cor: r.cor || "#c99a5b"
    }));

    return Response.json({ artefatos });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}