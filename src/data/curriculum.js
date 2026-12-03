/**
 * Structured Ski & Snowboard Curriculum (Basic -> Intermediate -> Advanced)
 * Each lesson includes biomechanics breakdown, trajectory impact,
 * common mistake comparison, and a live animated demonstration program.
 */

export const LEVELS = {
  basic: { label: 'Cơ bản', badgeClass: 'badge-basic' },
  intermediate: { label: 'Trung cấp', badgeClass: 'badge-mid' },
  advanced: { label: 'Nâng cao', badgeClass: 'badge-adv' },
};

export const CURRICULUM = [
  // ==================== SKI CURRICULUM ====================
  {
    id: 'ski-stance',
    discipline: 'ski',
    level: 'basic',
    title: '1. Tư thế chuẩn & Phanh chữ V (Athletic Stance & Snowplow)',
    shortTitle: 'Tư thế & Phanh chữ V',
    slopeAngle: 12,
    summary: 'Nền tảng quan trọng nhất khi mới mang ván đôi: giữ trọng tâm linh hoạt phía trước và dùng hình chữ V (Pizza) để kiểm soát tốc độ an toàn.',
    bodyMechanics: [
      'Cổ chân & Ống đồng: Ép nhẹ ống đồng vào lưỡi giày trước (Fore/Aft +25%) thay vì ngả ra sau.',
      'Đầu gối & Hông: Chùng gối vừa phải (~55%), lưng hơi đổ về trước tạo dáng thể thao linh hoạt.',
      'Hai ván: Đẩy hai gót ván ra ngoài, hai mũi ván hướng gần nhau tạo góc chữ V (~24°), đè nhẹ hai cạnh trong xuống tuyết.',
      'Tay & Gậy: Hai tay đưa ra phía trước ngang hông để giữ thăng bằng, mắt nhìn xa về phía trước.',
    ],
    trajectoryImpact: 'Đường trượt đi thẳng ổn định với hai vệt tuyết cào rộng (màu vàng cam trên bản đồ). Góc chữ V càng mở lớn, lực ma sát cào tuyết càng cao giúp hãm tốc mượt mà ngay trên dốc.',
    commonMistake: {
      label: 'Lỗi hay gặp: Ngả người ra sau (Backseat)',
      description: 'Khi sợ tốc độ, người mới thường ngả mông ra sau. Điều này làm mũi ván nhấc lên, ván trượt tăng tốc mất kiểm soát.',
      params: { foreAft: -0.65, edgeAngle: 0, weightShift: 0, angulation: 0, kneeFlex: 0.25, torsoRotation: 0, wedgeAngle: 12 },
    },
    demoProgram: (t) => {
      const wedge = 18 + Math.sin(t * 1.1) * 10;
      return {
        slopeAngle: 12,
        foreAft: 0.28,
        edgeAngle: 0,
        weightShift: 0,
        angulation: 0,
        kneeFlex: 0.56,
        torsoRotation: 0,
        wedgeAngle: wedge,
      };
    },
  },
  {
    id: 'ski-snowplow-turn',
    discipline: 'ski',
    level: 'basic',
    title: '2. Rẽ chữ V bằng chuyển trọng tâm (Snowplow Turn)',
    shortTitle: 'Rẽ chữ V (Snowplow Turn)',
    slopeAngle: 14,
    summary: 'Học cách bẻ lái trái/phải chỉ bằng việc dồn trọng lượng lên chân ngoài — không cần vặn người mạnh.',
    bodyMechanics: [
      'Nguyên tắc vàng: Muốn rẽ PHẢI → dồn trọng lượng sang chân TRÁI (ván ngoài). Muốn rẽ TRÁI → dồn lực sang chân PHẢI.',
      'Giữ hình chữ V (~20°) ổn định suốt vòng cua để luôn làm chủ tốc độ.',
      'Đầu gối chân ngoài hơi ép vào trong để cạnh trong của ván ngoài cắn xuống mặt tuyết.',
      'Thân trên thả lỏng, không xoay vai giật cục.',
    ],
    trajectoryImpact: 'Đường trượt uốn thành hình chữ S rộng và êm. Khi mũi ván quay ngang dốc, tốc độ tự giảm mà không cần phanh gấp.',
    commonMistake: {
      label: 'Lỗi hay gặp: Dồn lực vào chân trong',
      description: 'Dồn trọng tâm sai sang chân phía trong vòng cua khiến ván ngoài không ăn tuyết, người trượt bị trôi thẳng xuống dốc.',
      params: { foreAft: 0.1, edgeAngle: 18, weightShift: 0.75, angulation: 0, kneeFlex: 0.4, torsoRotation: 0.4, wedgeAngle: 20 },
    },
    demoProgram: (t) => {
      const wave = Math.sin(t * 0.95);
      return {
        slopeAngle: 14,
        foreAft: 0.25,
        edgeAngle: wave * 18,
        weightShift: -wave * 0.72, // press outside ski
        angulation: wave * 0.15,
        kneeFlex: 0.55,
        torsoRotation: wave * 0.18,
        wedgeAngle: 20,
      };
    },
  },
  {
    id: 'ski-parallel',
    discipline: 'ski',
    level: 'intermediate',
    title: '3. Rẽ song song & Chuyển cạnh (Parallel Turn)',
    shortTitle: 'Rẽ song song (Parallel)',
    slopeAngle: 22,
    summary: 'Bỏ hình chữ V, giữ hai ván luôn song song nhau và dùng chuyển động nghiêng cổ chân/gối đồng bộ để rẽ mượt trên dốc xanh dương.',
    bodyMechanics: [
      'Khép hai ván song song (Wedge = 0°), khoảng cách hai chân rộng bằng hông.',
      'Vào cua: Nhấc nhẹ người (giảm tải) khi chuyển cạnh, sau đó nghiêng đồng thời hai cổ chân & gối sang hướng rẽ (~30–38°).',
      'Trọng lượng dồn 75–80% lên ván ngoài để tạo điểm tựa vững chắc chống lực ly tâm.',
      'Thân trên hướng nhẹ về phía thung lũng (Counter-balance), tránh xoay vai quá đà vào trong cua.',
    ],
    trajectoryImpact: 'Vệt trượt thu hẹp lại thành hai đường ray song song gọn gàng, tốc độ được duy trì ổn định và khả năng đổi hướng nhanh hơn hẳn so với rẽ chữ V.',
    commonMistake: {
      label: 'Lỗi hay gặp: Đứng thẳng chân cứng đờ',
      description: 'Không chùng gối khi vào cua làm ván bị rung bật trên tuyết, mất độ bám cạnh.',
      params: { foreAft: 0.05, edgeAngle: 32, weightShift: -0.4, angulation: 0, kneeFlex: 0.12, torsoRotation: 0.5, wedgeAngle: 0 },
    },
    demoProgram: (t) => {
      const wave = Math.sin(t * 1.05);
      return {
        slopeAngle: 22,
        foreAft: 0.34,
        edgeAngle: wave * 36,
        weightShift: -wave * 0.78,
        angulation: wave * 0.45,
        kneeFlex: 0.52 + Math.abs(wave) * 0.18,
        torsoRotation: wave * 0.12,
        wedgeAngle: 0,
      };
    },
  },
  {
    id: 'ski-carving',
    discipline: 'ski',
    level: 'advanced',
    title: '4. Carving tốc độ cao & Gập hông (Deep Carving & Angulation)',
    shortTitle: 'Carving & Gập hông',
    slopeAngle: 28,
    summary: 'Kỹ thuật đỉnh cao của Ski: nghiêng cạnh sâu (48–60°) để ván tự uốn cong cắt tuyết như đường ray tàu hỏa, không trượt ngang.',
    bodyMechanics: [
      'Nghiêng cạnh sâu (Edge Angle 50–58°): Đẩy gối và hông nghiêng sâu vào trong tâm vòng cua.',
      'Gập hông (Hip Angulation): Giữ phần thân trên thẳng đứng hơn so với đôi chân để ép toàn bộ trọng lực thẳng xuống cạnh ván ngoài.',
      'Dồn trọng tâm về trước (+40%): Ép mũi ván ăn tuyết ngay từ đầu cua giúp siết chặt bán kính vòng cua.',
      'Chùng gối sâu ở đỉnh cua (Apex) để chịu lực ly tâm > 1.5G.',
    ],
    trajectoryImpact: 'Trên bản đồ đường trượt xuất hiện 2 vệt xanh dương sắc mảnh (Carving > 80%), gần như bằng 0% độ trượt ngang (skid). Ván tăng tốc mượt qua từng vòng cua với bán kính ngắn.',
    commonMistake: {
      label: 'Lỗi hay gặp: Đổ cả thân trên vào trong (Inclination không Angulation)',
      description: 'Đổ cả vai vào trong cua làm trọng tâm rơi khỏi ván ngoài, khiến ván bị trượt ngang và dễ ngã sang bên hông.',
      params: { foreAft: 0.25, edgeAngle: 54, weightShift: 0.35, angulation: -0.4, kneeFlex: 0.55, torsoRotation: 0.2, wedgeAngle: 0 },
    },
    demoProgram: (t) => {
      const wave = Math.sin(t * 1.15);
      return {
        slopeAngle: 28,
        foreAft: 0.42,
        edgeAngle: wave * 56,
        weightShift: -wave * 0.92,
        angulation: wave * 0.88,
        kneeFlex: 0.54 + Math.abs(wave) * 0.26,
        torsoRotation: -wave * 0.08, // subtle counter-alignment facing fall line
        wedgeAngle: 0,
      };
    },
  },
  {
    id: 'ski-short-turns',
    discipline: 'ski',
    level: 'advanced',
    title: '5. Rẽ ngắn trên dốc đứng (Dynamic Short Turns)',
    shortTitle: 'Rẽ ngắn dốc đứng',
    slopeAngle: 34,
    summary: 'Kỹ thuật chinh phục dốc đen (Black Diamond): thân trên luôn hướng thẳng xuống dốc trong khi hai chân đổi cạnh cực nhanh theo nhịp.',
    bodyMechanics: [
      'Phân tách thân trên & thân dưới (Separation): Vai và ngực luôn hướng thẳng xuống đường dốc (fall line).',
      'Chuyển cạnh nhanh liên tục bằng cổ chân và gối, kết hợp gập hông rõ rệt ở cuối mỗi nhịp cua.',
      'Chủ động kết hợp giữa cắt cạnh và trượt hãm ngắn ở cuối cua để ghìm tốc độ trên dốc 34°.',
    ],
    trajectoryImpact: 'Đường trượt tạo thành chuỗi cung chữ S hẹp sát đường thẳng dốc (fall line), giữ tốc độ ổn định an toàn ngay cả trên địa hình rất dốc.',
    commonMistake: {
      label: 'Lỗi hay gặp: Xoay cả vai theo mũi ván',
      description: 'Xoay vai theo từng nhịp cua làm mất quán tính đổi cạnh, khiến bạn bị trễ nhịp và văng rộng ra ngoài.',
      params: { foreAft: 0.15, edgeAngle: 42, weightShift: -0.5, angulation: 0.1, kneeFlex: 0.45, torsoRotation: 0.85, wedgeAngle: 0 },
    },
    demoProgram: (t) => {
      const wave = Math.sin(t * 2.15);
      return {
        slopeAngle: 34,
        foreAft: 0.38,
        edgeAngle: wave * 48,
        weightShift: -wave * 0.85,
        angulation: wave * 0.82,
        kneeFlex: 0.58 + Math.abs(wave) * 0.22,
        torsoRotation: -wave * 0.28,
        wedgeAngle: 0,
      };
    },
  },

  // ==================== SNOWBOARD CURRICULUM ====================
  {
    id: 'sb-falling-leaf',
    discipline: 'snowboard',
    level: 'basic',
    title: '1. Tư thế chuẩn & Trượt lá rơi (Heelside Falling Leaf)',
    shortTitle: 'Tư thế & Lá rơi (Falling Leaf)',
    slopeAngle: 12,
    summary: 'Bài học đầu tiên của Snowboard: làm chủ cạnh gót chân (Heelside) để hãm tốc và lướt ngang qua lại như chiếc lá rơi.',
    bodyMechanics: [
      'Tư thế cơ bản: Hai gối chùng (~55%), lưng thẳng, hai vai thẳng hàng dọc theo thân ván.',
      'Giữ cạnh gót chân (Heelside): Nhấc nhẹ mũi chân lên để cạnh gót cắn xuống tuyết — tuyệt đối không hạ cạnh mũi chân xuống dốc!',
      'Di chuyển trái/phải: Dồn nhẹ trọng tâm về chân trước (Fore/Aft +35%) để trượt tới, dồn về chân sau (-25%) để lùi sang hướng ngược lại.',
    ],
    trajectoryImpact: 'Ván trượt ngang chậm rãi qua lại trên dốc (vệt màu vàng cam hãm tốc), giúp bạn kiểm soát hoàn toàn tốc độ trước khi tập xoay ván.',
    commonMistake: {
      label: 'Lỗi hay gặp: Bắt cạnh xuôi dốc (Catching Edge!)',
      description: 'Hạ cạnh xuôi dốc chạm tuyết khi đang trượt ngang sẽ làm ván khựng đột ngột và hất ngã mạnh.',
      params: { foreAft: 0.1, edgeAngle: 26, weightShift: 0.4, angulation: 0, kneeFlex: 0.35, torsoRotation: 0.2, wedgeAngle: 0 },
    },
    demoProgram: (t) => {
      const sway = Math.sin(t * 0.9);
      return {
        slopeAngle: 12,
        foreAft: sway * 0.42,
        edgeAngle: -28 - Math.abs(sway) * 8, // stay safely on heelside (for regular)
        weightShift: -0.45,
        angulation: -0.15,
        kneeFlex: 0.58,
        torsoRotation: sway * 0.22,
        wedgeAngle: 0,
      };
    },
  },
  {
    id: 'sb-c-turn',
    discipline: 'snowboard',
    level: 'basic',
    title: '2. Rẽ chữ C (Heelside ↔ Toeside C-Turn)',
    shortTitle: 'Rẽ chữ C (C-Turn)',
    slopeAngle: 15,
    summary: 'Làm quen với việc đưa mũi ván hướng xuống dốc (đế phẳng trong giây lát) rồi chuyển sang cạnh đối diện để hoàn thành nửa vòng cung chữ C.',
    bodyMechanics: [
      'Dồn trọng tâm về chân trước (+35%) để mũi ván dẫn hướng xuống dốc dễ dàng.',
      'Xoay nhẹ vai trước theo hướng muốn rẽ, hông và ván sẽ tự xoay theo.',
      'Khi chuyển sang Toeside (cạnh mũi chân): Đẩy nhẹ hông & gối về phía mũi chân, tránh cúi gập lưng.',
      'Khi chuyển sang Heelside (cạnh gót chân): Ngồi nhẹ xuống như ngồi ghế vô hình, nhấc mũi chân.',
    ],
    trajectoryImpact: 'Đường trượt vẽ ra các cung chữ C rõ nét, kết hợp trượt nhẹ ở cuối cung để hãm tốc trước khi đổi cạnh tiếp theo.',
    commonMistake: {
      label: 'Lỗi hay gặp: Dồn trọng lượng về chân sau khi bắt đầu cua',
      description: 'Đứng dồn về đuôi ván làm mũi ván không xoay xuống dốc được, khiến bạn phải vặn hông rất mệt.',
      params: { foreAft: -0.58, edgeAngle: 24, weightShift: 0.2, angulation: 0, kneeFlex: 0.4, torsoRotation: 0.65, wedgeAngle: 0 },
    },
    demoProgram: (t) => {
      const wave = Math.sin(t * 0.85);
      return {
        slopeAngle: 15,
        foreAft: 0.32,
        edgeAngle: wave * 32,
        weightShift: wave * 0.55,
        angulation: wave * 0.2,
        kneeFlex: 0.56,
        torsoRotation: wave * 0.38,
        wedgeAngle: 0,
      };
    },
  },
  {
    id: 'sb-s-turn',
    discipline: 'snowboard',
    level: 'intermediate',
    title: '3. Rẽ chữ S liên hoàn (Linked S-Turns)',
    shortTitle: 'Rẽ chữ S liên hoàn',
    slopeAngle: 22,
    summary: 'Kết nối mượt mà giữa cạnh gót (Heelside) và cạnh mũi (Toeside) thành chuỗi chữ S nhịp nhàng mà không dừng lại giữa hai cua.',
    bodyMechanics: [
      'Nhịp chuyển cạnh (Edge-to-Edge): Đứng cao nhẹ gối lúc chuyển cạnh (Unweighting), sau đó chùng gối xuống để ép cạnh mới ăn tuyết.',
      'Dùng bàn đạp cổ chân (Torsional Flex): Bàn chân trước nghiêng cạnh sớm hơn chân sau một nhịp giúp ván vào cua cực mượt.',
      'Giữ hai tay dang nhẹ dọc theo mũi & đuôi ván để ổn định thân trên.',
    ],
    trajectoryImpact: 'Quỹ đạo trượt tạo thành sóng hình sin chữ S cân đối. Thời gian ván đi phẳng (Flat Base) rất ngắn nên giảm tối đa nguy cơ bắt cạnh.',
    commonMistake: {
      label: 'Lỗi hay gặp: Vẩy đuôi ván (Counter-rotation)',
      description: 'Xoay vai ngược chiều với ván để ép đuôi ván quét ngang làm mất đà và tạo vệt trượt giật cục.',
      params: { foreAft: 0.1, edgeAngle: 30, weightShift: 0.3, angulation: 0, kneeFlex: 0.42, torsoRotation: -0.7, wedgeAngle: 0 },
    },
    demoProgram: (t) => {
      const wave = Math.sin(t * 1.1);
      return {
        slopeAngle: 22,
        foreAft: 0.35,
        edgeAngle: wave * 42,
        weightShift: wave * 0.72,
        angulation: wave * 0.45,
        kneeFlex: 0.48 + Math.abs(wave) * 0.24,
        torsoRotation: wave * 0.22,
        wedgeAngle: 0,
      };
    },
  },
  {
    id: 'sb-carving',
    discipline: 'snowboard',
    level: 'advanced',
    title: '4. Carving cắt tuyết sâu (Euro-Carve & Deep Edge)',
    shortTitle: 'Snowboard Carving sâu',
    slopeAngle: 28,
    summary: 'Nghiêng ván ở góc cực lớn (52–62°) để cạnh kim loại khóa chặt vào mặt tuyết, tạo đường cắt mảnh như lưỡi dao ở tốc độ cao.',
    bodyMechanics: [
      'Góc cạnh cực đại (52–60°): Khóa cạnh sớm ngay khi vừa qua đường dốc, để đường cong sidecut của ván tự dẫn lái.',
      'Toeside Carve: Đẩy hông về trước và chùng gối sâu, giữ lưng thẳng không khom người.',
      'Heelside Carve: Gập gối sâu kết hợp Angulation hông, giữ vai thẳng hàng với ván để chống trượt đuôi.',
      'Trọng tâm ổn định ở giữa hơi nghiêng về mũi (+35%) giúp toàn bộ chiều dài cạnh ván ăn tuyết đều.',
    ],
    trajectoryImpact: 'Bản đồ đường trượt hiển thị một đường chỉ xanh dương sắc nét duy nhất (Carve > 85%, Skid < 10%). Lực ly tâm mạnh giúp bạn bật nảy chuyển cạnh cực kỳ phấn khích.',
    commonMistake: {
      label: 'Lỗi hay gặp: Khom lưng quá mức trên Toeside',
      description: 'Cúi gập người ra trước thay vì đẩy hông làm trọng tâm bị lệch khỏi cạnh ván, dẫn đến trượt ngang mất đường carve.',
      params: { foreAft: 0.15, edgeAngle: 55, weightShift: 0.3, angulation: -0.45, kneeFlex: 0.35, torsoRotation: 0.35, wedgeAngle: 0 },
    },
    demoProgram: (t) => {
      const wave = Math.sin(t * 1.18);
      return {
        slopeAngle: 28,
        foreAft: 0.38,
        edgeAngle: wave * 58,
        weightShift: wave * 0.9,
        angulation: wave * 0.78,
        kneeFlex: 0.52 + Math.abs(wave) * 0.30,
        torsoRotation: wave * 0.14,
        wedgeAngle: 0,
      };
    },
  },
];
