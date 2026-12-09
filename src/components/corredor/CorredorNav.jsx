import React from "react";
import { Link, NavLink } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import SomToggle from "./SomToggle";

const linkClass = ({ isActive }) =>
  `shrink-0 px-2.5 py-2 transition-colors duration-300 sm:px-3 ${
    isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
  }`;

export default function CorredorNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/50 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4 md:px-8">
        <Link to="/" className="group flex shrink-0 items-center gap-2.5 sm:gap-3">
          <span className="relative flex h-7 w-7 items-center justify-center border border-primary/40">
            <span className="porta-luz h-1.5 w-1.5 bg-primary" />
          </span>
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.42em] text-foreground/80 sm:inline">
            Multiverso
          </span>
        </Link>

        <nav className="scrollbar-hide flex items-center gap-0.5 overflow-x-auto font-mono text-[10px] uppercase tracking-[0.18em] sm:gap-1 sm:tracking-[0.22em]">
          <NavLink to="/" end className={linkClass}>
            Corredor
          </NavLink>
          <NavLink to="/mapa" className={linkClass}>
            Mapa
          </NavLink>
          <NavLink to="/caixa" className={linkClass}>
            Caixa
          </NavLink>
          <NavLink to="/registro" className={linkClass}>
            Registro
          </NavLink>
          <NavLink to="/investigacao" className={linkClass}>
            Investigação
          </NavLink>
          <SomToggle />
          <button
            type="button"
            onClick={() => base44.auth.logout("/login")}
            className="ml-1 shrink-0 px-2.5 py-2 text-muted-foreground transition-colors duration-300 hover:text-foreground sm:ml-2 sm:px-3"
          >
            Sair
          </button>
        </nav>
      </div>
    </header>
  );
}