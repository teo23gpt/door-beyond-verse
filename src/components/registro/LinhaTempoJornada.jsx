import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDownUp,
  ArrowUpRight,
  Clock,
  Compass,
  DoorOpen,
  NotebookPen,
  ShieldCheck,
  Star,
  Unlock,
} from "lucide-react";
import { construirLinhaTempo } from "@/lib/progressoMapa";

const META_TIPO = {
  desbloqueio: { label: "Conexão liberada", cor: "#34dbe5", Icone: Unlock, grupo: "desbloqueios" },
  desafio: { label: "Desafio concluído", cor: "#34dbe5", Icone: ShieldCheck, grupo: "desafios" },
  abertura: { label: "Porta aberta", cor: "#c99a5b", Icone: DoorOpen, grupo: "travessias" },
  visita: { label: "Travessia", cor: "#5ca8b8", Icone: Compass, grupo: "travessias" },
  favorito: { label: "Favorito", cor: "#f5a53b", Icone: Star, grupo: "notas" },
  nota: { label: "Nota de campo", cor: "#9b7cff", Icone: NotebookPen, grupo: "notas" },
};

const FILTROS = [
  { id: "todos", label: "Todos" },
  { id: "desbloqueios", label: "Desbloqueios" },
  { id: "desafios", label: "Desafios" },
  { id: "travessias", label: "Travessias" },
  { id: "notas", label: "Notas & Favoritos" },
];

function formatarData(iso) {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function LinhaTempoJornada({
  realidades = [],
  progresso,
  onSelecionarNo = null,
  limite = 18,
  titulo = "Linha do tempo da jornada",
}) {
  const [filtro, setFiltro] = useState("todos");
  const [ordemCronologica, setOrdemCronologica] = useState(false);
  const [expandido, setExpandido] = useState(false);
  const navigate = useNavigate();

  const eventosBase = useMemo(
    () => construirLinhaTempo(realidades, progresso),
    [realidades, progresso]
  );

  const eventosFiltrados = useMemo(() => {
    const filtrados =
      filtro === "todos"
        ? eventosBase
        : eventosBase.filter((ev) => (META_TIPO[ev.tipo]?.grupo || "travessias") === filtro);
    return ordemCronologica ? [...filtrados].reverse() : filtrados;
  }, [eventosBase, filtro, ordemCronologica]);

  const visiveis = expandido ? eventosFiltrados : eventosFiltrados.slice(0, limite);

  return (
    <section className="border border-border/60 bg-card/30 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">
            <Clock className="h-3.5 w-3.5" /> {titulo}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Ordem de travessias, desafios resolvidos, conexões liberadas e anotações de campo.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOrdemCronologica((v) => !v)}
          className="inline-flex min-h-[34px] items-center gap-1.5 border border-border/70 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
        >
          <ArrowDownUp className="h-3 w-3" />
          {ordemCronologica ? "Mais antigos primeiro" : "Mais recentes primeiro"}
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {FILTROS.map((item) => {
          const ativo = filtro === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setFiltro(item.id)}
              aria-pressed={ativo}
              className={`px-2.5 py-1 font-mono text-[8px] uppercase tracking-[0.18em] transition-colors ${
                ativo
                  ? "border border-primary/50 bg-primary/15 text-primary"
                  : "border border-border/50 text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {visiveis.length === 0 ? (
        <p className="mt-6 border border-dashed border-border/60 p-5 text-center text-xs text-muted-foreground">
          Nenhum marco registrado neste filtro ainda. Explore um mundo ou conclua um desafio para gravar o histórico.
        </p>
      ) : (
        <ol className="relative mt-6 space-y-4 border-l border-border/60 pl-5">
          {visiveis.map((ev) => {
            const meta = META_TIPO[ev.tipo] || META_TIPO.visita;
            const Icone = meta.Icone;
            return (
              <li key={ev.id} className="relative">
                <span
                  className="absolute -left-[25px] top-1 flex h-4 w-4 items-center justify-center rounded-full border bg-background"
                  style={{ borderColor: `${meta.cor}99`, color: meta.cor }}
                >
                  <Icone className="h-2.5 w-2.5" />
                </span>

                <div className="flex flex-wrap items-start justify-between gap-2 border border-border/45 bg-background/40 p-3.5 transition-colors hover:border-border/80">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[8px] uppercase tracking-[0.18em]">
                      <span style={{ color: meta.cor }}>{meta.label}</span>
                      {ev.codigo && (
                        <>
                          <span className="h-1 w-1 rounded-full bg-border" />
                          <span className="text-foreground/80">{ev.codigo}</span>
                        </>
                      )}
                      {ev.data && (
                        <>
                          <span className="h-1 w-1 rounded-full bg-border" />
                          <span className="text-muted-foreground">{formatarData(ev.data)}</span>
                        </>
                      )}
                    </div>
                    <p className="mt-1 font-display text-base leading-tight text-foreground">{ev.nome}</p>
                    {ev.detalhe && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{ev.detalhe}</p>}
                  </div>

                  {ev.realidadeId && (
                    <div className="flex shrink-0 items-center gap-1.5">
                      {onSelecionarNo && (
                        <button
                          type="button"
                          onClick={() => onSelecionarNo(ev.realidadeId)}
                          className="border border-border/70 px-2.5 py-1 font-mono text-[8px] uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                        >
                          Focar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => navigate(`/mundo/${ev.realidadeId}`)}
                        title={`Abrir ${ev.nome}`}
                        className="inline-flex items-center gap-1 border border-border/70 px-2.5 py-1 font-mono text-[8px] uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                      >
                        Abrir <ArrowUpRight className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {eventosFiltrados.length > limite && (
        <button
          type="button"
          onClick={() => setExpandido((v) => !v)}
          className="mt-4 w-full border border-border/60 py-2 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
        >
          {expandido
            ? "Recolher linha do tempo"
            : `Mostrar todos os ${eventosFiltrados.length} eventos`}
        </button>
      )}
    </section>
  );
}
