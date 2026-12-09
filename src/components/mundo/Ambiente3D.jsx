import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

function tipoDeMundo(realidade) {
  const texto = `${realidade?.nome || ""} ${(realidade?.atmosfera || []).join(" ")} ${realidade?.divergencia || ""}`.toLowerCase();
  if (/oceano|mar|sal|azul|corrente|água/.test(texto)) return "oceano";
  if (/cidade|metrópole|âmbar|vigília|torre/.test(texto)) return "cidade";
  if (/estação|futuro|trilho|trem|biblioteca/.test(texto)) return "estacao";
  return "anomalia";
}

function corSegura(valor, fallback = 0xc99a5b) {
  try { return new THREE.Color(valor || fallback); } catch { return new THREE.Color(fallback); }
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

function adicionarEstrelas(scene, quantidade = 360) {
  const posicoes = new Float32Array(quantidade * 3);
  for (let i = 0; i < quantidade; i++) {
    posicoes[i * 3] = (Math.random() - 0.5) * 38;
    posicoes[i * 3 + 1] = (Math.random() - 0.5) * 18;
    posicoes[i * 3 + 2] = -Math.random() * 28 - 3;
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute("position", new THREE.BufferAttribute(posicoes, 3));
  const material = new THREE.PointsMaterial({ color: 0xc8e5e8, size: 0.045, transparent: true, opacity: 0.72, depthWrite: false });
  const estrelas = new THREE.Points(geometria, material);
  scene.add(estrelas);
  return estrelas;
}

function adicionarChao(scene, cor) {
  const chao = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 22),
    new THREE.MeshStandardMaterial({ color: 0x071017, metalness: 0.68, roughness: 0.72, transparent: true, opacity: 0.9 })
  );
  chao.rotation.x = -Math.PI / 2;
  chao.position.y = -3.8;
  chao.receiveShadow = true;
  scene.add(chao);

  const grade = new THREE.GridHelper(30, 30, cor, 0x102a32);
  grade.position.y = -3.76;
  grade.material.transparent = true;
  grade.material.opacity = 0.2;
  scene.add(grade);
}

function construirCidade(scene, grupo, cor) {
  const materialPredio = materialPBR(0x111d24, 0.94, 0.7, 0.4);
  const materialJanela = new THREE.MeshStandardMaterial({ color: 0x080b0c, emissive: cor, emissiveIntensity: 2.4, metalness: 0.2, roughness: 0.28 });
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
  const torre = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.32, 7, 12), materialPBR(cor, 0.8, 0.8, 0.22));
  torre.position.set(0, -0.2, -10);
  torre.castShadow = true;
  grupo.add(torre);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.035, 10, 48), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending }));
  halo.position.set(0, 1.6, -10);
  halo.rotation.x = Math.PI / 2;
  grupo.add(halo);
  return { pulsos: [halo] };
}

function construirOceano(scene, grupo, cor) {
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
  const bolhas = adicionarEstrelas(grupo, 220);
  bolhas.material.color.set(cor);
  bolhas.material.size = 0.09;
  bolhas.position.y = -1.4;
  return { pulsos, bolhas };
}

function construirEstacao(scene, grupo, cor) {
  const pulsos = [];
  const materialTrilho = materialPBR(0x52626b, 0.9, 0.9, 0.23);
  [-2.2, 2.2].forEach((x) => {
    const trilho = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 17), materialTrilho);
    trilho.position.set(x, -3.65, -8);
    grupo.add(trilho);
  });
  for (let i = 0; i < 5; i++) {
    const arco = new THREE.Mesh(new THREE.TorusGeometry(2.4 + i * 0.3, 0.045, 12, 64), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.48 - i * 0.05, blending: THREE.AdditiveBlending }));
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

function construirAnomalia(scene, grupo, cor) {
  const pulsos = [];
  const nucleo = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.7, 2),
    new THREE.MeshStandardMaterial({ color: 0x050608, emissive: cor, emissiveIntensity: 1.8, metalness: 0.15, roughness: 0.18, wireframe: false })
  );
  nucleo.position.set(0, -0.3, -8);
  nucleo.castShadow = true;
  grupo.add(nucleo);
  const casca = new THREE.Mesh(new THREE.IcosahedronGeometry(2.15, 1), new THREE.MeshBasicMaterial({ color: cor, wireframe: true, transparent: true, opacity: 0.46, blending: THREE.AdditiveBlending }));
  casca.position.copy(nucleo.position);
  grupo.add(casca);
  const anel = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.055, 12, 72), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending }));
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

export default function Ambiente3D({ realidade, cor, estabilidade }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;
    const width = mount.clientWidth || 1;
    const height = mount.clientHeight || 340;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    const tipo = tipoDeMundo(realidade);
    const corBase = corSegura(cor);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05080b);
    scene.fog = new THREE.FogExp2(0x05080b, 0.042);
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 1.2, 13.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 7;
    controls.maxDistance = 20;
    controls.maxPolarAngle = Math.PI * 0.62;
    controls.target.set(0, -0.7, -7);

    scene.add(new THREE.HemisphereLight(corBase, 0x030406, 0.72));
    const luzPrincipal = new THREE.PointLight(corBase, 9, 30, 1.6);
    luzPrincipal.position.set(-4, 6, 4);
    luzPrincipal.castShadow = true;
    luzPrincipal.shadow.mapSize.set(512, 512);
    scene.add(luzPrincipal);
    const luzRecorte = new THREE.PointLight(0x5ad4e0, 4, 24, 1.8);
    luzRecorte.position.set(6, -1, -8);
    scene.add(luzRecorte);
    adicionarChao(scene, corBase);
    const estrelas = adicionarEstrelas(scene, tipo === "anomalia" ? 440 : 300);
    const grupo = new THREE.Group();
    scene.add(grupo);
    let elementos = {};
    if (tipo === "cidade") elementos = construirCidade(scene, grupo, corBase);
    if (tipo === "oceano") elementos = construirOceano(scene, grupo, corBase);
    if (tipo === "estacao") elementos = construirEstacao(scene, grupo, corBase);
    if (tipo === "anomalia") elementos = construirAnomalia(scene, grupo, corBase);

    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(width, height), tipo === "anomalia" ? 1.45 : 0.9, 0.72, 0.42));
    composer.addPass(new OutputPass());

    let raf;
    let tempo = 0;
    const movimento = () => {
      tempo += 0.016;
      estrelas.rotation.y = Math.sin(tempo * 0.08) * 0.025;
      grupo.rotation.y = Math.sin(tempo * 0.18) * 0.035;
      grupo.position.y = Math.sin(tempo * 0.7) * 0.06;
      elementos.pulsos?.forEach((objeto, index) => {
        objeto.rotation.z += 0.002 + index * 0.00012;
        objeto.scale.setScalar(1 + Math.sin(tempo * 0.9 + index) * 0.012);
      });
      if (elementos.nucleo) {
        elementos.nucleo.rotation.x += 0.003;
        elementos.nucleo.rotation.y += 0.005;
        elementos.casca.rotation.x -= 0.002;
        elementos.casca.rotation.y += 0.004;
      }
      if (tipo === "oceano" && elementos.bolhas) elementos.bolhas.position.y = -1.4 + Math.sin(tempo * 0.8) * 0.18;
      luzPrincipal.intensity = 7.4 + Math.sin(tempo * 1.3) * (0.6 + (100 - estabilidade) / 160);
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
    };
    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      controls.dispose();
      composer.dispose();
      scene.traverse((objeto) => {
        const malha = /** @type {THREE.Mesh} */ (objeto);
        if (malha.geometry) malha.geometry.dispose();
        if (malha.material) {
          const materiais = Array.isArray(malha.material) ? malha.material : [malha.material];
          materiais.forEach((material) => { const materialComMapa = /** @type {any} */ (material); materialComMapa.map?.dispose?.(); material.dispose(); });
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, [realidade?.id, realidade?.atmosfera, realidade?.nome, realidade?.divergencia, cor, estabilidade]);

  return (
    <div ref={mountRef} className="absolute inset-0" aria-label={`Ambiente 3D: ${realidade?.nome || "realidade"}`} />
  );
}
