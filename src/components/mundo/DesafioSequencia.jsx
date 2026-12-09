import React, { useEffect, useMemo, useState } from "react";
import { Fingerprint, RotateCcw, ShieldCheck, X } from "lucide-react";

const PADRAO = ["NORTE", "ECO", "LUZ", "VAZIO"];

function embaralhar(lista) {
  return [...lista].sort(() => Math.random() - 0.5);
}

export default function DesafioSequencia({ realidade, onVencer }) {
  const codigo = useMemo(() => {
    const base = (realidade?.atmosfera || []).map((item) => item.toUpperCase()).filter(Boolean);
    return [...new Set([...base, ...PADRAO])].slice(0, 4);
  }, [realidade?.id]);
  const [ordem, setOrdem] = useState(() => embaralhar(codigo));
  const [entrada, setEntrada] = useState([]);
  const [falhas, setFalhas] = useState(0);
  const [resolvido, setResolvido] = useState(false);
  const [mensagem, setMensagem] = useState("Observe a pulsação dos quatro sinais e repita a ordem correta.");

  useEffect(() => {
    setOrdem(embaralhar(codigo));
    setEntrada([]);
    setFalhas(0);
    setResolvido(false);
    setMensagem("Observe a pulsação dos quatro sinais e repita a ordem correta.");
  }, [realidade?.id, codigo]);

  const reiniciar = () => {
    setOrdem(embaralhar(codigo));
    setEntrada([]);
    setFalhas((valor) => valor + 1);
    setMensagem("A sequência foi reescrita. Tente ouvir o ritmo antes de tocar.");
  };

  const tocar = (simbolo) => {
    if (resolvido || entrada.includes(simbolo)) return;
    const proximo = [...entrada, simbolo];
    const esperado = ordem[proximo.length - 1];
    if (simbolo !== esperado) {
      setFalhas((valor) => valor + 1);
      setEntrada([]);
      setMensagem("A realidade recusou o padrão. O primeiro pulso voltou ao início.");
      return;
    }
    setEntrada(proximo);
    if (proximo.length === ordem.length) {
      setResolvido(true);
      setMensagem("Padrão aceito. Uma nova camada desta realidade ficou visível.");
      onVencer?.();
    }
  };

  return (
    <section className="mt-8 border border-[#9b7cff]/40 bg-[#9b7cff]/[0.035] p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-[#bca8ff]">
            <Fingerprint className="h-3.5 w-3.5" /> Fase extra · protocolo de convergência
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">{mensagem}</p>
        </div>
        <div className="flex items-center gap-3 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
          <span>falhas {falhas}</span>
          <button type="button" onClick={reiniciar} className="inline-flex items-center gap-1.5 border border-border/70 px-3 py-1.5 hover:border-[#bca8ff]/60 hover:text-[#bca8ff]"><RotateCcw className="h-3 w-3" /> reordenar</button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {ordem.map((simbolo, index) => (
          <div key={`${simbolo}-${index}`} className={`border p-3 text-center font-mono text-[9px] uppercase tracking-[0.16em] transition-all ${entrada[index] === simbolo ? "border-[#bca8ff] bg-[#bca8ff]/15 text-[#d8ceff]" : "border-border/60 bg-background/40 text-muted-foreground"}`}>
            pulso {index + 1}
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {codigo.map((simbolo) => {
          const ativo = entrada.includes(simbolo);
          return (
            <button key={simbolo} type="button" disabled={ativo || resolvido} onClick={() => tocar(simbolo)} className={`border px-3 py-4 font-display text-lg transition-all ${ativo ? "border-[#bca8ff]/40 bg-[#bca8ff]/10 text-[#bca8ff]" : "border-border/70 bg-card/40 text-foreground hover:border-[#bca8ff]/70 hover:-translate-y-0.5"}`}>
              {simbolo}
            </button>
          );
        })}
      </div>

      {resolvido && <div className="mt-5 flex items-start gap-3 border-l-2 border-[#bca8ff] bg-[#bca8ff]/10 p-4"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#bca8ff]" /><p className="text-sm text-foreground/85">Fase concluída. A estabilidade recebeu um pulso de +12 e a rota oculta foi registrada.</p></div>}
      {!resolvido && entrada.length > 0 && <p className="mt-4 flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground"><X className="h-3 w-3 text-[#bca8ff]" /> {entrada.length}/{ordem.length} pulsos confirmados</p>}
    </section>
  );
}
