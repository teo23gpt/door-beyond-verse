import React, { useCallback, useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import CorredorNav from "@/components/corredor/CorredorNav";
import DossieCard from "@/components/investigacao/DossieCard";
import DossieDetalhe from "@/components/investigacao/DossieDetalhe";
import PainelArtefatos from "@/components/investigacao/PainelArtefatos";
import { Som } from "@/lib/som";

function PlacarCard({ rotulo, valor, destaque }) {
  return (
    <div className="border border-border/60 bg-card/30 p-4">
      <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-muted-foreground">{rotulo}</p>
      <p className={`mt-2 font-display text-3xl leading-none ${destaque ? "text-primary" : "text-foreground"}`}>
        {valor}
      </p>
    </div>
  );
}

export default function Investigacao() {
  const [dossies, setDossies] = useState(null);
  const [selecionado, setSelecionado] = useState(null);
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState("");

  const carregar = useCallback(() => {
    base44.entities.Dossie.filter({}, { sort: "numero", limit: 60 })
      .then((page) => setDossies(page.items))
      .catch(() => setDossies([]));
  }, []);

  useEffect(() => {
    Som.setAmbiente("radio");
    return () => Som.limparAmbiente();
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const stats = useMemo(() => {
    const lista = dossies || [];
    const resolvidos = lista.filter((d) => d.status === "resolvido").length;
    const errados = lista.filter((d) => d.status === "errado").length;
    const abertos = lista.filter((d) => (d.status || "aberto") === "aberto").length;
    const julgados = resolvidos + errados;
    const acerto = julgados > 0 ? Math.round((resolvidos / julgados) * 100) : 0;
    return { resolvidos, errados, abertos, acerto };
  }, [dossies]);

  const proximo = useMemo(
    () => (dossies || []).reduce((maior, d) => Math.max(maior, Number(d.numero) || 0), 0) + 1,
    [dossies]
  );

  const novoDossie = useCallback(async () => {
    if (gerando) return;
    setErro("");
    setGerando(true);
    try {
      const { data } = await base44.functions.invoke("gerarDossie", { numero: proximo });
      if (!data?.dossie) throw new Error(data?.error || "erro");
      const criado = await base44.entities.Dossie.create(data.dossie);
      carregar();
      setSelecionado(criado);
    } catch {
      setErro("Não foi possível abrir o dossiê. Tente novamente.");
    } finally {
      setGerando(false);
    }
  }, [gerando, proximo, carregar]);

  const acusar = useCallback(
    async (suspeitoId) => {
      if (!selecionado) return;
      const status = suspeitoId === selecionado.culpado_id ? "resolvido" : "errado";
      try {
        const atualizado = await base44.entities.Dossie.update(selecionado.id, { status });
        const novoStatus = atualizado?.status || status;
        setSelecionado({ ...selecionado, status: novoStatus });
        setDossies((lista) =>
          (lista || []).map((d) => (d.id === selecionado.id ? { ...d, status: novoStatus } : d))
        );
      } catch {
        setErro("Não foi possível registrar a acusação.");
      }
    },
    [selecionado]
  );

  return (
    <div className="min-h-screen">
      <CorredorNav />

      <main className="mx-auto max-w-5xl px-5 pb-28 pt-14 md:px-8 md:pt-20">
        <p className="font-mono text-[10px] uppercase tracking-[0.44em] text-primary/80">Modo jogo · investigação</p>
        <h1 className="mt-6 font-display text-5xl leading-[0.98] tracking-tight md:text-6xl">
          Desvende <span className="italic text-primary">os casos</span>.
        </h1>
        <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Você é o investigador. Leia o relato, ouça os suspeitos, cruze as evidências e formalize a acusação.
        </p>

        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          <PlacarCard rotulo="Em aberto" valor={dossies === null ? "—" : stats.abertos} />
          <PlacarCard rotulo="Resolvidos" valor={dossies === null ? "—" : stats.resolvidos} destaque />
          <PlacarCard rotulo="Encerrados" valor={dossies === null ? "—" : stats.errados} />
          <PlacarCard rotulo="Acerto" valor={dossies === null ? "—" : `${stats.acerto}%`} destaque />
        </div>

        <div className="mt-8 border border-border/60 bg-card/30 p-4 text-sm leading-relaxed text-muted-foreground">
          <p>
            <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-primary/80">Conteúdo sensível — </span>
            casos fictícios inspirados em padrões reais de violência contra a mulher, com fins educativos.
            Se você ou alguém precisa de ajuda, ligue <span className="text-foreground">180</span>.
          </p>
        </div>

        <PainelArtefatos />

        {selecionado ? (
          <div className="mt-10 revelar">
            <DossieDetalhe
              dossie={selecionado}
              onVoltar={() => setSelecionado(null)}
              onAcusar={acusar}
            />
          </div>
        ) : (
          <div className="mt-12">
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-[10px] uppercase tracking-[0.3em] text-muted-foreground">Dossiês</h2>
              <button
                type="button"
                onClick={novoDossie}
                disabled={gerando}
                className="border border-primary/50 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.24em] text-primary transition-colors hover:bg-primary/10 disabled:opacity-50"
              >
                {gerando ? "Montando dossiê…" : "Abrir novo dossiê"}
              </button>
            </div>

            {dossies === null ? (
              <div className="mt-6 space-y-4">
                {[0, 1].map((i) => (
                  <div key={i} className="h-20 animate-pulse border-b border-border/40" />
                ))}
              </div>
            ) : dossies.length === 0 ? (
              <p className="mt-8 text-sm text-muted-foreground">Nenhum dossiê aberto. Comece um novo.</p>
            ) : (
              <div className="mt-4 border-t border-border/60">
                {dossies.map((d) => (
                  <DossieCard key={d.id} dossie={d} onAbrir={setSelecionado} />
                ))}
              </div>
            )}

            {erro && <p className="mt-4 text-sm text-destructive">{erro}</p>}
          </div>
        )}
      </main>
    </div>
  );
}