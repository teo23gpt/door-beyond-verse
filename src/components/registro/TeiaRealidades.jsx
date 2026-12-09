import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const RAIO = 150;

export default function TeiaRealidades({ realidades }) {
  const navigate = useNavigate();
  const [ativo, setAtivo] = useState(null);

  const dados = useMemo(() => {
    const lista = realidades || [];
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

    const pos = {};
    const place = (no, angulo, depth) => {
      const r = depth === 0 ? 0 : depth * RAIO;
      pos[no.id] = {
        x: r * Math.cos(angulo),
        y: r * Math.sin(angulo),
        depth,
        angulo,
      };
      const kids = filhos[no.id] || [];
      if (!kids.length) return;
      const spread = depth === 0 ? (Math.PI * 2) / Math.max(1, raizes.length) : Math.max(0.4, Math.PI / Math.max(1, depth));
      const start = angulo - spread / 2;
      kids.forEach((c, i) => {
        const a = start + (spread * (i + 0.5)) / kids.length;
        place(c, a, depth + 1);
      });
    };

    if (raizes.length === 1) {
      place(raizes[0], 0, 0);
    } else {
      raizes.forEach((r, i) => place(r, (Math.PI * 2 * i) / raizes.length, 1));
    }

    lista.forEach((r) => {
      if (!pos[r.id]) pos[r.id] = { x: 0, y: 0, depth: 0, angulo: 0 };
    });

    const xs = lista.map((r) => pos[r.id].x);
    const ys = lista.map((r) => pos[r.id].y);
    const minX = Math.min(0, ...xs);
    const maxX = Math.max(0, ...xs);
    const minY = Math.min(0, ...ys);
    const maxY = Math.max(0, ...ys);
    const pad = 80;
    const w = maxX - minX + pad * 2;
    const h = maxY - minY + pad * 2;
    const ox = -minX + pad;
    const oy = -minY + pad;

    const arestas = [];
    lista.forEach((r) => {
      if (r.origem_id && pos[r.origem_id] && pos[r.id]) {
        arestas.push({ de: r.origem_id, para: r.id });
      }
    });

    return { pos, porId, arestas, w, h, ox, oy, raizes, total: lista.length };
  }, [realidades]);

  const cadeia = useMemo(() => {
    if (!ativo) return null;
    const ancestrais = new Set();
    const descendentes = new Set();
    let cur = ativo;
    while (cur) {
      ancestrais.add(cur);
      const r = dados.porId[cur];
      cur = r?.origem_id;
    }
    const pilha = [ativo];
    while (pilha.length) {
      const id = pilha.pop();
      dados.arestas.forEach((a) => {
        if (a.de === id && !descendentes.has(a.para)) {
          descendentes.add(a.para);
          pilha.push(a.para);
        }
      });
    }
    return { ancestrais, descendentes };
  }, [ativo, dados]);

  const foco = (id) => {
    if (!ativo) return true;
    if (!cadeia) return true;
    return id === ativo || cadeia.ancestrais.has(id) || cadeia.descendentes.has(id);
  };

  const arestaFoco = (a) => {
    if (!ativo || !cadeia) return true;
    const naCadeia = cadeia.ancestrais.has(a.de) && cadeia.ancestrais.has(a.para);
    const descCadeia = a.de === ativo || (cadeia.descendentes.has(a.de) && cadeia.descendentes.has(a.para));
    return naCadeia || descCadeia;
  };

  return (
    <div className="relative overflow-auto rounded-[2px] border border-border/60 bg-card/20" style={{ maxHeight: "62vh" }}>
      <svg
        width={dados.w}
        height={dados.h}
        viewBox={`0 0 ${dados.w} ${dados.h}`}
        className="block min-w-full"
      >
        {dados.arestas.map((a, i) => {
          const p = dados.pos[a.de];
          const c = dados.pos[a.para];
          const mx = (p.x + c.x) / 2;
          const my = (p.y + c.y) / 2;
          const d = `M ${p.x + dados.ox} ${p.y + dados.oy} C ${mx + dados.ox} ${p.y + dados.oy}, ${mx + dados.ox} ${c.y + dados.oy}, ${c.x + dados.ox} ${c.y + dados.oy}`;
          const on = arestaFoco(a);
          return (
            <path
              key={i}
              d={d}
              fill="none"
              stroke={on ? "hsl(var(--primary))" : "hsl(var(--border))"}
              strokeWidth={on ? 1.4 : 0.8}
              opacity={on ? 0.9 : 0.35}
              style={{ transition: "all 0.3s ease" }}
            />
          );
        })}

        {realidades.map((r) => {
          const p = dados.pos[r.id];
          if (!p) return null;
          const cor = r.cor || "#c99a5b";
          const est = Math.max(0, Math.min(100, Number(r.estabilidade) || 50));
          const on = foco(r.id);
          const isAtivo = r.id === ativo;
          return (
            <g
              key={r.id}
              className="cursor-pointer"
              onMouseEnter={() => setAtivo(r.id)}
              onMouseLeave={() => setAtivo(null)}
              onClick={() => navigate(`/mundo/${r.id}`)}
              style={{ opacity: on ? 1 : 0.28, transition: "opacity 0.3s ease" }}
            >
              {isAtivo && <circle cx={p.x + dados.ox} cy={p.y + dados.oy} r={18} fill={cor} opacity={0.16} />}
              <circle
                cx={p.x + dados.ox}
                cy={p.y + dados.oy}
                r={p.depth === 0 ? 7 : 5}
                fill={cor}
                stroke="hsl(var(--background))"
                strokeWidth={1.5}
              />
              <circle cx={p.x + dados.ox} cy={p.y + dados.oy} r={11} fill="none" stroke={cor} strokeWidth={0.5} opacity={0.45} />
              {(isAtivo || p.depth === 0) && (
                <text
                  x={p.x + dados.ox}
                  y={p.y + dados.oy - 16}
                  textAnchor="middle"
                  className="fill-foreground font-mono"
                  style={{ fontSize: 9, letterSpacing: "0.14em" }}
                >
                  {r.codigo || r.nome}
                </text>
              )}
              <title>{`${r.nome} · estabilidade ${est}%`}</title>
            </g>
          );
        })}
      </svg>

      <div className="pointer-events-none absolute left-4 top-4 font-mono text-[9px] uppercase tracking-[0.28em] text-muted-foreground">
        teia de escolhas · {dados.total} mundos
      </div>
      {ativo && dados.porId[ativo] && (
        <div className="absolute bottom-4 left-4 right-4 border border-border/60 bg-background/80 p-3 backdrop-blur">
          <p className="font-mono text-[9px] uppercase tracking-[0.22em]" style={{ color: dados.porId[ativo].cor || "#c99a5b" }}>
            {dados.porId[ativo].codigo}
          </p>
          <p className="mt-1 truncate font-display text-lg leading-tight">{dados.porId[ativo].nome}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{dados.porId[ativo].divergencia || "Realidade explorada"}</p>
        </div>
      )}
    </div>
  );
}