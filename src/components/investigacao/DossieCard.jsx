import React from "react";

export default function DossieCard({ dossie, onAbrir }) {
  const status = dossie.status || "aberto";
  const badge =
    status === "resolvido" ? "Resolvido" : status === "errado" ? "Encerrado" : "Em aberto";
  const cor =
    status === "resolvido"
      ? "text-primary"
      : status === "errado"
      ? "text-destructive"
      : "text-muted-foreground";

  return (
    <button
      type="button"
      onClick={() => onAbrir(dossie)}
      className="group flex w-full items-center justify-between gap-4 border-b border-border/60 py-4 text-left transition-colors hover:bg-card/40"
    >
      <div className="min-w-0">
        <div className="flex items-center gap-3 font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground">
          <span className="text-primary">CASO {String(dossie.numero).padStart(3, "0")}</span>
          <span className={cor}>{badge}</span>
        </div>
        <h3 className="mt-1 truncate font-display text-xl text-foreground">{dossie.titulo}</h3>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">Vítima: {dossie.vitima_nome}</p>
      </div>
      <span className="font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground/60 transition-colors group-hover:text-foreground">
        Abrir →
      </span>
    </button>
  );
}