/**
 * Top-Down Slope & Sliding Path Trajectory Map Renderer
 * Shows how body movement & edge angle shape the real-time path carved on the slope.
 */

export class SlopeMapRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  render(engine) {
    const canvas = this.canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(260, Math.floor(rect.width));
    const h = Math.max(260, Math.floor(rect.height));

    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    // Snow background
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#e2eef8');
    bg.addColorStop(1, '#f8fbff');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Camera follows rider vertically, centered horizontally
    const scalePx = Math.min(w / 34, 9.5); // pixels per meter
    const camX = 0;
    const camY = engine.y - (h * 0.22) / scalePx;

    const toScreen = (wx, wy) => ({
      sx: w * 0.5 + (wx - camX) * scalePx,
      sy: h * 0.68 + (wy - engine.y) * scalePx,
    });

    // 1. Slope Boundary Corridors & Elevation Contour Lines
    ctx.save();
    const leftEdge = toScreen(-26, engine.y).sx;
    const rightEdge = toScreen(26, engine.y).sx;
    ctx.fillStyle = 'rgba(203, 224, 242, 0.45)';
    ctx.fillRect(0, 0, Math.max(0, leftEdge), h);
    ctx.fillRect(Math.min(w, rightEdge), 0, Math.max(0, w - rightEdge), h);

    // Horizontal elevation lines every 10m
    const startY = Math.floor((engine.y - 60) / 10) * 10;
    const endY = engine.y + 40;
    ctx.strokeStyle = 'rgba(100, 145, 185, 0.22)';
    ctx.lineWidth = 1;
    ctx.font = '500 10px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(71, 85, 105, 0.55)';

    for (let y = startY; y <= endY; y += 10) {
      const pt = toScreen(0, y);
      if (pt.sy < -10 || pt.sy > h + 10) continue;
      ctx.beginPath();
      ctx.moveTo(Math.max(0, leftEdge), pt.sy);
      ctx.lineTo(Math.min(w, rightEdge), pt.sy);
      ctx.stroke();
      ctx.fillText(`${y}m`, Math.max(8, leftEdge + 6), pt.sy - 3);
    }

    // Center fall-line dashed guide
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 0);
    ctx.lineTo(w * 0.5, h);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 2. Draw Carved / Skidded Trail
    const trail = engine.trail;
    if (trail.length > 1) {
      for (let i = 1; i < trail.length; i++) {
        const prev = trail[i - 1];
        const curr = trail[i];
        const ageAlpha = Math.max(0.15, i / trail.length);

        const p1 = toScreen(prev.x, prev.y);
        const p2 = toScreen(curr.x, curr.y);

        // Color & width reflect carving vs skidding vs danger
        let strokeColor;
        let width;
        if (curr.catchEdgeRisk > 0.45) {
          strokeColor = `rgba(239, 68, 68, ${0.85 * ageAlpha})`;
          width = 5.5;
        } else if (curr.carveQuality > 0.55) {
          strokeColor = `rgba(2, 132, 199, ${0.9 * ageAlpha})`;
          width = 2.0;
        } else if (curr.skidRatio > 0.38) {
          strokeColor = `rgba(245, 158, 11, ${0.58 * ageAlpha})`;
          width = 4.5 + curr.skidRatio * 9;
        } else {
          strokeColor = `rgba(100, 116, 139, ${0.55 * ageAlpha})`;
          width = 3.2;
        }

        ctx.lineCap = 'round';
        ctx.strokeStyle = strokeColor;

        if (curr.discipline === 'ski') {
          // Twin tracks offset perpendicular to travel
          const nx = Math.cos(curr.heading);
          const ny = -Math.sin(curr.heading);
          const sep = (0.34 + (curr.wedgeAngle / 35) * 0.25) * scalePx;

          ctx.lineWidth = Math.max(1.5, width * 0.72);
          ctx.beginPath();
          ctx.moveTo(p1.sx - nx * sep, p1.sy - ny * sep);
          ctx.lineTo(p2.sx - nx * sep, p2.sy - ny * sep);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(p1.sx + nx * sep, p1.sy + ny * sep);
          ctx.lineTo(p2.sx + nx * sep, p2.sy + ny * sep);
          ctx.stroke();
        } else {
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(p1.sx, p1.sy);
          ctx.lineTo(p2.sx, p2.sy);
          ctx.stroke();
        }
      }
    }

    // 3. Draw Rider Marker (Skis or Snowboard + Heading vs Velocity Vectors)
    const riderPt = toScreen(engine.x, engine.y);

    // Velocity vector (actual movement path - green)
    const velLen = 22 + engine.speed * 1.8;
    const vx = Math.sin(engine.velocityAngle) * velLen;
    const vy = Math.cos(engine.velocityAngle) * velLen;
    this._drawMiniArrow(ctx, riderPt.sx, riderPt.sy, riderPt.sx + vx, riderPt.sy + vy, '#10b981', 2.2);

    // Heading vector (where skis/board point - dark blue)
    const headLen = 26;
    const hx = Math.sin(engine.heading) * headLen;
    const hy = Math.cos(engine.heading) * headLen;
    this._drawMiniArrow(ctx, riderPt.sx, riderPt.sy, riderPt.sx + hx, riderPt.sy + hy, '#0f172a', 1.8);

    // Draw Skis or Snowboard icon at rider position
    ctx.save();
    ctx.translate(riderPt.sx, riderPt.sy);
    ctx.rotate(-engine.heading); // +heading points right (+X), canvas +Y is down

    if (engine.params.discipline === 'ski') {
      const wedgeRad = (engine.params.wedgeAngle * 0.5 * Math.PI) / 180;
      // Left ski
      ctx.save();
      ctx.translate(-5, 0);
      ctx.rotate(-wedgeRad);
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(-2, -11, 4, 22);
      ctx.restore();

      // Right ski
      ctx.save();
      ctx.translate(5, 0);
      ctx.rotate(wedgeRad);
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(-2, -11, 4, 22);
      ctx.restore();
    } else {
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.roundRect(-5, -12, 10, 24, 5);
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.fillRect(-3.5, 5, 7, 5); // nose marker
    }
    ctx.restore();

    // 4. Legend & Fall-Line Indicator
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.beginPath();
    ctx.roundRect(10, 10, 152, 68, 8);
    ctx.fill();

    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('━  Carving (Cắt tuyết)', 18, 28);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('━  Skidding (Trượt hãm)', 18, 45);
    ctx.fillStyle = '#34d399';
    ctx.fillText('→  Hướng trượt thực tế', 18, 62);

    // Downhill direction pill
    ctx.fillStyle = 'rgba(15, 23, 42, 0.68)';
    ctx.beginPath();
    ctx.roundRect(w - 104, 10, 94, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`↓ Xuôi dốc ${engine.params.slopeAngle}°`, w - 96, 26);
    ctx.restore();

    ctx.restore();
  }

  _drawMiniArrow(ctx, x1, y1, x2, y2, color, width) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 6 * Math.cos(angle - 0.5), y2 - 6 * Math.sin(angle - 0.5));
    ctx.lineTo(x2 - 6 * Math.cos(angle + 0.5), y2 - 6 * Math.sin(angle + 0.5));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
