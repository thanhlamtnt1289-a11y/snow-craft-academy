/**
 * Terrain & Snow Surface Engine
 * Models how 5 snow surface conditions affect edge grip, glide friction,
 * skid braking, and optimal balance assumptions.
 * Note: Modifiers are educational physics approximations for simulation.
 */

export const SNOW_SURFACES = {
  groomed: {
    id: 'groomed',
    name: 'Groomed Snow (Tuyết nén chuẩn)',
    shortName: 'Tuyết nén',
    gripMod: 1.0,
    frictionMod: 1.0,
    skidDragMod: 1.0,
    sprayMod: 1.0,
    carveBonus: 1.0,
    snowColorTop: '#c6dff2',
    snowColorBottom: '#f4f9fd',
    note: 'Điều kiện lý tưởng để luyện kiểm soát cạnh và Carving chuẩn.',
  },
  powder: {
    id: 'powder',
    name: 'Powder (Tuyết bột sâu)',
    shortName: 'Tuyết bột',
    gripMod: 0.88,
    frictionMod: 1.75,
    skidDragMod: 1.45,
    sprayMod: 1.85,
    carveBonus: 0.72,
    snowColorTop: '#d7eaf7',
    snowColorBottom: '#ffffff',
    note: 'Lực cản lớn hơn nhiều; trọng tâm cân bằng hoặc hơi lùi nhẹ giúp mũi ván nổi trên mặt tuyết.',
  },
  hardpack: {
    id: 'hardpack',
    name: 'Hardpack (Tuyết nén cứng)',
    shortName: 'Tuyết cứng',
    gripMod: 0.84,
    frictionMod: 0.82,
    skidDragMod: 0.86,
    sprayMod: 0.55,
    carveBonus: 0.95,
    snowColorTop: '#b7d0e6',
    snowColorBottom: '#e5eff7',
    note: 'Tốc độ tăng nhanh hơn; cần góc cạnh (Edge Angle) và gập hông (Angulation) rõ để không trượt đuôi.',
  },
  ice: {
    id: 'ice',
    name: 'Ice (Mặt băng trơn)',
    shortName: 'Mặt băng',
    gripMod: 0.52,
    frictionMod: 0.62,
    skidDragMod: 0.50,
    sprayMod: 0.25,
    carveBonus: 0.58,
    snowColorTop: '#9fc5df',
    snowColorBottom: '#d8ebf7',
    note: 'Độ bám cạnh giảm mạnh! Cần giữ cạnh sắc, gối mềm hấp thụ rung và tránh xoay vai giật cục.',
  },
  wet: {
    id: 'wet',
    name: 'Wet Snow (Tuyết ướt nặng)',
    shortName: 'Tuyết ướt',
    gripMod: 0.92,
    frictionMod: 1.95,
    skidDragMod: 1.55,
    sprayMod: 0.8,
    carveBonus: 0.78,
    snowColorTop: '#b8cad8',
    snowColorBottom: '#e2ebf2',
    note: 'Ma sát ướt kéo ván chậm lại đột ngột; dễ bị ghìm mũi nếu dồn trọng tâm quá mạnh về trước.',
  },
};

export function getSnowSurface(surfaceId) {
  return SNOW_SURFACES[surfaceId] || SNOW_SURFACES.groomed;
}
