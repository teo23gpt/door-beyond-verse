import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  CloudRain,
  Compass,
  Lock,
  Maximize2,
  Minimize2,
  NotebookPen,
  Route,
  Sparkles,
  Star,
  Unlock,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import CorredorNav from "@/components/corredor/CorredorNav";
import AberturaOverlay from "@/components/corredor/AberturaOverlay";
import EncontroEuAlternativo from "@/components/mundo/EncontroEuAlternativo";
import NavegacaoMundos from "@/components/mundo/NavegacaoMundos";
import GuiaIA from "@/components/mundo/GuiaIA";
import DesafioMemoria from "@/components/mundo/DesafioMemoria";
import DesafioSequencia from "@/components/mundo/DesafioSequencia";
import HabilidadesMundo from "@/components/mundo/HabilidadesMundo";
import ColetarArtefatos from "@/components/mundo/ColetarArtefatos";
import { Som } from "@/lib/som";
import { CLIMAS_AMBIENTE, descreverAmbiente } from "@/lib/anomalias";

const Ambiente3D = lazy(() => import("@/components/mundo/Ambiente3D"));
import {
  ESTADOS_FASE,
  alternarFavorito,
  calcularEstadoFase,
  estaBloqueada,
  inscreverProgresso,
  montarCadeiaRota,
  motivoBloqueio,
  obterProgresso,
  registrarAberturaPorta,
  registrarDesafioConcluido,
  registrarVisita,
  salvarNota,
  salvarRotaAtiva,
} from "@/lib/progressoMapa";

export default function Mundo() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [realidade, setRealidade] = useState(null);
  const [filhos, setFilhos] = useState([]);
  const [pai, setPai] = useState(null);
  const [sequencia, setSequencia] = useState([]);
  const [progresso, setProgresso] = useState(() => obterProgresso());
  const [desbloqueiosRecentes, setDesbloqueiosRecentes] = useState([]);
  const [notaTexto, setNotaTexto] = useState("");
  const [notaSalva, setNotaSalva] = useState(false);
  const [imersivo, setImersivo] = useState(false);
  const [saindoAnomalia, setSaindoAnomalia] = useState(false);
  const [climaManual, setClimaManual] = useState(null);
  const [tempoInvertido, setTempoInvertido] = useState(false);
  const [erro, setErro] = useState(false);
  const [abertura, setAbertura] = useState(null);
  const [erroEscolha, setErroEscolha] = useState("");

  useEffect(() => inscreverProgresso(setProgresso), []);

  useEffect(() => {
    setNotaTexto(progresso.notas?.[id] || "");
  }, [id, progresso.notas]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") setImersivo(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    let ativo = true;
    setRealidade(null);
    setFilhos([]);
    setPai(null);
    setSequencia([]);
    setDesbloqueiosRecentes([]);
    setImersivo(false);
    setSaindoAnomalia(false);
    setClimaManual(null);
    setTempoInvertido(false);
    setErro(false);
    setErroEscolha("");

    base44.entities.Realidade.get(id)
      .then(async (r) => {
        if (!ativo) return;
        setRealidade(r);
        const [filhosPage, seqPage] = await Promise.all([
          base44.entities.Realidade
            .filter({ origem_id: id }, { sort: "numero_porta", limit: 10 })
            .catch(() => ({ items: [] })),
          base44.entities.Realidade
            .filter({}, { sort: "numero_porta", limit: 120 })
            .catch(() => ({ items: [] })),
        ]);
        if (!ativo) return;
        const todas = seqPage.items || [];
        setFilhos(filhosPage.items || []);
        setSequencia(todas);

        const mapaPorId = {};
        todas.forEach((item) => {
          mapaPorId[item.id] = item;
        });
        mapaPorId[r.id] = r;

        if (!estaBloqueada(r, mapaPorId, obterProgresso())) {
          registrarVisita(r.id, r);
          if (!r.visitada) {
            base44.entities.Realidade.update(r.id, { visitada: true }).catch(() => {});
          }
        }

        if (r.origem_id) {
          const p = await base44.entities.Realidade.get(r.origem_id).catch(() => null);
          if (ativo) setPai(p);
        }
      })
      .catch(() => ativo && setErro(true));

    return () => {
      ativo = false;
    };
  }, [id]);

  useEffect(() => {
    if (!erro) return;
    const meta = document.createElement("meta");
    meta.name = "prerender-status-code";
    meta.content = "404";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [erro]);

  const grafo = useMemo(() => {
    const porId = {};
    const filhosPorOrigem = {};
    const lista = [...sequencia];
    if (realidade && !lista.some((item) => item.id === realidade.id)) {
      lista.push(realidade);
    }
    lista.forEach((item) => {
      porId[item.id] = item.id === realidade?.id ? realidade : item;
    });
    Object.values(porId).forEach((item) => {
      if (item.origem_id && porId[item.origem_id]) {
        (filhosPorOrigem[item.origem_id] ||= []).push(item);
      }
    });
    return { porId, filhosPorOrigem, lista: Object.values(porId) };
  }, [sequencia, realidade]);

  const bloqueio = useMemo(
    () => motivoBloqueio(realidade, grafo.porId, progresso),
    [realidade, grafo.porId, progresso]
  );

  const estadoFaseId = useMemo(
    () => calcularEstadoFase(realidade, grafo.porId, progresso),
    [realidade, grafo.porId, progresso]
  );

  const cadeia = useMemo(
    () => (realidade ? montarCadeiaRota(realidade.id, grafo.porId, grafo.filhosPorOrigem, progresso) : null),
    [realidade, grafo.porId, grafo.filhosPorOrigem, progresso]
  );

  const estabilidadeAtual = Math.max(0, Math.min(100, Number(realidade?.estabilidade) || 50));
  const infoAmbiente = useMemo(
    () => (realidade ? descreverAmbiente(realidade, estabilidadeAtual) : null),
    [realidade, estabilidadeAtual]
  );
  const climaAtivo = climaManual || infoAmbiente?.climaSugerido || "calmo";
  const climaInfo = CLIMAS_AMBIENTE.find((c) => c.id === climaAtivo) || CLIMAS_AMBIENTE[0];

  useEffect(() => {
    if (!infoAmbiente?.tipo || bloqueio.bloqueada) return undefined;
    Som.setAmbiente(infoAmbiente.tipo);
    return () => Som.limparAmbiente();
  }, [infoAmbiente?.tipo, bloqueio.bloqueada]);

  const alternarClima = () => {
    const idx = CLIMAS_AMBIENTE.findIndex((c) => c.id === climaAtivo);
    const proximo = CLIMAS_AMBIENTE[(idx + 1) % CLIMAS_AMBIENTE.length];
    setClimaManual(proximo.id);
    Som.pulsoClima(proximo.id);
  };

  const navegarComTransicao = (destino) => {
    if (saindoAnomalia) return;
    setImersivo(false);
    setSaindoAnomalia(true);
    window.setTimeout(() => {
      navigate(destino);
    }, 260);
  };

  const abrirEscolha = async (opcao) => {
    if (abertura) return;
    setErroEscolha("");
    try {
      const { items } = await base44.entities.Realidade.filter({}, { sort: "-numero_porta", limit: 1 });
      const numero = (Number(items[0]?.numero_porta) || 0) + 1;
      setAbertura({ numero, opcao });

      const evPage = await base44.entities.Realidade.filter({}, { sort: "-created_date", limit: 10 });
      const evitar = (evPage.items || []).map((r) => r.nome).filter(Boolean);

      const { data } = await base44.functions.invoke("abrirPorta", {
        numero,
        semente: opcao.destino,
        evitar,
      });
      if (!data?.realidade) throw new Error(data?.error || "porta fechada");

      const child = await base44.entities.Realidade.create({
        ...data.realidade,
        numero_porta: numero,
        codigo: `PORTA ${String(numero).padStart(3, "0")}`,
        origem_id: realidade.id,
        porta_origem: opcao.id,
        semente: opcao.destino,
      });

      // Ramificar drena a estabilidade do mundo de origem; abaixo de 40, suas habilidades se perdem.
      const novaEst = Math.max(0, (Number(realidade.estabilidade) || 50) - 7);
      try {
        await base44.entities.Realidade.update(realidade.id, { estabilidade: novaEst });
      } catch {}

      registrarAberturaPorta(child, realidade, opcao.texto);
      Som.porta();
      navigate(`/mundo/${child.id}`);
    } catch {
      setAbertura(null);
      setErroEscolha("A porta não se abriu. O corredor recuou. Tente novamente.");
    }
  };

  const vencerDesafio = async (tipo = "memoria", ganho = 8) => {
    if (!realidade) return;
    const nova = Math.min(100, (Number(realidade.estabilidade) || 50) + ganho);
    const atualizada = { ...realidade, estabilidade: nova, desafio_vencido: true, visitada: true };
    setRealidade(atualizada);
    setSequencia((prev) => prev.map((item) => (item.id === atualizada.id ? atualizada : item)));
    try {
      await base44.entities.Realidade.update(realidade.id, { estabilidade: nova, desafio_vencido: true, visitada: true });
    } catch {}

    const { desbloqueadas } = registrarDesafioConcluido(realidade.id, tipo, grafo.lista);
    if (desbloqueadas.length > 0) {
      setDesbloqueiosRecentes((prev) => {
        const vistos = new Set(prev.map((item) => item.chave));
        return [...prev, ...desbloqueadas.filter((item) => !vistos.has(item.chave))];
      });
      Som.mapaDesbloquear();
    } else {
      Som.mapaSelecionar(2);
    }
  };

  const handleFavorito = () => {
    if (!realidade) return;
    const ativo = alternarFavorito(realidade.id, realidade);
    Som.mapaFavorito(ativo);
  };

  const handleNotaChange = (e) => {
    const valor = e.target.value;
    setNotaTexto(valor);
    if (!realidade) return;
    salvarNota(realidade.id, valor, realidade);
    setNotaSalva(true);
    window.clearTimeout(window.__doorNotaTimer);
    window.__doorNotaTimer = window.setTimeout(() => setNotaSalva(false), 1600);
  };

  const irParaProximoDaCadeia = (destino) => {
    if (!destino) return;
    if (estaBloqueada(destino, grafo.porId, progresso)) {
      Som.mapaBloqueado();
      return;
    }
    if (cadeia) {
      salvarRotaAtiva({
        selecionadaId: destino.id,
        caminhoIds: cadeia.caminhoCompleto.map((r) => r.id),
        proximoId: cadeia.proximos[1]?.id || null,
      });
    }
    Som.mapaAbrir();
    navegarComTransicao(`/mundo/${destino.id}`);
  };

  if (erro) {
    return (
      <div className="min-h-screen">
        <CorredorNav />
        <div className="mx-auto flex max-w-3xl flex-col items-start px-5 py-28 md:px-8">
          <p className="font-mono text-[10px] uppercase tracking-[0.4em] text-primary/80">Porta inexistente</p>
          <h1 className="mt-4 font-display text-4xl md:text-5xl">Esta realidade não está no corredor.</h1>
          <Link
            to="/"
            className="mt-8 border border-border px-5 py-3 font-mono text-[10px] uppercase tracking-[0.24em] text-foreground transition-colors hover:border-primary/50 hover:text-primary"
          >
            Voltar ao corredor
          </Link>
        </div>
      </div>
    );
  }

  if (!realidade) {
    return (
      <div className="min-h-screen">
        <CorredorNav />
        <div className="flex h-[60vh] items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-primary" />
        </div>
      </div>
    );
  }

  if (bloqueio.bloqueada) {
    return (
      <div className="min-h-screen pb-20">
        <CorredorNav />
        <main className="mx-auto flex max-w-3xl flex-col items-start px-5 py-24 md:px-8">
          <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.4em] text-muted-foreground">
            <Lock className="h-3.5 w-3.5 text-primary" /> Conexão bloqueada · {realidade.codigo}
          </p>
          <h1 className="mt-4 font-display text-4xl leading-tight md:text-5xl">{realidade.nome}</h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground md:text-base">
            {bloqueio.texto} Assim que o desafio da realidade de origem for concluído, o selo se rompe no mapa 3D e esta passagem abre.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {bloqueio.origem && (
              <Link
                to={`/mundo/${bloqueio.origem.id}`}
                className="inline-flex items-center gap-2 border border-primary/50 bg-primary/10 px-5 py-3 font-mono text-[10px] uppercase tracking-[0.24em] text-primary transition-colors hover:bg-primary/20"
              >
                Ir para {bloqueio.origem.codigo} · {bloqueio.origem.nome}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
            <Link
              to="/mapa"
              className="inline-flex items-center gap-2 border border-border px-5 py-3 font-mono text-[10px] uppercase tracking-[0.24em] text-foreground transition-colors hover:border-primary/50 hover:text-primary"
            >
              <Compass className="h-3.5 w-3.5" /> Abrir mapa
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const cor = realidade.cor || "#c99a5b";
  const estabilidade = Math.max(0, Math.min(100, Number(realidade.estabilidade) || 50));
  const instavel = estabilidade < 40;
  const alfa = (0.18 + (estabilidade / 100) * 0.22).toFixed(3);
  const estadoInfo = ESTADOS_FASE[estadoFaseId] || ESTADOS_FASE.descoberta;
  const favorito = Boolean(progresso.favoritos?.[realidade.id]);

  return (
    <div className="min-h-screen pb-24">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background: `radial-gradient(120% 80% at 18% 12%, ${cor}${Math.round(alfa * 255).toString(16).padStart(2, "0")} 0%, transparent 55%), radial-gradient(140% 100% at 85% 95%, ${cor}${Math.round(alfa * 0.6 * 255).toString(16).padStart(2, "0")} 0%, transparent 60%), linear-gradient(180deg, hsl(var(--background)) 0%, hsl(var(--background)) 100%)`,
        }}
      />
      {instavel && (
        <div
          aria-hidden
          className="varrer pointer-events-none fixed inset-0 -z-10 opacity-[0.06]"
          style={{
            background: `linear-gradient(110deg, transparent 30%, ${cor}55 50%, transparent 70%)`,
            backgroundSize: "300% 100%",
          }}
        />
      )}
      <CorredorNav />

      <div
        className={`relative w-full overflow-hidden transition-[height] duration-700 ease-out ${
          imersivo ? "h-[74vh] min-h-[420px]" : "h-[46vh] min-h-[300px]"
        }`}
      >
        {realidade.imagem_url && (
          <Image
            src={realidade.imagem_url}
            alt={realidade.nome}
            fittingType="fill"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-screen"
          />
        )}
        <Suspense fallback={<div className="absolute inset-0 bg-background/60" />}>
          <Ambiente3D
            realidade={realidade}
            cor={cor}
            estabilidade={estabilidade}
            clima={climaAtivo}
            imersivo={imersivo}
            saindo={saindoAnomalia}
            onInteracao={(info) => {
              if (info?.tipo === "anomalia_temporal") {
                setTempoInvertido(Boolean(info.tempoInvertido));
              }
            }}
          />
        </Suspense>

        <div className="pointer-events-none absolute left-4 top-4 z-10 max-w-[60%] sm:left-5 sm:top-5 md:left-8">
          <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#34dbe5]/90">
            {infoAmbiente?.titulo || "ambiente 3D · leitura atmosférica"}
          </p>
          <p className="mt-1 hidden font-mono text-[8px] uppercase tracking-[0.18em] text-foreground/65 sm:block">
            {tempoInvertido
              ? "fluxo temporal invertido · clique para restaurar"
              : infoAmbiente?.mecanica}
          </p>
        </div>

        <div className="absolute right-4 top-4 z-20 flex flex-wrap items-center justify-end gap-2 sm:right-5 sm:top-5 md:right-8">
          <button
            type="button"
            onClick={alternarClima}
            title="Alternar clima dinâmico do ambiente 3D"
            className="inline-flex min-h-[34px] items-center gap-1.5 border border-border/70 bg-background/70 px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-foreground/85 backdrop-blur transition-colors hover:border-[#34dbe5]/60 hover:text-[#34dbe5]"
          >
            <CloudRain className="h-3 w-3 text-[#34dbe5]" />
            <span>{climaInfo.label}</span>
          </button>
          <button
            type="button"
            onClick={() => setImersivo((v) => !v)}
            aria-pressed={imersivo}
            className={`inline-flex min-h-[34px] items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] backdrop-blur transition-colors ${
              imersivo
                ? "border-[#34dbe5]/70 bg-[#34dbe5]/15 text-[#34dbe5]"
                : "border-primary/50 bg-background/70 text-primary hover:bg-primary/15"
            }`}
          >
            {imersivo ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
            <span>{imersivo ? "Sair da anomalia" : "Entrar na anomalia"}</span>
          </button>
        </div>

        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-background transition-opacity duration-500 ${
            imersivo ? "via-transparent to-background/30 opacity-65" : "via-background/35 to-background/65 opacity-100"
          }`}
        />
        <div
          className="porta-luz pointer-events-none absolute inset-x-0 bottom-0 h-40"
          style={{ background: `linear-gradient(to top, ${cor}33, transparent)` }}
        />
      </div>

      <article className={`relative mx-auto max-w-3xl px-5 transition-all duration-500 md:px-8 ${imersivo ? "mt-6" : "-mt-32"}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navegarComTransicao("/")}
            className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.26em] text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3 w-3" /> Corredor
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleFavorito}
              aria-pressed={favorito}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.2em] transition-colors ${
                favorito
                  ? "border-primary/60 bg-primary/15 text-primary"
                  : "border-border/70 bg-background/60 text-muted-foreground hover:border-primary/40 hover:text-foreground"
              }`}
            >
              <Star className={`h-3 w-3 ${favorito ? "fill-primary text-primary" : ""}`} />
              {favorito ? "Favorito" : "Favoritar"}
            </button>
            <button
              type="button"
              onClick={() => navegarComTransicao("/mapa")}
              className="inline-flex items-center gap-1.5 border border-border/70 bg-background/60 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              <Compass className="h-3 w-3" /> Mapa
            </button>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase tracking-[0.28em]">
          <span style={{ color: cor }}>{realidade.codigo}</span>
          <span className="h-px w-6 bg-border" />
          <span className="text-muted-foreground">estabilidade {estabilidade}%</span>
          <span className="h-px w-6 bg-border" />
          <span
            className="inline-flex items-center gap-1.5 border px-2.5 py-0.5 text-[9px] tracking-[0.22em]"
            style={{ borderColor: `${estadoInfo.cor}66`, color: estadoInfo.cor, backgroundColor: `${estadoInfo.cor}14` }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: estadoInfo.cor }} />
            {estadoInfo.label}
          </span>
        </div>

        {desbloqueiosRecentes.length > 0 && (
          <div className="mt-6 border border-[#34dbe5]/60 bg-[#34dbe5]/10 p-5 shadow-[0_0_28px_rgba(52,219,229,0.12)]">
            <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.28em] text-[#34dbe5]">
              <Unlock className="h-3.5 w-3.5" /> Conexão liberada no multiverso
            </p>
            <p className="mt-2 text-sm text-foreground/90">
              A conclusão do desafio abriu uma passagem anteriormente selada na cadeia de realidades:
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {desbloqueiosRecentes.map((item) => (
                <Link
                  key={item.chave}
                  to={`/mundo/${item.destinoId}`}
                  onClick={() => Som.mapaAbrir()}
                  className="inline-flex items-center gap-2 border border-[#34dbe5]/60 bg-background/70 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#34dbe5] transition-colors hover:bg-[#34dbe5]/15"
                >
                  <Sparkles className="h-3 w-3" /> {item.destinoCodigo} · {item.destinoNome}
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              ))}
              <Link
                to="/mapa"
                className="inline-flex items-center gap-2 border border-primary/50 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.2em] text-primary transition-colors hover:bg-primary/10"
              >
                <Route className="h-3 w-3" /> Ver pulso no mapa 3D
              </Link>
            </div>
          </div>
        )}

        {pai && (
          <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.26em] text-muted-foreground/70">
            Nascida da escolha em {pai.codigo} · {pai.nome}
          </p>
        )}

        <h1 className="mt-4 font-display text-4xl leading-[0.95] tracking-tight sm:text-6xl">
          {realidade.nome}
        </h1>
        <p className="mt-3 text-sm text-muted-foreground md:text-base">{realidade.subtitulo}</p>

        <div className="mt-10 h-px w-full bg-border/70" />

        <section className="mt-10">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">A divergência</h2>
          <p className="mt-4 text-lg leading-relaxed text-foreground/90 md:text-xl">{realidade.divergencia}</p>
        </section>

        <section className="mt-10">
          <p className="whitespace-pre-line text-[15px] leading-loose text-foreground/75">
            {realidade.descricao}
          </p>
        </section>

        {realidade.historia && (
          <section className="mt-12">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">A história</h2>
            <p className="mt-4 whitespace-pre-line text-[15px] leading-loose text-foreground/80">
              {realidade.historia}
            </p>
          </section>
        )}

        {realidade.personagens?.length > 0 && (
          <section className="mt-12">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">Personagens</h2>
            <ul className="mt-4 space-y-3">
              {realidade.personagens.map((p, i) => (
                <li key={i} className="border-b border-border/50 pb-3">
                  <p className="font-display text-lg leading-tight text-foreground">{p.nome}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{p.papel}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section
          className="mt-12 border-l-2 bg-card/50 p-6 md:p-8"
          style={{ borderColor: cor }}
        >
          <h2 className="font-mono text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            Você naquele mundo
          </h2>
          <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-foreground/80">
            {realidade.eu_alternativo}
          </p>
        </section>

        {realidade.desafio && (
          <section className="mt-12 border border-border/70 bg-card/40 p-6 md:p-8">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">O desafio</h2>
            <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-foreground/85">
              {realidade.desafio}
            </p>
          </section>
        )}

        {realidade.escolhas?.length > 0 && (
          <section className="mt-10">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">O que você faz?</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Cada escolha abre uma porta diferente no corredor.
            </p>
            <div className="mt-5 space-y-3">
              {realidade.escolhas.map((opcao) => {
                const filho = filhos.find((f) => f.porta_origem === opcao.id);
                const filhoBloqueado = filho ? estaBloqueada(filho, grafo.porId, progresso) : false;
                return (
                  <div
                    key={opcao.id}
                    className={`border bg-card/30 p-5 transition-colors ${
                      filhoBloqueado ? "border-border/50 opacity-85" : "border-border/70 hover:border-primary/40"
                    }`}
                  >
                    <p className="text-[15px] leading-relaxed text-foreground/90">{opcao.texto}</p>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{opcao.consequencia}</p>
                    {filho ? (
                      filhoBloqueado ? (
                        <div className="mt-4 flex flex-wrap items-center gap-3">
                          <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                            <Lock className="h-3 w-3 text-primary/70" />
                            Conexão selada · {filho.codigo} · {filho.nome}
                          </span>
                          <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-primary/75">
                            vença um desafio abaixo para liberar
                          </span>
                        </div>
                      ) : (
                        <Link
                          to={`/mundo/${filho.id}`}
                          onClick={() => Som.mapaAbrir()}
                          className="mt-4 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.24em] text-primary"
                        >
                          Porta aberta · {filho.codigo} · {filho.nome}
                          <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => abrirEscolha(opcao)}
                        disabled={!!abertura}
                        className="mt-4 border border-primary/40 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.24em] text-primary transition-colors hover:bg-primary/10 disabled:cursor-wait disabled:opacity-50"
                      >
                        Abrir esta porta
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {erroEscolha && <p className="mt-4 text-sm text-destructive">{erroEscolha}</p>}
          </section>
        )}

        <DesafioMemoria realidade={realidade} onVencer={() => vencerDesafio("memoria", 8)} />

        <DesafioSequencia realidade={realidade} onVencer={() => vencerDesafio("sequencia", 12)} />

        <HabilidadesMundo realidade={realidade} />

        <ColetarArtefatos realidade={realidade} />

        <EncontroEuAlternativo realidade={realidade} onEscolher={abrirEscolha} aberturaAtiva={abertura} />

        <section className="mt-12 border border-border/70 bg-card/35 p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">
              <NotebookPen className="h-3.5 w-3.5" /> Notas de campo do viajante
            </h2>
            <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
              {notaSalva ? "salvo localmente" : "sincronizado com o mapa"}
            </span>
          </div>
          <textarea
            value={notaTexto}
            onChange={handleNotaChange}
            rows={3}
            placeholder="Anote pistas, divergências ou o que mudou quando você abriu esta porta..."
            className="mt-4 w-full resize-y border border-border/70 bg-background/60 p-3 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:border-primary/60 focus:outline-none"
          />
        </section>

        {cadeia?.proximoMundo && (
          <section className="mt-10 border border-[#34dbe5]/35 bg-[#34dbe5]/[0.04] p-6">
            <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-[#34dbe5]">
              <Route className="h-3.5 w-3.5" /> Próximo mundo da cadeia
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
                  {cadeia.proximoMundo.codigo}
                </p>
                <p className="mt-1 font-display text-2xl leading-tight text-foreground">
                  {cadeia.proximoMundo.nome}
                </p>
              </div>
              {estaBloqueada(cadeia.proximoMundo, grafo.porId, progresso) ? (
                <span className="inline-flex items-center gap-2 border border-border/70 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  <Lock className="h-3.5 w-3.5 text-primary/70" /> Conclua o desafio para liberar
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => irParaProximoDaCadeia(cadeia.proximoMundo)}
                  className="inline-flex items-center gap-2 border border-[#34dbe5]/60 bg-[#34dbe5]/10 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.22em] text-[#34dbe5] transition-colors hover:bg-[#34dbe5]/20"
                >
                  Seguir próximo mundo <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </section>
        )}

        {realidade.atmosfera?.length > 0 && (
          <div className="mt-10 flex flex-wrap gap-2">
            {realidade.atmosfera.map((palavra) => (
              <span
                key={palavra}
                className="border border-border/80 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground"
              >
                {palavra}
              </span>
            ))}
          </div>
        )}

        <div className="mt-10 h-1 w-full bg-border/50">
          <div className="h-full" style={{ width: `${estabilidade}%`, backgroundColor: cor }} />
        </div>

        {realidade.frase && (
          <blockquote className="mt-14 border-t border-border/60 pt-8">
            <p className="font-display text-2xl italic leading-snug text-foreground/85 md:text-3xl">
              “{realidade.frase}”
            </p>
          </blockquote>
        )}

        <NavegacaoMundos realidades={sequencia} atualId={id} />

        <div className="mt-14 flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase tracking-[0.24em]">
          <Link
            to="/"
            className="border border-border px-5 py-3 text-foreground transition-colors hover:border-primary/50 hover:text-primary"
          >
            Voltar ao corredor
          </Link>
          <Link
            to="/mapa"
            className="inline-flex items-center gap-2 border border-primary/40 px-5 py-3 text-primary transition-colors hover:bg-primary/10"
          >
            <Compass className="h-3 w-3" /> Ver no mapa
          </Link>
          <Link
            to="/registro"
            className="inline-flex items-center gap-2 px-5 py-3 text-muted-foreground transition-colors hover:text-foreground"
          >
            Ver registro <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </article>

      {abertura && (
        <AberturaOverlay
          numero={abertura.numero}
          erro={erroEscolha}
          onTentar={() => abrirEscolha(abertura.opcao)}
          onFechar={() => {
            setAbertura(null);
            setErroEscolha("");
          }}
        />
      )}

      <GuiaIA realidade={realidade} />
    </div>
  );
}
