/**
 * ALPINE LAB 3D — Muscle Load Biomechanical Estimator
 * Estimates relative muscular load (0–100%) across 8 primary snow-sport muscle groups
 * based on body posture and simulated physics metrics.
 *
 * Disclaimer: Mức tải cơ là ước lượng theo tư thế, không phải đo điện cơ (EMG).
 */

export const MUSCLE_GROUPS = [
  {
    id: 'quadriceps',
    viName: 'Cơ đùi trước',
    enName: 'Quadriceps',
    role: 'Chịu tải chính khi chùng gối, hấp thụ địa hình và chống lực ly tâm. Quá tải rất nhanh nếu ngồi lùi ra sau (Backseat).',
    offSnowDrill: 'Wall Sit (ngồi tựa tường 45–60s) & Bulgarian Split Squat (3 hiệp × 12 lần mỗi chân).',
  },
  {
    id: 'hamstrings',
    viName: 'Cơ đùi sau',
    enName: 'Hamstrings',
    role: 'Ổn định khớp gối (bảo vệ dây chằng ACL) và phối hợp với cơ mông khi gập hông giữ trọng tâm tiến về trước.',
    offSnowDrill: 'Romanian Deadlift (RDL) một chân & Glute-Ham Bridge (3 hiệp × 12 lần).',
  },
  {
    id: 'glutes',
    viName: 'Cơ mông',
    enName: 'Glutes',
    role: 'Tạo sức mạnh đẩy hông, giữ khung chậu vững chắc trên ván ngoài khi thực hiện Angulation ở tốc độ cao.',
    offSnowDrill: 'Lateral Band Walk (đi ngang dây kháng lực) & Single-Leg Hip Thrust (3 hiệp × 15 lần).',
  },
  {
    id: 'adductorsAbductors',
    viName: 'Cơ khép / Dạng hông',
    enName: 'Adductors / Abductors',
    role: 'Giữ hai đùi song song (tránh lỗi A-Frame), kiểm soát góc mở chữ V (Snowplow) và chuyển cạnh ngang mượt mà.',
    offSnowDrill: 'Copenhagen Plank (20–30s mỗi bên) & Side-Lying Hip Abduction (3 hiệp × 15 lần).',
  },
  {
    id: 'calves',
    viName: 'Cơ bắp chân sau',
    enName: 'Calves (Gastrocnemius)',
    role: 'Ép lực xuống mũi bàn chân — đặc biệt quan trọng trên cạnh Toeside (Snowboard) và khi tăng áp lực cạnh ván.',
    offSnowDrill: 'Standing Calf Raise chậm (3 giây hạ gót) & Jump Rope nhẹ (3 hiệp × 20 lần).',
  },
  {
    id: 'tibialisAnterior',
    viName: 'Cơ chày trước',
    enName: 'Tibialis Anterior',
    role: 'Kéo mũi bàn chân lên giữ cạnh Heelside (Snowboard) và ép ống đồng liên tục vào lưỡi giày Ski.',
    offSnowDrill: 'Tibialis Wall Raise (dựa lưng tường nhấc mũi chân 3 hiệp × 20 lần).',
  },
  {
    id: 'coreObliques',
    viName: 'Cơ lõi & Liên sườn',
    enName: 'Core / Obliques',
    role: 'Phân tách thân trên & thân dưới, giữ cột sống ổn định khi gập hông (Angulation) và chống xoắn thân quá đà.',
    offSnowDrill: 'Side Plank kết hợp hạ hông (30s mỗi bên) & Pallof Press chống xoay (3 hiệp × 12 lần).',
  },
  {
    id: 'erectorSpinae',
    viName: 'Cơ dựng sống',
    enName: 'Erector Spinae',
    role: 'Giữ lưng thẳng tự nhiên ở tư thế đổ người thể thao, ngăn gù lưng khi vào cua tốc độ cao.',
    offSnowDrill: 'Bird-Dog chậm kiểm soát (3 hiệp × 10 lần/bên) & Superman Hold (25s).',
  },
];

function clampPct(v) {
  return Math.round(Math.max(0, Math.min(100, v)));
}

/**
 * Estimate 0–100% load for each of the 8 muscle groups.
 * @param {object} pose - engine.params (discipline, stance, foreAft, edgeAngle, weightShift, angulation, kneeFlex, torsoRotation, wedgeAngle, aFrame)
 * @param {object} metrics - { gForce, edgeGrip, edgePressureRel, skidRatio, carveQuality }
 * @returns {Record<string, number>}
 */
export function muscleLoad(pose, metrics = {}) {
  const gForce = metrics.gForce ?? 1.0;
  const lateralG = Math.max(0, Math.sqrt(Math.max(0, gForce * gForce - 1)));
  const edgePressure = metrics.edgePressureRel ?? 0.35;

  const absEdge = Math.abs(pose.edgeAngle || 0);
  const edgeNorm = Math.min(1, absEdge / 60);
  const absAng = Math.abs(pose.angulation || 0);
  const kneeFlex = Math.max(0, Math.min(1, pose.kneeFlex ?? 0.5));
  const foreAft = Math.max(-1, Math.min(1, pose.foreAft ?? 0.25));
  const backseat = Math.max(0, -foreAft);
  const forwardPress = Math.max(0, foreAft);
  const wedgeNorm = pose.discipline === 'ski' ? Math.min(1, (pose.wedgeAngle || 0) / 35) : 0;
  const aFrame = pose.discipline === 'ski' ? (pose.aFrame || 0) : 0;
  const absRot = Math.abs(pose.torsoRotation || 0);

  // Outside ski pressure commitment (Ski) or edge commitment (Snowboard)
  const outsideWeight = pose.discipline === 'ski'
    ? Math.max(0, -Math.sign(pose.edgeAngle || 1) * (pose.weightShift || 0))
    : Math.abs(pose.weightShift || 0);

  // 1. Quadriceps: surges with deep knee flexion, sitting back (Backseat), and high G-force
  const quadriceps = clampPct(
    18 + kneeFlex * 42 + backseat * 44 + lateralG * 22 + edgePressure * 12
  );

  // 2. Hamstrings: stabilizes knee flexion + forward hip hinge + dynamic carving load
  const hamstrings = clampPct(
    12 + kneeFlex * 24 + forwardPress * 26 + lateralG * 18 + edgeNorm * 14
  );

  // 3. Glutes: strongly recruited by Angulation, outside leg pressure, and lateral G-force
  const glutes = clampPct(
    14 + absAng * 38 + outsideWeight * 22 + lateralG * 24 + kneeFlex * 14
  );

  // 4. Adductors / Abductors: lateral edging, snowplow wedge resistance, A-frame strain
  const adductorsAbductors = clampPct(
    12 + edgeNorm * 32 + wedgeNorm * 36 + aFrame * 28 + absAng * 18 + lateralG * 14
  );

  // 5. Calves (Gastrocnemius) & 6. Tibialis Anterior
  let calvesVal = 16 + edgeNorm * 24 + forwardPress * 22 + lateralG * 18;
  let tibialisVal = 14 + forwardPress * 34 + kneeFlex * 18 + edgeNorm * 12;

  if (pose.discipline === 'snowboard' && absEdge > 6) {
    const isToeside = (pose.stance === 'regular' && pose.edgeAngle > 0) ||
                      (pose.stance === 'goofy' && pose.edgeAngle < 0);
    if (isToeside) {
      // Toeside heavily loads Calves (pushing into toe edge)
      calvesVal += 32 * edgeNorm + lateralG * 14;
      tibialisVal *= 0.65;
    } else {
      // Heelside heavily loads Tibialis Anterior (dorsiflexion lifting toes)
      tibialisVal += 38 * edgeNorm + lateralG * 12;
      calvesVal *= 0.72;
    }
  } else if (pose.discipline === 'ski') {
    // Forward shin-to-tongue pressure loads Tibialis Anterior; backseat drops it
    tibialisVal += Math.max(0, forwardPress - 0.1) * 20 - backseat * 14;
  }

  const calves = clampPct(calvesVal);
  const tibialisAnterior = clampPct(tibialisVal);

  // 7. Core / Obliques: strongly loaded by Angulation, lateral G, and torso rotation resistance
  const coreObliques = clampPct(
    15 + absAng * 44 + lateralG * 26 + absRot * 20 + edgeNorm * 12
  );

  // 8. Erector Spinae: resists forward torso pitch & high G compression
  const erectorSpinae = clampPct(
    14 + forwardPress * 32 + kneeFlex * 18 + lateralG * 22 + backseat * 16 + absAng * 12
  );

  return {
    quadriceps,
    hamstrings,
    glutes,
    adductorsAbductors,
    calves,
    tibialisAnterior,
    coreObliques,
    erectorSpinae,
  };
}

/**
 * Map 0..100 load to Green (light) -> Yellow (moderate) -> Red (heavy)
 */
export function muscleLoadColor(pct) {
  if (pct < 42) return '#10b981'; // green - light
  if (pct < 72) return '#facc15'; // yellow - moderate
  return '#ef4444';               // red - heavy
}
