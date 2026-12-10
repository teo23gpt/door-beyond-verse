import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import CorredorNav from "@/components/corredor/CorredorNav";
import CorredorInfinito from "@/components/corredor/CorredorInfinito";
import AberturaOverlay from "@/components/corredor/AberturaOverlay";
import AvatarConversa from "@/components/corredor/AvatarConversa";
import { Box, Columns2 } from "lucide-react";
import { Som } from "@/lib/som";
import { inscreverProgresso, obterProgresso, registrarAberturaPorta } from "@/lib/progressoMapa";

const Corredor3D = lazy(() => import("@/components/corredor/Corredor3D"));

export default function Corredor() {
  const [realidades, setRealidades] = useState(null);
  const [progresso, setProgresso] = useState(() => obterProgresso());
  const [abrindo, setAbrindo] = useState(false);
  const [erro, setErro] = useState("");
  const [modo3D, setModo3D] = useState(false);
  const navigate = useNavigate();

  useEffect(() => inscreverProgresso(setProgresso), []);

  const proxima = useMemo(
    () => (realidades || []).reduce((maior, r) => Math.max(maior, Number(r.numero_porta) || 0), 0) + 1,
    [realidades]
  );

  useEffect(() => {
    Som.setAmbiente("vento");
    return () => Som.limparAmbiente();
  }, []);

  useEffect(() => {
    base44.entities.Realidade.filter({}, { sort: "numero_porta", limit: 60 })
      .then((page) => setRealidades(page.items))
      .catch(() => setRealidades([]));
  }, []);

  const abrirPorta = useCallback(async () => {
    if (abrindo) return;
    setErro("");
    setAbrindo(true);
    try {
      const { data } = await base44.functions.invoke("abrirPorta", {
        numero: proxima,
        evitar: (realidades || []).slice(-10).map((r) => r.nome),
      });
      if (!data?.realidade) throw new Error(data?.error || "porta fechada");

      const criada = await base44.entities.Realidade.create({
        ...data.realidade,
        numero_porta: proxima,
        codigo: `PORTA ${String(proxima).padStart(3, "0")}`,
      });

      registrarAberturaPorta(criada);
      navigate(`/mundo/${criada.id}`);
    } catch {
      setAbrindo(false);
      setErro("A realidade não se estabilizou. O corredor pode estar instável nesta coordenada.");
    }
  }, [abrindo, proxima, realidades, navigate]);

  return (
    <div className="min-h-screen">
      <CorredorNav />
      <button
        type="button"
        onClick={() =>
          setModo3D((v) => {
            const proximo = !v;
            Som.mapaModo(proximo ? 1 : 0);
            return proximo;
          })
        }
        className="absolute right-5 top-20 z-30 flex items-center gap-2 border border-border/70 bg-background/60 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.24em] text-muted-foreground backdrop-blur transition-colors hover:border-primary/50 hover:text-primary md:right-8"
      >
        {modo3D ? <Columns2 className="h-3.5 w-3.5" /> : <Box className="h-3.5 w-3.5" />}
        {modo3D ? "Modo 2D" : "Modo 3D"}
      </button>

      {modo3D ? (
        <Suspense
          fallback={
            <div className="flex h-[75vh] flex-col items-center justify-center gap-3">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-primary" />
              <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-muted-foreground">
                carregando corredor 3D
              </p>
            </div>
          }
        >
          <Corredor3D
            realidades={realidades}
            progresso={progresso}
            proxima={proxima}
            onAbrir={abrirPorta}
            onEntrar={(id) => navigate(`/mundo/${id}`)}
            abrindo={abrindo}
          />
        </Suspense>
      ) : (
        <CorredorInfinito
          realidades={realidades}
          progresso={progresso}
          proxima={proxima}
          onAbrir={abrirPorta}
          abrindo={abrindo}
        />
      )}
      <AvatarConversa realidades={realidades || []} proxima={proxima} />
      {(abrindo || erro) && (
        <AberturaOverlay
          numero={proxima}
          erro={erro}
          onTentar={abrirPorta}
          onFechar={() => setErro("")}
        />
      )}
    </div>
  );
}
