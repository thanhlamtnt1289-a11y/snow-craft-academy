/**
 * ALPINE LAB 3D — Physics, Terrain, Replay, Mistake & Equipment Unit Tests
 * Run with macOS JavaScriptCore:
 *   /System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc -m tests/physics.test.mjs
 */

import { SnowPhysicsEngine } from '../src/engine/physics.js';
import { getSnowSurface } from '../src/engine/terrainEngine.js';
import { ReplayEngine } from '../src/engine/replayEngine.js';
import { getMistakeById } from '../src/engine/mistakeSimulator.js';
import { analyzeRun } from '../src/engine/coachAI.js';
import { calculateEquipmentMatch } from '../src/data/equipmentDatabase.js';

let passed = 0;
let failed = 0;

function assert(cond, msg) {
  if (cond) {
    passed++;
    print(`  ✓ ${msg}`);
  } else {
    failed++;
    print(`  ✗ FAIL: ${msg}`);
  }
}

print('=== ALPINE LAB 3D Unit Test Suite ===');

// 1. Carving vs Flat Base
{
  const e = new SnowPhysicsEngine();
  e.setParams({ discipline: 'ski', slopeAngle: 24, edgeAngle: 52, foreAft: 0.4, weightShift: -0.85, angulation: 0.85, kneeFlex: 0.6, wedgeAngle: 0 });
  for (let i = 0; i < 40; i++) e.step(0.03);
  assert(e.carveQuality > 0.6, `High edge angle + balanced posture achieves strong carving (${e.carveQuality.toFixed(2)})`);
  assert(e.turnRadius < 25, `Carving produces tight turn radius (${e.turnRadius.toFixed(1)}m)`);
  assert(e.gForce > 1.05, `Carving generates centripetal G-force (${e.gForce.toFixed(2)}G)`);
}

// 2. Backseat degrades edge grip & raises backseatRisk
{
  const eGood = new SnowPhysicsEngine();
  eGood.setParams({ discipline: 'ski', edgeAngle: 42, foreAft: 0.35, weightShift: -0.75, angulation: 0.6, kneeFlex: 0.58 });
  eGood.step(0.04);

  const eBack = new SnowPhysicsEngine();
  eBack.setParams({ discipline: 'ski', edgeAngle: 42, foreAft: -0.75, weightShift: -0.75, angulation: 0.6, kneeFlex: 0.58 });
  eBack.step(0.04);

  assert(eBack.backseatRisk > 0.5, `Backseat posture triggers backseatRisk (${eBack.backseatRisk.toFixed(2)})`);
  assert(eBack.edgeGrip < eGood.edgeGrip, `Backseat reduces edge grip (${eBack.edgeGrip.toFixed(2)} < ${eGood.edgeGrip.toFixed(2)})`);
}

// 3. Snow Surface physics: Ice has lower grip than Groomed Snow
{
  const eGroomed = new SnowPhysicsEngine();
  eGroomed.setParams({ snowSurface: 'groomed', edgeAngle: 40, foreAft: 0.35, weightShift: -0.75, angulation: 0.6 });
  eGroomed.step(0.04);

  const eIce = new SnowPhysicsEngine();
  eIce.setParams({ snowSurface: 'ice', edgeAngle: 40, foreAft: 0.35, weightShift: -0.75, angulation: 0.6 });
  eIce.step(0.04);

  assert(eIce.edgeGrip < eGroomed.edgeGrip * 0.7, `Ice reduces edge grip vs Groomed (${eIce.edgeGrip.toFixed(2)} vs ${eGroomed.edgeGrip.toFixed(2)})`);
  assert(getSnowSurface('powder').frictionMod > getSnowSurface('groomed').frictionMod, 'Powder has higher glide friction than Groomed');
}

// 4. Snowplow braking slows skier relative to flat base
{
  const eFlat = new SnowPhysicsEngine();
  eFlat.setParams({ discipline: 'ski', slopeAngle: 14, wedgeAngle: 0, edgeAngle: 0 });
  const eWedge = new SnowPhysicsEngine();
  eWedge.setParams({ discipline: 'ski', slopeAngle: 14, wedgeAngle: 30, edgeAngle: 0 });

  for (let i = 0; i < 60; i++) { eFlat.step(0.04); eWedge.step(0.04); }
  assert(eWedge.speed < eFlat.speed, `Snowplow wedge brakes effectively (${eWedge.speed.toFixed(2)} < ${eFlat.speed.toFixed(2)} m/s)`);
}

// 5. Snowboard Edge Catch warning
{
  const e = new SnowPhysicsEngine();
  e.setParams({ discipline: 'snowboard', slopeAngle: 20, edgeAngle: 30, foreAft: 0.2 });
  e.heading = -0.75; // traversing left
  e.velocityAngle = -0.45; // drifting downhill
  e.speed = 8.0;
  e.step(0.04);
  assert(e.catchEdgeRisk > 0.45, `Downhill edge engagement while drifting triggers Edge Catch risk (${e.catchEdgeRisk.toFixed(2)})`);
}

// 6. Replay Engine scrubbing restores exact state
{
  const e = new SnowPhysicsEngine();
  const r = new ReplayEngine(100);
  e.setParams({ edgeAngle: 35, slopeAngle: 22 });
  for (let i = 0; i < 20; i++) {
    e.step(0.04);
    r.record(e, 0.04);
  }
  const midSpeed = r.frames[5].speed;
  const midY = r.frames[5].y;
  r.seek(5, e);
  assert(Math.abs(e.speed - midSpeed) < 1e-6 && Math.abs(e.y - midY) < 1e-6, 'ReplayEngine.seek() restores exact frame telemetry');
}

// 7. Mistake Simulator + 3-Mode AI Coach
{
  const e = new SnowPhysicsEngine();
  const mistake = getMistakeById('a_frame');
  e.setParams(mistake.apply(e.params, e));
  e.step(0.04);
  const resTech = analyzeRun(e, 'technical', mistake);
  const resInst = analyzeRun(e, 'instructor', mistake);
  assert(resTech.summary.includes('Edge:') && resTech.summary.includes('Drift:'), 'Technical AI Coach outputs quantitative telemetry');
  assert(resInst.bullets.some((b) => b.includes('Cue')), 'Instructor AI Coach outputs corrective teaching cue');
}

// 8. Equipment Matching Calculator
{
  const sbWide = calculateEquipmentMatch({ discipline: 'snowboard', heightCm: 180, weightKg: 82, bootEu: 45, level: 'intermediate', terrain: 'all_mountain' });
  assert(sbWide.widthRec.includes('Wide'), 'Snowboard matcher recommends Wide board for EU 45 boot');
}

print(`\nSummary: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  throw new Error(`${failed} unit test(s) failed`);
}
