import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Clapperboard, Pause } from "lucide-react";
import PortaCorredor from "./PortaCorredor";
import { calcularEstadoFase, motivoBloqueio, obterProgresso } from "@/lib/progressoMapa";

const LINHAS = Array.from({ length: 11 }, (_, i) => i * 10);

export default function CorredorInfinito({ realidades, progresso, proxima, onAbrir, abrindo }) {
  const trilhoRef = useRef(null);
  const frenteRef = useRef(null);
  const pronto = useRef(false);
  const [animando, setAnimando] = useState(false);

  const prog = progresso || obterProgresso();

  const { origemMapa, porId, resumo } = useMemo(() => {
    const mapa = {};
    const idMap = {};
    (realidades || []).forEach((r) => {
      mapa[r.id] = r.codigo;
      idMap[r.id] = r;
    });
    let concluidas = 0;
    let bloqueadas = 0;
    (realidades || []).forEach((r) => {
      const est = calcularEstadoFase(r, idMap, prog);
      if (est === "concluida") concluidas += 1;
      if (est === "bloqueada") bloqueadas += 1;
    });
    return { origemMapa: mapa, porId: idMap, resumo: { concluidas, bloqueadas } };
  }, [realidades, prog]);

  useEffect(() => {
    if (pronto.current || !realidades) return;
    pronto.current = true;
    const timer = setTimeout(() => {
      frenteRef.current?.scrollIntoView({ inline: "center", block: "nearest" });
    }, 80);
    return () => clearTimeout(timer);
  }, [realidades]);

  useEffect(() => {
    const trilho = trilhoRef.current;
    if (!trilho) return;
    const onKey = (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        trilho.scrollBy({ left: 300, behavior: "smooth" });
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        trilho.scrollBy({ left: -300, behavior: "smooth" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const rolar = (dir) => trilhoRef.current?.scrollBy({ left: dir * 300, behavior: "smooth" });

  useEffect(() => {
    if (!animando) return;
    const trilho = trilhoRef.current;
    if (!trilho) return;
    let raf;
    const passo = () => {
      if (!trilho) return;
      const max = trilho.scrollWidth - trilho.clientWidth;
      if (trilho.scrollLeft >= max - 1) {
        trilho.scrollTo({ left: 0, behavior: "auto" });
      } else {
        trilho.scrollBy({ left: 0.6, behavior: "auto" });
      }
      raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [animando]);

  const total = realidades?.length || 0;
  const mostrarFrente = realidades !== null && total === 0;

  return (
    <section className="relative h-[calc(100vh-65px)] w-full overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,hsl(var(--primary)/0.08),transparent_52%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,transparent_28%,hsl(var(--background)/0.92)_80%,hsl(var(--background))_100%)]" />
        <div className="absolute inset-x-0 top-0 h-2/5 bg-gradient-to-b from-black via-background/85 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black via-background/80 to-transparent" />

        <svg
          className="absolute bottom-0 left-0 w-full opacity-60"
          style={{ height: "44%" }}
          viewBox="0 0 100 46"
          preserveAspectRatio="none"
        >
          <line x1="50" y1="0" x2="50" y2="46" stroke="hsl(var(--border))" strokeWidth="0.1" />
          <line x1="0" y1="0" x2="100" y2="0" stroke="hsl(var(--primary)/0.28)" strokeWidth="0.16" />
          {LINHAS.map((x) => (
            <line key={x} x1={x} y1="46" x2="50" y2="0" stroke="hsl(var(--border))" strokeWidth="0.08" />
          ))}
        </svg>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[7vh] bg-black/90" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[7vh] bg-black/90" />

      <div className="pointer-events-none absolute inset-x-0 top-6 z-20 flex items-start justify-between px-6 md:px-10">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.44em] text-primary/80">Corredor infinito</p>
          <h1 className="mt-3 font-display text-2xl leading-tight text-foreground md:text-3xl">
            Cada escolha abre uma porta. Cada porta, um mundo.
          </h1>
        </div>
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
          {total} {total === 1 ? "porta" : "portas"}
          {resumo.concluidas > 0 ? ` · ${resumo.concluidas} concluída(s)` : ""}
          {resumo.bloqueadas > 0 ? ` · ${resumo.bloqueadas} selada(s)` : ""}
        </p>
      </div>

      <div
        ref={trilhoRef}
        className="scrollbar-hide absolute inset-0 flex items-center gap-6 overflow-x-auto overflow-y-hidden px-[20vw] snap-x snap-mandatory"
      >
        {realidades === null ? (
          [0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-[64vh] min-h-[340px] w-[15rem] shrink-0 animate-pulse rounded-[2px] border border-border/40 bg-card/40"
            />
          ))
        ) : (
          <>
            {realidades.map((realidade) => {
              const estado = calcularEstadoFase(realidade, porId, prog);
              const bloqueio = motivoBloqueio(realidade, porId, prog);
              return (
                <PortaCorredor
                  key={realidade.id}
                  realidade={realidade}
                  origemCodigo={realidade.origem_id ? origemMapa[realidade.origem_id] : null}
                  estado={estado}
                  bloqueio={bloqueio}
                  favorito={Boolean(prog.favoritos?.[realidade.id])}
                  temNota={Boolean(prog.notas?.[realidade.id]?.trim())}
                />
              );
            })}
            {mostrarFrente && (
              <PortaCorredor
                ref={frenteRef}
                locked
                numero={proxima}
                onAbrir={onAbrir}
                desabilitado={abrindo}
              />
            )}
          </>
        )}
      </div>

      <button
        type="button"
        onClick={() => rolar(-1)}
        aria-label="Andar para a esquerda"
        className="absolute left-3 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-border/70 bg-background/50 text-muted-foreground backdrop-blur transition-colors hover:border-primary/50 hover:text-primary md:left-6"
      >
        <ArrowLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => rolar(1)}
        aria-label="Andar para a direita"
        className="absolute right-3 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-border/70 bg-background/50 text-muted-foreground backdrop-blur transition-colors hover:border-primary/50 hover:text-primary md:right-6"
      >
        <ArrowRight className="h-5 w-5" />
      </button>

      <button
        type="button"
        onClick={() => setAnimando((v) => !v)}
        className="absolute bottom-5 left-5 z-20 flex items-center gap-2 border border-border/70 bg-background/50 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.24em] text-muted-foreground backdrop-blur transition-colors hover:border-primary/50 hover:text-primary md:left-8"
      >
        {animando ? <Pause className="h-3.5 w-3.5" /> : <Clapperboard className="h-3.5 w-3.5" />}
        {animando ? "Pausar animação" : "Modo animação"}
      </button>

      <p className="pointer-events-none absolute inset-x-0 bottom-5 z-20 text-center font-mono text-[10px] uppercase tracking-[0.28em] text-muted-foreground/70">
        {mostrarFrente
          ? "clique na porta para começar a jornada"
          : "← → para andar · entre numa porta e faça sua escolha"}
      </p>
    </section>
  );
}