import type { WorkShift } from '../types/kerjaku';
import { formatHours, formatShortDate } from '../utils/formatters';

export type ReminderKind = 'night_before' | 'one_hour_before';

export interface ScheduledReminder {
  id: string;
  shiftId: string;
  kind: ReminderKind;
  triggerAt: number; // epoch ms
  shiftStartAt: number; // epoch ms
  title: string;
  body: string;
  shiftDate: string;
  startTime: string;
  endTime: string;
  shiftTitle: string;
}

const FIRED_STORAGE_KEY = 'kerjaku_fired_reminders_v1';

export function parseShiftStartMs(dateStr: string, startTime: string): number | null {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = startTime.split(':').map(Number);
  if ([y, m, d, hh, mm].some((n) => Number.isNaN(n))) return null;
  return new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
}

export function computeShiftReminders(shifts: WorkShift[]): ScheduledReminder[] {
  const reminders: ScheduledReminder[] = [];

  for (const shift of shifts) {
    const [y, m, d] = shift.date.split('-').map(Number);
    const shiftStartAt = parseShiftStartMs(shift.date, shift.startTime);
    if (!y || !m || !d || shiftStartAt === null) continue;

    // 1. Semalam sebelum hari kerja, pukul 20:00 (jam 8 malam)
    const nightBeforeAt = new Date(y, m - 1, d - 1, 20, 0, 0, 0).getTime();
    reminders.push({
      id: `${shift.id}_night_${nightBeforeAt}`,
      shiftId: shift.id,
      kind: 'night_before',
      triggerAt: nightBeforeAt,
      shiftStartAt,
      title: `Pengingat Besok: ${shift.title}`,
      body: `Besok (${formatShortDate(shift.date)}) Anda masuk pukul ${shift.startTime} – ${shift.endTime} (${formatHours(shift.hours)} jam). Siapkan perlengkapan & istirahat cukup!`,
      shiftDate: shift.date,
      startTime: shift.startTime,
      endTime: shift.endTime,
      shiftTitle: shift.title,
    });

    // 2. 1 jam sebelum jam masuk kerja
    const oneHourBeforeAt = shiftStartAt - 60 * 60 * 1000;
    reminders.push({
      id: `${shift.id}_1h_${oneHourBeforeAt}`,
      shiftId: shift.id,
      kind: 'one_hour_before',
      triggerAt: oneHourBeforeAt,
      shiftStartAt,
      title: `1 Jam Lagi Kerja: ${shift.title}`,
      body: `Jadwal ${shift.title} dimulai pukul ${shift.startTime} – ${shift.endTime}. Waktunya bersiap berangkat!`,
      shiftDate: shift.date,
      startTime: shift.startTime,
      endTime: shift.endTime,
      shiftTitle: shift.title,
    });
  }

  return reminders.sort((a, b) => a.triggerAt - b.triggerAt);
}

export function loadFiredReminderIds(): Set<string> {
  try {
    const raw = localStorage.getItem(FIRED_STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as unknown;
    if (Array.isArray(arr)) {
      return new Set(arr.filter((v): v is string => typeof v === 'string'));
    }
  } catch {
    // ignore
  }
  return new Set();
}

export function markReminderFired(id: string): void {
  const existing = loadFiredReminderIds();
  existing.add(id);
  const recent = Array.from(existing).slice(-300);
  try {
    localStorage.setItem(FIRED_STORAGE_KEY, JSON.stringify(recent));
  } catch {
    // ignore
  }
}

export async function dispatchSystemNotification(
  title: string,
  body: string,
  tag: string
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  const options: NotificationOptions = {
    body,
    tag,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    renotify: true,
  } as NotificationOptions;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, options);
        return true;
      }
    }
    new Notification(title, options);
    return true;
  } catch {
    try {
      new Notification(title, { body, tag, icon: '/pwa-192x192.png' });
      return true;
    } catch {
      return false;
    }
  }
}

export async function scheduleNativeTriggersIfSupported(
  reminders: ScheduledReminder[]
): Promise<void> {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    Notification.permission !== 'granted' ||
    !('serviceWorker' in navigator)
  ) {
    return;
  }

  // Experimental Notification Triggers API (Chromium Android when enabled)
  const TimestampTriggerCtor = (
    window as unknown as { TimestampTrigger?: new (timestamp: number) => unknown }
  ).TimestampTrigger;

  if (!TimestampTriggerCtor || !('showTrigger' in Notification.prototype)) {
    return;
  }

  try {
    const reg = await navigator.serviceWorker.ready;
    const now = Date.now();
    const upcoming = reminders
      .filter((r) => r.triggerAt > now && r.triggerAt - now <= 7 * 24 * 60 * 60 * 1000)
      .slice(0, 12);

    for (const r of upcoming) {
      await reg.showNotification(r.title, {
        body: r.body,
        tag: r.id,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        showTrigger: new TimestampTriggerCtor(r.triggerAt),
      } as NotificationOptions);
    }
  } catch {
    // Silently ignore on browsers without TimestampTrigger support
  }
}

export function formatReminderTriggerTime(ms: number): string {
  const d = new Date(ms);
  const dd = d.getDate();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${dd} ${months[d.getMonth()]} · ${hh}:${mm}`;
}
