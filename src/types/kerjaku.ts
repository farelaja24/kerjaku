export type TabId = 'beranda' | 'jadwal' | 'statistik' | 'keuangan';

export type ShiftType = 'pagi' | 'siang' | 'malam' | 'custom';

export type ShiftSource = 'manual' | 'scan' | 'seed';

export type TransactionType = 'in' | 'out';

export type TransactionCategory =
  | 'gaji'
  | 'belanja'
  | 'transport'
  | 'tagihan'
  | 'tabungan'
  | 'lainnya';

export interface UserProfile {
  userId: string;
  displayName: string;
  hourlyRate: number;
  monthlyTargetHours: number;
  monthlySavingTarget: number;
  avatarPreset?: string;
}

export interface WorkShift {
  id: string;
  ownerId: string;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  title: string;
  shiftType: ShiftType;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  hours: number;
  hourlyRate: number;
  estimatedPay: number;
  source: ShiftSource;
}

export interface FinanceTransaction {
  id: string;
  ownerId: string;
  monthKey: string; // YYYY-MM
  date: string; // YYYY-MM-DD
  title: string;
  type: TransactionType;
  category: TransactionCategory;
  amount: number;
}

export interface ScanLog {
  id: string;
  ownerId: string;
  monthKey: string;
  summary: string;
  detectedCount: number;
}

export interface ScannedShiftCandidate {
  date: string;
  title: string;
  shiftType: ShiftType;
  startTime: string;
  endTime: string;
}

export interface MonthOption {
  key: string; // YYYY-MM
  shortLabel: string; // Des 2026
  commaLabel: string; // Des, 2026
  fullLabel: string; // Desember 2026
}
