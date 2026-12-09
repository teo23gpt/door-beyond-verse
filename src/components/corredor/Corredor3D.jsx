import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { Orbit, Pause, ArrowUpRight } from "lucide-react";

const AVATAR_URL =
  "https://media.base44.com/images/public/6ae805415b04ca6c48cd0469/0ac265b1c_Trajesocialeleganteparacongresso.png";

// Recorta o sujeito da foto (fundo de estúdio) com bordas suaves.
async function recortarAvatar(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const w = img.naturalWidth || 512;
        const h = img.naturalHeight || 640;
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        const dados = ctx.getImageData(0, 0, w, h);
        const px = dados.data;
        const f = (px[0] + px[1] + px[2]) / 3;
        const tol = 50;
        for (let i = 0; i < px.length; i += 4) {
          const lum = (px[i] + px[i + 1] + px[i + 2]) / 3;
          const baixaSat = Math.abs(px[i] - px[i + 1]) < 24 && Math.abs(px[i + 1] - px[i + 2]) < 24;
          if (lum > f - tol && lum > 150 && baixaSat) px[i + 3] = 0;
        }
        ctx.putImageData(dados, 0, 0);
        const suave = document.createElement("canvas");
        suave.width = w; suave.height = h;
        const sctx = suave.getContext("2d");
        sctx.filter = "blur(0.6px)";
        sctx.drawImage(c, 0, 0);
        const tex = new THREE.CanvasTexture(suave);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        resolve(tex);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

// Textura de painel metálico escuro com juntas.
function texturaPainel(repX = 1, repY = 1) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#0f1418";
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = "#1d2730";
  ctx.lineWidth = 3;
  const cols = 4, rows = 5;
  for (let i = 1; i < cols; i++) {
    ctx.beginPath();
    ctx.moveTo((i * 512) / cols, 0);
    ctx.lineTo((i * 512) / cols, 512);
    ctx.stroke();
  }
  for (let j = 1; j < rows; j++) {
    ctx.beginPath();
    ctx.moveTo(0, (j * 512) / rows);
    ctx.lineTo(512, (j * 512) / rows);
    ctx.stroke();
  }
  // variação sutil de placas
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = Math.random();
    ctx.fillStyle = `rgba(${v < 0.5 ? "20,28,36" : "10,14,18"},${Math.random() * 0.35})`;
    ctx.fillRect(x, y, 1, 1);
  }
  // risco horizontal de junta reforçada
  ctx.strokeStyle = "rgba(0,225,255,0.05)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 512 * 0.72);
  ctx.lineTo(512, 512 * 0.72);
  ctx.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY);
  t.anisotropy = 8;
  return t;
}

function texturaParticula(cor = "255,255,255") {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, `rgba(${cor},1)`);
  g.addColorStop(0.4, `rgba(${cor},0.55)`);
  g.addColorStop(1, `rgba(${cor},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const CX = 16; // largura interna
const CZ = 46; // profundidade (z de 6 a -40)
const CH = 8;  // altura

export default function Corredor3D({ realidades, proxima, onAbrir, abrindo }) {
  const mountRef = useRef(null);
  const orbitarRef = useRef(true);
  const [orbitar, setOrbitar] = useState(true);
  useEffect(() => {
    orbitarRef.current = orbitar;
  }, [orbitar]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let width = mount.clientWidth || 1;
    let height = mount.clientHeight || 1;
    const pr = Math.min(window.devicePixelRatio, 1.5);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x04070a);
    scene.fog = new THREE.FogExp2(0x050a10, 0.03);

    // Campo estelar e anéis de portal: dão profundidade e um horizonte vivo ao corredor.
    const estrelaCount = 260;
    const estrelaPos = new Float32Array(estrelaCount * 3);
    for (let i = 0; i < estrelaCount; i++) {
      estrelaPos[i * 3] = (Math.random() - 0.5) * 34;
      estrelaPos[i * 3 + 1] = 1.2 + Math.random() * 13;
      estrelaPos[i * 3 + 2] = 7 - Math.random() * 60;
    }
    const estrelasGeo = new THREE.BufferGeometry();
    estrelasGeo.setAttribute("position", new THREE.BufferAttribute(estrelaPos, 3));
    const estrelas = new THREE.Points(estrelasGeo, new THREE.PointsMaterial({ color: 0x8fb9d1, size: 0.07, transparent: true, opacity: 0.62, depthWrite: false }));
    scene.add(estrelas);
    const portais = [
      { z: -10, cor: 0x00e1ff, escala: 1.4 },
      { z: -28, cor: 0xff7a28, escala: 1.05 },
      { z: -43, cor: 0x9b7cff, escala: 1.7 },
    ].map(({ z, cor, escala }) => {
      const grupo = new THREE.Group();
      const material = new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.46, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const anel = new THREE.Mesh(new THREE.TorusGeometry(1.7 * escala, 0.035, 12, 64), material);
      anel.rotation.y = Math.PI / 2;
      grupo.add(anel);
      grupo.position.set(0, 2.2, z);
      scene.add(grupo);
      return { grupo, anel, material };
    });

    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 160);
    camera.position.set(5.2, 3.4, 9);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(pr);
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 3.4;
    controls.maxDistance = 22;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.4;
    controls.target.set(0, 1.5, -4);

    // ---- Iluminação ----
    scene.add(new THREE.AmbientLight(0x16222e, 0.7));
    scene.add(new THREE.HemisphereLight(0x234050, 0x04060a, 0.45));
    const luzCiano = new THREE.PointLight(0x00e1ff, 2.4, 30, 1.6);
    luzCiano.position.set(0, 0.6, -4);
    scene.add(luzCiano);
    const luzTopo = new THREE.PointLight(0x6fb6d6, 1.0, 40, 1.2);
    luzTopo.position.set(0, CH - 0.4, -4);
    scene.add(luzTopo);
    const luzCorrupcao = new THREE.PointLight(0xff6a1a, 3.2, 22, 1.5);
    luzCorrupcao.position.set(7.2, 2.4, -22);
    scene.add(luzCorrupcao);

    // ---- Caixa Dark Matter: chão espelhado ----
    const chaoRefletor = new Reflector(new THREE.PlaneGeometry(CX, CZ), {
      clipBias: 0.003,
      textureWidth: Math.floor(width * pr),
      textureHeight: Math.floor(height * pr),
      color: 0x080d12,
    });
    chaoRefletor.rotation.x = -Math.PI / 2;
    chaoRefletor.position.z = -17;
    scene.add(chaoRefletor);

    // camada escura sobre o espelho para escurecer o reflexo
    const chaoVeo = new THREE.Mesh(
      new THREE.PlaneGeometry(CX, CZ),
      new THREE.MeshBasicMaterial({ color: 0x05080c, transparent: true, opacity: 0.55, depthWrite: false })
    );
    chaoVeo.rotation.x = -Math.PI / 2;
    chaoVeo.position.set(0, 0.01, -17);
    scene.add(chaoVeo);

    // ---- Paredes da caixa (painéis metálicos escuros) ----
    const paredeMat = new THREE.MeshStandardMaterial({
      color: 0x0c1116,
      roughness: 0.62,
      metalness: 0.35,
      side: THREE.DoubleSide,
    });
    paredeMat.map = texturaPainel(CZ / 4, CH / 4);
    paredeMat.emissive = new THREE.Color(0x0a1418);
    paredeMat.emissiveIntensity = 0.35;
    paredeMat.needsUpdate = true;

    const tetoMat = new THREE.MeshStandardMaterial({
      color: 0x080c10,
      roughness: 0.8,
      metalness: 0.2,
      side: THREE.DoubleSide,
    });

    // parede esquerda
    const pEsq = new THREE.Mesh(new THREE.PlaneGeometry(CZ, CH), paredeMat);
    pEsq.rotation.y = Math.PI / 2;
    pEsq.position.set(-CX / 2, CH / 2, -17);
    scene.add(pEsq);
    // parede direita
    const pDir = new THREE.Mesh(new THREE.PlaneGeometry(CZ, CH), paredeMat);
    pDir.rotation.y = -Math.PI / 2;
    pDir.position.set(CX / 2, CH / 2, -17);
    scene.add(pDir);
    // parede do fundo
    const pFundo = new THREE.Mesh(new THREE.PlaneGeometry(CX, CH), paredeMat);
    pFundo.position.set(0, CH / 2, -17 - CZ / 2);
    scene.add(pFundo);
    // teto
    const teto = new THREE.Mesh(new THREE.PlaneGeometry(CX, CZ), tetoMat);
    teto.rotation.x = Math.PI / 2;
    teto.position.set(0, CH, -17);
    scene.add(teto);

    // ---- Fita de LED ciano na base de todas as paredes ----
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0x000000,
      emissive: 0x00e1ff,
      emissiveIntensity: 3.4,
      roughness: 0.3,
    });
    const ledGeoLong = new THREE.BoxGeometry(CZ, 0.09, 0.12);
    const ledGeoLat = new THREE.BoxGeometry(CX, 0.09, 0.12);
    const ledEsq = new THREE.Mesh(ledGeoLong, ledMat);
    ledEsq.position.set(-CX / 2 + 0.06, 0.06, -17);
    scene.add(ledEsq);
    const ledDir = new THREE.Mesh(ledGeoLong, ledMat);
    ledDir.position.set(CX / 2 - 0.06, 0.06, -17);
    scene.add(ledDir);
    const ledFundo = new THREE.Mesh(ledGeoLat, ledMat);
    ledFundo.position.set(0, 0.06, -17 - CZ / 2 + 0.06);
    scene.add(ledFundo);
    const ledFront = new THREE.Mesh(ledGeoLat, ledMat);
    ledFront.position.set(0, 0.06, -17 + CZ / 2 - 0.06);
    scene.add(ledFront);

    // halo suave do LED sobre o chão (additivo)
    const haloChaoMat = new THREE.MeshBasicMaterial({
      color: 0x00e1ff,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    [-1, 1].forEach((l) => {
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(CZ, 1.1), haloChaoMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.set((l * (CX / 2 - 0.5)), 0.02, -17);
      scene.add(halo);
    });

    // ---- Portas brilhantes nas paredes laterais ----
    const portaGeo = new THREE.PlaneGeometry(1.15, 2.55);
    const corPorta = new THREE.Color(0xf5ab3d);
    const total = realidades?.length || 0;
    const porLado = Math.min(Math.max(total, 6), 11);
    for (let i = 0; i < porLado; i++) {
      const z = 4 - i * 4.4;
      [-1, 1].forEach((lado) => {
        const mat = new THREE.MeshStandardMaterial({
          color: 0x000000,
          emissive: corPorta,
          emissiveIntensity: 0.85 + (i % 3) * 0.16,
          roughness: 0.3,
        });
        const porta = new THREE.Mesh(portaGeo, mat);
        porta.position.set(lado * (CX / 2 - 0.05), 1.32, z);
        porta.rotation.y = (Math.PI / 2) * -lado;
        scene.add(porta);
        const moldura = new THREE.Mesh(
          new THREE.PlaneGeometry(1.3, 2.72),
          new THREE.MeshBasicMaterial({ color: corPorta, transparent: true, opacity: 0.45 })
        );
        moldura.position.set(lado * (CX / 2 - 0.04), 1.32, z);
        moldura.rotation.y = (Math.PI / 2) * -lado;
        scene.add(moldura);
      });
    }

    // ---- Avatar: recorte real da foto, com halo de contorno ----
    const avatarGeo = new THREE.PlaneGeometry(1.4, 2.8);
    const avatarMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      alphaTest: 0.25,
      side: THREE.DoubleSide,
    });
    const avatar = new THREE.Mesh(avatarGeo, avatarMat);
    avatar.position.set(0, 1.5, 5);
    scene.add(avatar);

    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xf5ab3d,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 3.1), haloMat);
    halo.position.set(0, 1.5, 5.02);
    scene.add(halo);

    let avatarTex = null;
    recortarAvatar(AVATAR_URL).then((tex) => {
      avatarTex = tex;
      if (!tex) return;
      avatarMat.map = tex;
      avatarMat.needsUpdate = true;
    });

    const sombraMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    });
    const sombra = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.55), sombraMat);
    sombra.rotation.x = -Math.PI / 2;
    sombra.position.set(0, 0.03, 5);
    scene.add(sombra);

    // ---- Névoa rasteira (fog na base) ----
    const fogCount = 420;
    const fogPos = new Float32Array(fogCount * 3);
    const fogVel = new Float32Array(fogCount);
    for (let i = 0; i < fogCount; i++) {
      fogPos[i * 3] = (Math.random() - 0.5) * (CX - 1);
      fogPos[i * 3 + 1] = Math.random() * 1.4;
      fogPos[i * 3 + 2] = 5 - Math.random() * (CZ - 4);
      fogVel[i] = 0.003 + Math.random() * 0.006;
    }
    const fogGeo = new THREE.BufferGeometry();
    fogGeo.setAttribute("position", new THREE.BufferAttribute(fogPos, 3));
    const fogMat = new THREE.PointsMaterial({
      size: 0.55,
      map: texturaParticula("90,130,150"),
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0x6f8fa3,
    });
    const fog = new THREE.Points(fogGeo, fogMat);
    scene.add(fog);

    // ---- Corrupção laranja/âmbar num dos lados ----
    const corrCount = 520;
    const corrPos = new Float32Array(corrCount * 3);
    const corrSeed = new Float32Array(corrCount);
    const corrCentro = new THREE.Vector3(CX / 2 - 0.1, 2.4, -22);
    for (let i = 0; i < corrCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 2.4;
      corrPos[i * 3] = corrCentro.x - Math.random() * 0.3;
      corrPos[i * 3 + 1] = corrCentro.y + Math.sin(a) * r;
      corrPos[i * 3 + 2] = corrCentro.z + Math.cos(a) * r;
      corrSeed[i] = Math.random();
    }
    const corrGeo = new THREE.BufferGeometry();
    corrGeo.setAttribute("position", new THREE.BufferAttribute(corrPos, 3));
    const corrMat = new THREE.PointsMaterial({
      size: 0.18,
      map: texturaParticula("255,120,40"),
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xff7a28,
    });
    const corr = new THREE.Points(corrGeo, corrMat);
    scene.add(corr);

    // ---- Pós-processamento: bloom ----
    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(pr);
    composer.setSize(width, height);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(width, height), 1.0, 0.66, 0.55);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    let t = 0;
    let raf;
    const animate = () => {
      t += 0.016;
      const ciclo = t * 3.6;
      avatar.position.z -= 0.04;
      if (avatar.position.z < -17 - CZ / 2 + 4) avatar.position.z = 6;
      const bob = Math.abs(Math.sin(ciclo)) * 0.08;
      avatar.position.y = 1.5 + bob;
      avatar.quaternion.copy(camera.quaternion);
      halo.position.set(avatar.position.x, avatar.position.y, avatar.position.z + 0.02);
      halo.quaternion.copy(camera.quaternion);
      haloMat.opacity = 0.16 + Math.abs(Math.sin(ciclo * 0.5)) * 0.08;
      sombra.position.z = avatar.position.z;
      sombra.scale.setScalar(1 - bob * 1.4);

      // névoa rasteira
      const fp = fogGeo.attributes.position.array;
      for (let i = 0; i < fogCount; i++) {
        fp[i * 3 + 1] += fogVel[i];
        fp[i * 3] += Math.sin(t * 0.5 + i) * 0.004;
        if (fp[i * 3 + 1] > 1.6) {
          fp[i * 3 + 1] = 0;
          fp[i * 3] = (Math.random() - 0.5) * (CX - 1);
          fp[i * 3 + 2] = 5 - Math.random() * (CZ - 4);
        }
      }
      fogGeo.attributes.position.needsUpdate = true;

      // corrupção pulsante
      const cp = corrGeo.attributes.position.array;
      for (let i = 0; i < corrCount; i++) {
        const s = corrSeed[i];
        cp[i * 3] = corrCentro.x - 0.1 - Math.abs(Math.sin(t * 1.4 + s * 6)) * (0.4 + s * 1.6);
        cp[i * 3 + 1] = corrCentro.y + Math.sin(t * 1.1 + s * 8 + i) * (1.6 + s * 1.2);
        cp[i * 3 + 2] = corrCentro.z + Math.cos(t * 0.9 + s * 7 + i) * (1.6 + s * 1.2);
      }
      corrGeo.attributes.position.needsUpdate = true;
      corrMat.opacity = 0.7 + Math.sin(t * 3) * 0.2;
      luzCorrupcao.intensity = 2.6 + Math.sin(t * 3) * 0.8;

      // LED pulsante sutil
      ledMat.emissiveIntensity = 3.2 + Math.sin(t * 1.4) * 0.3;
      luzCiano.intensity = 2.2 + Math.sin(t * 1.4) * 0.3;
      estrelas.rotation.y = Math.sin(t * 0.08) * 0.025;
      portais.forEach(({ grupo, anel, material }, i) => {
        anel.rotation.z += 0.002 + i * 0.0007;
        grupo.position.y = 2.2 + Math.sin(t * 0.7 + i) * 0.12;
        material.opacity = 0.32 + Math.abs(Math.sin(t * 1.3 + i)) * 0.24;
      });

      controls.target.y = 1.5 + Math.sin(t * 0.6) * 0.03;
      controls.autoRotate = orbitarRef.current;
      controls.update();
      composer.render();
      raf = requestAnimationFrame(animate);
    };
    animate();

    const onResize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      if (!w || !h) return;
      width = w; height = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
      bloom.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      controls.dispose();
      fogMat.map?.dispose?.();
      corrMat.map?.dispose?.();
      estrelasGeo.dispose();
      portais.forEach(({ anel, material }) => { anel.geometry.dispose(); material.dispose(); });
      avatarTex?.dispose?.();
      paredeMat.map?.dispose?.();
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [realidades]);

  return (
    <section className="relative h-[calc(100vh-65px)] w-full overflow-hidden">
      <div ref={mountRef} className="absolute inset-0" />

      <div className="pointer-events-none absolute inset-x-0 top-6 z-20 flex items-start justify-between px-6 md:px-10">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.44em] text-[#00e1ff]/90">Caixa · Dark Matter</p>
          <h1 className="mt-3 font-display text-2xl leading-tight text-foreground md:text-3xl">
            Seu avatar caminha dentro da estrutura monolítica.
          </h1>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setOrbitar((v) => !v)}
        className="absolute bottom-5 left-5 z-20 flex items-center gap-2 border border-border/70 bg-background/50 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.24em] text-muted-foreground backdrop-blur transition-colors hover:border-[#00e1ff]/60 hover:text-[#00e1ff] md:left-8"
      >
        {orbitar ? <Pause className="h-3.5 w-3.5" /> : <Orbit className="h-3.5 w-3.5" />}
        {orbitar ? "Parar câmera 360" : "Girar câmera 360"}
      </button>

      <button
        type="button"
        onClick={onAbrir}
        disabled={abrindo}
        className="absolute bottom-5 right-5 z-20 flex items-center gap-2 border border-primary/50 bg-background/50 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.24em] text-primary backdrop-blur transition-colors hover:bg-primary/10 disabled:opacity-50 md:right-8"
      >
        Abrir porta {String(proxima).padStart(3, "0")} <ArrowUpRight className="h-3.5 w-3.5" />
      </button>

      <p className="pointer-events-none absolute inset-x-0 bottom-16 z-20 text-center font-mono text-[10px] uppercase tracking-[0.28em] text-muted-foreground/70">
        arraste para orbitar · role para aproximar
      </p>
    </section>
  );
}
