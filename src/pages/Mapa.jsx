import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crosshair,
  Download,
  Eye,
  EyeOff,
  Layers,
  Lock,
  Map as MapIcon,
  Maximize2,
  NotebookPen,
  Route,
  Sparkles,
  Star,
  Unlock,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import CorredorNav from "@/components/corredor/CorredorNav";
import { useIsMobile } from "@/hooks/use-mobile";
import { Som } from "@/lib/som";
import { exportarMapaPNG } from "@/lib/exportarMapa";
import LinhaTempoJornada from "@/components/registro/LinhaTempoJornada";

const Mapa3D = lazy(() => import("@/components/registro/Mapa3D"));
import {
  ESTADOS_FASE,
  ORDEM_ESTADOS,
  alternarFavorito,
  calcularEstadoFase,
  chaveConexao,
  estaBloqueada,
  estaDesafioConcluido,
  estabilidadeRealidade,
  estadoConexao,
  inscreverProgresso,
  marcarDesbloqueiosVistos,
  montarCadeiaRota,
  motivoBloqueio,
  obterDesbloqueiosPendentes,
  obterProgresso,
  salvarNota,
  salvarPreferenciasMapa,
  salvarRotaAtiva,
} from "@/lib/progressoMapa";

const LEIS = [
  { nome: "Entrelaçamento", desc: "Realidades que se tocam no ponto de divergência." },
  { nome: "Emaranhamento", desc: "Escolhas que conectam mundos instantaneamente." },
  { nome: "Superposição", desc: "Vários destinos coexistem até serem observados." },
  { nome: "Decoerência", desc: "A observação colapsa o multiverso em um caminho." },
  { nome: "Singularidade", desc: "Onde as leis conhecidas deixam de valer." },
  { nome: "Horizonte de Eventos", desc: "A fronteira além da qual nada retorna." },
];

function leiPara(depth) {
  return LEIS[Math.min(depth, LEIS.length - 1)];
}

export default function Mapa() {
  const [items, setItems] = useState(null);
  const [erro, setErro] = useState(false);
  const [progresso, setProgresso] = useState(() => obterProgresso());
  const [ativo, setAtivo] = useState(() => obterProgresso().rotaAtiva?.selecionadaId || null);
  const [modo3d, setModo3d] = useState(true);
  const [avisoFallback2D, setAvisoFallback2D] = useState(false);
  const [cameraComando, setCameraComando] = useState(null);
  const [notaTexto, setNotaTexto] = useState("");
  const [notaSalva, setNotaSalva] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [exportadoOk, setExportadoOk] = useState(false);
  const captura3DRef = useRef(null);
  const somDesbloqueioTocadoRef = useRef(false);
  const isMobile = useIsMobile();
  const navigate = useNavigate();

  const mostrarLabels = progresso.preferenciasMapa?.mostrarLabels !== false;
  const filtroEstado = progresso.preferenciasMapa?.filtroEstado || "todos";
  const apenasFavoritos = Boolean(progresso.preferenciasMapa?.apenasFavoritos);

  useEffect(() => inscreverProgresso(setProgresso), []);

  useEffect(() => {
    Som.setCena("mapa");
    Som.setAmbiente("mapa");
    return () => {
      Som.limparAmbiente();
      Som.setCena("corredor");
    };
  }, []);

  useEffect(() => {
    base44.entities.Realidade.filter({}, { sort: "numero_porta", limit: 150 })
      .then((p) => setItems(p.items || []))
      .catch(() => {
        setItems([]);
        setErro(true);
      });
  }, []);

  const dados = useMemo(() => {
    const lista = items || [];
    const porId = {};
    lista.forEach((r) => {
      porId[r.id] = r;
    });
    const filhos = {};
    const raizes = [];
    lista.forEach((r) => {
      if (r.origem_id && porId[r.origem_id]) {
        (filhos[r.origem_id] ||= []).push(r);
      } else {
        raizes.push(r);
      }
    });

    const profundidade = {};
    const fila = raizes.map((r) => ({ id: r.id, d: 0 }));
    while (fila.length) {
      const { id, d } = fila.shift();
      profundidade[id] = d;
      (filhos[id] || []).forEach((c) => fila.push({ id: c.id, d: d + 1 }));
    }
    lista.forEach((r) => {
      if (!(r.id in profundidade)) profundidade[r.id] = 0;
    });

    const maxDepth = Math.max(0, ...Object.values(profundidade));
    const niveis = Array.from({ length: maxDepth + 1 }, () => []);
    lista.forEach((r) => niveis[profundidade[r.id]].push(r));
    niveis.forEach((nv) => nv.sort((a, b) => (a.numero_porta || 0) - (b.numero_porta || 0)));

    const X = 220;
    const Y = 104;
    const contagemEstados = {
      descoberta: 0,
      visitada: 0,
      concluida: 0,
      instavel: 0,
      bloqueada: 0,
    };

    const nos = lista.map((r) => {
      const d = profundidade[r.id];
      const idx = niveis[d].indexOf(r);
      const estado = calcularEstadoFase(r, porId, progresso);
      contagemEstados[estado] = (contagemEstados[estado] || 0) + 1;
      return {
        r,
        d,
        idx,
        x: d * X + 82,
        y: idx * Y + 96,
        estado,
        favorito: Boolean(progresso.favoritos?.[r.id]),
        temNota: Boolean(progresso.notas?.[r.id]?.trim()),
        bloqueio: motivoBloqueio(r, porId, progresso),
      };
    });

    const noMapa = {};
    nos.forEach((n) => {
      noMapa[n.r.id] = n;
    });

    const arestas = [];
    lista.forEach((r) => {
      if (r.origem_id && noMapa[r.origem_id] && noMapa[r.id]) {
        arestas.push({
          de: noMapa[r.origem_id],
          para: noMapa[r.id],
          chave: chaveConexao(r.origem_id, r.id),
          estado: estadoConexao(porId[r.origem_id], r, porId, progresso),
        });
      }
    });

    const largura = Math.max((maxDepth + 1) * X + 80, 520);
    const altura = Math.max(...niveis.map((n) => n.length), 1) * Y + 86;

    return {
      nos,
      noMapa,
      arestas,
      largura,
      altura,
      maxDepth,
      niveis,
      total: lista.length,
      porId,
      filhos,
      contagemEstados,
    };
  }, [items, progresso]);

  const desbloqueiosPendentes = useMemo(() => obterDesbloqueiosPendentes(progresso), [progresso]);

  // Restaura seleção inicial ou destaca automaticamente uma conexão recém-desbloqueada
  useEffect(() => {
    if (!items || !items.length) return;
    if (desbloqueiosPendentes.length > 0) {
      const alvo = desbloqueiosPendentes[0].destinoId;
      if (dados.porId[alvo]) {
        setAtivo(alvo);
      }
      if (!somDesbloqueioTocadoRef.current) {
        somDesbloqueioTocadoRef.current = true;
        Som.mapaDesbloquear();
      }
      return;
    }
    if (ativo && !dados.porId[ativo]) {
      setAtivo(items[0].id);
    } else if (!ativo && items[0]) {
      const salvo = progresso.rotaAtiva?.selecionadaId;
      setAtivo(salvo && dados.porId[salvo] ? salvo : items[0].id);
    }
  }, [items, dados.porId, desbloqueiosPendentes, ativo, progresso.rotaAtiva?.selecionadaId]);

  const cadeia = useMemo(
    () => (ativo ? montarCadeiaRota(ativo, dados.porId, dados.filhos, progresso) : null),
    [ativo, dados.porId, dados.filhos, progresso]
  );

  const rota = cadeia?.caminhoCompleto || null;
  const noAtivo = ativo ? dados.noMapa[ativo] : null;

  // Sincroniza a nota do nó selecionado
  useEffect(() => {
    setNotaTexto(ativo ? progresso.notas?.[ativo] || "" : "");
  }, [ativo, progresso.notas]);

  // Persiste progresso de rota em localStorage
  useEffect(() => {
    if (!cadeia || !ativo) return;
    salvarRotaAtiva({
      selecionadaId: ativo,
      caminhoIds: cadeia.caminhoCompleto.map((r) => r.id),
      proximoId: cadeia.proximoMundo?.id || null,
    });
  }, [ativo, cadeia]);

  const passaFiltro = useCallback(
    (no) => {
      if (apenasFavoritos && !no.favorito) return false;
      if (filtroEstado !== "todos" && no.estado !== filtroEstado) return false;
      return true;
    },
    [apenasFavoritos, filtroEstado]
  );

  const naRota = (id) => !rota || rota.some((r) => r.id === id);
  const arestaNaRota = (a) => {
    if (!rota || rota.length < 2) return true;
    for (let i = 1; i < rota.length; i++) {
      if (rota[i - 1].id === a.de.r.id && rota[i].id === a.para.r.id) return true;
    }
    return false;
  };

  const arsenal = useMemo(() => {
    const lista = items || [];
    const ativas = [];
    lista.forEach((r) => {
      const est = estabilidadeRealidade(r);
      if (estaDesafioConcluido(r, progresso) && est >= 40 && Array.isArray(r.habilidades)) {
        r.habilidades.forEach((h) =>
          ativas.push({ id: h.id, nome: h.nome, descricao: h.descricao, codigo: r.codigo, mundo: r.nome, cor: r.cor })
        );
      }
    });
    return ativas;
  }, [items, progresso]);

  const selecionarNo = useCallback(
    (id, comSom = false) => {
      if (!id || !dados.porId[id]) return;
      setAtivo(id);
      if (comSom) {
        const no = dados.noMapa[id];
        if (no?.estado === "bloqueada") Som.mapaBloqueado();
        else Som.mapaSelecionar(no?.d || 0);
      }
    },
    [dados.porId, dados.noMapa]
  );

  const abrirFase = useCallback(
    (id) => {
      const alvo = dados.porId[id];
      if (!alvo) return;
      if (estaBloqueada(alvo, dados.porId, progresso)) {
        Som.mapaBloqueado();
        setAtivo(id);
        return;
      }
      Som.mapaAbrir();
      navigate(`/mundo/${id}`);
    },
    [dados.porId, progresso, navigate]
  );

  const handleFavorito = (id) => {
    const novo = alternarFavorito(id, dados.porId[id]);
    Som.mapaFavorito(novo);
  };

  const handleNotaChange = (e) => {
    const valor = e.target.value;
    setNotaTexto(valor);
    if (!ativo) return;
    salvarNota(ativo, valor, dados.porId[ativo]);
    setNotaSalva(true);
    window.clearTimeout(window.__doorMapaNotaTimer);
    window.__doorMapaNotaTimer = window.setTimeout(() => setNotaSalva(false), 1500);
  };

  const registrarCaptura3D = useCallback((fn) => {
    captura3DRef.current = fn;
  }, []);

  const handleExportarPNG = async () => {
    if (exportando || !dados.total) return;
    setExportando(true);
    try {
      const snapshot3D = modo3d && captura3DRef.current ? captura3DRef.current() : null;
      await exportarMapaPNG({
        modo: modo3d ? "3d" : "2d",
        snapshot3D,
        dados,
        rota,
        leis: LEIS,
      });
      Som.mapaSelecionar(2);
      setExportadoOk(true);
      window.clearTimeout(window.__doorExportTimer);
      window.__doorExportTimer = window.setTimeout(() => setExportadoOk(false), 2200);
    } catch {
      /* falha silenciosa de exportação */
    } finally {
      setExportando(false);
    }
  };

  const handleFallback2D = useCallback(() => {
    setAvisoFallback2D(true);
    setModo3d(false);
  }, []);

  const dispararCamera = (tipo) => {
    setCameraComando({ tipo, nonce: Date.now() });
  };

  const totalFavoritos = useMemo(
    () => dados.nos.filter((n) => n.favorito).length,
    [dados.nos]
  );

  const renderCartaoNoSelecionado = (compacto = false) => {
    if (!noAtivo) return null;
    const r = noAtivo.r;
    const infoEstado = ESTADOS_FASE[noAtivo.estado] || ESTADOS_FASE.descoberta;
    const est = estabilidadeRealidade(r);
    const bloqueada = noAtivo.estado === "bloqueada";
    const proximo = cadeia?.proximoMundo || null;
    const proximoBloqueado = proximo ? estaBloqueada(proximo, dados.porId, progresso) : false;

    return (
      <div
        className={
          compacto
            ? "border border-primary/40 bg-background/85 p-4 shadow-2xl backdrop-blur-md"
            : "border-t border-border/60 bg-background/75 p-4"
        }
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em]">
              <span style={{ color: infoEstado.cor }}>{r.codigo}</span>
              <span
                className="inline-flex items-center gap-1 border px-1.5 py-0.5 text-[8px]"
                style={{
                  borderColor: `${infoEstado.cor}66`,
                  color: infoEstado.cor,
                  backgroundColor: `${infoEstado.cor}14`,
                }}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: infoEstado.cor }} />
                {infoEstado.label}
              </span>
            </div>
            <p className="mt-1.5 font-display text-lg leading-tight text-foreground">{r.nome}</p>
            <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
              etapa {noAtivo.d + 1} · {leiPara(noAtivo.d).nome} · est. {est}%
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleFavorito(r.id)}
            aria-label={noAtivo.favorito ? "Remover dos favoritos" : "Marcar como favorito"}
            aria-pressed={noAtivo.favorito}
            className={`flex h-9 w-9 shrink-0 items-center justify-center border transition-colors ${
              noAtivo.favorito
                ? "border-primary/60 bg-primary/15 text-primary"
                : "border-border/70 text-muted-foreground hover:border-primary/40 hover:text-primary"
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${noAtivo.favorito ? "fill-primary" : ""}`} />
          </button>
        </div>

        {bloqueada && noAtivo.bloqueio.texto && (
          <p className="mt-2.5 border-l-2 border-primary/50 pl-2.5 text-xs leading-relaxed text-muted-foreground">
            {noAtivo.bloqueio.texto}
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          {bloqueada ? (
            noAtivo.bloqueio.origem && (
              <button
                type="button"
                onClick={() => abrirFase(noAtivo.bloqueio.origem.id)}
                className="inline-flex min-h-[38px] items-center gap-1.5 border border-primary/50 bg-primary/10 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.16em] text-primary transition-colors hover:bg-primary/20"
              >
                <Unlock className="h-3 w-3" /> Resolver em {noAtivo.bloqueio.origem.codigo}
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={() => abrirFase(r.id)}
              className="inline-flex min-h-[38px] items-center gap-1.5 border border-primary/50 bg-primary/10 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.16em] text-primary transition-colors hover:bg-primary/20"
            >
              Entrar nesta fase <ArrowUpRight className="h-3 w-3" />
            </button>
          )}

          {proximo && (
            <button
              type="button"
              onClick={() => (proximoBloqueado ? selecionarNo(proximo.id, true) : abrirFase(proximo.id))}
              className={`inline-flex min-h-[38px] items-center gap-1.5 border px-3 py-2 font-mono text-[9px] uppercase tracking-[0.16em] transition-colors ${
                proximoBloqueado
                  ? "border-border/70 text-muted-foreground hover:border-primary/40"
                  : "border-[#34dbe5]/50 bg-[#34dbe5]/10 text-[#34dbe5] hover:bg-[#34dbe5]/20"
              }`}
            >
              {proximoBloqueado ? <Lock className="h-3 w-3" /> : <ArrowRight className="h-3 w-3" />}
              Seguir {proximo.codigo}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen pb-20">
      <CorredorNav />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-5 md:px-8 md:py-10">
        <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.44em] text-primary/80">
          <Compass className="h-3.5 w-3.5" /> Workspace · mapa de mundos descobertos
        </p>
        <h1 className="mt-4 font-display text-3xl leading-[0.95] tracking-tight sm:text-5xl">
          O multiverso que você já abriu.
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground md:text-base">
          Cada nó registra o estado da realidade e sua estabilidade. Concluir desafios libera conexões seladas,
          transforma o mapa e revela o próximo mundo da cadeia.
        </p>

        {erro && (
          <div className="mt-6 border border-destructive/50 bg-destructive/10 p-4 text-xs text-destructive">
            Não foi possível carregar todas as coordenadas remotas. Exibindo o registro local disponível.
          </div>
        )}

        {desbloqueiosPendentes.length > 0 && (
          <div className="mt-6 border border-[#34dbe5]/60 bg-[#34dbe5]/10 p-4 shadow-[0_0_32px_rgba(52,219,229,0.14)] sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.28em] text-[#34dbe5]">
                  <Unlock className="h-3.5 w-3.5" /> Conexão recém-desbloqueada
                </p>
                <p className="mt-2 text-sm text-foreground/90">
                  {desbloqueiosPendentes.map((d) => `${d.origemCodigo} → ${d.destinoCodigo} (${d.destinoNome})`).join(" · ")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const destinoId = desbloqueiosPendentes[0]?.destinoId;
                    marcarDesbloqueiosVistos();
                    if (destinoId) abrirFase(destinoId);
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#34dbe5]/60 bg-background/70 px-3.5 py-2 font-mono text-[9px] uppercase tracking-[0.18em] text-[#34dbe5] transition-colors hover:bg-[#34dbe5]/20"
                >
                  Abrir fase liberada <ArrowUpRight className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    marcarDesbloqueiosVistos();
                    Som.mapaFoco(1);
                  }}
                  className="min-h-[38px] border border-border/70 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground transition-colors hover:text-foreground"
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard
            label="Mundos mapeados"
            valor={dados.total}
            detalhe={dados.contagemEstados.bloqueada ? `${dados.contagemEstados.bloqueada} bloqueado(s)` : "todos abertos"}
          />
          <StatCard
            label="Desafios concluídos"
            valor={dados.contagemEstados.concluida}
            detalhe={dados.contagemEstados.instavel ? `${dados.contagemEstados.instavel} instável(is)` : "estável"}
          />
          <StatCard
            label="Etapa mais profunda"
            valor={items ? leiPara(dados.maxDepth).nome : "—"}
            detalhe={`etapa ${dados.maxDepth + 1} de ${LEIS.length}`}
          />
          <StatCard
            label="Habilidades ativas"
            valor={arsenal.length}
            detalhe={`${totalFavoritos} favorito(s)`}
          />
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_310px]">
          <div className="overflow-hidden rounded-[2px] border border-border/60 bg-card/30">
            {/* Barra de controle principal */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-background/45 px-3 py-3 sm:px-4">
              <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
                <Route className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span>
                  {rota
                    ? `${rota.length} ${rota.length === 1 ? "elo" : "elos"} na rota selecionada`
                    : "selecione um nó para encadear a rota"}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {modo3d && dados.total > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => dispararCamera("enquadrar")}
                      title="Enquadrar rota selecionada"
                      className="inline-flex min-h-[34px] items-center gap-1.5 border border-border/70 px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                    >
                      <Crosshair className="h-3 w-3" />
                      <span className="hidden sm:inline">Enquadrar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => dispararCamera("geral")}
                      title="Visão geral do mapa"
                      className="inline-flex min-h-[34px] items-center gap-1.5 border border-border/70 px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                    >
                      <Maximize2 className="h-3 w-3" />
                      <span className="hidden sm:inline">Geral</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => salvarPreferenciasMapa({ mostrarLabels: !mostrarLabels })}
                      aria-pressed={mostrarLabels}
                      title={mostrarLabels ? "Ocultar labels 3D" : "Mostrar labels 3D"}
                      className={`inline-flex min-h-[34px] items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] transition-colors ${
                        mostrarLabels
                          ? "border-primary/50 bg-primary/10 text-primary"
                          : "border-border/70 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {mostrarLabels ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      <span className="hidden sm:inline">Labels</span>
                    </button>
                  </>
                )}

                {dados.total > 0 && (
                  <button
                    type="button"
                    onClick={handleExportarPNG}
                    disabled={exportando}
                    title="Exportar mapa atual como imagem PNG"
                    className={`inline-flex min-h-[34px] items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] transition-colors disabled:opacity-50 ${
                      exportadoOk
                        ? "border-[#34dbe5]/60 bg-[#34dbe5]/15 text-[#34dbe5]"
                        : "border-border/70 text-muted-foreground hover:border-primary/50 hover:text-primary"
                    }`}
                  >
                    {exportadoOk ? <CheckCircle2 className="h-3 w-3" /> : <Download className="h-3 w-3" />}
                    <span className="hidden sm:inline">{exportadoOk ? "PNG salvo" : "Exportar PNG"}</span>
                  </button>
                )}

                <div className="flex items-center gap-1 border border-border/70 p-0.5" role="group" aria-label="Modo de visualização do mapa">
                  <button
                    type="button"
                    onClick={() => {
                      Som.mapaModo(0);
                      setModo3d(false);
                    }}
                    aria-pressed={!modo3d}
                    className={`inline-flex min-h-[32px] items-center gap-1.5 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.16em] transition-colors ${
                      !modo3d ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <MapIcon className="h-3 w-3" /> 2D
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      Som.mapaModo(1);
                      setAvisoFallback2D(false);
                      setModo3d(true);
                    }}
                    aria-pressed={modo3d}
                    className={`inline-flex min-h-[32px] items-center gap-1.5 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.16em] transition-colors ${
                      modo3d ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Box className="h-3 w-3" /> 3D
                  </button>
                </div>
              </div>
            </div>

            {/* Legenda interativa dos 5 estados de fase + favoritos */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-border/50 bg-background/30 px-3 py-2.5 sm:px-4">
              <button
                type="button"
                onClick={() => salvarPreferenciasMapa({ filtroEstado: "todos", apenasFavoritos: false })}
                className={`px-2 py-1 font-mono text-[8px] uppercase tracking-[0.18em] transition-colors ${
                  filtroEstado === "todos" && !apenasFavoritos
                    ? "border border-primary/50 bg-primary/10 text-primary"
                    : "border border-border/50 text-muted-foreground hover:text-foreground"
                }`}
              >
                Todos ({dados.total})
              </button>
              {ORDEM_ESTADOS.map((key) => {
                const info = ESTADOS_FASE[key];
                const ativoFiltro = filtroEstado === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => salvarPreferenciasMapa({ filtroEstado: ativoFiltro ? "todos" : key })}
                    className={`inline-flex items-center gap-1.5 px-2 py-1 font-mono text-[8px] uppercase tracking-[0.16em] transition-colors ${
                      ativoFiltro
                        ? "border border-foreground/40 bg-card text-foreground"
                        : "border border-border/40 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: info.cor }} />
                    {info.curto} ({dados.contagemEstados[key] || 0})
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => salvarPreferenciasMapa({ apenasFavoritos: !apenasFavoritos })}
                aria-pressed={apenasFavoritos}
                className={`ml-auto inline-flex items-center gap-1 px-2 py-1 font-mono text-[8px] uppercase tracking-[0.16em] transition-colors ${
                  apenasFavoritos
                    ? "border border-primary/60 bg-primary/15 text-primary"
                    : "border border-border/40 text-muted-foreground hover:text-foreground"
                }`}
              >
                <Star className={`h-2.5 w-2.5 ${apenasFavoritos ? "fill-primary" : ""}`} />
                Favoritos ({totalFavoritos})
              </button>
            </div>

            {avisoFallback2D && !modo3d && (
              <div className="border-b border-primary/30 bg-primary/10 px-4 py-2 font-mono text-[9px] uppercase tracking-[0.16em] text-primary">
                Modo 2D ativado automaticamente (WebGL indisponível neste navegador).
              </div>
            )}

            {/* Viewport 3D / 2D */}
            {items === null ? (
              <div className="flex h-64 items-center justify-center">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-primary" />
              </div>
            ) : dados.total === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center gap-4 text-center">
                <p className="font-display text-2xl text-foreground/80">Nenhum mundo mapeado ainda.</p>
                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="border border-primary/40 px-5 py-3 font-mono text-[10px] uppercase tracking-[0.24em] text-primary transition-colors hover:bg-primary/10"
                >
                  Abrir a primeira porta
                </button>
              </div>
            ) : modo3d ? (
              <div className="relative">
                <Suspense
                  fallback={
                    <div className="flex h-[380px] flex-col items-center justify-center gap-3 sm:h-[460px] lg:h-[540px]">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-primary" />
                      <p className="font-mono text-[9px] uppercase tracking-[0.24em] text-muted-foreground">
                        carregando mapa 3D
                      </p>
                    </div>
                  }
                >
                  <Mapa3D
                    nos={dados.nos}
                    arestas={dados.arestas}
                    maxDepth={dados.maxDepth}
                    rota={rota}
                    ativoId={ativo}
                    mostrarLabels={mostrarLabels}
                    cameraComando={cameraComando}
                    onSelecionar={(id) => selecionarNo(id, false)}
                    onAbrir={abrirFase}
                    onFallback2D={handleFallback2D}
                    onRegistrarCaptura={registrarCaptura3D}
                  />
                </Suspense>

                {/* Card flutuante apenas em desktop; em mobile fica abaixo para não tapar o 3D */}
                {!isMobile && noAtivo && (
                  <div className="absolute left-4 top-4 z-10 w-[278px]">
                    {renderCartaoNoSelecionado(true)}
                  </div>
                )}

                <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3">
                  <p className="bg-background/70 px-3 py-1.5 text-center font-mono text-[8px] uppercase tracking-[0.18em] text-muted-foreground backdrop-blur sm:text-[9px]">
                    {isMobile
                      ? "arraste para orbitar · toque em um núcleo · pinça para aproximar"
                      : "arraste para orbitar · clique seleciona · duplo clique entra na fase"}
                  </p>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto bg-[#06090e]/85">
                <svg
                  width={dados.largura}
                  height={dados.altura}
                  className="block min-w-full"
                  role="img"
                  aria-label="Mapa 2D encadeado de realidades"
                >
                  {/* Cabeçalhos das etapas */}
                  {dados.niveis.map((_nv, d) => (
                    <g key={`h-${d}`}>
                      <text
                        x={d * 220 + 82}
                        y={36}
                        textAnchor="middle"
                        className="fill-primary font-mono"
                        style={{ fontSize: 10, letterSpacing: "0.24em", textTransform: "uppercase" }}
                      >
                        {leiPara(d).nome}
                      </text>
                      <text
                        x={d * 220 + 82}
                        y={52}
                        textAnchor="middle"
                        className="fill-muted-foreground"
                        style={{ fontSize: 9, letterSpacing: "0.18em" }}
                      >
                        etapa {d + 1}
                      </text>
                    </g>
                  ))}

                  {/* Conexões */}
                  {dados.arestas.map((a, i) => {
                    const mx = (a.de.x + a.para.x) / 2;
                    const d = `M ${a.de.x} ${a.de.y} C ${mx} ${a.de.y}, ${mx} ${a.para.y}, ${a.para.x} ${a.para.y}`;
                    const on = arestaNaRota(a);
                    const bloqueada = a.estado === "bloqueada";
                    const recem = a.estado === "recem_desbloqueada";
                    const strokeColor = bloqueada
                      ? "#566272"
                      : recem
                      ? "#34dbe5"
                      : a.estado === "instavel"
                      ? "#e06c55"
                      : on
                      ? "hsl(var(--primary))"
                      : "hsl(var(--border))";
                    return (
                      <g key={`e-${i}`}>
                        <path
                          d={d}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth={recem ? 2.6 : on ? 1.8 : 1.1}
                          strokeDasharray={bloqueada ? "5 5" : undefined}
                          opacity={recem ? 0.96 : on ? (bloqueada ? 0.55 : 0.9) : 0.25}
                          style={{ transition: "all 0.3s ease" }}
                        />
                        {bloqueada && (
                          <circle
                            cx={mx}
                            cy={(a.de.y + a.para.y) / 2}
                            r={4}
                            fill="#090d14"
                            stroke="#7a8699"
                            strokeWidth={1.2}
                          />
                        )}
                      </g>
                    );
                  })}

                  {/* Nós 2D */}
                  {dados.nos.map((n) => {
                    const info = ESTADOS_FASE[n.estado] || ESTADOS_FASE.descoberta;
                    const cor = n.estado === "bloqueada" ? info.cor : n.r.cor || info.cor;
                    const est = estabilidadeRealidade(n.r);
                    const on = naRota(n.r.id) && passaFiltro(n);
                    const sel = n.r.id === ativo;
                    const concluida = n.estado === "concluida";
                    const instavel = n.estado === "instavel";
                    const bloqueada = n.estado === "bloqueada";

                    return (
                      <g
                        key={n.r.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`${n.r.codigo} ${n.r.nome}, estado ${info.label}, estabilidade ${est}%`}
                        className="cursor-pointer focus:outline-none"
                        onClick={() => selecionarNo(n.r.id, true)}
                        onDoubleClick={() => abrirFase(n.r.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            if (sel && !bloqueada) abrirFase(n.r.id);
                            else selecionarNo(n.r.id, true);
                          }
                        }}
                        style={{ opacity: on ? 1 : 0.25, transition: "opacity 0.3s ease" }}
                      >
                        {sel && <circle cx={n.x} cy={n.y} r={21} fill={info.cor} opacity={0.18} />}
                        {concluida && (
                          <circle cx={n.x} cy={n.y} r={16} fill="none" stroke="#34dbe5" strokeWidth={1.1} opacity={0.75} />
                        )}
                        {instavel && (
                          <circle
                            cx={n.x}
                            cy={n.y}
                            r={16}
                            fill="none"
                            stroke="#e06c55"
                            strokeWidth={1.2}
                            strokeDasharray="3 3"
                            opacity={0.85}
                          />
                        )}
                        <circle cx={n.x} cy={n.y} r={11} fill={cor} opacity={bloqueada ? 0.14 : 0.22} />
                        <circle
                          cx={n.x}
                          cy={n.y}
                          r={sel ? 6.5 : 5.5}
                          fill={bloqueada ? "#1b2330" : cor}
                          stroke={sel ? "#ffffff" : info.cor}
                          strokeWidth={sel ? 1.8 : 1.4}
                        />
                        {n.favorito && (
                          <text
                            x={n.x + 15}
                            y={n.y - 10}
                            textAnchor="middle"
                            fill="#f5a53b"
                            style={{ fontSize: 10 }}
                          >
                            ★
                          </text>
                        )}
                        <text
                          x={n.x}
                          y={n.y + 27}
                          textAnchor="middle"
                          className="fill-foreground/85 font-mono"
                          style={{ fontSize: 8.5, letterSpacing: "0.14em" }}
                        >
                          {n.r.codigo || `PORTA ${String(n.r.numero_porta || 0).padStart(3, "0")}`}
                        </text>
                        <text
                          x={n.x}
                          y={n.y + 39}
                          textAnchor="middle"
                          fill={info.cor}
                          className="font-mono"
                          style={{ fontSize: 7.5, letterSpacing: "0.12em", textTransform: "uppercase" }}
                        >
                          {info.curto} · {est}%
                        </text>
                        <title>{`${n.r.nome} (${info.label})`}</title>
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}

            {/* Barra de navegação rápida na cadeia + cartão em mobile ou 2D */}
            {dados.total > 0 && (
              <>
                {(isMobile || !modo3d) && renderCartaoNoSelecionado(false)}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-background/50 px-3 py-2.5 sm:px-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!cadeia?.mundoAnterior}
                      onClick={() => cadeia?.mundoAnterior && selecionarNo(cadeia.mundoAnterior.id, true)}
                      className="inline-flex min-h-[36px] items-center gap-1 border border-border/70 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" /> Anterior
                    </button>
                    <button
                      type="button"
                      disabled={!cadeia?.proximoMundo}
                      onClick={() => cadeia?.proximoMundo && selecionarNo(cadeia.proximoMundo.id, true)}
                      className="inline-flex min-h-[36px] items-center gap-1 border border-border/70 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      Próximo <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {cadeia?.proximoMundo && (
                    <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                      próximo elo:{" "}
                      <span className="text-foreground/85">{cadeia.proximoMundo.codigo}</span>
                    </span>
                  )}
                </div>
              </>
            )}
          </div>

          <aside className="space-y-4">
            {/* Painel: Rota encadeada selecionada */}
            <div className="border border-border/60 bg-card/30 p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">
                  <Compass className="h-3.5 w-3.5" /> Rota encadeada
                </p>
                {rota && (
                  <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                    {rota.length} {rota.length === 1 ? "fase" : "fases"}
                  </span>
                )}
              </div>

              {!rota ? (
                <p className="mt-4 text-xs text-muted-foreground">
                  Selecione um mundo no mapa 3D ou 2D para acompanhar a cadeia de escolhas e seguir o próximo destino.
                </p>
              ) : (
                <>
                  <ol className="mt-4 space-y-2.5">
                    {rota.map((r) => {
                      const no = dados.noMapa[r.id];
                      const info = ESTADOS_FASE[no?.estado || "descoberta"];
                      const selecionado = r.id === ativo;
                      const bloqueada = no?.estado === "bloqueada";
                      return (
                        <li
                          key={r.id}
                          className={`flex items-start justify-between gap-2 border-l-2 pl-3 transition-colors ${
                            selecionado ? "border-primary bg-primary/[0.06] py-1.5 pr-2" : "border-border/60 py-0.5"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => selecionarNo(r.id, true)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.18em]">
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: info.cor }} />
                              <span style={{ color: info.cor }}>{r.codigo}</span>
                              {no?.favorito && <Star className="h-2.5 w-2.5 fill-primary text-primary" />}
                              <span className="text-[8px] text-muted-foreground">· {info.curto}</span>
                            </span>
                            <span
                              className={`mt-0.5 block truncate font-display text-sm leading-tight ${
                                selecionado ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              {r.nome}
                            </span>
                          </button>

                          {bloqueada ? (
                            <span className="mt-1 shrink-0 text-muted-foreground/60" title="Conexão bloqueada">
                              <Lock className="h-3.5 w-3.5" />
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => abrirFase(r.id)}
                              title={`Entrar em ${r.nome}`}
                              className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border border-border/60 text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                            >
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ol>

                  {cadeia?.filhosDiretos?.length > 1 && (
                    <div className="mt-4 border-t border-border/50 pt-3">
                      <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
                        Bifurcações a partir daqui
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {cadeia.filhosDiretos.map((filho) => {
                          const bloq = estaBloqueada(filho, dados.porId, progresso);
                          return (
                            <button
                              key={filho.id}
                              type="button"
                              onClick={() => selecionarNo(filho.id, true)}
                              className="inline-flex items-center gap-1 border border-border/70 px-2 py-1 font-mono text-[8px] uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                            >
                              {bloq && <Lock className="h-2.5 w-2.5" />}
                              {filho.codigo}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Painel: Notas pessoais e favorito do mundo selecionado */}
            <div className="border border-border/60 bg-card/30 p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">
                  <NotebookPen className="h-3.5 w-3.5" /> Notas & favorito
                </p>
                {notaSalva && (
                  <span className="inline-flex items-center gap-1 font-mono text-[8px] uppercase tracking-[0.18em] text-[#34dbe5]">
                    <CheckCircle2 className="h-3 w-3" /> salvo
                  </span>
                )}
              </div>

              {!noAtivo ? (
                <p className="mt-4 text-xs text-muted-foreground">
                  Selecione qualquer mundo no mapa para registrar suas notas pessoais ou marcá-lo como favorito.
                </p>
              ) : (
                <div className="mt-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-display text-base text-foreground">{noAtivo.r.nome}</p>
                    <button
                      type="button"
                      onClick={() => handleFavorito(noAtivo.r.id)}
                      aria-pressed={noAtivo.favorito}
                      className={`inline-flex items-center gap-1 border px-2.5 py-1 font-mono text-[8px] uppercase tracking-[0.18em] transition-colors ${
                        noAtivo.favorito
                          ? "border-primary/60 bg-primary/15 text-primary"
                          : "border-border/70 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                      }`}
                    >
                      <Star className={`h-3 w-3 ${noAtivo.favorito ? "fill-primary" : ""}`} />
                      {noAtivo.favorito ? "Favorito" : "Favoritar"}
                    </button>
                  </div>

                  <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                    {ESTADOS_FASE[noAtivo.estado]?.descricao}
                  </p>

                  <label htmlFor="nota-mundo-mapa" className="sr-only">
                    Nota pessoal para {noAtivo.r.nome}
                  </label>
                  <textarea
                    id="nota-mundo-mapa"
                    value={notaTexto}
                    onChange={handleNotaChange}
                    rows={3}
                    placeholder="Escreva pistas, anomalias ou escolhas sobre esta realidade..."
                    className="mt-3 w-full resize-y border border-border/70 bg-background/60 p-2.5 text-xs leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:border-primary/60 focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* Painel: Arsenal */}
            <div className="border border-border/60 bg-card/30 p-5">
              <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">
                <Sparkles className="h-3.5 w-3.5" /> Arsenal
              </p>
              {arsenal.length === 0 ? (
                <p className="mt-4 text-xs text-muted-foreground">
                  Nenhuma habilidade ativa. Vença um desafio em um mundo estável para conquistá-la e liberar conexões.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {arsenal.map((h, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: h.cor || "#c99a5b" }} />
                      <div>
                        <p className="font-display text-sm leading-tight text-foreground">{h.nome}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{h.descricao}</p>
                        <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.18em]" style={{ color: h.cor || "#c99a5b" }}>
                          {h.codigo} · {h.mundo}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Painel: Etapas da física */}
            <div className="border border-border/60 bg-card/30 p-5">
              <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">
                <Layers className="h-3.5 w-3.5" /> Etapas da física
              </p>
              <ul className="mt-4 space-y-3">
                {LEIS.map((lei, i) => {
                  const alcancada = items !== null && i <= dados.maxDepth;
                  return (
                    <li key={lei.nome} className="flex items-start gap-3">
                      <span
                        className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-mono text-[9px] ${
                          alcancada ? "border-primary/60 text-primary" : "border-border text-muted-foreground/50"
                        }`}
                      >
                        {i + 1}
                      </span>
                      <div>
                        <p className={`font-display text-base leading-tight ${alcancada ? "text-foreground" : "text-muted-foreground/60"}`}>
                          {lei.nome}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{lei.desc}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => navigate("/")}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 border border-primary/40 px-5 py-3 font-mono text-[10px] uppercase tracking-[0.24em] text-primary transition-colors hover:bg-primary/10"
            >
              Voltar ao corredor <ArrowUpRight className="h-3 w-3" />
            </button>
          </aside>
        </div>

        {items && items.length > 0 && (
          <div className="mt-8">
            <LinhaTempoJornada
              realidades={items}
              progresso={progresso}
              onSelecionarNo={(id) => {
                selecionarNo(id, true);
                window.scrollTo({ top: 140, behavior: "smooth" });
              }}
              limite={8}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, valor, detalhe }) {
  return (
    <div className="border border-border/60 bg-card/30 p-4">
      <p className="font-mono text-[9px] uppercase tracking-[0.24em] text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-2xl leading-tight text-foreground">{valor}</p>
      {detalhe && (
        <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.18em] text-muted-foreground/80">{detalhe}</p>
      )}
    </div>
  );
}
