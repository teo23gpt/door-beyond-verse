import { ESTADOS_FASE, ORDEM_ESTADOS, estabilidadeRealidade } from "@/lib/progressoMapa";

function carregarImagem(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function nomeArquivoExportacao(modo) {
  const agora = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const carimbo = `${agora.getFullYear()}${pad(agora.getMonth() + 1)}${pad(agora.getDate())}-${pad(agora.getHours())}${pad(agora.getMinutes())}`;
  return `door-beyond-verse-mapa-${modo}-${carimbo}.png`;
}

function desenharGrafo2D(ctx, area, dados, rota, leis) {
  const { x, y, w, h } = area;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // Grade sutil de fundo
  ctx.strokeStyle = "rgba(22, 68, 81, 0.22)";
  ctx.lineWidth = 1;
  for (let gx = x; gx < x + w; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
    ctx.stroke();
  }
  for (let gy = y; gy < y + h; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.stroke();
  }

  const margemX = 64;
  const margemY = 56;
  const escalaX = (w - margemX * 2) / Math.max(dados.largura || 1, 1);
  const escalaY = (h - margemY * 2) / Math.max(dados.altura || 1, 1);
  const escala = Math.min(escalaX, escalaY, 1.45);
  const offsetX = x + (w - dados.largura * escala) / 2;
  const offsetY = y + (h - dados.altura * escala) / 2;
  const px = (vx) => offsetX + vx * escala;
  const py = (vy) => offsetY + vy * escala;

  const routeIds = new Set((rota || []).map((r) => r.id));
  const routeEdges = new Set();
  if (rota && rota.length > 1) {
    for (let i = 1; i < rota.length; i++) {
      routeEdges.add(`${rota[i - 1].id}:${rota[i].id}`);
    }
  }
  const temRota = Boolean(rota && rota.length > 0);

  // Cabeçalhos das etapas
  ctx.textAlign = "center";
  (dados.niveis || []).forEach((_nv, d) => {
    const cx = px(d * 220 + 82);
    const lei = leis[Math.min(d, leis.length - 1)];
    ctx.fillStyle = "#e6a34a";
    ctx.font = "500 13px 'JetBrains Mono', monospace";
    ctx.fillText((lei?.nome || `Etapa ${d + 1}`).toUpperCase(), cx, py(34));
    ctx.fillStyle = "#8a929e";
    ctx.font = "400 11px 'JetBrains Mono', monospace";
    ctx.fillText(`ETAPA ${d + 1}`, cx, py(52));
  });

  // Arestas
  (dados.arestas || []).forEach((a) => {
    const x1 = px(a.de.x);
    const y1 = py(a.de.y);
    const x2 = px(a.para.x);
    const y2 = py(a.para.y);
    const mx = (x1 + x2) / 2;
    const on = !temRota || routeEdges.has(`${a.de.r.id}:${a.para.r.id}`);
    const bloqueada = a.estado === "bloqueada";
    const recem = a.estado === "recem_desbloqueada";

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.bezierCurveTo(mx, y1, mx, y2, x2, y2);
    ctx.strokeStyle = bloqueada
      ? "rgba(100, 116, 139, 0.55)"
      : recem
      ? "#34dbe5"
      : a.estado === "instavel"
      ? "#e06c55"
      : on
      ? "#e6a34a"
      : "rgba(120, 130, 145, 0.28)";
    ctx.lineWidth = recem ? 3.2 : on ? 2.2 : 1.3;
    if (bloqueada) ctx.setLineDash([7, 6]);
    ctx.stroke();
    ctx.restore();
  });

  // Nós
  (dados.nos || []).forEach((n) => {
    const nx = px(n.x);
    const ny = py(n.y);
    const info = ESTADOS_FASE[n.estado] || ESTADOS_FASE.descoberta;
    const est = estabilidadeRealidade(n.r);
    const on = !temRota || routeIds.has(n.r.id);
    const cor = n.estado === "bloqueada" ? info.cor : n.r.cor || info.cor;

    ctx.save();
    ctx.globalAlpha = on ? 1 : 0.32;

    if (n.estado === "concluida") {
      ctx.beginPath();
      ctx.arc(nx, ny, 21, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(52, 219, 229, 0.78)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else if (n.estado === "instavel") {
      ctx.save();
      ctx.beginPath();
      ctx.arc(nx, ny, 21, 0, Math.PI * 2);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "rgba(224, 108, 85, 0.85)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(nx, ny, 14, 0, Math.PI * 2);
    ctx.fillStyle = `${cor}33`;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(nx, ny, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = n.estado === "bloqueada" ? "#1b2330" : cor;
    ctx.fill();
    ctx.strokeStyle = info.cor;
    ctx.lineWidth = 2;
    ctx.stroke();

    if (n.favorito) {
      ctx.fillStyle = "#f5a53b";
      ctx.font = "600 13px sans-serif";
      ctx.fillText("★", nx + 18, ny - 12);
    }

    ctx.fillStyle = "#ece6dc";
    ctx.font = "500 11px 'JetBrains Mono', monospace";
    ctx.fillText(n.r.codigo || "PORTA", nx, ny + 32);
    ctx.fillStyle = info.cor;
    ctx.font = "400 10px 'JetBrains Mono', monospace";
    ctx.fillText(`${info.curto.toUpperCase()} · ${est}%`, nx, ny + 47);

    ctx.restore();
  });

  ctx.restore();
}

export async function exportarMapaPNG({
  modo = "3d",
  snapshot3D = null,
  dados,
  rota = null,
  leis = [],
}) {
  const W = 1600;
  const H = 1000;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível");

  // Fundo escuro com vinheta cósmica
  ctx.fillStyle = "#05080d";
  ctx.fillRect(0, 0, W, H);

  const gradCiano = ctx.createRadialGradient(260, 140, 20, 260, 140, 620);
  gradCiano.addColorStop(0, "rgba(0, 225, 255, 0.11)");
  gradCiano.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = gradCiano;
  ctx.fillRect(0, 0, W, H);

  const gradAmbar = ctx.createRadialGradient(W - 220, H - 140, 20, W - 220, H - 140, 560);
  gradAmbar.addColorStop(0, "rgba(245, 165, 59, 0.10)");
  gradAmbar.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = gradAmbar;
  ctx.fillRect(0, 0, W, H);

  // Moldura externa
  ctx.strokeStyle = "rgba(230, 163, 74, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  // Cabeçalho editorial
  ctx.textAlign = "left";
  ctx.fillStyle = "#e6a34a";
  ctx.font = "500 13px 'JetBrains Mono', monospace";
  ctx.fillText(`DOOR BEYOND VERSE  ·  MAPA ${modo.toUpperCase()} DO MULTIVERSO`, 52, 66);

  ctx.fillStyle = "#f2ede4";
  ctx.font = "400 32px Georgia, serif";
  ctx.fillText("Cartografia das realidades atravessadas", 52, 108);

  const contagem = dados?.contagemEstados || {};
  const dataFmt = new Date().toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  ctx.textAlign = "right";
  ctx.fillStyle = "#94a3b8";
  ctx.font = "400 12px 'JetBrains Mono', monospace";
  ctx.fillText(
    `${dados?.total || 0} MUNDOS  ·  ${contagem.concluida || 0} CONCLUÍDO(S)  ·  ${contagem.bloqueada || 0} BLOQUEADO(S)  ·  ${dataFmt}`,
    W - 52,
    66
  );

  // Área principal do mapa
  const area = { x: 52, y: 132, w: W - 104, h: 720 };
  ctx.fillStyle = "#060a10";
  ctx.fillRect(area.x, area.y, area.w, area.h);

  if (modo === "3d" && snapshot3D) {
    try {
      const img = await carregarImagem(snapshot3D);
      const ratioImg = img.width / Math.max(img.height, 1);
      const ratioArea = area.w / area.h;
      let dw = area.w;
      let dh = area.h;
      let dx = area.x;
      let dy = area.y;
      if (ratioImg > ratioArea) {
        dh = area.w / ratioImg;
        dy = area.y + (area.h - dh) / 2;
      } else {
        dw = area.h * ratioImg;
        dx = area.x + (area.w - dw) / 2;
      }
      ctx.drawImage(img, dx, dy, dw, dh);
    } catch {
      desenharGrafo2D(ctx, area, dados, rota, leis);
    }
  } else {
    desenharGrafo2D(ctx, area, dados, rota, leis);
  }

  ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
  ctx.lineWidth = 1;
  ctx.strokeRect(area.x, area.y, area.w, area.h);

  // Rodapé: rota selecionada + legenda dos 5 estados
  ctx.textAlign = "left";
  ctx.fillStyle = "#34dbe5";
  ctx.font = "500 11px 'JetBrains Mono', monospace";
  const textoRota =
    rota && rota.length > 0
      ? `ROTA SELECIONADA:  ${rota.map((r) => `${r.codigo} (${r.nome})`).join("  →  ")}`
      : "ROTA SELECIONADA:  VISÃO GERAL DO MULTIVERSO";
  ctx.fillText(textoRota.slice(0, 145), 52, 892);

  let lx = 52;
  const ly = 936;
  ORDEM_ESTADOS.forEach((key) => {
    const info = ESTADOS_FASE[key];
    ctx.beginPath();
    ctx.arc(lx + 5, ly - 4, 5, 0, Math.PI * 2);
    ctx.fillStyle = info.cor;
    ctx.fill();

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "400 12px 'JetBrains Mono', monospace";
    const label = `${info.label.toUpperCase()} (${contagem[key] || 0})`;
    ctx.fillText(label, lx + 18, ly);
    lx += ctx.measureText(label).width + 44;
  });

  const url = canvas.toDataURL("image/png");
  const nomeArquivo = nomeArquivoExportacao(modo);
  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  return { ok: true, nomeArquivo };
}
