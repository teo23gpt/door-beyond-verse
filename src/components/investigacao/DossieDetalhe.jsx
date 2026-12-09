import React, { useState } from "react";
import { ArrowLeft } from "lucide-react";
import PainelInvestigacao from "@/components/investigacao/PainelInvestigacao";

const botaoVista = (ativo) =>
  `px-4 py-2 font-mono text-[10px] uppercase tracking-[0.24em] transition-colors ${
    ativo ? "border border-primary/50 bg-primary/10 text-primary" : "border border-border text-muted-foreground hover:text-foreground"
  }`;

export default function DossieDetalhe({ dossie, onVoltar, onAcusar }) {
  const [suspeitoId, setSuspeitoId] = useState(null);
  const [depoimentos, setDepoimentos] = useState({});
  const [vista, setVista] = useState("dossie");
  const fechado = dossie.status && dossie.status !== "aberto";

  return (
    <div>
      <button
        type="button"
        onClick={onVoltar}
        className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.26em] text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" /> Dossiês
      </button>

      <div className="mt-6 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.28em]">
        <span className="text-primary">CASO {String(dossie.numero).padStart(3, "0")}</span>
        {fechado && (
          <span className={dossie.status === "resolvido" ? "text-primary" : "text-destructive"}>
            {dossie.status === "resolvido" ? "Resolvido" : "Encerrado"}
          </span>
        )}
      </div>

      <h1 className="mt-3 font-display text-3xl leading-tight md:text-4xl">{dossie.titulo}</h1>

      <section className="mt-8 border-l-2 border-primary/40 pl-5">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">A vítima</h2>
        <p className="mt-2 font-display text-2xl text-foreground">
          {dossie.vitima_nome}
          {dossie.vitima_idade ? `, ${dossie.vitima_idade}` : ""}
        </p>
        {dossie.vitima_contexto && (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{dossie.vitima_contexto}</p>
        )}
      </section>

      <section className="mt-8">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">Relato inicial</h2>
        <p className="mt-3 whitespace-pre-line text-[15px] leading-loose text-foreground/80">{dossie.relato}</p>
      </section>

      <div className="mt-10 flex items-center gap-2">
        <button type="button" onClick={() => setVista("dossie")} className={botaoVista(vista === "dossie")}>
          Dossiê
        </button>
        <button type="button" onClick={() => setVista("painel")} className={botaoVista(vista === "painel")}>
          Painel
        </button>
      </div>

      {vista === "dossie" ? (
        <>
          <section className="mt-10">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">Suspeitos</h2>
            <div className="mt-4 space-y-3">
              {dossie.suspeitos?.map((s) => (
                <div key={s.id} className="border border-border/70 bg-card/30 p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-display text-lg text-foreground">{s.nome}</p>
                      <p className="text-xs text-muted-foreground">{s.relacao}</p>
                    </div>
                    {!fechado && (
                      <label className="flex cursor-pointer items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                        <input
                          type="radio"
                          name="suspeito"
                          checked={suspeitoId === s.id}
                          onChange={() => setSuspeitoId(s.id)}
                          className="accent-[hsl(var(--primary))]"
                        />
                        Acusar
                      </label>
                    )}
                  </div>
                  <dl className="mt-3 space-y-1 text-sm">
                    <div>
                      <dt className="inline font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">Álibi: </dt>
                      <dd className="inline text-foreground/80">{s.alibi}</dd>
                    </div>
                    <div>
                      <dt className="inline font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">Motivo: </dt>
                      <dd className="inline text-foreground/80">{s.motivo}</dd>
                    </div>
                  </dl>
                  <button
                    type="button"
                    onClick={() => setDepoimentos((v) => ({ ...v, [s.id]: !v[s.id] }))}
                    className="mt-3 font-mono text-[10px] uppercase tracking-[0.24em] text-primary/80 transition-colors hover:text-primary"
                  >
                    {depoimentos[s.id] ? "Ocultar depoimento" : "Ouvir depoimento"}
                  </button>
                  {depoimentos[s.id] && (
                    <p className="mt-2 border-l-2 border-border pl-4 text-sm italic leading-relaxed text-foreground/70">
                      “{s.depoimento}”
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="mt-10">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">Evidências</h2>
            <ul className="mt-4 space-y-3">
              {dossie.evidencias?.map((e) => (
                <li key={e.id} className="border border-border/70 bg-card/20 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-primary/70">{e.titulo}</p>
                  <p className="mt-2 text-sm leading-relaxed text-foreground/80">{e.descricao}</p>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <PainelInvestigacao
          dossie={dossie}
          suspeitoId={suspeitoId}
          onSelecionar={setSuspeitoId}
          fechado={fechado}
        />
      )}

      <section className="mt-12">
        {!fechado ? (
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => suspeitoId && onAcusar(suspeitoId)}
              disabled={!suspeitoId}
              className="border border-primary/50 px-5 py-3 font-mono text-[10px] uppercase tracking-[0.24em] text-primary transition-colors hover:bg-primary/10 disabled:opacity-40"
            >
              Formalizar acusação
            </button>
            {!suspeitoId && (
              <p className="text-xs text-muted-foreground">Selecione um suspeito para acusar.</p>
            )}
          </div>
        ) : (
          <div className="border border-border/70 bg-card/40 p-6 md:p-8">
            <p
              className={`font-mono text-[11px] uppercase tracking-[0.3em] ${
                dossie.status === "resolvido" ? "text-primary" : "text-destructive"
              }`}
            >
              {dossie.status === "resolvido" ? "Caso resolvido" : "Acusação incorreta"}
            </p>
            <h3 className="mt-3 font-display text-2xl text-foreground">A solução</h3>
            <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-foreground/85">{dossie.solucao}</p>
            <div className="mt-6 border-t border-border/60 pt-5">
              <h4 className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary/80">Reflexão</h4>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{dossie.reflexao}</p>
              <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.24em] text-foreground/70">
                Precisa de ajuda? Ligue 180 — Central de Atendimento à Mulher.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}