import type { Transition } from 'motion/react';

export const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const PAGE_TRANSITION: Transition = {
  duration: 0.22,
  ease: SMOOTH_EASE,
};

export const POPOVER_TRANSITION: Transition = {
  duration: 0.18,
  ease: SMOOTH_EASE,
};

export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 440,
  damping: 32,
  mass: 0.8,
};

export const SPRING_SHEET: Transition = {
  type: 'spring',
  stiffness: 360,
  damping: 32,
  mass: 0.85,
};
