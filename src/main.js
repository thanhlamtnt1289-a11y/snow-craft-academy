import { SnowPhysicsEngine } from './engine/physics.js';
import { Rider3DRenderer } from './render/rider3d.js';
import { SlopeMapRenderer } from './render/slopeMap.js';
import { CURRICULUM, LEVELS } from './data/curriculum.js';

const engine = new SnowPhysicsEngine();
const rider3D = new Rider3DRenderer(document.getElementById('canvas-3d'));
const slopeMap = new SlopeMapRenderer(document.getElementById('canvas-map'));

// App state
const state = {
  discipline: 'ski',
  mode: 'demo', // 'demo' | 'manual'
  playing: true,
  activeLessonId: 'ski-stance',
  demoTime: 0,
};

// DOM References
const dom = {
  btnSki: document.getElementById('btn-ski'),
  btnSnowboard: document.getElementById('btn-snowboard'),
  stanceGroup: document.getElementById('stance-group'),
  btnRegular: document.getElementById('btn-regular'),
  btnGoofy: document.getElementById('btn-goofy'),
  btnModeDemo: document.getElementById('btn-mode-demo'),
  btnModeManual: document.getElementById('btn-mode-manual'),
  modeIndicator: document.getElementById('mode-indicator'),
  btnTogglePlay: document.getElementById('btn-toggle-play'),
  btnResetRun: document.getElementById('btn-reset-run'),
  btnApplyDemo: document.getElementById('btn-apply-demo'),
  btnClearTrail: document.getElementById('btn-clear-trail'),
  btnVectors: document.getElementById('btn-vectors'),
  camButtons: document.querySelectorAll('.cam-btn'),
  slopeButtons: document.querySelectorAll('.slope-btn'),

  lessonList: document.getElementById('lesson-list'),
  detailTitle: document.getElementById('detail-title'),
  detailSummary: document.getElementById('detail-summary'),
  detailMechanics: document.getElementById('detail-mechanics'),
  detailImpact: document.getElementById('detail-impact'),
  mistakeTitle: document.getElementById('mistake-title'),
  mistakeDesc: document.getElementById('mistake-desc'),
  btnTryMistake: document.getElementById('btn-try-mistake'),

  // Sliders
  slEdge: document.getElementById('sl-edge'),
  slForeAft: document.getElementById('sl-foreaft'),
  slWeight: document.getElementById('sl-weight'),
  slAng: document.getElementById('sl-ang'),
  slKnee: document.getElementById('sl-knee'),
  slTorso: document.getElementById('sl-torso'),
  slWedge: document.getElementById('sl-wedge'),
  wedgeControl: document.getElementById('wedge-control'),

  // Slider outputs
  outEdge: document.getElementById('out-edge'),
  outForeAft: document.getElementById('out-foreaft'),
  outWeight: document.getElementById('out-weight'),
  outAng: document.getElementById('out-ang'),
  outKnee: document.getElementById('out-knee'),
  outTorso: document.getElementById('out-torso'),
  outWedge: document.getElementById('out-wedge'),

  // Telemetry
  valSpeed: document.getElementById('val-speed'),
  barSpeed: document.getElementById('bar-speed'),
  valRadius: document.getElementById('val-radius'),
  barRadius: document.getElementById('bar-radius'),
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
};

function getActiveLesson() {
  return CURRICULUM.find((l) => l.id === state.activeLessonId) || CURRICULUM[0];
}

function renderCurriculumList() {
  const lessons = CURRICULUM.filter((l) => l.discipline === state.discipline);
  dom.lessonList.innerHTML = '';

  lessons.forEach((lesson) => {
    const levelInfo = LEVELS[lesson.level];
    const btn = document.createElement('button');
    btn.className = `lesson-item ${lesson.id === state.activeLessonId ? 'active' : ''}`;
    btn.innerHTML = `
      <div class="lesson-item-top">
        <span class="lesson-name">${lesson.shortTitle}</span>
        <span class="badge ${levelInfo.badgeClass}">${levelInfo.label}</span>
      </div>
    `;
    btn.addEventListener('click', () => selectLesson(lesson.id));
    dom.lessonList.appendChild(btn);
  });
}

function renderLessonDetail() {
  const lesson = getActiveLesson();
  dom.detailTitle.textContent = lesson.title;
  dom.detailSummary.textContent = lesson.summary;

  dom.detailMechanics.innerHTML = '';
  lesson.bodyMechanics.forEach((line) => {
    const li = document.createElement('li');
    li.textContent = line;
    dom.detailMechanics.appendChild(li);
  });

  dom.detailImpact.textContent = lesson.trajectoryImpact;
  dom.mistakeTitle.textContent = lesson.commonMistake.label;
  dom.mistakeDesc.textContent = lesson.commonMistake.description;
}

function selectLesson(lessonId) {
  state.activeLessonId = lessonId;
  state.demoTime = 0;
  setMode('demo');
  state.playing = true;
  dom.btnTogglePlay.textContent = 'Tạm dừng';

  const lesson = getActiveLesson();
  engine.reset();
  engine.setParams({
    discipline: state.discipline,
    slopeAngle: lesson.slopeAngle,
    ...lesson.demoProgram(0),
  });

  renderCurriculumList();
  renderLessonDetail();
  syncSlidersFromEngine();
  syncSlopeButtons(engine.params.slopeAngle);
}

function setDiscipline(discipline) {
  if (state.discipline === discipline) return;
  state.discipline = discipline;
  engine.setParams({ discipline });

  dom.btnSki.classList.toggle('active', discipline === 'ski');
  dom.btnSki.classList.toggle('ski-active', discipline === 'ski');
  dom.btnSnowboard.classList.toggle('active', discipline === 'snowboard');

  dom.stanceGroup.classList.toggle('hidden', discipline !== 'snowboard');
  dom.wedgeControl.classList.toggle('hidden', discipline !== 'ski');

  const firstLesson = CURRICULUM.find((l) => l.discipline === discipline);
  if (firstLesson) {
    selectLesson(firstLesson.id);
  }
}

function setMode(mode) {
  state.mode = mode;
  dom.btnModeDemo.classList.toggle('active', mode === 'demo');
  dom.btnModeManual.classList.toggle('active', mode === 'manual');
  dom.modeIndicator.textContent = mode === 'demo'
    ? '🎓 Đang chạy mẫu bài học'
    : '🎛️ Chế độ tự chỉnh cơ thể';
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
  dom.slopeButtons.forEach((btn) => {
    const val = Number(btn.dataset.slope);
    btn.classList.remove('active-green', 'active-blue', 'active-black');
    if (val === angle || (angle < 18 && val === 12) || (angle >= 18 && angle < 30 && val === 22) || (angle >= 30 && val === 34)) {
      if (val === 12) btn.classList.add('active-green');
      if (val === 22) btn.classList.add('active-blue');
      if (val === 34) btn.classList.add('active-black');
    }
  });
}

function updateTelemetryAndCoach() {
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

  // Coach Card
  const diag = engine.diagnostics;
  dom.coachCard.className = `coach-card status-${diag.status}`;
  dom.coachTitle.textContent = diag.title;
  dom.coachSummary.textContent = diag.summary;

  dom.coachCauses.innerHTML = '';
  diag.causeEffect.forEach((line) => {
    const div = document.createElement('div');
    div.textContent = `• ${line}`;
    dom.coachCauses.appendChild(div);
  });
}

// ==================== EVENT LISTENERS ====================

dom.btnSki.addEventListener('click', () => setDiscipline('ski'));
dom.btnSnowboard.addEventListener('click', () => setDiscipline('snowboard'));

dom.btnRegular.addEventListener('click', () => {
  engine.setParams({ stance: 'regular' });
  dom.btnRegular.classList.add('active');
  dom.btnGoofy.classList.remove('active');
});

dom.btnGoofy.addEventListener('click', () => {
  engine.setParams({ stance: 'goofy' });
  dom.btnGoofy.classList.add('active');
  dom.btnRegular.classList.remove('active');
});

dom.btnModeDemo.addEventListener('click', () => setMode('demo'));
dom.btnModeManual.addEventListener('click', () => setMode('manual'));

dom.btnTogglePlay.addEventListener('click', () => {
  state.playing = !state.playing;
  dom.btnTogglePlay.textContent = state.playing ? 'Tạm dừng' : 'Tiếp tục';
});

dom.btnResetRun.addEventListener('click', () => {
  engine.reset();
  state.demoTime = 0;
});

dom.btnApplyDemo.addEventListener('click', () => {
  selectLesson(state.activeLessonId);
});

dom.btnClearTrail.addEventListener('click', () => {
  engine.trail = [];
});

dom.btnVectors.addEventListener('click', () => {
  rider3D.showVectors = !rider3D.showVectors;
  dom.btnVectors.classList.toggle('active', rider3D.showVectors);
});

dom.camButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    dom.camButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    rider3D.setCameraPreset(btn.dataset.cam);
  });
});

dom.slopeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const angle = Number(btn.dataset.slope);
    engine.setParams({ slopeAngle: angle });
    syncSlopeButtons(angle);
  });
});

dom.btnTryMistake.addEventListener('click', () => {
  const lesson = getActiveLesson();
  setMode('manual');
  state.playing = true;
  dom.btnTogglePlay.textContent = 'Tạm dừng';
  engine.setParams({ ...lesson.commonMistake.params });
  syncSlidersFromEngine();
});

// Bind biomechanics sliders — touching any slider switches smoothly to Manual mode
function bindSlider(el, handler) {
  el.addEventListener('input', () => {
    if (state.mode !== 'manual') setMode('manual');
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

// ==================== MAIN ANIMATION LOOP ====================

let lastTimestamp = performance.now();
let uiSyncTimer = 0;

function tick(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;

  if (state.playing) {
    if (state.mode === 'demo') {
      state.demoTime += dt;
      const lesson = getActiveLesson();
      const target = lesson.demoProgram(state.demoTime);
      // Mirror edge/weight for Goofy stance in snowboard demo
      if (state.discipline === 'snowboard' && engine.params.stance === 'goofy') {
        engine.setParams({
          ...target,
          edgeAngle: -target.edgeAngle,
          weightShift: -target.weightShift,
          angulation: -target.angulation,
          torsoRotation: -target.torsoRotation,
        });
      } else {
        engine.setParams(target);
      }
      syncSlidersFromEngine();
    }
    engine.step(dt);
  }

  rider3D.render(engine, state.playing ? dt : 0);
  slopeMap.render(engine);

  uiSyncTimer += dt;
  if (uiSyncTimer >= 0.1) {
    uiSyncTimer = 0;
    updateTelemetryAndCoach();
  }

  requestAnimationFrame(tick);
}

// Initialize first lesson and start loop
selectLesson('ski-stance');
requestAnimationFrame(tick);
