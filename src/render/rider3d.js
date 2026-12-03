/**
 * ALPINE LAB 3D — Real-Time Three.js WebGL PBR Rider Renderer
 * Features:
 * - True WebGL PBR lighting, cast shadows, infinite alpine snow grid, dynamic snow tint
 * - Articulated 3D human (boots, shins, knees, thighs, pelvis, torso, shoulders, arms, poles, helmet, goggles)
 * - Dual Skis (with snowplow wedge + A-Frame edge flattening) & Snowboard (Regular/Goofy)
 * - 7 Camera presets + smooth OrbitControls (drag to orbit 360°, scroll to zoom)
 * - Skeleton Layer mode, 3D Force Arrows (CoM & Edge Force), and translucent Green Ghost Rider comparison
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { getSnowSurface } from '../engine/terrainEngine.js';

const DEG2RAD = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);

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
    this.showGhost = false;
    this.ghostParams = null;
    this.scrollOffset = 0;

    // 1. Renderer
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    // 2. Scene & Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#101922');
    this.scene.fog = new THREE.Fog('#101922', 9, 22);

    // 3. Camera & OrbitControls
    this.camera = new THREE.PerspectiveCamera(42, 16 / 10, 0.1, 60);
    this.camera.position.set(2.8, 2.0, -3.5);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 2.0;
    this.controls.maxDistance = 9.5;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.target.set(0, 0.9, 0);
    this.controls.update();

    // 4. Lighting
    const hemi = new THREE.HemisphereLight('#dce8ed', '#1e2f3d', 1.15);
    this.scene.add(hemi);

    const dirLight = new THREE.DirectionalLight('#fff7ed', 2.2);
    dirLight.position.set(4.5, 7.5, -3.5);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 20;
    const d = 3.5;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    this.scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight('#65c9d5', 0.9);
    rimLight.position.set(-4, 3, 4);
    this.scene.add(rimLight);

    // 5. Snow Ground Plane & Moving Grid
    const groundGeo = new THREE.PlaneGeometry(26, 26);
    this.groundMat = new THREE.MeshStandardMaterial({ color: '#c8dce8', roughness: 0.88, metalness: 0.05 });
    const ground = new THREE.Mesh(groundGeo, this.groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    this.grid = new THREE.GridHelper(20, 24, '#567285', '#2c4252');
    this.grid.position.y = 0.005;
    this.scene.add(this.grid);

    // 6. Build Equipment Groups (Skis & Snowboard)
    this._buildEquipmentMeshes();

    // 7. Build Main Rider & Ghost Rider Rigs
    this.mainRig = this._createHumanRig(false);
    this.scene.add(this.mainRig.group);

    this.ghostRig = this._createHumanRig(true);
    this.ghostRig.group.visible = false;
    this.scene.add(this.ghostRig.group);

    // 8. Force Vectors (CoM sphere + plumb arrow + edge force arrow)
    this.vectorGroup = new THREE.Group();
    this.comOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 16, 16),
      new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#ca8a04', emissiveIntensity: 0.6 })
    );
    this.vectorGroup.add(this.comOrb);

    this.comArrow = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), 0.9, 0xfacc15, 0.14, 0.08);
    this.edgeArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0.08, 0), 0.7, 0x38bdf8, 0.16, 0.09);
    this.vectorGroup.add(this.comArrow, this.edgeArrow);
    this.scene.add(this.vectorGroup);

    // 9. Snow Spray Instanced Points
    const maxParticles = 90;
    const sprayGeo = new THREE.BufferGeometry();
    this.sprayPositions = new Float32Array(maxParticles * 3);
    sprayGeo.setAttribute('position', new THREE.BufferAttribute(this.sprayPositions, 3));
    const sprayMat = new THREE.PointsMaterial({ color: '#ffffff', size: 0.08, transparent: true, opacity: 0.8 });
    this.sprayPoints = new THREE.Points(sprayGeo, sprayMat);
    this.scene.add(this.sprayPoints);

    this._lastW = 0;
    this._lastH = 0;
  }

  _buildEquipmentMeshes() {
    // SKI PAIR
    this.skiGroup = new THREE.Group();
    const skiMat = new THREE.MeshStandardMaterial({ color: '#dce8ed', metalness: 0.35, roughness: 0.32 });
    this.skiEdgeMat = new THREE.MeshStandardMaterial({ color: '#e66b3d', emissive: '#e66b3d', emissiveIntensity: 0.35, metalness: 0.6, roughness: 0.25 });
    const bindMat = new THREE.MeshStandardMaterial({ color: '#111820', metalness: 0.5, roughness: 0.4 });

    const makeSki = () => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.024, 1.72), skiMat);
      body.position.y = 0.014;
      body.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.028, 1.74), this.skiEdgeMat);
      stripe.position.y = 0.015;
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.2), skiMat);
      tip.position.set(0, 0.048, 0.92);
      tip.rotation.x = -0.38;
      const bind = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.042, 0.34), bindMat);
      bind.position.y = 0.04;
      bind.castShadow = true;
      g.add(body, stripe, tip, bind);
      return g;
    };

    this.leftSki = makeSki();
    this.rightSki = makeSki();
    this.skiGroup.add(this.leftSki, this.rightSki);
    this.scene.add(this.skiGroup);

    // SNOWBOARD
    this.boardGroup = new THREE.Group();
    const boardMat = new THREE.MeshStandardMaterial({ color: '#141f28', metalness: 0.3, roughness: 0.35 });
    this.boardEdgeMat = new THREE.MeshStandardMaterial({ color: '#65c9d5', emissive: '#38bdf8', emissiveIntensity: 0.35, metalness: 0.7, roughness: 0.2 });
    const noseAccentMat = new THREE.MeshStandardMaterial({ color: '#e66b3d', roughness: 0.4 });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.025, 1.56), boardMat);
    deck.position.y = 0.015;
    deck.castShadow = true;
    const edgeRim = new THREE.Mesh(new THREE.BoxGeometry(0.326, 0.016, 1.57), this.boardEdgeMat);
    edgeRim.position.y = 0.012;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.022, 0.22), noseAccentMat);
    nose.position.set(0, 0.052, 0.85);
    nose.rotation.x = -0.35;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.022, 0.2), boardMat);
    tail.position.set(0, 0.048, -0.84);
    tail.rotation.x = 0.32;

    const bindF = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.14), bindMat);
    bindF.position.set(0, 0.05, 0.28);
    bindF.rotation.y = 0.24;
    const bindB = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.14), bindMat);
    bindB.position.set(0, 0.05, -0.28);
    bindB.rotation.y = -0.18;

    this.boardGroup.add(deck, edgeRim, nose, tail, bindF, bindB);
    this.scene.add(this.boardGroup);
  }

  _createHumanRig(isGhost) {
    const group = new THREE.Group();

    const makeMat = (color, opts = {}) => isGhost
      ? new THREE.MeshStandardMaterial({ color: '#10b981', transparent: true, opacity: 0.32, roughness: 0.4 })
      : new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.12, ...opts });

    const mats = {
      jacket: makeMat('#e66b3d'),
      jacketSb: makeMat('#0284c7'),
      pants: makeMat('#263747'),
      boot: makeMat('#111820', { roughness: 0.35, metalness: 0.3 }),
      helmet: makeMat('#dce8ed', { roughness: 0.22, metalness: 0.2 }),
      goggles: makeMat('#e66b3d', { roughness: 0.1, metalness: 0.8 }),
      joint: makeMat('#65c9d5', { emissive: '#0284c7', emissiveIntensity: 0.25 }),
      pole: makeMat('#cbd5e1', { metalness: 0.7, roughness: 0.2 }),
      bone: new THREE.MeshStandardMaterial({ color: '#dce8ed', roughness: 0.3 }),
      boneJoint: new THREE.MeshStandardMaterial({ color: '#e66b3d', emissive: '#e66b3d', emissiveIntensity: 0.4 }),
    };

    const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
    const makeLimb = (radius, mat) => {
      const m = new THREE.Mesh(cylGeo, mat);
      m.geometry = new THREE.CylinderGeometry(radius, radius * 0.92, 1, 12);
      m.castShadow = !isGhost;
      group.add(m);
      return m;
    };
    const makeJoint = (radius, mat) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 14), mat);
      m.castShadow = !isGhost;
      group.add(m);
      return m;
    };

    const rig = {
      group,
      mats,
      shinL: makeLimb(0.056, mats.pants),
      shinR: makeLimb(0.056, mats.pants),
      thighL: makeLimb(0.072, mats.pants),
      thighR: makeLimb(0.072, mats.pants),
      pelvisBar: makeLimb(0.088, mats.pants),
      torso: makeLimb(0.135, mats.jacket),
      shoulderBar: makeLimb(0.072, mats.jacket),
      upperArmL: makeLimb(0.048, mats.jacket),
      foreArmL: makeLimb(0.040, mats.jacket),
      upperArmR: makeLimb(0.048, mats.jacket),
      foreArmR: makeLimb(0.040, mats.jacket),
      poleL: makeLimb(0.010, mats.pole),
      poleR: makeLimb(0.010, mats.pole),
      bootL: makeJoint(0.068, mats.boot),
      bootR: makeJoint(0.068, mats.boot),
      kneeL: makeJoint(0.060, mats.joint),
      kneeR: makeJoint(0.060, mats.joint),
      pelvisOrb: makeJoint(0.088, mats.pants),
      head: makeJoint(0.135, mats.helmet),
      goggles: new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.065, 0.08), mats.goggles),
    };
    group.add(rig.goggles);
    return rig;
  }

  setCameraPreset(preset) {
    this.controls.target.set(0, 0.88, 0);
    if (preset === 'iso') this.camera.position.set(2.8, 2.0, -3.5);
    else if (preset === 'rear') this.camera.position.set(0, 1.85, -4.1);
    else if (preset === 'front') this.camera.position.set(0, 1.85, 4.1);
    else if (preset === 'side') this.camera.position.set(4.1, 1.55, 0.2);
    else if (preset === 'top') this.camera.position.set(0, 5.2, -0.35);
    else if (preset === 'boot') {
      this.controls.target.set(0, 0.3, 0);
      this.camera.position.set(0.75, 0.42, -2.15);
    } else if (preset === 'drone') this.camera.position.set(3.8, 4.1, -4.2);
    this.controls.update();
  }

  _computePose(p) {
    const edgeRad = p.edgeAngle * DEG2RAD;
    const kneeFlex = p.kneeFlex;
    const crouchDrop = kneeFlex * 0.34;
    const hipY = 1.02 - crouchDrop;
    const kneeY = 0.52 - crouchDrop * 0.48;

    const rotYVec = (x, y, z, a) => {
      const c = Math.cos(a), s = Math.sin(a);
      return new THREE.Vector3(x * c + z * s, y, -x * s + z * c);
    };

    if (p.discipline === 'ski') {
      const stanceHalf = 0.21 + (p.wedgeAngle / 35) * 0.14;
      const footL = new THREE.Vector3(-stanceHalf, 0.07, 0);
      const footR = new THREE.Vector3(stanceHalf, 0.07, 0);

      const kneeForward = 0.10 + kneeFlex * 0.16 + p.foreAft * 0.14;
      const kneeLeanX = Math.sin(edgeRad) * 0.36;
      const aFrameCollapse = (p.aFrame || 0) * 0.14;

      const kneeL = new THREE.Vector3(footL.x + kneeLeanX + aFrameCollapse, kneeY, kneeForward);
      const kneeR = new THREE.Vector3(footR.x + kneeLeanX - aFrameCollapse, kneeY, kneeForward);

      const hipLeanX = Math.sin(edgeRad) * 0.56 + p.weightShift * 0.14;
      const hipZ = -0.05 + p.foreAft * 0.18;
      const pelvis = new THREE.Vector3(hipLeanX, hipY, hipZ);
      const hipL = pelvis.clone().add(new THREE.Vector3(-0.11, 0, 0));
      const hipR = pelvis.clone().add(new THREE.Vector3(0.11, 0, 0));

      const torsoLeanX = hipLeanX + Math.sin(edgeRad) * 0.30 - p.angulation * 0.34;
      const torsoLeanZ = hipZ + 0.10 + p.foreAft * 0.24 + kneeFlex * 0.08;
      const shoulderCenter = new THREE.Vector3(torsoLeanX, hipY + 0.54 - Math.abs(p.foreAft) * 0.05, torsoLeanZ);

      const rotYaw = p.torsoRotation * 0.62;
      const shoulderL = shoulderCenter.clone().add(rotYVec(-0.22, 0, 0, rotYaw));
      const shoulderR = shoulderCenter.clone().add(rotYVec(0.22, 0, 0, rotYaw));
      const head = new THREE.Vector3(shoulderCenter.x * 0.96, shoulderCenter.y + 0.22, shoulderCenter.z + 0.05);

      const elbowL = shoulderL.clone().add(rotYVec(-0.14, -0.22, 0.18, rotYaw));
      const elbowR = shoulderR.clone().add(rotYVec(0.14, -0.22, 0.18, rotYaw));
      const handL = elbowL.clone().add(rotYVec(-0.06, -0.06, 0.26, rotYaw));
      const handR = elbowR.clone().add(rotYVec(0.06, -0.06, 0.26, rotYaw));
      const poleTipL = handL.clone().add(new THREE.Vector3(-0.12, -0.78, -0.35));
      const poleTipR = handR.clone().add(new THREE.Vector3(0.12, -0.78, -0.35));

      const com = new THREE.Vector3(
        pelvis.x * 0.6 + shoulderCenter.x * 0.4,
        pelvis.y * 0.65 + shoulderCenter.y * 0.35,
        pelvis.z * 0.6 + shoulderCenter.z * 0.4
      );
      return { footL, footR, kneeL, kneeR, hipL, hipR, pelvis, shoulderCenter, shoulderL, shoulderR, head, elbowL, elbowR, handL, handR, poleTipL, poleTipR, com };
    } else {
      const isRegular = p.stance === 'regular';
      const facingSign = isRegular ? 1 : -1;
      const frontFoot = new THREE.Vector3(0, 0.07, 0.28);
      const backFoot = new THREE.Vector3(0, 0.07, -0.28);
      const footL = isRegular ? frontFoot : backFoot;
      const footR = isRegular ? backFoot : frontFoot;

      const edgeLeanX = Math.sin(edgeRad) * 0.46;
      const foreShiftZ = p.foreAft * 0.24;
      const kneeBendX = facingSign * (0.08 + kneeFlex * 0.14) + edgeLeanX * 0.65;

      const kneeL = new THREE.Vector3(footL.x + kneeBendX, kneeY, footL.z + foreShiftZ * 0.5);
      const kneeR = new THREE.Vector3(footR.x + kneeBendX, kneeY, footR.z + foreShiftZ * 0.5);

      const hipX = edgeLeanX * 1.15 + p.weightShift * 0.16 - facingSign * kneeFlex * 0.05;
      const pelvis = new THREE.Vector3(hipX, hipY, foreShiftZ);
      const hipL = pelvis.clone().add(new THREE.Vector3(0, 0, isRegular ? 0.11 : -0.11));
      const hipR = pelvis.clone().add(new THREE.Vector3(0, 0, isRegular ? -0.11 : 0.11));

      const upperX = hipX + Math.sin(edgeRad) * 0.28 - p.angulation * 0.30;
      const shoulderCenter = new THREE.Vector3(upperX, hipY + 0.54, foreShiftZ * 1.15);

      const baseYaw = isRegular ? Math.PI / 2 : -Math.PI / 2;
      const rotYaw = baseYaw + p.torsoRotation * 0.72;
      const shoulderL = shoulderCenter.clone().add(rotYVec(-0.23, 0, 0, rotYaw));
      const shoulderR = shoulderCenter.clone().add(rotYVec(0.23, 0, 0, rotYaw));
      const head = new THREE.Vector3(shoulderCenter.x, shoulderCenter.y + 0.22, shoulderCenter.z + 0.06);

      const elbowL = shoulderL.clone().add(rotYVec(-0.24, -0.14, 0.08, rotYaw));
      const elbowR = shoulderR.clone().add(rotYVec(0.24, -0.14, 0.08, rotYaw));
      const handL = elbowL.clone().add(rotYVec(-0.22, -0.06, 0.08, rotYaw));
      const handR = elbowR.clone().add(rotYVec(0.22, -0.06, 0.08, rotYaw));

      const com = new THREE.Vector3(
        pelvis.x * 0.6 + shoulderCenter.x * 0.4,
        pelvis.y * 0.65 + shoulderCenter.y * 0.35,
        pelvis.z * 0.6 + shoulderCenter.z * 0.4
      );
      return { footL, footR, kneeL, kneeR, hipL, hipR, pelvis, shoulderCenter, shoulderL, shoulderR, head, elbowL, elbowR, handL, handR, com };
    }
  }

  _updateRig(rig, p, pose, isGhost) {
    const isSkel = !isGhost && this.showSkeleton;
    const jacketMat = isGhost ? rig.mats.jacket : (isSkel ? rig.mats.bone : (p.discipline === 'ski' ? rig.mats.jacket : rig.mats.jacketSb));
    const limbMat = isGhost ? rig.mats.pants : (isSkel ? rig.mats.bone : rig.mats.pants);
    const jointMat = isGhost ? rig.mats.joint : (isSkel ? rig.mats.boneJoint : rig.mats.joint);

    rig.shinL.material = limbMat;
    rig.shinR.material = limbMat;
    rig.thighL.material = limbMat;
    rig.thighR.material = limbMat;
    rig.pelvisBar.material = limbMat;
    rig.torso.material = jacketMat;
    rig.shoulderBar.material = jacketMat;
    rig.upperArmL.material = jacketMat;
    rig.foreArmL.material = jacketMat;
    rig.upperArmR.material = jacketMat;
    rig.foreArmR.material = jacketMat;
    rig.kneeL.material = jointMat;
    rig.kneeR.material = jointMat;

    setLimbBetween(rig.shinL, pose.footL, pose.kneeL);
    setLimbBetween(rig.shinR, pose.footR, pose.kneeR);
    setLimbBetween(rig.thighL, pose.kneeL, pose.hipL);
    setLimbBetween(rig.thighR, pose.kneeR, pose.hipR);
    setLimbBetween(rig.pelvisBar, pose.hipL, pose.hipR);
    setLimbBetween(rig.torso, pose.pelvis, pose.shoulderCenter);
    setLimbBetween(rig.shoulderBar, pose.shoulderL, pose.shoulderR);
    setLimbBetween(rig.upperArmL, pose.shoulderL, pose.elbowL);
    setLimbBetween(rig.foreArmL, pose.elbowL, pose.handL);
    setLimbBetween(rig.upperArmR, pose.shoulderR, pose.elbowR);
    setLimbBetween(rig.foreArmR, pose.elbowR, pose.handR);

    rig.bootL.position.copy(pose.footL);
    rig.bootR.position.copy(pose.footR);
    rig.kneeL.position.copy(pose.kneeL);
    rig.kneeR.position.copy(pose.kneeR);
    rig.pelvisOrb.position.copy(pose.pelvis);
    rig.head.position.copy(pose.head);
    rig.goggles.position.copy(pose.head).add(new THREE.Vector3(0, 0.01, 0.105));

    const showPoles = p.discipline === 'ski' && !isGhost;
    rig.poleL.visible = showPoles;
    rig.poleR.visible = showPoles;
    if (showPoles) {
      setLimbBetween(rig.poleL, pose.handL, pose.poleTipL);
      setLimbBetween(rig.poleR, pose.handR, pose.poleTipR);
    }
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

    // Animate snow grid scrolling backward to convey speed
    this.scrollOffset = (this.scrollOffset + engine.speed * dt * 0.55) % (20 / 24);
    this.grid.position.z = -this.scrollOffset;

    const pose = this._computePose(p);
    this._updateRig(this.mainRig, p, pose, false);

    // Ghost Rider overlay
    if (this.showGhost && this.ghostParams) {
      this.ghostRig.group.visible = true;
      const gPose = this._computePose(this.ghostParams);
      this._updateRig(this.ghostRig, this.ghostParams, gPose, true);
    } else {
      this.ghostRig.group.visible = false;
    }

    // Update Skis or Snowboard
    const edgeRad = p.edgeAngle * DEG2RAD;
    const edgeColor = engine.catchEdgeRisk > 0.45 ? '#ef4444' : engine.carveQuality > 0.55 ? '#38bdf8' : '#e66b3d';

    if (p.discipline === 'ski') {
      this.skiGroup.visible = true;
      this.boardGroup.visible = false;
      this.skiEdgeMat.color.set(edgeColor);
      this.skiEdgeMat.emissive.set(edgeColor);

      const wedgeRad = (p.wedgeAngle * 0.5) * DEG2RAD;
      const leftEdge = p.wedgeAngle > 6 ? (p.wedgeAngle * 0.55) * DEG2RAD + edgeRad * 0.5 : edgeRad;
      let rightEdge = p.wedgeAngle > 6 ? -(p.wedgeAngle * 0.55) * DEG2RAD + edgeRad * 0.5 : edgeRad;

      let lEdge = leftEdge;
      if ((p.aFrame || 0) > 0.1) {
        if (edgeRad > 0) lEdge *= (1 - p.aFrame * 0.45);
        else rightEdge *= (1 - p.aFrame * 0.45);
      }

      this.leftSki.position.set(pose.footL.x, 0.02, 0);
      this.leftSki.rotation.set(0, wedgeRad, -lEdge);
      this.rightSki.position.set(pose.footR.x, 0.02, 0);
      this.rightSki.rotation.set(0, -wedgeRad, -rightEdge);
    } else {
      this.skiGroup.visible = false;
      this.boardGroup.visible = true;
      this.boardEdgeMat.color.set(edgeColor);
      this.boardEdgeMat.emissive.set(edgeColor);

      const liftY = 0.02 + Math.abs(Math.sin(edgeRad)) * 0.14;
      this.boardGroup.position.set(0, liftY, 0);
      this.boardGroup.rotation.set(0, 0, -edgeRad);
    }

    // Update 3D Force Vectors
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
        this.edgeArrow.setColor(engine.carveQuality > 0.55 ? 0x38bdf8 : 0xe66b3d);
      }
    }

    // Update Snow Spray Particles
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
    this.renderer.render(this.scene, this.camera);
  }
}
