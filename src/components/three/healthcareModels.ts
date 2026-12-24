import * as THREE from 'three';
import { ProceduralTextureSet } from './healthcareTextures';

export type HealthcareModelId = 'scanner' | 'helix' | 'robotics';

export interface HealthcareModelMeta {
  id: HealthcareModelId;
  title: string;
  subtitle: string;
  badge: string;
}

export const HEALTHCARE_MODELS: HealthcareModelMeta[] = [
  {
    id: 'scanner',
    title: 'AI Diagnostic Scanner',
    subtitle: 'Volumetric MRI/CT bore with rotating telemetry array',
    badge: 'Imaging Core',
  },
  {
    id: 'helix',
    title: 'Genomic & Neural Helix',
    subtitle: 'Double-helix sequence & neural triage network',
    badge: 'Bio-AI Synthesis',
  },
  {
    id: 'robotics',
    title: 'Precision Care Robotics',
    subtitle: 'Articulated clinical diagnostics & vitals sensor arm',
    badge: 'Smart Telemetry',
  },
];

export interface BuiltHealthcareScene {
  root: THREE.Group;
  update: (elapsed: number, delta: number, explodedMix: number) => void;
  dispose: () => void;
}

function registerExplodable(obj: THREE.Object3D, offsetX: number, offsetY: number, offsetZ: number) {
  obj.userData.homePos = obj.position.clone();
  obj.userData.explodeOffset = new THREE.Vector3(offsetX, offsetY, offsetZ);
}

function applyExplode(group: THREE.Object3D, explodedMix: number, tempVec: THREE.Vector3) {
  group.traverse((child) => {
    const home = child.userData.homePos as THREE.Vector3 | undefined;
    const offset = child.userData.explodeOffset as THREE.Vector3 | undefined;
    if (home && offset) {
      tempVec.copy(offset).multiplyScalar(explodedMix).add(home);
      child.position.copy(tempVec);
    }
  });
}

function disposeGroup(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => materials.add(m));
      } else {
        materials.add(mesh.material);
      }
    }
  });

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
}

/**
 * 1. AI Diagnostic Scanner & Volumetric Core (10+ distinct composite parts)
 */
function buildScannerScene(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): BuiltHealthcareScene {
  const root = new THREE.Group();
  const tempVec = new THREE.Vector3();

  // Materials with clear roughness/metalness contrast
  const ceramicMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    map: textures.clinicalCeramic,
    roughness: 0.35,
    metalness: 0.08,
  });
  const darkAnodizedMat = new THREE.MeshStandardMaterial({
    color: 0x0f2544,
    roughness: 0.55,
    metalness: 0.72,
  });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    map: textures.brushedTitanium,
    roughness: 0.22,
    metalness: 0.88,
  });
  const medicalBlueMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.3,
    metalness: 0.25,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.28,
  });
  const cyanEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.2,
    metalness: 0.1,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.15,
  });
  const cushionMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.78,
    metalness: 0.05,
  });
  const scanPlaneMat = new THREE.MeshBasicMaterial({
    map: textures.scanBeam,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  // Base Platform (Extruded contoured plinth)
  const baseShape = new THREE.Shape();
  baseShape.moveTo(-2.1, -1.35);
  baseShape.lineTo(2.1, -1.35);
  baseShape.quadraticCurveTo(2.35, -1.35, 2.35, -1.1);
  baseShape.lineTo(2.35, 1.1);
  baseShape.quadraticCurveTo(2.35, 1.35, 2.1, 1.35);
  baseShape.lineTo(-2.1, 1.35);
  baseShape.quadraticCurveTo(-2.35, 1.35, -2.35, 1.1);
  baseShape.lineTo(-2.35, -1.1);
  baseShape.quadraticCurveTo(-2.35, -1.35, -2.1, -1.35);

  const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.04,
    bevelThickness: 0.04,
  });
  baseGeo.rotateX(Math.PI / 2);
  const baseMesh = new THREE.Mesh(baseGeo, darkAnodizedMat);
  baseMesh.position.y = 0.2;
  baseMesh.receiveShadow = !isSoftwareGl;
  baseMesh.castShadow = !isSoftwareGl;
  registerExplodable(baseMesh, 0, -0.4, 0);
  root.add(baseMesh);

  // Gantry Housing Assembly
  const gantryGroup = new THREE.Group();
  gantryGroup.position.set(0, 1.55, -0.35);

  // Lathe-turned sculpted outer gantry torus-like shell
  const lathePoints: THREE.Vector2[] = [
    new THREE.Vector2(0.86, -0.46),
    new THREE.Vector2(1.12, -0.52),
    new THREE.Vector2(1.52, -0.42),
    new THREE.Vector2(1.66, -0.18),
    new THREE.Vector2(1.66, 0.18),
    new THREE.Vector2(1.52, 0.42),
    new THREE.Vector2(1.12, 0.52),
    new THREE.Vector2(0.86, 0.46),
    new THREE.Vector2(0.84, 0.0),
    new THREE.Vector2(0.86, -0.46),
  ];
  const gantryShellGeo = new THREE.LatheGeometry(lathePoints, isSoftwareGl ? 32 : 48);
  gantryShellGeo.rotateX(Math.PI / 2);
  const gantryShell = new THREE.Mesh(gantryShellGeo, ceramicMat);
  gantryShell.castShadow = !isSoftwareGl;
  gantryShell.receiveShadow = !isSoftwareGl;
  registerExplodable(gantryShell, 0, 0.45, -0.45);
  gantryGroup.add(gantryShell);

  // Inner metallic bore collar
  const boreCollarGeo = new THREE.CylinderGeometry(0.86, 0.86, 0.96, isSoftwareGl ? 28 : 44, 1, true);
  boreCollarGeo.rotateX(Math.PI / 2);
  const boreCollar = new THREE.Mesh(boreCollarGeo, titaniumMat);
  boreCollar.material.side = THREE.DoubleSide;
  registerExplodable(boreCollar, 0, 0, -0.75);
  gantryGroup.add(boreCollar);

  // Glowing front accent ring
  const frontHaloGeo = new THREE.TorusGeometry(1.15, 0.032, 12, isSoftwareGl ? 36 : 56);
  const frontHalo = new THREE.Mesh(frontHaloGeo, cyanEmissiveMat);
  frontHalo.position.z = 0.51;
  registerExplodable(frontHalo, 0, 0, 0.7);
  gantryGroup.add(frontHalo);

  // Gantry Support Columns (left & right)
  const colGeo = new THREE.BoxGeometry(0.42, 1.35, 0.74);
  const leftCol = new THREE.Mesh(colGeo, titaniumMat);
  leftCol.position.set(-1.18, -0.8, 0);
  leftCol.castShadow = !isSoftwareGl;
  registerExplodable(leftCol, -0.55, -0.15, 0);
  gantryGroup.add(leftCol);

  const rightCol = new THREE.Mesh(colGeo, titaniumMat);
  rightCol.position.set(1.18, -0.8, 0);
  rightCol.castShadow = !isSoftwareGl;
  registerExplodable(rightCol, 0.55, -0.15, 0);
  gantryGroup.add(rightCol);

  // Rotating Internal Emitter Array (6 sensor pods mounted on inner ring)
  const emitterRingGroup = new THREE.Group();
  const emitterTrack = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.04, 10, 36),
    medicalBlueMat
  );
  emitterRingGroup.add(emitterTrack);

  const podGeo = new THREE.BoxGeometry(0.16, 0.16, 0.36);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const pod = new THREE.Mesh(podGeo, i % 2 === 0 ? cyanEmissiveMat : titaniumMat);
    pod.position.set(Math.cos(angle) * 0.92, Math.sin(angle) * 0.92, 0);
    pod.rotation.z = angle;
    emitterRingGroup.add(pod);
  }
  registerExplodable(emitterRingGroup, 0, 0.35, 0.45);
  gantryGroup.add(emitterRingGroup);

  // Volumetric Holographic Scan Plane inside bore
  const scanPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.72), scanPlaneMat);
  scanPlane.position.z = 0.05;
  gantryGroup.add(scanPlane);

  root.add(gantryGroup);

  // Motorized Patient Cradle Pedestal & Sliding Table
  const cradleBaseGroup = new THREE.Group();
  cradleBaseGroup.position.set(0, 0.2, 1.15);

  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.38, 0.85, 24),
    darkAnodizedMat
  );
  pedestal.position.y = 0.425;
  pedestal.castShadow = !isSoftwareGl;
  registerExplodable(pedestal, 0, -0.2, 0.4);
  cradleBaseGroup.add(pedestal);

  const railBeam = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.12, 2.2), titaniumMat);
  railBeam.position.set(0, 0.9, -0.25);
  railBeam.castShadow = !isSoftwareGl;
  registerExplodable(railBeam, 0, 0.1, 0.55);
  cradleBaseGroup.add(railBeam);

  const slidingTable = new THREE.Group();
  slidingTable.position.set(0, 1.0, -0.35);

  const tableDeck = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 2.1), ceramicMat);
  tableDeck.castShadow = !isSoftwareGl;
  slidingTable.add(tableDeck);

  const mattress = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.07, 1.92), cushionMat);
  mattress.position.y = 0.07;
  slidingTable.add(mattress);

  // Patient diagnostic sensor calibration phantom core on table
  const phantomCore = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.18, 0.55, 8, 16),
    medicalBlueMat
  );
  phantomCore.rotation.x = Math.PI / 2;
  phantomCore.position.set(0, 0.26, -0.35);
  slidingTable.add(phantomCore);

  registerExplodable(slidingTable, 0, 0.45, 0.85);
  cradleBaseGroup.add(slidingTable);
  root.add(cradleBaseGroup);

  // Diagnostic Side Telemetry Console
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(1.85, 0.2, 0.72);
  consoleGroup.rotation.y = -0.45;
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 1.05, 16), titaniumMat);
  stand.position.y = 0.525;
  consoleGroup.add(stand);

  const monitorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.05), darkAnodizedMat);
  monitorFrame.position.set(0, 1.12, 0);
  monitorFrame.rotation.x = -0.25;
  consoleGroup.add(monitorFrame);

  const monitorScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.36), cyanEmissiveMat);
  monitorScreen.position.set(0, 1.12, 0.028);
  monitorScreen.rotation.x = -0.25;
  consoleGroup.add(monitorScreen);

  registerExplodable(consoleGroup, 0.65, 0.2, 0.45);
  root.add(consoleGroup);

  return {
    root,
    update: (elapsed, _delta, explodedMix) => {
      applyExplode(root, explodedMix, tempVec);

      // Rotate internal emitter array continuously
      emitterRingGroup.rotation.z = elapsed * 0.85;

      // Sweep holographic scan plane back & forth inside the gantry bore
      const sweep = Math.sin(elapsed * 1.45) * 0.34;
      scanPlane.position.z = sweep;
      scanPlane.rotation.z = elapsed * 0.5;
      scanPlaneMat.opacity = 0.58 + Math.sin(elapsed * 3.1) * 0.16;

      // Subtle sliding table motion synchronized with diagnostic sweep
      slidingTable.position.z = -0.35 + Math.sin(elapsed * 0.65) * 0.35;
      cyanEmissiveMat.emissiveIntensity = 1.0 + Math.sin(elapsed * 2.4) * 0.25;
    },
    dispose: () => disposeGroup(root),
  };
}

/**
 * 2. Biomedical DNA & Neural Triage Helix (Composite TubeGeometry + InstancedMesh + Orbiting Nodes)
 */
function buildHelixScene(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): BuiltHealthcareScene {
  const root = new THREE.Group();
  const tempVec = new THREE.Vector3();

  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    map: textures.brushedTitanium,
    roughness: 0.24,
    metalness: 0.88,
  });
  const darkBaseMat = new THREE.MeshStandardMaterial({
    color: 0x0b1f3a,
    roughness: 0.52,
    metalness: 0.65,
  });
  const blueStrandMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.28,
    metalness: 0.22,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.35,
  });
  const skyStrandMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.25,
    metalness: 0.18,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
  });
  const nodeGlowMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.18,
    metalness: 0.1,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.15,
  });

  // Grounded Lab Pedestal (LatheGeometry)
  const pedPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.45, 0.0),
    new THREE.Vector2(1.45, 0.14),
    new THREE.Vector2(1.18, 0.24),
    new THREE.Vector2(1.12, 0.34),
    new THREE.Vector2(0.0, 0.34),
  ];
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(pedPoints, 40), darkBaseMat);
  pedestal.receiveShadow = !isSoftwareGl;
  pedestal.castShadow = !isSoftwareGl;
  registerExplodable(pedestal, 0, -0.45, 0);
  root.add(pedestal);

  const collarRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.14, 0.045, 12, 48),
    nodeGlowMat
  );
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.y = 0.34;
  registerExplodable(collarRing, 0, -0.25, 0);
  root.add(collarRing);

  // Rotating Helix Core Group
  const helixGroup = new THREE.Group();
  helixGroup.position.y = 0.45;

  const height = 3.1;
  const turns = 2.15;
  const radius = 0.68;
  const sampleCount = 72;

  const ptsA: THREE.Vector3[] = [];
  const ptsB: THREE.Vector3[] = [];

  for (let i = 0; i <= sampleCount; i++) {
    const t = i / sampleCount;
    const angle = t * Math.PI * 2 * turns;
    const y = t * height;
    ptsA.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
    ptsB.push(
      new THREE.Vector3(
        Math.cos(angle + Math.PI) * radius,
        y,
        Math.sin(angle + Math.PI) * radius
      )
    );
  }

  const curveA = new THREE.CatmullRomCurve3(ptsA);
  const curveB = new THREE.CatmullRomCurve3(ptsB);

  const tubeSegs = isSoftwareGl ? 64 : 96;
  const strandAMesh = new THREE.Mesh(
    new THREE.TubeGeometry(curveA, tubeSegs, 0.068, 12, false),
    blueStrandMat
  );
  strandAMesh.castShadow = !isSoftwareGl;
  registerExplodable(strandAMesh, -0.45, 0.15, 0);
  helixGroup.add(strandAMesh);

  const strandBMesh = new THREE.Mesh(
    new THREE.TubeGeometry(curveB, tubeSegs, 0.068, 12, false),
    skyStrandMat
  );
  strandBMesh.castShadow = !isSoftwareGl;
  registerExplodable(strandBMesh, 0.45, 0.15, 0);
  helixGroup.add(strandBMesh);

  // Instanced Base-Pair Bridge Rungs
  const rungCount = 18;
  const rungGeo = new THREE.CylinderGeometry(0.026, 0.026, radius * 1.92, 10);
  rungGeo.rotateZ(Math.PI / 2);
  const rungsInstanced = new THREE.InstancedMesh(rungGeo, titaniumMat, rungCount);
  const dummy = new THREE.Object3D();

  // Instanced Nucleotide End Caps
  const capGeo = new THREE.SphereGeometry(0.082, 14, 14);
  const capsInstanced = new THREE.InstancedMesh(capGeo, nodeGlowMat, rungCount * 2);

  for (let i = 0; i < rungCount; i++) {
    const t = (i + 0.5) / rungCount;
    const angle = t * Math.PI * 2 * turns;
    const y = t * height;

    dummy.position.set(0, y, 0);
    dummy.rotation.set(0, -angle, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rungsInstanced.setMatrixAt(i, dummy.matrix);

    dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    capsInstanced.setMatrixAt(i * 2, dummy.matrix);

    dummy.position.set(Math.cos(angle + Math.PI) * radius, y, Math.sin(angle + Math.PI) * radius);
    dummy.updateMatrix();
    capsInstanced.setMatrixAt(i * 2 + 1, dummy.matrix);
  }
  rungsInstanced.instanceMatrix.needsUpdate = true;
  capsInstanced.instanceMatrix.needsUpdate = true;

  registerExplodable(rungsInstanced, 0, 0.3, 0);
  registerExplodable(capsInstanced, 0, 0.3, 0);
  helixGroup.add(rungsInstanced);
  helixGroup.add(capsInstanced);

  root.add(helixGroup);

  // Orbiting Neural Triage Telemetry Rings & Nodes
  const orbitGroup = new THREE.Group();
  orbitGroup.position.y = 2.0;

  const orbitRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(1.48, 0.018, 10, 64),
    skyStrandMat
  );
  orbitRing1.rotation.x = Math.PI / 2.6;
  orbitRing1.rotation.y = 0.28;
  registerExplodable(orbitRing1, 0, 0.5, 0.3);
  orbitGroup.add(orbitRing1);

  const orbitRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.72, 0.016, 10, 64),
    blueStrandMat
  );
  orbitRing2.rotation.x = -Math.PI / 3;
  orbitRing2.rotation.y = -0.32;
  registerExplodable(orbitRing2, 0, 0.65, -0.3);
  orbitGroup.add(orbitRing2);

  const satellites: THREE.Mesh[] = [];
  const satGeo = new THREE.IcosahedronGeometry(0.11, 1);
  for (let i = 0; i < 4; i++) {
    const sat = new THREE.Mesh(satGeo, nodeGlowMat);
    orbitGroup.add(sat);
    satellites.push(sat);
  }
  root.add(orbitGroup);

  return {
    root,
    update: (elapsed, _delta, explodedMix) => {
      applyExplode(root, explodedMix, tempVec);

      helixGroup.rotation.y = elapsed * 0.48;
      helixGroup.position.y = 0.45 + Math.sin(elapsed * 1.3) * 0.06;

      orbitRing1.rotation.z = elapsed * 0.45;
      orbitRing2.rotation.z = -elapsed * 0.35;

      satellites.forEach((sat, idx) => {
        const phase = elapsed * 0.9 + (idx * Math.PI) / 2;
        const r = idx % 2 === 0 ? 1.48 : 1.72;
        sat.position.set(
          Math.cos(phase) * r,
          Math.sin(phase * 1.4) * 0.65,
          Math.sin(phase) * r
        );
        sat.rotation.y = elapsed * 1.2;
      });
    },
    dispose: () => disposeGroup(root),
  };
}

/**
 * 3. Robotic Precision Care & Vitals Arm (Articulated Multi-Joint Composite Assembly)
 */
function buildRoboticsScene(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): BuiltHealthcareScene {
  const root = new THREE.Group();
  const tempVec = new THREE.Vector3();

  const ceramicMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    map: textures.clinicalCeramic,
    roughness: 0.32,
    metalness: 0.1,
  });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    map: textures.brushedTitanium,
    roughness: 0.2,
    metalness: 0.9,
  });
  const navyMat = new THREE.MeshStandardMaterial({
    color: 0x0b1f3a,
    roughness: 0.56,
    metalness: 0.65,
  });
  const medicalBlueMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.3,
    metalness: 0.3,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.28,
  });
  const cyanEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.2,
    metalness: 0.1,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.2,
  });

  // Heavy Floor Pedestal
  const pedPoints = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(1.2, 0),
    new THREE.Vector2(1.12, 0.16),
    new THREE.Vector2(0.72, 0.34),
    new THREE.Vector2(0.62, 0.55),
    new THREE.Vector2(0, 0.55),
  ];
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(pedPoints, 36), navyMat);
  pedestal.castShadow = !isSoftwareGl;
  pedestal.receiveShadow = !isSoftwareGl;
  registerExplodable(pedestal, 0, -0.35, 0);
  root.add(pedestal);

  // Rotating Turret Base
  const turretGroup = new THREE.Group();
  turretGroup.position.set(0, 0.55, 0);

  const turretDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.58, 0.36, 32), titaniumMat);
  turretDrum.position.y = 0.18;
  turretDrum.castShadow = !isSoftwareGl;
  turretGroup.add(turretDrum);

  const turretGlowRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.025, 10, 42),
    cyanEmissiveMat
  );
  turretGlowRing.rotation.x = Math.PI / 2;
  turretGlowRing.position.y = 0.34;
  turretGroup.add(turretGlowRing);

  // Shoulder Pivot
  const shoulderPivot = new THREE.Group();
  shoulderPivot.position.set(0, 0.44, 0);

  const shoulderHub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.56, 24), navyMat);
  shoulderHub.rotation.z = Math.PI / 2;
  shoulderPivot.add(shoulderHub);

  // Lower Arm Boom
  const lowerArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.38, 0.34), ceramicMat);
  lowerArmMesh.position.set(0, 0.72, 0);
  lowerArmMesh.castShadow = !isSoftwareGl;
  registerExplodable(lowerArmMesh, -0.35, 0.35, 0);
  shoulderPivot.add(lowerArmMesh);

  // Side actuator piston
  const actuator = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 16), titaniumMat);
  actuator.position.set(0.22, 0.65, 0.05);
  shoulderPivot.add(actuator);

  // Elbow Pivot
  const elbowPivot = new THREE.Group();
  elbowPivot.position.set(0, 1.4, 0);

  const elbowJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.46, 24), medicalBlueMat);
  elbowJoint.rotation.z = Math.PI / 2;
  elbowPivot.add(elbowJoint);

  // Upper Arm Boom
  const upperArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.15, 0.26), ceramicMat);
  upperArmMesh.position.set(0, 0.58, 0);
  upperArmMesh.castShadow = !isSoftwareGl;
  registerExplodable(upperArmMesh, 0.35, 0.5, 0);
  elbowPivot.add(upperArmMesh);

  // Precision Wrist & Optical Diagnostic Head
  const wristPivot = new THREE.Group();
  wristPivot.position.set(0, 1.16, 0);

  const wristCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.22, 20), titaniumMat);
  wristCollar.position.y = 0.08;
  wristPivot.add(wristCollar);

  const sensorHead = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.46), navyMat);
  sensorHead.position.set(0, 0.28, 0.12);
  sensorHead.castShadow = !isSoftwareGl;
  registerExplodable(sensorHead, 0, 0.65, 0.45);
  wristPivot.add(sensorHead);

  const lensRing = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.024, 10, 28), cyanEmissiveMat);
  lensRing.position.set(0, 0.28, 0.36);
  wristPivot.add(lensRing);

  const lensCore = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), cyanEmissiveMat);
  lensCore.position.set(0, 0.28, 0.34);
  wristPivot.add(lensCore);

  // Floating Vitals Scan Target Cube hovering in front of pedestal
  const vitalsTargetGroup = new THREE.Group();
  vitalsTargetGroup.position.set(0, 1.15, 1.48);

  const targetCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 1),
    medicalBlueMat
  );
  registerExplodable(targetCore, 0, 0.25, 0.6);
  vitalsTargetGroup.add(targetCore);

  const targetHaloA = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.016, 10, 42),
    cyanEmissiveMat
  );
  targetHaloA.rotation.x = Math.PI / 2.2;
  vitalsTargetGroup.add(targetHaloA);

  const targetHaloB = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.012, 10, 42),
    titaniumMat
  );
  targetHaloB.rotation.y = Math.PI / 3;
  vitalsTargetGroup.add(targetHaloB);

  root.add(vitalsTargetGroup);

  elbowPivot.add(wristPivot);
  shoulderPivot.add(elbowPivot);
  turretGroup.add(shoulderPivot);
  root.add(turretGroup);

  return {
    root,
    update: (elapsed, _delta, explodedMix) => {
      applyExplode(root, explodedMix, tempVec);

      turretGroup.rotation.y = Math.sin(elapsed * 0.55) * 0.42;
      shoulderPivot.rotation.x = -0.28 + Math.sin(elapsed * 0.85) * 0.14;
      elbowPivot.rotation.x = 1.05 + Math.cos(elapsed * 0.85) * 0.18;
      wristPivot.rotation.x = 0.58 + Math.sin(elapsed * 1.1) * 0.12;

      targetCore.rotation.y = elapsed * 0.9;
      targetCore.rotation.x = Math.sin(elapsed * 0.7) * 0.25;
      vitalsTargetGroup.position.y = 1.15 + Math.sin(elapsed * 1.6) * 0.08;
      targetHaloA.rotation.z = elapsed * 1.2;
      targetHaloB.rotation.x = -elapsed * 0.85;
    },
    dispose: () => disposeGroup(root),
  };
}

export function buildHealthcareModelScene(
  modelId: HealthcareModelId,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): BuiltHealthcareScene {
  switch (modelId) {
    case 'helix':
      return buildHelixScene(textures, isSoftwareGl);
    case 'robotics':
      return buildRoboticsScene(textures, isSoftwareGl);
    case 'scanner':
    default:
      return buildScannerScene(textures, isSoftwareGl);
  }
}
