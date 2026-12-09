import * as THREE from "https://esm.sh/three@0.161.0";
import { GLTFLoader } from "https://esm.sh/three@0.161.0/examples/jsm/loaders/GLTFLoader.js";

(() => {
  const host = document.querySelector(".le-process-art");
  const stage = document.getElementById("leProcessStage");
  const canvas = document.getElementById("leProperty3D");
  const fallback = host?.querySelector(".le-property-model");
  if (!host || !stage || !canvas) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = new THREE.Scene();
  scene.background = null;
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(7.8, 6.2, 8.8);
  camera.lookAt(0, 0.6, 0);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch (error) {
    console.warn("3D preview unavailable; showing the illustrated fallback.", error);
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  scene.add(new THREE.HemisphereLight(0xe9f1ff, 0x24372d, 2.0));
  const key = new THREE.DirectionalLight(0xffe1ae, 3.2);
  key.position.set(5, 9, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x91b9d2, 1.6);
  rim.position.set(-6, 4, -5);
  scene.add(rim);

  const site = new THREE.Group();
  scene.add(site);
  const makeMat = (color, roughness = 0.82, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const landMat = makeMat("#355342");
  const roadMat = makeMat("#c6b18c");
  const plotMat = makeMat("#d6b36a", 0.65, 0.18);
  const serviceMat = new THREE.MeshStandardMaterial({ color: "#e9c879", emissive: "#8b6226", emissiveIntensity: 0.45 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.22, 6.8), landMat);
  base.position.y = -0.12;
  site.add(base);

  const layout = new THREE.Group(); site.add(layout);
  const roads = new THREE.Group(); layout.add(roads);
  function road(x, z, w, d) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.035, d), roadMat);
    mesh.position.set(x, 0.015, z); roads.add(mesh);
  }
  road(0, 0, 0.72, 6.5);
  road(0, 0, 6.5, 0.72);
  road(-2.0, 0, 0.42, 6.5);
  road(2.0, 0, 0.42, 6.5);

  const plots = new THREE.Group(); layout.add(plots);
  const plotPositions = [];
  for (let x = -2.65; x <= 2.66; x += 1.32) {
    for (let z = -2.65; z <= 2.66; z += 1.32) {
      if (Math.abs(x) < 0.7 || Math.abs(z) < 0.7) continue;
      const pad = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.045, 1.12), makeMat("#637c63"));
      pad.position.set(x, 0.03, z); plots.add(pad);
      plotPositions.push([x, z]);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.025, 0.025), plotMat);
      edge.position.set(x, 0.07, z - 0.56); plots.add(edge);
    }
  }

  const infrastructure = new THREE.Group(); site.add(infrastructure);
  for (const [x, z] of [[-2.7,-2.7],[2.7,-2.7],[-2.7,2.7],[2.7,2.7],[0,-2.7],[0,2.7]]) {
    const lamp = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.025,0.72,8), makeMat("#d5d9dc",0.45,0.5));
    pole.position.y = 0.38;
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.075,10,8), new THREE.MeshBasicMaterial({color:"#f4d99a"}));
    glow.position.y = 0.77;
    lamp.add(pole, glow); lamp.position.set(x,0,z); infrastructure.add(lamp);
  }
  const serviceLines = new THREE.Group(); site.add(serviceLines);
  for (const z of [-2.1, 2.1]) {
    const pipe = new THREE.Mesh(new THREE.BoxGeometry(5.7,0.025,0.035), serviceMat);
    pipe.position.set(0,0.13,z); serviceLines.add(pipe);
  }

  const houseLayer = new THREE.Group(); site.add(houseLayer);
  const loader = new GLTFLoader();
  loader.load("assets/modern-house-exterior.glb", (gltf) => {
    const model = gltf.scene;
    model.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.material) {
          obj.material = obj.material.clone();
          if ("roughness" in obj.material) obj.material.roughness = Math.max(0.42, obj.material.roughness ?? 0.7);
        }
      }
    });
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = 2.15 / Math.max(size.x, size.z, size.y);
    model.scale.setScalar(scale);
    model.position.set(-center.x * scale, -box.min.y * scale + 0.08, -center.z * scale);
    houseLayer.add(model);
    host.classList.add("has-real-3d");
    if (fallback) fallback.setAttribute("aria-hidden", "true");
  }, undefined, (error) => {
    console.warn("Could not load assets/modern-house-exterior.glb. Upload the model to that exact path.", error);
  });

  const stageLayers = [site, layout, plots, infrastructure, houseLayer];
  function setStage(index) {
    const offsets = [
      [0, -1.7, -2.7, -3.7, -4.5],
      [0, -0.85, -1.7, -2.5, -3.2],
      [0, -0.3, -0.8, -1.5, -2.1],
      [0, -0.08, -0.25, -0.55, -1.0],
      [0, 0, 0, 0, 0]
    ][index] || [0,0,0,0,0];
    stageLayers.forEach((group, i) => {
      group.position.y = offsets[i];
      group.visible = !(index === 0 && i > 0);
      if (index === 1 && i > 2) group.visible = false;
      if (index === 2 && i > 3) group.visible = false;
    });
    if (index < 4) {
      layout.visible = index >= 1;
      plots.visible = index >= 2;
      infrastructure.visible = index >= 3;
      houseLayer.visible = index >= 4;
    } else {
      layout.visible = plots.visible = infrastructure.visible = houseLayer.visible = true;
    }
  }
  setStage(Number(stage.dataset.stage || 4));
  new MutationObserver(() => setStage(Number(stage.dataset.stage || 4))).observe(stage, {attributes:true, attributeFilter:["data-stage"]});

  const resize = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  let frame = 0;
  function render() {
    renderer.render(scene, camera);
    if (!reducedMotion) {
      site.rotation.y = Math.sin(performance.now() * 0.00012) * 0.035;
      frame = requestAnimationFrame(render);
    }
  }
  render();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && frame) cancelAnimationFrame(frame);
    else if (!document.hidden && !reducedMotion) render();
  });
})();
