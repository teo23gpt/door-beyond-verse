import React from "react";
import { Sparkles, ShieldCheck, AlertTriangle, Lock } from "lucide-react";

export default function HabilidadesMundo({ realidade }) {
  const habilidades = Array.isArray(realidade?.habilidades) ? realidade.habilidades : [];
  if (habilidades.length === 0) return null;

  const estabilidade = Math.max(0, Math.min(100, Number(realidade?.estabilidade) || 50));
  const vencido = !!realidade?.desafio_vencido;
  const instavel = estabilidade < 40;

  const statusDe = () => {
    if (vencido && instavel) return "perdida";
    if (vencido) return "conquistada";
    return "por_conquistar";
  };
  const status = statusDe();

  return (
    <section className="mt-12 border border-border/70 bg-card/40 p-6 md:p-8">
      <h2 className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">
        <Sparkles className="h-3.5 w-3.5" /> Habilidades deste mundo
      </h2>
      <p className="mt-3 text-sm text-muted-foreground">
        {status === "conquistada" && "Você dominou este mundo e carrega suas habilidades."}
        {status === "perdida" && "O mundo está instável e suas habilidades se desfizeram. Estabilize-o para recuperá-las."}
        {status === "por_conquistar" && "Vença o desafio da memória para conquistar as habilidades deste mundo."}
      </p>

      <ul className="mt-5 space-y-4">
        {habilidades.map((h) => {
          const ativa = status === "conquistada";
          const perdida = status === "perdida";
          return (
            <li
              key={h.id}
              className="border-l-2 pl-4"
              style={{ borderColor: ativa ? realidade.cor || "#c99a5b" : "hsl(var(--border))" }}
            >
              <div className="flex items-center gap-2">
                {ativa ? (
                  <ShieldCheck className="h-4 w-4 text-primary" />
                ) : perdida ? (
                  <AlertTriangle className="h-4 w-4 text-destructive" />
                ) : (
                  <Lock className="h-4 w-4 text-muted-foreground" />
                )}
                <p className={`font-display text-lg leading-tight ${ativa ? "text-foreground" : perdida ? "text-foreground/60" : "text-muted-foreground"}`}>
                  {h.nome}
                </p>
                <span
                  className={`ml-auto font-mono text-[9px] uppercase tracking-[0.2em] ${
                    ativa ? "text-primary" : perdida ? "text-destructive" : "text-muted-foreground/60"
                  }`}
                >
                  {ativa ? "ativa" : perdida ? "perdida" : "bloqueada"}
                </span>
              </div>
              <p className="mt-1.5 text-sm text-muted-foreground">{h.descricao}</p>
              <p className="mt-1 text-xs text-muted-foreground/70">Conquista: {h.condicao}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}