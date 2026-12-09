import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Compass, BookOpen, Search, Plus, Box } from "lucide-react";

const ITENS = [
  { to: "/", label: "Corredor", icon: Compass },
  { to: "/caixa", label: "Caixa", icon: Box },
  { to: "/registro", label: "Registro", icon: BookOpen },
  { to: "/investigacao", label: "Investigação", icon: Search },
];

export default function NavegacaoRapida() {
  const [aberto, setAberto] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setAberto(false);
  }, [pathname]);

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2 md:bottom-7 md:right-7">
      {aberto && (
        <div className="revelar flex flex-col items-end gap-1.5">
          {ITENS.map((item) => {
            const ativo = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-2.5 border px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.24em] backdrop-blur transition-colors ${
                  ativo
                    ? "border-primary/50 bg-primary/10 text-primary"
                    : "border-border/70 bg-background/80 text-foreground hover:border-primary/40 hover:text-primary"
                }`}
              >
                <span>{item.label}</span>
                <item.icon className="h-3.5 w-3.5" />
              </Link>
            );
          })}
        </div>
      )}
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-label={aberto ? "Fechar navegação" : "Abrir navegação rápida"}
        className={`flex h-12 w-12 items-center justify-center rounded-full border border-primary/40 bg-background/80 text-primary backdrop-blur transition-all hover:bg-primary/10 ${
          aberto ? "rotate-45" : ""
        }`}
      >
        <Plus className="h-5 w-5" />
      </button>
    </div>
  );
}