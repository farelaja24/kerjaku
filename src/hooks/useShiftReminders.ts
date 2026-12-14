import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  computeShiftReminders,
  dispatchSystemNotification,
  loadFiredReminderIds,
  markReminderFired,
  scheduleNativeTriggersIfSupported,
  type ScheduledReminder,
} from '../services/reminderService';
import type { WorkShift } from '../types/kerjaku';

export function useShiftReminders(
  shifts: WorkShift[],
  onReminderFired?: (reminder: ScheduledReminder) => void
) {
  const [permission, setPermission] = useState<NotificationPermission>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'default'
  );

  const [recentAlerts, setRecentAlerts] = useState<ScheduledReminder[]>([]);

  const allReminders = useMemo(() => computeShiftReminders(shifts), [shifts]);

  const upcomingReminders = useMemo(() => {
    const now = Date.now();
    return allReminders.filter((r) => r.shiftStartAt >= now - 60 * 60 * 1000).slice(0, 10);
  }, [allReminders]);

  const requestPermission = useCallback(async (): Promise<NotificationPermission> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'denied';
    }
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === 'granted') {
      await scheduleNativeTriggersIfSupported(allReminders);
    }
    return result;
  }, [allReminders]);

  const sendTestNotification = useCallback(
    async (sampleShift?: WorkShift) => {
      let perm = permission;
      if (perm === 'default') {
        perm = await requestPermission();
      }
      const title = sampleShift
        ? `Pengingat Kerja: ${sampleShift.title}`
        : 'Pengingat KerjaKu Aktif';
      const body = sampleShift
        ? `Otomatis aktif: pengingat jam 20:00 malam sebelumnya & 1 jam sebelum pukul ${sampleShift.startTime}.`
        : 'Notifikasi pengingat jam 20:00 malam sebelumnya & 1 jam sebelum masuk kerja siap berjalan!';
      const ok = await dispatchSystemNotification(title, body, `kerjaku-test-${Date.now()}`);
      return { perm, deliveredSystem: ok };
    },
    [permission, requestPermission]
  );

  // Schedule native OS triggers whenever shifts or permission updates
  useEffect(() => {
    if (permission === 'granted') {
      void scheduleNativeTriggersIfSupported(allReminders);
    }
  }, [allReminders, permission]);

  // Live check loop every 15s + on visibilitychange to catch due reminders
  useEffect(() => {
    const checkDueReminders = async () => {
      const now = Date.now();
      const firedIds = loadFiredReminderIds();
      // Catch up reminders whose trigger time passed within the last 30 minutes
      // and whose shift hasn't started more than 15 minutes ago
      const catchupWindowMs = 30 * 60 * 1000;

      for (const reminder of allReminders) {
        if (firedIds.has(reminder.id)) continue;
        const isDue =
          reminder.triggerAt <= now &&
          now - reminder.triggerAt <= catchupWindowMs &&
          now <= reminder.shiftStartAt + 15 * 60 * 1000;

        if (isDue) {
          markReminderFired(reminder.id);
          setRecentAlerts((prev) => [reminder, ...prev].slice(0, 6));
          onReminderFired?.(reminder);
          await dispatchSystemNotification(reminder.title, reminder.body, reminder.id);
        }
      }
    };

    void checkDueReminders();
    const timer = window.setInterval(() => {
      void checkDueReminders();
    }, 15000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        if ('Notification' in window) {
          setPermission(Notification.permission);
        }
        void checkDueReminders();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [allReminders, onReminderFired]);

  return {
    permission,
    supported: typeof window !== 'undefined' && 'Notification' in window,
    upcomingReminders,
    recentAlerts,
    requestPermission,
    sendTestNotification,
  };
}
