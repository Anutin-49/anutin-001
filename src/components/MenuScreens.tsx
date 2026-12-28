import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Lock,
  Map,
  Play,
  RotateCcw,
  Trash2,
  Trophy,
  User,
  Wrench,
  X,
} from 'lucide-react';
import {
  CONTROL_GUIDE,
  CREATOR_INFO,
  EQUIPMENT_ORDER,
  EQUIPMENT_SPECS,
  LEVEL_CONFIGS,
  WELCOME_TEXT,
  type Grade,
  type HighScoreEntry,
  type MissionResult,
  type PlayerProfile,
} from '../game/types';

const gradeStyles: Record<Grade, string> = {
  S: 'bg-amber-400 text-slate-950 border-amber-300',
  A: 'bg-emerald-400 text-slate-950 border-emerald-300',
  B: 'bg-sky-400 text-slate-950 border-sky-300',
  C: 'bg-slate-400 text-slate-950 border-slate-300',
};

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m} นาที ${rem} วินาที`;
}

// ---------- Main Menu ----------
interface MainMenuProps {
  player: PlayerProfile;
  onStart: () => void;
  onOpenInstructions: () => void;
  onOpenLevelSelect: () => void;
  onOpenHighScores: () => void;
  onOpenCredits: () => void;
  onOpenPlayerSetup: () => void;
}

export const MainMenuScreen: React.FC<MainMenuProps> = ({
  player,
  onStart,
  onOpenInstructions,
  onOpenLevelSelect,
  onOpenHighScores,
  onOpenCredits,
  onOpenPlayerSetup,
}) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-start bg-gradient-to-r from-[#060d18]/80 via-[#060d18]/35 to-transparent p-5 sm:p-10">
      <div className="pointer-events-auto w-full max-w-[440px] rounded-2xl border border-slate-600/50 bg-[#0b1320]/88 p-6 shadow-2xl sm:p-8">
        <div className="text-xs font-medium text-sky-300">
          3D Engineering Simulator · Three.js Interactive Game
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold leading-tight text-white sm:text-4xl" style={{ textWrap: 'balance' }}>
          Flood Rescue Engineer
          <span className="mt-1 block text-xl font-semibold text-sky-300 sm:text-2xl">
            วิศวกรพิชิตน้ำท่วม
          </span>
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          ควบคุมวิศวกรในเมือง 3D ติดตั้งระบบระบายน้ำ ชมการไหลของน้ำจริง และบริหารงบประมาณให้ทันก่อนถนนจมน้ำ
        </p>

        {/* Registered Player Strip */}
        <button
          type="button"
          onClick={onOpenPlayerSetup}
          className="mt-5 flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-700/80 bg-slate-900/80 px-4 py-2.5 text-left text-xs transition-colors hover:border-sky-400/60"
        >
          <span className="flex items-center gap-2 text-slate-200">
            <User className="h-4 w-4 text-sky-400" />
            {player.fullName ? (
              <span>
                <strong className="text-white">{player.fullName}</strong> · {player.classroom} / เลขที่ {player.studentNumber}
              </span>
            ) : (
              <span className="text-slate-300">คลิกเพื่อกรอกข้อมูลผู้เล่นก่อนเริ่มเกม</span>
            )}
          </span>
          <span className="whitespace-nowrap text-sky-300">แก้ไข</span>
        </button>

        {/* Main Actions */}
        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onStart}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-3.5 font-display text-base font-semibold text-slate-950 transition-colors hover:bg-sky-400"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>เริ่มเกม</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenLevelSelect}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/90 px-4 py-2.5 text-sm font-medium text-slate-100 transition-colors hover:bg-slate-700"
            >
              <Map className="h-4 w-4 text-sky-300" />
              <span>เลือกด่าน</span>
            </button>
            <button
              type="button"
              onClick={onOpenInstructions}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/90 px-4 py-2.5 text-sm font-medium text-slate-100 transition-colors hover:bg-slate-700"
            >
              <BookOpen className="h-4 w-4 text-emerald-300" />
              <span>วิธีเล่น</span>
            </button>
            <button
              type="button"
              onClick={onOpenHighScores}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/90 px-4 py-2.5 text-sm font-medium text-slate-100 transition-colors hover:bg-slate-700"
            >
              <Trophy className="h-4 w-4 text-amber-300" />
              <span>คะแนนสูงสุด</span>
            </button>
            <button
              type="button"
              onClick={onOpenCredits}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/90 px-4 py-2.5 text-sm font-medium text-slate-100 transition-colors hover:bg-slate-700"
            >
              <Award className="h-4 w-4 text-indigo-300" />
              <span>เครดิตผู้จัดทำ</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------- Modal Frame ----------
interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}

const ModalShell: React.FC<ModalShellProps> = ({
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'max-w-[680px]',
}) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d18]/80 p-4">
    <div className={`game-scroll max-h-[90vh] w-full ${maxWidth} overflow-y-auto rounded-2xl border border-slate-700 bg-[#0b1320] p-6 shadow-2xl sm:p-7`}>
      <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">{title}</h2>
          {subtitle && <p className="mt-1 text-xs text-slate-400">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิด"
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 transition-colors hover:bg-slate-700 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-5">{children}</div>
    </div>
  </div>
);

// ---------- Player Setup ----------
interface PlayerSetupProps {
  initial: PlayerProfile;
  submitLabel: string;
  onSave: (profile: PlayerProfile) => void;
  onClose: () => void;
}

export const PlayerSetupScreen: React.FC<PlayerSetupProps> = ({
  initial,
  submitLabel,
  onSave,
  onClose,
}) => {
  const [fullName, setFullName] = useState(initial.fullName);
  const [classroom, setClassroom] = useState(initial.classroom);
  const [studentNumber, setStudentNumber] = useState(initial.studentNumber);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !classroom.trim() || !studentNumber.trim()) {
      setError('กรุณากรอกข้อมูลให้ครบทั้งชื่อ-นามสกุล ชั้นเรียน และเลขที่');
      return;
    }
    onSave({
      fullName: fullName.trim(),
      classroom: classroom.trim(),
      studentNumber: studentNumber.trim(),
    });
  };

  return (
    <ModalShell
      title="ข้อมูลผู้เล่น"
      subtitle="ข้อมูลนี้จะแสดงบนหน้าจอระหว่างเล่นและในใบสรุปคะแนน"
      onClose={onClose}
      maxWidth="max-w-[460px]"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            ชื่อ-นามสกุล
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              setError('');
            }}
            placeholder="เช่น นายชนาธิป สมัครสมาน"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              ชั้นเรียน
            </label>
            <input
              type="text"
              value={classroom}
              onChange={(e) => {
                setClassroom(e.target.value);
                setError('');
              }}
              placeholder="เช่น ม.4/12"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              เลขที่
            </label>
            <input
              type="text"
              value={studentNumber}
              onChange={(e) => {
                setStudentNumber(e.target.value);
                setError('');
              }}
              placeholder="เช่น 29"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
        </div>

        {error && <p className="text-xs text-red-400">{error}</p>}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-200 hover:bg-slate-700"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            className="cursor-pointer rounded-lg bg-sky-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400"
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

// ---------- Instructions ----------
export const InstructionsScreen: React.FC<{ onClose: () => void; onStartNow: () => void }> = ({
  onClose,
  onStartNow,
}) => (
  <ModalShell
    title="วิธีเล่นและคำชี้แจง"
    subtitle="คู่มือสำหรับวิศวกรจัดการปัญหาน้ำท่วม"
    onClose={onClose}
    maxWidth="max-w-[740px]"
  >
    <div className="space-y-5 text-sm text-slate-200">
      <p className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 leading-relaxed text-slate-200">
        {WELCOME_TEXT}
      </p>

      <div>
        <h3 className="font-display text-base font-semibold text-white">วิธีควบคุม</h3>
        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {CONTROL_GUIDE.map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs"
            >
              <span className="font-mono font-semibold text-sky-300">{item.key}</span>
              <span className="text-right text-slate-300">{item.desc}</span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-display text-base font-semibold text-white">อุปกรณ์วิศวกรรม 6 ชนิด</h3>
        <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {EQUIPMENT_ORDER.map((eq) => {
            const spec = EQUIPMENT_SPECS[eq];
            return (
              <div key={eq} className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-white" style={{ color: spec.colorHex }}>
                    [{spec.keyNum}] {spec.nameTh}
                  </span>
                  <span className="font-mono text-emerald-300 tabular-nums">฿{spec.cost}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{spec.engineeringRole}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4 text-xs text-slate-400">
        <span>เกณฑ์คะแนน: ระบายสำเร็จ +100 · ติดตั้งเหมาะ +50 · คุ้มค่างบ +100 · ป้องกันท่วม +200 · ผิดตำแหน่ง -30 · ท่วมเกิน -50</span>
        <button
          type="button"
          onClick={onStartNow}
          className="cursor-pointer rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400"
        >
          เริ่มปฏิบัติภารกิจ
        </button>
      </div>
    </div>
  </ModalShell>
);

// ---------- Level Select ----------
interface LevelSelectProps {
  unlockedLevel: number;
  highScores: HighScoreEntry[];
  onSelectLevel: (levelId: number) => void;
  onClose: () => void;
}

export const LevelSelectScreen: React.FC<LevelSelectProps> = ({
  unlockedLevel,
  highScores,
  onSelectLevel,
  onClose,
}) => (
  <ModalShell
    title="เลือกด่านภารกิจ"
    subtitle="ผ่านแต่ละด่านเพื่อปลดล็อกสถานการณ์ฝนตกหนักที่ท้าทายยิ่งขึ้น"
    onClose={onClose}
  >
    <div className="space-y-3">
      {LEVEL_CONFIGS.map((lvl) => {
        const locked = lvl.id > unlockedLevel;
        const best = highScores
          .filter((s) => s.levelId === lvl.id)
          .sort((a, b) => b.score - a.score)[0];

        return (
          <div
            key={lvl.id}
            className={`flex flex-col justify-between gap-4 rounded-xl border p-4 sm:flex-row sm:items-center ${
              locked
                ? 'border-slate-800 bg-slate-950/70 opacity-65'
                : 'border-slate-700 bg-slate-900/75 hover:border-sky-400/70'
            }`}
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="text-sky-300">{lvl.difficultyTh}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">งบ ฿{lvl.budget.toLocaleString()}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">เวลา {lvl.durationSec} วิ</span>
                {best && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-300 font-mono tabular-nums">
                      สถิติ {best.score} ({best.grade})
                    </span>
                  </>
                )}
              </div>
              <h3 className="mt-1 font-display text-lg font-semibold text-white">{lvl.titleTh}</h3>
              <p className="mt-0.5 text-xs text-slate-300">{lvl.subtitleTh}</p>
            </div>
            <button
              type="button"
              disabled={locked}
              onClick={() => onSelectLevel(lvl.id)}
              className={`flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                locked
                  ? 'cursor-not-allowed border border-slate-800 bg-slate-900 text-slate-500'
                  : 'cursor-pointer bg-sky-500 text-slate-950 hover:bg-sky-400'
              }`}
            >
              {locked ? (
                <>
                  <Lock className="h-4 w-4" />
                  <span>ล็อกอยู่</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>เข้าสู่ด่าน</span>
                </>
              )}
            </button>
          </div>
        );
      })}
    </div>
  </ModalShell>
);

// ---------- High Scores ----------
export const HighScoresScreen: React.FC<{
  scores: HighScoreEntry[];
  onClear: () => void;
  onClose: () => void;
}> = ({ scores, onClear, onClose }) => (
  <ModalShell
    title="คะแนนสูงสุด"
    subtitle="บันทึกสถิติวิศวกรยอดเยี่ยมที่เก็บไว้ในเครื่อง"
    onClose={onClose}
  >
    {scores.length === 0 ? (
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 py-10 text-center text-sm text-slate-400">
        ยังไม่มีสถิติการเล่น ลองเข้าสู่ด่านภารกิจเพื่อสร้างสถิติแรกของคุณ
      </div>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400">
              <th className="py-2 pr-3 font-medium">อันดับ</th>
              <th className="py-2 pr-3 font-medium">ผู้เล่น</th>
              <th className="py-2 pr-3 font-medium">ด่าน</th>
              <th className="py-2 pr-3 text-right font-medium">คะแนน</th>
              <th className="py-2 pl-3 text-center font-medium">เกรด</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {scores.slice(0, 10).map((s, idx) => (
              <tr key={s.id} className="text-slate-200">
                <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-400">#{idx + 1}</td>
                <td className="py-2.5 pr-3">
                  <div className="font-medium text-white">{s.fullName}</div>
                  <div className="text-[11px] text-slate-400">
                    {s.classroom} / เลขที่ {s.studentNumber}
                  </div>
                </td>
                <td className="py-2.5 pr-3 text-slate-300">ด่านที่ {s.levelId}</td>
                <td className="py-2.5 pr-3 text-right font-mono font-semibold text-amber-300 tabular-nums">
                  {s.score}
                </td>
                <td className="py-2.5 pl-3 text-center">
                  <span className={`inline-block rounded border px-2 py-0.5 font-mono text-[11px] font-bold ${gradeStyles[s.grade]}`}>
                    {s.grade}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}

    <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
      {scores.length > 0 ? (
        <button
          type="button"
          onClick={onClear}
          className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-400 hover:text-red-400"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>ล้างสถิติทั้งหมด</span>
        </button>
      ) : (
        <span />
      )}
      <button
        type="button"
        onClick={onClose}
        className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs text-slate-200 hover:bg-slate-700"
      >
        กลับเมนูหลัก
      </button>
    </div>
  </ModalShell>
);

// ---------- Credits ----------
export const CreditsScreen: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <ModalShell
    title="เครดิตผู้จัดทำ"
    subtitle={CREATOR_INFO.projectTitle}
    onClose={onClose}
    maxWidth="max-w-[480px]"
  >
    <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-6 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300">
        <Wrench className="h-6 w-6" />
      </div>
      <div className="mt-4 text-xs text-sky-300">ออกแบบและพัฒนาโดย</div>
      <div className="mt-1 font-display text-2xl font-bold text-white">
        {CREATOR_INFO.fullName}
      </div>
      <div className="mt-1.5 text-sm text-slate-300">
        {CREATOR_INFO.classroom} · {CREATOR_INFO.studentNumber}
      </div>
      <p className="mt-4 border-t border-slate-800 pt-4 text-xs leading-relaxed text-slate-400">
        โครงงานเกมจำลอง 3D เพื่อการเรียนรู้ด้านวิศวกรรมโยธา เทคโนโลยีการระบายน้ำ และการจัดการปัญหาสิ่งแวดล้อมในชุมชนเมือง
      </p>
    </div>
    <div className="mt-5 flex justify-end">
      <button
        type="button"
        onClick={onClose}
        className="cursor-pointer rounded-lg bg-sky-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400"
      >
        ตกลง
      </button>
    </div>
  </ModalShell>
);

// ---------- Pause Menu ----------
export const PauseScreen: React.FC<{
  levelId: number;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}> = ({ levelId, onResume, onRestart, onMainMenu }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d18]/78 p-4">
    <div className="w-full max-w-[380px] rounded-2xl border border-slate-700 bg-[#0b1320] p-6 text-center shadow-2xl">
      <h2 className="font-display text-2xl font-bold text-white">หยุดเกมชั่วคราว</h2>
      <p className="mt-1 text-xs text-slate-400">ด่านที่ {levelId} · กด ESC เพื่อเล่นต่อ</p>
      <div className="mt-6 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="cursor-pointer rounded-xl bg-sky-500 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-sky-400"
        >
          เล่นต่อ
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="cursor-pointer rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm text-slate-100 hover:bg-slate-700"
        >
          เริ่มด่านนี้ใหม่
        </button>
        <button
          type="button"
          onClick={onMainMenu}
          className="cursor-pointer rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
        >
          กลับเมนูหลัก
        </button>
      </div>
    </div>
  </div>
);

// ---------- Mission Result Summary ----------
interface ResultScreenProps {
  result: MissionResult;
  player: PlayerProfile;
  hasNextLevel: boolean;
  onRestart: () => void;
  onNextLevel: () => void;
  onMainMenu: () => void;
}

export const ResultScreen: React.FC<ResultScreenProps> = ({
  result,
  player,
  hasNextLevel,
  onRestart,
  onNextLevel,
  onMainMenu,
}) => {
  const b = result.scoreBreakdown;
  const lvl = LEVEL_CONFIGS.find((l) => l.id === result.levelId) ?? LEVEL_CONFIGS[0];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060d18]/84 p-4">
      <div className="game-scroll max-h-[92vh] w-full max-w-[660px] overflow-y-auto rounded-2xl border border-slate-700 bg-[#0b1320] p-6 shadow-2xl sm:p-7">
        {/* Header with Grade */}
        <div className="flex flex-col items-start justify-between gap-4 border-b border-slate-800 pb-5 sm:flex-row sm:items-center">
          <div>
            <div className={`text-xs font-semibold ${result.won ? 'text-emerald-300' : 'text-red-400'}`}>
              {result.won ? 'ภารกิจสำเร็จ · ควบคุมระดับน้ำได้' : 'ภารกิจไม่สำเร็จ · ต้องปรับแผนวิศวกรรม'}
              {result.isNewHighScore && <span className="ml-2 text-amber-300">· สถิติใหม่!</span>}
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">{lvl.titleTh}</h2>
            <p className="mt-1 text-xs text-slate-300">{result.reasonTh}</p>
          </div>
          <div className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border-2 font-display text-3xl font-bold ${gradeStyles[result.grade]}`}>
            {result.grade}
          </div>
        </div>

        {/* Player Info */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-4 py-2.5 text-xs text-slate-200">
          <span>
            ผู้เล่น: <strong className="text-white">{player.fullName || 'วิศวกรผู้ปฏิบัติงาน'}</strong>
          </span>
          <span className="text-slate-400">
            {player.classroom} · เลขที่ {player.studentNumber}
          </span>
        </div>

        {/* Core Summary Metrics */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
            <div className="text-[11px] text-slate-400">คะแนนรวม</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-amber-300 tabular-nums">{b.total}</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
            <div className="text-[11px] text-slate-400">เวลาที่ใช้</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-white tabular-nums">{formatDuration(result.timeUsedSec)}</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
            <div className="text-[11px] text-slate-400">จำนวนอุปกรณ์ที่ติดตั้ง</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-sky-300 tabular-nums">{result.installedCount} ชิ้น</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
            <div className="text-[11px] text-slate-400">ประสิทธิภาพการระบายน้ำ</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-emerald-300 tabular-nums">{result.efficiencyPct}%</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
            <div className="text-[11px] text-slate-400">งบประมาณที่เหลือ</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-emerald-200 tabular-nums">฿{result.budgetRemaining.toLocaleString()}</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
            <div className="text-[11px] text-slate-400">ระดับน้ำสูงสุด</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-white tabular-nums">{result.peakWaterCm} ซม.</div>
          </div>
        </div>

        {/* Score Breakdown */}
        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-xs">
          <div className="mb-2.5 flex items-center gap-1.5 font-semibold text-white">
            <CheckCircle2 className="h-4 w-4 text-sky-400" />
            <span>รายละเอียดการคำนวณคะแนน</span>
          </div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            <div className="flex justify-between">
              <span className="text-slate-300">ระบายน้ำสำเร็จ</span>
              <span className="font-mono text-emerald-300 tabular-nums">+{b.drainSuccess}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">ติดตั้งอุปกรณ์เหมาะสม</span>
              <span className="font-mono text-emerald-300 tabular-nums">+{b.optimalPlacements}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">ใช้งบประมาณอย่างคุ้มค่า</span>
              <span className="font-mono text-emerald-300 tabular-nums">+{b.budgetBonus}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">ป้องกันน้ำท่วมถนนได้</span>
              <span className="font-mono text-emerald-300 tabular-nums">+{b.floodPreventionBonus}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">โบนัสเวลาที่ใช้</span>
              <span className="font-mono text-emerald-300 tabular-nums">+{b.timeBonus}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">ทำความสะอาดตะแกรง ({result.clearsCount})</span>
              <span className="font-mono text-emerald-300 tabular-nums">+{b.cleanBonus}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">ติดตั้งผิดตำแหน่ง ({result.wrongAttempts})</span>
              <span className="font-mono text-red-400 tabular-nums">{b.wrongPlacementPenalty}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">น้ำท่วมเกินระดับ ({result.overflowCount})</span>
              <span className="font-mono text-red-400 tabular-nums">{b.floodOverflowPenalty}</span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onMainMenu}
            className="cursor-pointer rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm text-slate-200 hover:bg-slate-800"
          >
            เมนูหลัก
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700"
          >
            <RotateCcw className="h-4 w-4" />
            <span>เริ่มใหม่</span>
          </button>
          {result.won && hasNextLevel && (
            <button
              type="button"
              onClick={onNextLevel}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400"
            >
              <span>เล่นด่านถัดไป</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
