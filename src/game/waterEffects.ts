import * as THREE from 'three';

export interface ActiveDrainTarget {
  x: number;
  z: number;
  type: 'pipe' | 'pump' | 'basin' | 'channel' | 'grate' | 'permeable';
  clogged: boolean;
  boosted: boolean;
}

// Reusable scratch objects (zero GC inside animation loop)
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _mat = new THREE.Matrix4();

/**
 * Real-time 3D water flow, splash ripple, and hydraulic discharge particle system.
 * Visually shows floodwater streaming toward active drains/channels/pumps and
 * arcing out of culvert pipes and water pump stations into the East canal.
 */
export class WaterFlowSystem {
  public readonly group = new THREE.Group();

  // 1. Road surface runoff current streaks flowing toward drains / East canal
  private flowMesh: THREE.InstancedMesh;
  private flowCount = 130;
  private flowX: Float32Array;
  private flowZ: Float32Array;
  private flowLife: Float32Array;
  private flowSpeed: Float32Array;

  // 2. Expanding rain splash ripple rings on the floodwater surface
  private rippleMesh: THREE.InstancedMesh;
  private rippleCount = 36;
  private rippleX: Float32Array;
  private rippleZ: Float32Array;
  private rippleAge: Float32Array;
  private rippleMaxAge: Float32Array;

  // 3. Arched hydraulic discharge jet droplets shooting out of installed pumps & pipes
  private jetMesh: THREE.InstancedMesh;
  private jetCount = 120;
  private jetAge: Float32Array;
  private jetLife: Float32Array;
  private jetSeed: Float32Array;
  private jetSrcX: Float32Array;
  private jetSrcY: Float32Array;
  private jetSrcZ: Float32Array;
  private jetVelX: Float32Array;
  private jetVelY: Float32Array;
  private jetVelZ: Float32Array;

  constructor() {
    // 1. Runoff streaks
    const flowGeo = new THREE.BoxGeometry(0.95, 0.035, 0.12);
    const flowMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    this.flowMesh = new THREE.InstancedMesh(flowGeo, flowMat, this.flowCount);
    this.flowMesh.frustumCulled = false;
    this.flowMesh.renderOrder = 3;
    this.group.add(this.flowMesh);

    this.flowX = new Float32Array(this.flowCount);
    this.flowZ = new Float32Array(this.flowCount);
    this.flowLife = new Float32Array(this.flowCount);
    this.flowSpeed = new Float32Array(this.flowCount);
    for (let i = 0; i < this.flowCount; i++) {
      this.respawnFlow(i, true);
    }

    // 2. Splash ripple rings
    const rippleGeo = new THREE.RingGeometry(0.28, 0.36, 18);
    rippleGeo.rotateX(-Math.PI / 2);
    const rippleMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.rippleMesh = new THREE.InstancedMesh(rippleGeo, rippleMat, this.rippleCount);
    this.rippleMesh.frustumCulled = false;
    this.rippleMesh.renderOrder = 3;
    this.group.add(this.rippleMesh);

    this.rippleX = new Float32Array(this.rippleCount);
    this.rippleZ = new Float32Array(this.rippleCount);
    this.rippleAge = new Float32Array(this.rippleCount);
    this.rippleMaxAge = new Float32Array(this.rippleCount);
    for (let i = 0; i < this.rippleCount; i++) {
      this.respawnRipple(i, true);
    }

    // 3. Discharge water jets from pipes & pumps
    const jetGeo = new THREE.SphereGeometry(0.11, 6, 6);
    const jetMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.jetMesh = new THREE.InstancedMesh(jetGeo, jetMat, this.jetCount);
    this.jetMesh.frustumCulled = false;
    this.jetMesh.renderOrder = 4;
    this.group.add(this.jetMesh);

    this.jetAge = new Float32Array(this.jetCount);
    this.jetLife = new Float32Array(this.jetCount);
    this.jetSeed = new Float32Array(this.jetCount);
    this.jetSrcX = new Float32Array(this.jetCount);
    this.jetSrcY = new Float32Array(this.jetCount);
    this.jetSrcZ = new Float32Array(this.jetCount);
    this.jetVelX = new Float32Array(this.jetCount);
    this.jetVelY = new Float32Array(this.jetCount);
    this.jetVelZ = new Float32Array(this.jetCount);
    for (let i = 0; i < this.jetCount; i++) {
      this.jetLife[i] = 0.6 + Math.random() * 0.45;
      this.jetAge[i] = Math.random() * this.jetLife[i];
      this.jetSeed[i] = Math.random();
    }
  }

  private respawnFlow(i: number, randomAge = false): void {
    this.flowX[i] = -22 + Math.random() * 44;
    this.flowZ[i] = -4.9 + Math.random() * 9.8;
    this.flowLife[i] = randomAge ? Math.random() * 1.4 : 0;
    this.flowSpeed[i] = 1.6 + Math.random() * 2.2;
  }

  private respawnRipple(i: number, randomAge = false): void {
    this.rippleX[i] = -22 + Math.random() * 44;
    this.rippleZ[i] = -4.8 + Math.random() * 9.6;
    this.rippleMaxAge[i] = 0.7 + Math.random() * 0.7;
    this.rippleAge[i] = randomAge ? Math.random() * this.rippleMaxAge[i] : 0;
  }

  public update(
    dt: number,
    waterY: number,
    waterLevelCm: number,
    rainfallNorm: number,
    drains: ActiveDrainTarget[]
  ): void {
    const visibleFlow = waterLevelCm > 2.5;
    this.flowMesh.visible = visibleFlow;
    this.rippleMesh.visible = waterLevelCm > 1.5;

    // 1. Update road runoff current streaks curving toward nearest active drain or East canal
    if (visibleFlow) {
      for (let i = 0; i < this.flowCount; i++) {
        this.flowLife[i] += dt;
        const x = this.flowX[i];
        const z = this.flowZ[i];

        // Default slope drifts gently East toward the storm canal
        let targetX = 24.2;
        let targetZ = z;
        let bestDistSq = 18 * 18;
        let suctionBoost = 1.0;

        for (let d = 0; d < drains.length; d++) {
          const dr = drains[d];
          if (dr.clogged) continue;
          const dx = dr.x - x;
          const dz = dr.z - z;
          const distSq = dx * dx + dz * dz;
          if (distSq < bestDistSq) {
            bestDistSq = distSq;
            targetX = dr.x;
            targetZ = dr.z;
            suctionBoost = dr.type === 'pump' ? (dr.boosted ? 2.4 : 1.9) : dr.type === 'channel' ? 1.55 : 1.3;
          }
        }

        const dirX = targetX - x;
        const dirZ = targetZ - z;
        const len = Math.hypot(dirX, dirZ) || 1;
        const step = this.flowSpeed[i] * suctionBoost * dt;
        this.flowX[i] += (dirX / len) * step;
        this.flowZ[i] += (dirZ / len) * step;

        if (this.flowLife[i] > 2.2 || len < 0.7 || this.flowX[i] > 24.0) {
          this.respawnFlow(i, false);
        }

        const yaw = Math.atan2(-(dirZ / len), dirX / len);
        _pos.set(this.flowX[i], waterY + 0.035, this.flowZ[i]);
        _euler.set(0, yaw, 0);
        _quat.setFromEuler(_euler);
        const fadeScale = Math.sin(Math.min(1, this.flowLife[i] / 2.2) * Math.PI);
        _scale.set(0.6 + fadeScale * 0.9 * (suctionBoost * 0.65), 1, 1);
        _mat.compose(_pos, _quat, _scale);
        this.flowMesh.setMatrixAt(i, _mat);
      }
      this.flowMesh.instanceMatrix.needsUpdate = true;
    }

    // 2. Update rain splash ripple rings
    for (let i = 0; i < this.rippleCount; i++) {
      this.rippleAge[i] += dt * (0.7 + rainfallNorm * 0.85);
      if (this.rippleAge[i] >= this.rippleMaxAge[i]) {
        this.respawnRipple(i, false);
      }
      const p = this.rippleAge[i] / this.rippleMaxAge[i];
      const rad = 0.2 + p * (1.8 + rainfallNorm * 0.8);
      _pos.set(this.rippleX[i], waterY + 0.025, this.rippleZ[i]);
      _quat.identity();
      _scale.set(rad, 1, rad);
      _mat.compose(_pos, _quat, _scale);
      this.rippleMesh.setMatrixAt(i, _mat);
    }
    this.rippleMesh.instanceMatrix.needsUpdate = true;

    // 3. Update hydraulic discharge water arcs from installed pipes & pumps
    const emitters: ActiveDrainTarget[] = [];
    for (let i = 0; i < drains.length; i++) {
      const dr = drains[i];
      if ((dr.type === 'pipe' || dr.type === 'pump') && !dr.clogged) {
        emitters.push(dr);
      }
    }

    if (emitters.length === 0 || waterLevelCm < 1.5) {
      this.jetMesh.visible = false;
    } else {
      this.jetMesh.visible = true;
      for (let i = 0; i < this.jetCount; i++) {
        this.jetAge[i] += dt;
        const em = emitters[i % emitters.length];
        if (this.jetAge[i] >= this.jetLife[i]) {
          this.jetAge[i] = 0;
          this.jetLife[i] = em.type === 'pump' ? 0.65 + Math.random() * 0.35 : 0.45 + Math.random() * 0.25;
          const speedBoost = em.boosted ? 1.45 : 1.0;
          if (em.type === 'pump') {
            this.jetSrcX[i] = em.x + 1.85;
            this.jetSrcY[i] = 1.42;
            this.jetSrcZ[i] = em.z + (Math.random() - 0.5) * 0.35;
            this.jetVelX[i] = (6.2 + Math.random() * 2.1) * speedBoost;
            this.jetVelY[i] = (2.1 + Math.random() * 0.9) * speedBoost;
            this.jetVelZ[i] = (Math.random() - 0.5) * 0.9;
          } else {
            this.jetSrcX[i] = em.x + 1.65;
            this.jetSrcY[i] = 0.54;
            this.jetSrcZ[i] = em.z + (Math.random() - 0.5) * 0.25;
            this.jetVelX[i] = 3.2 + Math.random() * 1.1;
            this.jetVelY[i] = 0.65 + Math.random() * 0.4;
            this.jetVelZ[i] = (Math.random() - 0.5) * 0.5;
          }
        }
        const t = this.jetAge[i];
        const px = this.jetSrcX[i] + this.jetVelX[i] * t;
        const py = Math.max(-0.55, this.jetSrcY[i] + this.jetVelY[i] * t - 4.9 * t * t);
        const pz = this.jetSrcZ[i] + this.jetVelZ[i] * t;
        const size = em.type === 'pump' ? (em.boosted ? 1.35 : 1.05) : 0.72;
        _pos.set(px, py, pz);
        _quat.identity();
        _scale.setScalar(size * (1 - (t / this.jetLife[i]) * 0.35));
        _mat.compose(_pos, _quat, _scale);
        this.jetMesh.setMatrixAt(i, _mat);
      }
      this.jetMesh.instanceMatrix.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.flowMesh.geometry.dispose();
    (this.flowMesh.material as THREE.Material).dispose();
    this.rippleMesh.geometry.dispose();
    (this.rippleMesh.material as THREE.Material).dispose();
    this.jetMesh.geometry.dispose();
    (this.jetMesh.material as THREE.Material).dispose();
  }
}
