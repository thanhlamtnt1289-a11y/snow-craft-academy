/**
 * ALPINE LAB 3D — Equipment Anatomy & Matching Calculator
 * Transparent industry-standard sizing heuristics (no fabricated brand prices/claims).
 * Reference guidelines: PSIA-AASI / CASI equipment fitting principles & manufacturer sizing charts.
 */

export const EQUIPMENT_ANATOMY = {
  snowboard: [
    { id: 'nose_tail', name: 'Nose & Tail (Mũi & Đuôi ván)', desc: 'Phần đầu và đuôi uốn cong lên giúp ván lướt qua tuyết mấp mô và nổi trên tuyết bột (Powder).' },
    { id: 'effective_edge', name: 'Effective Edge (Cạnh tiếp xúc hiệu dụng)', desc: 'Phần chiều dài cạnh thép thực sự chạm tuyết khi nghiêng ván — càng dài thì càng bám ổn định ở tốc độ cao.' },
    { id: 'sidecut', name: 'Sidecut Radius (Bán kính vòng eo)', desc: 'Đường cong lõm hai bên hông ván; bán kính nhỏ (7–8m) rẽ gắt nhanh, bán kính lớn (9m+) ổn định đường dài.' },
    { id: 'waist', name: 'Waist Width (Bề rộng eo ván)', desc: 'Chiều rộng ở điểm hẹp nhất giữa ván. Người cỡ giày lớn (> EU 44 / US 11) cần bản Wide để mũi/gót giày không quệt tuyết (toe/heel drag).' },
    { id: 'camber', name: 'Camber Profile (Độ vồng thân ván)', desc: 'Traditional Camber: đàn hồi & bám cạnh mạnh; Rocker: dễ xoay, khó bắt cạnh cho người mới; Hybrid: cân bằng cả hai.' },
    { id: 'flex', name: 'Flex (Độ cứng 1–10)', desc: 'Mềm (2–4): dễ uốn, tha thứ lỗi cho Beginner/Park; Trung bình (5–6): All-Mountain đa năng; Cứng (7–9): Carving tốc độ cao & dốc đứng.' },
    { id: 'base_edge', name: 'Base & Steel Edges (Đế ván & Cạnh thép)', desc: 'Đế Extruded bền, dễ bảo dưỡng; đế Sintered xốp thấm wax tốt, trượt nhanh hơn. Cạnh thép 360° quyết định độ bám trên tuyết cứng/băng.' },
    { id: 'binding_boot', name: 'Bindings & Boots (Khóa & Giày)', desc: 'Truyền lực trực tiếp từ cổ chân xuống cạnh ván. Độ cứng giày và khóa nên tương đồng với độ cứng của ván.' },
  ],
  ski: [
    { id: 'tip_tail', name: 'Tip & Tail (Mũi & Đuôi Ski)', desc: 'Mũi ván cong (Tip Rocker) giúp khởi tạo cua dễ và nổi trên tuyết mềm; đuôi ván quyết định độ bám khi thoát cua.' },
    { id: 'sidecut', name: 'Sidecut & Turn Radius (Bán kính thiết kế)', desc: 'Hình dáng đồng hồ cát (mũi rộng – eo hẹp – đuôi rộng) giúp ván tự uốn cong thành vòng cung khi nghiêng cạnh.' },
    { id: 'waist', name: 'Waist Width (Bề rộng eo ván)', desc: '68–80mm: chuyên Carving dốc nén (Piste); 82–98mm: All-Mountain đa địa hình; >100mm: chuyên tuyết bột Powder.' },
    { id: 'core_edges', name: 'Wood Core & Steel Edges (Lõi gỗ & Cạnh thép)', desc: 'Lõi gỗ (kèm lớp Titanal/Carbon ở dòng nâng cao) giảm rung lắc (chatter) ở tốc độ cao; cạnh thép giữ độ bám trên Hardpack/Ice.' },
    { id: 'bindings_din', name: 'Bindings & DIN Release (Khóa an toàn)', desc: 'Tự động nhả giày khi lực xoắn vượt ngưỡng để bảo vệ dây chằng gối. Chỉ số DIN cần được kỹ thuật viên cân chỉnh theo cân nặng, chiều cao, độ tuổi và trình độ.' },
    { id: 'boots_flex', name: 'Ski Boots & Flex Index', desc: 'Giày ski cứng cố định cổ chân để truyền lực ép ống đồng. Flex tham khảo: 60–85 (Beginner), 90–110 (Intermediate), 115–130+ (Advanced/Expert).' },
  ],
};

export const REFERENCE_BRANDS = [
  { name: 'Salomon', focus: 'Ski, Snowboard, Boots, Bindings (All-Mountain & Piste)' },
  { name: 'Atomic', focus: 'Ski Racing, Carving, All-Mountain & Boots' },
  { name: 'Burton', focus: 'Snowboard, Step On / Strap Bindings & Boots' },
  { name: 'HEAD', focus: 'Ski Performance Carving, Race & Snowboard' },
  { name: 'Rossignol', focus: 'Ski All-Mountain, Freeride & Snowboard' },
  { name: 'K2', focus: 'Ski Freeride/All-Mountain & Snowboard' },
  { name: 'Nidecker', focus: 'Snowboard Carving, Supermatic Bindings' },
  { name: 'Oakley', focus: 'Helmets & Prizm Goggles (bảo vệ mắt & tầm nhìn tuyết)' },
];

/**
 * Equipment Matching Calculator (Transparent educational heuristic)
 */
export function calculateEquipmentMatch({ discipline, heightCm, weightKg, bootEu, level, terrain }) {
  const h = Math.max(130, Math.min(210, Number(heightCm) || 170));
  const w = Math.max(35, Math.min(130, Number(weightKg) || 68));
  const boot = Math.max(35, Math.min(49, Number(bootEu) || 42));

  if (discipline === 'ski') {
    // Base ski length: chin-to-forehead (~height - 15cm to height + 0cm)
    let offset = -12;
    if (level === 'beginner') offset = -15;
    else if (level === 'intermediate') offset = -10;
    else if (level === 'advanced') offset = -5;
    else offset = -2;

    if (terrain === 'powder') offset += 5;
    if (w > 85) offset += 3;
    if (w < 55) offset -= 3;

    const minLen = Math.round(h + offset - 3);
    const maxLen = Math.round(h + offset + 3);

    const waist = terrain === 'piste' ? '70 – 80 mm (Chuyển cạnh cực nhanh)'
      : terrain === 'powder' ? '100 – 115 mm (Nổi tốt trên tuyết sâu)'
      : '82 – 94 mm (All-Mountain đa địa hình)';

    const bootFlex = level === 'beginner' ? '65 – 85 (Mềm, dễ làm quen)'
      : level === 'intermediate' ? '90 – 105 (Cân bằng thoải mái & kiểm soát)'
      : level === 'advanced' ? '110 – 120 (Phản hồi nhanh, chắc chắn)'
      : '125 – 130+ (Chuyên hiệu năng cao)';

    const poleLen = Math.round((h * 0.68) / 5) * 5;

    return {
      lengthRange: `${minLen} – ${maxLen} cm`,
      widthRec: waist,
      profileRec: terrain === 'piste' ? 'Full Camber hoặc Tip Rocker nhẹ' : 'Tip & Tail Rocker + Camber giữa ván',
      flexRec: `Boot Flex: ${bootFlex}`,
      extra: `Chiều dài gậy Ski gợi ý: ~${poleLen} cm (khuỷu tay tạo góc 90° khi cầm ngược gậy dưới vòng chắn tuyết).`,
      note: 'Gợi ý mang tính tham khảo theo quy chuẩn phổ thông; hãy thử giày trực tiếp với thợ bootfitter và nhờ kỹ thuật viên chỉnh chỉ số DIN.',
    };
  } else {
    // Snowboard sizing primarily scales with weight, cross-checked by height
    let baseLen = 148 + (w - 58) * 0.42;
    if (level === 'beginner') baseLen -= 2;
    else if (level === 'advanced' || level === 'expert') baseLen += 2;
    if (terrain === 'powder') baseLen += 3;

    // Clamp relative to height
    baseLen = Math.max(h - 28, Math.min(h - 10, baseLen));
    const minLen = Math.round(baseLen - 2);
    const maxLen = Math.round(baseLen + 2);

    const needsWide = boot >= 44;
    const widthRec = needsWide
      ? `Bản Wide (Waist ≥ 260 mm) — phù hợp cỡ giày EU ${boot} để tránh quệt mũi/gót.`
      : `Bản tiêu chuẩn (Waist 246 – 256 mm) — phù hợp cỡ giày EU ${boot}.`;

    const profileRec = level === 'beginner'
      ? 'Flat / Rocker hoặc Hybrid Camber mềm (giảm nguy cơ bắt cạnh)'
      : terrain === 'piste'
        ? 'Traditional Camber hoặc Directional Camber (bám cạnh Carving tối ưu)'
        : 'Hybrid Camber (Camber giữa + Rocker mũi/đuôi đa năng)';

    const flexRec = level === 'beginner' ? 'Flex 3 – 4 / 10 (Mềm, dễ xoay)'
      : level === 'intermediate' ? 'Flex 5 – 6 / 10 (All-Mountain cân bằng)'
      : 'Flex 7 – 8 / 10 (Cứng ổn định ở tốc độ cao)';

    return {
      lengthRange: `${minLen} – ${maxLen} cm`,
      widthRec,
      profileRec,
      flexRec,
      extra: 'Góc Binding khởi điểm tham khảo: Duck Stance (+15° chân trước / -12° chân sau) cho All-Mountain, hoặc Directional (+18° / +3°) cho Carving.',
      note: 'Gợi ý ước lượng dựa trên cân nặng, chiều cao và cỡ giày; luôn kiểm tra bảng Weight Range chính thức của từng mẫu ván cụ thể.',
    };
  }
}
