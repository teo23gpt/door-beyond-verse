import React from "react";

export default function PainelInvestigacao({ dossie, suspeitoId, onSelecionar, fechado }) {
  const suspeitos = dossie.suspeitos || [];
  const evidencias = dossie.evidencias || [];
  const selecionado = suspeitos.find((s) => s.id === suspeitoId);

  return (
    <div className="mt-10 space-y-10">
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">Quadro de suspeitos</h2>
          {selecionado && !fechado && (
            <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-primary">
              Principal suspeito: {selecionado.nome}
            </span>
          )}
        </div>

        <div className="scrollbar-hide mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="w-24 border-b border-border/70 p-3 text-left align-top font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground" />
                {suspeitos.map((s) => (
                  <th
                    key={s.id}
                    className="border-b border-border/70 p-3 text-left align-top"
                    style={{ minWidth: 200 }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-lg leading-tight text-foreground">{s.nome}</p>
                        <p className="text-xs text-muted-foreground">{s.relacao}</p>
                      </div>
                      {!fechado && (
                        <input
                          type="radio"
                          name="suspeitoPainel"
                          checked={suspeitoId === s.id}
                          onChange={() => onSelecionar(s.id)}
                          className="mt-1 accent-[hsl(var(--primary))]"
                          aria-label={`Suspeitar de ${s.nome}`}
                        />
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border-b border-border/40 p-3 align-top font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">Álibi</td>
                {suspeitos.map((s) => (
                  <td key={s.id} className="border-b border-border/40 p-3 align-top text-foreground/80">{s.alibi}</td>
                ))}
              </tr>
              <tr>
                <td className="border-b border-border/40 p-3 align-top font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">Motivo</td>
                {suspeitos.map((s) => (
                  <td key={s.id} className="border-b border-border/40 p-3 align-top text-foreground/80">{s.motivo}</td>
                ))}
              </tr>
              <tr>
                <td className="p-3 align-top font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">Depoimento</td>
                {suspeitos.map((s) => (
                  <td key={s.id} className="p-3 align-top italic leading-relaxed text-foreground/70">“{s.depoimento}”</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">Quadro de evidências</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {evidencias.map((e) => (
            <div key={e.id} className="border border-border/70 bg-card/30 p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-primary/70">{e.titulo}</p>
              <p className="mt-2 text-sm leading-relaxed text-foreground/80">{e.descricao}</p>
            </div>
          ))}
        </div>
      </section>

      {!fechado && (
        <section className="border border-border/70 bg-card/20 p-5">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">Quadro de hipóteses</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {selecionado
              ? `Você está considerando ${selecionado.nome} como culpado. Confirme a acusação abaixo quando tiver certeza.`
              : "Marque o rádio ao lado de um suspeito no quadro acima para registrar sua principal suspeita."}
          </p>
        </section>
      )}
    </div>
  );
}