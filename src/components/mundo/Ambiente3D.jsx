import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { Som } from "@/lib/som";
import { tipoDeMundo } from "@/lib/anomalias";

function corSegura(valor, fallback = 0xc99a5b) {
  try {
    return new THREE.Color(valor || fallback);
  } catch {
    return new THREE.Color(fallback);
  }
}

function materialPBR(cor, opacidade = 1, metalness = 0.55, roughness = 0.35) {
  return new THREE.MeshStandardMaterial({
    color: cor,
    metalness,
    roughness,
    transparent: opacidade < 1,
    opacity: opacidade,
  });
}

function criarTexturaRadial() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.35, "rgba(220,248,255,0.65)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function adicionarEstrelas(scene, textura, quantidade = 320) {
  const posicoes = new Float32Array(quantidade * 3);
  for (let i = 0; i < quantidade; i++) {
    posicoes[i * 3] = (Math.random() - 0.5) * 40;
    posicoes[i * 3 + 1] = (Math.random() - 0.5) * 19;
    posicoes[i * 3 + 2] = -Math.random() * 28 - 3;
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute("position", new THREE.BufferAttribute(posicoes, 3));
  const material = new THREE.PointsMaterial({
    color: 0xc8e5e8,
    size: 0.085,
    map: textura,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const estrelas = new THREE.Points(geometria, material);
  scene.add(estrelas);
  return estrelas;
}

function adicionarChao(scene, cor) {
  const chao = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 26),
    new THREE.MeshStandardMaterial({ color: 0x071017, metalness: 0.68, roughness: 0.72, transparent: true, opacity: 0.9 })
  );
  chao.rotation.x = -Math.PI / 2;
  chao.position.y = -3.8;
  chao.receiveShadow = true;
  scene.add(chao);

  const grade = new THREE.GridHelper(34, 34, cor, 0x102a32);
  grade.position.y = -3.76;
  if (!Array.isArray(grade.material)) {
    grade.material.transparent = true;
    grade.material.opacity = 0.2;
  }
  scene.add(grade);
}

function construirCidade(grupo, cor) {
  const materialPredio = materialPBR(0x111d24, 0.94, 0.7, 0.4);
  const materialJanela = new THREE.MeshStandardMaterial({ color: 0x080b0c, emissive: cor, emissiveIntensity: 2.3, metalness: 0.2, roughness: 0.28 });
  for (let i = 0; i < 18; i++) {
    const largura = 0.75 + Math.random() * 1.2;
    const altura = 1.3 + Math.random() * 4.2;
    const predio = new THREE.Mesh(new THREE.BoxGeometry(largura, altura, largura), materialPredio.clone());
    predio.position.set((Math.random() - 0.5) * 18, -3.8 + altura / 2, -2 - Math.random() * 15);
    predio.castShadow = true;
    grupo.add(predio);
    const janelas = new THREE.Mesh(new THREE.PlaneGeometry(largura * 0.5, altura * 0.7), materialJanela.clone());
    janelas.position.set(predio.position.x, predio.position.y, predio.position.z - largura / 2 - 0.006);
    grupo.add(janelas);
  }
  const torre = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.32, 7, 12), materialPBR(cor, 0.85, 0.8, 0.22));
  torre.position.set(0, -0.2, -10);
  torre.castShadow = true;
  grupo.add(torre);
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.035, 10, 48),
    new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending })
  );
  halo.position.set(0, 1.6, -10);
  halo.rotation.x = Math.PI / 2;
  grupo.add(halo);
  return { pulsos: [halo] };
}

function construirOceano(grupo, cor, textura) {
  const pulsos = [];
  for (let i = 0; i < 5; i++) {
    const onda = new THREE.Mesh(
      new THREE.TorusGeometry(1.4 + i * 1.1, 0.035 + i * 0.006, 10, 64),
      new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.5 - i * 0.06, blending: THREE.AdditiveBlending })
    );
    onda.rotation.x = Math.PI / 2;
    onda.position.set(0, -1.2 + i * 0.22, -8 - i * 1.3);
    grupo.add(onda);
    pulsos.push(onda);
  }
  const ancora = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 8, 10), materialPBR(0xb9c4c3, 0.7, 0.8, 0.28));
  ancora.rotation.z = Math.PI / 2.9;
  ancora.position.set(-4, -0.3, -9);
  grupo.add(ancora);
  const bolhas = adicionarEstrelas(grupo, textura, 200);
  bolhas.material.color.set(cor);
  bolhas.material.size = 0.14;
  bolhas.position.y = -1.4;
  return { pulsos, bolhas };
}

function construirEstacao(grupo, cor) {
  const pulsos = [];
  const materialTrilho = materialPBR(0x52626b, 0.9, 0.9, 0.23);
  [-2.2, 2.2].forEach((x) => {
    const trilho = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 17), materialTrilho);
    trilho.position.set(x, -3.65, -8);
    grupo.add(trilho);
  });
  for (let i = 0; i < 5; i++) {
    const arco = new THREE.Mesh(
      new THREE.TorusGeometry(2.4 + i * 0.3, 0.045, 12, 64),
      new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.48 - i * 0.05, blending: THREE.AdditiveBlending })
    );
    arco.position.set(0, -0.2, -5 - i * 2.2);
    arco.rotation.y = Math.PI / 2;
    grupo.add(arco);
    pulsos.push(arco);
  }
  const plataforma = new THREE.Mesh(new THREE.BoxGeometry(8, 0.35, 3), materialPBR(0x17262d, 0.95, 0.72, 0.35));
  plataforma.position.set(0, -3.2, -8);
  grupo.add(plataforma);
  return { pulsos };
}

function construirAnomalia(grupo, cor) {
  const pulsos = [];
  const nucleo = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.7, 2),
    new THREE.MeshStandardMaterial({ color: 0x050608, emissive: cor, emissiveIntensity: 1.8, metalness: 0.15, roughness: 0.18 })
  );
  nucleo.position.set(0, -0.3, -8);
  nucleo.castShadow = true;
  grupo.add(nucleo);
  const casca = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.15, 1),
    new THREE.MeshBasicMaterial({ color: cor, wireframe: true, transparent: true, opacity: 0.46, blending: THREE.AdditiveBlending })
  );
  casca.position.copy(nucleo.position);
  grupo.add(casca);
  const anel = new THREE.Mesh(
    new THREE.TorusGeometry(2.8, 0.055, 12, 72),
    new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending })
  );
  anel.position.copy(nucleo.position);
  anel.rotation.set(0.7, 0.2, 0.4);
  grupo.add(anel);
  for (let i = 0; i < 14; i++) {
    const fragmento = new THREE.Mesh(new THREE.OctahedronGeometry(0.16 + Math.random() * 0.22), materialPBR(cor, 0.78, 0.64, 0.22));
    const a = (i / 14) * Math.PI * 2;
    fragmento.position.set(Math.cos(a) * (3 + Math.random()), Math.sin(a * 1.7) * 2.4, -8 + Math.sin(a) * 2.2);
    grupo.add(fragmento);
    pulsos.push(fragmento);
  }
  pulsos.push(casca, anel);
  return { pulsos, nucleo, casca };
}

function construirAnomaliaTemporal(grupo, cor) {
  const centro = new THREE.Vector3(0, -0.25, -8);
  const aneisTempo = [];
  const cores = [cor, new THREE.Color(0x34dbe5), new THREE.Color(0xf5a53b)];

  [1.6, 2.45, 3.3].forEach((raio, idx) => {
    const anel = new THREE.Mesh(
      new THREE.TorusGeometry(raio, 0.042 - idx * 0.006, 12, 72),
      new THREE.MeshBasicMaterial({
        color: cores[idx],
        transparent: true,
        opacity: 0.82 - idx * 0.14,
        blending: THREE.AdditiveBlending,
      })
    );
    anel.position.copy(centro);
    anel.rotation.set(0.35 * idx, 0.5 * idx, 0);
    grupo.add(anel);
    aneisTempo.push(anel);
  });

  // Ponteiros cronológicos
  const ponteiroGrupo = new THREE.Group();
  ponteiroGrupo.position.copy(centro);
  const ponteiroLongo = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 2.6, 0.06),
    new THREE.MeshBasicMaterial({ color: 0x34dbe5, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
  );
  ponteiroLongo.position.y = 1.1;
  const ponteiroCurto = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 1.5, 0.09),
    new THREE.MeshBasicMaterial({ color: 0xf5a53b, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending })
  );
  ponteiroCurto.position.y = 0.65;
  ponteiroCurto.rotation.z = -1.2;
  ponteiroGrupo.add(ponteiroLongo, ponteiroCurto);
  grupo.add(ponteiroGrupo);

  // Marcadores de horas flutuantes
  const marcadores = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, i % 3 === 0 ? 0.38 : 0.18, 0.08),
      materialPBR(i % 3 === 0 ? 0x34dbe5 : cor, 0.9, 0.7, 0.2)
    );
    m.position.set(Math.cos(a) * 2.95, centro.y + Math.sin(a) * 2.95, centro.z);
    m.rotation.z = a + Math.PI / 2;
    grupo.add(m);
    marcadores.push(m);
  }

  const nucleo = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.72, 1),
    new THREE.MeshStandardMaterial({ color: 0x060a10, emissive: cor, emissiveIntensity: 2.1, metalness: 0.3, roughness: 0.16 })
  );
  nucleo.position.copy(centro);
  grupo.add(nucleo);

  return { aneisTempo, ponteiroGrupo, marcadores, nucleo };
}

function construirAnomaliaGravidade(grupo, cor) {
  const centro = new THREE.Vector3(0, -0.3, -8);

  // Horizonte de eventos escuro
  const buraco = new THREE.Mesh(
    new THREE.SphereGeometry(1.38, 32, 32),
    new THREE.MeshStandardMaterial({ color: 0x020305, emissive: 0x04060a, roughness: 0.08, metalness: 0.95 })
  );
  buraco.position.copy(centro);
  grupo.add(buraco);

  // Anel de fótons (lente gravitacional)
  const lente = new THREE.Mesh(
    new THREE.TorusGeometry(1.56, 0.08, 16, 72),
    new THREE.MeshBasicMaterial({ color: 0xf5a53b, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending })
  );
  lente.position.copy(centro);
  grupo.add(lente);

  // Disco de acreção em camadas
  const discoGrupo = new THREE.Group();
  discoGrupo.position.copy(centro);
  discoGrupo.rotation.set(1.24, 0.22, -0.18);
  [2.1, 2.75, 3.45, 4.1].forEach((r, idx) => {
    const faixa = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.14 - idx * 0.02, 10, 80),
      new THREE.MeshBasicMaterial({
        color: idx % 2 === 0 ? cor : 0x34dbe5,
        transparent: true,
        opacity: 0.65 - idx * 0.12,
        blending: THREE.AdditiveBlending,
      })
    );
    discoGrupo.add(faixa);
  });
  grupo.add(discoGrupo);

  // Detritos em queda espiral
  const detritos = [];
  for (let i = 0; i < 20; i++) {
    const raio = 2.1 + Math.random() * 2.8;
    const angulo = Math.random() * Math.PI * 2;
    const mesh = new THREE.Mesh(
      new THREE.TetrahedronGeometry(0.11 + Math.random() * 0.16),
      materialPBR(i % 3 === 0 ? 0xf5a53b : cor, 0.85, 0.72, 0.28)
    );
    grupo.add(mesh);
    detritos.push({ mesh, raio, angulo, vel: 0.45 + Math.random() * 0.75, altura: (Math.random() - 0.5) * 1.6 });
  }

  return { buraco, lente, discoGrupo, detritos, centro };
}

function construirAnomaliaCristal(grupo, cor) {
  const centro = new THREE.Vector3(0, -0.5, -8);
  const pilares = [];

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const raio = i % 2 === 0 ? 3.2 : 4.6;
    const altura = 2.0 + (i % 4) * 1.05;
    const mat = new THREE.MeshStandardMaterial({
      color: 0x0b1620,
      emissive: i % 2 === 0 ? cor : new THREE.Color(0x34dbe5),
      emissiveIntensity: 0.85,
      metalness: 0.82,
      roughness: 0.12,
      transparent: true,
      opacity: 0.86,
    });
    const pilar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, altura, 6), mat);
    pilar.position.set(Math.cos(a) * raio, -3.7 + altura / 2, centro.z + Math.sin(a) * raio * 0.72);
    pilar.rotation.z = Math.cos(a) * 0.08;
    pilar.castShadow = true;
    grupo.add(pilar);
    pilares.push({ mesh: pilar, mat, baseY: pilar.position.y, fase: i * 0.55 });
  }

  // Prisma central levitando
  const prisma = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.35, 0),
    new THREE.MeshStandardMaterial({
      color: 0x0e1d26,
      emissive: 0x34dbe5,
      emissiveIntensity: 1.5,
      metalness: 0.85,
      roughness: 0.08,
      transparent: true,
      opacity: 0.9,
    })
  );
  prisma.position.set(0, 0.1, -8);
  grupo.add(prisma);

  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.03, 10, 64),
    new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending })
  );
  aura.position.copy(prisma.position);
  aura.rotation.x = Math.PI / 2;
  grupo.add(aura);

  return { pilares, prisma, aura };
}

export default function Ambiente3D({
  realidade,
  cor,
  estabilidade = 60,
  clima = "calmo",
  imersivo = false,
  saindo = false,
  onInteracao = null,
}) {
  const mountRef = useRef(null);
  const climaRef = useRef(clima);
  const imersivoRef = useRef(imersivo);
  const saindoRef = useRef(saindo);
  const onInteracaoRef = useRef(onInteracao);
  const cameraGoalRef = useRef(null);
  const tempoInvertidoRef = useRef(false);
  const shockwaveRef = useRef(0);

  useEffect(() => {
    climaRef.current = clima;
  }, [clima]);

  useEffect(() => {
    onInteracaoRef.current = onInteracao;
  }, [onInteracao]);

  useEffect(() => {
    imersivoRef.current = imersivo;
    if (saindoRef.current) return;
    if (imersivo) {
      cameraGoalRef.current = {
        pos: new THREE.Vector3(0, 0.45, 3.6),
        target: new THREE.Vector3(0, -0.3, -8),
        fov: 38,
        speed: 0.065,
      };
      Som.transicaoAnomalia("mergulhar");
    } else {
      cameraGoalRef.current = {
        pos: new THREE.Vector3(0, 1.2, 13.5),
        target: new THREE.Vector3(0, -0.7, -7),
        fov: 42,
        speed: 0.06,
      };
      Som.transicaoAnomalia("sair");
    }
  }, [imersivo]);

  useEffect(() => {
    saindoRef.current = saindo;
    if (saindo) {
      cameraGoalRef.current = {
        pos: new THREE.Vector3(0, 2.6, 22.5),
        target: new THREE.Vector3(0, -0.4, -7),
        fov: 54,
        speed: 0.14,
      };
      Som.transicaoAnomalia("sair");
    }
  }, [saindo]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const width = mount.clientWidth || 1;
    const height = mount.clientHeight || 340;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    const tipo = tipoDeMundo(realidade);
    const corBase = corSegura(cor);
    tempoInvertidoRef.current = false;
    shockwaveRef.current = 0;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05080b);
    const fog = new THREE.FogExp2(0x05080b, 0.038);
    scene.fog = fog;

    // Posição inicial de entrada suave (dolly-in cinematográfico)
    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 110);
    camera.position.set(3.8, 3.6, 21.5);
    cameraGoalRef.current = {
      pos: new THREE.Vector3(0, 1.2, 13.5),
      target: new THREE.Vector3(0, -0.7, -7),
      fov: 42,
      speed: 0.052,
    };
    Som.transicaoAnomalia("entrar");

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      return undefined;
    }

    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 4.2;
    controls.maxDistance = 24;
    controls.maxPolarAngle = Math.PI * 0.65;
    controls.target.set(0, -0.7, -7);

    const onControlsStart = () => {
      cameraGoalRef.current = null;
    };
    controls.addEventListener("start", onControlsStart);

    scene.add(new THREE.HemisphereLight(corBase, 0x030406, 0.74));
    const luzPrincipal = new THREE.PointLight(corBase, 9, 32, 1.6);
    luzPrincipal.position.set(-4, 6, 4);
    luzPrincipal.castShadow = true;
    luzPrincipal.shadow.mapSize.set(512, 512);
    scene.add(luzPrincipal);

    const luzRecorte = new THREE.PointLight(0x5ad4e0, 4.4, 26, 1.8);
    luzRecorte.position.set(6, -1, -8);
    scene.add(luzRecorte);

    const luzRelampago = new THREE.PointLight(0x9beeff, 0, 40, 1.2);
    luzRelampago.position.set(0, 9, -6);
    scene.add(luzRelampago);

    const texturaParticula = criarTexturaRadial();
    adicionarChao(scene, corBase);
    const estrelas = adicionarEstrelas(scene, texturaParticula, tipo.startsWith("anomalia") ? 420 : 280);

    const grupo = new THREE.Group();
    scene.add(grupo);

    let elementos = {};
    if (tipo === "cidade") elementos = construirCidade(grupo, corBase);
    else if (tipo === "oceano") elementos = construirOceano(grupo, corBase, texturaParticula);
    else if (tipo === "estacao") elementos = construirEstacao(grupo, corBase);
    else if (tipo === "anomalia_temporal") elementos = construirAnomaliaTemporal(grupo, corBase);
    else if (tipo === "anomalia_gravidade") elementos = construirAnomaliaGravidade(grupo, corBase);
    else if (tipo === "anomalia_cristal") elementos = construirAnomaliaCristal(grupo, corBase);
    else elementos = construirAnomalia(grupo, corBase);

    // ---- Sistema de partículas interativas (respondem ao cursor e clique) ----
    const interCount = 300;
    const interPos = new Float32Array(interCount * 3);
    const interBase = new Float32Array(interCount * 3);
    const interVel = new Float32Array(interCount * 3);
    const interColors = new Float32Array(interCount * 3);
    const corSecundaria = new THREE.Color(0x34dbe5);

    for (let i = 0; i < interCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.8 + Math.random() * 7.5;
      const bx = Math.cos(a) * r;
      const by = (Math.random() - 0.5) * 6.4;
      const bz = -8 + Math.sin(a) * r * 0.65;
      interPos[i * 3] = bx;
      interPos[i * 3 + 1] = by;
      interPos[i * 3 + 2] = bz;
      interBase[i * 3] = bx;
      interBase[i * 3 + 1] = by;
      interBase[i * 3 + 2] = bz;
      const mix = corBase.clone().lerp(corSecundaria, Math.random() * 0.65);
      interColors[i * 3] = mix.r;
      interColors[i * 3 + 1] = mix.g;
      interColors[i * 3 + 2] = mix.b;
    }
    const interGeo = new THREE.BufferGeometry();
    interGeo.setAttribute("position", new THREE.BufferAttribute(interPos, 3));
    interGeo.setAttribute("color", new THREE.BufferAttribute(interColors, 3));
    const interMat = new THREE.PointsMaterial({
      size: 0.16,
      map: texturaParticula,
      vertexColors: true,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const interParticles = new THREE.Points(interGeo, interMat);
    scene.add(interParticles);

    // ---- Sistema de clima dinâmico (chuva/faíscas/neblina/aurora) ----
    const climaCount = 260;
    const climaPos = new Float32Array(climaCount * 3);
    const climaVel = new Float32Array(climaCount);
    for (let i = 0; i < climaCount; i++) {
      climaPos[i * 3] = (Math.random() - 0.5) * 26;
      climaPos[i * 3 + 1] = -3.6 + Math.random() * 12;
      climaPos[i * 3 + 2] = -16 + Math.random() * 18;
      climaVel[i] = 0.6 + Math.random() * 1.1;
    }
    const climaGeo = new THREE.BufferGeometry();
    climaGeo.setAttribute("position", new THREE.BufferAttribute(climaPos, 3));
    const climaMat = new THREE.PointsMaterial({
      color: corBase,
      size: 0.14,
      map: texturaParticula,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const climaParticles = new THREE.Points(climaGeo, climaMat);
    scene.add(climaParticles);

    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      tipo.startsWith("anomalia") ? 1.25 : 0.9,
      0.7,
      0.42
    );
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    // Interação de ponteiro com o campo 3D
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const planoInteracao = new THREE.Plane(new THREE.Vector3(0, 0, 1), 8);
    const cursor3D = new THREE.Vector3(0, 0, -8);
    let cursorAtivo = false;
    let downX = 0;
    let downY = 0;

    const atualizarCursor = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      raycaster.ray.intersectPlane(planoInteracao, cursor3D);
    };

    const onPointerMove = (event) => {
      cursorAtivo = true;
      atualizarCursor(event);
    };
    const onPointerLeave = () => {
      cursorAtivo = false;
    };
    const onPointerDown = (event) => {
      downX = event.clientX;
      downY = event.clientY;
    };
    const onClick = (event) => {
      if (Math.hypot(event.clientX - downX, event.clientY - downY) > 6) return;
      atualizarCursor(event);
      shockwaveRef.current = 1.0;
      if (tipo === "anomalia_temporal") {
        tempoInvertidoRef.current = !tempoInvertidoRef.current;
      }
      Som.pulsoAnomalia(tipo, tempoInvertidoRef.current);
      onInteracaoRef.current?.({
        tipo,
        tempoInvertido: tempoInvertidoRef.current,
      });
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("click", onClick);

    let raf;
    let tempo = 0;
    let tempoRelogio = 0;
    let proximoRelampago = 3.5;

    const movimento = () => {
      tempo += 0.016;
      const direcaoTempo = tempoInvertidoRef.current ? -1 : 1;
      tempoRelogio += 0.016 * direcaoTempo;
      const onda = shockwaveRef.current;
      shockwaveRef.current = Math.max(0, onda - 0.022);

      // Transição suave de câmera (entrada, mergulho na anomalia ou saída)
      if (cameraGoalRef.current) {
        const g = cameraGoalRef.current;
        camera.position.lerp(g.pos, g.speed);
        controls.target.lerp(g.target, g.speed + 0.01);
        if (Math.abs(camera.fov - g.fov) > 0.05) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, g.fov, g.speed);
          camera.updateProjectionMatrix();
        }
        if (
          camera.position.distanceTo(g.pos) < 0.06 &&
          controls.target.distanceTo(g.target) < 0.05 &&
          Math.abs(camera.fov - g.fov) < 0.1
        ) {
          cameraGoalRef.current = null;
        }
      }

      // Clima dinâmico
      const climaAtual = climaRef.current || "calmo";
      const fogAlvo =
        climaAtual === "neblina"
          ? 0.068
          : climaAtual === "tempestade"
          ? 0.05
          : climaAtual === "pulso"
          ? 0.03
          : 0.036;
      fog.density = THREE.MathUtils.lerp(fog.density, fogAlvo, 0.04);

      const bloomAlvo =
        (tipo.startsWith("anomalia") ? 1.18 : 0.88) +
        (imersivoRef.current ? 0.25 : 0) +
        (climaAtual === "pulso" ? 0.3 : 0) +
        onda * 0.55;
      bloom.strength = THREE.MathUtils.lerp(bloom.strength, bloomAlvo, 0.08);

      // Relâmpagos na tempestade
      if (climaAtual === "tempestade") {
        proximoRelampago -= 0.016;
        if (proximoRelampago <= 0) {
          luzRelampago.intensity = 18;
          proximoRelampago = 3.2 + Math.random() * 4.8;
        }
      }
      luzRelampago.intensity = THREE.MathUtils.lerp(luzRelampago.intensity, 0, 0.14);

      // Atualiza partículas climáticas
      const cAttr = climaGeo.getAttribute("position");
      const sobe = tipo === "oceano" || climaAtual === "pulso";
      const velMult =
        climaAtual === "tempestade" ? 0.22 : climaAtual === "pulso" ? 0.075 : climaAtual === "neblina" ? 0.02 : 0.035;
      climaMat.opacity =
        climaAtual === "neblina" ? 0.34 : climaAtual === "tempestade" ? 0.72 : climaAtual === "pulso" ? 0.78 : 0.32;
      climaMat.size = climaAtual === "neblina" ? 0.52 : climaAtual === "tempestade" ? 0.11 : 0.16;
      if (climaAtual === "pulso") {
        climaMat.color.lerp(corSecundaria, 0.04);
      } else {
        climaMat.color.lerp(corBase, 0.04);
      }

      for (let i = 0; i < climaCount; i++) {
        let cx = cAttr.getX(i);
        let cy = cAttr.getY(i);
        let cz = cAttr.getZ(i);
        if (climaAtual === "pulso") {
          const ang = Math.atan2(cz + 8, cx) + 0.012 * climaVel[i];
          const rad = Math.hypot(cx, cz + 8);
          cx = Math.cos(ang) * rad;
          cz = -8 + Math.sin(ang) * rad;
          cy += velMult * climaVel[i];
        } else {
          cy += (sobe ? 1 : -1) * velMult * climaVel[i];
          cx += (climaAtual === "tempestade" ? -0.05 : Math.sin(tempo + i) * 0.008) * climaVel[i];
        }
        if (cy < -3.8) cy = 8.4;
        if (cy > 8.6) cy = -3.7;
        if (cx < -13) cx = 13;
        if (cx > 13) cx = -13;
        cAttr.setXYZ(i, cx, cy, cz);
      }
      cAttr.needsUpdate = true;

      // Atualiza partículas interativas (resposta ao cursor e ondas de choque)
      const iAttr = interGeo.getAttribute("position");
      for (let i = 0; i < interCount; i++) {
        const i3 = i * 3;
        let px = interPos[i3];
        let py = interPos[i3 + 1];
        let pz = interPos[i3 + 2];

        const bx = interBase[i3] + Math.sin(tempo * 0.65 + i) * 0.32;
        const by = interBase[i3 + 1] + Math.cos(tempo * 0.55 + i) * 0.28;
        const bz = interBase[i3 + 2] + Math.sin(tempo * 0.45 + i * 0.7) * 0.24;

        let vx = interVel[i3];
        let vy = interVel[i3 + 1];
        let vz = interVel[i3 + 2];

        // Retorno suave para órbita base
        vx += (bx - px) * 0.014;
        vy += (by - py) * 0.014;
        vz += (bz - pz) * 0.014;

        if (cursorAtivo) {
          const dx = px - cursor3D.x;
          const dy = py - cursor3D.y;
          const dz = pz - cursor3D.z;
          const dist = Math.hypot(dx, dy, dz) + 0.001;
          if (dist < 4.4) {
            const forca = (1 - dist / 4.4) * 0.095;
            if (tipo === "anomalia_gravidade") {
              // Atração espiral
              vx -= (dx / dist) * forca * 1.15 - (dy / dist) * forca * 0.65;
              vy -= (dy / dist) * forca * 1.15 + (dx / dist) * forca * 0.65;
              vz -= (dz / dist) * forca * 0.6;
            } else if (tipo === "anomalia_temporal") {
              // Desaceleração temporal local
              vx *= 0.65;
              vy *= 0.65;
              vz *= 0.65;
            } else if (tipo === "anomalia_cristal") {
              // Elevação ressonante
              vy += forca * 0.9;
              vx += (dx / dist) * forca * 0.25;
            } else {
              // Repulsão magnética
              vx += (dx / dist) * forca;
              vy += (dy / dist) * forca;
              vz += (dz / dist) * forca * 0.4;
            }
          }
        }

        if (onda > 0.05) {
          const dx = px - cursor3D.x;
          const dy = py - cursor3D.y;
          const dz = pz - cursor3D.z;
          const dist = Math.hypot(dx, dy, dz) + 0.05;
          const impulso = (onda * 0.35) / Math.max(dist * 0.6, 0.7);
          const sinal = tipo === "anomalia_gravidade" ? -0.9 : 1;
          vx += (dx / dist) * impulso * sinal;
          vy += (dy / dist) * impulso * sinal;
          vz += (dz / dist) * impulso * 0.35 * sinal;
        }

        vx *= 0.89;
        vy *= 0.89;
        vz *= 0.89;
        px += vx;
        py += vy;
        pz += vz;

        interVel[i3] = vx;
        interVel[i3 + 1] = vy;
        interVel[i3 + 2] = vz;
        interPos[i3] = px;
        interPos[i3 + 1] = py;
        interPos[i3 + 2] = pz;
        iAttr.setXYZ(i, px, py, pz);
      }
      iAttr.needsUpdate = true;

      // Animação específica de cada bioma/anomalia
      estrelas.rotation.y = Math.sin(tempo * 0.08) * 0.025;
      grupo.rotation.y = Math.sin(tempo * 0.16) * 0.032;
      grupo.position.y = Math.sin(tempo * 0.7) * 0.05;

      elementos.pulsos?.forEach((objeto, index) => {
        objeto.rotation.z += 0.002 + index * 0.00015 + onda * 0.02;
        objeto.scale.setScalar(1 + Math.sin(tempo * 0.9 + index) * 0.015 + onda * 0.08);
      });

      if (elementos.nucleo && elementos.casca) {
        elementos.nucleo.rotation.x += 0.003 + onda * 0.03;
        elementos.nucleo.rotation.y += 0.005 + onda * 0.04;
        elementos.casca.rotation.x -= 0.002;
        elementos.casca.rotation.y += 0.004;
      }

      if (tipo === "oceano" && elementos.bolhas) {
        elementos.bolhas.position.y = -1.4 + Math.sin(tempo * 0.8) * 0.22;
      }

      if (tipo === "anomalia_temporal" && elementos.aneisTempo) {
        elementos.aneisTempo.forEach((anel, idx) => {
          const dir = idx % 2 === 0 ? direcaoTempo : -direcaoTempo;
          anel.rotation.z += (0.005 + idx * 0.003 + onda * 0.035) * dir;
          anel.rotation.y += 0.0025 * dir;
        });
        if (elementos.ponteiroGrupo) {
          elementos.ponteiroGrupo.rotation.z = -tempoRelogio * 0.72;
        }
        if (elementos.nucleo) {
          elementos.nucleo.rotation.y += 0.012 * direcaoTempo;
          elementos.nucleo.scale.setScalar(1 + Math.sin(tempo * 2.5) * 0.06 + onda * 0.28);
        }
      }

      if (tipo === "anomalia_gravidade" && elementos.discoGrupo) {
        elementos.discoGrupo.rotation.z += 0.009 + onda * 0.04;
        if (elementos.lente) {
          elementos.lente.quaternion.copy(camera.quaternion);
          elementos.lente.scale.setScalar(1 + Math.sin(tempo * 2.2) * 0.025 + onda * 0.16);
        }
        elementos.detritos?.forEach((d) => {
          d.angulo += (0.012 + onda * 0.045) * d.vel;
          const rAtual = Math.max(1.65, d.raio - onda * 0.9);
          d.mesh.position.set(
            elementos.centro.x + Math.cos(d.angulo) * rAtual,
            elementos.centro.y + d.altura * 0.45 + Math.sin(d.angulo * 2) * 0.25,
            elementos.centro.z + Math.sin(d.angulo) * rAtual * 0.75
          );
          d.mesh.rotation.x += 0.02;
          d.mesh.rotation.y += 0.025;
        });
      }

      if (tipo === "anomalia_cristal" && elementos.pilares) {
        elementos.pilares.forEach((p) => {
          const ressonancia = Math.sin(tempo * 1.8 + p.fase) * 0.5 + 0.5;
          p.mat.emissiveIntensity = 0.55 + ressonancia * 0.9 + onda * 2.4;
          p.mesh.position.y = p.baseY + Math.sin(tempo * 1.1 + p.fase) * 0.08 + onda * 0.18;
        });
        if (elementos.prisma) {
          elementos.prisma.rotation.y += 0.008 + onda * 0.05;
          elementos.prisma.position.y = 0.1 + Math.sin(tempo * 1.4) * 0.16;
        }
        if (elementos.aura) {
          elementos.aura.rotation.z -= 0.006;
          elementos.aura.scale.setScalar(1 + onda * 0.35);
        }
      }

      luzPrincipal.intensity = 7.6 + Math.sin(tempo * 1.3) * (0.6 + (100 - estabilidade) / 160) + onda * 3.2;
      controls.update();
      composer.render();
      raf = requestAnimationFrame(movimento);
    };
    movimento();

    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 340;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
      bloom.setSize(w, h);
    };
    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      controls.removeEventListener("start", onControlsStart);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("click", onClick);
      controls.dispose();
      composer.dispose();
      texturaParticula.dispose();
      scene.traverse((objeto) => {
        const malha = /** @type {THREE.Mesh} */ (objeto);
        if (malha.geometry) malha.geometry.dispose();
        if (malha.material) {
          const materiais = Array.isArray(malha.material) ? malha.material : [malha.material];
          materiais.forEach((material) => {
            const materialComMapa = /** @type {any} */ (material);
            materialComMapa.map?.dispose?.();
            material.dispose();
          });
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, [realidade?.id, realidade?.atmosfera, realidade?.nome, realidade?.divergencia, realidade?.subtitulo, cor, estabilidade]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 cursor-crosshair"
      aria-label={`Ambiente 3D: ${realidade?.nome || "realidade"}`}
    />
  );
}
