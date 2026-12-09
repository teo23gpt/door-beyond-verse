import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, Compass, Sparkles, Layers, Box, Map as MapIcon, Route } from "lucide-react";
import { base44 } from "@/api/base44Client";
import CorredorNav from "@/components/corredor/CorredorNav";
import Mapa3D from "@/components/registro/Mapa3D";
import { Som } from "@/lib/som";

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
  const [ativo, setAtivo] = useState(null);
  const [modo3d, setModo3d] = useState(true);
  const navigate = useNavigate();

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

    const X = 210;
    const Y = 92;
    const nos = lista.map((r) => {
      const d = profundidade[r.id];
      const idx = niveis[d].indexOf(r);
      return { r, d, idx, x: d * X + 70, y: idx * Y + 90 };
    });
    const noMapa = {};
    nos.forEach((n) => {
      noMapa[n.r.id] = n;
    });
    const arestas = [];
    lista.forEach((r) => {
      if (r.origem_id && noMapa[r.origem_id] && noMapa[r.id]) {
        arestas.push({ de: noMapa[r.origem_id], para: noMapa[r.id] });
      }
    });
    const largura = (maxDepth + 1) * X + 60;
    const altura = Math.max(...niveis.map((n) => n.length), 1) * Y + 60;

    return { nos, arestas, largura, altura, maxDepth, niveis, total: lista.length, porId };
  }, [items]);

  const rota = useMemo(() => {
    if (!ativo || !dados.porId) return null;
    const caminho = [];
    const vistos = new Set();
    let cur = ativo;
    while (cur && !vistos.has(cur)) {
      vistos.add(cur);
      const r = dados.porId[cur];
      if (!r) break;
      caminho.unshift(r);
      cur = r.origem_id;
    }
    return caminho;
  }, [ativo, dados]);

  const naRota = (id) => !rota || rota.some((r) => r.id === id);
  const arestaNaRota = (a) => {
    if (!rota) return true;
    return rota.some((r) => r.id === a.de) && rota.some((r) => r.id === a.para);
  };

  const arsenal = useMemo(() => {
    const lista = items || [];
    const ativas = [];
    lista.forEach((r) => {
      const est = Math.max(0, Math.min(100, Number(r.estabilidade) || 50));
      if (r.desafio_vencido && est >= 40 && Array.isArray(r.habilidades)) {
        r.habilidades.forEach((h) =>
          ativas.push({ id: h.id, nome: h.nome, descricao: h.descricao, codigo: r.codigo, mundo: r.nome, cor: r.cor })
        );
      }
    });
    return ativas;
  }, [items]);

  return (
    <div className="min-h-screen pb-20">
      <CorredorNav />

      <div className="mx-auto max-w-6xl px-5 py-10 md:px-8">
        <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.44em] text-primary/80">
          <Compass className="h-3.5 w-3.5" /> Workspace · mapa de mundos descobertos
        </p>
        <h1 className="mt-4 font-display text-4xl leading-[0.95] tracking-tight sm:text-5xl">
          O multiverso que você já abriu.
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground md:text-base">
          Cada nó é uma realidade visitada. As conexões mostram de qual escolha ela nasceu.
          As etapas verticais são governadas pelas leis da física do portal.
        </p>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Mundos descobertos" valor={dados.total} />
          <StatCard label="Etapa mais profunda" valor={items ? leiPara(dados.maxDepth).nome : "—"} />
          <StatCard label="Ramos abertos" valor={dados.niveis?.length || 0} />
          <StatCard label="Habilidades ativas" valor={arsenal.length} />
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_280px]">
          <div className="overflow-hidden rounded-[2px] border border-border/60 bg-card/30">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-background/45 px-4 py-3">
              <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground">
                <Route className="h-3.5 w-3.5 text-primary" />
                {rota ? `${rota.length} elos na rota selecionada` : "selecione um nó para encadear a rota"}
              </div>
              <div className="flex items-center gap-1 border border-border/70 p-1">
                <button type="button" onClick={() => { Som.mapaModo(0); setModo3d(false); }} className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] transition-colors ${!modo3d ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"}`}><MapIcon className="h-3 w-3" /> 2D</button>
                <button type="button" onClick={() => { Som.mapaModo(1); setModo3d(true); }} className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] transition-colors ${modo3d ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"}`}><Box className="h-3 w-3" /> 3D imersivo</button>
              </div>
            </div>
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
                <Mapa3D nos={dados.nos} arestas={dados.arestas} maxDepth={dados.maxDepth} rota={rota} onSelecionar={setAtivo} />
                {ativo && dados.porId[ativo] && (
                  <div className="absolute left-4 top-4 max-w-[260px] border border-primary/40 bg-background/80 p-4 shadow-2xl backdrop-blur">
                    <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-primary">núcleo selecionado</p>
                    <p className="mt-2 font-display text-lg leading-tight text-foreground">{dados.porId[ativo].nome}</p>
                    <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">{dados.porId[ativo].codigo}</p>
                    <button type="button" onClick={() => { Som.mapaAbrir(); navigate(`/mundo/${ativo}`); }} className="mt-3 border border-primary/50 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.16em] text-primary transition-colors hover:bg-primary/10">entrar nesta fase</button>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
                  <p className="bg-background/70 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground backdrop-blur">arraste para orbitar · clique em um núcleo · role para aproximar</p>
                </div>
              </div>
            ) : (
              <svg width={dados.largura} height={dados.altura} className="block min-w-full">
                {/* stage headers */}
                {dados.niveis.map((nv, d) => (
                  <g key={`h-${d}`}>
                    <text
                      x={d * 210 + 70}
                      y={40}
                      textAnchor="middle"
                      className="fill-primary font-mono"
                      style={{ fontSize: 10, letterSpacing: "0.26em", textTransform: "uppercase" }}
                    >
                      {leiPara(d).nome}
                    </text>
                    <text
                      x={d * 210 + 70}
                      y={58}
                      textAnchor="middle"
                      className="fill-muted-foreground"
                      style={{ fontSize: 9, letterSpacing: "0.18em" }}
                    >
                      etapa {d + 1}
                    </text>
                  </g>
                ))}

                {/* edges */}
                {dados.arestas.map((a, i) => {
                  const mx = (a.de.x + a.para.x) / 2;
                  const d = `M ${a.de.x} ${a.de.y} C ${mx} ${a.de.y}, ${mx} ${a.para.y}, ${a.para.x} ${a.para.y}`;
                  const on = arestaNaRota(a);
                  return (
                    <path
                      key={`e-${i}`}
                      d={d}
                      fill="none"
                      stroke={on ? "hsl(var(--primary))" : "hsl(var(--border))"}
                      strokeWidth={on ? 1.6 : 1}
                      opacity={on ? 0.95 : 0.3}
                      style={{ transition: "all 0.3s ease" }}
                    />
                  );
                })}

                {/* nodes */}
                {dados.nos.map((n) => {
                  const cor = n.r.cor || "#c99a5b";
                  const est = Math.max(0, Math.min(100, Number(n.r.estabilidade) || 50));
                  const on = naRota(n.r.id);
                  const sel = n.r.id === ativo;
                  return (
                    <g
                      key={n.r.id}
                      className="cursor-pointer"
                      onMouseEnter={() => setAtivo(n.r.id)}
                      onMouseLeave={() => setAtivo(null)}
                      onClick={() => navigate(`/mundo/${n.r.id}`)}
                      style={{ opacity: on ? 1 : 0.25, transition: "opacity 0.3s ease" }}
                    >
                      {sel && <circle cx={n.x} cy={n.y} r={18} fill={cor} opacity={0.18} />}
                      <circle cx={n.x} cy={n.y} r={11} fill={cor} opacity={0.18} />
                      <circle
                        cx={n.x}
                        cy={n.y}
                        r={sel ? 6 : 5}
                        fill={cor}
                        stroke="hsl(var(--background))"
                        strokeWidth={1.5}
                      />
                      <circle cx={n.x} cy={n.y} r={11} fill="none" stroke={cor} strokeWidth={0.5} opacity={0.5} />
                      <text
                        x={n.x}
                        y={n.y + 26}
                        textAnchor="middle"
                        className="fill-foreground/80 font-mono"
                        style={{ fontSize: 8, letterSpacing: "0.14em" }}
                      >
                        {n.r.codigo || `PORTA ${String(n.r.numero_porta || 0).padStart(3, "0")}`}
                      </text>
                      <text
                        x={n.x}
                        y={n.y + 38}
                        textAnchor="middle"
                        className="fill-muted-foreground"
                        style={{ fontSize: 8 }}
                      >
                        est. {est}%
                      </text>
                      <title>{n.r.nome}</title>
                    </g>
                  );
                })}
              </svg>
            )}
          </div>

          <aside className="space-y-4">
            <div className="border border-border/60 bg-card/30 p-5">
              <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">
                <Compass className="h-3.5 w-3.5" /> Sua rota
              </p>
              {!rota ? (
                <p className="mt-4 text-xs text-muted-foreground">
                  Passe o mouse sobre um mundo para ver o caminho de escolhas que levou até ele.
                </p>
              ) : (
                <ol className="mt-4 space-y-2">
                  {rota.map((r, i) => {
                    const cor = r.cor || "#c99a5b";
                    const ultima = i === rota.length - 1;
                    return (
                      <li key={r.id} className="flex items-start gap-3">
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: cor }} />
                        <button
                          type="button"
                          onClick={() => navigate(`/mundo/${r.id}`)}
                          className="text-left"
                        >
                          <span
                            className="block font-mono text-[9px] uppercase tracking-[0.18em]"
                            style={{ color: cor }}
                          >
                            {r.codigo}
                          </span>
                          <span className={`block font-display text-sm leading-tight ${ultima ? "text-foreground" : "text-muted-foreground"}`}>
                            {r.nome}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            <div className="border border-border/60 bg-card/30 p-5">
              <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">
                <Sparkles className="h-3.5 w-3.5" /> Arsenal
              </p>
              {arsenal.length === 0 ? (
                <p className="mt-4 text-xs text-muted-foreground">
                  Nenhuma habilidade ativa. Vença o desafio da memória em um mundo estável para conquistá-la.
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

            <div className="border border-border/60 bg-card/30 p-5">
              <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">
                <Sparkles className="h-3.5 w-3.5" /> Sugestões para este espaço
              </p>
              <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
                <li>• Notas pessoais em cada mundo visitado</li>
                <li>• Marcar realidades favoritas</li>
                <li>• Desafios de física por etapa (emaranhamento, superposição)</li>
                <li>• Linha do tempo da sua jornada</li>
                <li>• Exportar o mapa como imagem</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => navigate("/")}
              className="flex w-full items-center justify-center gap-2 border border-primary/40 px-5 py-3 font-mono text-[10px] uppercase tracking-[0.24em] text-primary transition-colors hover:bg-primary/10"
            >
              Voltar ao corredor <ArrowUpRight className="h-3 w-3" />
            </button>
          </aside>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, valor }) {
  return (
    <div className="border border-border/60 bg-card/30 p-4">
      <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-2xl leading-tight text-foreground">{valor}</p>
    </div>
  );
}
