import { motion } from 'motion/react';
import type { TabId } from '../types/kerjaku';
import { SPRING_SNAPPY } from '../utils/motion';

interface FloatingNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenQuickAdd: () => void;
}

const LEFT_TABS: Array<{ id: TabId; label: string; icon: string }> = [
  { id: 'beranda', label: 'Beranda', icon: 'home' },
  { id: 'jadwal', label: 'Jadwal Kerja', icon: 'calendar_month' },
];

const RIGHT_TABS: Array<{ id: TabId; label: string; icon: string }> = [
  { id: 'statistik', label: 'Statistik', icon: 'bar_chart' },
  { id: 'keuangan', label: 'Keuangan', icon: 'account_balance_wallet' },
];

export function FloatingNav({ activeTab, onSelectTab, onOpenQuickAdd }: FloatingNavProps) {
  const renderTabButton = (tab: { id: TabId; label: string; icon: string }) => {
    const isActive = activeTab === tab.id;
    return (
      <motion.button
        key={tab.id}
        type="button"
        whileTap={{ scale: 0.9 }}
        onClick={() => onSelectTab(tab.id)}
        aria-current={isActive ? 'page' : undefined}
        aria-label={tab.label}
        className={`relative w-11 h-11 rounded-full flex items-center justify-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
          isActive ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
        }`}
      >
        {isActive && (
          <motion.span
            layoutId="mobile-nav-pill"
            transition={SPRING_SNAPPY}
            className="absolute inset-0 rounded-full bg-primary-soft"
          />
        )}
        <span
          className={`relative z-10 material-symbols-outlined text-[20px] ${
            isActive ? 'material-symbols-filled' : ''
          }`}
        >
          {tab.icon}
        </span>
      </motion.button>
    );
  };

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-[358px] z-40 lg:hidden"
    >
      <div className="rounded-full bg-surface-container-lowest/90 backdrop-blur-xl border border-surface-container-lowest shadow-lg px-4 py-2 flex items-center justify-between">
        {LEFT_TABS.map(renderTabButton)}

        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.9 }}
          transition={SPRING_SNAPPY}
          onClick={onOpenQuickAdd}
          aria-label="Catat jam kerja baru"
          className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container shadow-md flex items-center justify-center hover:bg-primary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span className="material-symbols-outlined text-[22px]">add</span>
        </motion.button>

        {RIGHT_TABS.map(renderTabButton)}
      </div>
    </nav>
  );
}
