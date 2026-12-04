import { SnowPhysicsEngine, PHYSICS_ASSUMPTIONS, muscleLoad } from './engine/physics.js';
import { MUSCLE_GROUPS, muscleLoadColor } from './engine/muscleLoad.js';
import { getSnowSurface } from './engine/terrainEngine.js';
import { ReplayEngine } from './engine/replayEngine.js';
import { getMistakesForDiscipline, getMistakeById } from './engine/mistakeSimulator.js';
import { analyzeRun } from './engine/coachAI.js';
import { ProgressTracker } from './engine/progressTracker.js';
import { Rider3DRenderer } from './render/rider3d.js';
import { SlopeMapRenderer } from './render/slopeMap.js';
import { Equipment3DRenderer } from './render/equipment3d.js';
import { CURRICULUM, LEVELS } from './data/curriculum.js';
import { EQUIPMENT_ANATOMY, REFERENCE_BRANDS, calculateEquipmentMatch } from './data/equipmentDatabase.js';
import { SAFETY_SECTIONS } from './data/safetyContent.js';

const engine = new SnowPhysicsEngine();
const replay = new ReplayEngine(360);
const progress = new ProgressTracker();
const rider3D = new Rider3DRenderer(document.getElementById('canvas-3d'));
const slopeMap = new SlopeMapRenderer(document.getElementById('canvas-map'));
const equip3D = new Equipment3DRenderer(document.getElementById('canvas-equip'));

const PAGE_META = {
  dashboard: { kicker: 'ALPINE PERFORMANCE SYSTEM / 01', title: 'Tổng quan' },
  ski: { kicker: 'LEARNING PATH / SKI ACADEMY', title: 'Ski Academy' },
  snowboard: { kicker: 'LEARNING PATH / SNOWBOARD ACADEMY', title: 'Snowboard Academy' },
  sandbox: { kicker: 'INTERACTIVE BIOMECHANICS / 04', title: 'Pose Sandbox' },
  equipment: { kicker: 'GEAR & MATERIALS / 05', title: 'Equipment Lab' },
  safety: { kicker: 'FIS CONDUCT & RISK / 06', title: 'Safety Academy' },
};

const state = {
  page: 'dashboard',
  discipline: 'ski',
  mode: 'demo',
  playing: true,
  activeLessonId: 'ski-stance',
  activeMistakeId: '',
  selectedMuscleId: 'quadriceps',
  coachMode: 'learning',
  showExtraMetrics: false,
  demoTime: 0,
};

const dom = {
  navBtns: document.querySelectorAll('.nav-btn'),
  headerKicker: document.getElementById('header-kicker'),
  headerTitle: document.getElementById('header-title'),
  headerDiscSwitch: document.getElementById('header-disc-switch'),
  headerModeSwitch: document.getElementById('header-mode-switch'),

  pageDashboard: document.getElementById('page-dashboard'),
  pageLab: document.getElementById('page-lab'),
  pageEquipment: document.getElementById('page-equipment'),
  pageSafety: document.getElementById('page-safety'),

  dashStartSki: document.getElementById('dash-start-ski'),
  dashCardSki: document.getElementById('dash-card-ski'),
  dashCardSb: document.getElementById('dash-card-sb'),
  dashOpenSandbox: document.getElementById('dash-open-sandbox'),
  dashOpenEquip: document.getElementById('dash-open-equip'),
  dashOpenSafety: document.getElementById('dash-open-safety'),
  dashProgress: document.getElementById('dash-progress'),

  labBanner: document.getElementById('lab-banner'),
  bannerKicker: document.getElementById('banner-kicker'),
  bannerTitle: document.getElementById('banner-title'),
  bannerDesc: document.getElementById('banner-desc'),
  btnGotoSandbox: document.getElementById('btn-goto-sandbox'),
  labGrid: document.getElementById('lab-grid'),
  curriculumPanel: document.getElementById('curriculum-panel'),

  btnSki: document.getElementById('btn-ski'),
  btnSnowboard: document.getElementById('btn-snowboard'),
  stanceGroup: document.getElementById('stance-group'),
  btnRegular: document.getElementById('btn-regular'),
  btnGoofy: document.getElementById('btn-goofy'),
  btnModeDemo: document.getElementById('btn-mode-demo'),
  btnModeManual: document.getElementById('btn-mode-manual'),

  lessonList: document.getElementById('lesson-list'),
  progressLabel: document.getElementById('progress-label'),
  progressText: document.getElementById('progress-text'),
  progressFill: document.getElementById('progress-fill'),
  detailTitle: document.getElementById('detail-title'),
  detailSummary: document.getElementById('detail-summary'),
  detailMechanics: document.getElementById('detail-mechanics'),
  detailImpact: document.getElementById('detail-impact'),
  detailDrill: document.getElementById('detail-drill'),
  btnMarkDone: document.getElementById('btn-mark-done'),

  // 3D Viewport controls & overlays
  selCamera: document.getElementById('sel-camera'),
  btnMuscles: document.getElementById('btn-muscles'),
  btnSkeleton: document.getElementById('btn-skeleton'),
  btnVectors: document.getElementById('btn-vectors'),
  btnGhost: document.getElementById('btn-ghost'),
  btnLabels: document.getElementById('btn-labels'),
  jointOverlay: document.getElementById('joint-overlay'),
  hudEdge: document.getElementById('hud-edge'),
  btnClearTrail: document.getElementById('btn-clear-trail'),

  // 4 Primary + 4 Extra Metrics
  valEdge: document.getElementById('val-edge'),
  barEdge: document.getElementById('bar-edge'),
  valRadius: document.getElementById('val-radius'),
  barRadius: document.getElementById('bar-radius'),
  valForeAft: document.getElementById('val-foreaft'),
  barForeAft: document.getElementById('bar-foreaft'),
  valMode: document.getElementById('val-mode'),
  barMode: document.getElementById('bar-mode'),
  btnMoreMetrics: document.getElementById('btn-more-metrics'),
  metricsExtra: document.getElementById('metrics-extra'),
  valSpeed: document.getElementById('val-speed'),
  barSpeed: document.getElementById('bar-speed'),
  valDrift: document.getElementById('val-drift'),
  barDrift: document.getElementById('bar-drift'),
  valGrip: document.getElementById('val-grip'),
  barGrip: document.getElementById('bar-grip'),
  valGforce: document.getElementById('val-gforce'),
  barGforce: document.getElementById('bar-gforce'),

  // Replay & Muscle Chart
  btnTogglePlay: document.getElementById('btn-toggle-play'),
  btnStepBack: document.getElementById('btn-step-back'),
  btnStepFwd: document.getElementById('btn-step-fwd'),
  slReplay: document.getElementById('sl-replay'),
  replayTime: document.getElementById('replay-time'),
  phaseBadge: document.getElementById('phase-badge'),
  speedBtns: document.querySelectorAll('.speed-btn'),
  muscleChartCanvas: document.getElementById('canvas-muscle-chart'),

  // Muscles Panel
  muscleGrid: document.getElementById('muscle-grid'),
  muscleInspector: document.getElementById('muscle-inspector'),

  // AI Coach
  coachCard: document.getElementById('coach-card'),
  coachTitle: document.getElementById('coach-title'),
  coachSummary: document.getElementById('coach-summary'),
  coachCauses: document.getElementById('coach-causes'),
  coachNext: document.getElementById('coach-next'),
  coachModeBtns: document.querySelectorAll('.coach-mode-btn'),

  // Right Controls
  selMistake: document.getElementById('sel-mistake'),
  mistakeDesc: document.getElementById('mistake-desc'),
  surfaceBtns: document.querySelectorAll('.surface-btn'),
  surfaceNote: document.getElementById('surface-note'),
  slopeBtns: document.querySelectorAll('.slope-btn'),
  btnResetRun: document.getElementById('btn-reset-run'),
  btnApplyDemo: document.getElementById('btn-apply-demo'),

  slEdge: document.getElementById('sl-edge'),
  slForeAft: document.getElementById('sl-foreaft'),
  slWeight: document.getElementById('sl-weight'),
  slAng: document.getElementById('sl-ang'),
  slKnee: document.getElementById('sl-knee'),
  slTorso: document.getElementById('sl-torso'),
  slWedge: document.getElementById('sl-wedge'),
  wedgeControl: document.getElementById('wedge-control'),

  outEdge: document.getElementById('out-edge'),
  outForeAft: document.getElementById('out-foreaft'),
  outWeight: document.getElementById('out-weight'),
  outAng: document.getElementById('out-ang'),
  outKnee: document.getElementById('out-knee'),
  outTorso: document.getElementById('out-torso'),
  outWedge: document.getElementById('out-wedge'),

  // Equipment Lab
  btnEqSnowboard: document.getElementById('btn-eq-snowboard'),
  btnEqSki: document.getElementById('btn-eq-ski'),
  btnEqExplode: document.getElementById('btn-eq-explode'),
  eqDisc: document.getElementById('eq-disc'),
  eqLevel: document.getElementById('eq-level'),
  eqHeight: document.getElementById('eq-height'),
  eqWeight: document.getElementById('eq-weight'),
  eqBoot: document.getElementById('eq-boot'),
  eqTerrain: document.getElementById('eq-terrain'),
  eqResult: document.getElementById('eq-result'),
  anatomyGrid: document.getElementById('anatomy-grid'),
  brandsGrid: document.getElementById('brands-grid'),

  // Safety
  safetyDisclaimer: document.getElementById('safety-disclaimer'),
  fisRulesGrid: document.getElementById('fis-rules-grid'),
  safetyChecklist: document.getElementById('safety-checklist'),
  safetyFalling: document.getElementById('safety-falling'),
  physicsAssumptions: document.getElementById('physics-assumptions'),
};

function getActiveLesson() {
  return CURRICULUM.find((l) => l.id === state.activeLessonId) || CURRICULUM[0];
}

// ==================== NAVIGATION ====================

function navigate(page) {
  state.page = page;
  const meta = PAGE_META[page] || PAGE_META.dashboard;
  dom.headerKicker.textContent = meta.kicker;
  dom.headerTitle.textContent = meta.title;

  dom.navBtns.forEach((b) => b.classList.toggle('active', b.dataset.page === page));

  const isLab = page === 'ski' || page === 'snowboard' || page === 'sandbox';
  dom.pageDashboard.classList.toggle('hidden', page !== 'dashboard');
  dom.pageLab.classList.toggle('hidden', !isLab);
  dom.pageEquipment.classList.toggle('hidden', page !== 'equipment');
  dom.pageSafety.classList.toggle('hidden', page !== 'safety');

  dom.headerDiscSwitch.classList.toggle('hidden', page !== 'sandbox');
  dom.headerModeSwitch.classList.toggle('hidden', !isLab);

  if (page === 'ski') {
    setDiscipline('ski', false);
    dom.labBanner.classList.remove('hidden');
    dom.curriculumPanel.classList.remove('hidden');
    dom.labGrid.classList.remove('sandbox-only');
    dom.bannerKicker.textContent = 'LEARNING PATH / SKI (VÁN ĐÔI)';
    dom.bannerTitle.textContent = 'Master the two edges.';
    dom.bannerDesc.textContent = 'Từ tư thế chuẩn, phanh chữ V (Snowplow) đến Carving & Race Line.';
  } else if (page === 'snowboard') {
    setDiscipline('snowboard', false);
    dom.labBanner.classList.remove('hidden');
    dom.curriculumPanel.classList.remove('hidden');
    dom.labGrid.classList.remove('sandbox-only');
    dom.bannerKicker.textContent = 'LEARNING PATH / SNOWBOARD (VÁN ĐƠN)';
    dom.bannerTitle.textContent = 'Ride your own line.';
    dom.bannerDesc.textContent = 'Từ Falling Leaf, C-Turn, S-Turn liên hoàn đến Dynamic & Euro Carving.';
  } else if (page === 'sandbox') {
    dom.labBanner.classList.add('hidden');
    dom.curriculumPanel.classList.add('hidden');
    dom.labGrid.classList.add('sandbox-only');
    setMode('manual');
  }

  dom.stanceGroup.classList.toggle('hidden', !(isLab && state.discipline === 'snowboard'));
  updateDashboardStats();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function updateDashboardStats() {
  const allStats = progress.getStats(CURRICULUM);
  dom.dashProgress.textContent = `${allStats.done}/${allStats.total} Bài`;
}

// ==================== JOINT CALLOUT LEADER LINES ====================

function renderJointLabels() {
  const svg = dom.jointOverlay;
  const pts = rider3D.getJointScreenPositions();
  if (!pts || !rider3D.showLabels) {
    svg.innerHTML = '';
    return;
  }

  const p = engine.params;
  const callouts = [
    { pt: pts.com, side: 'left', yTarget: 74, text: `Trọng tâm (CoM)` },
    { pt: pts.hip, side: 'right', yTarget: 96, text: `Gập hông ${Math.round(p.angulation * 100)}%` },
    { pt: pts.knee, side: 'left', yTarget: pts.h - 92, text: `Gối ${Math.round(p.kneeFlex * 100)}%` },
    { pt: pts.edge, side: 'right', yTarget: pts.h - 46, text: `Cạnh ${Math.round(p.edgeAngle)}°` },
  ];

  let html = '';
  for (const c of callouts) {
    if (!c.pt || !c.pt.visible) continue;
    const isLeft = c.side === 'left';
    const lx = isLeft ? 14 : pts.w - 14;
    const tx = isLeft ? 18 : pts.w - 18;
    const anchor = isLeft ? 'start' : 'end';
    const boxW = Math.max(108, c.text.length * 7.8 + 16);
    const boxX = isLeft ? lx : lx - boxW;
    const lineEndX = isLeft ? boxX + boxW : boxX;

    html += `
      <line x1="${c.pt.x.toFixed(1)}" y1="${c.pt.y.toFixed(1)}" x2="${lineEndX.toFixed(1)}" y2="${c.yTarget}"
            stroke="#2dd4bf" stroke-width="1.4" stroke-dasharray="3,2" opacity="0.85" />
      <circle cx="${c.pt.x.toFixed(1)}" cy="${c.pt.y.toFixed(1)}" r="3.5" fill="#2dd4bf" stroke="#0d151c" stroke-width="1.2" />
      <rect x="${boxX.toFixed(1)}" y="${c.yTarget - 14}" width="${boxW.toFixed(1)}" height="26" rx="4"
            fill="rgba(13,21,28,0.88)" stroke="rgba(45,212,191,0.55)" stroke-width="1" />
      <text x="${tx}" y="${c.yTarget + 4}" text-anchor="${anchor}" fill="#f1f5f9"
            font-family="DM Sans, sans-serif" font-size="14" font-weight="600">${c.text}</text>
    `;
  }
  svg.innerHTML = html;
}

// ==================== MUSCLES PANEL & REPLAY CHART ====================

function initMuscleButtons() {
  dom.muscleGrid.innerHTML = '';
  MUSCLE_GROUPS.forEach((m) => {
    const btn = document.createElement('button');
    btn.className = `muscle-btn ${m.id === state.selectedMuscleId ? 'selected' : ''}`;
    btn.dataset.muscle = m.id;
    btn.innerHTML = `
      <div class="muscle-btn-head">
        <span>${m.viName}</span>
        <span class="muscle-pct" id="mpct-${m.id}">0%</span>
      </div>
      <div class="metric-bar"><div id="mbar-${m.id}" style="width:0%; background:#10b981;"></div></div>
      <div class="muscle-delta" id="mdelta-${m.id}"></div>
    `;
    btn.addEventListener('click', () => {
      state.selectedMuscleId = m.id;
      document.querySelectorAll('.muscle-btn').forEach((b) => b.classList.toggle('selected', b.dataset.muscle === m.id));
      renderMuscleInspector();
    });
    dom.muscleGrid.appendChild(btn);
  });
}

function renderMuscleInspector(currentLoads = null, refLoads = null) {
  const m = MUSCLE_GROUPS.find((g) => g.id === state.selectedMuscleId) || MUSCLE_GROUPS[0];
  const pct = currentLoads ? currentLoads[m.id] : 0;
  const col = muscleLoadColor(pct);
  let compareLine = '';
  if (refLoads && state.activeMistakeId) {
    const diff = pct - refLoads[m.id];
    const sign = diff > 0 ? '+' : '';
    compareLine = `<p style="color:${diff > 10 ? '#ef4444' : '#2dd4bf'}; font-weight:700;">So sánh lỗi đang chọn: ${pct}% (${sign}${diff}% so với tư thế chuẩn ${refLoads[m.id]}%)</p>`;
  }

  dom.muscleInspector.innerHTML = `
    <h4>${m.viName} (${m.enName}) — Tải ước lượng: <span style="color:${col};">${pct}%</span></h4>
    ${compareLine}
    <p><strong>Vai trò trong cú cua:</strong> ${m.role}</p>
    <p><strong>Bài tập bổ trợ ngoài dốc:</strong> ${m.offSnowDrill}</p>
  `;
}

function updateMusclesUI() {
  const metrics = {
    gForce: engine.gForce,
    edgeGrip: engine.edgeGrip,
    edgePressureRel: engine.edgePressureRel,
    skidRatio: engine.skidRatio,
    carveQuality: engine.carveQuality,
  };
  const loads = muscleLoad(engine.params, metrics);
  const refLoads = rider3D.ghostParams ? muscleLoad(rider3D.ghostParams, metrics) : null;

  MUSCLE_GROUPS.forEach((m) => {
    const pct = loads[m.id];
    const col = muscleLoadColor(pct);
    const pctEl = document.getElementById(`mpct-${m.id}`);
    const barEl = document.getElementById(`mbar-${m.id}`);
    const deltaEl = document.getElementById(`mdelta-${m.id}`);
    if (pctEl) { pctEl.textContent = `${pct}%`; pctEl.style.color = col; }
    if (barEl) { barEl.style.width = `${pct}%`; barEl.style.background = col; }
    if (deltaEl) {
      if (refLoads && state.activeMistakeId) {
        const diff = pct - refLoads[m.id];
        const sign = diff > 0 ? '+' : '';
        deltaEl.textContent = `${sign}${diff}% vs chuẩn`;
        deltaEl.style.color = diff >= 12 ? '#ef4444' : diff <= -10 ? '#f59e0b' : '#2dd4bf';
      } else {
        deltaEl.textContent = '';
      }
    }
  });

  renderMuscleInspector(loads, refLoads);
}

function renderMuscleReplayChart() {
  const canvas = dom.muscleChartCanvas;
  const rect = canvas.getBoundingClientRect();
  if (rect.width < 20) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.floor(rect.width);
  const h = Math.floor(rect.height);
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
  }

  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  const frames = replay.frames;
  if (frames.length < 2) { ctx.restore(); return; }

  // Horizontal 50% & 80% guide lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1;
  [0.2, 0.5].forEach((frac) => {
    const y = h * frac;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  });

  const series = [
    { key: 'quadriceps', color: '#ef4444' },
    { key: 'coreObliques', color: '#facc15' },
    { key: 'glutes', color: '#2dd4bf' },
    { key: 'calves', color: '#38bdf8' },
  ];

  const maxIdx = Math.max(1, frames.length - 1);
  for (const s of series) {
    ctx.beginPath();
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 1.8;
    frames.forEach((f, i) => {
      const val = f.muscles ? f.muscles[s.key] : 20;
      const x = (i / maxIdx) * w;
      const y = h - 6 - (val / 100) * (h - 12);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  // Playhead cursor line
  const cx = (replay.cursor / maxIdx) * w;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();

  ctx.restore();
}

// ==================== CURRICULUM, MISTAKE & TELEMETRY ====================

function renderCurriculumList() {
  const lessons = CURRICULUM.filter((l) => l.discipline === state.discipline);
  const stats = progress.getStats(lessons);
  dom.progressLabel.textContent = `${stats.pct}%`;
  dom.progressText.textContent = `Hoàn thành ${stats.done}/${stats.total} bài`;
  dom.progressFill.style.width = `${stats.pct}%`;

  dom.lessonList.innerHTML = '';
  lessons.forEach((lesson) => {
    const lvl = LEVELS[lesson.level];
    const done = progress.isCompleted(lesson.id);
    const btn = document.createElement('button');
    btn.className = `lesson-item ${lesson.id === state.activeLessonId ? 'active' : ''}`;
    btn.innerHTML = `
      <div class="lesson-item-top">
        <span class="lesson-name">${done ? '✅ ' : ''}${lesson.shortTitle}</span>
        <span class="badge ${lvl.badgeClass}">${lvl.label}</span>
      </div>
    `;
    btn.addEventListener('click', () => selectLesson(lesson.id));
    dom.lessonList.appendChild(btn);
  });
}

function renderLessonDetail() {
  const lesson = getActiveLesson();
  dom.detailTitle.textContent = lesson.title;
  dom.detailSummary.textContent = `${lesson.goal} — ${lesson.summary}`;

  dom.detailMechanics.innerHTML = '';
  lesson.bodyMechanics.forEach((line) => {
    const li = document.createElement('li');
    li.textContent = line;
    dom.detailMechanics.appendChild(li);
  });

  dom.detailImpact.textContent = lesson.trajectoryImpact;
  dom.detailDrill.innerHTML = `<strong>${lesson.drill}</strong><br/><em>Tiêu chí: ${lesson.criteria}</em>`;

  const done = progress.isCompleted(lesson.id);
  dom.btnMarkDone.classList.toggle('active', done);
  dom.btnMarkDone.textContent = done ? '✅ Đã hoàn thành bài này' : '✓ Đánh dấu hoàn thành bài này';
}

function renderMistakeSelector() {
  const mistakes = getMistakesForDiscipline(state.discipline);
  dom.selMistake.innerHTML = '<option value="">-- Tư thế chuẩn (Không lỗi) --</option>';
  mistakes.forEach((m) => {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = `⚠ ${m.name}`;
    dom.selMistake.appendChild(opt);
  });
  dom.selMistake.value = state.activeMistakeId;
  updateMistakeDescription();
}

function updateMistakeDescription() {
  const m = getMistakeById(state.activeMistakeId);
  if (!m) {
    dom.mistakeDesc.textContent = 'Đang chạy tư thế chuẩn. Chọn một lỗi để so sánh Ghost Rider & mức quá tải cơ.';
  } else {
    dom.mistakeDesc.innerHTML = `<strong>Nguyên nhân:</strong> ${m.explanation}<br/><strong>Đường trượt:</strong> ${m.trajectoryEffect}`;
  }
}

function selectLesson(lessonId) {
  state.activeLessonId = lessonId;
  state.activeMistakeId = '';
  state.demoTime = 0;
  setMode('demo');
  setPlaying(true);

  const lesson = getActiveLesson();
  engine.reset();
  replay.clear();
  engine.setParams({
    discipline: state.discipline,
    snowSurface: lesson.snowSurface || 'groomed',
    slopeAngle: lesson.slopeAngle,
    ...lesson.demoProgram(0),
  });

  renderCurriculumList();
  renderLessonDetail();
  renderMistakeSelector();
  syncSlidersFromEngine();
  syncSlopeButtons(engine.params.slopeAngle);
  syncSurfaceButtons(engine.params.snowSurface);
}

function setDiscipline(discipline, forceSelect = true) {
  const changed = state.discipline !== discipline;
  state.discipline = discipline;
  engine.setParams({ discipline });

  dom.btnSki.classList.toggle('active', discipline === 'ski');
  dom.btnSnowboard.classList.toggle('active', discipline === 'snowboard');
  dom.wedgeControl.classList.toggle('hidden', discipline !== 'ski');

  const isLab = state.page === 'ski' || state.page === 'snowboard' || state.page === 'sandbox';
  dom.stanceGroup.classList.toggle('hidden', !(isLab && discipline === 'snowboard'));

  if (changed || forceSelect) {
    const first = CURRICULUM.find((l) => l.discipline === discipline);
    if (first) selectLesson(first.id);
  }
}

function setMode(mode) {
  state.mode = mode;
  dom.btnModeDemo.classList.toggle('active', mode === 'demo');
  dom.btnModeDemo.classList.toggle('teal-active', mode === 'demo');
  dom.btnModeManual.classList.toggle('active', mode === 'manual');
}

function setPlaying(val) {
  state.playing = val;
  dom.btnTogglePlay.textContent = val ? '⏸ Dừng' : '▶ Phát';
  dom.btnTogglePlay.classList.toggle('active', val);
}

function syncSlidersFromEngine() {
  const p = engine.params;
  dom.slEdge.value = Math.round(p.edgeAngle);
  dom.slForeAft.value = Math.round(p.foreAft * 100);
  dom.slWeight.value = Math.round(p.weightShift * 100);
  dom.slAng.value = Math.round(p.angulation * 100);
  dom.slKnee.value = Math.round(p.kneeFlex * 100);
  dom.slTorso.value = Math.round(p.torsoRotation * 100);
  dom.slWedge.value = Math.round(p.wedgeAngle);

  dom.outEdge.textContent = `${Math.round(p.edgeAngle) > 0 ? '+' : ''}${Math.round(p.edgeAngle)}°`;
  dom.outForeAft.textContent = `${Math.round(p.foreAft * 100) > 0 ? '+' : ''}${Math.round(p.foreAft * 100)}%`;
  dom.outWeight.textContent = `${Math.round(p.weightShift * 100) > 0 ? '+' : ''}${Math.round(p.weightShift * 100)}%`;
  dom.outAng.textContent = `${Math.round(p.angulation * 100) > 0 ? '+' : ''}${Math.round(p.angulation * 100)}%`;
  dom.outKnee.textContent = `${Math.round(p.kneeFlex * 100)}%`;
  dom.outTorso.textContent = `${Math.round(p.torsoRotation * 100) > 0 ? '+' : ''}${Math.round(p.torsoRotation * 100)}%`;
  dom.outWedge.textContent = `${Math.round(p.wedgeAngle)}°`;
}

function syncSlopeButtons(angle) {
  dom.slopeBtns.forEach((btn) => {
    const val = Number(btn.dataset.slope);
    btn.classList.remove('active-green', 'active-blue', 'active-black');
    if (val === angle || (angle < 18 && val === 12) || (angle >= 18 && angle < 30 && val === 22) || (angle >= 30 && val === 34)) {
      if (val === 12) btn.classList.add('active-green');
      if (val === 22) btn.classList.add('active-blue');
      if (val === 34) btn.classList.add('active-black');
    }
  });
}

function syncSurfaceButtons(surfaceId) {
  dom.surfaceBtns.forEach((b) => b.classList.toggle('active', b.dataset.surface === surfaceId));
  dom.surfaceNote.textContent = getSnowSurface(surfaceId).note;
}

function updateTelemetryAndCoach() {
  const p = engine.params;
  dom.hudEdge.textContent = `${engine.activeEdgeLabel} · Dốc ${p.slopeAngle}°`;

  // 4 Primary Metrics with fixed semantic colors (Teal = good/carving, Orange = adjust/skid, Red = danger)
  const absEdge = Math.abs(p.edgeAngle);
  dom.valEdge.textContent = `${Math.round(p.edgeAngle) > 0 ? '+' : ''}${Math.round(p.edgeAngle)}°`;
  dom.barEdge.style.width = `${Math.min(100, (absEdge / 62) * 100)}%`;

  if (engine.turnRadius < 80) {
    dom.valRadius.textContent = `${engine.turnRadius.toFixed(1)} m`;
    dom.barRadius.style.width = `${Math.max(10, Math.min(100, (1 - engine.turnRadius / 60) * 100))}%`;
  } else {
    dom.valRadius.textContent = 'Thẳng';
    dom.barRadius.style.width = '6%';
  }

  const forePct = Math.round(p.foreAft * 100);
  dom.valForeAft.textContent = `${forePct > 0 ? '+' : ''}${forePct}%`;
  dom.valForeAft.className = `metric-value ${forePct < -22 ? 'sem-danger' : forePct >= 10 ? 'sem-good' : 'sem-warn'}`;
  dom.barForeAft.style.width = `${Math.min(100, Math.abs(forePct))}%`;
  dom.barForeAft.style.background = forePct < -22 ? 'var(--red)' : forePct >= 10 ? 'var(--teal)' : 'var(--amber)';

  let modeLabel = 'Ổn định';
  let modeClass = 'sem-good';
  let modeColor = 'var(--teal)';
  if (engine.catchEdgeRisk > 0.45) {
    modeLabel = 'Nguy hiểm!'; modeClass = 'sem-danger'; modeColor = 'var(--red)';
  } else if (engine.backseatRisk > 0.4) {
    modeLabel = 'Ngả sau!'; modeClass = 'sem-danger'; modeColor = 'var(--red)';
  } else if (engine.carveQuality > 0.55) {
    modeLabel = 'Carving'; modeClass = 'sem-good'; modeColor = 'var(--teal)';
  } else if (engine.skidRatio > 0.38) {
    modeLabel = 'Trượt ngang'; modeClass = 'sem-warn'; modeColor = 'var(--amber)';
  }
  dom.valMode.textContent = modeLabel;
  dom.valMode.className = `metric-value ${modeClass}`;
  dom.barMode.style.width = '100%';
  dom.barMode.style.background = modeColor;

  // Extra 4 Metrics
  const speedKmh = engine.speed * 3.6;
  dom.valSpeed.textContent = `${speedKmh.toFixed(1)} km/h`;
  dom.barSpeed.style.width = `${Math.min(100, (speedKmh / 75) * 100)}%`;

  const absDrift = Math.abs(engine.driftAngleDeg);
  dom.valDrift.textContent = `${absDrift.toFixed(1)}°`;
  dom.barDrift.style.width = `${Math.min(100, (absDrift / 35) * 100)}%`;

  const gripPct = Math.round(engine.edgeGrip * 100);
  dom.valGrip.textContent = `${gripPct}%`;
  dom.barGrip.style.width = `${gripPct}%`;

  dom.valGforce.textContent = `${engine.gForce.toFixed(2)}G`;
  dom.barGforce.style.width = `${Math.min(100, ((engine.gForce - 0.8) / 1.8) * 100)}%`;

  // Replay UI
  const info = replay.getProgressInfo();
  dom.slReplay.max = info.max;
  dom.slReplay.value = info.index;
  dom.replayTime.textContent = `${replay.isReplayMode ? 'Replay' : 'Live'}: ${info.timeSec.toFixed(2)}s (Frame ${info.index}/${info.max})`;
  dom.phaseBadge.textContent = engine.turnPhase.name;

  // Muscles Panel + Replay Sparkline
  updateMusclesUI();
  renderMuscleReplayChart();

  // AI Coach
  const activeMistake = getMistakeById(state.activeMistakeId);
  const analysis = analyzeRun(engine, state.coachMode, activeMistake);
  dom.coachCard.className = `coach-card status-${analysis.status}`;
  dom.coachTitle.textContent = analysis.title;
  dom.coachSummary.textContent = analysis.summary;
  dom.coachCauses.innerHTML = '';
  analysis.bullets.forEach((b) => {
    const div = document.createElement('div');
    div.textContent = `• ${b}`;
    dom.coachCauses.appendChild(div);
  });
  dom.coachNext.textContent = analysis.nextSuggestion;
}

// ==================== EQUIPMENT & SAFETY ====================

function renderEquipmentLab() {
  const disc = dom.eqDisc.value;
  equip3D.discipline = disc;
  dom.btnEqSnowboard.classList.toggle('active', disc === 'snowboard');
  dom.btnEqSki.classList.toggle('active', disc === 'ski');

  const match = calculateEquipmentMatch({
    discipline: disc,
    heightCm: dom.eqHeight.value,
    weightKg: dom.eqWeight.value,
    bootEu: dom.eqBoot.value,
    level: dom.eqLevel.value,
    terrain: dom.eqTerrain.value,
  });

  dom.eqResult.innerHTML = `
    <div><strong>Chiều dài ván gợi ý:</strong> ${match.lengthRange}</div>
    <div><strong>Bề rộng (Waist):</strong> ${match.widthRec}</div>
    <div><strong>Camber Profile:</strong> ${match.profileRec}</div>
    <div><strong>Độ cứng (Flex):</strong> ${match.flexRec}</div>
    <div><strong>Gợi ý bổ sung:</strong> ${match.extra}</div>
    <div style="color:var(--muted); margin-top:4px;"><em>${match.note}</em></div>
  `;

  dom.anatomyGrid.innerHTML = '';
  (EQUIPMENT_ANATOMY[disc] || []).forEach((item) => {
    const card = document.createElement('div');
    card.className = 'info-card';
    card.innerHTML = `<h4>${item.name}</h4><p>${item.desc}</p>`;
    dom.anatomyGrid.appendChild(card);
  });

  dom.brandsGrid.innerHTML = '';
  REFERENCE_BRANDS.forEach((b) => {
    const card = document.createElement('div');
    card.className = 'info-card';
    card.innerHTML = `<h4>${b.name}</h4><p>${b.focus}</p>`;
    dom.brandsGrid.appendChild(card);
  });
}

function renderSafetyAcademy() {
  dom.safetyDisclaimer.textContent = SAFETY_SECTIONS.disclaimer;
  dom.fisRulesGrid.innerHTML = '';
  SAFETY_SECTIONS.fisRules.forEach((r) => {
    const card = document.createElement('div');
    card.className = 'info-card';
    card.innerHTML = `<span class="rule-num">QUY TẮC ${r.num}</span><h4>${r.title}</h4><p>${r.desc}</p>`;
    dom.fisRulesGrid.appendChild(card);
  });

  dom.safetyChecklist.innerHTML = '';
  SAFETY_SECTIONS.preRunChecklist.forEach((item) => {
    const li = document.createElement('li');
    li.textContent = item;
    dom.safetyChecklist.appendChild(li);
  });

  dom.safetyFalling.innerHTML = '';
  SAFETY_SECTIONS.fallingSafely.forEach((f) => {
    const div = document.createElement('div');
    div.className = 'info-card';
    div.innerHTML = `<h4>${f.title}</h4><p>${f.tips}</p>`;
    dom.safetyFalling.appendChild(div);
  });

  dom.physicsAssumptions.innerHTML = '';
  PHYSICS_ASSUMPTIONS.forEach((a) => {
    const li = document.createElement('li');
    li.textContent = a;
    dom.physicsAssumptions.appendChild(li);
  });
}

// ==================== EVENTS ====================

dom.navBtns.forEach((btn) => btn.addEventListener('click', () => navigate(btn.dataset.page)));
dom.dashStartSki.addEventListener('click', () => navigate('ski'));
dom.dashCardSki.addEventListener('click', () => navigate('ski'));
dom.dashCardSb.addEventListener('click', () => navigate('snowboard'));
dom.dashOpenSandbox.addEventListener('click', () => navigate('sandbox'));
dom.dashOpenEquip.addEventListener('click', () => navigate('equipment'));
dom.dashOpenSafety.addEventListener('click', () => navigate('safety'));
dom.btnGotoSandbox.addEventListener('click', () => navigate('sandbox'));

dom.btnSki.addEventListener('click', () => setDiscipline('ski', true));
dom.btnSnowboard.addEventListener('click', () => setDiscipline('snowboard', true));

dom.btnRegular.addEventListener('click', () => {
  engine.setParams({ stance: 'regular' });
  dom.btnRegular.classList.add('active', 'teal-active');
  dom.btnGoofy.classList.remove('active', 'teal-active');
});
dom.btnGoofy.addEventListener('click', () => {
  engine.setParams({ stance: 'goofy' });
  dom.btnGoofy.classList.add('active', 'teal-active');
  dom.btnRegular.classList.remove('active', 'teal-active');
});

dom.btnModeDemo.addEventListener('click', () => setMode('demo'));
dom.btnModeManual.addEventListener('click', () => setMode('manual'));

dom.btnMarkDone.addEventListener('click', () => {
  progress.toggle(state.activeLessonId);
  renderCurriculumList();
  renderLessonDetail();
  updateDashboardStats();
});

// Single Camera Dropdown
dom.selCamera.addEventListener('change', () => {
  rider3D.setCameraPreset(dom.selCamera.value);
});

// Layer Toggles (Muscles / Skeleton / Physics / Ghost / Joint Labels)
dom.btnMuscles.addEventListener('click', () => {
  rider3D.showMuscles = !rider3D.showMuscles;
  if (rider3D.showMuscles) {
    rider3D.showSkeleton = false;
    dom.btnSkeleton.classList.remove('active');
  }
  dom.btnMuscles.classList.toggle('active', rider3D.showMuscles);
});

dom.btnSkeleton.addEventListener('click', () => {
  rider3D.showSkeleton = !rider3D.showSkeleton;
  if (rider3D.showSkeleton) {
    rider3D.showMuscles = false;
    dom.btnMuscles.classList.remove('active');
  }
  dom.btnSkeleton.classList.toggle('active', rider3D.showSkeleton);
});

dom.btnVectors.addEventListener('click', () => {
  rider3D.showVectors = !rider3D.showVectors;
  dom.btnVectors.classList.toggle('active', rider3D.showVectors);
});

dom.btnGhost.addEventListener('click', () => {
  rider3D.showGhost = !rider3D.showGhost;
  dom.btnGhost.classList.toggle('active', rider3D.showGhost);
});

dom.btnLabels.addEventListener('click', () => {
  rider3D.showLabels = !rider3D.showLabels;
  dom.btnLabels.classList.toggle('active', rider3D.showLabels);
  if (!rider3D.showLabels) dom.jointOverlay.innerHTML = '';
});

dom.btnMoreMetrics.addEventListener('click', () => {
  state.showExtraMetrics = !state.showExtraMetrics;
  dom.metricsExtra.classList.toggle('hidden', !state.showExtraMetrics);
  dom.btnMoreMetrics.textContent = state.showExtraMetrics
    ? 'Thu gọn chỉ số phụ ▲'
    : 'Xem thêm chỉ số (Tốc độ, Drift, Độ bám, Lực G) ▼';
});

dom.btnClearTrail.addEventListener('click', () => { engine.trail = []; });

// Replay
dom.btnTogglePlay.addEventListener('click', () => setPlaying(!state.playing));
dom.btnStepBack.addEventListener('click', () => {
  setPlaying(false);
  replay.stepFrame(-1, engine);
  syncSlidersFromEngine();
  updateTelemetryAndCoach();
});
dom.btnStepFwd.addEventListener('click', () => {
  setPlaying(false);
  replay.stepFrame(1, engine);
  syncSlidersFromEngine();
  updateTelemetryAndCoach();
});
dom.slReplay.addEventListener('input', () => {
  setPlaying(false);
  replay.seek(Number(dom.slReplay.value), engine);
  syncSlidersFromEngine();
  updateTelemetryAndCoach();
});
dom.speedBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    dom.speedBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    replay.playbackSpeed = Number(btn.dataset.speed);
  });
});

dom.coachModeBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    dom.coachModeBtns.forEach((b) => b.classList.remove('active', 'teal-active'));
    btn.classList.add('active', 'teal-active');
    state.coachMode = btn.dataset.coach;
    updateTelemetryAndCoach();
  });
});

dom.selMistake.addEventListener('change', () => {
  state.activeMistakeId = dom.selMistake.value;
  updateMistakeDescription();
  if (state.activeMistakeId) {
    rider3D.showGhost = true;
    dom.btnGhost.classList.add('active');
    rider3D.showMuscles = true;
    dom.btnMuscles.classList.add('active');
  } else {
    engine.setParams({ aFrame: 0 });
  }
});

dom.surfaceBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    engine.setParams({ snowSurface: btn.dataset.surface });
    syncSurfaceButtons(btn.dataset.surface);
  });
});

dom.slopeBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const angle = Number(btn.dataset.slope);
    engine.setParams({ slopeAngle: angle });
    syncSlopeButtons(angle);
  });
});

dom.btnResetRun.addEventListener('click', () => {
  engine.reset();
  replay.clear();
  state.demoTime = 0;
});

dom.btnApplyDemo.addEventListener('click', () => selectLesson(state.activeLessonId));

function bindSlider(el, handler) {
  el.addEventListener('input', () => {
    if (state.mode !== 'manual') setMode('manual');
    replay.isReplayMode = false;
    handler(Number(el.value));
    syncSlidersFromEngine();
  });
}

bindSlider(dom.slEdge, (v) => engine.setParams({ edgeAngle: v }));
bindSlider(dom.slForeAft, (v) => engine.setParams({ foreAft: v / 100 }));
bindSlider(dom.slWeight, (v) => engine.setParams({ weightShift: v / 100 }));
bindSlider(dom.slAng, (v) => engine.setParams({ angulation: v / 100 }));
bindSlider(dom.slKnee, (v) => engine.setParams({ kneeFlex: v / 100 }));
bindSlider(dom.slTorso, (v) => engine.setParams({ torsoRotation: v / 100 }));
bindSlider(dom.slWedge, (v) => engine.setParams({ wedgeAngle: v }));

dom.btnEqSnowboard.addEventListener('click', () => { dom.eqDisc.value = 'snowboard'; renderEquipmentLab(); });
dom.btnEqSki.addEventListener('click', () => { dom.eqDisc.value = 'ski'; renderEquipmentLab(); });
dom.btnEqExplode.addEventListener('click', () => {
  equip3D.exploded = !equip3D.exploded;
  dom.btnEqExplode.classList.toggle('active', equip3D.exploded);
});
[dom.eqDisc, dom.eqLevel, dom.eqHeight, dom.eqWeight, dom.eqBoot, dom.eqTerrain].forEach((el) => {
  el.addEventListener('input', renderEquipmentLab);
  el.addEventListener('change', renderEquipmentLab);
});

// ==================== MAIN LOOP ====================

let lastTs = performance.now();
let uiAccum = 0;

function tick(now) {
  const rawDt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;

  const isLab = state.page === 'ski' || state.page === 'snowboard' || state.page === 'sandbox';

  if (isLab) {
    const simDt = rawDt * replay.playbackSpeed;

    if (state.playing) {
      if (replay.isReplayMode) {
        replay.advanceReplay(rawDt, engine);
        syncSlidersFromEngine();
      } else {
        const lesson = getActiveLesson();
        state.demoTime += simDt;
        let ideal = {
          discipline: state.discipline,
          stance: engine.params.stance,
          snowSurface: engine.params.snowSurface,
          ...lesson.demoProgram(state.demoTime),
        };
        if (state.discipline === 'snowboard' && engine.params.stance === 'goofy') {
          ideal = {
            ...ideal,
            edgeAngle: -ideal.edgeAngle,
            weightShift: -ideal.weightShift,
            angulation: -ideal.angulation,
            torsoRotation: -ideal.torsoRotation,
          };
        }
        rider3D.ghostParams = ideal;

        if (state.mode === 'demo') {
          const activeMistake = getMistakeById(state.activeMistakeId);
          const applied = activeMistake ? activeMistake.apply(ideal, engine) : ideal;
          engine.setParams(applied);
          syncSlidersFromEngine();
        } else if (state.activeMistakeId) {
          const activeMistake = getMistakeById(state.activeMistakeId);
          if (activeMistake) {
            engine.setParams(activeMistake.apply(engine.params, engine));
            syncSlidersFromEngine();
          }
        }

        engine.step(simDt);
        replay.record(engine, simDt);
      }
    }

    rider3D.render(engine, state.playing ? simDt : 0);
    renderJointLabels();
    slopeMap.render(engine);

    uiAccum += rawDt;
    if (uiAccum >= 0.08) {
      uiAccum = 0;
      updateTelemetryAndCoach();
    }
  } else if (state.page === 'equipment') {
    equip3D.render(rawDt);
  }

  requestAnimationFrame(tick);
}

// Init
initMuscleButtons();
renderSafetyAcademy();
renderEquipmentLab();
selectLesson('ski-stance');
navigate('dashboard');
requestAnimationFrame(tick);
