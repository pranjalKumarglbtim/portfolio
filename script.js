// ============================================
//  PRANJAL KUMAR - 3D PORTFOLIO
//  Three.js r158 ES6 Module | Anime/Cel-Shaded
// ============================================

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// ============================================
//  CONFIG & STATE
// ============================================
let CONFIG = null;
let currentZone = 0;
let scrollProgress = 0;
let targetScrollProgress = 0;
const TOTAL_PATH_LENGTH = 300;

const ZONES = [
  { id: 0, name: 'INTRO',      startZ:    0, endZ:  -25, color: '#a29bfe' },
  { id: 1, name: 'ABOUT',      startZ:  -25, endZ:  -65, color: '#00cec9' },
  { id: 2, name: 'EXPERIENCE', startZ:  -65, endZ: -115, color: '#74b9ff' },
  { id: 3, name: 'PROJECTS',   startZ: -115, endZ: -175, color: '#00cec9' },
  { id: 4, name: 'SKILLS',     startZ: -175, endZ: -225, color: '#fd79a8' },
  { id: 5, name: 'EDUCATION',  startZ: -225, endZ: -265, color: '#fdcb6e' },
  { id: 6, name: 'CONTACT',    startZ: -265, endZ: -300, color: '#55efc4' },
];

// ============================================
//  PATH FUNCTION
// ============================================
function getPathX(z) {
  return Math.sin(z * 0.05) * 12 + Math.sin(z * 0.02) * 5;
}

function getPathPosition(z) {
  return new THREE.Vector3(getPathX(z), 0, z);
}

// ============================================
//  SCENE GLOBALS
// ============================================
let scene, camera, renderer, composer;
let character, characterGroup;
let clock;
let animMixer = null;
let walkCycle = 0;

// Camera control
const camState = {
  distance: 15,
  height: 6,
  angle: 0,
  targetAngle: 0,
  smoothFactor: 0.05,
  isDragging: false,
  lastMouseX: 0,
  lastMouseY: 0,
};

// Character parts for animation
const charParts = {};

// ============================================
//  ANIME MATERIAL FACTORY
// ============================================
function createAnimeMaterial(color, opts = {}) {
  const gradientMap = createToonGradient();
  return new THREE.MeshToonMaterial({
    color: new THREE.Color(color),
    gradientMap,
    ...opts,
  });
}

function createToonGradient() {
  const colors = new Uint8Array(3);
  colors[0] = 80;   // dark
  colors[1] = 150;  // mid
  colors[2] = 255;  // light

  const gradientMap = new THREE.DataTexture(colors, 3, 1, THREE.RedFormat);
  gradientMap.needsUpdate = true;
  return gradientMap;
}

function createEmissiveMaterial(color, emissive, emissiveIntensity = 1) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    emissive: new THREE.Color(emissive),
    emissiveIntensity,
    roughness: 0.3,
    metalness: 0.2,
  });
}

// ============================================
//  OUTLINE TECHNIQUE (Inverted Hull)
// ============================================
function addOutline(mesh, thickness = 0.02, color = 0x000000) {
  const outlineMat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.BackSide,
  });

  let outlineGeo;
  if (mesh.geometry) {
    outlineGeo = mesh.geometry.clone();
  } else {
    return;
  }

  const outline = new THREE.Mesh(outlineGeo, outlineMat);
  outline.scale.multiplyScalar(1 + thickness);
  outline.renderOrder = -1;
  mesh.add(outline);
  return outline;
}

function addOutlineToGroup(group, thickness = 0.02) {
  group.traverse(child => {
    if (child.isMesh && child.geometry) {
      addOutline(child, thickness);
    }
  });
}

// ============================================
//  LOADING & INITIALIZATION
// ============================================
async function loadConfig() {
  try {
    const response = await fetch('./config.json');
    CONFIG = await response.json();
  } catch (e) {
    console.error('Failed to load config.json:', e);
    CONFIG = getDefaultConfig();
  }
}

function getDefaultConfig() {
  return {
    personal: { name: 'Portfolio', title: 'Developer', bio: ['Welcome!'], stats: [] },
    experience: [], projects: [], skills: [], education: [],
    certifications: [], contact: { greeting: 'Hello!', message: '', links: [] }
  };
}

async function init() {
  updateLoadingStatus('Loading configuration...', 10);
  await loadConfig();

  updateLoadingStatus('Initializing renderer...', 25);
  setupRenderer();

  updateLoadingStatus('Building scene...', 40);
  setupScene();

  updateLoadingStatus('Creating world zones...', 55);
  buildWorld();

  updateLoadingStatus('Spawning character...', 70);
  createCharacter();

  updateLoadingStatus('Setting up particles...', 80);
  createParticles();

  updateLoadingStatus('Configuring post-processing...', 88);
  setupPostProcessing();

  updateLoadingStatus('Building UI panels...', 94);
  buildUI();

  updateLoadingStatus('Starting experience...', 100);

  setTimeout(() => {
    hideLoadingScreen();
    showCinematicIntro();
  }, 600);

  setupEventListeners();
  animate();
}

// ============================================
//  RENDERER SETUP
// ============================================
function setupRenderer() {
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });

  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  document.getElementById('canvas-container').appendChild(renderer.domElement);

  clock = new THREE.Clock();
}

// ============================================
//  SCENE SETUP
// ============================================
function setupScene() {
  scene = new THREE.Scene();

  // Gradient sky via background color + fog
  scene.background = new THREE.Color(0x0f0c29);
  scene.fog = new THREE.FogExp2(0x1a1a2e, 0.008);

  // Camera
  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 500);
  camera.position.set(0, 8, 15);

  // Sky gradient (background mesh)
  createSkyBackground();

  // Lighting
  setupLighting();
}

function createSkyBackground() {
  // Large sphere with gradient shader
  const skyGeo = new THREE.SphereGeometry(450, 32, 16);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      topColor: { value: new THREE.Color(0x0f0c29) },
      midColor: { value: new THREE.Color(0x302b63) },
      bottomColor: { value: new THREE.Color(0x24243e) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float y = normalize(vWorldPos).y;
        vec3 col;
        if (y > 0.0) {
          col = mix(midColor, topColor, y);
        } else {
          col = mix(midColor, bottomColor, -y);
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);
}

function setupLighting() {
  // Bright ambient for flat anime look
  const ambient = new THREE.AmbientLight(0xffffff, 0.7);
  scene.add(ambient);

  // Main directional light
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
  dirLight.position.set(10, 20, 10);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  dirLight.shadow.camera.near = 0.5;
  dirLight.shadow.camera.far = 200;
  dirLight.shadow.camera.left = -50;
  dirLight.shadow.camera.right = 50;
  dirLight.shadow.camera.top = 50;
  dirLight.shadow.camera.bottom = -50;
  scene.add(dirLight);

  // Rim light (anime style)
  const rimLight = new THREE.DirectionalLight(0xa29bfe, 0.5);
  rimLight.position.set(-10, 5, -10);
  scene.add(rimLight);

  // Fill light
  const fillLight = new THREE.DirectionalLight(0x74b9ff, 0.3);
  fillLight.position.set(0, -5, 10);
  scene.add(fillLight);
}

// ============================================
//  POST PROCESSING
// ============================================
function setupPostProcessing() {
  composer = new EffectComposer(renderer);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    1.2,  // strength
    0.5,  // radius
    0.2   // threshold
  );
  composer.addPass(bloomPass);
}

// ============================================
//  WORLD BUILDING
// ============================================
function buildWorld() {
  createGround();
  createZone0_Intro();
  createZone1_About();
  createZone2_Experience();
  createZone3_Projects();
  createZone4_Skills();
  createZone5_Education();
  createZone6_Contact();
}

// ---- Ground ----
function createGround() {
  const segments = 200;
  const groundGeo = new THREE.PlaneGeometry(40, TOTAL_PATH_LENGTH, 20, segments);
  groundGeo.rotateX(-Math.PI / 2);

  // Deform vertices to follow path curve
  const pos = groundGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i) - TOTAL_PATH_LENGTH / 2;
    const pathX = getPathX(z);
    const x = pos.getX(i);
    pos.setX(i, x + pathX);
    // Subtle undulation
    pos.setY(i, Math.sin(x * 0.3 + z * 0.1) * 0.2);
  }
  pos.needsUpdate = true;
  groundGeo.computeVertexNormals();

  const groundMat = createAnimeMaterial(0x1a1a3e);
  groundMat.color.set(0x1a1a3e);

  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.z = -TOTAL_PATH_LENGTH / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Path strip
  const pathGeo = new THREE.PlaneGeometry(4, TOTAL_PATH_LENGTH, 4, segments);
  pathGeo.rotateX(-Math.PI / 2);

  const pathPos = pathGeo.attributes.position;
  for (let i = 0; i < pathPos.count; i++) {
    const z = pathPos.getZ(i) - TOTAL_PATH_LENGTH / 2;
    const pathX = getPathX(z);
    const x = pathPos.getX(i);
    pathPos.setX(i, x + pathX);
    pathPos.setY(i, 0.02);
  }
  pathPos.needsUpdate = true;
  pathGeo.computeVertexNormals();

  const pathMat = createAnimeMaterial(0x2d2b55);
  const pathMesh = new THREE.Mesh(pathGeo, pathMat);
  pathMesh.position.z = -TOTAL_PATH_LENGTH / 2;
  pathMesh.receiveShadow = true;
  scene.add(pathMesh);
}

// ---- Zone 0: Intro (0 → -25) ----
function createZone0_Intro() {
  const z = -12;
  const x = getPathX(z);

  // Main platform
  const platGeo = new THREE.CylinderGeometry(6, 7, 0.5, 8);
  const platMat = createAnimeMaterial(0x2d2b55);
  const platform = new THREE.Mesh(platGeo, platMat);
  platform.position.set(x, -0.25, z);
  platform.castShadow = true;
  platform.receiveShadow = true;
  addOutline(platform, 0.02);
  scene.add(platform);

  // Cyan ring
  const ringGeo = new THREE.TorusGeometry(5, 0.15, 8, 64);
  const ringMat = createEmissiveMaterial(0x00cec9, 0x00cec9, 2);
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.set(x, 0.5, z);
  ring.userData = { type: 'ring', speed: 0.5, axis: 'y' };
  scene.add(ring);

  // Inner ring
  const innerRingGeo = new THREE.TorusGeometry(3, 0.08, 8, 48);
  const innerRingMat = createEmissiveMaterial(0xa29bfe, 0xa29bfe, 2);
  const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
  innerRing.position.set(x, 0.5, z);
  innerRing.rotation.x = Math.PI / 3;
  innerRing.userData = { type: 'ring', speed: -0.8, axis: 'y' };
  scene.add(innerRing);

  // Floating name orb
  const orbGeo = new THREE.SphereGeometry(0.6, 16, 16);
  const orbMat = createEmissiveMaterial(0xffd700, 0xffd700, 3);
  const orb = new THREE.Mesh(orbGeo, orbMat);
  orb.position.set(x, 3, z);
  orb.userData = { type: 'float', amplitude: 0.5, speed: 1.2, baseY: 3 };
  scene.add(orb);

  // Decorative pillars around platform
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const px = x + Math.cos(angle) * 5.5;
    const pz = z + Math.sin(angle) * 5.5;
    const pillarGeo = new THREE.CylinderGeometry(0.15, 0.15, 2, 6);
    const pillarMat = createAnimeMaterial(0xa29bfe);
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(px, 1, pz);
    addOutline(pillar, 0.03);
    scene.add(pillar);

    // Cap
    const capGeo = new THREE.SphereGeometry(0.2, 8, 8);
    const capMat = createEmissiveMaterial(0xa29bfe, 0xa29bfe, 1.5);
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(px, 2.2, pz);
    scene.add(cap);
  }

  // Wave animation planes
  for (let i = 0; i < 3; i++) {
    const waveGeo = new THREE.PlaneGeometry(12, 12, 20, 20);
    const waveMat = new THREE.MeshBasicMaterial({
      color: 0x00cec9,
      wireframe: true,
      transparent: true,
      opacity: 0.15 - i * 0.04,
    });
    const wave = new THREE.Mesh(waveGeo, waveMat);
    wave.rotation.x = -Math.PI / 2;
    wave.position.set(x, -0.1 + i * 0.5, z);
    wave.userData = { type: 'wave', index: i, time: i * 2 };
    scene.add(wave);
  }
}

// ---- Zone 1: About (-25 → -65) ----
function createZone1_About() {
  const zStart = -25;
  const zEnd = -65;

  // 12 Anime trees
  for (let i = 0; i < 12; i++) {
    const t = i / 12;
    const z = zStart + t * (zEnd - zStart) - 2;
    const x = getPathX(z) + (Math.random() > 0.5 ? 1 : -1) * (6 + Math.random() * 5);
    createAnimeTree(x, 0, z);
  }

  // 25 Green orbs
  for (let i = 0; i < 25; i++) {
    const z = zStart + Math.random() * (zEnd - zStart);
    const x = getPathX(z) + (Math.random() > 0.5 ? 1 : -1) * (3 + Math.random() * 8);
    const y = 0.5 + Math.random() * 3;
    const size = 0.2 + Math.random() * 0.4;

    const orbGeo = new THREE.SphereGeometry(size, 8, 8);
    const orbMat = createEmissiveMaterial(0x55efc4, 0x00b894, 1.5);
    const orb = new THREE.Mesh(orbGeo, orbMat);
    orb.position.set(x, y, z);
    orb.userData = {
      type: 'float',
      amplitude: 0.3 + Math.random() * 0.5,
      speed: 0.5 + Math.random() * 1.5,
      baseY: y,
      phase: Math.random() * Math.PI * 2,
    };
    scene.add(orb);
  }

  // Central about monument
  const z = (zStart + zEnd) / 2;
  const x = getPathX(z);

  const baseGeo = new THREE.BoxGeometry(3, 0.3, 3);
  const baseMat = createAnimeMaterial(0x2d2b55);
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.set(x - 9, 0.15, z);
  addOutline(base, 0.02);
  scene.add(base);

  const steleGeo = new THREE.BoxGeometry(1, 4, 1);
  const steleMat = createAnimeMaterial(0x6c5ce7);
  const stele = new THREE.Mesh(steleGeo, steleMat);
  stele.position.set(x - 9, 2.3, z);
  addOutline(stele, 0.02);
  scene.add(stele);

  const capGeo = new THREE.ConeGeometry(0.8, 1.5, 8);
  const capMat = createAnimeMaterial(0xa29bfe);
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.set(x - 9, 4.7, z);
  addOutline(cap, 0.02);
  scene.add(cap);

  // Floating leaf particles
  for (let i = 0; i < 15; i++) {
    const lz = zStart + Math.random() * (zEnd - zStart);
    const lx = getPathX(lz) + (Math.random() - 0.5) * 20;
    const ly = 1 + Math.random() * 8;
    const leafGeo = new THREE.TetrahedronGeometry(0.15 + Math.random() * 0.15);
    const leafMat = createEmissiveMaterial(0x00b894, 0x00b894, 0.5);
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(lx, ly, lz);
    leaf.userData = {
      type: 'leaf',
      speed: 0.3 + Math.random() * 0.5,
      rotSpeed: (Math.random() - 0.5) * 2,
      driftX: (Math.random() - 0.5) * 0.5,
      baseX: lx,
      baseY: ly,
      phase: Math.random() * Math.PI * 2,
    };
    scene.add(leaf);
  }
}

function createAnimeTree(x, y, z) {
  const group = new THREE.Group();

  // Trunk
  const trunkGeo = new THREE.CylinderGeometry(0.15, 0.25, 2, 6);
  const trunkMat = createAnimeMaterial(0x795548);
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 1;
  trunk.castShadow = true;
  addOutline(trunk, 0.03);
  group.add(trunk);

  // Foliage layers (anime style - stepped cones)
  const colors = [0x2ecc71, 0x27ae60, 0x1e8449];
  const layers = 3;
  for (let i = 0; i < layers; i++) {
    const radius = 1.8 - i * 0.3;
    const height = 1.5;
    const leafGeo = new THREE.ConeGeometry(radius, height, 7);
    const leafMat = createAnimeMaterial(colors[i]);
    const leafMesh = new THREE.Mesh(leafGeo, leafMat);
    leafMesh.position.y = 2.2 + i * 0.9;
    leafMesh.castShadow = true;
    addOutline(leafMesh, 0.03);
    group.add(leafMesh);
  }

  // Random scale variation
  const scale = 0.7 + Math.random() * 0.8;
  group.scale.set(scale, scale, scale);
  group.position.set(x, y, z);
  group.rotation.y = Math.random() * Math.PI * 2;
  scene.add(group);
  return group;
}

// ---- Zone 2: Experience (-65 → -115) ----
function createZone2_Experience() {
  const zStart = -65;
  const zEnd = -115;

  // 20 grey buildings
  const buildingData = [];
  for (let i = 0; i < 20; i++) {
    const t = i / 19;
    const z = zStart + t * (zEnd - zStart);
    const pathX = getPathX(z);
    const side = i % 2 === 0 ? 1 : -1;
    const dist = 8 + Math.random() * 7; // 8-15 units from path

    const bx = pathX + side * dist;
    const height = 3 + Math.random() * 8;
    const width = 1.5 + Math.random() * 2;
    const depth = 1.5 + Math.random() * 2;

    buildingData.push({ x: bx, z, height, width, depth });
    createBuilding(bx, 0, z, width, height, depth);
  }

  // Street lights
  for (let i = 0; i < 8; i++) {
    const t = (i + 0.5) / 8;
    const z = zStart + t * (zEnd - zStart);
    const pathX = getPathX(z);
    createStreetLight(pathX + 4, 0, z);
    createStreetLight(pathX - 4, 0, z);
  }
}

function createBuilding(x, y, z, width, height, depth) {
  const group = new THREE.Group();

  // Main body - scale 1.5x
  const bodyGeo = new THREE.BoxGeometry(width * 1.5, height * 1.5, depth * 1.5);
  const bodyMat = createAnimeMaterial(0x7f8c8d);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = (height * 1.5) / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  addOutline(body, 0.03);
  group.add(body);

  // Windows
  const rows = Math.floor(height / 1.5);
  const cols = Math.max(2, Math.floor(width));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (Math.random() > 0.3) {
        const winGeo = new THREE.BoxGeometry(0.25, 0.35, 0.05);
        const winMat = new THREE.MeshBasicMaterial({
          color: Math.random() > 0.4 ? 0xfff176 : 0x1a1a2e,
        });
        const win = new THREE.Mesh(winGeo, winMat);
        const wx = (c / (cols - 1) - 0.5) * width * 1.3;
        const wy = 0.8 + r * 1.8 + 0.5;
        win.position.set(wx, wy * 1.5, depth * 0.76);
        group.add(win);
      }
    }
  }

  // Roof feature
  const roofGeo = new THREE.BoxGeometry(width * 1.5 + 0.3, 0.3, depth * 1.5 + 0.3);
  const roofMat = createAnimeMaterial(0x636e72);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = height * 1.5 + 0.15;
  addOutline(roof, 0.02);
  group.add(roof);

  // Antenna/beacon
  if (Math.random() > 0.5) {
    const antGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.5, 4);
    const antMat = createAnimeMaterial(0x95a5a6);
    const ant = new THREE.Mesh(antGeo, antMat);
    ant.position.y = height * 1.5 + 1.05;
    group.add(ant);

    const beaconGeo = new THREE.SphereGeometry(0.12, 8, 8);
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff6b6b });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.y = height * 1.5 + 1.85;
    beacon.userData = { type: 'blink', speed: 1 + Math.random() * 2 };
    group.add(beacon);
  }

  group.position.set(x, y, z);
  group.rotation.y = Math.random() * 0.3 - 0.15;
  scene.add(group);
  return group;
}

function createStreetLight(x, y, z) {
  const group = new THREE.Group();

  const poleGeo = new THREE.CylinderGeometry(0.06, 0.08, 4, 6);
  const poleMat = createAnimeMaterial(0xb2bec3);
  const pole = new THREE.Mesh(poleGeo, poleMat);
  pole.position.y = 2;
  group.add(pole);

  const armGeo = new THREE.BoxGeometry(0.06, 0.06, 1);
  const arm = new THREE.Mesh(armGeo, poleMat);
  arm.position.set(0, 4, -0.5);
  group.add(arm);

  const lampGeo = new THREE.SphereGeometry(0.2, 8, 8);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff9c4 });
  const lamp = new THREE.Mesh(lampGeo, lampMat);
  lamp.position.set(0, 4, -1);
  group.add(lamp);

  // Point light for atmosphere
  const ptLight = new THREE.PointLight(0xfff9c4, 0.5, 8);
  ptLight.position.set(0, 4, -1);
  group.add(ptLight);

  group.position.set(x, y, z);
  scene.add(group);
}

// ---- Zone 3: Projects (-115 → -175) ----
function createZone3_Projects() {
  const zStart = -115;
  const zEnd = -175;

  // Holographic floor
  const floorGeo = new THREE.PlaneGeometry(30, Math.abs(zEnd - zStart), 20, 30);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshBasicMaterial({
    color: 0x00cec9,
    wireframe: true,
    transparent: true,
    opacity: 0.2,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  const floorZ = (zStart + zEnd) / 2;
  floor.position.set(getPathX(floorZ), 0.1, floorZ);
  floor.userData = { type: 'holoFloor' };
  scene.add(floor);

  // 6 Tech pillars with project display
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6;
    const z = zStart + t * (zEnd - zStart);
    const pathX = getPathX(z);
    const side = i % 2 === 0 ? 1 : -1;
    const px = pathX + side * 7;

    createTechPillar(px, 0, z, i);
  }

  // Floating data streams
  for (let i = 0; i < 10; i++) {
    const z = zStart + Math.random() * (zEnd - zStart);
    const x = getPathX(z) + (Math.random() - 0.5) * 25;
    const streamGeo = new THREE.BoxGeometry(0.05, 0.05, 2 + Math.random() * 3);
    const streamMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color().setHSL(Math.random(), 1, 0.7),
      transparent: true,
      opacity: 0.7,
    });
    const stream = new THREE.Mesh(streamGeo, streamMat);
    stream.position.set(x, 0.5 + Math.random() * 4, z);
    stream.userData = {
      type: 'stream',
      speed: 0.5 + Math.random() * 2,
      range: 15,
      baseX: x,
    };
    scene.add(stream);
  }
}

function createTechPillar(x, y, z, index) {
  const group = new THREE.Group();

  const colors = [0x00cec9, 0xa29bfe, 0xfd79a8, 0x74b9ff, 0x55efc4, 0xffeaa7];
  const color = colors[index % colors.length];

  // Base
  const baseGeo = new THREE.BoxGeometry(1.5, 0.2, 1.5);
  const baseMat = createAnimeMaterial(0x2d2b55);
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.y = 0.1;
  addOutline(base, 0.02);
  group.add(base);

  // Pillar body
  const pillarGeo = new THREE.CylinderGeometry(0.4, 0.5, 3, 8);
  const pillarMat = createAnimeMaterial(color);
  const pillar = new THREE.Mesh(pillarGeo, pillarMat);
  pillar.position.y = 1.7;
  addOutline(pillar, 0.02);
  group.add(pillar);

  // Glowing top cap
  const capGeo = new THREE.CylinderGeometry(0.55, 0.4, 0.3, 8);
  const capMat = createEmissiveMaterial(color, color, 2);
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.y = 3.35;
  group.add(cap);

  // Rotating ring
  const ringGeo = new THREE.TorusGeometry(0.65, 0.05, 8, 32);
  const ringMat = createEmissiveMaterial(color, color, 3);
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = 2.5;
  ring.userData = { type: 'ring', speed: 1 + index * 0.3, axis: 'y' };
  group.add(ring);

  // Holographic display (plane)
  const displayGeo = new THREE.PlaneGeometry(1.5, 2);
  const displayMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.15,
    side: THREE.DoubleSide,
  });
  const display = new THREE.Mesh(displayGeo, displayMat);
  display.position.y = 5;
  display.userData = { type: 'float', amplitude: 0.3, speed: 0.8, baseY: 5, phase: index * 1 };
  group.add(display);

  group.position.set(x, y, z);
  scene.add(group);
  return group;
}

// ---- Zone 4: Skills (-175 → -225) ----
function createZone4_Skills() {
  const zStart = -175;
  const zEnd = -225;
  const centerZ = (zStart + zEnd) / 2;
  const centerX = getPathX(centerZ) - 8;

  // Magenta wireframe core
  const coreGeo = new THREE.IcosahedronGeometry(2.5, 1);
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xff00ff,
    wireframe: true,
    transparent: true,
    opacity: 0.7,
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.position.set(centerX, 3, centerZ);
  core.userData = { type: 'rotate', speedX: 0.3, speedY: 0.5, speedZ: 0.2 };
  scene.add(core);

  // Solid inner core
  const innerGeo = new THREE.IcosahedronGeometry(1.5, 0);
  const innerMat = createEmissiveMaterial(0xfd79a8, 0xff00ff, 2);
  const inner = new THREE.Mesh(innerGeo, innerMat);
  inner.position.set(centerX, 3, centerZ);
  inner.userData = { type: 'rotate', speedX: -0.2, speedY: 0.4, speedZ: -0.3 };
  scene.add(inner);

  // 10 Orbiting orbs
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const orbitRadius = 4 + (i % 3) * 1.5;
    const orbitY = 2 + Math.sin(angle * 2) * 2;

    const orbGeo = new THREE.SphereGeometry(0.25 + Math.random() * 0.2, 8, 8);
    const hue = i / 10;
    const orbColor = new THREE.Color().setHSL(hue, 1, 0.6);
    const orbMat = createEmissiveMaterial(orbColor, orbColor, 2);
    const orb = new THREE.Mesh(orbGeo, orbMat);

    orb.position.set(
      centerX + Math.cos(angle) * orbitRadius,
      orbitY,
      centerZ + Math.sin(angle) * orbitRadius
    );

    orb.userData = {
      type: 'orbit',
      centerX,
      centerZ,
      centerY: 3,
      radius: orbitRadius,
      angle,
      speed: 0.3 + Math.random() * 0.4,
      vertSpeed: 0.5 + Math.random() * 0.5,
      vertAmp: 1 + Math.random(),
    };
    scene.add(orb);

    // Orbit trail ring (subtle)
    if (i % 3 === 0) {
      const trailGeo = new THREE.TorusGeometry(orbitRadius, 0.02, 4, 64);
      const trailMat = new THREE.MeshBasicMaterial({
        color: orbColor,
        transparent: true,
        opacity: 0.15,
      });
      const trail = new THREE.Mesh(trailGeo, trailMat);
      trail.position.set(centerX, orbitY, centerZ);
      trail.rotation.x = Math.PI / 2;
      scene.add(trail);
    }
  }

  // Energy beams
  for (let i = 0; i < 5; i++) {
    const beamGeo = new THREE.CylinderGeometry(0.03, 0.03, 6, 4);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xff00ff,
      transparent: true,
      opacity: 0.4,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    const angle = (i / 5) * Math.PI * 2;
    beam.position.set(
      centerX + Math.cos(angle) * 2,
      3,
      centerZ + Math.sin(angle) * 2
    );
    beam.rotation.z = Math.PI / 2;
    beam.userData = { type: 'beam', angle, speed: 0.5 };
    scene.add(beam);
  }

  // Skill category platforms
  const catColors = [0xa29bfe, 0x74b9ff, 0xfd79a8, 0x55efc4];
  for (let i = 0; i < 4; i++) {
    const catZ = zStart + (i + 0.5) * ((zEnd - zStart) / 4);
    const catX = getPathX(catZ) + (i % 2 === 0 ? 8 : -8);

    const platGeo = new THREE.CylinderGeometry(1.5, 1.7, 0.3, 6);
    const platMat = createAnimeMaterial(catColors[i]);
    const plat = new THREE.Mesh(platGeo, platMat);
    plat.position.set(catX, 0.15, catZ);
    addOutline(plat, 0.02);
    scene.add(plat);
  }
}

// ---- Zone 5: Education (-225 → -265) ----
function createZone5_Education() {
  const zStart = -225;
  const zEnd = -265;
  const centerZ = (zStart + zEnd) / 2;
  const centerX = getPathX(centerZ) - 8;

  // Gold monument base
  const baseGeo = new THREE.BoxGeometry(6, 0.5, 6);
  const baseMat = createAnimeMaterial(0xf39c12);
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.set(centerX, 0.25, centerZ);
  addOutline(base, 0.02);
  scene.add(base);

  // Steps
  for (let i = 0; i < 3; i++) {
    const stepGeo = new THREE.BoxGeometry(5 - i * 0.7, 0.3, 5 - i * 0.7);
    const stepMat = createAnimeMaterial(0xf1c40f);
    const step = new THREE.Mesh(stepGeo, stepMat);
    step.position.set(centerX, 0.6 + i * 0.3, centerZ);
    addOutline(step, 0.02);
    scene.add(step);
  }

  // Main obelisk
  const obeliskGeo = new THREE.BoxGeometry(1.2, 6, 1.2);
  const obeliskMat = createAnimeMaterial(0xfdcb6e);
  const obelisk = new THREE.Mesh(obeliskGeo, obeliskMat);
  obelisk.position.set(centerX, 4.5, centerZ);
  addOutline(obelisk, 0.03);
  scene.add(obelisk);

  // Obelisk tip
  const tipGeo = new THREE.ConeGeometry(0.7, 2, 4);
  const tipMat = createEmissiveMaterial(0xffd700, 0xffd700, 2);
  const tip = new THREE.Mesh(tipGeo, tipMat);
  tip.position.set(centerX, 8.5, centerZ);
  tip.rotation.y = Math.PI / 4;
  addOutline(tip, 0.02);
  scene.add(tip);

  // 4 Columns around monument
  const colPositions = [
    [centerX - 3.5, centerZ - 3.5],
    [centerX + 3.5, centerZ - 3.5],
    [centerX - 3.5, centerZ + 3.5],
    [centerX + 3.5, centerZ + 3.5],
  ];

  colPositions.forEach(([cx, cz]) => {
    const colGeo = new THREE.CylinderGeometry(0.35, 0.4, 5, 8);
    const colMat = createAnimeMaterial(0xf39c12);
    const col = new THREE.Mesh(colGeo, colMat);
    col.position.set(cx, 2.5, cz);
    addOutline(col, 0.02);
    scene.add(col);

    const capGeo = new THREE.CylinderGeometry(0.6, 0.35, 0.4, 8);
    const capMat = createAnimeMaterial(0xf1c40f);
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(cx, 5.2, cz);
    addOutline(cap, 0.02);
    scene.add(cap);
  });

  // Floating gold orbs
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const orbGeo = new THREE.SphereGeometry(0.2, 8, 8);
    const orbMat = createEmissiveMaterial(0xffd700, 0xffd700, 2);
    const orb = new THREE.Mesh(orbGeo, orbMat);
    const r = 5;
    orb.position.set(
      centerX + Math.cos(angle) * r,
      2 + Math.sin(angle * 2),
      centerZ + Math.sin(angle) * r
    );
    orb.userData = {
      type: 'orbit',
      centerX,
      centerZ,
      centerY: 3,
      radius: r,
      angle,
      speed: 0.2,
      vertSpeed: 0.3,
      vertAmp: 1,
    };
    scene.add(orb);
  }
}

// ---- Zone 6: Contact (-265 → -300) ----
function createZone6_Contact() {
  const zStart = -265;
  const zEnd = -300;
  const centerZ = (zStart + zEnd) / 2;
  const centerX = getPathX(centerZ) - 8;

  // Blue portal ring (outer)
  const portalOuterGeo = new THREE.TorusGeometry(3.5, 0.3, 16, 64);
  const portalOuterMat = createEmissiveMaterial(0x0984e3, 0x74b9ff, 3);
  const portalOuter = new THREE.Mesh(portalOuterGeo, portalOuterMat);
  portalOuter.position.set(centerX, 4, centerZ);
  portalOuter.userData = { type: 'ring', speed: 0.3, axis: 'y' };
  scene.add(portalOuter);

  // Portal inner glow
  const portalInnerGeo = new THREE.CircleGeometry(3.2, 32);
  const portalInnerMat = new THREE.MeshBasicMaterial({
    color: 0x74b9ff,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
  });
  const portalInner = new THREE.Mesh(portalInnerGeo, portalInnerMat);
  portalInner.position.set(centerX, 4, centerZ);
  portalInner.userData = { type: 'portalPulse', speed: 1.5 };
  scene.add(portalInner);

  // Portal vortex rings
  for (let i = 0; i < 5; i++) {
    const vGeo = new THREE.TorusGeometry(2.5 - i * 0.4, 0.05, 8, 48);
    const vMat = createEmissiveMaterial(0x74b9ff, 0x74b9ff, 2 - i * 0.3);
    const v = new THREE.Mesh(vGeo, vMat);
    v.position.set(centerX, 4, centerZ - i * 0.3);
    v.userData = { type: 'ring', speed: (0.5 + i * 0.2) * (i % 2 === 0 ? 1 : -1), axis: 'z' };
    scene.add(v);
  }

  // Portal base platform
  const platGeo = new THREE.CylinderGeometry(4, 4.5, 0.5, 16);
  const platMat = createAnimeMaterial(0x1a1a3e);
  const plat = new THREE.Mesh(platGeo, platMat);
  plat.position.set(centerX, 0.25, centerZ);
  addOutline(plat, 0.02);
  scene.add(plat);

  // Portal energy pillars
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    const px = centerX + Math.cos(angle) * 3.5;
    const pz = centerZ + Math.sin(angle) * 3.5;

    const pilGeo = new THREE.CylinderGeometry(0.1, 0.15, 4, 6);
    const pilMat = createEmissiveMaterial(0x74b9ff, 0x74b9ff, 2);
    const pil = new THREE.Mesh(pilGeo, pilMat);
    pil.position.set(px, 2, pz);
    scene.add(pil);

    // Lightning arc effect (simple)
    const arcGeo = new THREE.BoxGeometry(0.05, 4, 0.05);
    const arcMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 });
    const arc = new THREE.Mesh(arcGeo, arcMat);
    arc.position.set(px, 2, pz);
    arc.userData = { type: 'blink', speed: 3 + Math.random() * 5 };
    scene.add(arc);
  }

  // Floating contact orbs
  for (let i = 0; i < 8; i++) {
    const cz = zStart + Math.random() * (zEnd - zStart);
    const cx = getPathX(cz) + (Math.random() - 0.5) * 20;
    const cy = 1 + Math.random() * 6;

    const cGeo = new THREE.SphereGeometry(0.2 + Math.random() * 0.3, 8, 8);
    const cMat = createEmissiveMaterial(0x74b9ff, 0x74b9ff, 2);
    const cMesh = new THREE.Mesh(cGeo, cMat);
    cMesh.position.set(cx, cy, cz);
    cMesh.userData = {
      type: 'float',
      amplitude: 0.4 + Math.random() * 0.6,
      speed: 0.5 + Math.random() * 1,
      baseY: cy,
      phase: Math.random() * Math.PI * 2,
    };
    scene.add(cMesh);
  }
}

// ============================================
//  PARTICLES
// ============================================
function createParticles() {
  createDustParticles();
  createCyanStreamers();
  createStarField();
}

function createDustParticles() {
  const count = 1000;
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    positions[i3] = (Math.random() - 0.5) * 60;
    positions[i3 + 1] = Math.random() * 8;
    positions[i3 + 2] = -Math.random() * TOTAL_PATH_LENGTH;
    velocities[i3] = (Math.random() - 0.5) * 0.02;
    velocities[i3 + 1] = (Math.random() - 0.5) * 0.01;
    velocities[i3 + 2] = (Math.random() - 0.5) * 0.02;
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.userData.velocities = velocities;

  const mat = new THREE.PointsMaterial({
    color: 0xa29bfe,
    size: 0.08,
    transparent: true,
    opacity: 0.6,
    sizeAttenuation: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const dust = new THREE.Points(geo, mat);
  dust.userData.type = 'dust';
  scene.add(dust);
}

function createCyanStreamers() {
  const count = 600;
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    positions[i3] = (Math.random() - 0.5) * 80;
    positions[i3 + 1] = 10 + Math.random() * 20;
    positions[i3 + 2] = -Math.random() * TOTAL_PATH_LENGTH;
    speeds[i] = 0.05 + Math.random() * 0.1;
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.userData.speeds = speeds;

  const mat = new THREE.PointsMaterial({
    color: 0x00cec9,
    size: 0.12,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const streamers = new THREE.Points(geo, mat);
  streamers.userData.type = 'streamers';
  scene.add(streamers);
}

function createStarField() {
  const count = 2000;
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    // Spread stars across the entire sky
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 2 - 1);
    const r = 200 + Math.random() * 200;

    positions[i3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i3 + 1] = Math.abs(r * Math.cos(phi)) + 30;
    positions[i3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    sizes[i] = Math.random() * 2;
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.5,
    transparent: true,
    opacity: 0.8,
    sizeAttenuation: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const stars = new THREE.Points(geo, mat);
  stars.userData.type = 'stars';
  scene.add(stars);
}

// ============================================
//  CHARACTER
// ============================================
function createCharacter() {
  characterGroup = new THREE.Group();
  characterGroup.userData.isCharacter = true;

  const SCALE = 1.5;

  // -- Body (coral suit) --
  const bodyGeo = new THREE.BoxGeometry(0.6, 0.7, 0.35);
  const bodyMat = createAnimeMaterial(0xff7675);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.75;
  body.castShadow = true;
  addOutline(body, 0.02);
  characterGroup.add(body);
  charParts.body = body;

  // -- Suit lapels --
  const lapelGeo = new THREE.BoxGeometry(0.15, 0.5, 0.36);
  const lapelMat = createAnimeMaterial(0xd63031);
  const lapelL = new THREE.Mesh(lapelGeo, lapelMat);
  lapelL.position.set(-0.12, 0.85, 0);
  characterGroup.add(lapelL);
  const lapelR = lapelL.clone();
  lapelR.position.x = 0.12;
  characterGroup.add(lapelR);

  // -- Pants (dark) --
  const pantsGeo = new THREE.BoxGeometry(0.58, 0.55, 0.33);
  const pantsMat = createAnimeMaterial(0x2d3436);
  const pants = new THREE.Mesh(pantsGeo, pantsMat);
  pants.position.y = 0.27;
  pants.castShadow = true;
  addOutline(pants, 0.02);
  characterGroup.add(pants);
  charParts.pants = pants;

  // -- Legs --
  const legGeo = new THREE.BoxGeometry(0.22, 0.5, 0.22);
  const legMat = createAnimeMaterial(0x2d3436);

  const legL = new THREE.Mesh(legGeo, legMat);
  legL.position.set(-0.15, -0.1, 0);
  legL.castShadow = true;
  addOutline(legL, 0.02);
  characterGroup.add(legL);
  charParts.legL = legL;

  const legR = new THREE.Mesh(legGeo, legMat);
  legR.position.set(0.15, -0.1, 0);
  legR.castShadow = true;
  addOutline(legR, 0.02);
  characterGroup.add(legR);
  charParts.legR = legR;

  // -- Shoes --
  const shoeGeo = new THREE.BoxGeometry(0.24, 0.12, 0.3);
  const shoeMat = createAnimeMaterial(0x1a1a2e);
  const shoeL = new THREE.Mesh(shoeGeo, shoeMat);
  shoeL.position.set(-0.15, -0.4, 0.04);
  addOutline(shoeL, 0.02);
  characterGroup.add(shoeL);
  charParts.shoeL = shoeL;

  const shoeR = shoeL.clone();
  shoeR.position.set(0.15, -0.4, 0.04);
  characterGroup.add(shoeR);
  charParts.shoeR = shoeR;

  // -- Arms --
  const armGeo = new THREE.BoxGeometry(0.18, 0.5, 0.18);
  const armMat = createAnimeMaterial(0xff7675);

  const armL = new THREE.Mesh(armGeo, armMat);
  armL.position.set(-0.42, 0.7, 0);
  armL.castShadow = true;
  addOutline(armL, 0.02);
  characterGroup.add(armL);
  charParts.armL = armL;

  const armR = new THREE.Mesh(armGeo, armMat);
  armR.position.set(0.42, 0.7, 0);
  armR.castShadow = true;
  addOutline(armR, 0.02);
  characterGroup.add(armR);
  charParts.armR = armR;

  // -- Hands --
  const handGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
  const handMat = createAnimeMaterial(0xffdcb6);
  const handL = new THREE.Mesh(handGeo, handMat);
  handL.position.set(-0.42, 0.42, 0);
  characterGroup.add(handL);
  charParts.handL = handL;

  const handR = handL.clone();
  handR.position.set(0.42, 0.42, 0);
  characterGroup.add(handR);
  charParts.handR = handR;

  // -- Neck --
  const neckGeo = new THREE.CylinderGeometry(0.12, 0.14, 0.2, 8);
  const neckMat = createAnimeMaterial(0xffdcb6);
  const neck = new THREE.Mesh(neckGeo, neckMat);
  neck.position.y = 1.15;
  characterGroup.add(neck);

  // -- Head --
  const headGeo = new THREE.BoxGeometry(0.52, 0.52, 0.45);
  const headMat = createAnimeMaterial(0xffdcb6);
  const head = new THREE.Mesh(headGeo, headMat);
  head.position.y = 1.47;
  head.castShadow = true;
  addOutline(head, 0.025);
  characterGroup.add(head);
  charParts.head = head;

  // -- Hair --
  const hairGeo = new THREE.BoxGeometry(0.54, 0.25, 0.47);
  const hairMat = createAnimeMaterial(0x2d3436);
  const hair = new THREE.Mesh(hairGeo, hairMat);
  hair.position.set(0, 1.73, 0);
  addOutline(hair, 0.02);
  characterGroup.add(hair);

  // Hair spike (anime style)
  const spikeGeo = new THREE.ConeGeometry(0.1, 0.35, 4);
  const spike = new THREE.Mesh(spikeGeo, hairMat);
  spike.position.set(0, 1.95, 0);
  characterGroup.add(spike);

  // -- Eyes --
  const eyeGeo = new THREE.BoxGeometry(0.1, 0.1, 0.05);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0984e3 });
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.14, 1.47, 0.23);
  characterGroup.add(eyeL);

  const eyeR = eyeL.clone();
  eyeR.position.set(0.14, 1.47, 0.23);
  characterGroup.add(eyeR);

  // Eye shine
  const shineGeo = new THREE.BoxGeometry(0.04, 0.04, 0.06);
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const shineL = new THREE.Mesh(shineGeo, shineMat);
  shineL.position.set(-0.12, 1.49, 0.24);
  characterGroup.add(shineL);
  const shineR = shineL.clone();
  shineR.position.x = 0.16;
  characterGroup.add(shineR);

  // -- Backpack (yellow) --
  const bpGeo = new THREE.BoxGeometry(0.35, 0.45, 0.2);
  const bpMat = createAnimeMaterial(0xfdcb6e);
  const backpack = new THREE.Mesh(bpGeo, bpMat);
  backpack.position.set(0, 0.8, -0.26);
  backpack.castShadow = true;
  addOutline(backpack, 0.02);
  characterGroup.add(backpack);
  charParts.backpack = backpack;

  // Backpack straps
  const strapGeo = new THREE.BoxGeometry(0.06, 0.55, 0.06);
  const strapMat = createAnimeMaterial(0xe17055);
  const strapL = new THREE.Mesh(strapGeo, strapMat);
  strapL.position.set(-0.13, 0.82, -0.1);
  strapL.rotation.z = 0.15;
  characterGroup.add(strapL);
  const strapR = strapL.clone();
  strapR.position.x = 0.13;
  strapR.rotation.z = -0.15;
  characterGroup.add(strapR);

  // Scale character
  characterGroup.scale.setScalar(SCALE);

  // Start position (Y=50 for spin descent)
  characterGroup.position.set(getPathX(0), 50, 0);

  // Entrance animation state
  characterGroup.userData = {
    descending: true,
    targetY: 0,
    descendSpeed: 0.5,
    spinSpeed: 5,
    descendComplete: false,
  };

  scene.add(characterGroup);
  character = characterGroup;
}

function animateCharacter(delta, charZ) {
  if (!character) return;

  // Spin descent entrance
  if (character.userData.descending) {
    character.position.y -= character.userData.descendSpeed * delta * 60;
    character.rotation.y += character.userData.spinSpeed * delta;

    if (character.position.y <= character.userData.targetY) {
      character.position.y = character.userData.targetY;
      character.userData.descending = false;
      character.userData.descendComplete = true;
    }
    return;
  }

  // Walking animation
  walkCycle += delta * 4;

  const walkAmp = 0.35;
  const walkFreq = walkCycle;

  if (charParts.legL) charParts.legL.rotation.x = Math.sin(walkFreq) * walkAmp;
  if (charParts.legR) charParts.legR.rotation.x = -Math.sin(walkFreq) * walkAmp;
  if (charParts.shoeL) charParts.shoeL.rotation.x = Math.sin(walkFreq) * walkAmp * 0.5;
  if (charParts.shoeR) charParts.shoeR.rotation.x = -Math.sin(walkFreq) * walkAmp * 0.5;
  if (charParts.armL) charParts.armL.rotation.x = -Math.sin(walkFreq) * walkAmp * 0.7;
  if (charParts.armR) charParts.armR.rotation.x = Math.sin(walkFreq) * walkAmp * 0.7;
  if (charParts.body) charParts.body.rotation.z = Math.sin(walkFreq * 2) * 0.02;

  // Head bob
  if (charParts.head) {
    charParts.head.position.y = 1.47 + Math.abs(Math.sin(walkFreq)) * 0.03;
  }
}

// ============================================
//  EVENT LISTENERS
// ============================================
function setupEventListeners() {
  // Scroll
  window.addEventListener('wheel', onWheel, { passive: false });

  // Touch
  let touchStartY = 0;
  window.addEventListener('touchstart', e => { touchStartY = e.touches[0].clientY; }, { passive: true });
  window.addEventListener('touchmove', e => {
    const delta = touchStartY - e.touches[0].clientY;
    touchStartY = e.touches[0].clientY;
    targetScrollProgress += delta / (window.innerHeight * 5);
    targetScrollProgress = Math.max(0, Math.min(1, targetScrollProgress));
  }, { passive: true });

  // Mouse drag for camera rotation
  window.addEventListener('mousedown', e => {
    if (e.button === 0) {
      camState.isDragging = true;
      camState.lastMouseX = e.clientX;
      camState.lastMouseY = e.clientY;
    }
  });

  window.addEventListener('mousemove', e => {
    if (camState.isDragging) {
      const dx = e.clientX - camState.lastMouseX;
      camState.targetAngle -= dx * 0.008;
      camState.lastMouseX = e.clientX;
      camState.lastMouseY = e.clientY;
    }
  });

  window.addEventListener('mouseup', () => { camState.isDragging = false; });
  window.addEventListener('mouseleave', () => { camState.isDragging = false; });

  // Resize
  window.addEventListener('resize', onResize);

  // Progress zone dots click
  document.querySelectorAll('.progress-zone-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      const zoneId = parseInt(dot.dataset.zone);
      navigateToZone(zoneId);
    });
  });

  // Nav dots
  document.querySelectorAll('.nav-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      const zoneId = parseInt(dot.dataset.zone);
      navigateToZone(zoneId);
    });
  });
}

function onWheel(e) {
  e.preventDefault();
  const delta = e.deltaY * 0.0003;
  targetScrollProgress += delta;
  targetScrollProgress = Math.max(0, Math.min(1, targetScrollProgress));

  // Hide scroll hint after first scroll
  const hint = document.getElementById('scroll-hint');
  if (hint) hint.classList.add('hidden');
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
}

function navigateToZone(zoneId) {
  const zone = ZONES[zoneId];
  if (!zone) return;
  const targetZ = (zone.startZ + zone.endZ) / 2;
  const progress = Math.abs(targetZ) / TOTAL_PATH_LENGTH;
  targetScrollProgress = Math.max(0, Math.min(1, progress));
  showNotification(`Navigating to ${zone.name}...`);
}

// ============================================
//  ANIMATION LOOP
// ============================================
function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  // Smooth scroll
  scrollProgress += (targetScrollProgress - scrollProgress) * 0.06;

  // Character Z position
  const charZ = -scrollProgress * TOTAL_PATH_LENGTH;
  const pathX = getPathX(charZ);

  // Character position
  if (character) {
    if (!character.userData.descending) {
      character.position.x = pathX;
      character.position.z = charZ;
      character.position.y = 0; // On ground

      // Character rotation to face direction of travel
      const lookAhead = 2;
      const nextZ = charZ - lookAhead;
      const nextX = getPathX(nextZ);
      const targetRot = Math.PI + Math.atan2(nextX - pathX, -lookAhead);
      character.rotation.y += (targetRot - character.rotation.y) * 0.1;
    }
    animateCharacter(delta, charZ);
  }

  // Camera
  updateCamera(pathX, charZ, elapsed);

  // Zone detection
  updateZone(charZ);

  // Animate scene objects
  animateObjects(elapsed, delta, charZ);

  // Particles
  animateParticles(elapsed, delta, charZ);

  // Render
  composer.render();
}

function updateCamera(pathX, charZ, elapsed) {
  // Smooth camera angle
  camState.angle += (camState.targetAngle - camState.angle) * 0.08;

  // Camera orbit around character
  const camX = pathX + Math.sin(camState.angle) * camState.distance;
  const camZ = charZ + Math.cos(camState.angle) * camState.distance;
  const camY = camState.height + Math.sin(elapsed * 0.1) * 0.5;

  camera.position.x += (camX - camera.position.x) * camState.smoothFactor;
  camera.position.y += (camY - camera.position.y) * camState.smoothFactor;
  camera.position.z += (camZ - camera.position.z) * camState.smoothFactor;

  // Look at character + slight ahead
  const lookTarget = new THREE.Vector3(
    pathX,
    character ? character.position.y + 1.5 : 1.5,
    charZ - 2
  );
  camera.lookAt(lookTarget);
}

function updateZone(charZ) {
  let newZone = 0;
  for (let i = 0; i < ZONES.length; i++) {
    if (charZ >= ZONES[i].endZ && charZ <= ZONES[i].startZ) {
      newZone = i;
      break;
    }
    if (charZ < ZONES[ZONES.length - 1].endZ) {
      newZone = ZONES.length - 1;
    }
  }

  if (newZone !== currentZone) {
    currentZone = newZone;
    onZoneChange(currentZone);
  }

  updateProgressBar();
}

function onZoneChange(zoneId) {
  const zone = ZONES[zoneId];

  // Update zone indicator
  const zoneNameEl = document.querySelector('.zone-name');
  if (zoneNameEl) zoneNameEl.textContent = zone.name;

  // Update panels
  document.querySelectorAll('.content-panel').forEach(p => p.classList.remove('active'));
  const activePanel = document.getElementById(`panel-zone-${zoneId}`);
  if (activePanel) {
    activePanel.classList.add('active');
    // Animate skill bars when skills panel shows
    if (zoneId === 4) {
      setTimeout(animateSkillBars, 200);
    }
  }

  // Update nav dots
  document.querySelectorAll('.nav-dot').forEach(dot => {
    dot.classList.toggle('active', parseInt(dot.dataset.zone) === zoneId);
  });

  // Update progress zone dots
  document.querySelectorAll('.progress-zone-dot').forEach(dot => {
    const id = parseInt(dot.dataset.zone);
    dot.classList.toggle('active', id === zoneId);
    if (id <= zoneId) dot.classList.add('visited');
  });
}

function updateProgressBar() {
  const fill = document.getElementById('progress-fill');
  if (fill) fill.style.width = `${scrollProgress * 100}%`;
}

// ============================================
//  OBJECT ANIMATIONS
// ============================================
function animateObjects(elapsed, delta, charZ) {
  scene.traverse(obj => {
    if (!obj.userData.type) return;

    switch (obj.userData.type) {
      case 'ring': {
        const speed = obj.userData.speed || 1;
        const axis = obj.userData.axis || 'y';
        if (axis === 'y') obj.rotation.y += speed * delta;
        else if (axis === 'x') obj.rotation.x += speed * delta;
        else if (axis === 'z') obj.rotation.z += speed * delta;
        break;
      }

      case 'float': {
        const amp = obj.userData.amplitude || 0.5;
        const spd = obj.userData.speed || 1;
        const phase = obj.userData.phase || 0;
        const baseY = obj.userData.baseY || 0;
        obj.position.y = baseY + Math.sin(elapsed * spd + phase) * amp;
        break;
      }

      case 'rotate': {
        obj.rotation.x += (obj.userData.speedX || 0) * delta;
        obj.rotation.y += (obj.userData.speedY || 0) * delta;
        obj.rotation.z += (obj.userData.speedZ || 0) * delta;
        break;
      }

      case 'orbit': {
        const cx = obj.userData.centerX;
        const cz = obj.userData.centerZ;
        const r = obj.userData.radius;
        const spd = obj.userData.speed || 0.5;
        const vspd = obj.userData.vertSpeed || 0.5;
        const vamp = obj.userData.vertAmp || 1;
        const cy = obj.userData.centerY || 3;

        obj.userData.angle += spd * delta;
        obj.position.x = cx + Math.cos(obj.userData.angle) * r;
        obj.position.z = cz + Math.sin(obj.userData.angle) * r;
        obj.position.y = cy + Math.sin(elapsed * vspd) * vamp;
        break;
      }

      case 'blink': {
        const spd = obj.userData.speed || 2;
        obj.material.opacity = (Math.sin(elapsed * spd) + 1) * 0.5;
        break;
      }

      case 'wave': {
        const waveGeo = obj.geometry;
        const wavePos = waveGeo.attributes.position;
        const idx = obj.userData.index || 0;
        const time = elapsed + idx * 0.5;

        for (let i = 0; i < wavePos.count; i++) {
          const x = wavePos.getX(i);
          const z = wavePos.getZ(i);
          wavePos.setY(i, Math.sin(x * 0.5 + time) * 0.3 + Math.sin(z * 0.5 + time * 0.7) * 0.2);
        }
        wavePos.needsUpdate = true;
        waveGeo.computeVertexNormals();
        break;
      }

      case 'portalPulse': {
        const pSpd = obj.userData.speed || 1;
        obj.material.opacity = 0.1 + Math.sin(elapsed * pSpd) * 0.1;
        break;
      }

      case 'leaf': {
        const lspd = obj.userData.speed || 0.5;
        const lphase = obj.userData.phase || 0;
        obj.position.y -= lspd * delta;
        obj.rotation.x += obj.userData.rotSpeed * delta;
        obj.rotation.z += obj.userData.rotSpeed * 0.7 * delta;
        obj.position.x += Math.sin(elapsed + lphase) * 0.01;

        if (obj.position.y < -1) {
          obj.position.y = obj.userData.baseY;
        }
        break;
      }

      case 'stream': {
        const sspd = obj.userData.speed || 1;
        obj.position.x -= sspd * delta;
        if (obj.position.x < obj.userData.baseX - obj.userData.range) {
          obj.position.x = obj.userData.baseX + obj.userData.range;
        }
        break;
      }

      case 'holoFloor': {
        obj.material.opacity = 0.1 + Math.sin(elapsed * 0.5) * 0.1;
        break;
      }

      case 'beam': {
        obj.userData.angle += obj.userData.speed * delta;
        const bAngle = obj.userData.angle;
        const bR = 2;
        const parentPos = obj.parent ? obj.parent.position : new THREE.Vector3();
        // Simple pulsing for beams without parent reference issue
        if (obj.material) {
          obj.material.opacity = 0.2 + Math.sin(elapsed * 3 + bAngle) * 0.2;
        }
        break;
      }
    }
  });
}

function animateParticles(elapsed, delta, charZ) {
  scene.traverse(obj => {
    if (!obj.isPoints) return;

    if (obj.userData.type === 'dust') {
      const positions = obj.geometry.attributes.position.array;
      const velocities = obj.geometry.userData.velocities;
      const count = positions.length / 3;

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        positions[i3] += velocities[i3] + Math.sin(elapsed * 0.5 + i) * 0.003;
        positions[i3 + 1] += velocities[i3 + 1];
        positions[i3 + 2] += velocities[i3 + 2];

        // Keep near character
        const dz = positions[i3 + 2] - charZ;
        if (dz > 20) positions[i3 + 2] -= 40;
        if (dz < -20) positions[i3 + 2] += 40;
        if (positions[i3 + 1] < 0) positions[i3 + 1] = 8;
        if (positions[i3 + 1] > 8) positions[i3 + 1] = 0;
      }
      obj.geometry.attributes.position.needsUpdate = true;
    }

    if (obj.userData.type === 'streamers') {
      const positions = obj.geometry.attributes.position.array;
      const speeds = obj.geometry.userData.speeds;
      const count = positions.length / 3;

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        positions[i3 + 1] -= speeds[i];
        if (positions[i3 + 1] < -2) {
          positions[i3 + 1] = 20 + Math.random() * 10;
          positions[i3] = getPathX(charZ) + (Math.random() - 0.5) * 80;
          positions[i3 + 2] = charZ + (Math.random() - 0.5) * 50;
        }
      }
      obj.geometry.attributes.position.needsUpdate = true;
    }
  });
}

function animateSkillBars() {
  document.querySelectorAll('.skill-bar-fill').forEach(bar => {
    const level = parseInt(bar.dataset.level) || 0;
    bar.style.width = `${level}%`;
  });
}

// ============================================
//  UI BUILDING
// ============================================
function buildUI() {
  buildPanels();
  buildProgressBar();
  buildNavDots();
}

function buildNavDots() {
  const nav = document.querySelector('.top-bar-nav');
  if (!nav) return;

  ZONES.forEach((zone, i) => {
    const dot = document.createElement('div');
    dot.className = 'nav-dot';
    dot.dataset.zone = i;
    dot.innerHTML = `<span class="nav-dot-label">${zone.name}</span>`;
    nav.appendChild(dot);
  });
}

function buildProgressBar() {
  const container = document.getElementById('progress-zones');
  if (!container || !CONFIG) return;

  ZONES.forEach((zone, i) => {
    const dot = document.createElement('div');
    dot.className = 'progress-zone-dot';
    dot.dataset.zone = i;
    dot.innerHTML = `
      <div class="pz-dot"></div>
      <span class="pz-label">${zone.name}</span>
    `;
    container.appendChild(dot);
  });
}

function buildPanels() {
  if (!CONFIG) return;
  const container = document.getElementById('panels-container');

  // Zone 0: Intro
  container.appendChild(createPanel(0, buildIntroContent()));

  // Zone 1: About
  container.appendChild(createPanel(1, buildAboutContent()));

  // Zone 2: Experience
  container.appendChild(createPanel(2, buildExperienceContent()));

  // Zone 3: Projects
  container.appendChild(createPanel(3, buildProjectsContent()));

  // Zone 4: Skills
  container.appendChild(createPanel(4, buildSkillsContent()));

  // Zone 5: Education
  container.appendChild(createPanel(5, buildEducationContent()));

  // Zone 6: Contact
  container.appendChild(createPanel(6, buildContactContent()));
}

function createPanel(zoneId, content) {
  const panel = document.createElement('div');
  panel.className = 'content-panel';
  panel.id = `panel-zone-${zoneId}`;
  panel.innerHTML = content;
  return panel;
}

function buildIntroContent() {
  const p = CONFIG.personal;
  return `
    <div class="panel-header">
      <div class="panel-glow-bar"></div>
      <div class="panel-zone-tag">◆ WELCOME</div>
    </div>
    <div class="intro-panel-name">${p.name}</div>
    <div class="intro-panel-role">${p.title}</div>
    <div class="panel-divider"></div>
    <p class="intro-panel-tagline">${p.bio[0]}</p>
    <button class="intro-cta" onclick="document.dispatchEvent(new CustomEvent('navigateZone', {detail: 1}))">
      ▶ EXPLORE PORTFOLIO
    </button>
    <div class="panel-divider"></div>
    <div class="stats-grid">
      ${p.stats.map(s => `
        <div class="stat-card">
          <div class="stat-value">${s.value}</div>
          <div class="stat-label">${s.label}</div>
        </div>
      `).join('')}
    </div>
  `;
}

function buildAboutContent() {
  const p = CONFIG.personal;
  return `
    <div class="panel-header">
      <div class="panel-glow-bar"></div>
      <div class="panel-zone-tag">◆ ZONE 1</div>
      <div class="panel-title">ABOUT ME</div>
    </div>
    <div class="about-avatar">${p.avatar}</div>
    ${p.bio.map(b => `<p class="about-bio-text">${b}</p>`).join('')}
    <div class="panel-divider"></div>
    <div class="stats-grid">
      ${p.stats.map(s => `
        <div class="stat-card">
          <div class="stat-value">${s.value}</div>
          <div class="stat-label">${s.label}</div>
        </div>
      `).join('')}
    </div>
  `;
}

function buildExperienceContent() {
  const exp = CONFIG.experience;
  return `
    <div class="panel-header">
      <div class="panel-glow-bar"></div>
      <div class="panel-zone-tag">◆ ZONE 2</div>
      <div class="panel-title">EXPERIENCE</div>
      <div class="panel-subtitle">${exp.length} Professional Roles</div>
    </div>
    ${exp.map(e => `
      <div class="exp-card">
        <div class="exp-title">${e.title}</div>
        <div class="exp-company">🏢 ${e.company}</div>
        <div class="exp-period">📅 ${e.period}</div>
        <div class="exp-desc">${e.description}</div>
      </div>
    `).join('')}
  `;
}

function buildProjectsContent() {
  const projects = CONFIG.projects;
  return `
    <div class="panel-header">
      <div class="panel-glow-bar"></div>
      <div class="panel-zone-tag">◆ ZONE 3</div>
      <div class="panel-title">PROJECTS</div>
      <div class="panel-subtitle">${projects.length} Featured Projects</div>
    </div>
    ${projects.map(proj => `
      <div class="project-card" style="border-top: 2px solid transparent; background-image: linear-gradient(var(--panel-bg), var(--panel-bg)), ${proj.gradient}; background-origin: border-box; background-clip: padding-box, border-box;">
        <div class="project-header">
          <span class="project-emoji">${proj.emoji}</span>
          <span class="project-name">${proj.name}</span>
        </div>
        <p class="project-desc">${proj.description}</p>
        <div class="project-tags">
          ${proj.tags.map(t => `<span class="tag">${t}</span>`).join('')}
        </div>
      </div>
    `).join('')}
  `;
}

function buildSkillsContent() {
  const skills = CONFIG.skills;
  return `
    <div class="panel-header">
      <div class="panel-glow-bar"></div>
      <div class="panel-zone-tag">◆ ZONE 4</div>
      <div class="panel-title">SKILLS</div>
    </div>
    ${skills.map(cat => `
      <div class="skill-category">
        <div class="skill-cat-name">${cat.category}</div>
        ${cat.items.map(item => `
          <div class="skill-item">
            <div class="skill-row">
              <span class="skill-name">${item.name}</span>
              <span class="skill-level-text">${item.level}%</span>
            </div>
            <div class="skill-bar-track">
              <div class="skill-bar-fill" data-level="${item.level}" style="width: 0%"></div>
            </div>
          </div>
        `).join('')}
      </div>
    `).join('')}
  `;
}

function buildEducationContent() {
  const edu = CONFIG.education;
  const certs = CONFIG.certifications;
  return `
    <div class="panel-header">
      <div class="panel-glow-bar"></div>
      <div class="panel-zone-tag">◆ ZONE 5</div>
      <div class="panel-title">EDUCATION</div>
    </div>
    ${edu.map(e => `
      <div class="edu-card">
        <div class="edu-icon">${e.icon}</div>
        <div class="edu-degree">${e.degree}</div>
        <div class="edu-institution">🏛️ ${e.institution}</div>
        <div class="edu-period">📅 ${e.period}</div>
        <div class="edu-desc">${e.description}</div>
      </div>
    `).join('')}
    ${certs.length > 0 ? `
      <div class="section-mini-head">▸ CERTIFICATIONS & BADGES</div>
      <div class="cert-grid">
        ${certs.map(c => `
          <div class="cert-card">
            <span class="cert-icon">${c.icon}</span>
            <div class="cert-info">
              <div class="cert-name">${c.name}</div>
              <div class="cert-issuer">${c.issuer}</div>
            </div>
          </div>
        `).join('')}
      </div>
    ` : ''}
  `;
}

function buildContactContent() {
  const contact = CONFIG.contact;
  return `
    <div class="panel-header">
      <div class="panel-glow-bar"></div>
      <div class="panel-zone-tag">◆ ZONE 6</div>
      <div class="panel-title">CONTACT</div>
    </div>
    <div class="contact-greeting">${contact.greeting}</div>
    <p class="contact-message">${contact.message}</p>
    <div class="contact-links">
      ${contact.links.map(l => `
        <a href="${l.url}" class="contact-link" target="_blank" rel="noopener">
          <span class="contact-link-icon">${l.icon}</span>
          <span class="contact-link-text">${l.text}</span>
        </a>
      `).join('')}
    </div>
  `;
}

// ============================================
//  LOADING SCREEN
// ============================================
function updateLoadingStatus(status, percent) {
  const statusEl = document.querySelector('.loading-status');
  const fill = document.querySelector('.loading-bar-fill');
  const percentEl = document.querySelector('.loading-percent');

  if (statusEl) statusEl.textContent = `> ${status}`;
  if (fill) fill.style.width = `${percent}%`;
  if (percentEl) percentEl.textContent = `${percent}%`;
}

function hideLoadingScreen() {
  const screen = document.getElementById('loading-screen');
  if (screen) screen.classList.add('hidden');
}

// ============================================
//  CINEMATIC INTRO
// ============================================
function showCinematicIntro() {
  const intro = document.getElementById('cinematic-intro');
  if (!intro) return;

  intro.style.opacity = '1';
  intro.style.pointerEvents = 'all';

  // Open cinematic bars after a moment
  setTimeout(() => {
    const bars = intro.querySelectorAll('.cinematic-bars');
    bars.forEach(b => b.classList.add('collapsed'));
  }, 300);

  // Show intro text
  const textContainer = intro.querySelector('.intro-text-container');
  if (textContainer) {
    textContainer.style.animationDelay = '0.5s';
  }

  // Fade out intro
  setTimeout(() => {
    intro.style.opacity = '0';
    setTimeout(() => {
      intro.style.display = 'none';
      // Show zone 0 panel
      onZoneChange(0);
    }, 1000);
  }, 3000);
}

// ============================================
//  NOTIFICATIONS
// ============================================
function showNotification(message) {
  const el = document.getElementById('notification');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2500);
}

// ============================================
//  CUSTOM EVENTS
// ============================================
document.addEventListener('navigateZone', e => {
  navigateToZone(e.detail);
});

// ============================================
//  START
// ============================================
init().catch(console.error);