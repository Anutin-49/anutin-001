import * as THREE from 'three';
import type { EquipmentType } from './types';
import type { ProceduralTextureSet } from './textures';

export interface EngineerRig {
  root: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  bodyGroup: THREE.Group;
}

export interface EquipmentInstanceVisual {
  group: THREE.Group;
  impeller?: THREE.Object3D;
  beaconMat?: THREE.MeshStandardMaterial;
  debrisGroup?: THREE.Group;
  waterMesh?: THREE.Mesh;
  baseWaterY?: number;
  flowStrip?: THREE.Mesh;
}

export function createEngineerCharacter(): EngineerRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b58f, roughness: 0.7 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x94a3b8,
    emissiveIntensity: 0.2,
    roughness: 0.2,
    metalness: 0.4,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.85 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.65 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.1 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });

  // Legs
  const makeLeg = (x: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.82, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 0.25), pantsMat);
    thigh.position.y = -0.32;
    thigh.castShadow = true;
    leg.add(thigh);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.2, 0.36), bootMat);
    boot.position.set(0, -0.72, 0.05);
    boot.castShadow = true;
    leg.add(boot);
    return leg;
  };
  const leftLeg = makeLeg(-0.15);
  const rightLeg = makeLeg(0.15);
  bodyGroup.add(leftLeg, rightLeg);

  // Torso (safety vest)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.68, 0.34), vestMat);
  torso.position.y = 1.18;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Reflective stripes
  const stripeH = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.07, 0.36), stripeMat);
  stripeH.position.y = 1.06;
  const stripeV1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 0.36), stripeMat);
  stripeV1.position.set(-0.17, 1.18, 0);
  const stripeV2 = stripeV1.clone();
  stripeV2.position.x = 0.17;
  bodyGroup.add(stripeH, stripeV1, stripeV2);

  // Engineering backpack / tablet kit
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.44, 0.16), packMat);
  pack.position.set(0, 1.2, -0.24);
  pack.castShadow = true;
  bodyGroup.add(pack);
  const antenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.38, 6),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3, metalness: 0.8 })
  );
  antenna.position.set(0.13, 1.54, -0.24);
  bodyGroup.add(antenna);

  // Arms
  const makeArm = (x: number): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(x, 1.44, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.32, 0.22), vestMat);
    sleeve.position.y = -0.14;
    sleeve.castShadow = true;
    arm.add(sleeve);
    const fore = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 0.17), skinMat);
    fore.position.y = -0.44;
    fore.castShadow = true;
    arm.add(fore);
    return arm;
  };
  const leftArm = makeArm(-0.39);
  const rightArm = makeArm(0.39);
  bodyGroup.add(leftArm, rightArm);

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.42), skinMat);
  head.position.y = 1.78;
  head.castShadow = true;
  bodyGroup.add(head);

  // Eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), eyeMat);
  eyeL.position.set(-0.09, 1.8, 0.21);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.09;
  bodyGroup.add(eyeL, eyeR);

  // Hard hat (dome + brim + front lamp)
  const helmetDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hatMat
  );
  helmetDome.position.y = 1.9;
  helmetDome.castShadow = true;
  bodyGroup.add(helmetDome);

  const helmetBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 16), hatMat);
  helmetBrim.position.set(0, 1.91, 0.04);
  bodyGroup.add(helmetBrim);

  const lamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.08, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 1.1 })
  );
  lamp.position.set(0, 2.02, 0.24);
  bodyGroup.add(lamp);

  return { root, leftLeg, rightLeg, leftArm, rightArm, bodyGroup };
}

export function createEquipmentModel(
  type: EquipmentType,
  textures: ProceduralTextureSet,
  ghost = false
): EquipmentInstanceVisual {
  const group = new THREE.Group();
  const visual: EquipmentInstanceVisual = { group };

  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9, metalness: 0.05 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.85 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.78 });

  if (type === 'pipe') {
    // Concrete culvert headwall + corrugated steel drain pipe + flange + discharge water ribbon
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.32, 1.2), concreteMat);
    base.position.y = 0.16;
    base.receiveShadow = true;
    base.castShadow = true;
    group.add(base);

    const headwall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.05, 1.35), concreteMat);
    headwall.position.set(-1.1, 0.52, 0);
    headwall.castShadow = true;
    group.add(headwall);

    const pipeMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.38, metalness: 0.65 });
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 3.0, 16), pipeMat);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0.2, 0.54, 0);
    pipe.castShadow = true;
    group.add(pipe);

    // Corrugation collars
    for (let x = -0.7; x <= 1.2; x += 0.62) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.045, 8, 18), steelMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(x, 0.54, 0);
      group.add(ring);
    }

    const mouth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.27, 0.27, 0.12, 14),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    mouth.rotation.z = Math.PI / 2;
    mouth.position.set(1.66, 0.54, 0);
    group.add(mouth);

    const flowStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.16, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.5, transparent: true, opacity: 0.78 })
    );
    flowStrip.position.set(1.9, 0.36, 0);
    group.add(flowStrip);
    visual.flowStrip = flowStrip;
  } else if (type === 'grate') {
    // Beveled catch-basin frame + steel bars + recessed pit + removable debris cluster
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.15), concreteMat);
    frame.position.y = 0.07;
    frame.receiveShadow = true;
    group.add(frame);

    const pit = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.08, 0.8),
      new THREE.MeshBasicMaterial({ color: 0x0b1220 })
    );
    pit.position.y = 0.12;
    group.add(pit);

    const barMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.32, metalness: 0.72 });
    for (let i = -3; i <= 3; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.86), barMat);
      bar.position.set(i * 0.23, 0.16, 0);
      bar.castShadow = true;
      group.add(bar);
    }
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.06, 0.08), darkIronMat);
    crossBar.position.set(0, 0.16, 0);
    group.add(crossBar);

    // Side safety reflector bollards
    const postMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, metalness: 0.2 });
    [-1.05, 1.05].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.55, 8), postMat);
      post.position.set(px, 0.27, -0.45);
      post.castShadow = true;
      group.add(post);
    });

    // Debris cluster (toggled when clogged)
    const debrisGroup = new THREE.Group();
    const leafColors = [0x854d0e, 0x3f6212, 0xa16207, 0xd6d3d1];
    for (let i = 0; i < 11; i++) {
      const piece = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.13 + (i % 3) * 0.04, 0),
        new THREE.MeshStandardMaterial({ color: leafColors[i % leafColors.length], roughness: 0.9 })
      );
      piece.position.set((Math.random() - 0.5) * 1.4, 0.24 + Math.random() * 0.08, (Math.random() - 0.5) * 0.65);
      piece.scale.set(1.2, 0.55, 1);
      piece.rotation.set(Math.random(), Math.random(), Math.random());
      debrisGroup.add(piece);
    }
    debrisGroup.visible = false;
    group.add(debrisGroup);
    visual.debrisGroup = debrisGroup;
  } else if (type === 'channel') {
    // Long precast concrete drainage trench + coping rails + flowing aqua water core
    const bed = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.16, 0.95), concreteMat);
    bed.position.y = 0.04;
    bed.receiveShadow = true;
    group.add(bed);

    const wallN = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.28, 0.16), concreteMat);
    wallN.position.set(0, 0.15, -0.42);
    wallN.castShadow = true;
    const wallS = wallN.clone();
    wallS.position.z = 0.42;
    group.add(wallN, wallS);

    const grateMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.3, metalness: 0.78 });
    for (let x = -2.4; x <= 2.4; x += 0.48) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.74), grateMat);
      slat.position.set(x, 0.25, 0);
      group.add(slat);
    }

    const waterCore = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.12, 0.64),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0369a1,
        emissiveIntensity: 0.35,
        roughness: 0.15,
        transparent: true,
        opacity: 0.8,
      })
    );
    waterCore.position.y = 0.15;
    group.add(waterCore);
    visual.flowStrip = waterCore;
  } else if (type === 'permeable') {
    // Porous interlocking road pad with glowing aqua border trim
    const padMat = new THREE.MeshStandardMaterial({
      map: textures.permeable,
      roughness: 0.82,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const pad = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 3.0), padMat);
    pad.position.y = 0.06;
    pad.receiveShadow = true;
    group.add(pad);

    const trimMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.4, metalness: 0.3 });
    const edgeN = new THREE.Mesh(new THREE.BoxGeometry(5.35, 0.15, 0.14), trimMat);
    edgeN.position.set(0, 0.07, -1.52);
    const edgeS = edgeN.clone();
    edgeS.position.z = 1.52;
    const edgeE = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 3.16), trimMat);
    edgeE.position.set(2.62, 0.07, 0);
    const edgeW = edgeE.clone();
    edgeW.position.x = -2.62;
    group.add(edgeN, edgeS, edgeE, edgeW);
  } else if (type === 'pump') {
    // High-capacity canal pump station: steel skid + yellow motor + impeller + suction/discharge pipes + beacon
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.36, 2.2), concreteMat);
    plinth.position.y = 0.18;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const skid = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 1.5), darkIronMat);
    skid.position.y = 0.44;
    skid.castShadow = true;
    group.add(skid);

    const motor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 1.2, 16),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.32, metalness: 0.55 })
    );
    motor.rotation.z = Math.PI / 2;
    motor.position.set(-0.25, 0.96, 0);
    motor.castShadow = true;
    group.add(motor);

    // Turbine volute housing
    const pumpVolute = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.46, 16),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.28, metalness: 0.72 })
    );
    pumpVolute.rotation.x = Math.PI / 2;
    pumpVolute.position.set(0.65, 0.96, 0);
    pumpVolute.castShadow = true;
    group.add(pumpVolute);

    // Spinning impeller assembly
    const impeller = new THREE.Group();
    impeller.position.set(0.65, 0.96, 0.28);
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.11, 0.08), steelMat);
      blade.rotation.z = (i * Math.PI) / 4;
      impeller.add(blade);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 10), darkIronMat);
    hub.rotation.x = Math.PI / 2;
    impeller.add(hub);
    group.add(impeller);
    visual.impeller = impeller;

    // Discharge pipe arching toward canal (in +Z local direction before rotation)
    const pipeOut = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.2, 12), steelMat);
    pipeOut.rotation.x = Math.PI / 2;
    pipeOut.position.set(0.65, 1.32, -0.8);
    pipeOut.castShadow = true;
    group.add(pipeOut);

    // Control cabinet + beacon light
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.2, 0.42), steelMat);
    cabinet.position.set(-0.75, 1.0, -0.58);
    cabinet.castShadow = true;
    group.add(cabinet);

    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.7,
      roughness: 0.15,
    });
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.22, 12), beaconMat);
    beacon.position.set(-0.75, 1.72, -0.58);
    group.add(beacon);
    visual.beaconMat = beaconMat;
  } else if (type === 'basin') {
    // Retention Basin / mini kaem-ling tank with concrete walls, railings, and rising interior water
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85, metalness: 0.05 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.24, 3.6), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 }));
    floor.position.y = 0.08;
    group.add(floor);

    const wN = new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.05, 0.34), wallMat);
    wN.position.set(0, 0.52, -1.75);
    wN.castShadow = true;
    const wS = wN.clone();
    wS.position.z = 1.75;
    const wE = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.05, 3.84), wallMat);
    wE.position.set(2.35, 0.52, 0);
    wE.castShadow = true;
    const wW = wE.clone();
    wW.position.x = -2.35;
    group.add(wN, wS, wE, wW);

    // Safety yellow parapet rails
    const railMat = new THREE.MeshStandardMaterial({ color: 0x6366f1, roughness: 0.4, metalness: 0.5 });
    const railN = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.12, 0.09), railMat);
    railN.position.set(0, 1.32, -1.75);
    const railS = railN.clone();
    railS.position.z = 1.75;
    group.add(railN, railS);

    for (let x = -2.3; x <= 2.3; x += 1.15) {
      [-1.75, 1.75].forEach((z) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.1), darkIronMat);
        post.position.set(x, 1.18, z);
        group.add(post);
      });
    }

    const basinWater = new THREE.Mesh(
      new THREE.BoxGeometry(4.32, 0.72, 3.12),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        roughness: 0.12,
        metalness: 0.1,
        transparent: true,
        opacity: 0.78,
      })
    );
    basinWater.position.y = 0.25;
    basinWater.scale.y = 0.2;
    group.add(basinWater);
    visual.waterMesh = basinWater;
    visual.baseWaterY = 0.25;
  }

  if (ghost) {
    group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        if (mat) {
          const clone = mat.clone();
          clone.transparent = true;
          clone.opacity = 0.55;
          clone.depthWrite = false;
          mesh.material = clone;
        }
        mesh.castShadow = false;
        mesh.receiveShadow = false;
      }
    });
  }

  return visual;
}

export function createHouse(
  textures: ProceduralTextureSet,
  roofColor: number,
  wallTint: number,
  width = 5.6,
  depth = 5.0
): THREE.Group {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.facadeWarm,
    color: wallTint,
    roughness: 0.85,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, 4.4, depth), wallMat);
  body.position.y = 2.2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Foundation plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.25, 0.42, depth + 0.25),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })
  );
  plinth.position.y = 0.21;
  group.add(plinth);

  // Pitched hip/gable roof
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.72 });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(width, depth) * 0.78, 2.2, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(width / Math.max(width, depth) + 0.14, 1, depth / Math.max(width, depth) + 0.14);
  roof.position.y = 5.5;
  roof.castShadow = true;
  group.add(roof);

  // Front awning
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.7, 0.14, 1.15),
    new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.65 })
  );
  awning.position.set(0, 2.15, depth / 2 + 0.42);
  awning.rotation.x = 0.18;
  awning.castShadow = true;
  group.add(awning);

  // Door
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.85, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 })
  );
  door.position.set(0, 1.05, depth / 2 + 0.04);
  group.add(door);

  return group;
}

export function createCommercialBuilding(
  textures: ProceduralTextureSet,
  height: number,
  width: number,
  depth: number,
  variant: 'office' | 'shop',
  tint = 0xffffff
): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    map: variant === 'office' ? textures.facadeOffice : textures.facadeShop,
    color: tint,
    roughness: variant === 'office' ? 0.42 : 0.78,
    metalness: variant === 'office' ? 0.35 : 0.08,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), mat);
  body.position.y = height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Parapet crown
  const crown = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.3, 0.45, depth + 0.3),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 })
  );
  crown.position.y = height + 0.2;
  crown.castShadow = true;
  group.add(crown);

  // Rooftop HVAC + water tank
  const hvac = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.32, 0.9, depth * 0.32),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.5 })
  );
  hvac.position.set(-width * 0.18, height + 0.8, 0);
  hvac.castShadow = true;
  group.add(hvac);

  if (variant === 'shop') {
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 1.15, 12),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.2 })
    );
    tank.position.set(width * 0.22, height + 0.95, depth * 0.16);
    group.add(tank);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.94, 0.15, 1.35),
      new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.65 })
    );
    awning.position.set(0, 2.7, depth / 2 + 0.55);
    awning.rotation.x = 0.22;
    awning.castShadow = true;
    group.add(awning);
  }

  return group;
}

export function createCar(bodyColor: number): THREE.Group {
  const car = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.28,
    metalness: 0.55,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.12,
    metalness: 0.85,
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.9 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.68, 1.72), bodyMat);
  chassis.position.y = 0.62;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  car.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.58, 1.5), bodyMat);
  cabin.position.set(-0.18, 1.22, 0);
  cabin.castShadow = true;
  car.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 1.38), glassMat);
  windshield.position.set(-0.18, 1.2, 0);
  car.add(windshield);

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14);
  const rimGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.24, 10);
  const wheelPositions: [number, number][] = [
    [-1.18, -0.82],
    [1.18, -0.82],
    [-1.18, 0.82],
    [1.18, 0.82],
  ];
  wheelPositions.forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.32, wz);
    w.castShadow = true;
    const r = new THREE.Mesh(rimGeo, rimMat);
    r.rotation.x = Math.PI / 2;
    r.position.set(wx, 0.32, wz);
    car.add(w, r);
  });

  // Headlights & Taillights
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 0.9 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.8 });
  [-0.56, 0.56].forEach((z) => {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.34), headMat);
    h.position.set(1.9, 0.66, z);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.34), tailMat);
    t.position.set(-1.9, 0.66, z);
    car.add(h, t);
  });

  return car;
}

export function createTree(scale = 1): THREE.Group {
  const tree = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.92 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.2, 8), trunkMat);
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  tree.add(trunk);

  const foliageColors = [0x15803d, 0x16a34a, 0x166534];
  const crownCoords: [number, number, number, number][] = [
    [0, 2.8, 0, 1.35],
    [-0.7, 2.55, 0.45, 0.95],
    [0.65, 2.65, -0.35, 1.0],
    [0.15, 3.65, 0.1, 0.92],
  ];
  crownCoords.forEach(([x, y, z, r], i) => {
    const puff = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 1),
      new THREE.MeshStandardMaterial({ color: foliageColors[i % foliageColors.length], roughness: 0.88 })
    );
    puff.position.set(x, y, z);
    puff.castShadow = true;
    puff.receiveShadow = true;
    tree.add(puff);
  });

  tree.scale.setScalar(scale);
  return tree;
}

export function createStreetlight(): THREE.Group {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.8 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 5.2, 8), metal);
  pole.position.y = 2.6;
  pole.castShadow = true;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.45), metal);
  arm.position.set(0, 5.15, 0.65);
  g.add(arm);

  const bulb = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.12, 0.54),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 1.4 })
  );
  bulb.position.set(0, 5.06, 1.25);
  g.add(bulb);

  return g;
}

export function createFloodGaugePole(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const post = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 1.65, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.7 })
  );
  post.position.y = 0.82;
  post.castShadow = true;
  g.add(post);

  const ruler = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 1.45),
    new THREE.MeshStandardMaterial({ map: textures.gaugeRuler, roughness: 0.4 })
  );
  ruler.position.set(0, 0.82, 0.08);
  g.add(ruler);

  const cap = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.1, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 })
  );
  cap.position.y = 1.66;
  g.add(cap);

  return g;
}
