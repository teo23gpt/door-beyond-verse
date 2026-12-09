import React, { useEffect, useRef, useState } from "react";
import { Compass, Loader2, Send, X } from "lucide-react";
import { base44 } from "@/api/base44Client";

export default function GuiaIA({ realidade }) {
  const [aberto, setAberto] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [orientacao, setOrientacao] = useState(null);
  const [consideracoes, setConsideracoes] = useState([]);
  const [pergunta, setPergunta] = useState("");
  const [resposta, setResposta] = useState("");
  const [erro, setErro] = useState("");
  const idRef = useRef(null);

  useEffect(() => {
    setOrientacao(null);
    setConsideracoes([]);
    setResposta("");
    setErro("");
    setPergunta("");
    idRef.current = realidade?.id || null;
  }, [realidade?.id]);

  const abrir = async () => {
    if (!realidade?.id) return;
    setAberto(true);
    if (orientacao) return;
    setCarregando(true);
    setErro("");
    try {
      const { data } = await base44.functions.invoke("orientarGuia", {
        realidade_id: realidade.id,
      });
      if (data?.modo === "orientacao") {
        setOrientacao(data.orientacao);
        setConsideracoes(data.consideracoes || []);
      } else {
        throw new Error(data?.error || "silêncio");
      }
    } catch {
      setErro("O guia não respondeu agora. Tente novamente.");
    } finally {
      setCarregando(false);
    }
  };

  const perguntar = async (e) => {
    e.preventDefault();
    if (!pergunta.trim() || carregando) return;
    setCarregando(true);
    setErro("");
    setResposta("");
    try {
      const { data } = await base44.functions.invoke("orientarGuia", {
        realidade_id: realidade.id,
        pergunta: pergunta.trim(),
      });
      if (data?.modo === "pergunta") {
        setResposta(data.resposta);
      } else {
        throw new Error(data?.error || "silêncio");
      }
    } catch {
      setErro("O guia não respondeu a essa pergunta.");
    } finally {
      setCarregando(false);
    }
  };

  if (!aberto) {
    return (
      <button
        type="button"
        onClick={abrir}
        className="group fixed bottom-6 left-6 z-40 flex items-center gap-2 border border-primary/40 bg-background/80 px-4 py-3 font-mono text-[10px] uppercase tracking-[0.24em] text-primary backdrop-blur transition-colors hover:bg-primary/10"
      >
        <Compass className="h-4 w-4 transition-transform duration-500 group-hover:rotate-45" />
        Guia
      </button>
    );
  }

  return (
    <aside className="fixed bottom-6 left-6 z-40 flex max-h-[70vh] w-[min(92vw,420px)] flex-col overflow-hidden border border-border bg-card/95 backdrop-blur-xl">
      <header className="flex items-center justify-between border-b border-border/70 px-4 py-3">
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">
          <Compass className="h-4 w-4" /> O Guia
        </div>
        <button
          type="button"
          onClick={() => setAberto(false)}
          className="text-muted-foreground transition-colors hover:text-foreground"
          aria-label="Fechar guia"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        {carregando && !orientacao ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> O guia observa o mundo…
          </div>
        ) : erro && !orientacao ? (
          <p className="text-sm text-destructive">{erro}</p>
        ) : (
          <>
            {orientacao && (
              <p className="text-[15px] leading-relaxed text-foreground/90">{orientacao}</p>
            )}
            {consideracoes.length > 0 && (
              <ul className="mt-4 space-y-2">
                {consideracoes.map((c, i) => (
                  <li key={i} className="flex gap-2 text-sm leading-relaxed text-muted-foreground">
                    <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-primary/70" />
                    {c}
                  </li>
                ))}
              </ul>
            )}
            {resposta && (
              <div className="mt-5 border-t border-border/60 pt-4">
                <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-primary/70">Resposta do guia</p>
                <p className="mt-2 text-[15px] leading-relaxed text-foreground/85">{resposta}</p>
              </div>
            )}
            {erro && <p className="mt-3 text-sm text-destructive">{erro}</p>}
          </>
        )}
      </div>

      <form onSubmit={perguntar} className="border-t border-border/70 p-3">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={pergunta}
            onChange={(e) => setPergunta(e.target.value)}
            placeholder="Pergunte ao guia sobre este mundo…"
            className="flex-1 border border-border bg-background/60 px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50"
          />
          <button
            type="submit"
            disabled={!pergunta.trim() || carregando}
            className="flex h-9 w-9 items-center justify-center border border-primary/40 text-primary transition-colors hover:bg-primary/10 disabled:opacity-40"
            aria-label="Enviar pergunta"
          >
            {carregando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </button>
        </div>
      </form>
    </aside>
  );
}