import type { HighScoreEntry, PlayerProfile } from './types';

const PLAYER_KEY = 'flood_rescue_player_v1';
const SCORES_KEY = 'flood_rescue_highscores_v1';
const UNLOCKED_KEY = 'flood_rescue_unlocked_v1';

export const DEFAULT_PLAYER: PlayerProfile = {
  fullName: '',
  classroom: '',
  studentNumber: '',
};

export function loadPlayerProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PLAYER_KEY);
    if (!raw) return { ...DEFAULT_PLAYER };
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      fullName: typeof parsed.fullName === 'string' ? parsed.fullName : '',
      classroom: typeof parsed.classroom === 'string' ? parsed.classroom : '',
      studentNumber: typeof parsed.studentNumber === 'string' ? parsed.studentNumber : '',
    };
  } catch {
    return { ...DEFAULT_PLAYER };
  }
}

export function savePlayerProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(PLAYER_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

export function loadHighScores(): HighScoreEntry[] {
  try {
    const raw = localStorage.getItem(SCORES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HighScoreEntry[]) : [];
  } catch {
    return [];
  }
}

export function recordHighScore(entry: Omit<HighScoreEntry, 'id' | 'savedAt'>): boolean {
  const existing = loadHighScores();
  const prevBestForLevel = existing
    .filter((s) => s.levelId === entry.levelId)
    .reduce((max, s) => Math.max(max, s.score), -Infinity);

  const isNewBest = entry.score > prevBestForLevel;

  const newEntry: HighScoreEntry = {
    ...entry,
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    savedAt: new Date().toLocaleDateString('th-TH', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
  };

  const merged = [...existing, newEntry]
    .sort((a, b) => b.score - a.score)
    .slice(0, 20);

  try {
    localStorage.setItem(SCORES_KEY, JSON.stringify(merged));
  } catch {
    // ignore
  }
  return isNewBest;
}

export function loadUnlockedLevel(): number {
  try {
    const raw = localStorage.getItem(UNLOCKED_KEY);
    const num = raw ? parseInt(raw, 10) : 1;
    return Number.isFinite(num) && num >= 1 ? Math.min(3, num) : 1;
  } catch {
    return 1;
  }
}

export function unlockNextLevel(levelId: number): void {
  try {
    const current = loadUnlockedLevel();
    const next = Math.min(3, Math.max(current, levelId + 1));
    localStorage.setItem(UNLOCKED_KEY, String(next));
  } catch {
    // ignore
  }
}

export function clearHighScores(): void {
  try {
    localStorage.removeItem(SCORES_KEY);
  } catch {
    // ignore
  }
}
