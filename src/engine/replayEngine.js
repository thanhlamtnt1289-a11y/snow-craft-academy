/**
 * Training Replay Engine
 * Records simulation frames for scrubbing, slow-motion (0.25x / 0.5x / 1x),
 * and frame-by-frame inspection synchronized across 3D Rider, Trajectory Map, and AI Coach.
 */

export class ReplayEngine {
  constructor(maxFrames = 360) {
    this.maxFrames = maxFrames;
    this.frames = [];
    this.cursor = 0;
    this.isReplayMode = false;
    this.playbackSpeed = 1.0; // 0.25 | 0.5 | 1.0
    this._recordAccum = 0;
    this._replayAccum = 0;
  }

  clear() {
    this.frames = [];
    this.cursor = 0;
    this.isReplayMode = false;
    this._recordAccum = 0;
    this._replayAccum = 0;
  }

  record(engine, dt) {
    this._recordAccum += dt;
    if (this._recordAccum < 0.04 && this.frames.length > 0) return;
    this._recordAccum = 0;

    const snap = engine.getSnapshot();
    this.frames.push(snap);
    if (this.frames.length > this.maxFrames) {
      this.frames.shift();
    }
    this.cursor = this.frames.length - 1;
  }

  seek(index, engine) {
    if (this.frames.length === 0) return;
    const clamped = Math.max(0, Math.min(this.frames.length - 1, Math.round(index)));
    this.cursor = clamped;
    this.isReplayMode = clamped < this.frames.length - 1;
    engine.applySnapshot(this.frames[clamped]);
  }

  stepFrame(delta, engine) {
    if (this.frames.length === 0) return;
    this.isReplayMode = true;
    const next = Math.max(0, Math.min(this.frames.length - 1, this.cursor + delta));
    this.cursor = next;
    engine.applySnapshot(this.frames[next]);
  }

  advanceReplay(dt, engine) {
    if (!this.isReplayMode || this.frames.length === 0) return false;
    this._replayAccum += dt * this.playbackSpeed;
    const frameInterval = 0.04;
    if (this._replayAccum >= frameInterval) {
      const steps = Math.floor(this._replayAccum / frameInterval);
      this._replayAccum -= steps * frameInterval;
      if (this.cursor + steps >= this.frames.length - 1) {
        this.cursor = this.frames.length - 1;
        this.isReplayMode = false;
        engine.applySnapshot(this.frames[this.cursor]);
        return false;
      }
      this.cursor += steps;
      engine.applySnapshot(this.frames[this.cursor]);
    }
    return true;
  }

  getProgressInfo() {
    const total = Math.max(1, this.frames.length - 1);
    const currentFrame = this.frames[this.cursor];
    return {
      index: this.cursor,
      max: total,
      count: this.frames.length,
      timeSec: currentFrame ? currentFrame.time : 0,
      phase: currentFrame ? currentFrame.turnPhase : null,
    };
  }
}
