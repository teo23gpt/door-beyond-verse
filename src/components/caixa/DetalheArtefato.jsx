import React from "react";
import { Link } from "react-router-dom";
import { X, FlaskConical, Package, ArrowUpRight, Calendar, Globe, Sparkles } from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

const RARIDADE = {
  comum: { label: "comum", classe: "text-muted-foreground", borda: "border-border/70", luz: "rgba(120,140,160,0.25)", nivel: 1 },
  incomum: { label: "incomum", classe: "text-chart-2", borda: "border-chart-2/50", luz: "rgba(56,189,248,0.35)", nivel: 2 },
  raro: { label: "raro", classe: "text-chart-3", borda: "border-chart-3/50", luz: "rgba(168,85,247,0.4)", nivel: 3 },
  lendario: { label: "lendário", classe: "text-primary", borda: "border-primary/60", luz: "rgba(245,171,61,0.45)", nivel: 4 },
};

export default function DetalheArtefato({ artefato, onFechar }) {
  if (!artefato) return null;
  const rar = RARIDADE[artefato.raridade] || RARIDADE.comum;
  const ev = artefato.tipo === "evidencia";
  const data = artefato.created_date
    ? format(parseISO(artefato.created_date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-background/80 backdrop-blur-md md:items-center"
      onClick={onFechar}
    >
      <article
        className="revelar relative w-full max-w-lg overflow-hidden border border-border/70 bg-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
          style={{ background: `linear-gradient(to top, ${rar.luz}, transparent)` }}
        />
        <button
          type="button"
          onClick={onFechar}
          className="absolute right-3 top-3 z-10 text-muted-foreground transition-colors hover:text-foreground"
          aria-label="Fechar"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative p-6 md:p-8">
          <div className="flex items-center gap-4">
            <span className={`flex h-12 w-12 items-center justify-center border ${rar.borda} bg-background/70`}>
              {ev ? (
                <FlaskConical className={`h-6 w-6 ${rar.classe}`} />
              ) : (
                <Package className={`h-6 w-6 ${rar.classe}`} />
              )}
            </span>
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-muted-foreground">
                {artefato.tipo} · {rar.label}
              </p>
              <h2 className="mt-1 font-display text-3xl leading-tight text-foreground">{artefato.nome}</h2>
            </div>
          </div>

          <div className="mt-5">
            <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-muted-foreground/80">Nível de raridade</p>
            <div className="mt-2 flex gap-1.5">
              {[1, 2, 3, 4].map((n) => (
                <span
                  key={n}
                  className={`h-1.5 flex-1 ${n <= rar.nivel ? "bg-current" : "bg-border/60"} ${n <= rar.nivel ? rar.classe : ""}`}
                />
              ))}
            </div>
          </div>

          <section className="mt-6">
            <h3 className="font-mono text-[9px] uppercase tracking-[0.26em] text-primary/80">Descrição</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-foreground/85">{artefato.descricao || "—"}</p>
          </section>

          {artefato.uso_investigacao && (
            <section className="mt-6 border-l-2 border-[#00e1ff]/40 pl-4">
              <h3 className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.26em] text-[#00e1ff]/80">
                <Sparkles className="h-3 w-3" /> Uso na investigação
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{artefato.uso_investigacao}</p>
            </section>
          )}

          <div className="mt-6 grid grid-cols-1 gap-3 border-t border-border/60 pt-5 sm:grid-cols-2">
            <div>
              <p className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.24em] text-muted-foreground/70">
                <Globe className="h-3 w-3" /> Origem
              </p>
              <p className="mt-1 text-sm text-foreground/90">
                {artefato.origem_codigo || "—"}
                {artefato.origem_mundo ? ` · ${artefato.origem_mundo}` : ""}
              </p>
            </div>
            {data && (
              <div>
                <p className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.24em] text-muted-foreground/70">
                  <Calendar className="h-3 w-3" /> Coletado em
                </p>
                <p className="mt-1 text-sm text-foreground/90">{data}</p>
              </div>
            )}
          </div>

          {artefato.realidade_id && (
            <Link
              to={`/mundo/${artefato.realidade_id}`}
              className="mt-6 inline-flex items-center gap-2 border border-border/70 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.24em] text-muted-foreground transition-colors hover:border-[#00e1ff]/50 hover:text-[#00e1ff]"
            >
              Revisitar o mundo de origem <ArrowUpRight className="h-3 w-3" />
            </Link>
          )}
        </div>
      </article>
    </div>
  );
}