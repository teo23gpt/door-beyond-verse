import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Box, FlaskConical, Package, Search, Trash2, ArrowUpRight, Calendar } from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { base44 } from "@/api/base44Client";
import CorredorNav from "@/components/corredor/CorredorNav";
import DetalheArtefato from "@/components/caixa/DetalheArtefato";
import FerramentasInterativas from "@/components/caixa/FerramentasInterativas";

const RARIDADE = {
  comum: { label: "comum", classe: "text-muted-foreground", borda: "border-border/70", luz: "rgba(120,140,160,0.25)", nivel: 1 },
  incomum: { label: "incomum", classe: "text-chart-2", borda: "border-chart-2/50", luz: "rgba(56,189,248,0.35)", nivel: 2 },
  raro: { label: "raro", classe: "text-chart-3", borda: "border-chart-3/50", luz: "rgba(168,85,247,0.4)", nivel: 3 },
  lendario: { label: "lendário", classe: "text-primary", borda: "border-primary/60", luz: "rgba(245,171,61,0.45)", nivel: 4 },
};

function FiltroChip({ ativo, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.22em] transition-colors ${
        ativo ? "border-[#00e1ff]/60 bg-[#00e1ff]/10 text-[#00e1ff]" : "border-border/70 text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

export default function Caixa() {
  const [artefatos, setArtefatos] = useState(null);
  const [filtro, setFiltro] = useState("todos");
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState(null);

  useEffect(() => {
    base44.entities.Artefato.filter({}, { sort: "-created_date", limit: 120 })
      .then((page) => setArtefatos(page.items || []))
      .catch(() => setArtefatos([]));
  }, []);

  const stats = useMemo(() => {
    const lista = artefatos || [];
    return {
      total: lista.length,
      itens: lista.filter((a) => a.tipo === "item").length,
      evidencias: lista.filter((a) => a.tipo === "evidencia").length,
      lendarios: lista.filter((a) => a.raridade === "lendario").length,
    };
  }, [artefatos]);

  const visiveis = useMemo(() => {
    const lista = artefatos || [];
    const q = busca.trim().toLowerCase();
    return lista.filter((a) => {
      if (filtro !== "todos" && a.tipo !== filtro) return false;
      if (q && !(`${a.nome} ${a.descricao} ${a.origem_mundo || ""}`.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [artefatos, filtro, busca]);

  const remover = async (id) => {
    try {
      await base44.entities.Artefato.delete(id);
      setArtefatos((lista) => (lista || []).filter((a) => a.id !== id));
    } catch {}
  };

  return (
    <div className="min-h-screen">
      <CorredorNav />
      <main className="mx-auto max-w-5xl px-5 pb-28 pt-14 md:px-8 md:pt-20">
        <p className="font-mono text-[10px] uppercase tracking-[0.44em] text-[#00e1ff]/90">A Caixa · Dark Matter</p>
        <h1 className="mt-6 font-display text-5xl leading-[0.98] tracking-tight md:text-6xl">
          O que você <span className="italic text-[#00e1ff]">trouxe</span> dos mundos.
        </h1>
        <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Artefatos e evidências coletados em cada realidade, guardados aqui para apoiar suas investigações.
        </p>

        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { r: "Total", v: artefatos === null ? "—" : stats.total, i: Box, d: true },
            { r: "Itens", v: artefatos === null ? "—" : stats.itens, i: Package },
            { r: "Evidências", v: artefatos === null ? "—" : stats.evidencias, i: FlaskConical },
            { r: "Lendários", v: artefatos === null ? "—" : stats.lendarios, i: Box, d: true },
          ].map((c) => (
            <div key={c.r} className="border border-border/60 bg-card/30 p-4">
              <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-muted-foreground">{c.r}</p>
              <p className={`mt-2 font-display text-3xl leading-none ${c.d ? "text-[#00e1ff]" : "text-foreground"}`}>{c.v}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <FiltroChip ativo={filtro === "todos"} onClick={() => setFiltro("todos")}>Tudo</FiltroChip>
            <FiltroChip ativo={filtro === "item"} onClick={() => setFiltro("item")}>Itens</FiltroChip>
            <FiltroChip ativo={filtro === "evidencia"} onClick={() => setFiltro("evidencia")}>Evidências</FiltroChip>
          </div>
          <div className="flex flex-1 items-center gap-2 border border-border/70 bg-background/60 px-3 py-2">
            <Search className="h-3.5 w-3.5 text-muted-foreground" />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="buscar artefato..."
              className="w-full bg-transparent font-mono text-[11px] uppercase tracking-[0.18em] text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
            />
          </div>
        </div>

        <FerramentasInterativas />

        {artefatos === null ? (
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-40 animate-pulse border border-border/40 bg-card/20" />
            ))}
          </div>
        ) : visiveis.length === 0 ? (
          <div className="mt-16 flex flex-col items-center text-center">
            <div className="relative flex h-32 w-32 items-center justify-center border border-[#00e1ff]/30">
              <div className="porta-luz absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#00e1ff]/30 to-transparent" />
              <Box className="h-10 w-10 text-[#00e1ff]/60" />
            </div>
            <p className="mt-6 font-display text-2xl text-foreground/80">A Caixa está vazia.</p>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              Explore um mundo e colete artefatos para preenchê-la.
            </p>
            <Link
              to="/"
              className="mt-6 border border-[#00e1ff]/50 px-5 py-3 font-mono text-[10px] uppercase tracking-[0.24em] text-[#00e1ff] transition-colors hover:bg-[#00e1ff]/10"
            >
              Ir ao corredor
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {visiveis.map((a, i) => {
              const rar = RARIDADE[a.raridade] || RARIDADE.comum;
              const ev = a.tipo === "evidencia";
              return (
                <article
                  key={a.id}
                  onClick={() => setAberto(a)}
                  className={`revelar relative cursor-pointer overflow-hidden border ${rar.borda} bg-card/40 p-5 transition-colors hover:border-[#00e1ff]/40`}
                  style={{ animationDelay: `${Math.min(i, 8) * 0.05}s` }}
                >
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-10"
                    style={{ background: `linear-gradient(to top, ${rar.luz}, transparent)` }}
                  />
                  <div className="relative flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className={`flex h-8 w-8 items-center justify-center border ${rar.borda} bg-background/60`}>
                        {ev ? <FlaskConical className={`h-4 w-4 ${rar.classe}`} /> : <Package className={`h-4 w-4 ${rar.classe}`} />}
                      </span>
                      <div>
                        <p className="font-display text-xl leading-tight text-foreground">{a.nome}</p>
                        <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground">
                          {a.tipo} · {rar.label}
                        </p>
                        <div className="mt-2 flex gap-1">
                          {[1, 2, 3, 4].map((n) => (
                            <span
                              key={n}
                              className={`h-1 w-4 ${n <= rar.nivel ? "bg-current" : "bg-border/60"} ${n <= rar.nivel ? rar.classe : ""}`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        remover(a.id);
                      }}
                      className="text-muted-foreground/50 transition-colors hover:text-destructive"
                      aria-label="Descartar artefato"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="relative mt-4 text-sm leading-relaxed text-foreground/80">{a.descricao}</p>
                  {a.uso_investigacao && (
                    <p className="relative mt-3 border-l-2 border-[#00e1ff]/40 pl-3 text-xs leading-relaxed text-muted-foreground">
                      <span className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#00e1ff]/70">Investigação — </span>
                      {a.uso_investigacao}
                    </p>
                  )}
                  <div className="relative mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground/70">
                    {a.origem_mundo && <span>{a.origem_codigo} · {a.origem_mundo}</span>}
                    {a.created_date && (
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {format(parseISO(a.created_date), "dd/MM/yy", { locale: ptBR })}
                      </span>
                    )}
                    <span className="text-[#00e1ff]/60">ver detalhes →</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <Link
          to="/investigacao"
          className="mt-12 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.24em] text-muted-foreground transition-colors hover:text-[#00e1ff]"
        >
          Usar na investigação <ArrowUpRight className="h-3 w-3" />
        </Link>
      </main>

      <DetalheArtefato artefato={aberto} onFechar={() => setAberto(null)} />
    </div>
  );
}
