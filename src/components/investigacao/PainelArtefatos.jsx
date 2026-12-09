import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Box, ArrowUpRight, FlaskConical, Package } from "lucide-react";
import { base44 } from "@/api/base44Client";

export default function PainelArtefatos() {
  const [artefatos, setArtefatos] = useState(null);

  useEffect(() => {
    base44.entities.Artefato.filter({ tipo: "evidencia" }, { sort: "-created_date", limit: 6 })
      .then((page) => setArtefatos(page.items || []))
      .catch(() => setArtefatos([]));
  }, []);

  return (
    <div className="mt-10 border border-[#00e1ff]/30 bg-card/30 p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-[#00e1ff]/80">
          <Box className="h-3.5 w-3.5" /> Recursos da Caixa
        </h2>
        <Link
          to="/caixa"
          className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground transition-colors hover:text-[#00e1ff]"
        >
          ver tudo <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        Evidências coletadas nos mundos que podem ajudar a confrontar depoimentos e revelar mentiras.
      </p>
      {artefatos === null ? (
        <div className="mt-4 h-16 animate-pulse border-b border-border/40" />
      ) : artefatos.length === 0 ? (
        <p className="mt-4 text-xs text-muted-foreground/70">
          Nenhuma evidência ainda. Explore mundos e colete artefatos para apoiar suas investigações.
        </p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {artefatos.map((a) => (
            <li key={a.id} className="flex items-start gap-3 border-b border-border/40 pb-2.5">
              <span className="mt-0.5 flex h-6 w-6 items-center justify-center border border-[#00e1ff]/30 bg-background/60">
                {a.tipo === "evidencia" ? (
                  <FlaskConical className="h-3 w-3 text-[#00e1ff]/80" />
                ) : (
                  <Package className="h-3 w-3 text-muted-foreground" />
                )}
              </span>
              <div>
                <p className="text-sm text-foreground/90">{a.nome}</p>
                {a.uso_investigacao && (
                  <p className="text-xs leading-relaxed text-muted-foreground">{a.uso_investigacao}</p>
                )}
                {a.origem_codigo && (
                  <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground/60">
                    {a.origem_codigo} · {a.origem_mundo}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}