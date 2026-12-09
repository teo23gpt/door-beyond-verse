import React, { useEffect, useMemo, useState } from "react";
import { Brain, Check, RotateCcw, Sparkles } from "lucide-react";

const FALLBACK = [
  "Portal", "Sombra", "Luz", "Eco", "Fenda", "Cristal",
  "Miragem", "Vertigem", "Pó", "Relíquia", "Abismo", "Prisma",
];

function montarSimbolos(atmosfera) {
  const base = (atmosfera || []).filter(Boolean);
  const unicos = [];
  for (const s of base) {
    if (!unicos.includes(s)) unicos.push(s);
    if (unicos.length === 6) break;
  }
  let i = 0;
  while (unicos.length < 6 && i < FALLBACK.length) {
    if (!unicos.includes(FALLBACK[i])) unicos.push(FALLBACK[i]);
    i++;
  }
  return unicos.slice(0, 6);
}

function embaralhar(simbolos) {
  const cartas = [...simbolos, ...simbolos].map((s, i) => ({
    id: i,
    simbolo: s,
    virada: false,
    combinada: false,
  }));
  for (let i = cartas.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cartas[i], cartas[j]] = [cartas[j], cartas[i]];
  }
  return cartas;
}

export default function DesafioMemoria({ realidade, onVencer }) {
  const simbolos = useMemo(() => montarSimbolos(realidade?.atmosfera), [realidade?.id]);
  const [cartas, setCartas] = useState(() => embaralhar(simbolos));
  const [selecionadas, setSelecionadas] = useState([]);
  const [bloqueio, setBloqueio] = useState(false);
  const [movimentos, setMovimentos] = useState(0);
  const [vencido, setVencido] = useState(false);

  const reiniciar = () => {
    setCartas(embaralhar(simbolos));
    setSelecionadas([]);
    setBloqueio(false);
    setMovimentos(0);
    setVencido(false);
  };

  useEffect(() => {
    reiniciar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [realidade?.id]);

  const clicar = (id) => {
    if (bloqueio || vencido) return;
    const carta = cartas.find((c) => c.id === id);
    if (!carta || carta.virada || carta.combinada) return;
    const novas = cartas.map((c) => (c.id === id ? { ...c, virada: true } : c));
    const sel = [...selecionadas, id];
    setCartas(novas);
    setSelecionadas(sel);
    if (sel.length === 2) {
      setMovimentos((m) => m + 1);
      setBloqueio(true);
      const [a, b] = sel.map((sid) => novas.find((c) => c.id === sid));
      if (a.simbolo === b.simbolo) {
        setTimeout(() => {
          setCartas((cs) =>
            cs.map((c) => (c.simbolo === a.simbolo ? { ...c, combinada: true } : c))
          );
          setSelecionadas([]);
          setBloqueio(false);
        }, 420);
      } else {
        setTimeout(() => {
          setCartas((cs) =>
            cs.map((c) => (sel.includes(c.id) ? { ...c, virada: false } : c))
          );
          setSelecionadas([]);
          setBloqueio(false);
        }, 720);
      }
    }
  };

  const todasCombinadas = cartas.length > 0 && cartas.every((c) => c.combinada);
  useEffect(() => {
    if (todasCombinadas && !vencido) {
      setVencido(true);
      onVencer?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todasCombinadas]);

  const cor = realidade?.cor || "#c99a5b";

  return (
    <section className="mt-12 border border-border/70 bg-card/40 p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">
            <Brain className="h-3.5 w-3.5" /> Desafio · jogo da memória
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Bônus opcional. Encontre os pares para estabilizar esta realidade.
          </p>
        </div>
        <div className="flex items-center gap-4 font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
          <span>movimentos {movimentos}</span>
          <button
            type="button"
            onClick={reiniciar}
            className="inline-flex items-center gap-1.5 border border-border/70 px-3 py-1.5 transition-colors hover:border-primary/50 hover:text-primary"
          >
            <RotateCcw className="h-3 w-3" /> Reiniciar
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
        {cartas.map((c) => {
          const mostra = c.virada || c.combinada;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => clicar(c.id)}
              disabled={mostra || bloqueio || vencido}
              className={`relative flex aspect-square items-center justify-center border text-center transition-all duration-300 ${
                c.combinada
                  ? "border-primary/60 bg-primary/10"
                  : mostra
                  ? "border-border bg-card"
                  : "border-border/60 bg-background/60 hover:border-primary/40"
              } ${vencido ? "cursor-default" : ""}`}
              style={c.combinada ? { boxShadow: `0 0 0 1px ${cor}55 inset` } : undefined}
            >
              {mostra ? (
                <span
                  className="px-1 font-display text-[11px] leading-tight tracking-tight sm:text-sm"
                  style={{ color: c.combinada ? cor : "hsl(var(--foreground))" }}
                >
                  {c.simbolo}
                </span>
              ) : (
                <span
                  className="porta-luz h-1.5 w-1.5 rounded-full"
                  style={{ background: cor }}
                />
              )}
            </button>
          );
        })}
      </div>

      {vencido && (
        <div
          className="mt-6 flex items-start gap-3 border-l-2 p-4"
          style={{ borderColor: cor, background: `${cor}11` }}
        >
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0" style={{ color: cor }} />
          <div>
            <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.26em]" style={{ color: cor }}>
              <Check className="h-3 w-3" /> Realidade estabilizada
            </p>
            <p className="mt-2 text-sm text-foreground/85">
              Os símbolos se alinharam. A estabilidade deste mundo subiu em +8.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}