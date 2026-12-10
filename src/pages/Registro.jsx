import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Lock, NotebookPen, Star } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import CorredorNav from "@/components/corredor/CorredorNav";
import TeiaRealidades from "@/components/registro/TeiaRealidades";
import LinhaTempoJornada from "@/components/registro/LinhaTempoJornada";
import {
  ESTADOS_FASE,
  calcularEstadoFase,
  inscreverProgresso,
  obterProgresso,
} from "@/lib/progressoMapa";

export default function Registro() {
  const [realidades, setRealidades] = useState(null);
  const [progresso, setProgresso] = useState(() => obterProgresso());

  useEffect(() => inscreverProgresso(setProgresso), []);

  useEffect(() => {
    base44.entities.Realidade.filter({}, { sort: "-created_date", limit: 60 })
      .then((page) => setRealidades(page.items))
      .catch(() => setRealidades([]));
  }, []);

  const porId = useMemo(() => {
    const mapa = {};
    (realidades || []).forEach((item) => {
      mapa[item.id] = item;
    });
    return mapa;
  }, [realidades]);

  return (
    <div className="min-h-screen">
      <CorredorNav />

      <main className="mx-auto max-w-3xl px-5 pb-28 pt-14 md:px-8 md:pt-20">
        <p className="font-mono text-[10px] uppercase tracking-[0.44em] text-primary/80">Registro do viajante</p>
        <h1 className="mt-6 font-display text-4xl leading-[0.98] tracking-tight sm:text-5xl md:text-6xl">
          Os mundos que você <span className="italic text-primary">atravessou</span>.
        </h1>
        <p className="mt-5 max-w-lg text-sm leading-relaxed text-muted-foreground">
          Cada linha é uma porta que se abriu. Volte quando quiser: a realidade não muda, mas você sim.
        </p>

        {realidades && realidades.length > 0 && (
          <section className="mt-12">
            <h2 className="mb-4 font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">
              Teia de escolhas
            </h2>
            <TeiaRealidades realidades={realidades} />
            <p className="mt-2 text-xs text-muted-foreground">
              Passe o mouse para destacar a linhagem de uma realidade. Clique para revisitá-la.
            </p>
          </section>
        )}

        {realidades && realidades.length > 0 && (
          <div className="mt-12">
            <LinhaTempoJornada realidades={realidades} progresso={progresso} limite={10} />
          </div>
        )}

        <div className="mt-12">
          {realidades === null ? (
            <div className="space-y-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-24 animate-pulse border-b border-border/40" />
              ))}
            </div>
          ) : realidades.length === 0 ? (
            <div className="border border-dashed border-border/80 p-10 text-center">
              <p className="text-sm text-muted-foreground">Nenhuma porta foi aberta ainda.</p>
              <Link
                to="/"
                className="mt-6 inline-block border border-border px-5 py-3 font-mono text-[10px] uppercase tracking-[0.24em] text-foreground transition-colors hover:border-primary/50 hover:text-primary"
              >
                Ir ao corredor
              </Link>
            </div>
          ) : (
            <div className="border-t border-border/60">
              {realidades.map((realidade) => {
                const estado = calcularEstadoFase(realidade, porId, progresso);
                const info = ESTADOS_FASE[estado] || ESTADOS_FASE.descoberta;
                const favorito = Boolean(progresso.favoritos?.[realidade.id]);
                const temNota = Boolean(progresso.notas?.[realidade.id]?.trim());
                return (
                  <Link
                    key={realidade.id}
                    to={`/mundo/${realidade.id}`}
                    className="group flex items-center gap-4 border-b border-border/60 py-4 transition-colors hover:bg-card/40"
                  >
                    <div className="relative h-20 w-14 shrink-0 overflow-hidden border border-border/70">
                      {realidade.imagem_url && (
                        <Image
                          src={realidade.imagem_url}
                          alt={realidade.nome}
                          fittingType="fill"
                          className="h-full w-full object-cover opacity-55 transition-opacity duration-500 group-hover:opacity-90"
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground">
                        <span style={{ color: realidade.cor || "#c99a5b" }}>{realidade.codigo}</span>
                        <span className="h-1 w-1 rounded-full bg-border" />
                        <span className="inline-flex items-center gap-1" style={{ color: info.cor }}>
                          {estado === "bloqueada" && <Lock className="h-2.5 w-2.5" />}
                          {info.curto}
                        </span>
                        {favorito && <Star className="h-2.5 w-2.5 fill-primary text-primary" />}
                        {temNota && <NotebookPen className="h-2.5 w-2.5 text-primary/70" />}
                        <span className="h-1 w-1 rounded-full bg-border" />
                        <span>
                          {realidade.created_date
                            ? new Date(realidade.created_date).toLocaleDateString("pt-BR")
                            : ""}
                        </span>
                      </div>
                      <h2 className="mt-1 truncate font-display text-xl text-foreground md:text-2xl">
                        {realidade.nome}
                      </h2>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">{realidade.divergencia}</p>
                    </div>

                    <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}