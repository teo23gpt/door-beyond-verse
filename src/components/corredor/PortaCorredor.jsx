import React from "react";
import { Link } from "react-router-dom";
import { Image } from "@/components/ui/image";

const PortaCorredor = React.forwardRef(function PortaCorredor(props, ref) {
  const { realidade, locked, numero, onAbrir, desabilitado, origemCodigo } = props;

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

  const cor = realidade.cor || "#c99a5b";

  return (
    <Link
      ref={ref}
      to={`/mundo/${realidade.id}`}
      className="group relative flex h-[64vh] min-h-[340px] w-[15rem] shrink-0 snap-center flex-col justify-end overflow-hidden rounded-[2px] border border-border/70 bg-card transition-colors duration-500 hover:border-primary/40"
    >
      {realidade.imagem_url && (
        <Image
          src={realidade.imagem_url}
          alt={realidade.nome}
          fittingType="fill"
          className="absolute inset-0 h-full w-full object-cover opacity-25 transition-all duration-700 group-hover:scale-105 group-hover:opacity-55"
        />
      )}

      <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/20 to-background/95" />
      <div className="absolute inset-2 border border-white/[0.05]" />

      <div
        className="porta-luz pointer-events-none absolute inset-x-0 bottom-0 h-28"
        style={{ background: `linear-gradient(to top, ${cor}40, transparent)` }}
      />

      <span className="absolute right-3 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full border border-primary/40 bg-primary/30" />

      <div className="relative p-5">
        <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.24em] text-muted-foreground">
          <span style={{ color: cor }}>{realidade.codigo}</span>
          <span>{realidade.estabilidade ?? 50}%</span>
        </div>
        {origemCodigo && (
          <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.2em] text-muted-foreground/50">
            de {origemCodigo}
          </p>
        )}
        <h3 className="mt-2 font-display text-2xl leading-tight text-foreground">{realidade.nome}</h3>
        <p className="mt-1 line-clamp-1 font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
          {realidade.subtitulo}
        </p>
      </div>
    </Link>
  );
});

export default PortaCorredor;