import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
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
import Ambiente3D from "@/components/mundo/Ambiente3D";

export default function Mundo() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [realidade, setRealidade] = useState(null);
  const [filhos, setFilhos] = useState([]);
  const [pai, setPai] = useState(null);
  const [sequencia, setSequencia] = useState([]);
  const [erro, setErro] = useState(false);
  const [abertura, setAbertura] = useState(null);
  const [erroEscolha, setErroEscolha] = useState("");

  useEffect(() => {
    let ativo = true;
    setRealidade(null);
    setFilhos([]);
    setPai(null);
    setSequencia([]);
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
            .filter({}, { sort: "numero_porta", limit: 80 })
            .catch(() => ({ items: [] })),
        ]);
        if (!ativo) return;
        setFilhos(filhosPage.items || []);
        setSequencia(seqPage.items || []);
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

      navigate(`/mundo/${child.id}`);
    } catch {
      setAbertura(null);
      setErroEscolha("A porta não se abriu. O corredor recuou. Tente novamente.");
    }
  };

  const vencerDesafio = async () => {
    if (!realidade) return;
    const nova = Math.min(100, (Number(realidade.estabilidade) || 50) + 8);
    setRealidade({ ...realidade, estabilidade: nova, desafio_vencido: true });
    try {
      await base44.entities.Realidade.update(realidade.id, { estabilidade: nova, desafio_vencido: true });
    } catch {}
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

  const cor = realidade.cor || "#c99a5b";
  const estabilidade = Math.max(0, Math.min(100, Number(realidade.estabilidade) || 50));
  const instavel = estabilidade < 40;
  const alfa = (0.18 + (estabilidade / 100) * 0.22).toFixed(3);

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

      <div className="relative h-[46vh] min-h-[300px] w-full overflow-hidden">
        {realidade.imagem_url && (
          <Image
            src={realidade.imagem_url}
            alt={realidade.nome}
            fittingType="fill"
            className="absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-screen"
          />
        )}
        <Ambiente3D realidade={realidade} cor={cor} estabilidade={estabilidade} />
        <p className="pointer-events-none absolute left-5 top-6 z-10 font-mono text-[9px] uppercase tracking-[0.3em] text-foreground/60 md:left-8">
          ambiente 3D · leitura atmosférica
        </p>
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-background/70" />
        <div
          className="porta-luz pointer-events-none absolute inset-x-0 bottom-0 h-40"
          style={{ background: `linear-gradient(to top, ${cor}33, transparent)` }}
        />
      </div>

      <article className="relative mx-auto -mt-32 max-w-3xl px-5 md:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.26em] text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3 w-3" /> Corredor
        </Link>

        <div className="mt-8 flex flex-wrap items-center gap-4 font-mono text-[10px] uppercase tracking-[0.28em]">
          <span style={{ color: cor }}>{realidade.codigo}</span>
          <span className="h-px w-8 bg-border" />
          <span className="text-muted-foreground">estabilidade {estabilidade}%</span>
        </div>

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
                return (
                  <div
                    key={opcao.id}
                    className="border border-border/70 bg-card/30 p-5 transition-colors hover:border-primary/40"
                  >
                    <p className="text-[15px] leading-relaxed text-foreground/90">{opcao.texto}</p>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{opcao.consequencia}</p>
                    {filho ? (
                      <Link
                        to={`/mundo/${filho.id}`}
                        className="mt-4 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.24em] text-primary"
                      >
                        Porta aberta · {filho.codigo} · {filho.nome}
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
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

        <DesafioMemoria realidade={realidade} onVencer={vencerDesafio} />

        <DesafioSequencia realidade={realidade} onVencer={vencerDesafio} />

        <HabilidadesMundo realidade={realidade} />

        <ColetarArtefatos realidade={realidade} />

        <EncontroEuAlternativo realidade={realidade} onEscolher={abrirEscolha} aberturaAtiva={abertura} />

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
