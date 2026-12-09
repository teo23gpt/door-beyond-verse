import React from "react";
import { Link, NavLink } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import SomToggle from "./SomToggle";

const linkClass = ({ isActive }) =>
  `px-3 py-2 transition-colors duration-300 ${
    isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
  }`;

export default function CorredorNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/50 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 md:px-8">
        <Link to="/" className="group flex items-center gap-3">
          <span className="relative flex h-7 w-7 items-center justify-center border border-primary/40">
            <span className="porta-luz h-1.5 w-1.5 bg-primary" />
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.42em] text-foreground/80">
            Multiverso
          </span>
        </Link>

        <nav className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.22em]">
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
            className="ml-2 px-3 py-2 text-muted-foreground transition-colors duration-300 hover:text-foreground"
          >
            Sair
          </button>
        </nav>
      </div>
    </header>
  );
}