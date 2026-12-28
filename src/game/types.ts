export type EquipmentType =
  | 'pipe'
  | 'pump'
  | 'basin'
  | 'channel'
  | 'grate'
  | 'permeable';

export type ScreenMode =
  | 'menu'
  | 'player_setup'
  | 'instructions'
  | 'level_select'
  | 'high_scores'
  | 'credits'
  | 'playing'
  | 'paused'
  | 'result';

export type CameraMode = 'third_person' | 'free';

export type Grade = 'S' | 'A' | 'B' | 'C';

export interface PlayerProfile {
  fullName: string;
  classroom: string;
  studentNumber: string;
}

export interface EquipmentSpec {
  id: EquipmentType;
  keyNum: string;
  nameTh: string;
  shortNameTh: string;
  cost: number;
  drainRate: number; // cm/s equivalent reduction
  storageBonus: number; // retention capacity contribution (level % buffer)
  infiltrationRate: number; // rain reduction factor (cm/s)
  colorHex: string;
  engineeringRole: string;
  bestPlacement: string;
  interactLabel?: string;
}

export interface PlacementSlotDef {
  id: string;
  allowedType: EquipmentType;
  x: number;
  z: number;
  rotationY?: number;
  labelTh: string;
  preinstalled?: boolean;
  levelAvailability: number[]; // which level IDs activate this slot
}

export interface ObjectiveItem {
  id: string;
  labelTh: string;
  completed: boolean;
  progressText?: string;
}

export interface LevelConfig {
  id: number;
  titleTh: string;
  subtitleTh: string;
  difficultyTh: string;
  budget: number;
  durationSec: number; // max mission time
  winHoldSec: number; // seconds to hold safe water level or finish target
  initialWaterCm: number;
  baseRainfallMmHr: number;
  peakRainfallMmHr: number;
  targetWaterCm: number; // must reach <= this (and sustain/complete)
  dangerWaterCm: number; // above this triggers flood penalty (-50)
  failWaterCm: number; // instant mission fail threshold
  clogIntervalSec: number; // 0 = rare/manual tutorial clog
  maxActiveClogs: number;
  gradeThresholds: {
    S: number;
    A: number;
    B: number;
  };
  tipsTh: string[];
  requiredCounts: Partial<Record<EquipmentType, number>>;
}

export interface ScoreBreakdown {
  drainSuccess: number; // +100
  optimalPlacements: number; // count * +50
  budgetBonus: number; // +100
  floodPreventionBonus: number; // +200
  timeBonus: number; // up to +100
  wrongPlacementPenalty: number; // count * -30
  floodOverflowPenalty: number; // count * -50
  cleanBonus: number; // extra reward for clearing debris (+25 each)
  boostBonus: number; // pump boost? kept subtle / zero-clutter
  total: number;
}

export interface HighScoreEntry {
  id: string;
  levelId: number;
  fullName: string;
  classroom: string;
  studentNumber: string;
  score: number;
  grade: Grade;
  timeUsedSec: number;
  efficiencyPct: number;
  savedAt: string;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'warning' | 'danger' | 'info';
  delta?: string;
}

export interface GameHudSnapshot {
  levelId: number;
  waterLevelCm: number;
  maxWaterCm: number;
  dangerWaterCm: number;
  targetWaterCm: number;
  failWaterCm: number;
  peakWaterCm: number;
  rainfallMmHr: number;
  drainageRateCmSec: number;
  inflowRateCmSec: number;
  timeRemainingSec: number;
  timeElapsedSec: number;
  budgetRemaining: number;
  budgetInitial: number;
  score: number;
  installedCount: number;
  cloggedCount: number;
  efficiencyPct: number;
  basinFillPct: number;
  selectedTool: EquipmentType;
  cameraMode: CameraMode;
  objectives: ObjectiveItem[];
  safeHoldProgress: number; // 0..1
  interactPrompt: {
    slotId: string;
    text: string;
    subtext?: string;
  } | null;
  activeEngineeringTip: string;
  statusLabel: 'ปกติ' | 'เฝ้าระวัง' | 'วิกฤต';
}

export interface MissionResult {
  levelId: number;
  won: boolean;
  reasonTh: string;
  scoreBreakdown: ScoreBreakdown;
  grade: Grade;
  timeUsedSec: number;
  installedCount: number;
  efficiencyPct: number;
  budgetRemaining: number;
  peakWaterCm: number;
  finalWaterCm: number;
  clearsCount: number;
  wrongAttempts: number;
  overflowCount: number;
  isNewHighScore: boolean;
}

export const CREATOR_INFO = {
  fullName: 'นายชนาธิป สมัครสมาน',
  classroom: 'ชั้นมัธยมศึกษาปีที่ 4/12',
  studentNumber: 'เลขที่ 29',
  projectTitle: 'Flood Rescue Engineer: วิศวกรพิชิตน้ำท่วม',
};

export const WELCOME_TEXT =
  'ยินดีต้อนรับสู่อาชีพวิศวกรแก้ไขปัญหาน้ำท่วม ผู้เล่นจะต้องออกแบบระบบระบายน้ำเพื่อแก้ไขปัญหาน้ำท่วมขังบนถนนในช่วงฝนตกหนัก เลือกใช้อุปกรณ์ให้เหมาะสมกับสถานการณ์ วางแผนการใช้งบประมาณ และบริหารเวลาเพื่อให้สามารถระบายน้ำได้อย่างมีประสิทธิภาพ';

export const CONTROL_GUIDE = [
  { key: 'W A S D / Space', desc: 'เคลื่อนที่และกระโดดตัวละครวิศวกร' },
  { key: 'Mouse', desc: 'คลิกขวาค้าง/ลากเพื่อหมุนกล้องและซูมด้วยล้อเมาส์' },
  { key: 'คลิกเมาส์ / 1-6', desc: 'เลือกอุปกรณ์วิศวกรรม' },
  { key: 'คลิกบนพื้นที่', desc: 'ติดตั้งอุปกรณ์ลงในจุดที่เหมาะสม' },
  { key: 'E', desc: 'โต้ตอบกับอุปกรณ์ (ทำความสะอาดตะแกรง / เร่งเครื่องสูบน้ำ)' },
  { key: 'ESC', desc: 'หยุดเกมหรือเปิดเมนู' },
];

export const EQUIPMENT_SPECS: Record<EquipmentType, EquipmentSpec> = {
  pipe: {
    id: 'pipe',
    keyNum: '1',
    nameTh: 'ท่อระบายน้ำ',
    shortNameTh: 'ท่อระบายน้ำ',
    cost: 150,
    drainRate: 0.45,
    storageBonus: 0,
    infiltrationRate: 0,
    colorHex: '#38bdf8',
    engineeringRole: 'ลำเลียงน้ำฝนใต้ผิวถนนลงสู่คลองระบายน้ำหลักได้อย่างต่อเนื่อง',
    bestPlacement: 'ช่องวางท่อริมขอบถนน',
    interactLabel: 'ตรวจสอบแรงดันน้ำในท่อ',
  },
  grate: {
    id: 'grate',
    keyNum: '2',
    nameTh: 'ตะแกรงดักขยะ',
    shortNameTh: 'ตะแกรงดักขยะ',
    cost: 100,
    drainRate: 0.28,
    storageBonus: 0,
    infiltrationRate: 0,
    colorHex: '#a3e635',
    engineeringRole: 'ดักเศษขยะและใบไม้ไม่ให้เข้าไปอุดตันท่อ ช่วยรักษาประสิทธิภาพการระบายน้ำ',
    bestPlacement: 'ช่องรับน้ำริมฟุตบาท',
    interactLabel: 'ทำความสะอาดเศษขยะบนตะแกรง',
  },
  channel: {
    id: 'channel',
    keyNum: '3',
    nameTh: 'รางระบายน้ำ',
    shortNameTh: 'รางระบายน้ำ',
    cost: 120,
    drainRate: 0.36,
    storageBonus: 4,
    infiltrationRate: 0,
    colorHex: '#22d3ee',
    engineeringRole: 'รางเปิดรับน้ำผิวจราจรโดยตรง เหมาะสำหรับดักน้ำไหลบ่าช่วงฝนตกหนัก',
    bestPlacement: 'แนวขอบทางผิวจราจร',
    interactLabel: 'ตรวจเช็กการไหลในรางน้ำ',
  },
  permeable: {
    id: 'permeable',
    keyNum: '4',
    nameTh: 'พื้นถนนซึมน้ำ',
    shortNameTh: 'พื้นถนนซึมน้ำ',
    cost: 180,
    drainRate: 0.18,
    storageBonus: 6,
    infiltrationRate: 0.32,
    colorHex: '#34d399',
    engineeringRole: 'บล็อกปูถนนที่มีช่องว่างให้น้ำฝนซึมลงชั้นหินและดินใต้ถนน ลดน้ำท่วมขังตั้งแต่ต้นทาง',
    bestPlacement: 'พื้นที่ผิวถนนกลางเลน',
    interactLabel: 'ทดสอบอัตราการซึมน้ำ',
  },
  pump: {
    id: 'pump',
    keyNum: '5',
    nameTh: 'เครื่องสูบน้ำ',
    shortNameTh: 'เครื่องสูบน้ำ',
    cost: 320,
    drainRate: 1.05,
    storageBonus: 0,
    infiltrationRate: 0,
    colorHex: '#f59e0b',
    engineeringRole: 'เครื่องสูบน้ำแรงดันสูง ช่วยเร่งดึงน้ำท่วมขังออกสู่คลองในยามวิกฤต',
    bestPlacement: 'แท่นติดตั้งเครื่องสูบใกล้คลอง',
    interactLabel: 'เร่งกำลังเครื่องสูบน้ำชั่วคราว',
  },
  basin: {
    id: 'basin',
    keyNum: '6',
    nameTh: 'บ่อพักน้ำ',
    shortNameTh: 'บ่อพักน้ำ',
    cost: 260,
    drainRate: 0.25,
    storageBonus: 26,
    infiltrationRate: 0.12,
    colorHex: '#818cf8',
    engineeringRole: 'แก้มลิงขนาดเล็กสำหรับหน่วงและกักเก็บน้ำส่วนเกิน ช่วยลดระดับน้ำสูงสุดบนถนน',
    bestPlacement: 'ลานบ่อพักน้ำข้างทางเท้า',
    interactLabel: 'ระบายน้ำสำรองออกจากบ่อพัก',
  },
};

export const EQUIPMENT_ORDER: EquipmentType[] = [
  'pipe',
  'grate',
  'channel',
  'permeable',
  'pump',
  'basin',
];

export const LEVEL_CONFIGS: LevelConfig[] = [
  {
    id: 1,
    titleTh: 'ด่านที่ 1: ฝึกเป็นวิศวกร',
    subtitleTh: 'เรียนรู้การวางท่อระบายน้ำ ตะแกรงดักขยะ และทดลองระบายน้ำจากถนน',
    difficultyTh: 'ระดับพื้นฐาน',
    budget: 900,
    durationSec: 150,
    winHoldSec: 6,
    initialWaterCm: 28,
    baseRainfallMmHr: 42,
    peakRainfallMmHr: 60,
    targetWaterCm: 14,
    dangerWaterCm: 42,
    failWaterCm: 75,
    clogIntervalSec: 26,
    maxActiveClogs: 1,
    gradeThresholds: { S: 600, A: 460, B: 300 },
    tipsTh: [
      'เริ่มติดตั้งท่อระบายน้ำที่ช่องสีฟ้า (1) และตะแกรงดักขยะที่ช่องสีเขียว (2)',
      'หากตะแกรงมีเศษขยะอุดตัน ให้เดินเข้าไปใกล้แล้วกด E เพื่อทำความสะอาด',
      'ติดตั้งอุปกรณ์เพิ่มเพื่อลดระดับน้ำให้ต่ำกว่า 14 ซม. และรักษาไว้ 6 วินาที',
    ],
    requiredCounts: { pipe: 2, grate: 2 },
  },
  {
    id: 2,
    titleTh: 'ด่านที่ 2: ฝนตกหนัก',
    subtitleTh: 'รับมือฝนตกต่อเนื่อง ออกแบบระบบระบายน้ำและป้องกันน้ำท่วมถนน',
    difficultyTh: 'ระดับกลาง',
    budget: 1200,
    durationSec: 165,
    winHoldSec: 8,
    initialWaterCm: 34,
    baseRainfallMmHr: 78,
    peakRainfallMmHr: 108,
    targetWaterCm: 16,
    dangerWaterCm: 44,
    failWaterCm: 78,
    clogIntervalSec: 17,
    maxActiveClogs: 2,
    gradeThresholds: { S: 720, A: 540, B: 360 },
    tipsTh: [
      'ผสานรางระบายน้ำ (3) และพื้นถนนซึมน้ำ (4) เพื่อลดปริมาณน้ำไหลบ่าบนถนน',
      'หมั่นตรวจเช็กตะแกรงดักขยะ ฝนหนักจะพัดพาใบไม้มาอุดตันได้เร็วขึ้น',
      'บริหารงบประมาณให้เหลืออย่างน้อย 25% เพื่อรับโบนัสคุ้มค่า +100 คะแนน',
    ],
    requiredCounts: { pipe: 2, channel: 2, permeable: 1 },
  },
  {
    id: 3,
    titleTh: 'ด่านที่ 3: วิกฤตน้ำท่วม',
    subtitleTh: 'พายุฝนตกหนักมาก ต้องวางแผนติดตั้งเครื่องสูบน้ำและบ่อพักน้ำให้ทันเวลา',
    difficultyTh: 'ระดับท้าทาย',
    budget: 1650,
    durationSec: 180,
    winHoldSec: 10,
    initialWaterCm: 40,
    baseRainfallMmHr: 112,
    peakRainfallMmHr: 148,
    targetWaterCm: 18,
    dangerWaterCm: 46,
    failWaterCm: 80,
    clogIntervalSec: 13,
    maxActiveClogs: 3,
    gradeThresholds: { S: 850, A: 650, B: 430 },
    tipsTh: [
      'ติดตั้งเครื่องสูบน้ำ (5) ใกล้คลอง และบ่อพักน้ำ (6) ข้างทางเท้าเพื่อรับน้ำก้อนใหญ่',
      'เดินเข้าไปที่เครื่องสูบน้ำแล้วกด E เพื่อเร่งกำลังสูบชั่วคราวในจังหวะฝนพีค',
      'ควบคุมระดับน้ำไม่ให้เกิน 46 ซม. เพื่อหลีกเลี่ยงการหักคะแนน -50 และคว้าโบนัส +200',
    ],
    requiredCounts: { pump: 2, basin: 1, pipe: 2 },
  },
];

// All placement slots mapped directly onto our 3D urban street layout
// Road X: -22..+22, Road Z: -5.4..+5.4, Canal X: +24.5..+31.5
export const PLACEMENT_SLOTS: PlacementSlotDef[] = [
  // Drain Pipe culvert slots (along curb edges toward the East canal)
  { id: 'pipe_n1', allowedType: 'pipe', x: -8, z: -5.3, rotationY: 0, labelTh: 'ช่องท่อระบายน้ำฝั่งเหนือ A', levelAvailability: [1, 2, 3] },
  { id: 'pipe_n2', allowedType: 'pipe', x: 6, z: -5.3, rotationY: 0, labelTh: 'ช่องท่อระบายน้ำฝั่งเหนือ B', levelAvailability: [1, 2, 3] },
  { id: 'pipe_s1', allowedType: 'pipe', x: -4, z: 5.3, rotationY: 0, labelTh: 'ช่องท่อระบายน้ำฝั่งใต้ A', levelAvailability: [1, 2, 3] },
  { id: 'pipe_s2', allowedType: 'pipe', x: 11, z: 5.3, rotationY: 0, labelTh: 'ช่องท่อระบายน้ำฝั่งใต้ B', levelAvailability: [2, 3] },

  // Trash Grate catch inlets (at low curb points)
  { id: 'grate_n1', allowedType: 'grate', x: -13.5, z: -4.8, rotationY: 0, labelTh: 'ช่องรับน้ำตะแกรงฝั่งเหนือ A', levelAvailability: [1, 2, 3] },
  { id: 'grate_n2', allowedType: 'grate', x: 0.5, z: -4.8, rotationY: 0, labelTh: 'ช่องรับน้ำตะแกรงฝั่งเหนือ B', levelAvailability: [1, 2, 3] },
  { id: 'grate_s1', allowedType: 'grate', x: -10.5, z: 4.8, rotationY: Math.PI, labelTh: 'ช่องรับน้ำตะแกรงฝั่งใต้ A', levelAvailability: [1, 2, 3] },
  { id: 'grate_s2', allowedType: 'grate', x: 4.5, z: 4.8, rotationY: Math.PI, labelTh: 'ช่องรับน้ำตะแกรงฝั่งใต้ B', levelAvailability: [2, 3] },

  // Drainage Channels (linear curb runoff trenches)
  { id: 'chan_n1', allowedType: 'channel', x: -1.5, z: -3.9, rotationY: 0, labelTh: 'แนวรางระบายน้ำฝั่งเหนือ', levelAvailability: [1, 2, 3] },
  { id: 'chan_s1', allowedType: 'channel', x: 2.0, z: 3.9, rotationY: 0, labelTh: 'แนวรางระบายน้ำฝั่งใต้ A', levelAvailability: [2, 3] },
  { id: 'chan_s2', allowedType: 'channel', x: -12.0, z: 3.9, rotationY: 0, labelTh: 'แนวรางระบายน้ำฝั่งใต้ B', levelAvailability: [2, 3] },
  { id: 'chan_n2', allowedType: 'channel', x: 13.5, z: -3.9, rotationY: 0, labelTh: 'แนวรางระบายน้ำตะวันออก', levelAvailability: [3] },

  // Permeable Pavement road bays (center road strips)
  { id: 'perm_1', allowedType: 'permeable', x: -14, z: 0, rotationY: 0, labelTh: 'พื้นที่ถนนซึมน้ำ โซนตะวันตก', levelAvailability: [1, 2, 3] },
  { id: 'perm_2', allowedType: 'permeable', x: -2, z: -1.2, rotationY: 0, labelTh: 'พื้นที่ถนนซึมน้ำ โซนกลาง', levelAvailability: [2, 3] },
  { id: 'perm_3', allowedType: 'permeable', x: 8, z: 1.2, rotationY: 0, labelTh: 'พื้นที่ถนนซึมน้ำ โซนตะวันออก', levelAvailability: [2, 3] },
  { id: 'perm_4', allowedType: 'permeable', x: 16, z: -1.0, rotationY: 0, labelTh: 'พื้นที่ถนนซึมน้ำ ใกล้แยกคลอง', levelAvailability: [3] },

  // Water Pumps (canal-side concrete pump stations)
  { id: 'pump_n', allowedType: 'pump', x: 20.8, z: -5.8, rotationY: -Math.PI / 2, labelTh: 'แท่นเครื่องสูบน้ำฝั่งเหนือ', levelAvailability: [2, 3] },
  { id: 'pump_s', allowedType: 'pump', x: 20.8, z: 5.8, rotationY: -Math.PI / 2, labelTh: 'แท่นเครื่องสูบน้ำฝั่งใต้', levelAvailability: [2, 3] },
  { id: 'pump_mid', allowedType: 'pump', x: 20.8, z: 0, rotationY: -Math.PI / 2, labelTh: 'แท่นเครื่องสูบน้ำหลักกลางคลอง', levelAvailability: [3] },

  // Retention Basins (pocket plaza tanks beside sidewalks)
  { id: 'basin_n', allowedType: 'basin', x: 13.5, z: -10.8, rotationY: 0, labelTh: 'ลานบ่อพักน้ำฝั่งเหนือ', levelAvailability: [2, 3] },
  { id: 'basin_s', allowedType: 'basin', x: -7.0, z: 10.8, rotationY: 0, labelTh: 'ลานบ่อพักน้ำฝั่งใต้', levelAvailability: [3] },
];

export function computeGrade(score: number, level: LevelConfig): Grade {
  if (score >= level.gradeThresholds.S) return 'S';
  if (score >= level.gradeThresholds.A) return 'A';
  if (score >= level.gradeThresholds.B) return 'B';
  return 'C';
}
