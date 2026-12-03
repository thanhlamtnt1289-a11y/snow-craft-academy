/**
 * ALPINE LAB 3D — Mistake Simulator
 * 9 canonical Ski & Snowboard biomechanical errors with exact parameter overrides,
 * cause-effect trajectory explanations, and side-by-side Ghost Rider comparison.
 */

export const MISTAKES = [
  {
    id: 'backseat',
    name: 'Backseat (Ngả người ra sau)',
    disciplines: ['ski', 'snowboard'],
    severity: 'warning',
    explanation: 'Trọng tâm rơi ra sau gót chân làm nhấc mũi ván (tip/nose), mất độ bám ở phần đầu cạnh ván.',
    trajectoryEffect: 'Bán kính cua bị kéo giãn rộng, đuôi ván dễ bị văng (wash-out), khó kiểm soát hướng vào cua.',
    fix: 'Ép nhẹ ống đồng về phía trước lưỡi giày (Fore/Aft +25% đến +40%), giữ hông ở ngay trên bàn chân.',
    apply: (base) => ({ ...base, foreAft: -0.72, kneeFlex: 0.35 }),
  },
  {
    id: 'leaning_inside',
    name: 'Leaning Inside (Đổ thân vào trong cua)',
    disciplines: ['ski', 'snowboard'],
    severity: 'warning',
    explanation: 'Đổ cả vai và thân trên vào trong tâm cua mà không gập hông (Angulation), làm trọng tâm trượt khỏi cạnh ngoài.',
    trajectoryEffect: 'Ván ngoài mất lực đè, dễ bị trượt ngang đột ngột (slide-out) trên dốc cứng hoặc băng.',
    fix: 'Giữ thân trên thẳng đứng hơn so với đôi chân, tăng Gập hông (Angulation) để nén lực xuống cạnh ngoài.',
    apply: (base) => ({
      ...base,
      edgeAngle: base.edgeAngle === 0 ? 44 : base.edgeAngle,
      angulation: -Math.sign(base.edgeAngle || 1) * 0.65,
      weightShift: Math.sign(base.edgeAngle || 1) * 0.55,
    }),
  },
  {
    id: 'excessive_rotation',
    name: 'Excessive Rotation (Xoay vai quá đà)',
    disciplines: ['ski', 'snowboard'],
    severity: 'warning',
    explanation: 'Vặn mạnh vai và thân trên theo hướng cua thay vì dùng cổ chân/gối nghiêng cạnh ván.',
    trajectoryEffect: 'Ván bị quét đuôi (skidding mạnh), mất đà khi thoát cua và khó chuyển sang cua tiếp theo.',
    fix: 'Giữ vai ổn định hướng về trước/xuôi dốc, để đôi chân chủ động nghiêng cạnh và dẫn lái.',
    apply: (base) => ({
      ...base,
      torsoRotation: Math.sign(base.edgeAngle || 1) * 0.92,
      edgeAngle: Math.sign(base.edgeAngle || 1) * 24,
    }),
  },
  {
    id: 'a_frame',
    name: 'A-Frame (Chụm gối chữ A)',
    disciplines: ['ski'],
    severity: 'warning',
    explanation: 'Gối ngoài đổ vào trong tạo hình chữ A khiến hai ván có góc nghiêng cạnh khác nhau (ván trong nghiêng nhiều hơn ván ngoài).',
    trajectoryEffect: 'Ván ngoài mất độ bám, quỹ đạo trượt không ổn định và dễ vấp cạnh trong.',
    fix: 'Giữ hai ống đồng song song nhau suốt vòng cua, ép gối trong mở ra cùng góc với gối ngoài.',
    apply: (base) => ({
      ...base,
      edgeAngle: base.edgeAngle === 0 ? 36 : base.edgeAngle,
      aFrame: 0.95,
      weightShift: Math.sign(base.edgeAngle || 1) * 0.25,
    }),
  },
  {
    id: 'stiff_legs',
    name: 'Stiff Legs (Đứng thẳng chân cứng)',
    disciplines: ['ski', 'snowboard'],
    severity: 'warning',
    explanation: 'Không chùng cổ chân và đầu gối làm cơ thể không hấp thụ được độ rung của mặt tuyết.',
    trajectoryEffect: 'Cạnh ván bật nảy (chattering), độ bám giảm mạnh và trọng tâm quá cao dễ mất thăng bằng.',
    fix: 'Chùng gối linh hoạt ở mức 50–70% như tư thế thủ môn sẵn sàng di chuyển.',
    apply: (base) => ({ ...base, kneeFlex: 0.08, foreAft: -0.1 }),
  },
  {
    id: 'edge_catch',
    name: 'Edge Catch (Bắt cạnh xuôi dốc!)',
    disciplines: ['snowboard', 'ski'],
    severity: 'danger',
    explanation: 'Đè cạnh xuôi dốc (downhill edge) chạm tuyết khi thân đang trượt ngang — nguyên nhân số 1 gây ngã mạnh.',
    trajectoryEffect: 'Cạnh ván cắm phập vào tuyết, làm ván dừng đột ngột và hất người trượt ngã về phía trước hoặc sau.',
    fix: 'Luôn giữ cạnh ngược dốc (uphill edge) ăn tuyết khi trượt ngang; chỉ chuyển cạnh khi mũi ván đã hướng gần đường dốc.',
    apply: (base, engine) => {
      const dir = engine && Math.abs(engine.heading) > 0.15 ? -Math.sign(engine.heading) : 1;
      return {
        ...base,
        edgeAngle: dir * 32,
        weightShift: dir * 0.65,
        kneeFlex: 0.3,
      };
    },
  },
  {
    id: 'wrong_weight',
    name: 'Wrong Weight Distribution (Dồn lực sai chân)',
    disciplines: ['ski', 'snowboard'],
    severity: 'warning',
    explanation: 'Với Ski: dồn lực vào chân trong cua thay vì ván ngoài. Với Snowboard: lệch trọng tâm ra khỏi cạnh đang dùng.',
    trajectoryEffect: 'Ván bị trượt ngang ra ngoài vòng cua, không giữ được đường cung mong muốn.',
    fix: 'Ski: dồn 75–85% lực vào ván ngoài. Snowboard: đặt trọng tâm thẳng hàng trên cạnh đang ăn tuyết.',
    apply: (base) => {
      const dir = Math.sign(base.edgeAngle || 1);
      return {
        ...base,
        edgeAngle: dir * 34,
        weightShift: base.discipline === 'ski' ? dir * 0.85 : -dir * 0.75,
      };
    },
  },
  {
    id: 'flat_ski',
    name: 'Flat Ski / Flat Base (Đế phẳng)',
    disciplines: ['ski', 'snowboard'],
    severity: 'warning',
    explanation: 'Không nghiêng cạnh ván trên dốc khiến ván trượt thẳng không có lực giữ phương ngang.',
    trajectoryEffect: 'Tốc độ tăng rất nhanh (straight-lining), ván dễ bị lạng trái/phải không kiểm soát.',
    fix: 'Chủ động nghiêng cổ chân/gối ít nhất 18–30° để cạnh ván dẫn hướng và kiểm soát tốc độ.',
    apply: (base) => ({ ...base, edgeAngle: 0, wedgeAngle: 0, angulation: 0 }),
  },
  {
    id: 'counter_rotation',
    name: 'Counter Rotation (Vặn thân ngược chiều)',
    disciplines: ['snowboard', 'ski'],
    severity: 'warning',
    explanation: 'Xoay vai ngược chiều với hướng ván đang rẽ để cố ép đuôi ván vẩy ngang.',
    trajectoryEffect: 'Đuôi ván quét mạnh gây trượt hãm giật cục, mất nhịp liên kết chữ S và tiêu hao nhiều sức.',
    fix: 'Giữ thân trên hài hòa với khung hông; dùng cổ chân và chuyển trọng tâm để đổi cạnh thay vì vẩy vai.',
    apply: (base) => ({
      ...base,
      edgeAngle: Math.sign(base.edgeAngle || 1) * 28,
      torsoRotation: -Math.sign(base.edgeAngle || 1) * 0.88,
    }),
  },
];

export function getMistakesForDiscipline(discipline) {
  return MISTAKES.filter((m) => m.disciplines.includes(discipline));
}

export function getMistakeById(id) {
  return MISTAKES.find((m) => m.id === id) || null;
}
