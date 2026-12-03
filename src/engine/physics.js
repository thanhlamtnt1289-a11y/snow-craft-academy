/**
 * SnowCraft Physics & Biomechanics Engine
 * Models how body posture (fore/aft balance, edge angle, weight shift,
 * hip angulation, knee flexion, torso rotation, snowplow wedge) affects
 * ski/snowboard snow interaction, turn radius, speed, and trajectory.
 */

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const GRAVITY = 9.81;

export function createInitialParams(discipline = 'ski') {
  return {
    discipline,          // 'ski' | 'snowboard'
    stance: 'regular',   // 'regular' (left foot front) | 'goofy' (right foot front)
    slopeAngle: 18,      // degrees: 12 (green), 22 (blue), 34 (black)
    foreAft: 0.25,       // -1 (backseat) to +1 (forward pressure on shins/nose)
    edgeAngle: 0,        // -65 to +65 deg (negative = left turn, positive = right turn)
    weightShift: 0,      // -1 (left) to +1 (right)
    angulation: 0,       // -1 to +1 (hip angulation counter-balancing upper body)
    kneeFlex: 0.55,      // 0 (stiff straight legs) to 1 (deep athletic crouch)
    torsoRotation: 0,    // -1 (rotate left) to +1 (rotate right)
    wedgeAngle: 0,       // 0 to 35 deg (ski snowplow / pizza angle)
  };
}

export class SnowPhysicsEngine {
  constructor() {
    this.params = createInitialParams('ski');
    this.reset();
  }

  reset() {
    this.x = 0;                // lateral position on slope (meters), 0 = center
    this.y = 0;                // downhill distance (meters)
    this.heading = 0;          // radians, 0 = straight down fall line (+Y), + = right (+X), - = left (-X)
    this.velocityAngle = 0;    // actual travel direction (differs from heading when skidding/drifting)
    this.speed = 4.5;          // m/s
    this.turnRadius = Infinity;
    this.angularVelocity = 0;  // rad/s
    this.edgeGrip = 0.5;
    this.skidRatio = 0.1;
    this.carveQuality = 0.0;
    this.catchEdgeRisk = 0.0;
    this.backseatRisk = 0.0;
    this.gForce = 1.0;
    this.activeEdgeLabel = 'Mặt phẳng ván (Flat Base)';
    this.trail = [];
    this.snowParticles = [];
    this.time = 0;
    this.trailTimer = 0;
    this.diagnostics = {
      status: 'normal',
      title: 'Sẵn sàng trượt',
      summary: 'Điều chỉnh tư thế cơ thể hoặc chọn một bài học để xem quỹ đạo trượt.',
      causeEffect: [],
    };
  }

  setParams(partial) {
    Object.assign(this.params, partial);
  }

  /**
   * Advance simulation by dt seconds
   */
  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.time += clampedDt;

    const p = this.params;
    const slopeRad = p.slopeAngle * DEG2RAD;
    const absEdge = Math.abs(p.edgeAngle);
    const edgeSign = Math.sign(p.edgeAngle);

    // 1. Biomechanical quality factors
    // Optimal fore-aft is +0.15 to +0.55 (forward shin pressure engages tip/nose)
    const foreAftFactor = p.foreAft >= -0.1
      ? 1.0 - Math.max(0, p.foreAft - 0.6) * 0.45
      : Math.max(0.25, 1.0 + p.foreAft * 0.85); // leaning back drastically loses front edge bite

    this.backseatRisk = p.foreAft < -0.25 ? Math.min(1, (-p.foreAft - 0.25) / 0.65) : 0;

    // Optimal knee flexion is 0.40 to 0.78
    const kneeFactor = 1.0 - Math.abs(p.kneeFlex - 0.58) * 0.65;

    // Hip angulation alignment: good when angulation supports the edge angle
    // (hips shift inside the turn while torso stays stacked over outside edge)
    const angulationSupport = absEdge > 8
      ? Math.max(0, 1.0 - Math.abs(p.angulation - edgeSign * Math.min(1, absEdge / 50)) * 0.45)
      : 1.0;

    // Weight distribution alignment
    // In Ski: turning right (edgeSign > 0) requires pressing the OUTSIDE (left) ski (weightShift < 0) OR
    // in intuitive slider terms: let's define weightShift as "outside ski pressure / turn commitment":
    // To keep controls crystal clear for learners:
    // weightShift < 0 = dồn trọng tâm sang TRÁI, weightShift > 0 = dồn trọng tâm sang PHẢI.
    // On Ski: to turn RIGHT (edgeAngle > 0, tilting skis onto left edges -> wait: let's check ski mechanics!).
    // Ski mechanics fact check:
    // - To turn LEFT (heading goes negative / left), skis tilt onto their RIGHT edges (inside of left turn = left side of skier).
    //   Wait: if you face downhill, your LEFT is -X, your RIGHT is +X.
    //   To turn RIGHT (+X), you lean your body/knees RIGHT (+X), so skis tilt onto their RIGHT edges, and your OUTSIDE ski is your LEFT ski!
    //   Even though your CoM moves inside (right), you pressure the OUTSIDE (left) ski firmly into the snow!
    //   Meanwhile, on Snowboard: to turn RIGHT (+X), you incline your body RIGHT (+X) onto the edge facing the right side of the board.
    //   To make the simulator both physically accurate and intuitive:
    //   - edgeAngle > 0 = nghiêng cạnh sang PHẢI (rẽ phải)
    //   - edgeAngle < 0 = nghiêng cạnh sang TRÁI (rẽ trái)
    //   - weightShift: -1 = chân trái, +1 = chân phải.
    //     For Ski turning right (edgeAngle > 0), pressing outside (left) ski (weightShift < 0) gives MAX grip!
    //     Pressing inside ski (weightShift > 0) causes inside-ski slip (reduced grip).
    //     For Snowboard, shifting weight slightly toward the nose (foreAft > 0) initiates turn; lateral weightShift aligns with edgeAngle.

    let weightSupport = 1.0;
    if (p.discipline === 'ski') {
      if (absEdge > 6 || p.wedgeAngle > 5) {
        // Outside ski is opposite to turn direction
        const idealOutsideWeight = -edgeSign * Math.min(1, (absEdge + p.wedgeAngle) / 45);
        const alignment = 1.0 - Math.abs(p.weightShift - idealOutsideWeight) * 0.35;
        weightSupport = Math.max(0.45, Math.min(1.15, alignment));
      }
    } else {
      // Snowboard: CoM moves toward active edge
      if (absEdge > 6) {
        const idealWeight = edgeSign * Math.min(1, absEdge / 50);
        const alignment = 1.0 - Math.abs(p.weightShift - idealWeight) * 0.35;
        weightSupport = Math.max(0.45, Math.min(1.15, alignment));
      }
    }

    // 2. Active Edge Label (for UI readout)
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
      // Snowboard: Regular = left foot forward (facing right/+X side of board -> toeside = right/+X, heelside = left/-X)
      // Wait: if facing downhill, regular stance has left foot in front, chest faces RIGHT (+X).
      // So leaning toward chest (+X, edgeSign > 0) is TOESIDE (cạnh mũi chân), leaning toward back (-X, edgeSign < 0) is HEELSIDE (cạnh gót chân)!
      // For Goofy (right foot forward), chest faces LEFT (-X), so edgeSign < 0 is TOESIDE, edgeSign > 0 is HEELSIDE.
      if (absEdge < 5) {
        this.activeEdgeLabel = 'Đế phẳng (Flat Base)';
      } else {
        const isToeside = (p.stance === 'regular' && edgeSign > 0) || (p.stance === 'goofy' && edgeSign < 0);
        this.activeEdgeLabel = isToeside
          ? `Cạnh mũi chân - Toeside (${Math.round(absEdge)}°)`
          : `Cạnh gót chân - Heelside (${Math.round(absEdge)}°)`;
      }
    }

    // 3. Edge Grip & Carve Quality
    const rawGrip = Math.sin(absEdge * DEG2RAD) * 1.15;
    this.edgeGrip = Math.max(0.05, Math.min(1.0, rawGrip * foreAftFactor * kneeFactor * angulationSupport * weightSupport));

    // Carve quality is high when edgeAngle >= 22 deg, wedge is low, foreAft is balanced, and torso isn't wildly counter-rotating
    const wedgePenalty = p.discipline === 'ski' ? Math.max(0, 1 - p.wedgeAngle / 14) : 1.0;
    const rawCarve = absEdge > 14
      ? Math.min(1, (absEdge - 12) / 36) * foreAftFactor * kneeFactor * angulationSupport * weightSupport * wedgePenalty
      : 0;
    this.carveQuality = Math.max(0, Math.min(1, rawCarve));

    // 4. Turn Dynamics (Angular Velocity & Turn Radius)
    let turnCommand = 0;

    if (p.discipline === 'ski' && p.wedgeAngle > 6) {
      // Snowplow Turn: pressing left ski (-weightShift) turns RIGHT (+), pressing right ski (+weightShift) turns LEFT (-)
      const wedgeFactor = Math.min(1, p.wedgeAngle / 25);
      turnCommand = (-p.weightShift * 0.95 + edgeSign * (absEdge / 55) * 0.55 + p.torsoRotation * 0.25) * wedgeFactor;
    } else {
      // Parallel Ski / Snowboard Carving & Skidded Turns
      // Sidecut radius R = R_sc * cos(edgeAngle) / sin(edgeAngle_eff)
      const sidecutRadius = p.discipline === 'ski' ? 14.0 : 8.2; // meters
      if (absEdge > 3) {
        const effEdgeRad = Math.min(68, absEdge) * DEG2RAD;
        // Higher edge angle => tighter turn radius
        const baseRadius = (sidecutRadius * Math.cos(effEdgeRad)) / Math.max(0.12, Math.sin(effEdgeRad));
        // Forward pressure tightens radius; backseat widens it
        const radiusMod = 1.0 / (0.65 + 0.55 * foreAftFactor * weightSupport);
        const effectiveRadius = Math.max(3.5, Math.min(85, baseRadius * radiusMod));
        const carveAngVel = edgeSign * (this.speed / effectiveRadius);
        // Add torso rotation influence (stronger at low edge angles)
        const pivotAngVel = p.torsoRotation * (1.0 - this.carveQuality * 0.7) * 0.75;
        this.angularVelocity = carveAngVel * (0.45 + 0.55 * this.edgeGrip) + pivotAngVel;
      } else {
        // Flat base: only torso rotation causes slow skid pivot
        this.angularVelocity = p.torsoRotation * 0.55;
      }
    }

    if (p.discipline === 'ski' && p.wedgeAngle > 6) {
      const targetAngVel = turnCommand * Math.min(1.4, 0.35 + this.speed * 0.11);
      this.angularVelocity += (targetAngVel - this.angularVelocity) * Math.min(1, clampedDt * 6);
    }

    // Update heading (keep within -105° to +105° so rider stays moving generally downhill/traversing)
    this.heading += this.angularVelocity * clampedDt;
    const maxHeading = 102 * DEG2RAD;
    if (this.heading > maxHeading) {
      this.heading = maxHeading;
      this.angularVelocity = Math.min(0, this.angularVelocity);
    } else if (this.heading < -maxHeading) {
      this.heading = -maxHeading;
      this.angularVelocity = Math.max(0, this.angularVelocity);
    }

    // 5. Drift / Skid Angle (difference between where skis/board point and where rider actually moves)
    // When carving cleanly, velocityAngle locks tightly to heading.
    // When skidding, snowplowing, or leaning backseat, velocityAngle lags behind heading (drifting downhill).
    const gripLockRate = 1.4 + this.edgeGrip * 9.5 + this.carveQuality * 6.0;
    const headingDiff = this.heading - this.velocityAngle;
    this.velocityAngle += headingDiff * Math.min(1, gripLockRate * clampedDt);

    // Gravity pull pulls velocity slightly toward fall line (0) when edge grip is weak
    const slipToFallLine = (1.0 - this.edgeGrip) * Math.sin(slopeRad) * Math.sin(this.velocityAngle) * 1.4;
    this.velocityAngle -= slipToFallLine * clampedDt;

    const driftAngle = Math.abs(this.heading - this.velocityAngle);
    const wedgeSkid = p.discipline === 'ski' ? (p.wedgeAngle / 35) * 0.75 : 0;
    this.skidRatio = Math.max(0, Math.min(1, (driftAngle / (32 * DEG2RAD)) * (1.1 - this.carveQuality * 0.5) + wedgeSkid));

    // 6. Catching an Edge Risk (mainly Snowboard, or flat-to-downhill edge on Ski)
    // Happens if velocity is drifting one way relative to board, and rider engages the downhill edge
    const signedDrift = this.velocityAngle - this.heading;
    let catchRisk = 0;
    if (p.discipline === 'snowboard' && this.speed > 3.0) {
      // If traversing across slope (|heading| > 25°) and tilting edge DOWNHILL (opposite to heading sign)
      const isDownhillEdge = Math.abs(this.heading) > 22 * DEG2RAD && edgeSign !== 0 && edgeSign === -Math.sign(this.heading) && absEdge > 12;
      if (isDownhillEdge && Math.abs(signedDrift) > 0.08) {
        catchRisk = Math.min(1, (absEdge - 10) / 25 * (this.speed / 8));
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
    const baseSnowFriction = 0.045 * GRAVITY * Math.cos(slopeRad);
    const skidBraking = this.skidRatio * 3.8 * Math.cos(slopeRad) * (0.4 + 0.6 * (this.speed / 10));
    const wedgeBraking = p.discipline === 'ski' ? (p.wedgeAngle / 35) * 4.2 * (0.3 + 0.7 * (this.speed / 10)) : 0;
    const carveDrag = this.carveQuality * 0.45 * (absEdge / 65);
    const aeroDrag = 0.011 * this.speed * this.speed * (1.15 - p.kneeFlex * 0.35);

    const netAccel = gravityAlongTravel - baseSnowFriction - skidBraking - wedgeBraking - carveDrag - aeroDrag;
    this.speed = Math.max(0.6, Math.min(26.0, this.speed + netAccel * clampedDt));

    // Effective Turn Radius & G-Force
    if (Math.abs(this.angularVelocity) > 0.02) {
      this.turnRadius = Math.min(99, Math.abs(this.speed / this.angularVelocity));
      const centripetal = (this.speed * this.speed) / Math.max(3, this.turnRadius);
      this.gForce = Math.sqrt(1 + (centripetal / GRAVITY) ** 2);
    } else {
      this.turnRadius = Infinity;
      this.gForce = 1.0;
    }

    // 8. Position Integration
    const vx = Math.sin(this.velocityAngle) * this.speed;
    const vy = Math.cos(this.velocityAngle) * this.speed;
    this.x += vx * clampedDt;
    this.y += vy * clampedDt;

    // Keep rider smoothly inside slope corridor (-28m to +28m) by gently guiding back if at edge
    if (Math.abs(this.x) > 26) {
      this.x = Math.sign(this.x) * 26;
      this.heading *= 0.85;
      this.velocityAngle *= 0.85;
    }

    // 9. Record Trail Points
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
      if (this.trail.length > 260) {
        this.trail.shift();
      }
    }

    // 10. Snow Spray Particles
    const sprayRate = (this.skidRatio * 0.85 + this.carveQuality * 0.35) * (this.speed / 12);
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

    // 11. Update Real-time Vietnamese Diagnostics
    this._updateDiagnostics();
  }

  _updateDiagnostics() {
    const p = this.params;
    const absEdge = Math.abs(p.edgeAngle);
    const causes = [];
    let status = 'normal';
    let title = 'Trượt ổn định';
    let summary = '';

    // Check critical warnings first
    if (this.catchEdgeRisk > 0.45) {
      status = 'danger';
      title = '⚠️ Nguy cơ bắt cạnh (Catching Edge)!';
      summary = 'Bạn đang đè cạnh xuôi dốc khi thân trượt ngang — cạnh ván sẽ cắm vào tuyết và hất ngã về phía trước/sau.';
      causes.push('Khắc phục: Chuyển trọng tâm sang cạnh ngược dốc (uphill edge) trước khi đổi hướng.');
    } else if (this.backseatRisk > 0.4) {
      status = 'warning';
      title = '⚠️ Tư thế ngả sau (Backseat)';
      summary = 'Trọng tâm dồn về gót/đuôi ván làm mũi ván nhấc nhẹ, mất độ bám và khó vào cua.';
      causes.push('Tác động lên đường trượt: Bán kính cua bị mở rộng, đuôi ván dễ bị văng (wash-out).');
      causes.push('Khắc phục: Đẩy ống đồng ép nhẹ vào lưỡi giày (Fore/Aft +20% đến +40%).');
    } else if (p.discipline === 'ski' && p.wedgeAngle > 10) {
      status = 'good';
      title = Math.abs(p.weightShift) > 0.25 ? 'Rẽ chữ V (Snowplow Turn)' : 'Phanh chữ V (Snowplow / Pizza)';
      summary = Math.abs(p.weightShift) > 0.25
        ? `Dồn lực sang ${p.weightShift < 0 ? 'chân trái (ván ngoài)' : 'chân phải (ván ngoài)'} giúp ván ngoài ăn tuyết và bẻ lái sang ${p.weightShift < 0 ? 'phải' : 'trái'}.`
        : 'Hai mũi ván khép chữ V tạo lực cào tuyết đối xứng, giúp hãm tốc an toàn cho người mới.';
      causes.push(`Góc mở chữ V ${Math.round(p.wedgeAngle)}° tạo độ trượt ngang (skid) ${Math.round(this.skidRatio * 100)}%, giảm tốc ổn định.`);
    } else if (this.carveQuality > 0.58) {
      status = 'carve';
      title = '✨ Carving sắc nét (Cắt tuyết)';
      summary = `Cạnh ván nghiêng ${Math.round(absEdge)}° kết hợp trọng tâm cân bằng giúp ván uốn theo đường cong sidecut, để lại vệt ray mảnh không bị trượt ngang.`;
      causes.push(`Bán kính cua thực tế: ${this.turnRadius < 90 ? this.turnRadius.toFixed(1) + 'm' : 'Thẳng'} · Lực ly tâm: ${this.gForce.toFixed(2)}G.`);
      if (p.discipline === 'ski') {
        causes.push(Math.abs(p.angulation) > 0.25
          ? 'Gập hông (Angulation) tốt giúp thân trên giữ thăng bằng trên ván ngoài, tăng độ bám tối đa.'
          : 'Mẹo nâng cao: Tăng nhẹ Gập hông (Angulation) để cạnh ván cắn tuyết sâu hơn nữa.');
      }
    } else if (this.skidRatio > 0.42) {
      status = 'skid';
      title = 'Trượt ngang kiểm soát (Skidding / Braking)';
      summary = 'Ván tạo góc trượt ngang so với hướng di chuyển, đẩy lớp tuyết ra ngoài giúp giảm tốc hiệu quả trên dốc.';
      causes.push(`Độ trượt ngang ${Math.round(this.skidRatio * 100)}% giúp kiểm soát tốc độ ở mức ${(this.speed * 3.6).toFixed(0)} km/h.`);
    } else if (absEdge < 6) {
      status = 'normal';
      title = 'Trượt thẳng đế phẳng (Straight Gliding)';
      summary = 'Ván đặt phẳng trên tuyết ít ma sát nhất — tốc độ tăng nhanh theo độ dốc.';
      causes.push('Để rẽ hoặc giảm tốc: Nghiêng cạnh ván (Edge Angle) hoặc xoay nhẹ thân kết hợp chùng gối.');
    } else {
      status = 'good';
      title = p.discipline === 'ski' ? 'Rẽ song song cơ bản (Parallel Turn)' : 'Rẽ chuyển cạnh (Linked Edge Turn)';
      summary = 'Hai chân linh hoạt dẫn hướng theo cạnh ván, kết hợp giữa cắt tuyết và trượt nhẹ để kiểm soát tốc độ.';
      causes.push(`Góc nghiêng cạnh ${Math.round(absEdge)}° tạo bán kính vòng cua khoảng ${this.turnRadius < 90 ? this.turnRadius.toFixed(1) + 'm' : 'rất lớn'}.`);
    }

    if (p.kneeFlex < 0.25) {
      causes.push('⚠️ Gối đang quá thẳng: Hãy chùng gối (45–70%) để hấp thụ địa hình và giữ cạnh ván ổn định.');
    }
    if (Math.abs(this.heading) > 55 * DEG2RAD) {
      causes.push('Đang cắt ngang dốc (Traverse): Hướng ván vuông góc dần với đường dốc giúp giảm tốc tự nhiên.');
    }

    this.diagnostics = { status, title, summary, causeEffect: causes };
  }
}
