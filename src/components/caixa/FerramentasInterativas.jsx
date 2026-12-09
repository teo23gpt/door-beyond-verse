import React, { useEffect, useState } from "react";
import { Aperture, KeyRound, Radar, ScanLine, Sparkles } from "lucide-react";

const CHAVE = "doorverse:ferramentas";
const FERRAMENTAS = [
  { id: "lente", nome: "Lente do Vazio", descricao: "Revela pistas ocultas nas descrições dos mundos.", icone: Aperture, cor: "#bca8ff" },
  { id: "chave", nome: "Chave de Eco", descricao: "Abre uma segunda tentativa em uma escolha instável.", icone: KeyRound, cor: "#5cc9d6" },
  { id: "radar", nome: "Radar de Linhagens", descricao: "Destaca no mapa qual porta nasceu da sua rota atual.", icone: Radar, cor: "#f3b55b" },
];

export default function FerramentasInterativas() {
  const [usos, setUsos] = useState({});
  const [selecionada, setSelecionada] = useState(null);

  useEffect(() => {
    try { setUsos(JSON.parse(localStorage.getItem(CHAVE) || "{}")); } catch { setUsos({}); }
  }, []);

  const ativar = (ferramenta) => {
    const novo = { ...usos, [ferramenta.id]: (usos[ferramenta.id] || 0) + 1 };
    setUsos(novo);
    setSelecionada(ferramenta.id);
    localStorage.setItem(CHAVE, JSON.stringify(novo));
  };

  return (
    <section className="mt-10 border border-[#00e1ff]/30 bg-[#00e1ff]/[0.035] p-5 md:p-6">
      <div className="flex items-start gap-3"><ScanLine className="mt-0.5 h-4 w-4 text-[#00e1ff]" /><div><p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#00e1ff]">Ferramentas de campo</p><p className="mt-2 text-sm text-muted-foreground">Ative uma ferramenta para registrar uma nova camada de interação na jornada.</p></div></div>
      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {FERRAMENTAS.map((ferramenta) => { const Icone = ferramenta.icone; const ativo = selecionada === ferramenta.id; return <button key={ferramenta.id} type="button" onClick={() => ativar(ferramenta)} className={`group text-left border p-4 transition-all hover:-translate-y-0.5 ${ativo ? "border-[#00e1ff]/70 bg-[#00e1ff]/10" : "border-border/70 bg-background/30 hover:border-[#00e1ff]/50"}`}><div className="flex items-center justify-between"><Icone className="h-4 w-4" style={{ color: ferramenta.cor }} /><span className="font-mono text-[9px] text-muted-foreground">uso {usos[ferramenta.id] || 0}</span></div><p className="mt-4 font-display text-xl text-foreground">{ferramenta.nome}</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{ferramenta.descricao}</p><span className="mt-4 inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.2em]" style={{ color: ferramenta.cor }}>{ativo ? <Sparkles className="h-3 w-3" /> : null}{ativo ? "ferramenta ativa" : "ativar ferramenta"}</span></button>; })}
      </div>
    </section>
  );
}
