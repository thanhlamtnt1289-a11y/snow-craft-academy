import { SnowPhysicsEngine, PHYSICS_ASSUMPTIONS } from './engine/physics.js';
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
  page: 'dashboard', // 'dashboard' | 'ski' | 'snowboard' | 'sandbox' | 'equipment' | 'safety'
  discipline: 'ski',
  mode: 'demo',
  playing: true,
  activeLessonId: 'ski-stance',
  activeMistakeId: '',
  coachMode: 'learning',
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

  // Dashboard buttons
  dashStartSki: document.getElementById('dash-start-ski'),
  dashCardSki: document.getElementById('dash-card-ski'),
  dashCardSb: document.getElementById('dash-card-sb'),
  dashOpenSandbox: document.getElementById('dash-open-sandbox'),
  dashOpenEquip: document.getElementById('dash-open-equip'),
  dashOpenSafety: document.getElementById('dash-open-safety'),
  dashProgress: document.getElementById('dash-progress'),

  // Lab Banner & Layout
  labBanner: document.getElementById('lab-banner'),
  bannerKicker: document.getElementById('banner-kicker'),
  bannerTitle: document.getElementById('banner-title'),
  bannerDesc: document.getElementById('banner-desc'),
  btnGotoSandbox: document.getElementById('btn-goto-sandbox'),
  labGrid: document.getElementById('lab-grid'),
  curriculumPanel: document.getElementById('curriculum-panel'),

  // Topbar controls
  btnSki: document.getElementById('btn-ski'),
  btnSnowboard: document.getElementById('btn-snowboard'),
  stanceGroup: document.getElementById('stance-group'),
  btnRegular: document.getElementById('btn-regular'),
  btnGoofy: document.getElementById('btn-goofy'),
  btnModeDemo: document.getElementById('btn-mode-demo'),
  btnModeManual: document.getElementById('btn-mode-manual'),

  // Curriculum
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

  // 3D Controls & HUD
  hudEdge: document.getElementById('hud-edge'),
  camBtns: document.querySelectorAll('.cam-btn'),
  btnSkeleton: document.getElementById('btn-skeleton'),
  btnVectors: document.getElementById('btn-vectors'),
  btnGhost: document.getElementById('btn-ghost'),
  btnClearTrail: document.getElementById('btn-clear-trail'),

  // Replay
  btnTogglePlay: document.getElementById('btn-toggle-play'),
  btnStepBack: document.getElementById('btn-step-back'),
  btnStepFwd: document.getElementById('btn-step-fwd'),
  slReplay: document.getElementById('sl-replay'),
  replayTime: document.getElementById('replay-time'),
  phaseBadge: document.getElementById('phase-badge'),
  speedBtns: document.querySelectorAll('.speed-btn'),

  // Telemetry
  valSpeed: document.getElementById('val-speed'),
  barSpeed: document.getElementById('bar-speed'),
  valRadius: document.getElementById('val-radius'),
  barRadius: document.getElementById('bar-radius'),
  valDrift: document.getElementById('val-drift'),
  barDrift: document.getElementById('bar-drift'),
  valGrip: document.getElementById('val-grip'),
  barGrip: document.getElementById('bar-grip'),
  valCarve: document.getElementById('val-carve'),
  barCarve: document.getElementById('bar-carve'),
  valSkid: document.getElementById('val-skid'),
  barSkid: document.getElementById('bar-skid'),
  valGforce: document.getElementById('val-gforce'),
  barGforce: document.getElementById('bar-gforce'),

  // Coach
  coachCard: document.getElementById('coach-card'),
  coachTitle: document.getElementById('coach-title'),
  coachSummary: document.getElementById('coach-summary'),
  coachCauses: document.getElementById('coach-causes'),
  coachNext: document.getElementById('coach-next'),
  coachModeBtns: document.querySelectorAll('.coach-mode-btn'),

  // Mistake, Surface, Sliders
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

  // Header controls visibility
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
    dom.btnGotoSandbox.classList.remove('hidden');
  } else if (page === 'snowboard') {
    setDiscipline('snowboard', false);
    dom.labBanner.classList.remove('hidden');
    dom.curriculumPanel.classList.remove('hidden');
    dom.labGrid.classList.remove('sandbox-only');
    dom.bannerKicker.textContent = 'LEARNING PATH / SNOWBOARD (VÁN ĐƠN)';
    dom.bannerTitle.textContent = 'Ride your own line.';
    dom.bannerDesc.textContent = 'Từ Falling Leaf, C-Turn, S-Turn liên hoàn đến Dynamic & Euro Carving.';
    dom.btnGotoSandbox.classList.remove('hidden');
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

// ==================== CURRICULUM & MISTAKE UI ====================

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
    dom.mistakeDesc.textContent = 'Đang chạy tư thế chuẩn. Chọn một lỗi sai để đối chiếu với Ghost Rider màu xanh.';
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
  dom.btnModeDemo.classList.toggle('cyan-active', mode === 'demo');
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
  dom.hudEdge.textContent = `${engine.activeEdgeLabel} · ${engine.turnPhase.name}${rider3D.showGhost ? ' · Ghost ON' : ''}`;

  const speedKmh = engine.speed * 3.6;
  dom.valSpeed.textContent = `${speedKmh.toFixed(1)} km/h`;
  dom.barSpeed.style.width = `${Math.min(100, (speedKmh / 75) * 100)}%`;

  if (engine.turnRadius < 80) {
    dom.valRadius.textContent = `${engine.turnRadius.toFixed(1)} m`;
    dom.barRadius.style.width = `${Math.max(10, Math.min(100, (1 - engine.turnRadius / 60) * 100))}%`;
  } else {
    dom.valRadius.textContent = 'Thẳng';
    dom.barRadius.style.width = '5%';
  }

  const absDrift = Math.abs(engine.driftAngleDeg);
  dom.valDrift.textContent = `${absDrift.toFixed(1)}°`;
  dom.barDrift.style.width = `${Math.min(100, (absDrift / 35) * 100)}%`;

  const gripPct = Math.round(engine.edgeGrip * 100);
  dom.valGrip.textContent = `${gripPct}%`;
  dom.barGrip.style.width = `${gripPct}%`;

  const carvePct = Math.round(engine.carveQuality * 100);
  dom.valCarve.textContent = `${carvePct}%`;
  dom.barCarve.style.width = `${carvePct}%`;

  const skidPct = Math.round(engine.skidRatio * 100);
  dom.valSkid.textContent = `${skidPct}%`;
  dom.barSkid.style.width = `${skidPct}%`;

  dom.valGforce.textContent = `${engine.gForce.toFixed(2)}G`;
  dom.barGforce.style.width = `${Math.min(100, ((engine.gForce - 0.8) / 1.8) * 100)}%`;

  const info = replay.getProgressInfo();
  dom.slReplay.max = info.max;
  dom.slReplay.value = info.index;
  dom.replayTime.textContent = `${replay.isReplayMode ? 'Replay' : 'Live'}: ${info.timeSec.toFixed(2)}s (Frame ${info.index}/${info.max})`;
  dom.phaseBadge.textContent = engine.turnPhase.name;
  dom.phaseBadge.style.color = engine.turnPhase.color;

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
    <div style="font-size:11px; color:#8fa2af; margin-top:4px;"><em>${match.note}</em></div>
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
  dom.btnRegular.classList.add('active', 'cyan-active');
  dom.btnGoofy.classList.remove('active', 'cyan-active');
});
dom.btnGoofy.addEventListener('click', () => {
  engine.setParams({ stance: 'goofy' });
  dom.btnGoofy.classList.add('active', 'cyan-active');
  dom.btnRegular.classList.remove('active', 'cyan-active');
});

dom.btnModeDemo.addEventListener('click', () => setMode('demo'));
dom.btnModeManual.addEventListener('click', () => setMode('manual'));

dom.btnMarkDone.addEventListener('click', () => {
  progress.toggle(state.activeLessonId);
  renderCurriculumList();
  renderLessonDetail();
  updateDashboardStats();
});

dom.camBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    dom.camBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    rider3D.setCameraPreset(btn.dataset.cam);
  });
});

dom.btnSkeleton.addEventListener('click', () => {
  rider3D.showSkeleton = !rider3D.showSkeleton;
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

dom.btnClearTrail.addEventListener('click', () => { engine.trail = []; });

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
    dom.coachModeBtns.forEach((b) => b.classList.remove('active', 'cyan-active'));
    btn.classList.add('active', 'cyan-active');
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
renderSafetyAcademy();
renderEquipmentLab();
selectLesson('ski-stance');
navigate('dashboard');
requestAnimationFrame(tick);
