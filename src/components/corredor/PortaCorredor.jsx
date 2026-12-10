import React from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Lock, NotebookPen, Star } from "lucide-react";
import { Image } from "@/components/ui/image";
import { ESTADOS_FASE, estabilidadeRealidade } from "@/lib/progressoMapa";
import { Som } from "@/lib/som";

const PortaCorredor = React.forwardRef(function PortaCorredor(props, ref) {
  const {
    realidade,
    locked,
    numero,
    onAbrir,
    desabilitado,
    origemCodigo,
    estado = "descoberta",
    bloqueio = null,
    favorito = false,
    temNota = false,
  } = props;

  if (locked) {
    return (
      <button
        ref={ref}
        type="button"
        onClick={onAbrir}
        disabled={desabilitado}
        className="group relative flex h-[64vh] min-h-[340px] w-[15rem] shrink-0 snap-center items-center justify-center overflow-hidden border border-dashed border-border/70 bg-card/20 transition-colors duration-500 hover:border-primary/45 hover:bg-card/40 disabled:cursor-wait"
      >
        <span className="varrer pointer-events-none absolute inset-x-6 top-0 h-24 bg-gradient-to-b from-primary/15 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        <div className="flex flex-col items-center gap-3">
          <span className="font-display text-6xl text-muted-foreground/25 transition-colors duration-500 group-hover:text-primary/70">
            ?
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-muted-foreground/70 transition-colors duration-500 group-hover:text-foreground">
            Abrir
          </span>
          <span className="font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground/40">
            Porta {String(numero).padStart(3, "0")}
          </span>
        </div>
      </button>
    );
  }

  const infoEstado = ESTADOS_FASE[estado] || ESTADOS_FASE.descoberta;
  const est = estabilidadeRealidade(realidade);
  const bloqueada = estado === "bloqueada";
  const concluida = estado === "concluida";
  const instavel = estado === "instavel";
  const cor = bloqueada ? infoEstado.cor : concluida ? "#34dbe5" : instavel ? "#e06c55" : realidade.cor || infoEstado.cor;

  return (
    <Link
      ref={ref}
      to={`/mundo/${realidade.id}`}
      onClick={() => {
        if (bloqueada) Som.mapaBloqueado();
        else Som.porta();
      }}
      className={`group relative flex h-[64vh] min-h-[340px] w-[15rem] shrink-0 snap-center flex-col justify-between overflow-hidden rounded-[2px] border bg-card transition-all duration-500 ${
        bloqueada
          ? "border-border/50 opacity-80 hover:border-border"
          : concluida
          ? "border-[#34dbe5]/50 hover:border-[#34dbe5]"
          : instavel
          ? "border-[#e06c55]/55 hover:border-[#e06c55]"
          : "border-border/70 hover:border-primary/40"
      }`}
    >
      {realidade.imagem_url && (
        <Image
          src={realidade.imagem_url}
          alt={realidade.nome}
          fittingType="fill"
          className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ${
            bloqueada ? "opacity-10 grayscale" : "opacity-25 group-hover:scale-105 group-hover:opacity-55"
          }`}
        />
      )}

      <div className="absolute inset-0 bg-gradient-to-b from-background/85 via-background/25 to-background/95" />
      <div className="absolute inset-2 border border-white/[0.05]" />

      {instavel && (
        <span
          aria-hidden
          className="varrer pointer-events-none absolute inset-x-0 top-0 h-20 opacity-20"
          style={{ background: "linear-gradient(180deg, transparent, #e06c55, transparent)" }}
        />
      )}

      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-28 ${bloqueada ? "opacity-25" : "porta-luz"}`}
        style={{ background: `linear-gradient(to top, ${cor}42, transparent)` }}
      />

      {/* Selo superior de estado e marcadores */}
      <div className="relative z-10 flex items-center justify-between gap-2 p-4">
        <span
          className="inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.18em] backdrop-blur-sm"
          style={{
            borderColor: `${infoEstado.cor}66`,
            color: infoEstado.cor,
            backgroundColor: `${infoEstado.cor}14`,
          }}
        >
          {bloqueada ? (
            <Lock className="h-2.5 w-2.5" />
          ) : concluida ? (
            <CheckCircle2 className="h-2.5 w-2.5" />
          ) : instavel ? (
            <AlertTriangle className="h-2.5 w-2.5" />
          ) : (
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: infoEstado.cor }} />
          )}
          {infoEstado.curto}
        </span>

        <div className="flex items-center gap-1.5">
          {favorito && <Star className="h-3 w-3 fill-primary text-primary" />}
          {temNota && <NotebookPen className="h-3 w-3 text-primary/75" />}
        </div>
      </div>

      {!bloqueada && (
        <span
          className="absolute right-3 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full border"
          style={{ borderColor: `${cor}88`, backgroundColor: `${cor}44` }}
        />
      )}

      <div className="relative z-10 p-5">
        <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.24em] text-muted-foreground">
          <span style={{ color: cor }}>{realidade.codigo}</span>
          <span>{est}%</span>
        </div>
        {origemCodigo && (
          <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.2em] text-muted-foreground/60">
            de {origemCodigo}
          </p>
        )}
        <h3 className="mt-2 font-display text-2xl leading-tight text-foreground">{realidade.nome}</h3>
        <p className="mt-1 line-clamp-2 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
          {bloqueada && bloqueio?.texto ? bloqueio.texto : realidade.subtitulo}
        </p>
      </div>
    </Link>
  );
});

export default PortaCorredor;
