import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";

export default function NavegacaoMundos({ realidades, atualId }) {
  if (!realidades || !atualId) return null;
  const indice = realidades.findIndex((r) => r.id === atualId);
  if (indice < 0) return null;
  const anterior = indice > 0 ? realidades[indice - 1] : null;
  const proximo = indice < realidades.length - 1 ? realidades[indice + 1] : null;

  if (!anterior && !proximo) return null;

  return (
    <nav className="mt-12 flex items-stretch justify-between gap-3">
      {anterior ? (
        <Link
          to={`/mundo/${anterior.id}`}
          className="group flex flex-1 items-center gap-3 border border-border/70 bg-card/30 p-4 transition-colors hover:border-primary/40"
        >
          <ArrowLeft className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
          <span className="min-w-0">
            <span className="block font-mono text-[9px] uppercase tracking-[0.26em] text-muted-foreground">
              {anterior.codigo}
            </span>
            <span className="block truncate font-display text-lg leading-tight text-foreground">{anterior.nome}</span>
          </span>
        </Link>
      ) : (
        <span className="flex-1" />
      )}

      {proximo ? (
        <Link
          to={`/mundo/${proximo.id}`}
          className="group flex flex-1 items-center justify-end gap-3 border border-border/70 bg-card/30 p-4 text-right transition-colors hover:border-primary/40"
        >
          <span className="min-w-0">
            <span className="block font-mono text-[9px] uppercase tracking-[0.26em] text-muted-foreground">
              {proximo.codigo}
            </span>
            <span className="block truncate font-display text-lg leading-tight text-foreground">{proximo.nome}</span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
        </Link>
      ) : (
        <span className="flex-1" />
      )}
    </nav>
  );
}