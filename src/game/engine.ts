import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  computeGrade,
  EQUIPMENT_SPECS,
  LEVEL_CONFIGS,
  PLACEMENT_SLOTS,
  type CameraMode,
  type EquipmentType,
  type GameHudSnapshot,
  type LevelConfig,
  type MissionResult,
  type ObjectiveItem,
  type PlacementSlotDef,
  type ScoreBreakdown,
  type ToastMessage,
} from './types';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import {
  createCar,
  createCommercialBuilding,
  createEngineerCharacter,
  createEquipmentModel,
  createFloodGaugePole,
  createHouse,
  createStreetlight,
  createTree,
  type EngineerRig,
  type EquipmentInstanceVisual,
} from './models';
import type { SoundEngine } from './sound';
import { WaterFlowSystem, type ActiveDrainTarget } from './waterEffects';

interface ActiveSlotState {
  def: PlacementSlotDef;
  markerMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  beaconMesh: THREE.Mesh;
  alertMesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
  installedType: EquipmentType | null;
  visual: EquipmentInstanceVisual | null;
  clogged: boolean;
  boostTimer: number;
  flashTimer: number;
  flashColor: number;
}

interface EngineCallbacks {
  onHudUpdate: (snapshot: GameHudSnapshot) => void;
  onToast: (toast: Omit<ToastMessage, 'id'>) => void;
  onMissionEnd: (result: MissionResult) => void;
  onPauseRequest: () => void;
}

// Reusable module-scope math objects (zero GC in render loop)
const _v3a = new THREE.Vector3();
const _v3b = new THREE.Vector3();
const _v3Forward = new THREE.Vector3();
const _v3Right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _mat4 = new THREE.Matrix4();
const _color = new THREE.Color();

export class FloodGameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private sound: SoundEngine;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureSet;
  private pmremGenerator: THREE.PMREMGenerator;
  private envRenderTarget: THREE.WebGLRenderTarget;

  private engineer: EngineerRig;
  private engineerVelY = 0;
  private engineerGroundY = 0.16;
  private floodWaterMesh!: THREE.Mesh;
  private floodWaterMat!: THREE.MeshStandardMaterial;
  private floodBaseZ!: Float32Array;
  private canalWaterMesh!: THREE.Mesh;
  private waterFlow!: WaterFlowSystem;
  private activeDrainsCache: ActiveDrainTarget[] = [];
  private rainMesh!: THREE.InstancedMesh;
  private rainPositions!: Float32Array;
  private rainSpeeds!: Float32Array;
  private rainCount = 480;
  private cars: { mesh: THREE.Group; baseY: number; phase: number }[] = [];

  private slotStates: ActiveSlotState[] = [];
  private hitMeshes: THREE.Mesh[] = [];
  private dynamicGroup = new THREE.Group();
  private ghostGroup = new THREE.Group();
  private ghostVisual: EquipmentInstanceVisual | null = null;
  private ghostType: EquipmentType | null = null;

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private hoveredSlotId: string | null = null;
  private lastRaycastMs = 0;

  // Input state
  private keys = new Set<string>();
  private isDragging = false;
  private dragMoved = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private lastMouseX = 0;
  private lastMouseY = 0;

  // Camera rig state
  private cameraMode: CameraMode = 'third_person';
  private camYaw = 0.58;
  private camPitch = 0.58;
  private camDist = 25;
  private camTarget = new THREE.Vector3(0, 0.8, 0);
  private freeTarget = new THREE.Vector3(2, 0.8, 0);
  private menuOrbitAngle = 0.35;

  // Simulation state
  private mode: 'showcase' | 'playing' | 'paused' | 'ended' = 'showcase';
  private currentLevel: LevelConfig = LEVEL_CONFIGS[0];
  private selectedTool: EquipmentType = 'pipe';

  private waterLevelCm = 12;
  private peakWaterCm = 12;
  private basinStoredCm = 0;
  private timeElapsedSec = 0;
  private safeHoldSec = 0;
  private budgetRemaining = 900;
  private installedCount = 0;
  private optimalPlacements = 0;
  private wrongAttempts = 0;
  private overflowCount = 0;
  private overflowCooldown = 0;
  private cleansCount = 0;
  private clogTimer = 18;
  private tipIndex = 0;
  private tipTimer = 0;
  private currentScore = 0;

  private hudEmitAccum = 0;
  private walkPhase = 0;
  private frameId = 0;
  private lastFrameTime = 0;
  private disposed = false;

  constructor(container: HTMLElement, sound: SoundEngine, callbacks: EngineCallbacks) {
    this.container = container;
    this.sound = sound;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const skyColor = 0x5c718a;
    this.scene.background = new THREE.Color(skyColor);
    this.scene.fog = new THREE.FogExp2(skyColor, 0.0115);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;

    const aspect = (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(48, aspect, 0.5, 220);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    this.setupLighting();
    this.buildEnvironment();
    this.waterFlow = new WaterFlowSystem();
    this.scene.add(this.waterFlow.group);

    this.engineer = createEngineerCharacter();
    // Soft radial contact shadow grounded under engineer boots
    const engShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 18),
      new THREE.MeshBasicMaterial({ color: 0x050a12, transparent: true, opacity: 0.42, depthWrite: false })
    );
    engShadow.rotation.x = -Math.PI / 2;
    engShadow.position.y = 0.03;
    this.engineer.root.add(engShadow);
    this.engineer.root.position.set(-10, this.engineerGroundY, 7.2);
    this.scene.add(this.engineer.root);

    this.scene.add(this.dynamicGroup);
    this.ghostGroup.visible = false;
    this.scene.add(this.ghostGroup);
    this.rebuildGhost(this.selectedTool);

    this.buildRainSystem();
    this.setupLevelSlots(1);
    this.populateShowcaseEquipment();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastFrameTime = performance.now();
    this.tick();
  }

  private setupLighting(): void {
    // Cool overcast sky vs warm urban asphalt ground
    const hemi = new THREE.HemisphereLight(0xc8dcf4, 0x3f4a52, 0.95);
    this.scene.add(hemi);

    // Warm sun breaking softly through monsoon clouds
    const sun = new THREE.DirectionalLight(0xfff1d6, 1.85);
    sun.position.set(28, 42, 22);
    sun.castShadow = !this.isSoftwareGl;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 110;
    sun.shadow.camera.left = -36;
    sun.shadow.camera.right = 40;
    sun.shadow.camera.top = 28;
    sun.shadow.camera.bottom = -28;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    this.scene.add(sun);

    // Cool rim backlight for crisp silhouette separation
    const rim = new THREE.DirectionalLight(0x7dd3fc, 0.65);
    rim.position.set(-30, 22, -24);
    this.scene.add(rim);
  }

  private buildEnvironment(): void {
    // Extended outdoor terrain (no floating box in a void!)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({ map: this.textures.grass, roughness: 0.96, metalness: 0 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Main Urban Road (X: -26..+24, Z: -5.5..+5.5)
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(50, 0.14, 11),
      new THREE.MeshStandardMaterial({
        map: this.textures.asphalt,
        roughness: 0.42, // damp asphalt sheen
        metalness: 0.08,
      })
    );
    road.position.set(-1, -0.05, 0);
    road.receiveShadow = true;
    this.scene.add(road);

    // Continuation road west beyond playable zone for horizon depth
    const roadWest = new THREE.Mesh(
      new THREE.BoxGeometry(70, 0.14, 11),
      new THREE.MeshStandardMaterial({ map: this.textures.asphalt, roughness: 0.48, metalness: 0.06 })
    );
    roadWest.position.set(-61, -0.06, 0);
    this.scene.add(roadWest);

    // Concrete Sidewalks (North & South)
    const swMat = new THREE.MeshStandardMaterial({ map: this.textures.sidewalk, roughness: 0.88 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 });

    [-7.55, 7.55].forEach((zPos) => {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(56, 0.24, 4.1), swMat);
      sw.position.set(-4, 0.04, zPos);
      sw.receiveShadow = true;
      this.scene.add(sw);

      const curb = new THREE.Mesh(new THREE.BoxGeometry(56, 0.26, 0.28), curbMat);
      curb.position.set(-4, 0.06, zPos > 0 ? 5.56 : -5.56);
      curb.receiveShadow = true;
      this.scene.add(curb);
    });

    // Drainage Canal / Storm River on the East edge (X: +24.5..+32.5)
    const canalBed = new THREE.Mesh(
      new THREE.BoxGeometry(9.0, 0.4, 90),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.92 })
    );
    canalBed.position.set(28.5, -1.65, 0);
    this.scene.add(canalBed);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
    const bankW = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.85, 90), wallMat);
    bankW.position.set(24.0, -0.7, 0);
    bankW.receiveShadow = true;
    const bankE = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.85, 90), wallMat);
    bankE.position.set(33.0, -0.7, 0);
    this.scene.add(bankW, bankE);

    // Canal bridge connecting road east toward distant skyline
    const bridgeDeck = new THREE.Mesh(
      new THREE.BoxGeometry(10.6, 0.34, 11.4),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 })
    );
    bridgeDeck.position.set(28.5, 0.28, 0);
    bridgeDeck.castShadow = true;
    bridgeDeck.receiveShadow = true;
    this.scene.add(bridgeDeck);
    [-5.5, 5.5].forEach((zRail) => {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(10.6, 0.72, 0.26),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.35 })
      );
      rail.position.set(28.5, 0.78, zRail);
      rail.castShadow = true;
      this.scene.add(rail);
    });

    // Canal water surface
    this.canalWaterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(8.6, 90),
      new THREE.MeshStandardMaterial({
        color: 0x0e7490,
        roughness: 0.16,
        metalness: 0.18,
        bumpMap: this.textures.waterRipple,
        bumpScale: 0.08,
        transparent: true,
        opacity: 0.88,
      })
    );
    this.canalWaterMesh.rotation.x = -Math.PI / 2;
    this.canalWaterMesh.position.set(28.5, -0.58, 0);
    this.scene.add(this.canalWaterMesh);

    // Dynamic Flood Water Plane covering the road basin
    this.floodWaterMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.14,
      metalness: 0.22,
      bumpMap: this.textures.waterRipple,
      bumpScale: 0.05,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    this.floodWaterMesh = new THREE.Mesh(new THREE.PlaneGeometry(49.5, 11.2, 28, 10), this.floodWaterMat);
    this.floodWaterMesh.rotation.x = -Math.PI / 2;
    this.floodWaterMesh.position.set(-1, 0.08, 0);
    this.floodWaterMesh.renderOrder = 2;
    const posAttr = this.floodWaterMesh.geometry.attributes.position as THREE.BufferAttribute;
    this.floodBaseZ = new Float32Array(posAttr.count);
    for (let i = 0; i < posAttr.count; i++) {
      this.floodBaseZ[i] = posAttr.getZ(i);
    }
    this.scene.add(this.floodWaterMesh);

    // Flood Depth Gauge Pole (visual diegetic readout right at roadside)
    const gauge = createFloodGaugePole(this.textures);
    gauge.position.set(-3.2, 0.16, -5.85);
    this.scene.add(gauge);
    const gauge2 = createFloodGaugePole(this.textures);
    gauge2.position.set(18.2, 0.16, 5.85);
    gauge2.rotation.y = Math.PI;
    this.scene.add(gauge2);

    // North neighborhood buildings (houses, shophouses, modern mid-rise)
    const h1 = createHouse(this.textures, 0xb91c1c, 0xfef3c7, 6.2, 5.2);
    h1.position.set(-15, 0, -13.5);
    const h2 = createHouse(this.textures, 0x0f766e, 0xe0f2fe, 5.8, 5.0);
    h2.position.set(-7.5, 0, -13.8);
    const s1 = createCommercialBuilding(this.textures, 8.8, 6.8, 5.6, 'shop', 0xf1f5f9);
    s1.position.set(1.5, 0, -13.8);
    const off1 = createCommercialBuilding(this.textures, 14.5, 7.2, 6.2, 'office', 0xe2e8f0);
    off1.position.set(42, 0, -13.0);
    const off2 = createCommercialBuilding(this.textures, 11.2, 6.4, 5.8, 'office', 0xdbeafe);
    off2.position.set(42, 0, 12.5);
    this.scene.add(h1, h2, s1, off1, off2);

    // South neighborhood buildings
    const s2 = createCommercialBuilding(this.textures, 9.6, 6.6, 5.4, 'shop', 0xfde68a);
    s2.position.set(-16, 0, 13.8);
    const h3 = createHouse(this.textures, 0x9a3412, 0xfef2f2, 5.8, 5.0);
    h3.position.set(2.5, 0, 13.6);
    const h4 = createHouse(this.textures, 0x334155, 0xe2e8f0, 6.2, 5.2);
    h4.position.set(11.5, 0, 13.6);
    const off3 = createCommercialBuilding(this.textures, 12.4, 6.4, 5.8, 'office', 0xcbd5e1);
    off3.position.set(-28, 0, -13.5);
    this.scene.add(s2, h3, h4, off3);

    // Distant city skyline backdrop silhouettes beyond fog band
    const skylineMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
    const skylineSpots: [number, number, number, number, number][] = [
      [-45, -36, 9, 22, 9],
      [-28, -40, 11, 28, 10],
      [-10, -44, 12, 19, 9],
      [14, -40, 10, 26, 10],
      [48, -32, 12, 30, 11],
      [54, 24, 11, 24, 9],
      [-34, 34, 10, 20, 9],
      [0, 38, 13, 18, 9],
      [24, 38, 10, 23, 9],
    ];
    skylineSpots.forEach(([x, z, w, h, d]) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), skylineMat);
      b.position.set(x, h / 2, z);
      this.scene.add(b);
    });

    // Parked / stranded cars along the road (gently bob when water deepens!)
    const carDefs: [number, number, number, number][] = [
      [-17.2, -2.5, 0, 0xef4444],
      [-7.2, 2.3, Math.PI, 0xf8fafc],
      [5.5, -2.2, 0, 0x2563eb],
      [14.2, 2.4, Math.PI, 0xf59e0b],
    ];
    carDefs.forEach(([x, z, rotY, colorHex], idx) => {
      const car = createCar(colorHex);
      car.position.set(x, 0.02, z);
      car.rotation.y = rotY;
      this.scene.add(car);
      this.cars.push({ mesh: car, baseY: 0.02, phase: idx * 1.4 });
    });

    // Streetlights along both sidewalks
    [-18, -9, 0, 9, 18].forEach((x) => {
      const lampN = createStreetlight();
      lampN.position.set(x, 0.16, -6.2);
      this.scene.add(lampN);

      const lampS = createStreetlight();
      lampS.position.set(x, 0.16, 6.2);
      lampS.rotation.y = Math.PI;
      this.scene.add(lampS);
    });

    // Trees around sidewalks & outer perimeter
    const treeCoords: [number, number, number][] = [
      [-21, -9.8, 1.1],
      [-11.8, -10.4, 0.92],
      [7.8, -10.6, 1.05],
      [19.2, -11.2, 0.95],
      [-20.5, 10.6, 1.08],
      [-12.2, 11.2, 0.9],
      [-2.2, 11.0, 1.0],
      [18.8, 10.5, 1.12],
      [36.5, -8.5, 1.25],
      [36.5, 8.8, 1.15],
      [-32, 10.5, 1.2],
      [-32, -9.5, 1.15],
      [-19, -22, 1.4],
      [6, -24, 1.3],
      [18, 22, 1.35],
    ];
    treeCoords.forEach(([x, z, s]) => {
      const tree = createTree(s);
      tree.position.set(x, 0, z);
      this.scene.add(tree);
    });

    // Subtle retention basin plaza concrete pads so players spot where basins belong
    [
      [13.5, -10.8],
      [-7.0, 10.8],
    ].forEach(([x, z]) => {
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 0.12, 4.4),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 })
      );
      pad.position.set(x, 0.04, z);
      pad.receiveShadow = true;
      this.scene.add(pad);
    });
  }

  private buildRainSystem(): void {
    const dropGeo = new THREE.BoxGeometry(0.035, 1.15, 0.035);
    const dropMat = new THREE.MeshBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    this.rainMesh = new THREE.InstancedMesh(dropGeo, dropMat, this.rainCount);
    this.rainMesh.frustumCulled = false;

    this.rainPositions = new Float32Array(this.rainCount * 3);
    this.rainSpeeds = new Float32Array(this.rainCount);

    for (let i = 0; i < this.rainCount; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 64;
      this.rainPositions[i * 3 + 1] = Math.random() * 28;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 34;
      this.rainSpeeds[i] = 20 + Math.random() * 14;
    }
    this.scene.add(this.rainMesh);
  }

  private setupLevelSlots(levelId: number): void {
    // Dispose old slot meshes
    while (this.dynamicGroup.children.length > 0) {
      const child = this.dynamicGroup.children[0];
      this.dynamicGroup.remove(child);
    }
    this.slotStates = [];
    this.hitMeshes = [];

    const slotsForLevel = PLACEMENT_SLOTS.filter((s) => s.levelAvailability.includes(levelId));

    slotsForLevel.forEach((def) => {
      const spec = EQUIPMENT_SPECS[def.allowedType];
      const baseColor = new THREE.Color(spec.colorHex);

      // Subtle slot ground pad
      const markerGeo = new THREE.CircleGeometry(def.allowedType === 'permeable' ? 2.1 : def.allowedType === 'basin' ? 2.2 : 1.15, 24);
      const markerMat = new THREE.MeshBasicMaterial({
        color: baseColor,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const markerMesh = new THREE.Mesh(markerGeo, markerMat);
      markerMesh.rotation.x = -Math.PI / 2;
      markerMesh.position.set(def.x, def.allowedType === 'basin' || def.allowedType === 'pump' ? 0.14 : 0.09, def.z);
      this.dynamicGroup.add(markerMesh);

      // Crisp outer ring indicator
      const outerR = def.allowedType === 'permeable' ? 2.25 : def.allowedType === 'basin' ? 2.4 : 1.3;
      const ringMesh = new THREE.Mesh(
        new THREE.RingGeometry(outerR - 0.16, outerR, 28),
        new THREE.MeshBasicMaterial({
          color: baseColor,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.set(def.x, markerMesh.position.y + 0.01, def.z);
      this.dynamicGroup.add(ringMesh);

      // Vertical translucent beacon beam highlighting active placement targets
      const beaconMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.34, 2.4, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: baseColor,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      beaconMesh.position.set(def.x, 1.35, def.z);
      beaconMesh.visible = false;
      this.dynamicGroup.add(beaconMesh);

      // 3D floating alert diamond above clogged grates
      const alertMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xd97706,
          emissiveIntensity: 0.9,
          roughness: 0.25,
        })
      );
      alertMesh.position.set(def.x, 2.1, def.z);
      alertMesh.visible = false;
      this.dynamicGroup.add(alertMesh);

      // Simplified invisible raycast hit box
      const hitSize = def.allowedType === 'permeable' || def.allowedType === 'basin' ? 4.6 : 2.9;
      const hitMesh = new THREE.Mesh(
        new THREE.BoxGeometry(hitSize, 1.4, hitSize * 0.75),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.set(def.x, 0.5, def.z);
      hitMesh.userData = { slotId: def.id };
      this.dynamicGroup.add(hitMesh);
      this.hitMeshes.push(hitMesh);

      this.slotStates.push({
        def,
        markerMesh,
        ringMesh,
        beaconMesh,
        alertMesh,
        hitMesh,
        installedType: null,
        visual: null,
        clogged: false,
        boostTimer: 0,
        flashTimer: 0,
        flashColor: 0xffffff,
      });
    });
  }

  /** Populates live working pump, pipe, and basin in showcase menu view so water visibly flows right away. */
  private populateShowcaseEquipment(): void {
    this.setupLevelSlots(3);
    const demoSlots = ['pipe_n2', 'pipe_s1', 'pump_n', 'pump_mid', 'grate_n1', 'chan_n1', 'basin_n', 'perm_2'];
    for (const id of demoSlots) {
      const slot = this.slotStates.find((s) => s.def.id === id);
      if (!slot || slot.installedType) continue;
      slot.installedType = slot.def.allowedType;
      const visual = createEquipmentModel(slot.def.allowedType, this.textures, false);
      visual.group.position.set(slot.def.x, slot.def.allowedType === 'pump' ? 0.14 : 0.02, slot.def.z);
      visual.group.rotation.y = slot.def.rotationY ?? 0;
      this.dynamicGroup.add(visual.group);
      slot.visual = visual;
      slot.markerMesh.visible = false;
      slot.ringMesh.visible = false;
      slot.beaconMesh.visible = false;
    }
  }

  private rebuildGhost(type: EquipmentType): void {
    if (this.ghostType === type && this.ghostVisual) return;
    while (this.ghostGroup.children.length > 0) {
      this.ghostGroup.remove(this.ghostGroup.children[0]);
    }
    this.ghostVisual = createEquipmentModel(type, this.textures, true);
    this.ghostGroup.add(this.ghostVisual.group);
    this.ghostType = type;
  }

  // ---- Public API called by React ----

  public startLevel(levelId: number): void {
    const found = LEVEL_CONFIGS.find((l) => l.id === levelId) ?? LEVEL_CONFIGS[0];
    this.currentLevel = found;
    this.setupLevelSlots(found.id);

    this.waterLevelCm = found.initialWaterCm;
    this.peakWaterCm = found.initialWaterCm;
    this.basinStoredCm = 0;
    this.timeElapsedSec = 0;
    this.safeHoldSec = 0;
    this.budgetRemaining = found.budget;
    this.installedCount = 0;
    this.optimalPlacements = 0;
    this.wrongAttempts = 0;
    this.overflowCount = 0;
    this.overflowCooldown = 4;
    this.cleansCount = 0;
    this.clogTimer = found.id === 1 ? 22 : found.clogIntervalSec;
    this.tipIndex = 0;
    this.tipTimer = 0;
    this.currentScore = 0;

    this.engineer.root.position.set(-10, 0.16, 7.2);
    this.engineer.root.rotation.y = Math.PI / 2;
    this.camYaw = 0.35;
    this.camPitch = 0.62;
    this.camDist = 24;
    this.freeTarget.set(0, 0.6, 0);

    this.selectedTool = found.id === 3 ? 'pump' : 'pipe';
    this.rebuildGhost(this.selectedTool);

    this.mode = 'playing';
    this.sound.unlock();
    this.emitHud();
    this.callbacks.onToast({
      text: `เริ่มภารกิจ ${found.titleTh}`,
      tone: 'info',
    });
  }

  public setShowcaseMode(): void {
    this.mode = 'showcase';
    this.ghostGroup.visible = false;
    this.waterLevelCm = 22;
    this.populateShowcaseEquipment();
    this.sound.updateRainIntensity(55, false);
  }

  public setPaused(paused: boolean): void {
    if (this.mode === 'ended' || this.mode === 'showcase') return;
    this.mode = paused ? 'paused' : 'playing';
    this.keys.clear();
    if (paused) this.ghostGroup.visible = false;
  }

  public setSelectedTool(tool: EquipmentType): void {
    this.selectedTool = tool;
    this.rebuildGhost(tool);
    this.emitHud();
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    if (mode === 'free') {
      this.freeTarget.copy(this.engineer.root.position);
      this.camDist = Math.max(this.camDist, 28);
      this.camPitch = 0.78;
    } else {
      this.camDist = 22;
      this.camPitch = 0.58;
    }
    this.emitHud();
  }

  public interactNearest(): void {
    if (this.mode !== 'playing') return;
    const nearest = this.findNearestInteractable();
    if (!nearest) return;

    this.sound.unlock();

    if (nearest.clogged) {
      nearest.clogged = false;
      if (nearest.visual?.debrisGroup) {
        nearest.visual.debrisGroup.visible = false;
      }
      this.cleansCount += 1;
      this.recalcLiveScore();
      this.sound.playInteract(false);
      this.callbacks.onToast({
        text: `ทำความสะอาด${EQUIPMENT_SPECS[nearest.installedType!].shortNameTh}เรียบร้อย`,
        tone: 'success',
        delta: '+25',
      });
      this.emitHud();
      return;
    }

    if (nearest.installedType === 'pump') {
      nearest.boostTimer = 12;
      this.sound.playInteract(true);
      this.callbacks.onToast({
        text: 'เร่งกำลังเครื่องสูบน้ำเป็น 165% นาน 12 วินาที',
        tone: 'success',
      });
      this.emitHud();
      return;
    }

    if (nearest.installedType === 'basin') {
      const drained = Math.min(this.basinStoredCm, 12);
      this.basinStoredCm -= drained;
      this.waterLevelCm = Math.max(0, this.waterLevelCm - 2.2);
      this.sound.playInteract(false);
      this.callbacks.onToast({
        text: 'เปิดประตูน้ำบ่อพัก ระบายน้ำสำรองลงคลองสำเร็จ',
        tone: 'info',
      });
      this.emitHud();
      return;
    }

    this.sound.playInteract(false);
    this.callbacks.onToast({
      text: `${EQUIPMENT_SPECS[nearest.installedType!].nameTh}ทำงานปกติ`,
      tone: 'info',
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.unbindEvents();
    this.waterFlow.dispose();
    this.textures.dispose();
    this.envRenderTarget.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }

  // ---- Input Binding ----

  private onResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (e.code === 'Escape') {
      if (this.mode === 'playing' || this.mode === 'paused') {
        e.preventDefault();
        this.callbacks.onPauseRequest();
      }
      return;
    }

    if (this.mode !== 'playing') return;

    this.keys.add(e.code);
    if (e.code === 'Space' && this.cameraMode === 'third_person') {
      if (this.engineer.root.position.y <= this.engineerGroundY + 0.02) {
        this.engineerVelY = 6.2;
      }
      e.preventDefault();
    } else if (e.code === 'KeyE') {
      this.interactNearest();
    } else if (e.code === 'Digit1') this.setSelectedTool('pipe');
    else if (e.code === 'Digit2') this.setSelectedTool('grate');
    else if (e.code === 'Digit3') this.setSelectedTool('channel');
    else if (e.code === 'Digit4') this.setSelectedTool('permeable');
    else if (e.code === 'Digit5') this.setSelectedTool('pump');
    else if (e.code === 'Digit6') this.setSelectedTool('basin');
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.mode !== 'playing') return;
    this.sound.unlock();
    this.isDragging = true;
    this.dragMoved = false;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.mode !== 'playing') return;

    if (this.isDragging) {
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      if (Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY) > 6) {
        this.dragMoved = true;
      }
      this.camYaw -= dx * 0.0065;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0055, 0.28, 1.32);
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    }

    const now = performance.now();
    if (now - this.lastRaycastMs < 40) return;
    this.lastRaycastMs = now;

    this.updateHoveredSlot(e.clientX, e.clientY);
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (this.mode !== 'playing') {
      this.isDragging = false;
      return;
    }
    const wasClick = this.isDragging && !this.dragMoved && e.button === 0;
    this.isDragging = false;

    if (wasClick) {
      this.updateHoveredSlot(e.clientX, e.clientY);
      if (this.hoveredSlotId) {
        this.tryInstallAtSlot(this.hoveredSlotId);
      }
    }
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.mode !== 'playing') return;
    e.preventDefault();
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.018, 10, 44);
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: false });
    dom.addEventListener('contextmenu', this.onContextMenu);
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private unbindEvents(): void {
    const dom = this.renderer.domElement;
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
  }

  private updateHoveredSlot(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitMeshes, false);

    if (hits.length > 0) {
      const slotId = hits[0].object.userData.slotId as string;
      this.hoveredSlotId = slotId;
      const slot = this.slotStates.find((s) => s.def.id === slotId);
      if (slot && !slot.installedType) {
        this.ghostGroup.visible = true;
        this.ghostGroup.position.set(slot.def.x, 0.08, slot.def.z);
        this.ghostGroup.rotation.y = slot.def.rotationY ?? 0;
        const matched = slot.def.allowedType === this.selectedTool;
        this.tintGhost(matched ? 0x10b981 : 0xef4444);
        this.renderer.domElement.style.cursor = matched ? 'pointer' : 'not-allowed';
      } else {
        this.ghostGroup.visible = false;
        this.renderer.domElement.style.cursor = 'pointer';
      }
    } else {
      this.hoveredSlotId = null;
      this.ghostGroup.visible = false;
      this.renderer.domElement.style.cursor = 'grab';
    }
  }

  private tintGhost(hex: number): void {
    if (!this.ghostVisual) return;
    this.ghostVisual.group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (mat && 'emissive' in mat) {
          mat.emissive.setHex(hex);
          mat.emissiveIntensity = 0.6;
        }
      }
    });
  }

  private tryInstallAtSlot(slotId: string): void {
    const slot = this.slotStates.find((s) => s.def.id === slotId);
    if (!slot) return;

    if (slot.installedType) {
      this.callbacks.onToast({
        text: `ช่องนี้ติดตั้ง${EQUIPMENT_SPECS[slot.installedType].shortNameTh}แล้ว (เดินเข้าใกล้แล้วกด E)`,
        tone: 'info',
      });
      return;
    }

    const spec = EQUIPMENT_SPECS[this.selectedTool];

    if (slot.def.allowedType !== this.selectedTool) {
      // Wrong placement penalty (-30)
      this.wrongAttempts += 1;
      slot.flashTimer = 0.9;
      slot.flashColor = 0xef4444;
      this.recalcLiveScore();
      this.sound.playError();
      const expected = EQUIPMENT_SPECS[slot.def.allowedType];
      this.callbacks.onToast({
        text: `ติดตั้งผิดตำแหน่ง! จุดนี้ควรติดตั้ง ${expected.nameTh}`,
        tone: 'danger',
        delta: '-30',
      });
      this.emitHud();
      return;
    }

    if (this.budgetRemaining < spec.cost) {
      slot.flashTimer = 0.6;
      slot.flashColor = 0xf59e0b;
      this.sound.playError();
      this.callbacks.onToast({
        text: `งบประมาณไม่เพียงพอ (ต้องใช้ ฿${spec.cost})`,
        tone: 'warning',
      });
      return;
    }

    // Valid installation!
    this.budgetRemaining -= spec.cost;
    this.installedCount += 1;
    this.optimalPlacements += 1;
    slot.installedType = this.selectedTool;

    const visual = createEquipmentModel(this.selectedTool, this.textures, false);
    visual.group.position.set(slot.def.x, slot.def.allowedType === 'pump' ? 0.14 : 0.02, slot.def.z);
    visual.group.rotation.y = slot.def.rotationY ?? 0;
    this.dynamicGroup.add(visual.group);
    slot.visual = visual;
    slot.markerMesh.visible = false;
    slot.ringMesh.visible = false;
    this.ghostGroup.visible = false;

    this.recalcLiveScore();
    this.sound.playInstall();
    this.callbacks.onToast({
      text: `ติดตั้ง${spec.nameTh}สำเร็จ`,
      tone: 'success',
      delta: '+50',
    });
    this.emitHud();
  }

  private findNearestInteractable(): ActiveSlotState | null {
    const px = this.engineer.root.position.x;
    const pz = this.engineer.root.position.z;
    let best: ActiveSlotState | null = null;
    let bestDist = 5.4;

    for (const s of this.slotStates) {
      if (!s.installedType) continue;
      const d = Math.hypot(s.def.x - px, s.def.z - pz);
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    return best;
  }

  private recalcLiveScore(): void {
    this.currentScore = Math.max(
      0,
      this.optimalPlacements * 50 +
        this.cleansCount * 25 -
        this.wrongAttempts * 30 -
        this.overflowCount * 50
    );
  }

  private computeDrainageStats(): {
    rainfallMmHr: number;
    inflowCmSec: number;
    drainCmSec: number;
    basinCapCm: number;
    efficiencyPct: number;
  } {
    const lvl = this.currentLevel;
    const stormProgress = Math.min(1, this.timeElapsedSec / Math.max(1, lvl.durationSec * 0.72));
    // Smooth sinusoidal storm pulse between base and peak
    const wave = 0.5 + 0.5 * Math.sin(this.timeElapsedSec * 0.14);
    const rainfallMmHr = THREE.MathUtils.lerp(lvl.baseRainfallMmHr, lvl.peakRainfallMmHr, stormProgress * 0.6 + wave * 0.4);

    let infiltrationBonus = 0;
    let drainCmSec = 0.16; // small existing legacy street drain
    let basinCapCm = 0;

    for (const s of this.slotStates) {
      if (!s.installedType) continue;
      const spec = EQUIPMENT_SPECS[s.installedType];
      const clogMult = s.clogged ? 0.22 : 1.0;
      const boostMult = s.boostTimer > 0 ? 1.65 : 1.0;
      drainCmSec += spec.drainRate * clogMult * boostMult;
      infiltrationBonus += spec.infiltrationRate * clogMult;
      basinCapCm += spec.storageBonus;
    }

    const baseInflow = rainfallMmHr * 0.0145;
    const inflowCmSec = Math.max(0.18, baseInflow - infiltrationBonus);

    const efficiencyPct = Math.min(100, Math.round((drainCmSec / Math.max(0.25, inflowCmSec)) * 72));
    return { rainfallMmHr, inflowCmSec, drainCmSec, basinCapCm, efficiencyPct };
  }

  private buildObjectives(): ObjectiveItem[] {
    const lvl = this.currentLevel;
    const counts: Partial<Record<EquipmentType, number>> = {};
    for (const s of this.slotStates) {
      if (s.installedType) {
        counts[s.installedType] = (counts[s.installedType] ?? 0) + 1;
      }
    }

    const list: ObjectiveItem[] = [];
    (Object.entries(lvl.requiredCounts) as [EquipmentType, number][]).forEach(([eq, target]) => {
      const done = counts[eq] ?? 0;
      list.push({
        id: `req_${eq}`,
        labelTh: `ติดตั้ง${EQUIPMENT_SPECS[eq].shortNameTh}`,
        completed: done >= target,
        progressText: `${Math.min(done, target)}/${target}`,
      });
    });

    list.push({
      id: 'drain_target',
      labelTh: `ลดระดับน้ำต่ำกว่า ${lvl.targetWaterCm} ซม. (${Math.ceil(lvl.winHoldSec)} วิ)`,
      completed: this.safeHoldSec >= lvl.winHoldSec,
      progressText: this.safeHoldSec > 0 ? `${Math.min(lvl.winHoldSec, this.safeHoldSec).toFixed(0)}/${lvl.winHoldSec} วิ` : `${Math.round(this.waterLevelCm)} ซม.`,
    });

    return list;
  }

  private finishMission(won: boolean, reasonTh: string): void {
    if (this.mode === 'ended') return;
    this.mode = 'ended';
    this.ghostGroup.visible = false;

    const lvl = this.currentLevel;
    const stats = this.computeDrainageStats();
    const drainSuccess = won ? 100 : 0;
    const optimalPlacements = this.optimalPlacements * 50;
    const budgetBonus = won && this.budgetRemaining >= lvl.budget * 0.25 ? 100 : 0;
    const floodPreventionBonus = won && this.peakWaterCm <= lvl.dangerWaterCm ? 200 : 0;
    const timeRemaining = Math.max(0, lvl.durationSec - this.timeElapsedSec);
    const timeBonus = won ? Math.round((timeRemaining / lvl.durationSec) * 100) : 0;
    const cleanBonus = this.cleansCount * 25;
    const wrongPlacementPenalty = -(this.wrongAttempts * 30);
    const floodOverflowPenalty = -(this.overflowCount * 50);

    const total = Math.max(
      0,
      drainSuccess +
        optimalPlacements +
        budgetBonus +
        floodPreventionBonus +
        timeBonus +
        cleanBonus +
        wrongPlacementPenalty +
        floodOverflowPenalty
    );

    const scoreBreakdown: ScoreBreakdown = {
      drainSuccess,
      optimalPlacements,
      budgetBonus,
      floodPreventionBonus,
      timeBonus,
      wrongPlacementPenalty,
      floodOverflowPenalty,
      cleanBonus,
      boostBonus: 0,
      total,
    };

    const grade = computeGrade(total, lvl);
    if (won) this.sound.playVictory();
    else this.sound.playFail();

    this.callbacks.onMissionEnd({
      levelId: lvl.id,
      won,
      reasonTh,
      scoreBreakdown,
      grade,
      timeUsedSec: Math.round(this.timeElapsedSec),
      installedCount: this.installedCount,
      efficiencyPct: stats.efficiencyPct,
      budgetRemaining: this.budgetRemaining,
      peakWaterCm: Math.round(this.peakWaterCm),
      finalWaterCm: Math.round(this.waterLevelCm),
      clearsCount: this.cleansCount,
      wrongAttempts: this.wrongAttempts,
      overflowCount: this.overflowCount,
      isNewHighScore: false, // App updates via recordHighScore
    });
  }

  private emitHud(): void {
    const lvl = this.currentLevel;
    const stats = this.computeDrainageStats();
    const cloggedCount = this.slotStates.filter((s) => s.clogged).length;
    const nearest = this.findNearestInteractable();
    let interactPrompt: GameHudSnapshot['interactPrompt'] = null;
    if (nearest && nearest.installedType) {
      const spec = EQUIPMENT_SPECS[nearest.installedType];
      if (nearest.clogged) {
        interactPrompt = {
          slotId: nearest.def.id,
          text: `ทำความสะอาด${spec.shortNameTh} (+25)`,
          subtext: 'มีเศษขยะอุดตัน ทำให้ระบายน้ำช้าลง',
        };
      } else if (nearest.installedType === 'pump') {
        interactPrompt = {
          slotId: nearest.def.id,
          text: nearest.boostTimer > 0 ? `เครื่องสูบน้ำกำลังเร่ง (${Math.ceil(nearest.boostTimer)} วิ)` : 'เร่งกำลังเครื่องสูบน้ำ (165%)',
          subtext: spec.nameTh,
        };
      } else if (nearest.installedType === 'basin') {
        interactPrompt = {
          slotId: nearest.def.id,
          text: 'เปิดประตูระบายน้ำบ่อพักลงคลอง',
          subtext: `น้ำในบ่อ ${stats.basinCapCm > 0 ? Math.round((this.basinStoredCm / stats.basinCapCm) * 100) : 0}%`,
        };
      } else {
        interactPrompt = {
          slotId: nearest.def.id,
          text: `ตรวจสอบ${spec.shortNameTh}`,
          subtext: 'การทำงานปกติ',
        };
      }
    }

    const statusLabel: GameHudSnapshot['statusLabel'] =
      this.waterLevelCm >= lvl.dangerWaterCm
        ? 'วิกฤต'
        : this.waterLevelCm >= lvl.targetWaterCm + 10
        ? 'เฝ้าระวัง'
        : 'ปกติ';

    this.callbacks.onHudUpdate({
      levelId: lvl.id,
      waterLevelCm: this.waterLevelCm,
      maxWaterCm: lvl.failWaterCm,
      dangerWaterCm: lvl.dangerWaterCm,
      targetWaterCm: lvl.targetWaterCm,
      failWaterCm: lvl.failWaterCm,
      peakWaterCm: this.peakWaterCm,
      rainfallMmHr: Math.round(stats.rainfallMmHr),
      drainageRateCmSec: Number(stats.drainCmSec.toFixed(2)),
      inflowRateCmSec: Number(stats.inflowCmSec.toFixed(2)),
      timeRemainingSec: Math.max(0, lvl.durationSec - this.timeElapsedSec),
      timeElapsedSec: this.timeElapsedSec,
      budgetRemaining: this.budgetRemaining,
      budgetInitial: lvl.budget,
      score: this.currentScore,
      installedCount: this.installedCount,
      cloggedCount,
      efficiencyPct: stats.efficiencyPct,
      basinFillPct: stats.basinCapCm > 0 ? Math.min(100, Math.round((this.basinStoredCm / stats.basinCapCm) * 100)) : 0,
      selectedTool: this.selectedTool,
      cameraMode: this.cameraMode,
      objectives: this.buildObjectives(),
      safeHoldProgress: Math.min(1, this.safeHoldSec / Math.max(1, lvl.winHoldSec)),
      interactPrompt,
      activeEngineeringTip: lvl.tipsTh[this.tipIndex % lvl.tipsTh.length],
      statusLabel,
    });
  }

  private updateSimulation(dt: number, elapsed: number): void {
    const lvl = this.currentLevel;

    if (this.mode === 'playing') {
      this.timeElapsedSec += dt;
      this.tipTimer += dt;
      if (this.tipTimer > 12) {
        this.tipTimer = 0;
        this.tipIndex += 1;
      }

      const stats = this.computeDrainageStats();
      this.sound.updateRainIntensity(stats.rainfallMmHr, true);

      // Hydrology step with retention basin surge buffering
      let net = stats.inflowCmSec - stats.drainCmSec;
      if (net > 0 && stats.basinCapCm > 0 && this.basinStoredCm < stats.basinCapCm) {
        const absorb = Math.min(net * 0.72 * dt, stats.basinCapCm - this.basinStoredCm);
        this.basinStoredCm += absorb;
        net -= absorb / Math.max(0.001, dt);
      } else if (net < 0 && this.basinStoredCm > 0) {
        // Slowly release retained water out as street drains clear
        this.basinStoredCm = Math.max(0, this.basinStoredCm - 0.65 * dt);
      }

      this.waterLevelCm = THREE.MathUtils.clamp(this.waterLevelCm + net * dt, 0, lvl.failWaterCm + 2);
      if (this.waterLevelCm > this.peakWaterCm) {
        this.peakWaterCm = this.waterLevelCm;
      }

      // Overflow danger penalty (-50 with fair 12s cooldown)
      if (this.overflowCooldown > 0) this.overflowCooldown -= dt;
      if (this.waterLevelCm >= lvl.dangerWaterCm && this.overflowCooldown <= 0) {
        this.overflowCount += 1;
        this.overflowCooldown = 12;
        this.recalcLiveScore();
        this.sound.playWarning();
        this.callbacks.onToast({
          text: `น้ำท่วมเกินระดับเตือน (${lvl.dangerWaterCm} ซม.)!`,
          tone: 'danger',
          delta: '-50',
        });
      }

      // Dynamic debris clogging on grates / channels
      this.clogTimer -= dt;
      if (this.clogTimer <= 0) {
        this.clogTimer = lvl.clogIntervalSec;
        const activeClogs = this.slotStates.filter((s) => s.clogged).length;
        if (activeClogs < lvl.maxActiveClogs) {
          const candidates = this.slotStates.filter(
            (s) => s.installedType === 'grate' && !s.clogged
          );
          if (candidates.length > 0) {
            const pick = candidates[Math.floor(Math.random() * candidates.length)];
            pick.clogged = true;
            if (pick.visual?.debrisGroup) pick.visual.debrisGroup.visible = true;
            this.sound.playWarning();
            this.callbacks.onToast({
              text: 'เศษขยะอุดตันตะแกรงดักขยะ! เดินเข้าไปใกล้แล้วกด E เพื่อทำความสะอาด',
              tone: 'warning',
            });
          }
        }
      }

      // Win condition: hold water <= targetWaterCm for winHoldSec
      if (this.waterLevelCm <= lvl.targetWaterCm) {
        this.safeHoldSec += dt;
        if (this.safeHoldSec >= lvl.winHoldSec) {
          this.finishMission(true, 'ระบายน้ำและควบคุมระดับน้ำบนถนนได้สำเร็จตามเป้าหมาย!');
          return;
        }
      } else {
        this.safeHoldSec = Math.max(0, this.safeHoldSec - dt * 0.5);
      }

      // Loss conditions
      if (this.waterLevelCm >= lvl.failWaterCm) {
        this.finishMission(false, 'ระดับน้ำท่วมสูงเกินขีดจำกัดความเสียหายของถนน');
        return;
      }
      if (this.timeElapsedSec >= lvl.durationSec) {
        this.finishMission(false, 'หมดเวลาปฏิบัติภารกิจก่อนที่จะควบคุมระดับน้ำได้สำเร็จ');
        return;
      }

      this.updatePlayerAndCamera(dt);
    } else if (this.mode === 'showcase') {
      this.menuOrbitAngle += dt * 0.14;
      const rx = Math.cos(this.menuOrbitAngle) * 28;
      const rz = Math.sin(this.menuOrbitAngle) * 24 + 4;
      this.camera.position.set(rx, 13.5 + Math.sin(elapsed * 0.25) * 1.4, rz);
      this.camera.lookAt(2, 1.8, -1);
      this.waterLevelCm = 15 + Math.sin(elapsed * 0.6) * 2.5;
    }

    // Visual animations (run smoothly in both showcase and gameplay)
    const waterY = 0.04 + (this.waterLevelCm / 80) * 0.92;
    this.floodWaterMesh.position.y = THREE.MathUtils.damp(this.floodWaterMesh.position.y, waterY, 5, dt);
    this.textures.waterRipple.offset.x = (elapsed * 0.08) % 1;
    this.textures.waterRipple.offset.y = (elapsed * 0.05) % 1;

    // Dynamic vertex waves on floodwater surface so water ripples visibly in 3D
    const posAttr = this.floodWaterMesh.geometry.attributes.position as THREE.BufferAttribute;
    const waveAmp = 0.018 + (this.waterLevelCm / 80) * 0.045;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vy = posAttr.getY(i);
      const wave =
        Math.sin(vx * 0.38 + elapsed * 2.8) * waveAmp +
        Math.cos(vy * 0.65 - elapsed * 2.1) * (waveAmp * 0.7);
      posAttr.setZ(i, this.floodBaseZ[i] + wave);
    }
    posAttr.needsUpdate = true;

    // Color shift from clear wet sky-blue to murky floodwater brown-teal as water rises
    const depthRatio = THREE.MathUtils.clamp(this.waterLevelCm / 65, 0, 1);
    _color.setHex(0x38bdf8).lerp(new THREE.Color(0x5c5346), depthRatio * 0.72);
    this.floodWaterMat.color.copy(_color);
    this.floodWaterMat.opacity = 0.36 + depthRatio * 0.44;

    // Cars bob gently if water reaches hubcap level
    const bobAmp = this.waterLevelCm > 26 ? (this.waterLevelCm - 26) * 0.0026 : 0;
    for (const c of this.cars) {
      c.mesh.position.y = c.baseY + Math.sin(elapsed * 2.1 + c.phase) * bobAmp;
      c.mesh.rotation.z = Math.sin(elapsed * 1.6 + c.phase) * bobAmp * 0.35;
    }

    // Animate equipment internals + slot pulse/flash + 3D active-tool beacons & clog alerts
    const basinFillRatio = this.mode === 'showcase' ? 0.55 + Math.sin(elapsed) * 0.15 : Math.min(1, this.basinStoredCm / Math.max(1, 26));
    this.activeDrainsCache.length = 0;

    for (const s of this.slotStates) {
      if (s.boostTimer > 0) s.boostTimer = Math.max(0, s.boostTimer - dt);

      if (s.installedType) {
        s.beaconMesh.visible = false;
        s.alertMesh.visible = s.clogged;
        if (s.clogged) {
          s.alertMesh.position.y = 1.9 + Math.sin(elapsed * 6.5) * 0.25;
          s.alertMesh.rotation.y += dt * 3.5;
        }
        this.activeDrainsCache.push({
          x: s.def.x,
          z: s.def.z,
          type: s.installedType,
          clogged: s.clogged,
          boosted: s.boostTimer > 0,
        });
      } else {
        s.alertMesh.visible = false;
        const matchesTool = this.mode === 'playing' && s.def.allowedType === this.selectedTool;
        s.beaconMesh.visible = matchesTool;
        if (matchesTool) {
          s.beaconMesh.position.y = 1.2 + Math.sin(elapsed * 4.2 + s.def.x) * 0.16;
          (s.beaconMesh.material as THREE.MeshBasicMaterial).opacity = 0.22 + Math.sin(elapsed * 4.2) * 0.1;
        }
      }

      if (s.flashTimer > 0) {
        s.flashTimer = Math.max(0, s.flashTimer - dt);
        const rMat = s.ringMesh.material as THREE.MeshBasicMaterial;
        rMat.color.setHex(s.flashTimer > 0 ? s.flashColor : new THREE.Color(EQUIPMENT_SPECS[s.def.allowedType].colorHex).getHex());
      } else if (!s.installedType) {
        const pulse = 0.55 + 0.3 * Math.sin(elapsed * 3.0 + s.def.x * 0.3);
        const isHovered = s.def.id === this.hoveredSlotId;
        const isMatch = this.mode === 'playing' && s.def.allowedType === this.selectedTool;
        (s.ringMesh.material as THREE.MeshBasicMaterial).opacity = isHovered || isMatch ? 1.0 : pulse * 0.65;
        (s.ringMesh.material as THREE.MeshBasicMaterial).color.setHex(
          isHovered
            ? s.def.allowedType === this.selectedTool
              ? 0x10b981
              : 0xef4444
            : new THREE.Color(EQUIPMENT_SPECS[s.def.allowedType].colorHex).getHex()
        );
      }

      if (s.visual?.impeller) {
        s.visual.impeller.rotation.z += dt * (s.boostTimer > 0 ? 18 : 8.5);
      }
      if (s.visual?.beaconMat) {
        const boosted = s.boostTimer > 0;
        s.visual.beaconMat.color.setHex(boosted ? 0xfacc15 : 0x38bdf8);
        s.visual.beaconMat.emissive.setHex(boosted ? 0xf59e0b : 0x38bdf8);
        s.visual.beaconMat.emissiveIntensity = boosted ? 1.8 : 0.7 + Math.sin(elapsed * 4) * 0.3;
      }
      if (s.visual?.waterMesh) {
        const targetScaleY = 0.15 + basinFillRatio * 0.85;
        s.visual.waterMesh.scale.y = THREE.MathUtils.damp(s.visual.waterMesh.scale.y, targetScaleY, 4, dt);
        s.visual.waterMesh.position.y = (s.visual.baseWaterY ?? 0.25) + (s.visual.waterMesh.scale.y - 0.15) * 0.32;
      }
    }

    // Update real-time 3D water runoff flow, splash ripples & hydraulic discharge jets
    const rainActive = this.mode === 'showcase' ? 0.6 : Math.min(1, this.currentLevel.peakRainfallMmHr / 130);
    this.waterFlow.update(
      dt,
      this.floodWaterMesh.position.y,
      this.waterLevelCm,
      rainActive,
      this.activeDrainsCache
    );

    // Rain particle loop
    for (let i = 0; i < this.rainCount; i++) {
      const idx = i * 3;
      this.rainPositions[idx + 1] -= this.rainSpeeds[i] * dt * (0.7 + rainActive * 0.6);
      this.rainPositions[idx] -= 2.2 * dt;
      if (this.rainPositions[idx + 1] < 0) {
        this.rainPositions[idx] = (Math.random() - 0.5) * 66;
        this.rainPositions[idx + 1] = 22 + Math.random() * 10;
        this.rainPositions[idx + 2] = (Math.random() - 0.5) * 36;
      }
      _mat4.makeTranslation(this.rainPositions[idx], this.rainPositions[idx + 1], this.rainPositions[idx + 2]);
      this.rainMesh.setMatrixAt(i, _mat4);
    }
    this.rainMesh.instanceMatrix.needsUpdate = true;

    this.hudEmitAccum += dt;
    if (this.mode === 'playing' && this.hudEmitAccum >= 0.12) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updatePlayerAndCamera(dt: number): void {
    // Compute camera-relative horizontal basis
    this.camera.getWorldDirection(_v3Forward);
    _v3Forward.y = 0;
    if (_v3Forward.lengthSq() < 0.001) _v3Forward.set(0, 0, -1);
    _v3Forward.normalize();
    _v3Right.crossVectors(_v3Forward, _up).normalize();

    let moveX = 0;
    let moveZ = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;

    _v3a.set(0, 0, 0);
    if (moveX !== 0 || moveZ !== 0) {
      _v3a.addScaledVector(_v3Forward, moveZ).addScaledVector(_v3Right, moveX).normalize();
    }

    if (this.cameraMode === 'third_person') {
      const speed = this.waterLevelCm > 38 ? 6.2 : 8.8;
      if (_v3a.lengthSq() > 0.01) {
        const nextX = THREE.MathUtils.clamp(this.engineer.root.position.x + _v3a.x * speed * dt, -22, 22.8);
        const nextZ = THREE.MathUtils.clamp(this.engineer.root.position.z + _v3a.z * speed * dt, -11.5, 11.5);
        this.engineer.root.position.x = nextX;
        this.engineer.root.position.z = nextZ;

        const targetAngle = Math.atan2(_v3a.x, _v3a.z);
        let diff = targetAngle - this.engineer.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.engineer.root.rotation.y += diff * Math.min(1, dt * 12);

        this.walkPhase += dt * 10;
        const swing = Math.sin(this.walkPhase) * 0.58;
        this.engineer.leftLeg.rotation.x = swing;
        this.engineer.rightLeg.rotation.x = -swing;
        this.engineer.leftArm.rotation.x = -swing * 0.7;
        this.engineer.rightArm.rotation.x = swing * 0.7;
        this.engineer.bodyGroup.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.06;
      } else {
        this.engineer.leftLeg.rotation.x = THREE.MathUtils.damp(this.engineer.leftLeg.rotation.x, 0, 10, dt);
        this.engineer.rightLeg.rotation.x = THREE.MathUtils.damp(this.engineer.rightLeg.rotation.x, 0, 10, dt);
        this.engineer.leftArm.rotation.x = THREE.MathUtils.damp(this.engineer.leftArm.rotation.x, 0, 10, dt);
        this.engineer.rightArm.rotation.x = THREE.MathUtils.damp(this.engineer.rightArm.rotation.x, 0, 10, dt);
        this.engineer.bodyGroup.position.y = THREE.MathUtils.damp(this.engineer.bodyGroup.position.y, 0, 10, dt);
      }
      // Vertical jump gravity physics
      this.engineerVelY -= 16.5 * dt;
      this.engineer.root.position.y += this.engineerVelY * dt;
      if (this.engineer.root.position.y < this.engineerGroundY) {
        this.engineer.root.position.y = this.engineerGroundY;
        this.engineerVelY = 0;
      }

      _v3b.set(this.engineer.root.position.x, 1.15, this.engineer.root.position.z);
      this.camTarget.lerp(_v3b, Math.min(1, dt * 8));
    } else {
      // Free pan camera for overhead engineering design
      const panSpeed = 16;
      this.freeTarget.x = THREE.MathUtils.clamp(this.freeTarget.x + _v3a.x * panSpeed * dt, -24, 28);
      this.freeTarget.z = THREE.MathUtils.clamp(this.freeTarget.z + _v3a.z * panSpeed * dt, -18, 18);
      this.camTarget.lerp(this.freeTarget, Math.min(1, dt * 10));
    }

    const horiz = Math.cos(this.camPitch) * this.camDist;
    const camX = this.camTarget.x + Math.sin(this.camYaw) * horiz;
    const camY = this.camTarget.y + Math.sin(this.camPitch) * this.camDist;
    const camZ = this.camTarget.z + Math.cos(this.camYaw) * horiz;
    this.camera.position.set(
      THREE.MathUtils.damp(this.camera.position.x, camX, 9, dt),
      THREE.MathUtils.damp(this.camera.position.y, camY, 9, dt),
      THREE.MathUtils.damp(this.camera.position.z, camZ, 9, dt)
    );
    this.camera.lookAt(this.camTarget);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    this.updateSimulation(dt, now / 1000);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };
}
