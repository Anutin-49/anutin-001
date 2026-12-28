import React, { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Clock,
  CloudRain,
  Coins,
  Compass,
  Droplets,
  Filter,
  Gauge,
  Pause,
  Trophy,
  Volume2,
  VolumeX,
  Waves,
  Wrench,
  Layers,
  Cylinder,
} from 'lucide-react';
import {
  EQUIPMENT_ORDER,
  EQUIPMENT_SPECS,
  LEVEL_CONFIGS,
  type CameraMode,
  type EquipmentType,
  type GameHudSnapshot,
  type PlayerProfile,
  type ToastMessage,
} from '../game/types';

interface GameHUDProps {
  hud: GameHudSnapshot;
  player: PlayerProfile;
  toasts: ToastMessage[];
  muted: boolean;
  onSelectTool: (tool: EquipmentType) => void;
  onToggleCamera: (mode: CameraMode) => void;
  onToggleMute: () => void;
  onPause: () => void;
  onInteract: () => void;
}

function getToolIcon(type: EquipmentType, className = 'w-4 h-4') {
  switch (type) {
    case 'pipe':
      return <Cylinder className={className} />;
    case 'grate':
      return <Filter className={className} />;
    case 'channel':
      return <Waves className={className} />;
    case 'permeable':
      return <Layers className={className} />;
    case 'pump':
      return <Gauge className={className} />;
    case 'basin':
      return <Droplets className={className} />;
  }
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  player,
  toasts,
  muted,
  onSelectTool,
  onToggleCamera,
  onToggleMute,
  onPause,
  onInteract,
}) => {
  const [dockOpen, setDockOpen] = useState(true);
  const [objectivesOpen, setObjectivesOpen] = useState(true);

  const levelCfg = LEVEL_CONFIGS.find((l) => l.id === hud.levelId) ?? LEVEL_CONFIGS[0];
  const waterPct = Math.min(100, Math.max(0, (hud.waterLevelCm / hud.maxWaterCm) * 100));
  const targetPct = Math.min(100, (hud.targetWaterCm / hud.maxWaterCm) * 100);
  const dangerPct = Math.min(100, (hud.dangerWaterCm / hud.maxWaterCm) * 100);

  const statusColor =
    hud.statusLabel === 'วิกฤต'
      ? 'text-red-400'
      : hud.statusLabel === 'เฝ้าระวัง'
      ? 'text-amber-300'
      : 'text-emerald-300';

  const waterBarColor =
    hud.statusLabel === 'วิกฤต'
      ? 'bg-red-500'
      : hud.statusLabel === 'เฝ้าระวัง'
      ? 'bg-amber-400'
      : 'bg-sky-400';

  const selectedSpec = EQUIPMENT_SPECS[hud.selectedTool];

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* TOP BAR: Compact city-builder telemetry strip */}
      <div className="flex flex-col gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-[#0b1320]/90 px-4 py-2.5 shadow-lg">
          {/* Player & Mission */}
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/20 text-sky-300">
              <Wrench className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-semibold text-white">
                {levelCfg.titleTh}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-300">
                <span className="truncate max-w-[160px]">{player.fullName || 'วิศวกรผู้ปฏิบัติงาน'}</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="whitespace-nowrap">{player.classroom || 'ทั่วไป'}</span>
                <span aria-hidden="true" className="text-slate-500">/</span>
                <span className="whitespace-nowrap tabular-nums">เลขที่ {player.studentNumber || '-'}</span>
              </div>
            </div>
          </div>

          {/* Live Metrics: Water, Rain, Time, Budget, Score */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-5">
            {/* Water Level Bar */}
            <div className="min-w-[155px] sm:min-w-[185px]">
              <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1 text-slate-300">
                  <Droplets className="h-3.5 w-3.5 text-sky-400" />
                  ระดับน้ำ
                </span>
                <span className={`font-mono font-semibold tabular-nums ${statusColor}`}>
                  {Math.round(hud.waterLevelCm)} ซม. · {hud.statusLabel}
                </span>
              </div>
              <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full transition-all duration-150 ${waterBarColor}`}
                  style={{ width: `${waterPct}%` }}
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-emerald-300"
                  style={{ left: `${targetPct}%` }}
                  title={`เป้าหมาย ${hud.targetWaterCm} ซม.`}
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-red-400"
                  style={{ left: `${dangerPct}%` }}
                  title={`ระดับเตือน ${hud.dangerWaterCm} ซม.`}
                />
              </div>
            </div>

            {/* Rainfall */}
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <CloudRain className="h-4 w-4 text-sky-300" />
              <div>
                <div className="text-[11px] leading-tight text-slate-400">ปริมาณฝน</div>
                <div className="font-mono text-sm font-semibold text-white tabular-nums">
                  {hud.rainfallMmHr} <span className="text-[11px] font-normal text-slate-400">มม./ชม.</span>
                </div>
              </div>
            </div>

            {/* Time */}
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <Clock className={`h-4 w-4 ${hud.timeRemainingSec < 30 ? 'text-red-400' : 'text-amber-300'}`} />
              <div>
                <div className="text-[11px] leading-tight text-slate-400">เวลา</div>
                <div className={`font-mono text-sm font-semibold tabular-nums ${hud.timeRemainingSec < 30 ? 'text-red-300' : 'text-white'}`}>
                  {formatTime(hud.timeRemainingSec)}
                </div>
              </div>
            </div>

            {/* Budget */}
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <Coins className="h-4 w-4 text-emerald-400" />
              <div>
                <div className="text-[11px] leading-tight text-slate-400">งบประมาณ</div>
                <div className="font-mono text-sm font-semibold text-emerald-300 tabular-nums">
                  ฿{hud.budgetRemaining.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Score */}
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <Trophy className="h-4 w-4 text-amber-400" />
              <div>
                <div className="text-[11px] leading-tight text-slate-400">คะแนน</div>
                <div className="font-mono text-sm font-semibold text-amber-300 tabular-nums">
                  {hud.score}
                </div>
              </div>
            </div>

            {/* Actions: Mute & Pause */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-800/90 text-slate-200 transition-colors hover:bg-slate-700 hover:text-white"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={onPause}
                aria-label="หยุดเกม"
                className="flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-800/90 px-3 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-700"
              >
                <Pause className="h-3.5 w-3.5" />
                <span>เมนู</span>
              </button>
            </div>
          </div>
        </div>

        {/* Secondary compact strip: Objectives & Toasts (top corners, never blocking center) */}
        <div className="flex items-start justify-between gap-3">
          {/* Compact Mission Checklist */}
          <div className="pointer-events-auto max-w-[270px] rounded-lg border border-slate-700/70 bg-[#0b1320]/86 text-xs shadow-md">
            <button
              type="button"
              onClick={() => setObjectivesOpen((v) => !v)}
              className="flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2 text-left font-medium text-slate-200 hover:text-white"
            >
              <span>ภารกิจด่านที่ {hud.levelId}</span>
              {objectivesOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            {objectivesOpen && (
              <div className="space-y-1.5 border-t border-slate-700/60 px-3 py-2.5">
                {hud.objectives.map((obj) => (
                  <div key={obj.id} className="flex items-center justify-between gap-2">
                    <span className={obj.completed ? 'text-emerald-300 line-through' : 'text-slate-200'}>
                      {obj.completed ? '✓ ' : '• '}
                      {obj.labelTh}
                    </span>
                    {obj.progressText && (
                      <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                        {obj.progressText}
                      </span>
                    )}
                  </div>
                ))}
                {hud.safeHoldProgress > 0 && hud.safeHoldProgress < 1 && (
                  <div className="pt-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full bg-emerald-400 transition-all duration-150"
                        style={{ width: `${hud.safeHoldProgress * 100}%` }}
                      />
                    </div>
                  </div>
                )}
                <div className="border-t border-slate-800 pt-1.5 text-[11px] leading-relaxed text-slate-300">
                  ระบาย {hud.drainageRateCmSec.toFixed(2)} · น้ำเข้า {hud.inflowRateCmSec.toFixed(2)} ซม./วิ
                  {hud.cloggedCount > 0 && (
                    <span className="ml-1.5 font-medium text-amber-300">· อุดตัน {hud.cloggedCount} จุด</span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Floating Toast Feedback (top-right) */}
          <div className="flex flex-col items-end gap-1.5">
            {toasts.slice(-3).map((toast) => {
              const toneCls =
                toast.tone === 'success'
                  ? 'border-emerald-500/50 bg-emerald-950/92 text-emerald-100'
                  : toast.tone === 'danger'
                  ? 'border-red-500/60 bg-red-950/92 text-red-100'
                  : toast.tone === 'warning'
                  ? 'border-amber-500/55 bg-amber-950/92 text-amber-100'
                  : 'border-sky-500/50 bg-slate-900/92 text-sky-100';
              return (
                <div
                  key={toast.id}
                  className={`animate-toast-in flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium shadow-md ${toneCls}`}
                >
                  <span>{toast.text}</span>
                  {toast.delta && (
                    <span className="font-mono font-bold tabular-nums">{toast.delta}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* BOTTOM AREA: Contextual E prompt + Collapsible Unified Equipment Dock */}
      <div className="flex flex-col items-center gap-2">
        {/* Contextual interaction prompt when near installed equipment */}
        {hud.interactPrompt && (
          <button
            type="button"
            onClick={onInteract}
            className="pointer-events-auto flex cursor-pointer items-center gap-2.5 rounded-lg border border-amber-400/70 bg-[#0b1320]/94 px-4 py-2 text-xs text-white shadow-lg transition-colors hover:bg-slate-800"
          >
            <span className="rounded bg-amber-400 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-950">
              E
            </span>
            <span className="font-medium">{hud.interactPrompt.text}</span>
            {hud.interactPrompt.subtext && (
              <span className="hidden text-slate-300 sm:inline">· {hud.interactPrompt.subtext}</span>
            )}
          </button>
        )}

        {/* Collapse/Expand Handle */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-t-lg border border-b-0 border-slate-700/80 bg-[#0b1320]/92 px-3.5 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:text-white"
          >
            {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
            <span>{dockOpen ? 'ซ่อนแผงอุปกรณ์' : 'แสดงแผงอุปกรณ์'}</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleCamera(hud.cameraMode === 'third_person' ? 'free' : 'third_person')}
            className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-t-lg border border-b-0 border-slate-700/80 bg-[#0b1320]/92 px-3.5 py-1 text-[11px] font-medium text-sky-300 transition-colors hover:text-white"
          >
            {hud.cameraMode === 'third_person' ? <Compass className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
            <span>{hud.cameraMode === 'third_person' ? 'มุมมองบุคคลที่ 3' : 'มุมมองอิสระ'}</span>
          </button>
        </div>

        {/* Unified Bottom Equipment Dock */}
        {dockOpen && (
          <div className="pointer-events-auto w-full max-w-[960px] rounded-xl border border-slate-700/80 bg-[#0b1320]/92 px-3 py-2.5 shadow-2xl">
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {EQUIPMENT_ORDER.map((eq) => {
                const spec = EQUIPMENT_SPECS[eq];
                const active = hud.selectedTool === eq;
                const affordable = hud.budgetRemaining >= spec.cost;
                return (
                  <button
                    key={eq}
                    type="button"
                    onClick={() => onSelectTool(eq)}
                    className={`flex cursor-pointer flex-col items-start rounded-lg border px-2.5 py-2 text-left transition-all ${
                      active
                        ? 'border-sky-400 bg-sky-500/18 text-white shadow-sm'
                        : affordable
                        ? 'border-slate-700/70 bg-slate-900/75 text-slate-200 hover:border-slate-500 hover:bg-slate-800/80'
                        : 'border-slate-800 bg-slate-950/60 text-slate-500'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span style={{ color: active ? '#7dd3fc' : spec.colorHex }}>
                        {getToolIcon(eq, 'h-4 w-4')}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">{spec.keyNum}</span>
                    </div>
                    <div className="mt-1.5 w-full truncate text-xs font-semibold leading-tight">
                      {spec.shortNameTh}
                    </div>
                    <div className="mt-0.5 flex w-full items-center justify-between text-[11px] font-mono tabular-nums">
                      <span className={affordable ? 'text-emerald-300' : 'text-red-400'}>
                        ฿{spec.cost}
                      </span>
                      <span className="text-slate-400">+{spec.drainRate.toFixed(1)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/90 pt-1.5 text-[11px] text-slate-300">
              <div className="truncate">
                <span className="font-semibold text-white">{selectedSpec.nameTh}:</span>{' '}
                <span>{selectedSpec.engineeringRole}</span>
              </div>
              <div className="shrink-0 text-slate-400">
                ตำแหน่งเหมาะ: <span className="text-sky-300">{selectedSpec.bestPlacement}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
