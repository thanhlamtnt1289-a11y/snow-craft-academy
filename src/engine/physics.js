/**
 * ALPINE LAB 3D — Physics & Biomechanics Engine
 * Educational physics model connecting body posture, edge angle,
 * snow surface conditions, turn phases, and resulting sliding trajectory.
 *
 * Assumptions & Limitations:
 * - Uses simplified rigid-body planar slope dynamics with parametric sidecut
 *   carving radius and drift-angle skidding friction.
 * - Speed, G-force, and edge pressure are simulated educational estimates,
 *   not lab-calibrated sensor measurements.
 */

import { getSnowSurface } from './terrainEngine.js';
import { muscleLoad } from './muscleLoad.js';

export { muscleLoad };

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const GRAVITY = 9.81;

export const PHYSICS_ASSUMPTIONS = [
  'Mô hình vật lý phẳng trên mặt dốc đều với hệ số ma sát và độ bám ước lượng theo 5 loại mặt tuyết.',
  'Bán kính cua ước tính theo hình học sidecut ván kết hợp góc nghiêng cạnh (Edge Angle) và áp lực trước/sau.',
  'Các chỉ số Tốc độ, Lực ly tâm (G) và Độ bám cạnh là giá trị mô phỏng phục vụ học tập — không thay thế huấn luyện viên thực tế.',
];

export const TURN_PHASES = {
  transition: { id: 'transition', name: 'Transition (Chuyển cạnh)', color: '#94a3b8' },
  initiation: { id: 'initiation', name: 'Initiation (Khởi tạo cua)', color: '#38bdf8' },
  engagement: { id: 'engagement', name: 'Edge Engagement (Ăn cạnh)', color: '#10b981' },
  apex: { id: 'apex', name: 'Apex (Đỉnh cua · Lực lớn nhất)', color: '#E66B3D' },
  completion: { id: 'completion', name: 'Completion (Hoàn thành cua)', color: '#a78bfa' },
};

export function createInitialParams(discipline = 'ski') {
  return {
    discipline,             // 'ski' | 'snowboard'
    stance: 'regular',      // 'regular' | 'goofy'
    snowSurface: 'groomed', // 'groomed' | 'powder' | 'hardpack' | 'ice' | 'wet'
    slopeAngle: 18,         // degrees: 12..38
    foreAft: 0.25,          // -1 (backseat) to +1 (nose pressure)
    edgeAngle: 0,           // -65 to +65 deg
    weightShift: 0,         // -1 (left) to +1 (right)
    angulation: 0,          // -1 to +1
    kneeFlex: 0.55,         // 0 (stiff) to 1 (deep flex)
    torsoRotation: 0,       // -1 to +1
    wedgeAngle: 0,          // 0 to 35 deg (ski snowplow)
    aFrame: 0,              // 0 to 1 (ski A-frame knee collapse error)
  };
}

export class SnowPhysicsEngine {
  constructor() {
    this.params = createInitialParams('ski');
    this.reset();
  }

  reset() {
    this.x = 0;
    this.y = 0;
    this.heading = 0;
    this.velocityAngle = 0;
    this.driftAngleDeg = 0;
    this.speed = 4.5;
    this.turnRadius = Infinity;
    this.angularVelocity = 0;
    this.edgeGrip = 0.5;
    this.edgePressureRel = 0.5;
    this.skidRatio = 0.1;
    this.carveQuality = 0.0;
    this.catchEdgeRisk = 0.0;
    this.backseatRisk = 0.0;
    this.gForce = 1.0;
    this.turnPhase = TURN_PHASES.transition;
    this.activeEdgeLabel = 'Đế phẳng (Flat Base)';
    this.prevAbsEdge = 0;
    this.trail = [];
    this.snowParticles = [];
    this.time = 0;
    this.trailTimer = 0;
  }

  setParams(partial) {
    Object.assign(this.params, partial);
  }

  getSnapshot() {
    return {
      time: this.time,
      x: this.x,
      y: this.y,
      heading: this.heading,
      velocityAngle: this.velocityAngle,
      driftAngleDeg: this.driftAngleDeg,
      speed: this.speed,
      turnRadius: this.turnRadius,
      angularVelocity: this.angularVelocity,
      edgeGrip: this.edgeGrip,
      edgePressureRel: this.edgePressureRel,
      skidRatio: this.skidRatio,
      carveQuality: this.carveQuality,
      catchEdgeRisk: this.catchEdgeRisk,
      backseatRisk: this.backseatRisk,
      gForce: this.gForce,
      turnPhase: this.turnPhase,
      activeEdgeLabel: this.activeEdgeLabel,
      params: { ...this.params },
      muscles: muscleLoad(this.params, {
        gForce: this.gForce,
        edgeGrip: this.edgeGrip,
        edgePressureRel: this.edgePressureRel,
        skidRatio: this.skidRatio,
        carveQuality: this.carveQuality,
      }),
      trailLength: this.trail.length,
    };
  }

  applySnapshot(snap) {
    this.time = snap.time;
    this.x = snap.x;
    this.y = snap.y;
    this.heading = snap.heading;
    this.velocityAngle = snap.velocityAngle;
    this.driftAngleDeg = snap.driftAngleDeg;
    this.speed = snap.speed;
    this.turnRadius = snap.turnRadius;
    this.angularVelocity = snap.angularVelocity;
    this.edgeGrip = snap.edgeGrip;
    this.edgePressureRel = snap.edgePressureRel;
    this.skidRatio = snap.skidRatio;
    this.carveQuality = snap.carveQuality;
    this.catchEdgeRisk = snap.catchEdgeRisk;
    this.backseatRisk = snap.backseatRisk;
    this.gForce = snap.gForce;
    this.turnPhase = snap.turnPhase;
    this.activeEdgeLabel = snap.activeEdgeLabel;
    this.params = { ...snap.params };
  }

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.time += clampedDt;

    const p = this.params;
    const surface = getSnowSurface(p.snowSurface);
    const slopeRad = p.slopeAngle * DEG2RAD;
    const absEdge = Math.abs(p.edgeAngle);
    const edgeSign = Math.sign(p.edgeAngle);

    // 1. Biomechanical quality factors
    // Powder prefers slightly more centered/slightly back balance; groomed/ice prefer +0.25..+0.45
    const idealForeAft = p.snowSurface === 'powder' ? 0.05 : 0.32;
    const foreAftDiff = p.foreAft - idealForeAft;
    const foreAftFactor = p.foreAft >= -0.1
      ? Math.max(0.55, 1.0 - Math.max(0, foreAftDiff - 0.3) * 0.45)
      : Math.max(0.22, 1.0 + p.foreAft * 0.85);

    this.backseatRisk = p.foreAft < -0.22 ? Math.min(1, (-p.foreAft - 0.22) / 0.65) : 0;

    // Knee flexion factor
    const kneeFactor = Math.max(0.35, 1.0 - Math.abs(p.kneeFlex - 0.58) * 0.65);

    // A-frame penalty (Ski only: inside knee collapses, outside ski loses edge angle)
    const aFramePenalty = p.discipline === 'ski' ? (1.0 - (p.aFrame || 0) * 0.45) : 1.0;

    // Hip angulation alignment
    const angulationSupport = absEdge > 8
      ? Math.max(0.4, 1.0 - Math.abs(p.angulation - edgeSign * Math.min(1, absEdge / 50)) * 0.45)
      : 1.0;

    // Weight distribution alignment
    let weightSupport = 1.0;
    if (p.discipline === 'ski') {
      if (absEdge > 6 || p.wedgeAngle > 5) {
        const idealOutsideWeight = -edgeSign * Math.min(1, (absEdge + p.wedgeAngle) / 45);
        const alignment = 1.0 - Math.abs(p.weightShift - idealOutsideWeight) * 0.38;
        weightSupport = Math.max(0.42, Math.min(1.15, alignment));
      }
    } else {
      if (absEdge > 6) {
        const idealWeight = edgeSign * Math.min(1, absEdge / 50);
        const alignment = 1.0 - Math.abs(p.weightShift - idealWeight) * 0.35;
        weightSupport = Math.max(0.42, Math.min(1.15, alignment));
      }
    }

    // 2. Active Edge Label
    if (p.discipline === 'ski') {
      if (p.wedgeAngle > 8) {
        this.activeEdgeLabel = `Cạnh trong chữ V (${Math.round(p.wedgeAngle)}°)`;
      } else if (absEdge < 5) {
        this.activeEdgeLabel = 'Đế phẳng (Flat Base)';
      } else if (edgeSign > 0) {
        this.activeEdgeLabel = `Cạnh phải (${Math.round(absEdge)}°) · Trụ chân trái`;
      } else {
        this.activeEdgeLabel = `Cạnh trái (${Math.round(absEdge)}°) · Trụ chân phải`;
      }
    } else {
      if (absEdge < 5) {
        this.activeEdgeLabel = 'Đế phẳng (Flat Base)';
      } else {
        const isToeside = (p.stance === 'regular' && edgeSign > 0) || (p.stance === 'goofy' && edgeSign < 0);
        this.activeEdgeLabel = isToeside
          ? `Toeside · Cạnh mũi chân (${Math.round(absEdge)}°)`
          : `Heelside · Cạnh gót chân (${Math.round(absEdge)}°)`;
      }
    }

    // 3. Edge Grip, Relative Edge Pressure & Carve Quality
    const rawGrip = Math.sin(absEdge * DEG2RAD) * 1.18 * surface.gripMod;
    this.edgeGrip = Math.max(
      0.04,
      Math.min(1.0, rawGrip * foreAftFactor * kneeFactor * angulationSupport * weightSupport * aFramePenalty)
    );

    const wedgePenalty = p.discipline === 'ski' ? Math.max(0, 1 - p.wedgeAngle / 14) : 1.0;
    const rawCarve = absEdge > 14
      ? Math.min(1, (absEdge - 12) / 36) * foreAftFactor * kneeFactor * angulationSupport * weightSupport * aFramePenalty * wedgePenalty * surface.carveBonus
      : 0;
    this.carveQuality = Math.max(0, Math.min(1, rawCarve));

    // 4. Turn Dynamics
    let turnCommand = 0;
    if (p.discipline === 'ski' && p.wedgeAngle > 6) {
      const wedgeFactor = Math.min(1, p.wedgeAngle / 25);
      turnCommand = (-p.weightShift * 0.95 + edgeSign * (absEdge / 55) * 0.55 + p.torsoRotation * 0.25) * wedgeFactor;
      const targetAngVel = turnCommand * Math.min(1.4, 0.35 + this.speed * 0.11);
      this.angularVelocity += (targetAngVel - this.angularVelocity) * Math.min(1, clampedDt * 6);
    } else {
      const sidecutRadius = p.discipline === 'ski' ? 14.0 : 8.2;
      if (absEdge > 3) {
        const effEdgeRad = Math.min(68, absEdge) * DEG2RAD;
        const baseRadius = (sidecutRadius * Math.cos(effEdgeRad)) / Math.max(0.12, Math.sin(effEdgeRad));
        const radiusMod = 1.0 / (0.65 + 0.55 * foreAftFactor * weightSupport * aFramePenalty);
        const effectiveRadius = Math.max(3.5, Math.min(85, baseRadius * radiusMod));
        const carveAngVel = edgeSign * (this.speed / effectiveRadius);
        const pivotAngVel = p.torsoRotation * (1.0 - this.carveQuality * 0.7) * 0.75;
        this.angularVelocity = carveAngVel * (0.42 + 0.58 * this.edgeGrip) + pivotAngVel;
      } else {
        this.angularVelocity = p.torsoRotation * 0.55;
      }
    }

    // Update heading
    this.heading += this.angularVelocity * clampedDt;
    const maxHeading = 102 * DEG2RAD;
    if (this.heading > maxHeading) {
      this.heading = maxHeading;
      this.angularVelocity = Math.min(0, this.angularVelocity);
    } else if (this.heading < -maxHeading) {
      this.heading = -maxHeading;
      this.angularVelocity = Math.max(0, this.angularVelocity);
    }

    // 5. Drift / Skid Angle
    const gripLockRate = (1.2 + this.edgeGrip * 9.5 + this.carveQuality * 6.0) * surface.gripMod;
    const headingDiff = this.heading - this.velocityAngle;
    this.velocityAngle += headingDiff * Math.min(1, gripLockRate * clampedDt);

    const slipToFallLine = (1.0 - this.edgeGrip) * Math.sin(slopeRad) * Math.sin(this.velocityAngle) * (1.5 / surface.gripMod);
    this.velocityAngle -= slipToFallLine * clampedDt;

    const driftRad = this.heading - this.velocityAngle;
    this.driftAngleDeg = driftRad * RAD2DEG;
    const absDrift = Math.abs(driftRad);
    const wedgeSkid = p.discipline === 'ski' ? (p.wedgeAngle / 35) * 0.75 : 0;
    this.skidRatio = Math.max(0, Math.min(1, (absDrift / (30 * DEG2RAD)) * (1.12 - this.carveQuality * 0.5) + wedgeSkid));

    // 6. Catching an Edge Risk
    const signedDrift = this.velocityAngle - this.heading;
    let catchRisk = 0;
    if (p.discipline === 'snowboard' && this.speed > 2.8) {
      const isDownhillEdge = Math.abs(this.heading) > 20 * DEG2RAD && edgeSign !== 0 && edgeSign === -Math.sign(this.heading) && absEdge > 11;
      if (isDownhillEdge && Math.abs(signedDrift) > 0.06) {
        catchRisk = Math.min(1, ((absEdge - 9) / 24) * (this.speed / 7.5));
      }
    } else if (p.discipline === 'ski' && absEdge > 18 && Math.abs(this.heading) > 35 * DEG2RAD) {
      const isDownhillEdge = edgeSign === -Math.sign(this.heading);
      if (isDownhillEdge && this.weightShift * edgeSign > 0.3) {
        catchRisk = Math.min(0.85, (absEdge - 15) / 35);
      }
    }
    this.catchEdgeRisk = catchRisk;

    // 7. Forces & Speed Integration
    const gravityAlongTravel = GRAVITY * Math.sin(slopeRad) * Math.cos(this.velocityAngle);
    const baseSnowFriction = 0.045 * surface.frictionMod * GRAVITY * Math.cos(slopeRad);
    const skidBraking = this.skidRatio * 3.8 * surface.skidDragMod * Math.cos(slopeRad) * (0.4 + 0.6 * (this.speed / 10));
    const wedgeBraking = p.discipline === 'ski' ? (p.wedgeAngle / 35) * 4.2 * surface.skidDragMod * (0.3 + 0.7 * (this.speed / 10)) : 0;
    const carveDrag = this.carveQuality * 0.45 * (absEdge / 65);
    const aeroDrag = 0.011 * this.speed * this.speed * (1.15 - p.kneeFlex * 0.35);

    const netAccel = gravityAlongTravel - baseSnowFriction - skidBraking - wedgeBraking - carveDrag - aeroDrag;
    this.speed = Math.max(0.6, Math.min(26.5, this.speed + netAccel * clampedDt));

    // Turn Radius, G-Force & Relative Edge Pressure
    if (Math.abs(this.angularVelocity) > 0.02) {
      this.turnRadius = Math.min(99, Math.abs(this.speed / this.angularVelocity));
      const centripetal = (this.speed * this.speed) / Math.max(3, this.turnRadius);
      this.gForce = Math.sqrt(1 + (centripetal / GRAVITY) ** 2);
    } else {
      this.turnRadius = Infinity;
      this.gForce = 1.0;
    }

    this.edgePressureRel = Math.min(1, (this.gForce - 0.7) * 0.55 * (0.4 + 0.6 * this.edgeGrip));

    // 8. Turn Phase Classification
    const edgeDelta = absEdge - this.prevAbsEdge;
    this.prevAbsEdge = absEdge;

    if (absEdge < 8) {
      this.turnPhase = TURN_PHASES.transition;
    } else if (edgeDelta > 0.35 && absEdge < 26) {
      this.turnPhase = TURN_PHASES.initiation;
    } else if (absEdge >= 32 && Math.abs(this.heading) < 42 * DEG2RAD) {
      this.turnPhase = TURN_PHASES.apex;
    } else if (edgeDelta < -0.35 || Math.abs(this.heading) >= 42 * DEG2RAD) {
      this.turnPhase = TURN_PHASES.completion;
    } else {
      this.turnPhase = TURN_PHASES.engagement;
    }

    // 9. Position Integration
    const vx = Math.sin(this.velocityAngle) * this.speed;
    const vy = Math.cos(this.velocityAngle) * this.speed;
    this.x += vx * clampedDt;
    this.y += vy * clampedDt;

    if (Math.abs(this.x) > 26) {
      this.x = Math.sign(this.x) * 26;
      this.heading *= 0.85;
      this.velocityAngle *= 0.85;
    }

    // 10. Record Trail Points
    this.trailTimer += clampedDt;
    if (this.trailTimer >= 0.035) {
      this.trailTimer = 0;
      this.trail.push({
        x: this.x,
        y: this.y,
        heading: this.heading,
        velocityAngle: this.velocityAngle,
        speed: this.speed,
        edgeAngle: p.edgeAngle,
        skidRatio: this.skidRatio,
        carveQuality: this.carveQuality,
        discipline: p.discipline,
        wedgeAngle: p.wedgeAngle,
        catchEdgeRisk: this.catchEdgeRisk,
      });
      if (this.trail.length > 320) {
        this.trail.shift();
      }
    }

    // 11. Snow Spray Particles
    const sprayRate = (this.skidRatio * 0.85 + this.carveQuality * 0.35) * (this.speed / 12) * surface.sprayMod;
    if (Math.random() < sprayRate * 2.2) {
      const sprayDir = -edgeSign || (Math.random() > 0.5 ? 1 : -1);
      this.snowParticles.push({
        x: this.x + (Math.random() - 0.5) * 0.5,
        y: this.y,
        z: 0.08,
        vx: sprayDir * (1.2 + Math.random() * 2.4) * (0.5 + this.skidRatio),
        vy: -this.speed * 0.2 + (Math.random() - 0.5) * 1.2,
        vz: 0.8 + Math.random() * 2.0 * (0.4 + this.skidRatio),
        life: 1.0,
        size: 2.0 + Math.random() * 4.5,
      });
    }

    for (let i = this.snowParticles.length - 1; i >= 0; i--) {
      const pt = this.snowParticles[i];
      pt.x += pt.vx * clampedDt;
      pt.y += pt.vy * clampedDt;
      pt.z = Math.max(0, pt.z + pt.vz * clampedDt);
      pt.vz -= 6.5 * clampedDt;
      pt.life -= clampedDt * 1.9;
      if (pt.life <= 0) this.snowParticles.splice(i, 1);
    }
  }
}
