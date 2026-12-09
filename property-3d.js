
import * as THREE from "https://esm.sh/three@0.161.0";
import { GLTFLoader } from "https://esm.sh/three@0.161.0/examples/jsm/loaders/GLTFLoader.js";

(() => {
  const host = document.querySelector(".le-process-art");
  const stageElement = document.getElementById("leProcessStage");
  const canvas = document.getElementById("leProperty3D");
  const fallback = host?.querySelector(".le-property-model");

  if (!host || !stageElement || !canvas) {
    console.warn("Landmark Estates 3D section was not found.");
    return;
  }

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  // SCENE
  const scene = new THREE.Scene();
  scene.background = null;

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(7.8, 6.2, 8.8);
  camera.lookAt(0, 0.6, 0);

  let renderer;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true
    });
  } catch (error) {
    console.warn("WebGL is unavailable. Showing fallback artwork.", error);
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  // LIGHTING
  scene.add(
    new THREE.HemisphereLight(0xe9f1ff, 0x24372d, 2.0)
  );

  const keyLight = new THREE.DirectionalLight(0xffe1ae, 3.2);
  keyLight.position.set(5, 9, 6);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x91b9d2, 1.6);
  rimLight.position.set(-6, 4, -5);
  scene.add(rimLight);

  // MATERIALS
  const material = (color, roughness = 0.82, metalness = 0) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness
    });

  const landMaterial = material("#355342");
  const roadMaterial = material("#c6b18c");
  const plotMaterial = material("#d6b36a", 0.65, 0.18);

  const serviceMaterial = new THREE.MeshStandardMaterial({
    color: "#e9c879",
    emissive: "#8b6226",
    emissiveIntensity: 0.45
  });

  // MAIN PROPERTY GROUP
  const property = new THREE.Group();
  scene.add(property);

  // LAND
  const land = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.22, 6.8),
    landMaterial
  );

  land.position.y = -0.12;
  property.add(land);

  // ROAD AND LAYOUT
  const layout = new THREE.Group();
  property.add(layout);

  function addRoad(x, z, width, depth) {
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.035, depth),
      roadMaterial
    );

    road.position.set(x, 0.015, z);
    layout.add(road);
  }

  addRoad(0, 0, 0.72, 6.5);
  addRoad(0, 0, 6.5, 0.72);
  addRoad(-2.0, 0, 0.42, 6.5);
  addRoad(2.0, 0, 0.42, 6.5);

  // RESIDENTIAL PLOTS
  const plots = new THREE.Group();
  layout.add(plots);

  for (let x = -2.65; x <= 2.66; x += 1.32) {
    for (let z = -2.65; z <= 2.66; z += 1.32) {
      if (Math.abs(x) < 0.7 || Math.abs(z) < 0.7) continue;

      const plot = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 0.045, 1.12),
        material("#637c63")
      );

      plot.position.set(x, 0.03, z);
      plots.add(plot);

      const border = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.025, 0.025),
        plotMaterial
      );

      border.position.set(x, 0.07, z - 0.56);
      plots.add(border);
    }
  }

  // INFRASTRUCTURE
  const infrastructure = new THREE.Group();
  property.add(infrastructure);

  // STREET LIGHTS
  const lampPositions = [
    [-2.7, -2.7],
    [2.7, -2.7],
    [-2.7, 2.7],
    [2.7, 2.7],
    [0, -2.7],
    [0, 2.7]
  ];

  lampPositions.forEach(([x, z]) => {
    const lamp = new THREE.Group();

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.025, 0.72, 8),
      material("#d5d9dc", 0.45, 0.5)
    );

    pole.position.y = 0.38;

    const light = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 10, 8),
      new THREE.MeshBasicMaterial({ color: "#f4d99a" })
    );

    light.position.y = 0.77;

    lamp.add(pole, light);
    lamp.position.set(x, 0, z);
    infrastructure.add(lamp);
  });

  // UNDERGROUND SERVICE LINES
  for (const z of [-2.1, 2.1]) {
    const pipe = new THREE.Mesh(
      new THREE.BoxGeometry(5.7, 0.025, 0.035),
      serviceMaterial
    );

    pipe.position.set(0, 0.13, z);
    infrastructure.add(pipe);
  }

  // TREES
  const trees = new THREE.Group();
  infrastructure.add(trees);

  const trunkMaterial = material("#76513a");
  const leafMaterial = material("#496e4c");

  const treePositions = [
    [-2.8, -1.1],
    [2.8, 1.1],
    [-1.2, 2.8],
    [1.2, -2.8]
  ];

  treePositions.forEach(([x, z]) => {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.09, 0.42, 8),
      trunkMaterial
    );

    trunk.position.set(x, 0.21, z);

    const leaves = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 12, 10),
      leafMaterial
    );

    leaves.position.set(x, 0.55, z);

    trees.add(trunk, leaves);
  });

  // 3D HOUSE MODEL
  const houseLayer = new THREE.Group();
  property.add(houseLayer);

  const loader = new GLTFLoader();

  loader.load(
    "./modern-house-exterior.glb",

    (gltf) => {
      const model = gltf.scene;

      model.traverse((object) => {
        if (object.isMesh) {
          object.castShadow = true;
          object.receiveShadow = true;

          if (object.material) {
            object.material = object.material.clone();

            if ("roughness" in object.material) {
              object.material.roughness = Math.max(
                0.42,
                object.material.roughness ?? 0.7
              );
            }
          }
        }
      });

      const bounds = new THREE.Box3().setFromObject(model);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());

      const largestDimension = Math.max(size.x, size.y, size.z);

      if (!largestDimension) {
        console.warn("The 3D house model has invalid dimensions.");
        return;
      }

      const scale = 2.15 / largestDimension;

      model.scale.setScalar(scale);

      model.position.set(
        -center.x * scale,
        -bounds.min.y * scale + 0.08,
        -center.z * scale
      );

      houseLayer.add(model);

      host.classList.add("has-real-3d");

      if (fallback) {
        fallback.setAttribute("aria-hidden", "true");
      }
    },

    undefined,

    (error) => {
      console.warn(
        "Could not load modern-house-exterior.glb. Check the file location and filename.",
        error
      );
    }
  );

  // FIVE ANIMATION STAGES
  // 0 = Land
  // 1 = Layout
  // 2 = Residential plots
  // 3 = Infrastructure
  // 4 = Completed property

  const stagePositions = [
    [0, -1.7, -2.7, -3.7, -4.5],
    [0, -0.85, -1.7, -2.5, -3.2],
    [0, -0.3, -0.8, -1.5, -2.1],
    [0, -0.08, -0.25, -0.55, -1.0],
    [0, 0, 0, 0, 0]
  ];

  const animatedGroups = [
    property,
    layout,
    plots,
    infrastructure,
    houseLayer
  ];

  let activeStage = 4;
  let currentPositions = [0, 0, 0, 0, 0];
  let targetPositions = [0, 0, 0, 0, 0];

  function updateStageVisibility(index) {
    layout.visible = index >= 1;
    plots.visible = index >= 2;
    infrastructure.visible = index >= 3;
    houseLayer.visible = index >= 4;
  }

  function setStage(index) {
    index = Math.max(0, Math.min(4, Math.round(index)));

    activeStage = index;
    targetPositions = [...stagePositions[index]];

    updateStageVisibility(index);

    if (reducedMotion) {
      currentPositions = [...targetPositions];

      animatedGroups.forEach((group, i) => {
        group.position.y = currentPositions[i];
      });

      renderer.render(scene, camera);
    }
  }

  // READ THE CURRENT STAGE FROM THE WEBSITE
  setStage(Number(stageElement.dataset.stage ?? 4));

  // WATCH FOR STAGE CHANGES
  const stageObserver = new MutationObserver(() => {
    const newStage = Number(stageElement.dataset.stage ?? 4);

    if (Number.isFinite(newStage)) {
      setStage(newStage);
    }
  });

  stageObserver.observe(stageElement, {
    attributes: true,
    attributeFilter: ["data-stage"]
  });

  // RESPONSIVE CANVAS
  function resize() {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);

    renderer.setSize(width, height, false);

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  resize();

  // SMOOTH FRAME-BY-FRAME ANIMATION
  let animationFrame = 0;
  let previousTime = 0;

  function animate(time = 0) {
    animationFrame = requestAnimationFrame(animate);

    const delta = previousTime
      ? Math.min((time - previousTime) / 1000, 0.05)
      : 0;

    previousTime = time;

    if (!reducedMotion) {
      animatedGroups.forEach((group, index) => {
        currentPositions[index] = THREE.MathUtils.damp(
          currentPositions[index],
          targetPositions[index],
          5,
          delta
        );

        group.position.y = currentPositions[index];
      });

      // Subtle cinematic camera movement
      property.rotation.y = Math.sin(time * 0.00012) * 0.035;
    }

    renderer.render(scene, camera);
  }

  if (reducedMotion) {
    renderer.render(scene, camera);
  } else {
    animate();
  }

  // PAUSE WHEN THE USER LEAVES THE PAGE
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      }
    } else if (!reducedMotion && !animationFrame) {
      previousTime = 0;
      animate();
    }
  });

  // CLEANUP ON PAGE EXIT
  window.addEventListener("pagehide", () => {
    stageObserver.disconnect();
    resizeObserver.disconnect();

    if (animationFrame) {
      cancelAnimationFrame(animationFrame);
    }

    renderer.dispose();
  });

})();
