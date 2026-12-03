/**
 * Progress Tracker (localStorage)
 * Persists completed lessons per discipline so learners can track mastery.
 */

const STORAGE_KEY = 'alpine_lab_3d_completed_lessons_v1';

export class ProgressTracker {
  constructor() {
    this.completed = new Set(this._load());
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.completed]));
    } catch {
      // Ignore storage quota / private mode errors
    }
  }

  isCompleted(lessonId) {
    return this.completed.has(lessonId);
  }

  toggle(lessonId) {
    if (this.completed.has(lessonId)) {
      this.completed.delete(lessonId);
    } else {
      this.completed.add(lessonId);
    }
    this._save();
    return this.completed.has(lessonId);
  }

  getStats(lessons) {
    const done = lessons.filter((l) => this.completed.has(l.id)).length;
    return { done, total: lessons.length, pct: lessons.length ? Math.round((done / lessons.length) * 100) : 0 };
  }
}
