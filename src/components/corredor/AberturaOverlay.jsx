import React, { useEffect, useState } from "react";
import { Som } from "@/lib/som";

const ETAPAS = [
  "Localizando a fenda",
  "Sincronizando sua assinatura",
  "Dobrando o corredor",
  "Esculpindo o mundo",
  "Estabilizando a luz da porta",
];

export default function AberturaOverlay({ numero, erro, onTentar, onFechar }) {
  const [etapa, setEtapa] = useState(0);

  useEffect(() => {
    Som.porta();
  }, []);

  useEffect(() => {
    if (erro) return;
    const timer = setInterval(() => setEtapa((v) => (v + 1) % ETAPAS.length), 2400);
    return () => clearInterval(timer);
  }, [erro]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background/95 px-6 backdrop-blur-md">
      <div className="relative flex h-64 w-36 items-center justify-center border border-primary/30">
        <div className="absolute inset-0 bg-gradient-to-t from-primary/25 to-transparent porta-luz" />
        <div className="absolute inset-x-0 bottom-0 h-1 bg-primary/70 porta-luz" />
        <span className="relative font-display text-4xl text-primary/80">
          {String(numero).padStart(3, "0")}
        </span>
        <span className="respirar pointer-events-none absolute -inset-16 -z-10 rounded-full bg-primary/10 blur-3xl" />
      </div>

      {erro ? (
        <>
          <p className="mt-10 max-w-sm text-center text-sm leading-relaxed text-foreground/80">{erro}</p>
          <div className="mt-6 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.24em]">
            <button
              type="button"
              onClick={onTentar}
              className="border border-primary/50 px-4 py-2 text-primary transition-colors hover:bg-primary/10"
            >
              Tentar de novo
            </button>
            <button
              type="button"
              onClick={onFechar}
              className="px-4 py-2 text-muted-foreground transition-colors hover:text-foreground"
            >
              Voltar
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-10 font-mono text-[10px] uppercase tracking-[0.34em] text-muted-foreground">
            {ETAPAS[etapa]}
          </p>
          <p className="mt-3 font-display text-2xl text-foreground/80">
            abrindo a porta {String(numero).padStart(3, "0")}
          </p>
        </>
      )}
    </div>
  );
}