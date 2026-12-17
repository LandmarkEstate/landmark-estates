import * as THREE from "https://esm.sh/three@0.161.0";
import { GLTFLoader } from "https://esm.sh/three@0.161.0/examples/jsm/loaders/GLTFLoader.js";

(() => {
  "use strict";

  const host = document.querySelector(".editorial-hero-visual");
  const canvas = document.getElementById("editorialHero3D");
  if (!host || !canvas) return;
  host.dataset.hero3dState = "loading";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  let renderer;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: !coarsePointer,
      powerPreference: "low-power"
    });
  } catch (error) {
    host.dataset.hero3dState = "fallback-webgl";
    console.warn("Landmark Estates hero: WebGL unavailable; retaining the original hero image.", error);
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarsePointer ? 1.15 : 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  const target = new THREE.Vector3(0, 0.9, 0);

  scene.add(new THREE.HemisphereLight(0xeaf2ff, 0x514537, 1.55));

  const key = new THREE.DirectionalLight(0xffe0b1, 2.45);
  key.position.set(-4, 8, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(coarsePointer ? 512 : 1024, coarsePointer ? 512 : 1024);
  key.shadow.camera.left = -8;
  key.shadow.camera.right = 8;
  key.shadow.camera.top = 8;
  key.shadow.camera.bottom = -8;
  key.shadow.bias = -0.00018;
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xb6d4ed, 1.0);
  fill.position.set(5, 4, -5);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xf3c987, 0.85);
  rim.position.set(1, 5, -7);
  scene.add(rim);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.ShadowMaterial({ opacity: 0.22 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.025;
  ground.receiveShadow = true;
  scene.add(ground);

  let modelRoot = null;
  let frame = 0;
  let previousTime = 0;
  let inView = true;
  let pointerX = 0;
  let pointerY = 0;
  let scrollProgress = 0;
  let baseDistance = 10;
  let modelRadius = 0;

  const loader = new GLTFLoader();
  loader.load(
    "./modern-house-exterior.glb",
    (gltf) => {
      modelRoot = gltf.scene;
      let meshCount = 0;
      modelRoot.traverse((node) => {
        if (node.isMesh) meshCount += 1;
        if (!node.isMesh) return;
        node.castShadow = true;
        node.receiveShadow = true;
        if (Array.isArray(node.material)) {
          node.material = node.material.map((mat) => {
            const clone = mat.clone();
            if ("envMapIntensity" in clone) clone.envMapIntensity = 1.15;
            return clone;
          });
        } else if (node.material) {
          node.material = node.material.clone();
          if ("envMapIntensity" in node.material) node.material.envMapIntensity = 1.15;
        }
      });

      if (!meshCount) {
        host.dataset.hero3dState = "fallback-empty-model";
        console.warn("Landmark Estates hero: the GLB loaded but contained no renderable meshes.");
        return;
      }

      const bounds = new THREE.Box3().setFromObject(modelRoot);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      const maxDimension = Math.max(size.x, size.y, size.z);
      if (!Number.isFinite(maxDimension) || maxDimension <= 0) {
        host.dataset.hero3dState = "fallback-invalid-model";
        console.warn("Landmark Estates hero: the house model has invalid dimensions.");
        return;
      }

      // Pull the architectural model back from the camera so the full roofline and facade remain visible.
      const scale = 3.55 / maxDimension;
      modelRoot.scale.setScalar(scale);
      modelRoot.position.set(
        -center.x * scale,
        -bounds.min.y * scale,
        -center.z * scale
      );
      scene.add(modelRoot);

      const scaledSize = size.multiplyScalar(scale);
      modelRadius = Math.max(scaledSize.x, scaledSize.y, scaledSize.z) * 0.5;
      const narrow = host.clientWidth < 700;
      camera.fov = narrow ? 39 : 34;
      camera.updateProjectionMatrix();
      baseDistance = Math.max(narrow ? 13.0 : 11.5, modelRadius / Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * (narrow ? 2.10 : 2.05));
      // Keep the model to the right of the headline and leave clear breathing room around it.
      target.set(narrow ? 0 : -0.85, Math.max(0.55, scaledSize.y * 0.42), 0);
      const horizontalOffset = narrow ? 0.06 : 0.82;
      camera.position.set(target.x + baseDistance * horizontalOffset, target.y + baseDistance * 0.42, target.z + baseDistance);
      camera.lookAt(target);
      host.dataset.hero3dState = "ready";
      host.dataset.hero3dMeshes = String(meshCount);
      host.classList.add("hero-3d-ready");
      resize();
      renderOnce();
    },
    undefined,
    (error) => {
      host.dataset.hero3dState = "fallback-load-error";
      console.warn("Landmark Estates hero: could not load modern-house-exterior.glb; retaining the original hero image.", error);
    }
  );

  function resize() {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = width < 700 ? 39 : 34;
    camera.updateProjectionMatrix();
    if (modelRoot && modelRadius) {
      const narrow = width < 700;
      baseDistance = Math.max(narrow ? 13.0 : 11.5, modelRadius / Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * (narrow ? 2.10 : 2.05));
      target.x = narrow ? 0 : -0.85;
      const horizontalOffset = narrow ? 0.06 : 0.82;
      camera.position.set(target.x + baseDistance * horizontalOffset, target.y + baseDistance * 0.42, target.z + baseDistance);
      camera.lookAt(target);
      renderOnce();
    }
  }

  function renderOnce() {
    renderer.render(scene, camera);
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  resize();

  const visibilityObserver = new IntersectionObserver((entries) => {
    inView = entries[0]?.isIntersecting ?? true;
    if (inView && !reducedMotion && !document.hidden && !frame) {
      previousTime = 0;
      frame = requestAnimationFrame(animate);
    }
    if (!inView && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      renderOnce();
    }
  }, { threshold: 0.05 });
  visibilityObserver.observe(host);

  function animate(time) {
    frame = 0;
    if (!inView || document.hidden) return;
    const delta = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 0;
    previousTime = time;

    if (modelRoot) {
      const t = time * 0.00012;
      const orbit = Math.sin(t) * 0.055;
      const horizontalOffset = host.clientWidth < 700 ? 0.06 : 0.82;
      const desiredX = target.x + baseDistance * horizontalOffset + Math.sin(orbit + pointerX * 0.035) * baseDistance * 0.025;
      const desiredZ = target.z + baseDistance * Math.cos(orbit + pointerX * 0.035);
      const desiredY = target.y + baseDistance * (0.42 + pointerY * 0.018) - scrollProgress * 0.18;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredX, 1.35, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredY, 1.35, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredZ, 1.35, delta);
      camera.lookAt(target);
      modelRoot.rotation.y = Math.sin(t * 0.7) * 0.012;
    }

    renderer.render(scene, camera);
    frame = requestAnimationFrame(animate);
  }

  if (!reducedMotion) {
    frame = requestAnimationFrame(animate);
    if (!coarsePointer) {
      host.addEventListener("pointermove", (event) => {
        const rect = host.getBoundingClientRect();
        pointerX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
        pointerY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      }, { passive: true });
      host.addEventListener("pointerleave", () => {
        pointerX = 0;
        pointerY = 0;
      }, { passive: true });
    }
    window.addEventListener("scroll", () => {
      const rect = host.getBoundingClientRect();
      scrollProgress = THREE.MathUtils.clamp(-rect.top / Math.max(1, rect.height), 0, 1);
    }, { passive: true });
  } else {
    renderOnce();
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else if (!document.hidden && inView && !reducedMotion && !frame) {
      previousTime = 0;
      frame = requestAnimationFrame(animate);
    } else if (!document.hidden && reducedMotion) {
      renderOnce();
    }
  });

  window.addEventListener("pagehide", () => {
    visibilityObserver.disconnect();
    resizeObserver.disconnect();
    if (frame) cancelAnimationFrame(frame);
    renderer.dispose();
  }, { once: true });
})();
