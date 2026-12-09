import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { Som } from "@/lib/som";

const POSICAO = (no, maxDepth) => new THREE.Vector3(
  (no.d - maxDepth / 2) * 5.6,
  1.4 - no.idx * 2.2,
  Math.sin(no.d * 1.8 + no.idx * 1.35) * 1.8
);

function curvaEntre(a, b) {
  const meioX = (a.x + b.x) / 2;
  return new THREE.CatmullRomCurve3([
    a.clone(),
    new THREE.Vector3(meioX, a.y, (a.z + b.z) / 2 + 0.8),
    new THREE.Vector3(meioX, b.y, (a.z + b.z) / 2 - 0.8),
    b.clone(),
  ]);
}

function corPara(cor, fallback = 0xc99a5b) {
  try { return new THREE.Color(cor || fallback); } catch { return new THREE.Color(fallback); }
}

export default function Mapa3D({ nos, arestas, maxDepth, rota, onSelecionar }) {
  const mountRef = useRef(null);
  const selecionarRef = useRef(onSelecionar);

  useEffect(() => {
    selecionarRef.current = onSelecionar;
  }, [onSelecionar]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !nos.length) return undefined;
    const width = mount.clientWidth || 1;
    const height = mount.clientHeight || 520;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05080d);
    scene.fog = new THREE.FogExp2(0x05080d, 0.045);

    const camera = new THREE.PerspectiveCamera(43, width / height, 0.1, 100);
    camera.position.set(0, 1.4, 17.5);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 7;
    controls.maxDistance = 32;
    controls.maxPolarAngle = Math.PI * 0.78;
    controls.target.set(0, 0, 0);

    scene.add(new THREE.HemisphereLight(0x4b7890, 0x06070a, 1.2));
    const luzPrincipal = new THREE.PointLight(0x00e1ff, 8, 30, 2);
    luzPrincipal.position.set(-7, 5, 7);
    scene.add(luzPrincipal);
    const luzAmbar = new THREE.PointLight(0xf5a53b, 7, 26, 2);
    luzAmbar.position.set(8, -3, 3);
    scene.add(luzAmbar);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(38, 24),
      new THREE.MeshStandardMaterial({ color: 0x080d12, roughness: 0.88, metalness: 0.36, transparent: true, opacity: 0.9 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -5.1;
    scene.add(floor);
    const grid = new THREE.GridHelper(36, 36, 0x164451, 0x0b222d);
    grid.position.y = -5.04;
    grid.material.transparent = true;
    grid.material.opacity = 0.42;
    scene.add(grid);

    const starPositions = new Float32Array(280 * 3);
    for (let i = 0; i < 280; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 36;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 17;
      starPositions[i * 3 + 2] = -5 - Math.random() * 18;
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0x8cc4d0, size: 0.055, transparent: true, opacity: 0.7, depthWrite: false }));
    scene.add(stars);

    const positions = new Map(nos.map((no) => [no.r.id, POSICAO(no, maxDepth)]));
    const routeIds = new Set((rota || []).map((item) => item.id));
    const routeEdges = new Set((rota || []).slice(1).map((item) => `${item.origem_id}:${item.id}`));
    const curves = [];
    const nodes = [];

    arestas.forEach((edge) => {
      const from = positions.get(edge.de.r.id);
      const to = positions.get(edge.para.r.id);
      if (!from || !to) return;
      const curve = curvaEntre(from, to);
      const active = !rota || routeEdges.has(`${edge.de.r.id}:${edge.para.r.id}`);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 28, active ? 0.035 : 0.018, 6, false),
        new THREE.MeshBasicMaterial({ color: active ? 0x34dbe5 : 0x38515a, transparent: true, opacity: active ? 0.82 : 0.18, blending: THREE.AdditiveBlending })
      );
      scene.add(tube);
      curves.push({ curve, active, pulse: null });
      if (active) {
        const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), new THREE.MeshBasicMaterial({ color: 0x9b7cff, transparent: true, opacity: 0.9 }));
        scene.add(pulse);
        curves[curves.length - 1].pulse = pulse;
      }
    });

    nos.forEach((no) => {
      const pos = positions.get(no.r.id);
      const color = corPara(no.r.cor);
      const active = !rota || routeIds.has(no.r.id);
      const group = new THREE.Group();
      group.position.copy(pos);
      group.userData.id = no.r.id;
      const estabilidade = Math.max(0, Math.min(100, Number(no.r.estabilidade) || 50));
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.22 + estabilidade / 360, 20, 20),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: active ? 0.68 : 0.12, roughness: 0.24, metalness: 0.58, transparent: true, opacity: active ? 1 : 0.3 })
      );
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.62 + estabilidade / 240, 0.022, 8, 40),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: active ? 0.75 : 0.16, blending: THREE.AdditiveBlending })
      );
      ring.rotation.x = Math.PI / 2;
      group.add(sphere, ring);
      scene.add(group);
      nodes.push({ group, ring, id: no.r.id, baseY: pos.y, active, phase: Math.random() * Math.PI * 2 });
    });

    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(width, height), 1.15, 0.7, 0.45));
    composer.addPass(new OutputPass());

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let ultimoHover = null;
    const onPointerMove = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(nodes.map((node) => node.group.children[0]), false);
      renderer.domElement.style.cursor = hits.length ? "pointer" : "grab";
      const id = hits[0]?.object.parent?.userData.id || null;
      if (id && id !== ultimoHover) {
        ultimoHover = id;
        const no = nos.find((item) => item.r.id === id);
        Som.mapaFoco(no?.d || 0);
      }
      if (!id) ultimoHover = null;
    };
    const onClick = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(nodes.map((node) => node.group.children[0]), false);
      if (hits[0]?.object.parent?.userData.id) {
        const id = hits[0].object.parent.userData.id;
        const no = nos.find((item) => item.r.id === id);
        Som.mapaSelecionar(no?.d || 0);
        selecionarRef.current?.(id);
      }
    };
    const onControlsStart = () => Som.mapaFoco(0);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("click", onClick);
    controls.addEventListener("start", onControlsStart);

    let raf;
    let t = 0;
    const animate = () => {
      t += 0.016;
      stars.rotation.y = Math.sin(t * 0.08) * 0.025;
      nodes.forEach((node) => {
        node.group.position.y = node.baseY + Math.sin(t * 1.2 + node.phase) * 0.08;
        node.ring.rotation.z += node.active ? 0.006 : 0.002;
        node.ring.scale.setScalar(1 + Math.sin(t * 1.6 + node.phase) * 0.05);
      });
      curves.forEach((entry, index) => {
        if (entry.pulse) entry.pulse.position.copy(entry.curve.getPointAt((t * 0.08 + index * 0.13) % 1));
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
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("click", onClick);
      controls.removeEventListener("start", onControlsStart);
      controls.dispose();
      starGeometry.dispose();
      floor.geometry.dispose();
      floor.material.dispose();
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, [nos, arestas, maxDepth, rota]);

  return <div ref={mountRef} className="h-[520px] w-full touch-none" aria-label="Mapa 3D das fases encadeadas" />;
}
