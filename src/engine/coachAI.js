/**
 * ALPINE LAB 3D — AI Ski & Snowboard Coach
 * Three adaptive coaching modes:
 * - 'learning': Plain Vietnamese, intuitive body-feel cues for beginners.
 * - 'technical': Biomechanical telemetry analysis (Edge Angle, Drift, CoM, G-Force, Turn Phase).
 * - 'instructor': Teaching cues, specific on-snow drills, and next recommended lesson.
 */

import { getSnowSurface } from './terrainEngine.js';

export function analyzeRun(engine, coachMode = 'learning', activeMistake = null) {
  const p = engine.params;
  const absEdge = Math.abs(p.edgeAngle);
  const absDrift = Math.abs(engine.driftAngleDeg);
  const surface = getSnowSurface(p.snowSurface);
  const speedKmh = (engine.speed * 3.6).toFixed(1);
  const radiusStr = engine.turnRadius < 80 ? `${engine.turnRadius.toFixed(1)}m` : 'Thẳng';

  let status = 'normal';
  let title = 'Trượt ổn định';
  let summary = '';
  const bullets = [];
  let nextSuggestion = '';

  // 1. Detect Primary Condition
  if (engine.catchEdgeRisk > 0.45) {
    status = 'danger';
    title = '⚠️ Nguy cơ Bắt Cạnh (Edge Catch)!';
  } else if (engine.backseatRisk > 0.38) {
    status = 'warning';
    title = '⚠️ Lỗi Ngả Sau (Backseat)';
  } else if (p.discipline === 'ski' && (p.aFrame || 0) > 0.4) {
    status = 'warning';
    title = '⚠️ Lỗi Chụm Gối Chữ A (A-Frame)';
  } else if (p.discipline === 'ski' && p.wedgeAngle > 10) {
    status = 'good';
    title = Math.abs(p.weightShift) > 0.25 ? 'Rẽ chữ V (Snowplow Turn)' : 'Phanh chữ V (Snowplow Stop)';
  } else if (engine.carveQuality > 0.58) {
    status = 'carve';
    title = '✨ Carving Sắc Nét (High Edge Performance)';
  } else if (engine.skidRatio > 0.42) {
    status = 'skid';
    title = 'Trượt Ngang Kiểm Soát (Skidding / Braking)';
  } else if (absEdge < 6) {
    status = 'normal';
    title = 'Trượt Đế Phẳng (Flat Base Gliding)';
  } else {
    status = 'good';
    title = p.discipline === 'ski' ? 'Rẽ Song Song (Parallel Turn)' : 'Rẽ Chuyển Cạnh (Linked Edge Turn)';
  }

  // 2. Tailor explanation to Coach Mode
  if (coachMode === 'learning') {
    if (status === 'danger') {
      summary = 'Cạnh ván phía xuôi dốc đang chạm tuyết khi bạn trượt ngang — rất dễ bị khựng và ngã! Hãy nhấc nhẹ cạnh đó lên và giữ trọng tâm ở cạnh ngược dốc.';
      bullets.push('Cảm giác đúng: Tưởng tượng bạn luôn tựa lưng hoặc ngực lên phía đỉnh núi, không bao giờ hạ cạnh phía thung lũng.');
    } else if (status === 'warning' && engine.backseatRisk > 0.38) {
      summary = 'Bạn đang ngồi lùi ra sau khiến mũi ván mất bám. Hãy đẩy ống đồng tì nhẹ vào mặt trước giày để lấy lại quyền lái.';
      bullets.push('Mẹo nhanh: Giữ hai bàn tay luôn nằm trong tầm mắt phía trước — hông bạn sẽ tự tiến về trước.');
    } else if (status === 'carve') {
      summary = `Rất tốt! Cạnh ván đang nghiêng ${Math.round(absEdge)}° cắt ngọt qua mặt ${surface.shortName.toLowerCase()}, tạo đường ray mảnh mà không bị văng đuôi.`;
      bullets.push(`Bán kính vòng cua hiện tại khoảng ${radiusStr} ở tốc độ ${speedKmh} km/h.`);
    } else if (status === 'skid') {
      summary = `Ván đang trượt ngang (drift ${Math.round(absDrift)}°) để đẩy tuyết ra ngoài giúp giảm tốc độ an toàn.`;
      bullets.push('Muốn rẽ mượt và ít trượt ngang hơn: Tăng góc nghiêng cạnh ván lên 30–45° và giữ gối mềm.');
    } else {
      summary = `Bạn đang ở giai đoạn ${engine.turnPhase.name} trên mặt ${surface.shortName.toLowerCase()}.`;
      bullets.push(p.discipline === 'ski'
        ? 'Nhớ nguyên tắc Ski: Muốn rẽ bên nào, dồn lực vững chắc sang ván bên đối diện (ván ngoài).'
        : 'Nhớ nguyên tắc Snowboard: Dồn nhẹ trọng tâm về chân trước để dẫn mũi ván vào cua mượt hơn.');
    }
    nextSuggestion = p.discipline === 'ski'
      ? 'Đề xuất: Thử chuyển sang bài "Rẽ song song" hoặc bật chế độ So sánh Ghost để xem độ lệch tư thế.'
      : 'Đề xuất: Luyện chuyển nhịp Heelside ↔ Toeside ở chế độ Slow Motion 0.5x.';
  } else if (coachMode === 'technical') {
    summary = `[${engine.turnPhase.name}] Edge: ${Math.round(p.edgeAngle)}° | Drift: ${engine.driftAngleDeg.toFixed(1)}° | Fore/Aft: ${Math.round(p.foreAft * 100)}% | G-Force: ${engine.gForce.toFixed(2)}G (ước lượng).`;
    bullets.push(`Tương tác bề mặt (${surface.name}): Độ bám cạnh đạt ${Math.round(engine.edgeGrip * 100)}%, tỷ lệ Carving ${Math.round(engine.carveQuality * 100)}%, Skid ${Math.round(engine.skidRatio * 100)}%.`);
    bullets.push(`Quỹ đạo tính toán: Bán kính cua tức thời ${radiusStr}, áp lực cạnh tương đối ${Math.round(engine.edgePressureRel * 100)}%.`);
    if (p.kneeFlex < 0.28) {
      bullets.push('Cảnh báo cơ sinh học: Knee Flex thấp (<28%) làm giảm biên độ hấp thụ địa hình và suy giảm hệ số bám cạnh.');
    }
    if (p.snowSurface === 'ice') {
      bullets.push('Lưu ý mặt băng (Ice): Hệ số bám giảm ~48%, yêu cầu tăng Angulation để giữ lực pháp tuyến trên cạnh kim loại.');
    }
    nextSuggestion = 'Chế độ kỹ thuật: Dùng thanh tua Replay (0.25x) để đối chiếu Drift Angle tại pha Apex vs Transition.';
  } else {
    // Instructor mode
    summary = `Đánh giá học viên (${p.discipline === 'ski' ? 'Ski' : 'Snowboard'}): Đang ở pha ${engine.turnPhase.name} — ${activeMistake ? `Đang mô phỏng lỗi ${activeMistake.name}` : title}.`;
    if (activeMistake) {
      bullets.push(`Cue chỉnh sửa: ${activeMistake.fix}`);
      bullets.push(`Tác động quỹ đạo cần chỉ cho học viên: ${activeMistake.trajectoryEffect}`);
    } else if (engine.backseatRisk > 0.38) {
      bullets.push('Drill đề xuất: "Shin-to-Tongue Press" — yêu cầu học viên trượt chậm trên dốc xanh lá, cảm nhận áp lực liên tục ở lưỡi giày.');
    } else if (engine.carveQuality > 0.58) {
      bullets.push('Drill nâng cao: "Railroad Tracks" — quan sát 2 vệt ray song song không trượt ngang phía sau ở góc nhìn Drone/Top.');
    } else {
      bullets.push(p.discipline === 'ski'
        ? 'Drill đề xuất: "Outside Ski Lift" — nhấc nhẹ đuôi ván trong lúc rẽ để học viên cảm nhận 100% trọng lượng trên ván ngoài.'
        : 'Drill đề xuất: "Garland Turns" — luyện vào cua nửa vòng rồi quay về cạnh an toàn để kiểm soát chuyển cạnh.');
    }
    nextSuggestion = 'Lưu ý giảng dạy: Luôn kiểm tra tốc độ và không gian an toàn trên dốc thật trước khi áp dụng bài tập.';
  }

  return {
    status,
    title,
    summary,
    bullets,
    nextSuggestion,
  };
}
