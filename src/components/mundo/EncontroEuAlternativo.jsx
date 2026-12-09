import React, { useState } from "react";
import { Ghost, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";

export default function EncontroEuAlternativo({ realidade, onEscolher, aberturaAtiva }) {
  const [estado, setEstado] = useState("ocioso"); // ocioso | chamando | pronto | erro
  const [encontro, setEncontro] = useState(null);
  const [erro, setErro] = useState("");

  const chamar = async () => {
    setEstado("chamando");
    setErro("");
    try {
      const { data } = await base44.functions.invoke("conversarEuAlternativo", {
        realidade_id: realidade.id,
      });
      if (!data?.dialogo) throw new Error(data?.error || "sem encontro");
      setEncontro(data);
      setEstado("pronto");
    } catch {
      setErro("O encontro não se concretizou. O corredor vacilou.");
      setEstado("erro");
    }
  };

  if (estado === "ocioso" || estado === "erro") {
    return (
      <section className="mt-12 border border-dashed border-border bg-card/20 p-6 md:p-8">
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">
          <Ghost className="h-3.5 w-3.5" /> O eu alternativo
        </div>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          Existe alguém neste mundo que tomou as escolhas que você não tomou. Você pode chamá-lo para conversar —
          mas o que ele disser pode abrir portas que só existem neste encontro.
        </p>
        <button
          type="button"
          onClick={chamar}
          className="mt-5 border border-primary/40 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.24em] text-primary transition-colors hover:bg-primary/10"
        >
          Encontrar seu eu alternativo
        </button>
        {estado === "erro" && <p className="mt-3 text-sm text-destructive">{erro}</p>}
      </section>
    );
  }

  if (estado === "chamando") {
    return (
      <section className="mt-12 border border-dashed border-border bg-card/20 p-6 md:p-8">
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Convocando o encontro
        </div>
        <p className="mt-4 text-sm text-muted-foreground">O corredor procura a versão de você que ficou aqui.</p>
      </section>
    );
  }

  return (
    <section className="mt-12 border-l-2 bg-card/40 p-6 md:p-8" style={{ borderColor: realidade.cor || "#c99a5b" }}>
      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">
        <Ghost className="h-3.5 w-3.5" /> O eu alternativo
      </div>

      {encontro.abertura && (
        <p className="mt-5 font-display text-2xl italic leading-snug text-foreground/85">
          “{encontro.abertura}”
        </p>
      )}

      <div className="mt-6 space-y-4">
        {encontro.dialogo.map((linha, i) => (
          <div key={i} className={linha.quem === "eu" ? "text-left" : "text-right"}>
            <p
              className={
                linha.quem === "eu"
                  ? "font-display text-lg leading-snug text-foreground"
                  : "text-[15px] leading-relaxed text-muted-foreground"
              }
            >
              {linha.quem === "eu" ? "— " : "Você: "}
              {linha.fala}
            </p>
          </div>
        ))}
      </div>

      {encontro.escolhas?.length > 0 && (
        <>
          <p className="mt-8 font-mono text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            O que você faz agora?
          </p>
          <div className="mt-4 space-y-3">
            {encontro.escolhas.map((opcao) => (
              <div key={opcao.id} className="border border-border/70 bg-background/40 p-5 transition-colors hover:border-primary/40">
                <p className="text-[15px] leading-relaxed text-foreground/90">{opcao.texto}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{opcao.consequencia}</p>
                <button
                  type="button"
                  onClick={() => onEscolher(opcao)}
                  disabled={!!aberturaAtiva}
                  className="mt-4 border border-primary/40 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.24em] text-primary transition-colors hover:bg-primary/10 disabled:cursor-wait disabled:opacity-50"
                >
                  Abrir esta porta
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}