/**
 * ALPINE LAB 3D — Interactive 3D Equipment & Exploded View Renderer
 * Lets learners orbit 360° around a Ski or Snowboard and toggle Exploded View
 * to inspect Topsheet, Wood Core, Steel Edges, Sintered Base, and Bindings.
 */

function rotY(p, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return { x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c };
}
function rotX(p, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return { x: p.x, y: p.y * c - p.z * s, z: p.y * s + p.z * c };
}

export class Equipment3DRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.discipline = 'snowboard';
    this.exploded = false;
    this.explodeProgress = 0;
    this.yaw = 0.65;
    this.pitch = 0.48;
    this.autoRotate = true;
    this._dragging = false;
    this._lastX = 0;
    this._lastY = 0;
    this._bindEvents();
  }

  _bindEvents() {
    const c = this.canvas;
    c.addEventListener('mousedown', (e) => {
      this._dragging = true;
      this.autoRotate = false;
      this._lastX = e.clientX;
      this._lastY = e.clientY;
    });
    window.addEventListener('mousemove', (e) => {
      if (!this._dragging) return;
      this.yaw += (e.clientX - this._lastX) * 0.01;
      this.pitch = Math.max(0.1, Math.min(1.25, this.pitch + (e.clientY - this._lastY) * 0.008));
      this._lastX = e.clientX;
      this._lastY = e.clientY;
    });
    window.addEventListener('mouseup', () => { this._dragging = false; });
  }

  _project(pt, w, h) {
    let p = rotY(pt, this.yaw);
    p = rotX(p, this.pitch);
    const zCam = p.z + 3.6;
    const fov = Math.min(w, h) * 1.15;
    const inv = fov / Math.max(0.5, zCam);
    return { sx: w * 0.5 + p.x * inv, sy: h * 0.54 - p.y * inv, depth: zCam };
  }

  render(dt) {
    const canvas = this.canvas;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(rect.width);
    const h = Math.floor(rect.height);
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    if (this.autoRotate) this.yaw += dt * 0.45;
    const targetExp = this.exploded ? 1 : 0;
    this.explodeProgress += (targetExp - this.explodeProgress) * Math.min(1, dt * 7);

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    // Alpine Midnight-Glacier backdrop
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, w * 0.75);
    grad.addColorStop(0, '#1f3142');
    grad.addColorStop(1, '#111820');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const exp = this.explodeProgress;
    const isBoard = this.discipline === 'snowboard';
    const halfW = isBoard ? 0.24 : 0.085;
    const waistW = isBoard ? 0.20 : 0.068;
    const halfL = 1.05;

    const makeBoardShape = (yOffset, camber = 0.04) => [
      { x: 0, y: yOffset + 0.11, z: -halfL - 0.14 },
      { x: halfW, y: yOffset, z: -halfL * 0.75 },
      { x: waistW, y: yOffset + camber, z: 0 },
      { x: halfW, y: yOffset, z: halfL * 0.75 },
      { x: 0, y: yOffset + 0.12, z: halfL + 0.16 },
      { x: -halfW, y: yOffset, z: halfL * 0.75 },
      { x: -waistW, y: yOffset + camber, z: 0 },
      { x: -halfW, y: yOffset, z: -halfL * 0.75 },
    ];

    const layers = [
      { name: 'Base (Đế trượt Sintered/Extruded)', y: -0.26 * exp, fill: '#0f172a', stroke: '#94a3b8', lw: 1.5 },
      { name: 'Steel Edges (Cạnh thép 360°)', y: -0.10 * exp, fill: 'rgba(56, 189, 248, 0.12)', stroke: '#38bdf8', lw: 3.0 },
      { name: 'Wood Core (Lõi gỗ & Sợi Carbon)', y: 0.08 * exp, fill: '#b45309', stroke: '#fcd34d', lw: 1.4 },
      { name: 'Topsheet (Mặt bảo vệ & Đồ họa)', y: 0.26 * exp, fill: isBoard ? '#263747' : '#1e3a5f', stroke: '#E66B3D', lw: 2.0 },
    ];

    // Draw layers from bottom to top
    for (const layer of layers) {
      const pts = makeBoardShape(layer.y).map((p) => this._project(p, w, h));
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
      ctx.closePath();
      ctx.fillStyle = layer.fill;
      ctx.fill();
      ctx.strokeStyle = layer.stroke;
      ctx.lineWidth = layer.lw;
      ctx.stroke();

      if (exp > 0.25) {
        const anchor = pts[3];
        ctx.font = '600 11px system-ui, sans-serif';
        ctx.fillStyle = '#DCE8ED';
        ctx.fillText(`← ${layer.name}`, anchor.sx + 10, anchor.sy + 4);
      }
    }

    // Bindings layer on top
    const bindY = 0.30 * exp + 0.04;
    const bindPositions = isBoard ? [-0.36, 0.36] : [0];
    for (const bz of bindPositions) {
      const bPts = [
        { x: -halfW * 0.65, y: bindY, z: bz - 0.14 },
        { x: halfW * 0.65, y: bindY, z: bz - 0.14 },
        { x: halfW * 0.65, y: bindY, z: bz + 0.14 },
        { x: -halfW * 0.65, y: bindY, z: bz + 0.14 },
      ].map((p) => this._project(p, w, h));

      ctx.beginPath();
      bPts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
      ctx.closePath();
      ctx.fillStyle = '#E66B3D';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Key anatomy callouts when assembled
    if (exp <= 0.25) {
      const nose = this._project({ x: 0, y: 0.14, z: halfL + 0.16 }, w, h);
      const waist = this._project({ x: waistW, y: 0.04, z: 0 }, w, h);
      const tail = this._project({ x: 0, y: 0.12, z: -halfL - 0.14 }, w, h);

      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillStyle = '#E66B3D';
      ctx.fillText('● Nose / Tip (Mũi)', nose.sx + 8, nose.sy);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('● Sidecut & Waist (Eo ván)', waist.sx + 10, waist.sy);
      ctx.fillStyle = '#DCE8ED';
      ctx.fillText('● Tail (Đuôi)', tail.sx + 8, tail.sy);
    }

    // Hint
    ctx.font = '500 11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(220, 232, 237, 0.6)';
    ctx.fillText('Kéo chuột để xoay 360° · Bật Exploded View để tách lớp cấu tạo', 12, h - 12);

    ctx.restore();
  }
}
