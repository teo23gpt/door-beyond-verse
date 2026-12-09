import React, { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { Som } from "@/lib/som";

export default function SomToggle() {
  const [mudo, setMudo] = useState(Som.isMuted());

  useEffect(() => Som.subscribe(setMudo), []);

  return (
    <button
      type="button"
      onClick={() => Som.toggle()}
      aria-label={mudo ? "Ativar som ambiente" : "Silenciar"}
      className="flex items-center gap-2 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground transition-colors hover:text-foreground"
    >
      {mudo ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5 text-primary" />}
      <span className="hidden sm:inline">{mudo ? "Som" : "Som"}</span>
    </button>
  );
}