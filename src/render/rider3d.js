/**
 * 3D Articulated Human Model + Ski/Snowboard + Force Vector Renderer
 * Pure Canvas 2D with custom 3D perspective projection, painter's sorting,
 * interactive orbit camera, articulated joints, and snow slope animation.
 */

const DEG2RAD = Math.PI / 180;

// Simple 3D vector helpers
function vec3(x, y, z) { return { x, y, z }; }
function add(a, b) { return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }; }
function sub(a, b) { return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }; }
function scale(a, s) { return { x: a.x * s, y: a.y * s, z: a.z * s }; }

function rotX(p, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return { x: p.x, y: p.y * c - p.z * s, z: p.y * s + p.z * c };
}
function rotY(p, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return { x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c };
}
function rotZ(p, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c, z: p.z };
}

export class Rider3DRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    // Orbit camera angles (radians)
    // Coordinate system:
    // +X = Rider's Right, +Y = Up (normal to slope), +Z = Forward (direction of skis/board nose)
    this.camYaw = -0.58;      // 3/4 rear-side view
    this.camPitch = 0.34;
    this.camDist = 4.6;
    this.showVectors = true;
    this.scrollOffset = 0;

    // Mouse / Touch drag orbit
    this._dragging = false;
    this._lastX = 0;
    this._lastY = 0;
    this._bindEvents();
  }

  _bindEvents() {
    const c = this.canvas;
    const onDown = (x, y) => {
      this._dragging = true;
      this._lastX = x;
      this._lastY = y;
      c.style.cursor = 'grabbing';
    };
    const onMove = (x, y) => {
      if (!this._dragging) return;
      const dx = x - this._lastX;
      const dy = y - this._lastY;
      this._lastX = x;
      this._lastY = y;
      this.camYaw += dx * 0.0085;
      this.camPitch = Math.max(0.06, Math.min(1.18, this.camPitch + dy * 0.007));
    };
    const onUp = () => {
      this._dragging = false;
      c.style.cursor = 'grab';
    };

    c.addEventListener('mousedown', (e) => onDown(e.clientX, e.clientY));
    window.addEventListener('mousemove', (e) => onMove(e.clientX, e.clientY));
    window.addEventListener('mouseup', onUp);

    c.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        onDown(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (this._dragging && e.touches.length === 1) {
        onMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });
    window.addEventListener('touchend', onUp);
  }

  setCameraPreset(preset) {
    if (preset === 'iso') {
      this.camYaw = -0.58;
      this.camPitch = 0.34;
      this.camDist = 4.6;
    } else if (preset === 'rear') {
      this.camYaw = 0.0;
      this.camPitch = 0.26;
      this.camDist = 4.5;
    } else if (preset === 'front') {
      this.camYaw = Math.PI;
      this.camPitch = 0.26;
      this.camDist = 4.5;
    } else if (preset === 'side') {
      this.camYaw = -Math.PI / 2;
      this.camPitch = 0.22;
      this.camDist = 4.7;
    }
  }

  _project(pt, w, h) {
    // Shift origin up slightly so rider is centered vertically
    const targetY = 0.88;
    let p = { x: pt.x, y: pt.y - targetY, z: pt.z };

    // Apply camera yaw (around Y) then pitch (around X)
    p = rotY(p, this.camYaw);
    p = rotX(p, this.camPitch);

    // Camera sits at -Z looking toward +Z (Wait: let's place camera at +Z or -Z cleanly)
    // With camYaw = 0, rider's back (-Z) faces camera if camera is at z = -camDist.
    const zCam = p.z + this.camDist;
    const fov = Math.min(w, h) * 1.08;
    const invZ = fov / Math.max(0.4, zCam);

    return {
      sx: w * 0.5 + p.x * invZ,
      sy: h * 0.54 - p.y * invZ,
      depth: zCam,
      scale: invZ,
    };
  }

  render(engine, dt) {
    const canvas = this.canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(260, Math.floor(rect.height));

    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    // Advance snow scroll
    this.scrollOffset = (this.scrollOffset + engine.speed * dt * 0.65) % 1.0;

    // 1. Sky & Alpine Backdrop Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#0b192c');
    skyGrad.addColorStop(0.42, '#16324f');
    skyGrad.addColorStop(0.68, '#28527a');
    skyGrad.addColorStop(1, '#dcebf7');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle alpine mountain silhouette in background
    this._drawMountains(ctx, w, h);

    // 2. Animated Snow Slope Plane
    this._drawSnowGround(ctx, w, h, engine);

    // 3. Build 3D Geometry (Equipment + Human + Vectors)
    const primitives = [];
    const p = engine.params;
    const pose = this._computePose(engine);

    if (p.discipline === 'ski') {
      this._buildSkis(primitives, engine, pose);
    } else {
      this._buildSnowboard(primitives, engine, pose);
    }

    this._buildHuman(primitives, engine, pose);

    if (this.showVectors) {
      this._buildForceVectors(primitives, engine, pose);
    }

    // 4. Painter's Sort (furthest depth first) & Draw
    const projected = primitives.map((prim) => {
      if (prim.type === 'poly') {
        const pts = prim.points.map((pt) => this._project(pt, w, h));
        const depth = pts.reduce((acc, q) => acc + q.depth, 0) / pts.length;
        return { ...prim, pts, depth };
      } else if (prim.type === 'capsule') {
        const a = this._project(prim.a, w, h);
        const b = this._project(prim.b, w, h);
        return { ...prim, a2: a, b2: b, depth: (a.depth + b.depth) * 0.5 + (prim.bias || 0) };
      } else if (prim.type === 'sphere') {
        const c = this._project(prim.c, w, h);
        return { ...prim, c2: c, depth: c.depth + (prim.bias || 0) };
      } else if (prim.type === 'arrow') {
        const a = this._project(prim.a, w, h);
        const b = this._project(prim.b, w, h);
        return { ...prim, a2: a, b2: b, depth: (a.depth + b.depth) * 0.5 - 0.15 };
      }
      return prim;
    });

    projected.sort((a, b) => b.depth - a.depth);

    for (const item of projected) {
      if (item.type === 'poly') {
        ctx.beginPath();
        item.pts.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        });
        ctx.closePath();
        if (item.fill) {
          ctx.fillStyle = item.fill;
          ctx.fill();
        }
        if (item.stroke) {
          ctx.strokeStyle = item.stroke;
          ctx.lineWidth = item.lineWidth || 1.2;
          ctx.stroke();
        }
      } else if (item.type === 'capsule') {
        const radiusPx = Math.max(1.5, item.radius * ((item.a2.scale + item.b2.scale) * 0.5));
        ctx.lineCap = 'round';
        // Subtle dark outline for depth readability
        if (item.outline) {
          ctx.beginPath();
          ctx.moveTo(item.a2.sx, item.a2.sy);
          ctx.lineTo(item.b2.sx, item.b2.sy);
          ctx.strokeStyle = item.outline;
          ctx.lineWidth = radiusPx * 2 + 2;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(item.a2.sx, item.a2.sy);
        ctx.lineTo(item.b2.sx, item.b2.sy);
        ctx.strokeStyle = item.color;
        ctx.lineWidth = radiusPx * 2;
        ctx.stroke();
      } else if (item.type === 'sphere') {
        const r = Math.max(2, item.radius * item.c2.scale);
        ctx.beginPath();
        ctx.arc(item.c2.sx, item.c2.sy, r, 0, Math.PI * 2);
        ctx.fillStyle = item.color;
        ctx.fill();
        if (item.stroke) {
          ctx.strokeStyle = item.stroke;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      } else if (item.type === 'arrow') {
        this._drawArrow2D(ctx, item.a2, item.b2, item.color, item.label);
      }
    }

    // 5. Snow Spray Particles in 3D view
    this._drawSpray(ctx, w, h, engine);

    // 6. On-canvas HUD badges (Active Edge + Slope Grade)
    this._drawOverlayHUD(ctx, w, h, engine);

    ctx.restore();
  }

  _drawMountains(ctx, w, h) {
    const horizon = h * 0.45;
    ctx.save();
    ctx.fillStyle = 'rgba(203, 226, 245, 0.14)';
    ctx.beginPath();
    ctx.moveTo(0, horizon + 40);
    ctx.lineTo(w * 0.14, horizon - 55);
    ctx.lineTo(w * 0.28, horizon + 5);
    ctx.lineTo(w * 0.47, horizon - 82);
    ctx.lineTo(w * 0.65, horizon - 10);
    ctx.lineTo(w * 0.83, horizon - 64);
    ctx.lineTo(w, horizon + 12);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawSnowGround(ctx, w, h, engine) {
    // Draw a 3D snow patch grid centered around the rider
    const halfW = 3.8;
    const zMin = -3.6;
    const zMax = 4.2;

    const corners = [
      this._project(vec3(-halfW, 0, zMin), w, h),
      this._project(vec3(halfW, 0, zMin), w, h),
      this._project(vec3(halfW, 0, zMax), w, h),
      this._project(vec3(-halfW, 0, zMax), w, h),
    ];

    const snowGrad = ctx.createLinearGradient(0, h * 0.35, 0, h);
    snowGrad.addColorStop(0, '#c6dff2');
    snowGrad.addColorStop(0.5, '#e8f3fc');
    snowGrad.addColorStop(1, '#f7fbff');

    ctx.beginPath();
    ctx.moveTo(corners[0].sx, corners[0].sy);
    corners.slice(1).forEach((c) => ctx.lineTo(c.sx, c.sy));
    ctx.closePath();
    ctx.fillStyle = snowGrad;
    ctx.fill();

    // Moving snow corduroy / speed lines along Z
    ctx.save();
    ctx.strokeStyle = 'rgba(120, 165, 205, 0.26)';
    ctx.lineWidth = 1;

    // Lateral lines scrolling backward (-Z) to convey speed
    const stepZ = 0.75;
    for (let z = zMin; z <= zMax; z += stepZ) {
      const zMoved = z - this.scrollOffset * stepZ;
      if (zMoved < zMin || zMoved > zMax) continue;
      const a = this._project(vec3(-halfW, 0.002, zMoved), w, h);
      const b = this._project(vec3(halfW, 0.002, zMoved), w, h);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }

    // Longitudinal lines
    for (let x = -3.0; x <= 3.0; x += 0.75) {
      const a = this._project(vec3(x, 0.002, zMin), w, h);
      const b = this._project(vec3(x, 0.002, zMax), w, h);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }

    // Subtle ground shadow under rider
    const shadowCenter = this._project(vec3(engine.params.edgeAngle * 0.004, 0.005, 0), w, h);
    ctx.fillStyle = 'rgba(20, 45, 75, 0.18)';
    ctx.beginPath();
    ctx.ellipse(shadowCenter.sx, shadowCenter.sy, 48, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Carved/Skidded snow tracks immediately behind the skis/board
    const p = engine.params;
    const trackColor = engine.catchEdgeRisk > 0.45
      ? 'rgba(239, 68, 68, 0.5)'
      : engine.carveQuality > 0.55
        ? 'rgba(14, 165, 233, 0.55)'
        : 'rgba(148, 163, 184, 0.42)';
    const trackWidth = engine.carveQuality > 0.55 ? 2.5 : 4 + engine.skidRatio * 10;

    ctx.strokeStyle = trackColor;
    ctx.lineWidth = trackWidth;
    ctx.lineCap = 'round';
    const driftShift = Math.sin(engine.velocityAngle - engine.heading) * 1.4;

    if (p.discipline === 'ski') {
      [-0.22, 0.22].forEach((offsetX) => {
        const start = this._project(vec3(offsetX, 0.008, -0.3), w, h);
        const end = this._project(vec3(offsetX - driftShift, 0.008, -3.2), w, h);
        ctx.beginPath();
        ctx.moveTo(start.sx, start.sy);
        ctx.lineTo(end.sx, end.sy);
        ctx.stroke();
      });
    } else {
      const start = this._project(vec3(0, 0.008, -0.4), w, h);
      const end = this._project(vec3(-driftShift, 0.008, -3.2), w, h);
      ctx.beginPath();
      ctx.moveTo(start.sx, start.sy);
      ctx.lineTo(end.sx, end.sy);
      ctx.stroke();
    }

    ctx.restore();
  }

  _computePose(engine) {
    const p = engine.params;
    const edgeRad = p.edgeAngle * DEG2RAD;
    const absEdge = Math.abs(p.edgeAngle);
    const kneeFlex = p.kneeFlex; // 0..1

    // Leg crouch height
    const crouchDrop = kneeFlex * 0.34;
    const hipY = 1.02 - crouchDrop;
    const kneeY = 0.52 - crouchDrop * 0.48;

    if (p.discipline === 'ski') {
      const stanceHalf = 0.21 + (p.wedgeAngle / 35) * 0.14;
      const footL = vec3(-stanceHalf, 0.06, 0);
      const footR = vec3(stanceHalf, 0.06, 0);

      // Knees bend forward (with foreAft + kneeFlex) and incline sideways (with edgeAngle)
      const kneeForward = 0.10 + kneeFlex * 0.16 + p.foreAft * 0.13;
      const kneeLeanX = Math.sin(edgeRad) * 0.36;

      const kneeL = vec3(footL.x + kneeLeanX, kneeY, kneeForward);
      const kneeR = vec3(footR.x + kneeLeanX, kneeY, kneeForward);

      // Pelvis / Hips shift laterally with edgeAngle + weightShift
      const hipLeanX = Math.sin(edgeRad) * 0.56 + p.weightShift * 0.14;
      const hipZ = -0.05 + p.foreAft * 0.18;
      const pelvis = vec3(hipLeanX, hipY, hipZ);

      // Hip Angulation: keeps upper body MORE upright over the outside ski while legs lean in
      const torsoLeanX = hipLeanX + Math.sin(edgeRad) * 0.30 - p.angulation * 0.34;
      const torsoLeanZ = hipZ + 0.10 + p.foreAft * 0.24 + kneeFlex * 0.08;
      const shoulderCenter = vec3(torsoLeanX, hipY + 0.54 - Math.abs(p.foreAft) * 0.05, torsoLeanZ);

      // Shoulder width rotated by torsoRotation
      const rotYaw = p.torsoRotation * 0.62;
      const halfShoulder = 0.22;
      const shOffsetL = rotY(vec3(-halfShoulder, 0, 0), rotYaw);
      const shOffsetR = rotY(vec3(halfShoulder, 0, 0), rotYaw);

      const shoulderL = add(shoulderCenter, shOffsetL);
      const shoulderR = add(shoulderCenter, shOffsetR);

      // Head looks slightly into turn
      const head = vec3(shoulderCenter.x * 0.96, shoulderCenter.y + 0.22, shoulderCenter.z + 0.05);

      // Arms forward holding ski poles
      const elbowL = add(shoulderL, rotY(vec3(-0.14, -0.22, 0.18), rotYaw));
      const elbowR = add(shoulderR, rotY(vec3(0.14, -0.22, 0.18), rotYaw));
      const handL = add(elbowL, rotY(vec3(-0.06, -0.06, 0.26), rotYaw));
      const handR = add(elbowR, rotY(vec3(0.06, -0.06, 0.26), rotYaw));

      // Ski pole tips angled back
      const poleTipL = add(handL, vec3(-0.12, -0.78, -0.35));
      const poleTipR = add(handR, vec3(0.12, -0.78, -0.35));

      const com = vec3(
        (pelvis.x * 0.6 + shoulderCenter.x * 0.4),
        (pelvis.y * 0.65 + shoulderCenter.y * 0.35),
        (pelvis.z * 0.6 + shoulderCenter.z * 0.4)
      );

      return {
        footL, footR, kneeL, kneeR, pelvis, shoulderCenter,
        shoulderL, shoulderR, head, elbowL, elbowR, handL, handR,
        poleTipL, poleTipR, com, stanceHalf,
      };
    } else {
      // SNOWBOARD POSE
      // Board runs along Z axis (+Z = nose, -Z = tail).
      // Regular: left foot in front (+Z), right foot in back (-Z), chest faces +X (Right).
      // Goofy: right foot in front (+Z), left foot in back (-Z), chest faces -X (Left).
      const isRegular = p.stance === 'regular';
      const facingSign = isRegular ? 1 : -1;

      const frontFoot = vec3(0, 0.06, 0.28);
      const backFoot = vec3(0, 0.06, -0.28);
      const footL = isRegular ? frontFoot : backFoot;
      const footR = isRegular ? backFoot : frontFoot;

      // Board tilt lifts one side and lowers the other
      const edgeLeanX = Math.sin(edgeRad) * 0.46;
      const foreShiftZ = p.foreAft * 0.24;

      // Knees bend slightly outward toward chest side (facingSign) + edgeLeanX
      const kneeBendX = facingSign * (0.08 + kneeFlex * 0.14) + edgeLeanX * 0.65;
      const kneeL = vec3(footL.x + kneeBendX, kneeY, footL.z + foreShiftZ * 0.5);
      const kneeR = vec3(footR.x + kneeBendX, kneeY, footR.z + foreShiftZ * 0.5);

      // Pelvis centered between feet, shifted by edgeLeanX & foreAft & weightShift
      const hipX = edgeLeanX * 1.15 + p.weightShift * 0.16 - facingSign * kneeFlex * 0.05;
      const pelvis = vec3(hipX, hipY, foreShiftZ);

      // Upper body angulation & alignment along board
      const upperX = hipX + Math.sin(edgeRad) * 0.28 - p.angulation * 0.30;
      const shoulderCenter = vec3(upperX, hipY + 0.54, foreShiftZ * 1.15);

      // On snowboard, shoulders naturally align along Z axis (0.24 forward / -0.24 back), rotated by torsoRotation
      const baseYaw = isRegular ? Math.PI / 2 : -Math.PI / 2;
      const rotYaw = baseYaw + p.torsoRotation * 0.72;
      const halfShoulder = 0.23;

      const shoulderL = add(shoulderCenter, rotY(vec3(-halfShoulder, 0, 0), rotYaw));
      const shoulderR = add(shoulderCenter, rotY(vec3(halfShoulder, 0, 0), rotYaw));

      // Head looks toward nose (+Z)
      const head = vec3(shoulderCenter.x, shoulderCenter.y + 0.22, shoulderCenter.z + 0.06);

      // Arms extended along nose & tail for snowboard balance
      const elbowL = add(shoulderL, rotY(vec3(-0.24, -0.14, 0.08), rotYaw));
      const elbowR = add(shoulderR, rotY(vec3(0.24, -0.14, 0.08), rotYaw));
      const handL = add(elbowL, rotY(vec3(-0.22, -0.06, 0.08), rotYaw));
      const handR = add(elbowR, rotY(vec3(0.22, -0.06, 0.08), rotYaw));

      const com = vec3(
        (pelvis.x * 0.6 + shoulderCenter.x * 0.4),
        (pelvis.y * 0.65 + shoulderCenter.y * 0.35),
        (pelvis.z * 0.6 + shoulderCenter.z * 0.4)
      );

      return {
        footL, footR, kneeL, kneeR, pelvis, shoulderCenter,
        shoulderL, shoulderR, head, elbowL, elbowR, handL, handR,
        com, isRegular, facingSign,
      };
    }
  }

  _buildSkis(primitives, engine, pose) {
    const p = engine.params;
    const edgeRad = p.edgeAngle * DEG2RAD;
    const wedgeRad = (p.wedgeAngle * 0.5) * DEG2RAD;

    const skiSpecs = [
      { center: pose.footL, side: -1, yaw: wedgeRad },  // left ski toes in (+yaw)
      { center: pose.footR, side: 1, yaw: -wedgeRad },  // right ski toes in (-yaw)
    ];

    const edgeGlowColor = engine.catchEdgeRisk > 0.45
      ? '#ef4444'
      : engine.carveQuality > 0.55
        ? '#0ea5e9'
        : '#f59e0b';

    for (const s of skiSpecs) {
      // For wedge (snowplow), inside edges press down slightly
      const localEdge = p.wedgeAngle > 6
        ? -s.side * (p.wedgeAngle * 0.55) * DEG2RAD + edgeRad * 0.5
        : edgeRad;

      const halfW = 0.055;
      const halfL = 0.82;
      const ptsLocal = [
        vec3(-halfW, 0, -halfL),
        vec3(halfW, 0, -halfL),
        vec3(halfW * 1.15, 0, halfL * 0.85),
        vec3(0, 0.07, halfL + 0.10), // upturned ski tip
        vec3(-halfW * 1.15, 0, halfL * 0.85),
      ];

      const ptsWorld = ptsLocal.map((pt) => {
        let q = rotZ(pt, -localEdge); // roll onto edge
        q = rotY(q, s.yaw);
        return add(q, vec3(s.center.x, 0.035, s.center.z));
      });

      primitives.push({
        type: 'poly',
        points: ptsWorld,
        fill: s.side < 0 ? '#1e3a8a' : '#1d4ed8',
        stroke: Math.abs(localEdge) > 0.14 ? edgeGlowColor : '#94a3b8',
        lineWidth: Math.abs(localEdge) > 0.14 ? 2.4 : 1.2,
      });

      // Binding plate
      const bindLocal = [
        vec3(-0.045, 0.02, -0.15),
        vec3(0.045, 0.02, -0.15),
        vec3(0.045, 0.02, 0.15),
        vec3(-0.045, 0.02, 0.15),
      ].map((pt) => add(rotY(rotZ(pt, -localEdge), s.yaw), vec3(s.center.x, 0.035, s.center.z)));

      primitives.push({
        type: 'poly',
        points: bindLocal,
        fill: '#0f172a',
        stroke: '#38bdf8',
        lineWidth: 1,
      });
    }
  }

  _buildSnowboard(primitives, engine, pose) {
    const p = engine.params;
    const edgeRad = p.edgeAngle * DEG2RAD;
    const halfW = 0.155;
    const waistW = 0.132;
    const halfL = 0.78;

    const edgeGlowColor = engine.catchEdgeRisk > 0.45
      ? '#ef4444'
      : engine.carveQuality > 0.55
        ? '#0ea5e9'
        : '#f59e0b';

    const ptsLocal = [
      vec3(0, 0.075, -halfL - 0.10),        // tail tip upturned
      vec3(halfW, 0.01, -halfL * 0.78),
      vec3(waistW, 0, 0),                   // sidecut waist
      vec3(halfW, 0.01, halfL * 0.78),
      vec3(0, 0.085, halfL + 0.12),         // nose tip upturned
      vec3(-halfW, 0.01, halfL * 0.78),
      vec3(-waistW, 0, 0),
      vec3(-halfW, 0.01, -halfL * 0.78),
    ];

    const ptsWorld = ptsLocal.map((pt) => {
      const q = rotZ(pt, -edgeRad);
      return add(q, vec3(0, 0.04 + Math.abs(Math.sin(edgeRad)) * halfW * 0.65, 0));
    });

    primitives.push({
      type: 'poly',
      points: ptsWorld,
      fill: '#0f172a',
      stroke: Math.abs(p.edgeAngle) > 8 ? edgeGlowColor : '#38bdf8',
      lineWidth: Math.abs(p.edgeAngle) > 8 ? 2.8 : 1.5,
    });

    // Graphic accent stripe on board nose so learner clearly sees front vs tail
    const stripeLocal = [
      vec3(-0.07, 0.012, 0.25),
      vec3(0.07, 0.012, 0.25),
      vec3(0.05, 0.035, 0.70),
      vec3(-0.05, 0.035, 0.70),
    ].map((pt) => add(rotZ(pt, -edgeRad), vec3(0, 0.04 + Math.abs(Math.sin(edgeRad)) * halfW * 0.65, 0)));

    primitives.push({
      type: 'poly',
      points: stripeLocal,
      fill: '#f97316',
      stroke: null,
    });
  }

  _buildHuman(primitives, engine, pose) {
    const p = engine.params;
    const pantsColor = '#1e293b';
    const jacketColor = p.discipline === 'ski' ? '#e11d48' : '#0284c7';
    const jacketAccent = p.discipline === 'ski' ? '#fb7185' : '#38bdf8';
    const bootColor = '#0f172a';

    // Boots
    primitives.push({ type: 'capsule', a: pose.footL, b: add(pose.footL, vec3(0, 0.14, 0.05)), radius: 0.055, color: bootColor, outline: '#475569' });
    primitives.push({ type: 'capsule', a: pose.footR, b: add(pose.footR, vec3(0, 0.14, 0.05)), radius: 0.055, color: bootColor, outline: '#475569' });

    // Shins
    primitives.push({ type: 'capsule', a: add(pose.footL, vec3(0, 0.08, 0)), b: pose.kneeL, radius: 0.058, color: pantsColor, outline: '#0f172a' });
    primitives.push({ type: 'capsule', a: add(pose.footR, vec3(0, 0.08, 0)), b: pose.kneeR, radius: 0.058, color: pantsColor, outline: '#0f172a' });

    // Thighs
    const hipL = add(pose.pelvis, vec3(p.discipline === 'ski' ? -0.10 : 0, 0, p.discipline === 'ski' ? 0 : (pose.isRegular ? 0.10 : -0.10)));
    const hipR = add(pose.pelvis, vec3(p.discipline === 'ski' ? 0.10 : 0, 0, p.discipline === 'ski' ? 0 : (pose.isRegular ? -0.10 : 0.10)));
    primitives.push({ type: 'capsule', a: pose.kneeL, b: hipL, radius: 0.072, color: pantsColor, outline: '#0f172a' });
    primitives.push({ type: 'capsule', a: pose.kneeR, b: hipR, radius: 0.072, color: pantsColor, outline: '#0f172a' });

    // Knee joint indicators (helps learners see knee flexion clearly)
    primitives.push({ type: 'sphere', c: pose.kneeL, radius: 0.052, color: '#38bdf8', stroke: '#0f172a' });
    primitives.push({ type: 'sphere', c: pose.kneeR, radius: 0.052, color: '#38bdf8', stroke: '#0f172a' });

    // Pelvis / Hips
    primitives.push({ type: 'capsule', a: hipL, b: hipR, radius: 0.088, color: '#334155', outline: '#0f172a' });

    // Torso (Jacket)
    primitives.push({
      type: 'poly',
      points: [hipL, hipR, pose.shoulderR, pose.shoulderL],
      fill: jacketColor,
      stroke: jacketAccent,
      lineWidth: 1.5,
    });
    // Spine volume capsule
    primitives.push({ type: 'capsule', a: pose.pelvis, b: pose.shoulderCenter, radius: 0.115, color: jacketColor, outline: '#0f172a' });

    // Shoulders bar
    primitives.push({ type: 'capsule', a: pose.shoulderL, b: pose.shoulderR, radius: 0.075, color: jacketColor, outline: '#0f172a' });

    // Arms
    primitives.push({ type: 'capsule', a: pose.shoulderL, b: pose.elbowL, radius: 0.052, color: jacketColor, outline: '#0f172a' });
    primitives.push({ type: 'capsule', a: pose.elbowL, b: pose.handL, radius: 0.044, color: jacketAccent, outline: '#0f172a' });
    primitives.push({ type: 'capsule', a: pose.shoulderR, b: pose.elbowR, radius: 0.052, color: jacketColor, outline: '#0f172a' });
    primitives.push({ type: 'capsule', a: pose.elbowR, b: pose.handR, radius: 0.044, color: jacketAccent, outline: '#0f172a' });

    // Gloves
    primitives.push({ type: 'sphere', c: pose.handL, radius: 0.048, color: '#0f172a', stroke: '#94a3b8' });
    primitives.push({ type: 'sphere', c: pose.handR, radius: 0.048, color: '#0f172a', stroke: '#94a3b8' });

    // Ski poles (Ski mode only)
    if (p.discipline === 'ski') {
      primitives.push({ type: 'capsule', a: pose.handL, b: pose.poleTipL, radius: 0.012, color: '#cbd5e1' });
      primitives.push({ type: 'capsule', a: pose.handR, b: pose.poleTipR, radius: 0.012, color: '#cbd5e1' });
    }

    // Head (Helmet + Goggles)
    primitives.push({ type: 'sphere', c: pose.head, radius: 0.125, color: '#f8fafc', stroke: '#0f172a' });
    const gogglePos = add(pose.head, vec3(0, 0.01, 0.095));
    primitives.push({ type: 'sphere', c: gogglePos, radius: 0.068, color: '#f97316', stroke: '#0f172a', bias: -0.05 });
  }

  _buildForceVectors(primitives, engine, pose) {
    const p = engine.params;
    // 1. Center of Mass (CoM) glowing orb + plumb line to snow
    primitives.push({ type: 'sphere', c: pose.com, radius: 0.065, color: '#facc15', stroke: '#713f12', bias: -0.2 });

    const comGround = vec3(pose.com.x, 0.02, pose.com.z);
    primitives.push({
      type: 'arrow',
      a: pose.com,
      b: comGround,
      color: '#eab308',
      label: 'Trọng tâm (CoM)',
    });

    // 2. Edge Carving / Centripetal Force Vector
    if (Math.abs(p.edgeAngle) > 8) {
      const dir = Math.sign(p.edgeAngle);
      const mag = Math.min(0.95, 0.25 + engine.edgeGrip * 0.7);
      primitives.push({
        type: 'arrow',
        a: vec3(0, 0.06, 0),
        b: vec3(dir * mag, 0.06, 0),
        color: engine.carveQuality > 0.55 ? '#0ea5e9' : '#f97316',
        label: engine.carveQuality > 0.55 ? 'Lực cắt cạnh' : 'Lực rẽ',
      });
    }
  }

  _drawArrow2D(ctx, a, b, color, label) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();

    const angle = Math.atan2(b.sy - a.sy, b.sx - a.sx);
    const headLen = 9;
    ctx.beginPath();
    ctx.moveTo(b.sx, b.sy);
    ctx.lineTo(b.sx - headLen * Math.cos(angle - 0.45), b.sy - headLen * Math.sin(angle - 0.45));
    ctx.lineTo(b.sx - headLen * Math.cos(angle + 0.45), b.sy - headLen * Math.sin(angle + 0.45));
    ctx.closePath();
    ctx.fill();

    if (label) {
      ctx.font = '600 11px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(label, b.sx + 7, b.sy + 4);
      ctx.fillStyle = color;
      ctx.fillText(label, b.sx + 6, b.sy + 3);
    }
    ctx.restore();
  }

  _drawSpray(ctx, w, h, engine) {
    if (engine.snowParticles.length === 0) return;
    ctx.save();
    for (const pt of engine.snowParticles) {
      // Transform particle relative to rider
      const relX = (pt.x - engine.x) * 0.45;
      const relZ = (pt.y - engine.y) * 0.45 - 0.4;
      const proj = this._project(vec3(relX, pt.z * 0.55, relZ), w, h);
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0, pt.life * 0.78)})`;
      ctx.beginPath();
      ctx.arc(proj.sx, proj.sy, pt.size * Math.max(0.4, pt.life), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawOverlayHUD(ctx, w, h, engine) {
    ctx.save();
    // Top-left active edge pill
    const badgeText = engine.activeEdgeLabel;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    const tw = ctx.measureText(badgeText).width;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    this._roundRect(ctx, 12, 12, tw + 24, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(badgeText, 24, 30);

    // Bottom-left hint
    ctx.font = '500 11px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.fillText('Kéo chuột để xoay mô hình 3D 360°', 14, h - 12);
    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
