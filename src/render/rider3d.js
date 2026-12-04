/**
 * ALPINE LAB 3D — Realistic Sculpted 1.75m Three.js WebGL PBR Rider Renderer
 * - Sculpted organic LatheGeometry human mesh (~1.75m proportions), curved 2-segment spine,
 *   natural joint constraints (knees/elbows never hyperextend), distinct fabric vs plastic vs metal materials
 * - Single-direction sun with 2048px soft shadows & self-shadowing
 * - Snow slope dynamically tilted to match engine.params.slopeAngle + persistent 3D edge tracks behind rider
 * - 3D "Muscles" anatomical heat layer (8 muscle groups: Green -> Yellow -> Red)
 * - Skeleton Layer, Physics Force Vectors, Ghost Rider Compare, and 2D screen-space Joint Callout projection
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { getSnowSurface } from '../engine/terrainEngine.js';
import { muscleLoad, muscleLoadColor } from '../engine/muscleLoad.js';

const DEG2RAD = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);

// Create smooth organic LatheGeometry normalized to height 1 (y from -0.5 to +0.5)
function createLatheLimb(radiiProfile, segments = 16) {
  const pts = radiiProfile.map(([r, t]) => new THREE.Vector2(Math.max(0.002, r), t - 0.5));
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return geo;
}

function setLimbBetween(mesh, a, b) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = Math.max(0.001, dir.length());
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
  mesh.scale.set(1, len, 1);
}

export class Rider3DRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.showVectors = true;
    this.showSkeleton = false;
    this.showMuscles = false;
    this.showGhost = false;
    this.showLabels = true;
    this.ghostParams = null;
    this.scrollOffset = 0;
    this._latestJointScreen = null;

    // 1. WebGL Renderer with soft shadows & ACES tone mapping
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    // 2. Scene & Alpine Atmosphere
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0f1923');
    this.scene.fog = new THREE.Fog('#0f1923', 10, 24);

    // 3. Camera & OrbitControls
    this.camera = new THREE.PerspectiveCamera(40, 16 / 10, 0.1, 60);
    this.camera.position.set(2.7, 1.9, -3.5);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 2.0;
    this.controls.maxDistance = 9.5;
    this.controls.maxPolarAngle = Math.PI * 0.54;
    this.controls.target.set(0, 0.92, 0);
    this.controls.update();

    // 4. Single-Direction Sun Key Light + Soft Sky Ambient Bounce
    const hemi = new THREE.HemisphereLight('#dce8ed', '#223444', 0.85);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff8ee', 2.45);
    sun.position.set(5.2, 8.2, -3.2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.015;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 22;
    const d = 3.8;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    this.scene.add(sun);

    // 5. Tilted Slope World Group (rotates around X by slopeAngle!)
    this.slopeWorld = new THREE.Group();
    this.scene.add(this.slopeWorld);

    // Snow slope surface
    const groundGeo = new THREE.PlaneGeometry(28, 28, 1, 1);
    this.groundMat = new THREE.MeshStandardMaterial({
      color: '#d4e4ef',
      roughness: 0.9,
      metalness: 0.02,
    });
    const ground = new THREE.Mesh(groundGeo, this.groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.slopeWorld.add(ground);

    this.grid = new THREE.GridHelper(22, 26, '#648194', '#395163');
    this.grid.position.y = 0.004;
    this.slopeWorld.add(this.grid);

    // 6. Persistent 3D Edge Carve Tracks behind rider
    this._buildSnowTracks();

    // 7. Equipment (Skis & Snowboard)
    this._buildEquipmentMeshes();

    // 8. Sculpted 1.75m Main Rider & Ghost Rider
    this.mainRig = this._createSculptedHumanRig(false);
    this.slopeWorld.add(this.mainRig.group);

    this.ghostRig = this._createSculptedHumanRig(true);
    this.ghostRig.group.visible = false;
    this.slopeWorld.add(this.ghostRig.group);

    // 9. Force Vectors
    this.vectorGroup = new THREE.Group();
    this.comOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.062, 16, 16),
      new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#ca8a04', emissiveIntensity: 0.6 })
    );
    this.comArrow = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), 0.9, 0xfacc15, 0.14, 0.08);
    this.edgeArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0.08, 0), 0.7, 0x2dd4bf, 0.16, 0.09);
    this.vectorGroup.add(this.comOrb, this.comArrow, this.edgeArrow);
    this.slopeWorld.add(this.vectorGroup);

    // 10. Snow Spray Points
    const maxParticles = 90;
    const sprayGeo = new THREE.BufferGeometry();
    this.sprayPositions = new Float32Array(maxParticles * 3);
    sprayGeo.setAttribute('position', new THREE.BufferAttribute(this.sprayPositions, 3));
    const sprayMat = new THREE.PointsMaterial({ color: '#ffffff', size: 0.075, transparent: true, opacity: 0.85 });
    this.sprayPoints = new THREE.Points(sprayGeo, sprayMat);
    this.slopeWorld.add(this.sprayPoints);

    this._lastW = 0;
    this._lastH = 0;
  }

  _buildSnowTracks() {
    const trackLen = 4.2;
    const trackGeo = new THREE.PlaneGeometry(0.06, trackLen, 1, 18);
    trackGeo.rotateX(-Math.PI / 2);
    this.trackMat = new THREE.MeshStandardMaterial({
      color: '#2dd4bf',
      roughness: 0.6,
      transparent: true,
      opacity: 0.68,
    });
    this.trackLeft = new THREE.Mesh(trackGeo, this.trackMat);
    this.trackRight = new THREE.Mesh(trackGeo.clone(), this.trackMat);
    this.trackLeft.position.set(-0.21, 0.008, -trackLen * 0.5 - 0.15);
    this.trackRight.position.set(0.21, 0.008, -trackLen * 0.5 - 0.15);
    this.slopeWorld.add(this.trackLeft, this.trackRight);
  }

  _buildEquipmentMeshes() {
    // SKIS (metallic lacquered top + glowing steel edge)
    this.skiGroup = new THREE.Group();
    const skiMat = new THREE.MeshStandardMaterial({ color: '#dce8ed', metalness: 0.52, roughness: 0.28 });
    this.skiEdgeMat = new THREE.MeshStandardMaterial({ color: '#2dd4bf', emissive: '#14b8a6', emissiveIntensity: 0.35, metalness: 0.75, roughness: 0.22 });
    const bindMat = new THREE.MeshStandardMaterial({ color: '#111820', metalness: 0.4, roughness: 0.25 });

    const makeSki = () => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 1.72), skiMat);
      body.position.y = 0.012;
      body.castShadow = true;
      body.receiveShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.012, 1.73), this.skiEdgeMat);
      stripe.position.y = 0.009;
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.018, 0.22), skiMat);
      tip.position.set(0, 0.048, 0.93);
      tip.rotation.x = -0.38;
      tip.castShadow = true;
      const bind = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.042, 0.36), bindMat);
      bind.position.y = 0.038;
      bind.castShadow = true;
      g.add(body, stripe, tip, bind);
      return g;
    };

    this.leftSki = makeSki();
    this.rightSki = makeSki();
    this.skiGroup.add(this.leftSki, this.rightSki);
    this.slopeWorld.add(this.skiGroup);

    // SNOWBOARD
    this.boardGroup = new THREE.Group();
    const boardMat = new THREE.MeshStandardMaterial({ color: '#16232e', metalness: 0.42, roughness: 0.26 });
    this.boardEdgeMat = new THREE.MeshStandardMaterial({ color: '#2dd4bf', emissive: '#14b8a6', emissiveIntensity: 0.35, metalness: 0.78, roughness: 0.2 });
    const noseAccentMat = new THREE.MeshStandardMaterial({ color: '#e66b3d', roughness: 0.32, metalness: 0.2 });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.022, 1.56), boardMat);
    deck.position.y = 0.013;
    deck.castShadow = true;
    deck.receiveShadow = true;
    const edgeRim = new THREE.Mesh(new THREE.BoxGeometry(0.316, 0.014, 1.57), this.boardEdgeMat);
    edgeRim.position.y = 0.01;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.02, 0.22), noseAccentMat);
    nose.position.set(0, 0.05, 0.85);
    nose.rotation.x = -0.34;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.02, 0.2), boardMat);
    tail.position.set(0, 0.046, -0.84);
    tail.rotation.x = 0.32;

    const bindF = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.052, 0.14), bindMat);
    bindF.position.set(0, 0.048, 0.28);
    bindF.rotation.y = 0.24;
    const bindB = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.052, 0.14), bindMat);
    bindB.position.set(0, 0.048, -0.28);
    bindB.rotation.y = -0.18;

    this.boardGroup.add(deck, edgeRim, nose, tail, bindF, bindB);
    this.slopeWorld.add(this.boardGroup);
  }

  _createSculptedHumanRig(isGhost) {
    const group = new THREE.Group();

    // Physically distinct materials: Matte Fabric vs Glossy Plastic vs Mirror Goggles
    const makeMat = (color, opts = {}) => isGhost
      ? new THREE.MeshStandardMaterial({ color: '#2dd4bf', transparent: true, opacity: 0.28, roughness: 0.5 })
      : new THREE.MeshStandardMaterial({ color, ...opts });

    const mats = {
      jacketSki: makeMat('#d95b2e', { roughness: 0.84, metalness: 0.02 }),      // matte alpine shell fabric
      jacketSb: makeMat('#0e7490', { roughness: 0.84, metalness: 0.02 }),       // matte technical teal fabric
      pants: makeMat('#1f2f3d', { roughness: 0.86, metalness: 0.02 }),          // matte insulated pants fabric
      suitTrans: new THREE.MeshStandardMaterial({ color: '#1e293b', transparent: true, opacity: 0.2, roughness: 0.8, depthWrite: false }),
      bootPlastic: makeMat('#141c24', { roughness: 0.22, metalness: 0.18 }),    // glossy molded boot shell
      bootBuckle: makeMat('#e66b3d', { roughness: 0.25, metalness: 0.65 }),
      glove: makeMat('#111820', { roughness: 0.72, metalness: 0.05 }),
      neckSkin: makeMat('#2b3b4a', { roughness: 0.88, metalness: 0.0 }),        // neck gaiter fabric
      helmet: makeMat('#e5eff5', { roughness: 0.22, metalness: 0.14 }),         // glossy polycarbonate helmet
      goggles: makeMat('#f97316', { roughness: 0.08, metalness: 0.92 }),        // mirrored lens
      pole: makeMat('#cbd5e1', { roughness: 0.22, metalness: 0.78 }),
      bone: new THREE.MeshStandardMaterial({ color: '#e2ecf2', roughness: 0.35 }),
      boneJoint: new THREE.MeshStandardMaterial({ color: '#e66b3d', emissive: '#e66b3d', emissiveIntensity: 0.45 }),
    };

    // Sculpted organic LatheGeometry profiles (~1.75m human proportions)
    const thighGeo = createLatheLimb([[0.056, 0], [0.068, 0.3], [0.084, 0.72], [0.092, 0.95], [0.075, 1]]);
    const calfGeo = createLatheLimb([[0.044, 0], [0.048, 0.25], [0.064, 0.68], [0.060, 0.92], [0.052, 1]]);
    const upperArmGeo = createLatheLimb([[0.042, 0], [0.048, 0.45], [0.056, 0.85], [0.052, 1]]);
    const foreArmGeo = createLatheLimb([[0.032, 0], [0.038, 0.45], [0.044, 0.88], [0.040, 1]]);
    const lowerTorsoGeo = createLatheLimb([[0.132, 0], [0.126, 0.45], [0.142, 1]]);
    const upperTorsoGeo = createLatheLimb([[0.140, 0], [0.168, 0.55], [0.172, 0.85], [0.115, 1]]);
    const poleGeo = new THREE.CylinderGeometry(0.008, 0.006, 1, 8);

    const addPart = (geo, mat) => {
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = !isGhost;
      m.receiveShadow = !isGhost;
      group.add(m);
      return m;
    };

    // Sculpted Ski/Snowboard Boot Builder
    const makeBoot = () => {
      const bg = new THREE.Group();
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.048, 0.27), mats.bootPlastic);
      sole.position.set(0, 0.024, 0.045);
      sole.castShadow = !isGhost;
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.054, 0.16, 12), mats.bootPlastic);
      cuff.position.set(0, 0.10, -0.01);
      cuff.rotation.x = 0.16;
      cuff.castShadow = !isGhost;
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.022, 0.045), mats.bootBuckle);
      buckle.position.set(0, 0.11, 0.03);
      bg.add(sole, cuff, buckle);
      group.add(bg);
      return bg;
    };

    // Sculpted Helmet + Curved Goggles Visor
    const headGroup = new THREE.Group();
    const helmetShell = new THREE.Mesh(new THREE.SphereGeometry(0.122, 20, 18), mats.helmet);
    helmetShell.scale.set(0.95, 1.04, 1.06);
    helmetShell.castShadow = !isGhost;
    helmetShell.receiveShadow = !isGhost;
    const faceBase = new THREE.Mesh(new THREE.SphereGeometry(0.102, 16, 14), mats.neckSkin);
    faceBase.position.set(0, -0.02, 0.025);
    const visorGeo = new THREE.CylinderGeometry(0.116, 0.114, 0.062, 18, 1, true, -Math.PI * 0.36, Math.PI * 0.72);
    const visor = new THREE.Mesh(visorGeo, mats.goggles);
    visor.position.set(0, -0.005, 0.022);
    headGroup.add(helmetShell, faceBase, visor);
    group.add(headGroup);

    const rig = {
      group,
      mats,
      bootL: makeBoot(),
      bootR: makeBoot(),
      shinL: addPart(calfGeo, mats.pants),
      shinR: addPart(calfGeo, mats.pants),
      thighL: addPart(thighGeo, mats.pants),
      thighR: addPart(thighGeo, mats.pants),
      kneeL: addPart(new THREE.SphereGeometry(0.056, 14, 14), mats.pants),
      kneeR: addPart(new THREE.SphereGeometry(0.056, 14, 14), mats.pants),
      pelvis: addPart(new THREE.SphereGeometry(0.142, 18, 14), mats.pants),
      lowerTorso: addPart(lowerTorsoGeo, mats.jacketSki),
      upperTorso: addPart(upperTorsoGeo, mats.jacketSki),
      shoulderCapL: addPart(new THREE.SphereGeometry(0.074, 14, 14), mats.jacketSki),
      shoulderCapR: addPart(new THREE.SphereGeometry(0.074, 14, 14), mats.jacketSki),
      upperArmL: addPart(upperArmGeo, mats.jacketSki),
      upperArmR: addPart(upperArmGeo, mats.jacketSki),
      foreArmL: addPart(foreArmGeo, mats.jacketSki),
      foreArmR: addPart(foreArmGeo, mats.jacketSki),
      elbowL: addPart(new THREE.SphereGeometry(0.044, 12, 12), mats.jacketSki),
      elbowR: addPart(new THREE.SphereGeometry(0.044, 12, 12), mats.jacketSki),
      handL: addPart(new THREE.SphereGeometry(0.046, 12, 12), mats.glove),
      handR: addPart(new THREE.SphereGeometry(0.046, 12, 12), mats.glove),
      neck: addPart(new THREE.CylinderGeometry(0.052, 0.058, 1, 12), mats.neckSkin),
      headGroup,
      poleL: addPart(poleGeo, mats.pole),
      poleR: addPart(poleGeo, mats.pole),
      muscles: null,
    };

    rig.pelvis.scale.set(1.18, 0.78, 0.88);
    rig.lowerTorso.scale.set(1.0, 1.0, 0.82);
    rig.upperTorso.scale.set(1.12, 1.0, 0.78);

    // Build 3D Anatomical Muscle Bellies Layer (for main rig only)
    if (!isGhost) {
      const mGroup = new THREE.Group();
      mGroup.visible = false;
      const makeMuscleMat = () => new THREE.MeshStandardMaterial({
        color: '#10b981',
        emissive: '#10b981',
        emissiveIntensity: 0.45,
        roughness: 0.35,
      });
      const muscleMats = {
        quadriceps: makeMuscleMat(),
        hamstrings: makeMuscleMat(),
        glutes: makeMuscleMat(),
        adductorsAbductors: makeMuscleMat(),
        calves: makeMuscleMat(),
        tibialisAnterior: makeMuscleMat(),
        coreObliques: makeMuscleMat(),
        erectorSpinae: makeMuscleMat(),
      };
      const addMuscleBelly = (rx, ry, rz, key) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), muscleMats[key]);
        m.scale.set(rx, ry, rz);
        mGroup.add(m);
        return m;
      };

      rig.muscles = {
        group: mGroup,
        mats: muscleMats,
        quadL: addMuscleBelly(0.052, 0.16, 0.048, 'quadriceps'),
        quadR: addMuscleBelly(0.052, 0.16, 0.048, 'quadriceps'),
        hamL: addMuscleBelly(0.048, 0.15, 0.044, 'hamstrings'),
        hamR: addMuscleBelly(0.048, 0.15, 0.044, 'hamstrings'),
        gluteL: addMuscleBelly(0.072, 0.078, 0.068, 'glutes'),
        gluteR: addMuscleBelly(0.072, 0.078, 0.068, 'glutes'),
        addL: addMuscleBelly(0.036, 0.13, 0.042, 'adductorsAbductors'),
        addR: addMuscleBelly(0.036, 0.13, 0.042, 'adductorsAbductors'),
        calfL: addMuscleBelly(0.044, 0.125, 0.042, 'calves'),
        calfR: addMuscleBelly(0.044, 0.125, 0.042, 'calves'),
        tibL: addMuscleBelly(0.032, 0.12, 0.034, 'tibialisAnterior'),
        tibR: addMuscleBelly(0.032, 0.12, 0.034, 'tibialisAnterior'),
        obliqueL: addMuscleBelly(0.048, 0.125, 0.065, 'coreObliques'),
        obliqueR: addMuscleBelly(0.048, 0.125, 0.065, 'coreObliques'),
        erector: addMuscleBelly(0.076, 0.15, 0.042, 'erectorSpinae'),
      };
      group.add(mGroup);
    }

    return rig;
  }

  setCameraPreset(preset) {
    this.controls.target.set(0, 0.92, 0);
    if (preset === 'iso') this.camera.position.set(2.7, 1.9, -3.5);
    else if (preset === 'rear') this.camera.position.set(0, 1.85, -4.1);
    else if (preset === 'front') this.camera.position.set(0, 1.85, 4.1);
    else if (preset === 'side') this.camera.position.set(4.1, 1.55, 0.15);
    else if (preset === 'top') this.camera.position.set(0, 5.2, -0.35);
    else if (preset === 'boot') {
      this.controls.target.set(0, 0.32, 0);
      this.camera.position.set(0.8, 0.45, -2.15);
    } else if (preset === 'drone') this.camera.position.set(3.8, 4.1, -4.2);
    this.controls.update();
  }

  /**
   * Compute ~1.75m anatomically constrained joint coordinates
   */
  _computePose(p) {
    const edgeRad = p.edgeAngle * DEG2RAD;
    const kneeFlex = Math.max(0.05, Math.min(1, p.kneeFlex)); // never hyperextended straight
    const crouchDrop = kneeFlex * 0.32;
    const hipY = 0.96 - crouchDrop;
    const kneeY = 0.50 - crouchDrop * 0.46;

    const rotYVec = (x, y, z, a) => {
      const c = Math.cos(a), s = Math.sin(a);
      return new THREE.Vector3(x * c + z * s, y, -x * s + z * c);
    };

    if (p.discipline === 'ski') {
      const stanceHalf = 0.19 + (p.wedgeAngle / 35) * 0.14;
      const footL = new THREE.Vector3(-stanceHalf, 0.06, 0);
      const footR = new THREE.Vector3(stanceHalf, 0.06, 0);

      // Knees ALWAYS flex forward (+Z >= 0.05) — natural joint limit
      const kneeForward = Math.max(0.05, 0.08 + kneeFlex * 0.16 + p.foreAft * 0.12);
      const kneeLeanX = Math.sin(edgeRad) * 0.34;
      const aFrameCollapse = (p.aFrame || 0) * 0.12;

      const kneeL = new THREE.Vector3(footL.x + kneeLeanX + aFrameCollapse, kneeY, kneeForward);
      const kneeR = new THREE.Vector3(footR.x + kneeLeanX - aFrameCollapse, kneeY, kneeForward);

      const hipLeanX = Math.sin(edgeRad) * 0.52 + p.weightShift * 0.13;
      const hipZ = -0.05 + p.foreAft * 0.18;
      const pelvis = new THREE.Vector3(hipLeanX, hipY, hipZ);
      const hipL = pelvis.clone().add(new THREE.Vector3(-0.115, -0.02, 0));
      const hipR = pelvis.clone().add(new THREE.Vector3(0.115, -0.02, 0));

      // Gentle 2-segment curved spine during hip angulation & flexion
      const upperLeanX = hipLeanX + Math.sin(edgeRad) * 0.28 - p.angulation * 0.34;
      const upperLeanZ = hipZ + 0.11 + p.foreAft * 0.22 + kneeFlex * 0.07;
      const midSpine = new THREE.Vector3(
        (hipLeanX + upperLeanX) * 0.5 - p.angulation * 0.05,
        hipY + 0.25,
        (hipZ + upperLeanZ) * 0.5 + 0.035 // natural slight lumbar curve
      );
      const shoulderCenter = new THREE.Vector3(upperLeanX, hipY + 0.50 - Math.abs(p.foreAft) * 0.04, upperLeanZ);
      const neckTop = shoulderCenter.clone().add(new THREE.Vector3(0, 0.11, 0.02));
      const head = neckTop.clone().add(new THREE.Vector3(0, 0.10, 0.02)); // ~1.75m standing height

      const rotYaw = p.torsoRotation * 0.58;
      const shoulderL = shoulderCenter.clone().add(rotYVec(-0.21, -0.02, 0, rotYaw));
      const shoulderR = shoulderCenter.clone().add(rotYVec(0.21, -0.02, 0, rotYaw));

      // Natural forward elbow bend (never bending backward)
      const elbowL = shoulderL.clone().add(rotYVec(-0.13, -0.23, 0.15, rotYaw));
      const elbowR = shoulderR.clone().add(rotYVec(0.13, -0.23, 0.15, rotYaw));
      const handL = elbowL.clone().add(rotYVec(-0.04, -0.04, 0.25, rotYaw));
      const handR = elbowR.clone().add(rotYVec(0.04, -0.04, 0.25, rotYaw));
      const poleTipL = handL.clone().add(new THREE.Vector3(-0.12, -0.78, -0.34));
      const poleTipR = handR.clone().add(new THREE.Vector3(0.12, -0.78, -0.34));

      const com = new THREE.Vector3(
        pelvis.x * 0.58 + midSpine.x * 0.42,
        pelvis.y * 0.62 + midSpine.y * 0.38,
        pelvis.z * 0.58 + midSpine.z * 0.42
      );
      return { footL, footR, kneeL, kneeR, hipL, hipR, pelvis, midSpine, shoulderCenter, shoulderL, shoulderR, neckTop, head, elbowL, elbowR, handL, handR, poleTipL, poleTipR, com };
    } else {
      const isRegular = p.stance === 'regular';
      const facingSign = isRegular ? 1 : -1;
      const frontFoot = new THREE.Vector3(0, 0.06, 0.27);
      const backFoot = new THREE.Vector3(0, 0.06, -0.27);
      const footL = isRegular ? frontFoot : backFoot;
      const footR = isRegular ? backFoot : frontFoot;

      const edgeLeanX = Math.sin(edgeRad) * 0.44;
      const foreShiftZ = p.foreAft * 0.22;
      // Knees bend naturally toward chest side (never hyperextended backward)
      const kneeBendX = facingSign * Math.max(0.06, 0.07 + kneeFlex * 0.15) + edgeLeanX * 0.62;

      const kneeL = new THREE.Vector3(footL.x + kneeBendX, kneeY, footL.z + foreShiftZ * 0.45);
      const kneeR = new THREE.Vector3(footR.x + kneeBendX, kneeY, footR.z + foreShiftZ * 0.45);

      const hipX = edgeLeanX * 1.12 + p.weightShift * 0.15 - facingSign * kneeFlex * 0.04;
      const pelvis = new THREE.Vector3(hipX, hipY, foreShiftZ);
      const hipL = pelvis.clone().add(new THREE.Vector3(0, -0.02, isRegular ? 0.115 : -0.115));
      const hipR = pelvis.clone().add(new THREE.Vector3(0, -0.02, isRegular ? -0.115 : 0.115));

      const upperX = hipX + Math.sin(edgeRad) * 0.26 - p.angulation * 0.30;
      const midSpine = new THREE.Vector3(
        (hipX + upperX) * 0.5 - p.angulation * 0.04,
        hipY + 0.25,
        foreShiftZ * 1.06
      );
      const shoulderCenter = new THREE.Vector3(upperX, hipY + 0.50, foreShiftZ * 1.12);
      const neckTop = shoulderCenter.clone().add(new THREE.Vector3(0, 0.11, 0.02));
      const head = neckTop.clone().add(new THREE.Vector3(0, 0.10, 0.03));

      const baseYaw = isRegular ? Math.PI / 2 : -Math.PI / 2;
      const rotYaw = baseYaw + p.torsoRotation * 0.68;
      const shoulderL = shoulderCenter.clone().add(rotYVec(-0.22, -0.02, 0, rotYaw));
      const shoulderR = shoulderCenter.clone().add(rotYVec(0.22, -0.02, 0, rotYaw));

      const elbowL = shoulderL.clone().add(rotYVec(-0.22, -0.14, 0.07, rotYaw));
      const elbowR = shoulderR.clone().add(rotYVec(0.22, -0.14, 0.07, rotYaw));
      const handL = elbowL.clone().add(rotYVec(-0.21, -0.04, 0.08, rotYaw));
      const handR = elbowR.clone().add(rotYVec(0.21, -0.04, 0.08, rotYaw));

      const com = new THREE.Vector3(
        pelvis.x * 0.58 + midSpine.x * 0.42,
        pelvis.y * 0.62 + midSpine.y * 0.38,
        pelvis.z * 0.58 + midSpine.z * 0.42
      );
      return { footL, footR, kneeL, kneeR, hipL, hipR, pelvis, midSpine, shoulderCenter, shoulderL, shoulderR, neckTop, head, elbowL, elbowR, handL, handR, com };
    }
  }

  _updateRig(rig, p, pose, isGhost, muscleLoads = null) {
    const isSkel = !isGhost && this.showSkeleton;
    const isMusc = !isGhost && this.showMuscles;

    const jacketMat = isGhost
      ? rig.mats.jacketSki
      : isSkel
        ? rig.mats.bone
        : isMusc
          ? rig.mats.suitTrans
          : (p.discipline === 'ski' ? rig.mats.jacketSki : rig.mats.jacketSb);
    const pantsMat = isGhost
      ? rig.mats.pants
      : isSkel
        ? rig.mats.bone
        : isMusc
          ? rig.mats.suitTrans
          : rig.mats.pants;
    const jointMat = isSkel ? rig.mats.boneJoint : pantsMat;

    rig.shinL.material = pantsMat;
    rig.shinR.material = pantsMat;
    rig.thighL.material = pantsMat;
    rig.thighR.material = pantsMat;
    rig.kneeL.material = jointMat;
    rig.kneeR.material = jointMat;
    rig.pelvis.material = pantsMat;
    rig.lowerTorso.material = jacketMat;
    rig.upperTorso.material = jacketMat;
    rig.shoulderCapL.material = isSkel ? rig.mats.boneJoint : jacketMat;
    rig.shoulderCapR.material = isSkel ? rig.mats.boneJoint : jacketMat;
    rig.upperArmL.material = jacketMat;
    rig.upperArmR.material = jacketMat;
    rig.foreArmL.material = jacketMat;
    rig.foreArmR.material = jacketMat;
    rig.elbowL.material = isSkel ? rig.mats.boneJoint : jacketMat;
    rig.elbowR.material = isSkel ? rig.mats.boneJoint : jacketMat;

    // Position sculpted body parts
    rig.bootL.position.copy(pose.footL).add(new THREE.Vector3(0, -0.05, 0));
    rig.bootR.position.copy(pose.footR).add(new THREE.Vector3(0, -0.05, 0));
    if (p.discipline === 'snowboard') {
      const bootYaw = p.stance === 'regular' ? Math.PI / 2 : -Math.PI / 2;
      rig.bootL.rotation.y = bootYaw + 0.22;
      rig.bootR.rotation.y = bootYaw - 0.16;
    } else {
      const wRad = (p.wedgeAngle * 0.5) * DEG2RAD;
      rig.bootL.rotation.y = wRad;
      rig.bootR.rotation.y = -wRad;
    }

    setLimbBetween(rig.shinL, pose.footL, pose.kneeL);
    setLimbBetween(rig.shinR, pose.footR, pose.kneeR);
    setLimbBetween(rig.thighL, pose.kneeL, pose.hipL);
    setLimbBetween(rig.thighR, pose.kneeR, pose.hipR);
    rig.kneeL.position.copy(pose.kneeL);
    rig.kneeR.position.copy(pose.kneeR);
    rig.pelvis.position.copy(pose.pelvis);

    setLimbBetween(rig.lowerTorso, pose.pelvis, pose.midSpine);
    setLimbBetween(rig.upperTorso, pose.midSpine, pose.shoulderCenter);
    rig.shoulderCapL.position.copy(pose.shoulderL);
    rig.shoulderCapR.position.copy(pose.shoulderR);
    setLimbBetween(rig.upperArmL, pose.shoulderL, pose.elbowL);
    setLimbBetween(rig.upperArmR, pose.shoulderR, pose.elbowR);
    setLimbBetween(rig.foreArmL, pose.elbowL, pose.handL);
    setLimbBetween(rig.foreArmR, pose.elbowR, pose.handR);
    rig.elbowL.position.copy(pose.elbowL);
    rig.elbowR.position.copy(pose.elbowR);
    rig.handL.position.copy(pose.handL);
    rig.handR.position.copy(pose.handR);

    setLimbBetween(rig.neck, pose.shoulderCenter, pose.neckTop);
    rig.headGroup.position.copy(pose.head);

    const showPoles = p.discipline === 'ski' && !isGhost;
    rig.poleL.visible = showPoles;
    rig.poleR.visible = showPoles;
    if (showPoles) {
      setLimbBetween(rig.poleL, pose.handL, pose.poleTipL);
      setLimbBetween(rig.poleR, pose.handR, pose.poleTipR);
    }

    // Update 3D Anatomical Muscles Layer
    if (rig.muscles) {
      rig.muscles.group.visible = isMusc;
      if (isMusc && muscleLoads) {
        for (const [k, mat] of Object.entries(rig.muscles.mats)) {
          const hex = muscleLoadColor(muscleLoads[k] ?? 20);
          mat.color.set(hex);
          mat.emissive.set(hex);
        }
        const midThighL = pose.kneeL.clone().lerp(pose.hipL, 0.52);
        const midThighR = pose.kneeR.clone().lerp(pose.hipR, 0.52);
        const midShinL = pose.footL.clone().lerp(pose.kneeL, 0.58);
        const midShinR = pose.footR.clone().lerp(pose.kneeR, 0.58);
        const fwd = p.discipline === 'snowboard'
          ? new THREE.Vector3(p.stance === 'regular' ? 0.055 : -0.055, 0, 0)
          : new THREE.Vector3(0, 0, 0.055);
        const back = fwd.clone().negate();

        rig.muscles.quadL.position.copy(midThighL).add(fwd);
        rig.muscles.quadR.position.copy(midThighR).add(fwd);
        rig.muscles.hamL.position.copy(midThighL).add(back);
        rig.muscles.hamR.position.copy(midThighR).add(back);
        rig.muscles.gluteL.position.copy(pose.hipL).add(back).add(new THREE.Vector3(0, 0.02, 0));
        rig.muscles.gluteR.position.copy(pose.hipR).add(back).add(new THREE.Vector3(0, 0.02, 0));
        rig.muscles.addL.position.copy(midThighL).lerp(midThighR, 0.22);
        rig.muscles.addR.position.copy(midThighR).lerp(midThighL, 0.22);
        rig.muscles.calfL.position.copy(midShinL).add(back);
        rig.muscles.calfR.position.copy(midShinR).add(back);
        rig.muscles.tibL.position.copy(midShinL).add(fwd);
        rig.muscles.tibR.position.copy(midShinR).add(fwd);
        rig.muscles.obliqueL.position.copy(pose.midSpine).add(new THREE.Vector3(-0.11, 0, 0.03));
        rig.muscles.obliqueR.position.copy(pose.midSpine).add(new THREE.Vector3(0.11, 0, 0.03));
        rig.muscles.erector.position.copy(pose.midSpine).add(new THREE.Vector3(0, 0, -0.095));
      }
    }
  }

  _projectToScreen(localPt, w, h) {
    const worldPt = localPt.clone().applyMatrix4(this.slopeWorld.matrixWorld);
    const v = worldPt.project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h,
      visible: v.z >= -1 && v.z <= 1,
    };
  }

  getJointScreenPositions() {
    return this._latestJointScreen;
  }

  render(engine, dt) {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(260, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
    if (w !== this._lastW || h !== this._lastH) {
      this._lastW = w;
      this._lastH = h;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }

    const p = engine.params;
    const surface = getSnowSurface(p.snowSurface);
    this.groundMat.color.set(surface.snowColorTop);

    // Tilt snow slope to match exact slopeAngle (visual pitch down along +Z)
    const targetSlopePitch = Math.min(36, Math.max(8, p.slopeAngle)) * DEG2RAD * 0.65;
    this.slopeWorld.rotation.x += (targetSlopePitch - this.slopeWorld.rotation.x) * Math.min(1, Math.max(0.08, dt * 6));

    // Scroll snow corduroy grid
    this.scrollOffset = (this.scrollOffset + engine.speed * dt * 0.55) % (22 / 26);
    this.grid.position.z = -this.scrollOffset;

    const loads = muscleLoad(p, {
      gForce: engine.gForce,
      edgeGrip: engine.edgeGrip,
      edgePressureRel: engine.edgePressureRel,
      skidRatio: engine.skidRatio,
      carveQuality: engine.carveQuality,
    });

    const pose = this._computePose(p);
    this._updateRig(this.mainRig, p, pose, false, loads);

    // Ghost Rider overlay
    if (this.showGhost && this.ghostParams) {
      this.ghostRig.group.visible = true;
      const gPose = this._computePose(this.ghostParams);
      this._updateRig(this.ghostRig, this.ghostParams, gPose, true);
    } else {
      this.ghostRig.group.visible = false;
    }

    // Semantic Color: Teal = Carving/Correct, Orange = Skidding/Adjust, Red = Danger
    const edgeRad = p.edgeAngle * DEG2RAD;
    const semanticColor = engine.catchEdgeRisk > 0.45 || engine.backseatRisk > 0.45
      ? '#ef4444'
      : engine.carveQuality > 0.55
        ? '#2dd4bf'
        : '#f59e0b';

    // Update 3D Edge Carve Tracks on the snow behind rider
    this.trackMat.color.set(semanticColor);
    const trackScaleX = engine.carveQuality > 0.55 ? 0.65 : 1.3 + engine.skidRatio * 2.2;
    const driftShift = Math.sin(engine.velocityAngle - engine.heading) * 0.85;
    if (p.discipline === 'ski') {
      this.trackLeft.visible = true;
      this.trackRight.visible = true;
      this.trackLeft.scale.set(trackScaleX, 1, 1);
      this.trackRight.scale.set(trackScaleX, 1, 1);
      this.trackLeft.position.x = pose.footL.x - driftShift * 0.35;
      this.trackRight.position.x = pose.footR.x - driftShift * 0.35;
      this.trackLeft.rotation.y = driftShift * 0.25;
      this.trackRight.rotation.y = driftShift * 0.25;
    } else {
      this.trackLeft.visible = true;
      this.trackRight.visible = false;
      this.trackLeft.scale.set(trackScaleX * 1.4, 1, 1);
      this.trackLeft.position.x = -driftShift * 0.35;
      this.trackLeft.rotation.y = driftShift * 0.25;
    }

    // Update Skis or Snowboard
    if (p.discipline === 'ski') {
      this.skiGroup.visible = true;
      this.boardGroup.visible = false;
      this.skiEdgeMat.color.set(semanticColor);
      this.skiEdgeMat.emissive.set(semanticColor);

      const wedgeRad = (p.wedgeAngle * 0.5) * DEG2RAD;
      let lEdge = p.wedgeAngle > 6 ? (p.wedgeAngle * 0.55) * DEG2RAD + edgeRad * 0.5 : edgeRad;
      let rEdge = p.wedgeAngle > 6 ? -(p.wedgeAngle * 0.55) * DEG2RAD + edgeRad * 0.5 : edgeRad;

      if ((p.aFrame || 0) > 0.1) {
        if (edgeRad > 0) lEdge *= (1 - p.aFrame * 0.45);
        else rEdge *= (1 - p.aFrame * 0.45);
      }

      this.leftSki.position.set(pose.footL.x, 0.015, 0);
      this.leftSki.rotation.set(0, wedgeRad, -lEdge);
      this.rightSki.position.set(pose.footR.x, 0.015, 0);
      this.rightSki.rotation.set(0, -wedgeRad, -rEdge);
    } else {
      this.skiGroup.visible = false;
      this.boardGroup.visible = true;
      this.boardEdgeMat.color.set(semanticColor);
      this.boardEdgeMat.emissive.set(semanticColor);

      const liftY = 0.018 + Math.abs(Math.sin(edgeRad)) * 0.13;
      this.boardGroup.position.set(0, liftY, 0);
      this.boardGroup.rotation.set(0, 0, -edgeRad);
    }

    // Update Force Vectors
    this.vectorGroup.visible = this.showVectors;
    if (this.showVectors) {
      this.comOrb.position.copy(pose.com);
      this.comArrow.position.copy(pose.com);
      this.comArrow.setLength(Math.max(0.2, pose.com.y - 0.04), 0.14, 0.08);

      const absEdge = Math.abs(p.edgeAngle);
      this.edgeArrow.visible = absEdge > 6;
      if (absEdge > 6) {
        this.edgeArrow.setDirection(new THREE.Vector3(Math.sign(p.edgeAngle), 0, 0));
        this.edgeArrow.setLength(0.28 + engine.edgeGrip * 0.78, 0.16, 0.09);
        this.edgeArrow.setColor(new THREE.Color(semanticColor));
      }
    }

    // Snow spray
    const pts = engine.snowParticles;
    for (let i = 0; i < 90; i++) {
      if (i < pts.length) {
        this.sprayPositions[i * 3] = (pts[i].x - engine.x) * 0.45;
        this.sprayPositions[i * 3 + 1] = pts[i].z * 0.55;
        this.sprayPositions[i * 3 + 2] = (pts[i].y - engine.y) * 0.45 - 0.45;
      } else {
        this.sprayPositions[i * 3] = 0;
        this.sprayPositions[i * 3 + 1] = -10;
        this.sprayPositions[i * 3 + 2] = 0;
      }
    }
    this.sprayPoints.geometry.attributes.position.needsUpdate = true;

    this.controls.update();
    this.slopeWorld.updateMatrixWorld(true);
    this.renderer.render(this.scene, this.camera);

    // Project key anatomical joints for non-overlapping SVG callouts
    if (this.showLabels) {
      this._latestJointScreen = {
        w,
        h,
        knee: this._projectToScreen(pose.kneeL.clone().lerp(pose.kneeR, 0.5), w, h),
        hip: this._projectToScreen(pose.pelvis, w, h),
        com: this._projectToScreen(pose.com, w, h),
        edge: this._projectToScreen(new THREE.Vector3(0, 0.04, 0.35), w, h),
      };
    } else {
      this._latestJointScreen = null;
    }
  }
}
