import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Box, Sparkles, ArrowUpRight, Check } from "lucide-react";
import { base44 } from "@/api/base44Client";

const RARIDADE = {
  comum: { label: "comum", cor: "text-muted-foreground", borda: "border-border/70" },
  incomum: { label: "incomum", cor: "text-chart-2", borda: "border-chart-2/50" },
  raro: { label: "raro", cor: "text-chart-3", borda: "border-chart-3/50" },
  lendario: { label: "lendário", cor: "text-primary", borda: "border-primary/60" },
};

export default function ColetarArtefatos({ realidade }) {
  const [coletados, setColetados] = useState([]);
  const [novos, setNovos] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;
    setNovos([]);
    if (!realidade?.id) return;
    base44.entities.Artefato.filter({ realidade_id: realidade.id }, { sort: "-created_date", limit: 20 })
      .then((page) => ativo && setColetados(page.items || []))
      .catch(() => ativo && setColetados([]));
    return () => {
      ativo = false;
    };
  }, [realidade?.id]);

  const coletar = async () => {
    if (carregando) return;
    setErro("");
    setCarregando(true);
    try {
      const { data } = await base44.functions.invoke("coletarArtefato", { realidade_id: realidade.id });
      if (!data?.artefatos?.length) throw new Error("nada encontrado");
      const criados = await base44.entities.Artefato.bulkCreate(data.artefatos);
      setNovos(criados);
      setColetados((prev) => [...criados, ...prev]);
    } catch (e) {
      setErro("A Caixa não respondeu. Tente novamente.");
    } finally {
      setCarregando(false);
    }
  };

  return (
    <section className="mt-12 border border-border/70 bg-card/40 p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-[#00e1ff]/80">
            <Box className="h-3.5 w-3.5" /> A Caixa · Dark Matter
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Colete artefatos e evidências deste mundo para usar na investigação.
          </p>
        </div>
        <button
          type="button"
          onClick={coletar}
          disabled={carregando}
          className="border border-[#00e1ff]/50 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.24em] text-[#00e1ff] transition-colors hover:bg-[#00e1ff]/10 disabled:cursor-wait disabled:opacity-50"
        >
          {carregando ? "Vasculhando..." : "Coletar artefatos"}
        </button>
      </div>

      {erro && <p className="mt-4 text-sm text-destructive">{erro}</p>}

      {novos.length > 0 && (
        <div className="mt-6 space-y-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-primary/80">
            <Sparkles className="mr-1 inline h-3 w-3" /> Recém-coletados
          </p>
          {novos.map((a, i) => {
            const rar = RARIDADE[a.raridade] || RARIDADE.comum;
            return (
              <div key={a.id || i} className={`revelar border ${rar.borda} bg-background/60 p-4`} style={{ animationDelay: `${i * 0.08}s` }}>
                <div className="flex items-center justify-between gap-3">
                  <p className="font-display text-lg text-foreground">{a.nome}</p>
                  <span className={`font-mono text-[9px] uppercase tracking-[0.22em] ${rar.cor}`}>
                    {a.tipo} · {rar.label}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-foreground/80">{a.descricao}</p>
                {a.uso_investigacao && (
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Uso na investigação: {a.uso_investigacao}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {coletados.length > 0 && (
        <div className="mt-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
            <Check className="mr-1 inline h-3 w-3" /> {coletados.length} artefato(s) deste mundo na Caixa
          </p>
        </div>
      )}

      <Link
        to="/caixa"
        className="mt-5 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.24em] text-muted-foreground transition-colors hover:text-[#00e1ff]"
      >
        Abrir a Caixa <ArrowUpRight className="h-3 w-3" />
      </Link>
    </section>
  );
}