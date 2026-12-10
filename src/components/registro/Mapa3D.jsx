import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { Som } from "@/lib/som";
import { ESTADOS_FASE } from "@/lib/progressoMapa";

function posicaoNo(no, maxDepth) {
  return new THREE.Vector3(
    (no.d - maxDepth / 2) * 5.8,
    1.35 - no.idx * 2.35,
    Math.sin(no.d * 1.7 + no.idx * 1.3) * 1.95
  );
}

function curvaEntre(a, b) {
  const meioX = (a.x + b.x) / 2;
  const meioZ = (a.z + b.z) / 2;
  return new THREE.CatmullRomCurve3([
    a.clone(),
    new THREE.Vector3(meioX, a.y + 0.12, meioZ + 0.85),
    new THREE.Vector3(meioX, b.y - 0.12, meioZ - 0.85),
    b.clone(),
  ]);
}

function corSegura(cor, fallback = 0xc99a5b) {
  try {
    return new THREE.Color(cor || fallback);
  } catch {
    return new THREE.Color(fallback);
  }
}

function criarTexturaParticula(suave = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    if (suave) {
      grad.addColorStop(0, "rgba(255, 255, 255, 0.85)");
      grad.addColorStop(0.35, "rgba(210, 240, 255, 0.35)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    } else {
      grad.addColorStop(0, "rgba(255, 255, 255, 1)");
      grad.addColorStop(0.28, "rgba(235, 250, 255, 0.72)");
      grad.addColorStop(0.7, "rgba(180, 230, 255, 0.14)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function corEstadoNo(no) {
  const estado = no.estado || "descoberta";
  if (estado === "bloqueada") return new THREE.Color(0x566272);
  if (estado === "instavel") return new THREE.Color(0xe06c55);
  if (estado === "concluida") {
    return corSegura(no.r.cor, 0x34dbe5).lerp(new THREE.Color(0x34dbe5), 0.45);
  }
  return corSegura(no.r.cor, ESTADOS_FASE[estado]?.hex || 0xc99a5b);
}

function calcularEnquadramento(pontos, camera, controls) {
  if (!pontos.length) {
    return {
      target: new THREE.Vector3(0, 0, 0),
      position: new THREE.Vector3(0, 1.5, 17.5),
    };
  }
  const box = new THREE.Box3();
  pontos.forEach((p) => box.expandByPoint(p));
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);

  const radius = Math.max(size.length() * 0.5, 2.2);
  const fovRad = THREE.MathUtils.degToRad(camera.fov);
  const dist = THREE.MathUtils.clamp(
    (radius / Math.sin(fovRad / 2)) * 1.15,
    controls.minDistance + 1.4,
    controls.maxDistance - 2.5
  );

  const offset = new THREE.Vector3(
    Math.min(Math.max(size.x * 0.12, -2.2), 2.2),
    Math.min(Math.max(radius * 0.24, 1.1), 4.2),
    dist
  );

  return {
    target: center,
    position: center.clone().add(offset),
  };
}

export default function Mapa3D({
  nos,
  arestas,
  maxDepth,
  rota,
  ativoId,
  mostrarLabels = true,
  cameraComando = null,
  onSelecionar,
  onAbrir,
  onFallback2D,
  onRegistrarCaptura,
}) {
  const mountRef = useRef(null);
  const labelsContainerRef = useRef(null);
  const labelElementsRef = useRef(new Map());
  const selecionarRef = useRef(onSelecionar);
  const abrirRef = useRef(onAbrir);
  const fallbackRef = useRef(onFallback2D);
  const capturaRegRef = useRef(onRegistrarCaptura);

  const rotaRef = useRef(rota);
  const ativoIdRef = useRef(ativoId);
  const mostrarLabelsRef = useRef(mostrarLabels);
  const cameraGoalRef = useRef(null);
  const sceneApiRef = useRef(null);

  const [webglIndisponivel, setWebglIndisponivel] = useState(false);

  useEffect(() => {
    selecionarRef.current = onSelecionar;
  }, [onSelecionar]);

  useEffect(() => {
    abrirRef.current = onAbrir;
  }, [onAbrir]);

  useEffect(() => {
    fallbackRef.current = onFallback2D;
  }, [onFallback2D]);

  useEffect(() => {
    capturaRegRef.current = onRegistrarCaptura;
  }, [onRegistrarCaptura]);

  useEffect(() => {
    rotaRef.current = rota;
    ativoIdRef.current = ativoId;
    mostrarLabelsRef.current = mostrarLabels;
    sceneApiRef.current?.atualizarDestaques?.();
  }, [rota, ativoId, mostrarLabels]);

  useEffect(() => {
    if (!cameraComando || !sceneApiRef.current) return;
    if (cameraComando.tipo === "geral") {
      sceneApiRef.current.enquadrarGeral();
    } else if (cameraComando.tipo === "enquadrar") {
      sceneApiRef.current.enquadrarRota();
    }
  }, [cameraComando]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !nos.length) return undefined;

    const width = mount.clientWidth || 1;
    const height = mount.clientHeight || 520;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setWebglIndisponivel(true);
      fallbackRef.current?.();
      return undefined;
    }

    setWebglIndisponivel(false);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05080d);
    scene.fog = new THREE.FogExp2(0x05080d, 0.036);

    const camera = new THREE.PerspectiveCamera(43, width / height, 0.1, 120);
    camera.position.set(0, 1.8, 17.5);

    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 6.2;
    controls.maxDistance = 34;
    controls.maxPolarAngle = Math.PI * 0.78;
    controls.target.set(0, 0, 0);

    scene.add(new THREE.HemisphereLight(0x528099, 0x06070a, 1.15));
    const luzPrincipal = new THREE.PointLight(0x00e1ff, 9, 34, 1.8);
    luzPrincipal.position.set(-7, 6, 8);
    scene.add(luzPrincipal);
    const luzAmbar = new THREE.PointLight(0xf5a53b, 7.5, 30, 1.8);
    luzAmbar.position.set(9, -3, 4);
    scene.add(luzAmbar);
    const luzFoco = new THREE.PointLight(0x34dbe5, 4.5, 16, 2);
    luzFoco.position.set(0, 1.2, 2);
    scene.add(luzFoco);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(44, 28),
      new THREE.MeshStandardMaterial({
        color: 0x080d12,
        roughness: 0.86,
        metalness: 0.42,
        transparent: true,
        opacity: 0.9,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -5.2;
    scene.add(floor);

    const grid = new THREE.GridHelper(40, 40, 0x164451, 0x0b222d);
    grid.position.y = -5.14;
    if (!Array.isArray(grid.material)) {
      grid.material.transparent = true;
      grid.material.opacity = 0.36;
    }
    scene.add(grid);

    const texturaNitida = criarTexturaParticula(false);
    const texturaBokeh = criarTexturaParticula(true);

    // Camada 1: estrelas nítidas de médio alcance
    const starCount = 260;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 42;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 20;
      starPositions[i * 3 + 2] = -4 - Math.random() * 18;
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(
      starGeometry,
      new THREE.PointsMaterial({
        color: 0x9cd4df,
        size: 0.085,
        map: texturaNitida,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    scene.add(stars);

    // Camada 2: bokeh distante para profundidade de campo controlada
    const bokehCount = 95;
    const bokehPositions = new Float32Array(bokehCount * 3);
    const bokehColors = new Float32Array(bokehCount * 3);
    const corCiano = new THREE.Color(0x289bb0);
    const corAmbar = new THREE.Color(0xc98b42);
    for (let i = 0; i < bokehCount; i++) {
      bokehPositions[i * 3] = (Math.random() - 0.5) * 52;
      bokehPositions[i * 3 + 1] = (Math.random() - 0.5) * 24;
      bokehPositions[i * 3 + 2] = -14 - Math.random() * 24;
      const mix = Math.random() > 0.42 ? corCiano : corAmbar;
      bokehColors[i * 3] = mix.r;
      bokehColors[i * 3 + 1] = mix.g;
      bokehColors[i * 3 + 2] = mix.b;
    }
    const bokehGeometry = new THREE.BufferGeometry();
    bokehGeometry.setAttribute("position", new THREE.BufferAttribute(bokehPositions, 3));
    bokehGeometry.setAttribute("color", new THREE.BufferAttribute(bokehColors, 3));
    const bokehField = new THREE.Points(
      bokehGeometry,
      new THREE.PointsMaterial({
        size: 0.75,
        map: texturaBokeh,
        vertexColors: true,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    scene.add(bokehField);

    const positions = new Map(nos.map((no) => [no.r.id, posicaoNo(no, maxDepth)]));
    const curves = [];
    const nodes = [];
    const nodesById = new Map();

    // Conexões encadeadas
    arestas.forEach((edge) => {
      const from = positions.get(edge.de.r.id);
      const to = positions.get(edge.para.r.id);
      if (!from || !to) return;

      const curve = curvaEntre(from, to);
      const estado = edge.estado || "ativa";
      const bloqueada = estado === "bloqueada";
      const recem = estado === "recem_desbloqueada";
      const instavel = estado === "instavel";

      const baseColor = bloqueada
        ? 0x45505e
        : recem
        ? 0x62f4ff
        : instavel
        ? 0xe06c55
        : estado === "desbloqueada"
        ? 0x34dbe5
        : 0x4ca9ba;

      const tubeMat = new THREE.MeshBasicMaterial({
        color: baseColor,
        transparent: true,
        opacity: bloqueada ? 0.24 : recem ? 0.92 : 0.62,
        blending: bloqueada ? THREE.NormalBlending : THREE.AdditiveBlending,
      });

      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 32, bloqueada ? 0.015 : recem ? 0.044 : 0.028, 6, false),
        tubeMat
      );
      scene.add(tube);

      let pulse = null;
      let pulseSecundario = null;
      let lockRing = null;
      let unlockWave = null;

      if (bloqueada) {
        const meio = curve.getPointAt(0.5);
        const tangente = curve.getTangentAt(0.5);
        lockRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.24, 0.024, 8, 24),
          new THREE.MeshBasicMaterial({ color: 0x8b6a4e, transparent: true, opacity: 0.55 })
        );
        lockRing.position.copy(meio);
        lockRing.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangente.normalize());
        scene.add(lockRing);
      } else {
        pulse = new THREE.Mesh(
          new THREE.SphereGeometry(recem ? 0.125 : 0.088, 12, 12),
          new THREE.MeshBasicMaterial({
            color: recem ? 0xaafaff : instavel ? 0xf59e56 : 0x7ef2ff,
            transparent: true,
            opacity: 0.92,
            blending: THREE.AdditiveBlending,
          })
        );
        scene.add(pulse);

        if (recem) {
          pulseSecundario = new THREE.Mesh(
            new THREE.SphereGeometry(0.095, 10, 10),
            new THREE.MeshBasicMaterial({
              color: 0xf5a53b,
              transparent: true,
              opacity: 0.88,
              blending: THREE.AdditiveBlending,
            })
          );
          scene.add(pulseSecundario);

          unlockWave = new THREE.Mesh(
            new THREE.TorusGeometry(0.28, 0.026, 10, 32),
            new THREE.MeshBasicMaterial({
              color: 0x34dbe5,
              transparent: true,
              opacity: 0.85,
              blending: THREE.AdditiveBlending,
            })
          );
          scene.add(unlockWave);
        }
      }

      curves.push({
        key: `${edge.de.r.id}:${edge.para.r.id}`,
        deId: edge.de.r.id,
        paraId: edge.para.r.id,
        estado,
        bloqueada,
        recem,
        instavel,
        baseColor,
        curve,
        tube,
        tubeMat,
        pulse,
        pulseSecundario,
        lockRing,
        unlockWave,
        inRoute: true,
      });
    });

    // Nós 3D por estado de fase
    nos.forEach((no) => {
      const pos = positions.get(no.r.id);
      const estado = no.estado || "descoberta";
      const estabilidade = Math.max(0, Math.min(100, Number(no.r.estabilidade) || 50));
      const color = corEstadoNo(no);
      const bloqueada = estado === "bloqueada";
      const concluida = estado === "concluida";
      const instavel = estado === "instavel";

      const group = new THREE.Group();
      group.position.copy(pos);
      group.userData.id = no.r.id;
      group.userData.bloqueada = bloqueada;

      const raioBase = bloqueada ? 0.28 : 0.24 + estabilidade / 360;
      const sphereMat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: bloqueada ? 0.08 : concluida ? 0.95 : instavel ? 0.72 : 0.56,
        roughness: bloqueada ? 0.72 : 0.22,
        metalness: bloqueada ? 0.85 : 0.54,
        transparent: true,
        opacity: bloqueada ? 0.75 : 1,
      });
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(raioBase, 24, 24), sphereMat);

      const ringMat = new THREE.MeshBasicMaterial({
        color: concluida ? 0x34dbe5 : color,
        transparent: true,
        opacity: bloqueada ? 0.28 : concluida ? 0.86 : 0.65,
        blending: bloqueada ? THREE.NormalBlending : THREE.AdditiveBlending,
      });
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.62 + estabilidade / 250, concluida ? 0.026 : 0.02, 10, 44),
        ringMat
      );
      ring.rotation.x = Math.PI / 2;
      group.add(sphere, ring);

      let extraRing = null;
      let cage = null;
      let favBeacon = null;

      if (concluida) {
        extraRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.84 + estabilidade / 270, 0.015, 8, 44),
          new THREE.MeshBasicMaterial({
            color: 0xf5a53b,
            transparent: true,
            opacity: 0.65,
            blending: THREE.AdditiveBlending,
          })
        );
        extraRing.rotation.set(Math.PI * 0.34, 0.4, 0);
        group.add(extraRing);
      }

      if (instavel) {
        extraRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.88, 0.018, 6, 18),
          new THREE.MeshBasicMaterial({
            color: 0xe06c55,
            transparent: true,
            opacity: 0.68,
            blending: THREE.AdditiveBlending,
          })
        );
        extraRing.rotation.set(Math.PI * 0.28, 0.6, 0.3);
        group.add(extraRing);
      }

      if (bloqueada) {
        cage = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.62, 0),
          new THREE.MeshBasicMaterial({
            color: 0x7a8699,
            wireframe: true,
            transparent: true,
            opacity: 0.42,
          })
        );
        group.add(cage);
      }

      if (no.favorito) {
        favBeacon = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.11, 0),
          new THREE.MeshBasicMaterial({
            color: 0xf5a53b,
            transparent: true,
            opacity: 0.92,
            blending: THREE.AdditiveBlending,
          })
        );
        favBeacon.position.set(0, raioBase + 0.56, 0);
        group.add(favBeacon);
      }

      scene.add(group);
      const entry = {
        id: no.r.id,
        no,
        estado,
        estabilidade,
        bloqueada,
        concluida,
        instavel,
        group,
        sphere,
        sphereMat,
        ring,
        ringMat,
        extraRing,
        cage,
        favBeacon,
        basePos: pos.clone(),
        phase: Math.random() * Math.PI * 2,
        inRoute: true,
        selected: false,
      };
      nodes.push(entry);
      nodesById.set(no.r.id, entry);
    });

    // Partículas procedurais por estabilidade (1 draw call para todos os nós)
    const particleMeta = [];
    nodes.forEach((node) => {
      const count = node.instavel ? 36 : node.concluida ? 28 : node.bloqueada ? 14 : 20;
      const pColor = node.instavel
        ? new THREE.Color(0xe87358)
        : node.concluida
        ? new THREE.Color(0x4bf0ff)
        : node.bloqueada
        ? new THREE.Color(0x64748b)
        : corEstadoNo(node.no);

      for (let i = 0; i < count; i++) {
        particleMeta.push({
          node,
          angle: (i / count) * Math.PI * 2 + Math.random() * 0.5,
          radius: node.bloqueada ? 0.52 + Math.random() * 0.25 : 0.68 + Math.random() * (node.instavel ? 0.85 : 0.55),
          heightOffset: (Math.random() - 0.5) * (node.instavel ? 0.95 : 0.45),
          speed: (node.instavel ? 1.55 : node.concluida ? 0.48 : node.bloqueada ? 0.2 : 0.65) * (0.65 + Math.random() * 0.7),
          turbulence: node.instavel ? 0.22 + Math.random() * 0.24 : 0.035,
          phase: Math.random() * Math.PI * 2,
          color: pColor,
        });
      }
    });

    const nodePartPositions = new Float32Array(particleMeta.length * 3);
    const nodePartColors = new Float32Array(particleMeta.length * 3);
    particleMeta.forEach((p, idx) => {
      nodePartColors[idx * 3] = p.color.r;
      nodePartColors[idx * 3 + 1] = p.color.g;
      nodePartColors[idx * 3 + 2] = p.color.b;
    });
    const nodePartGeometry = new THREE.BufferGeometry();
    nodePartGeometry.setAttribute("position", new THREE.BufferAttribute(nodePartPositions, 3));
    nodePartGeometry.setAttribute("color", new THREE.BufferAttribute(nodePartColors, 3));
    const nodeParticles = new THREE.Points(
      nodePartGeometry,
      new THREE.PointsMaterial({
        size: 0.13,
        map: texturaNitida,
        vertexColors: true,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    scene.add(nodeParticles);

    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(width, height), 0.98, 0.68, 0.44));
    composer.addPass(new OutputPass());

    const enquadrarPontos = (pontos, comSom = false) => {
      cameraGoalRef.current = calcularEnquadramento(pontos, camera, controls);
      if (comSom) Som.mapaCamera();
    };

    const enquadrarRota = (comSom = false) => {
      const rotaAtual = rotaRef.current;
      const idAtual = ativoIdRef.current;
      let pontos = [];
      if (rotaAtual && rotaAtual.length > 0) {
        pontos = rotaAtual.map((item) => positions.get(item.id)).filter(Boolean);
      } else if (idAtual && positions.has(idAtual)) {
        pontos = [positions.get(idAtual)];
      } else {
        pontos = Array.from(positions.values());
      }
      enquadrarPontos(pontos, comSom);
    };

    const enquadrarGeral = (comSom = true) => {
      enquadrarPontos(Array.from(positions.values()), comSom);
    };

    const atualizarDestaques = () => {
      const rotaAtual = rotaRef.current;
      const idAtual = ativoIdRef.current;
      const temRota = Boolean(rotaAtual && rotaAtual.length > 0);
      const routeIds = new Set((rotaAtual || []).map((item) => item.id));
      const routeEdges = new Set();
      if (rotaAtual && rotaAtual.length > 1) {
        for (let i = 1; i < rotaAtual.length; i++) {
          routeEdges.add(`${rotaAtual[i - 1].id}:${rotaAtual[i].id}`);
        }
      }

      nodes.forEach((node) => {
        node.inRoute = !temRota || routeIds.has(node.id);
        node.selected = node.id === idAtual;
        const baseEmissive = node.bloqueada ? 0.08 : node.concluida ? 0.98 : node.instavel ? 0.78 : 0.6;
        node.sphereMat.emissiveIntensity = node.selected
          ? Math.max(baseEmissive * 1.45, 0.45)
          : node.inRoute
          ? baseEmissive
          : baseEmissive * 0.25;
        node.sphereMat.opacity = node.inRoute ? (node.bloqueada ? 0.8 : 1) : 0.26;
        node.ringMat.opacity = node.selected ? 0.96 : node.inRoute ? (node.bloqueada ? 0.34 : 0.72) : 0.14;
        if (node.extraRing) {
          node.extraRing.material.opacity = node.inRoute ? 0.7 : 0.14;
        }
        if (node.cage) {
          node.cage.material.opacity = node.selected ? 0.75 : node.inRoute ? 0.45 : 0.16;
        }
      });

      curves.forEach((edge) => {
        edge.inRoute = !temRota || routeEdges.has(edge.key);
        edge.tubeMat.opacity = edge.recem
          ? 0.94
          : edge.inRoute
          ? edge.bloqueada
            ? 0.34
            : 0.78
          : 0.12;
        if (edge.pulse) {
          edge.pulse.visible = edge.inRoute || edge.recem;
        }
        if (edge.lockRing) {
          edge.lockRing.material.opacity = edge.inRoute ? 0.68 : 0.2;
        }
      });

      if (idAtual && positions.has(idAtual)) {
        const p = positions.get(idAtual);
        luzFoco.position.set(p.x, p.y + 1.4, p.z + 2.4);
      }

      if (temRota || idAtual) {
        enquadrarRota(false);
      }
    };

    sceneApiRef.current = {
      atualizarDestaques,
      enquadrarRota: () => enquadrarRota(true),
      enquadrarGeral: () => enquadrarGeral(true),
    };

    capturaRegRef.current?.(() => {
      composer.render();
      return renderer.domElement.toDataURL("image/png");
    });

    atualizarDestaques();
    if (!rotaRef.current?.length && !ativoIdRef.current) {
      enquadrarPontos(Array.from(positions.values()), false);
    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const pickTargets = nodes.map((node) => node.sphere);
    let ultimoHover = null;
    let downX = 0;
    let downY = 0;

    const hitFromEvent = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickTargets, false);
      return hits[0]?.object.parent?.userData?.id || null;
    };

    const onPointerDown = (event) => {
      downX = event.clientX;
      downY = event.clientY;
    };

    const onPointerMove = (event) => {
      const id = hitFromEvent(event);
      renderer.domElement.style.cursor = id ? "pointer" : "grab";
      if (id && id !== ultimoHover) {
        ultimoHover = id;
        const found = nodesById.get(id);
        Som.mapaFoco(found?.no?.d || 0);
      }
      if (!id) ultimoHover = null;
    };

    const onClick = (event) => {
      const moved = Math.hypot(event.clientX - downX, event.clientY - downY);
      if (moved > 6) return;
      const id = hitFromEvent(event);
      if (!id) return;
      const found = nodesById.get(id);
      if (found?.bloqueada) {
        Som.mapaBloqueado();
      } else {
        Som.mapaSelecionar(found?.no?.d || 0);
      }
      selecionarRef.current?.(id);
    };

    const onDoubleClick = (event) => {
      const id = hitFromEvent(event);
      if (!id) return;
      const found = nodesById.get(id);
      if (found?.bloqueada) {
        Som.mapaBloqueado();
        selecionarRef.current?.(id);
        return;
      }
      Som.mapaAbrir();
      abrirRef.current?.(id);
    };

    const onControlsStart = () => {
      cameraGoalRef.current = null;
      Som.mapaFoco(0);
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("click", onClick);
    renderer.domElement.addEventListener("dblclick", onDoubleClick);
    controls.addEventListener("start", onControlsStart);

    const tempVec = new THREE.Vector3();
    let raf;
    let t = 0;

    const animate = () => {
      t += 0.016;
      stars.rotation.y = Math.sin(t * 0.06) * 0.025;
      bokehField.rotation.y = -Math.sin(t * 0.04) * 0.03;

      if (cameraGoalRef.current) {
        const { position, target } = cameraGoalRef.current;
        camera.position.lerp(position, 0.075);
        controls.target.lerp(target, 0.085);
        if (camera.position.distanceTo(position) < 0.05 && controls.target.distanceTo(target) < 0.04) {
          cameraGoalRef.current = null;
        }
      }

      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 520;
      const exibirLabels = mostrarLabelsRef.current;

      nodes.forEach((node) => {
        const jitterX = node.instavel ? Math.sin(t * 17 + node.phase) * 0.035 : 0;
        const jitterZ = node.instavel ? Math.cos(t * 14 + node.phase) * 0.035 : 0;
        node.group.position.set(
          node.basePos.x + jitterX,
          node.basePos.y + Math.sin(t * (node.instavel ? 2.4 : 1.15) + node.phase) * (node.bloqueada ? 0.03 : 0.075),
          node.basePos.z + jitterZ
        );

        node.ring.rotation.z += node.concluida ? 0.008 : node.instavel ? 0.012 : node.inRoute ? 0.005 : 0.002;
        const pulseScale = node.selected
          ? 1.14 + Math.sin(t * 3.1 + node.phase) * 0.06
          : 1 + Math.sin(t * 1.6 + node.phase) * (node.instavel ? 0.08 : 0.04);
        node.ring.scale.setScalar(pulseScale);

        if (node.extraRing) {
          node.extraRing.rotation.z -= node.instavel ? 0.015 : 0.006;
          node.extraRing.rotation.y += node.instavel ? 0.009 : 0.003;
        }
        if (node.cage) {
          node.cage.rotation.y += 0.004;
          node.cage.rotation.x = Math.sin(t * 0.6 + node.phase) * 0.18;
        }
        if (node.favBeacon) {
          node.favBeacon.rotation.y += 0.025;
          node.favBeacon.position.y = 0.86 + Math.sin(t * 2.4 + node.phase) * 0.06;
        }

        // Profundidade de campo controlada aplicada nos labels projetados
        const el = labelElementsRef.current.get(node.id);
        if (el) {
          if (!exibirLabels) {
            el.style.opacity = "0";
          } else {
            tempVec.copy(node.group.position);
            tempVec.y += node.bloqueada ? 0.85 : 0.92;
            tempVec.project(camera);
            const visivel = tempVec.z >= -1 && tempVec.z <= 1;
            if (!visivel) {
              el.style.opacity = "0";
            } else {
              const sx = (tempVec.x * 0.5 + 0.5) * w;
              const sy = (-tempVec.y * 0.5 + 0.5) * h;
              const distFoco = node.group.position.distanceTo(controls.target);
              const fatorFoco = THREE.MathUtils.clamp(1 - (distFoco - 4) / 22, 0.28, 1);
              const opacidade = node.selected
                ? 0.98
                : node.inRoute
                ? 0.42 + fatorFoco * 0.5
                : 0.16 + fatorFoco * 0.16;
              const blurPx = node.selected ? 0 : node.inRoute ? (1 - fatorFoco) * 0.8 : 1.1;
              el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
              el.style.opacity = opacidade.toFixed(2);
              el.style.filter = blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : "none";
            }
          }
        }
      });

      // Atualiza partículas por estabilidade
      const posAttr = nodePartGeometry.getAttribute("position");
      for (let i = 0; i < particleMeta.length; i++) {
        const p = particleMeta[i];
        const a = p.angle + t * p.speed;
        const rJitter = p.node.instavel ? Math.sin(t * 6.5 + p.phase) * p.turbulence : Math.sin(t * 1.4 + p.phase) * p.turbulence;
        const r = p.radius + rJitter;
        const yJitter = Math.sin(t * (p.node.instavel ? 5.2 : 1.3) + p.phase) * (p.node.instavel ? 0.24 : 0.08);
        posAttr.setXYZ(
          i,
          p.node.group.position.x + Math.cos(a) * r,
          p.node.group.position.y + p.heightOffset + yJitter,
          p.node.group.position.z + Math.sin(a) * r
        );
      }
      posAttr.needsUpdate = true;

      // Atualiza pulsos e efeitos de desbloqueio nas arestas
      curves.forEach((entry, index) => {
        if (entry.pulse) {
          const speed = entry.recem ? 0.24 : entry.instavel ? 0.15 : 0.095;
          const u = (t * speed + index * 0.17) % 1;
          entry.pulse.position.copy(entry.curve.getPointAt(u));
        }
        if (entry.pulseSecundario) {
          const u2 = (t * 0.24 + 0.5 + index * 0.17) % 1;
          entry.pulseSecundario.position.copy(entry.curve.getPointAt(u2));
        }
        if (entry.unlockWave) {
          const uWave = (t * 0.32 + index * 0.11) % 1;
          const pt = entry.curve.getPointAt(uWave);
          const tan = entry.curve.getTangentAt(uWave).normalize();
          entry.unlockWave.position.copy(pt);
          entry.unlockWave.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
          const s = 0.65 + Math.sin(uWave * Math.PI) * 1.35;
          entry.unlockWave.scale.setScalar(s);
          entry.unlockWave.material.opacity = Math.sin(uWave * Math.PI) * 0.9;
        }
        if (entry.lockRing) {
          entry.lockRing.rotation.z += 0.008;
        }
      });

      controls.update();
      composer.render();
      raf = requestAnimationFrame(animate);
    };
    animate();

    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
    };
    window.addEventListener("resize", resize);

    return () => {
      capturaRegRef.current?.(null);
      sceneApiRef.current = null;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("click", onClick);
      renderer.domElement.removeEventListener("dblclick", onDoubleClick);
      controls.removeEventListener("start", onControlsStart);
      controls.dispose();
      texturaNitida.dispose();
      texturaBokeh.dispose();
      scene.traverse((objeto) => {
        const malha = /** @type {THREE.Mesh} */ (objeto);
        if (malha.geometry) malha.geometry.dispose();
        if (malha.material) {
          const materiais = Array.isArray(malha.material) ? malha.material : [malha.material];
          materiais.forEach((material) => {
            const m = /** @type {any} */ (material);
            m.map?.dispose?.();
            material.dispose();
          });
        }
      });
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, [nos, arestas, maxDepth]);

  if (webglIndisponivel) {
    return (
      <div className="flex h-[380px] flex-col items-center justify-center gap-3 px-6 text-center sm:h-[460px]">
        <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-primary">WebGL indisponível neste dispositivo</p>
        <p className="max-w-sm text-xs text-muted-foreground">
          Alternando para o mapa 2D para preservar a navegação completa das realidades.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-[380px] w-full overflow-hidden sm:h-[460px] lg:h-[540px]">
      <div
        ref={mountRef}
        className="h-full w-full touch-none"
        aria-label="Mapa 3D das fases encadeadas"
      />
      {/* Vinheta sutil de profundidade de campo nas bordas */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 48%, transparent 56%, rgba(5, 8, 13, 0.58) 100%)",
        }}
      />
      {/* Labels discretos projetados em tempo real */}
      <div ref={labelsContainerRef} className="pointer-events-none absolute inset-0 overflow-hidden">
        {nos.map((no) => {
          const infoEstado = ESTADOS_FASE[no.estado] || ESTADOS_FASE.descoberta;
          const selecionado = no.r.id === ativoId;
          return (
            <div
              key={no.r.id}
              ref={(el) => {
                if (el) labelElementsRef.current.set(no.r.id, el);
                else labelElementsRef.current.delete(no.r.id);
              }}
              style={{ opacity: 0, willChange: "transform, opacity" }}
              className={`absolute left-0 top-0 select-none whitespace-nowrap rounded-[2px] border px-2 py-0.5 backdrop-blur-sm transition-colors ${
                selecionado
                  ? "border-primary/70 bg-background/85 shadow-lg"
                  : "border-border/40 bg-background/60"
              }`}
            >
              <div className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.18em]">
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: infoEstado.cor }}
                />
                <span className="text-foreground/90">{no.r.codigo}</span>
                {no.favorito && <span className="text-primary">★</span>}
                {selecionado && (
                  <span style={{ color: infoEstado.cor }}>· {infoEstado.curto}</span>
                )}
              </div>
              {selecionado && (
                <p className="mt-0.5 max-w-[155px] truncate font-display text-[11px] leading-tight text-foreground/90">
                  {no.r.nome}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
