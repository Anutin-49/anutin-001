import { useCallback, useEffect, useRef, useState } from 'react';
import { FloodGameEngine } from './game/engine';
import { SoundEngine } from './game/sound';
import {
  clearHighScores,
  loadHighScores,
  loadPlayerProfile,
  loadUnlockedLevel,
  recordHighScore,
  savePlayerProfile,
  unlockNextLevel,
} from './game/storage';
import {
  LEVEL_CONFIGS,
  type CameraMode,
  type EquipmentType,
  type GameHudSnapshot,
  type HighScoreEntry,
  type MissionResult,
  type PlayerProfile,
  type ScreenMode,
  type ToastMessage,
} from './game/types';
import { GameHUD } from './components/GameHUD';
import {
  CreditsScreen,
  HighScoresScreen,
  InstructionsScreen,
  LevelSelectScreen,
  MainMenuScreen,
  PauseScreen,
  PlayerSetupScreen,
  ResultScreen,
} from './components/MenuScreens';

const INITIAL_HUD: GameHudSnapshot = {
  levelId: 1,
  waterLevelCm: 28,
  maxWaterCm: 75,
  dangerWaterCm: 42,
  targetWaterCm: 14,
  failWaterCm: 75,
  peakWaterCm: 28,
  rainfallMmHr: 42,
  drainageRateCmSec: 0.16,
  inflowRateCmSec: 0.61,
  timeRemainingSec: 150,
  timeElapsedSec: 0,
  budgetRemaining: 900,
  budgetInitial: 900,
  score: 0,
  installedCount: 0,
  cloggedCount: 0,
  efficiencyPct: 20,
  basinFillPct: 0,
  selectedTool: 'pipe',
  cameraMode: 'third_person',
  objectives: [],
  safeHoldProgress: 0,
  interactPrompt: null,
  activeEngineeringTip: '',
  statusLabel: 'เฝ้าระวัง',
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FloodGameEngine | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const toastSeqRef = useRef(0);
  const pendingLevelRef = useRef<number>(1);
  const screenRef = useRef<ScreenMode>('menu');
  const playerRef = useRef<PlayerProfile>(loadPlayerProfile());

  const [screen, setScreen] = useState<ScreenMode>('menu');
  const [player, setPlayer] = useState<PlayerProfile>(() => loadPlayerProfile());
  const [highScores, setHighScores] = useState<HighScoreEntry[]>(() => loadHighScores());
  const [unlockedLevel, setUnlockedLevel] = useState<number>(() => loadUnlockedLevel());
  const [hud, setHud] = useState<GameHudSnapshot>(INITIAL_HUD);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [result, setResult] = useState<MissionResult | null>(null);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    toastSeqRef.current += 1;
    const id = toastSeqRef.current;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const sound = new SoundEngine();
    soundRef.current = sound;

    const engine = new FloodGameEngine(container, sound, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onToast: (t) => {
        pushToast(t);
      },
      onMissionEnd: (missionResult) => {
        const p = playerRef.current;
        const isNewHighScore = recordHighScore({
          levelId: missionResult.levelId,
          fullName: p.fullName || 'วิศวกรผู้ปฏิบัติงาน',
          classroom: p.classroom || '-',
          studentNumber: p.studentNumber || '-',
          score: missionResult.scoreBreakdown.total,
          grade: missionResult.grade,
          timeUsedSec: missionResult.timeUsedSec,
          efficiencyPct: missionResult.efficiencyPct,
        });
        if (missionResult.won) {
          unlockNextLevel(missionResult.levelId);
          setUnlockedLevel(loadUnlockedLevel());
        }
        setHighScores(loadHighScores());
        setResult({ ...missionResult, isNewHighScore });
        setScreen('result');
      },
      onPauseRequest: () => {
        if (screenRef.current === 'playing') {
          engineRef.current?.setPaused(true);
          setScreen('paused');
        } else if (screenRef.current === 'paused') {
          engineRef.current?.setPaused(false);
          setScreen('playing');
        }
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
      sound.dispose();
      soundRef.current = null;
    };
  }, [pushToast]);

  const startLevelFlow = useCallback((levelId: number) => {
    pendingLevelRef.current = levelId;
    if (!playerRef.current.fullName.trim()) {
      setScreen('player_setup');
      return;
    }
    setToasts([]);
    setResult(null);
    engineRef.current?.startLevel(levelId);
    setScreen('playing');
  }, []);

  const handleSavePlayer = useCallback((profile: PlayerProfile) => {
    savePlayerProfile(profile);
    setPlayer(profile);
    playerRef.current = profile;
    setToasts([]);
    setResult(null);
    engineRef.current?.startLevel(pendingLevelRef.current);
    setScreen('playing');
  }, []);

  const handleMainMenu = useCallback(() => {
    engineRef.current?.setShowcaseMode();
    setToasts([]);
    setScreen('menu');
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundRef.current?.unlock();
      soundRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleSelectTool = useCallback((tool: EquipmentType) => {
    soundRef.current?.unlock();
    engineRef.current?.setSelectedTool(tool);
  }, []);

  const handleToggleCamera = useCallback((mode: CameraMode) => {
    engineRef.current?.setCameraMode(mode);
  }, []);

  const handlePauseToggle = useCallback(() => {
    if (screen === 'playing') {
      engineRef.current?.setPaused(true);
      setScreen('paused');
    } else if (screen === 'paused') {
      engineRef.current?.setPaused(false);
      setScreen('playing');
    }
  }, [screen]);

  const handleRestartLevel = useCallback(() => {
    setToasts([]);
    setResult(null);
    engineRef.current?.startLevel(hud.levelId);
    setScreen('playing');
  }, [hud.levelId]);

  const handleNextLevel = useCallback(() => {
    const nextId = Math.min(LEVEL_CONFIGS.length, hud.levelId + 1);
    setToasts([]);
    setResult(null);
    engineRef.current?.startLevel(nextId);
    setScreen('playing');
  }, [hud.levelId]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0b1320]">
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Active Gameplay HUD */}
      {(screen === 'playing' || screen === 'paused') && (
        <GameHUD
          hud={hud}
          player={player}
          toasts={toasts}
          muted={muted}
          onSelectTool={handleSelectTool}
          onToggleCamera={handleToggleCamera}
          onToggleMute={handleToggleMute}
          onPause={handlePauseToggle}
          onInteract={() => engineRef.current?.interactNearest()}
        />
      )}

      {/* Main Menu */}
      {screen === 'menu' && (
        <MainMenuScreen
          player={player}
          onStart={() => startLevelFlow(1)}
          onOpenInstructions={() => setScreen('instructions')}
          onOpenLevelSelect={() => setScreen('level_select')}
          onOpenHighScores={() => setScreen('high_scores')}
          onOpenCredits={() => setScreen('credits')}
          onOpenPlayerSetup={() => {
            pendingLevelRef.current = 1;
            setScreen('player_setup');
          }}
        />
      )}

      {/* Player Registration */}
      {screen === 'player_setup' && (
        <PlayerSetupScreen
          initial={player}
          submitLabel={`บันทึกและเริ่มด่านที่ ${pendingLevelRef.current}`}
          onSave={handleSavePlayer}
          onClose={() => setScreen('menu')}
        />
      )}

      {/* Instructions */}
      {screen === 'instructions' && (
        <InstructionsScreen
          onClose={() => setScreen('menu')}
          onStartNow={() => startLevelFlow(1)}
        />
      )}

      {/* Level Select */}
      {screen === 'level_select' && (
        <LevelSelectScreen
          unlockedLevel={unlockedLevel}
          highScores={highScores}
          onSelectLevel={(id) => startLevelFlow(id)}
          onClose={() => setScreen('menu')}
        />
      )}

      {/* High Scores */}
      {screen === 'high_scores' && (
        <HighScoresScreen
          scores={highScores}
          onClear={() => {
            clearHighScores();
            setHighScores([]);
          }}
          onClose={() => setScreen('menu')}
        />
      )}

      {/* Credits */}
      {screen === 'credits' && (
        <CreditsScreen onClose={() => setScreen('menu')} />
      )}

      {/* Pause Overlay */}
      {screen === 'paused' && (
        <PauseScreen
          levelId={hud.levelId}
          onResume={() => {
            engineRef.current?.setPaused(false);
            setScreen('playing');
          }}
          onRestart={handleRestartLevel}
          onMainMenu={handleMainMenu}
        />
      )}

      {/* Mission Result Summary */}
      {screen === 'result' && result && (
        <ResultScreen
          result={result}
          player={player}
          hasNextLevel={result.levelId < LEVEL_CONFIGS.length}
          onRestart={handleRestartLevel}
          onNextLevel={handleNextLevel}
          onMainMenu={handleMainMenu}
        />
      )}
    </div>
  );
}
