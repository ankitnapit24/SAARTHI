import { create } from 'zustand';

export interface A11yState {
  highContrast: boolean;
  fontSize: 'normal' | 'large' | 'x-large';
  soundAlerts: boolean;
  hapticFeedback: boolean;
  announcement: string | null;
  announcementPoliteness: 'polite' | 'assertive';

  toggleHighContrast: () => void;
  setFontSize: (size: 'normal' | 'large' | 'x-large') => void;
  toggleSoundAlerts: () => void;
  toggleHapticFeedback: () => void;
  announce: (message: string, politeness?: 'polite' | 'assertive') => void;
  clearAnnouncement: () => void;
}

export const useA11yStore = create<A11yState>((set) => ({
  highContrast: false,
  fontSize: 'normal',
  soundAlerts: true,
  hapticFeedback: true,
  announcement: null,
  announcementPoliteness: 'polite',

  toggleHighContrast: () =>
    set((state) => {
      const next = !state.highContrast;
      if (next) {
        document.documentElement.classList.add('high-contrast');
      } else {
        document.documentElement.classList.remove('high-contrast');
      }
      return { highContrast: next };
    }),

  setFontSize: (fontSize) => set({ fontSize }),
  toggleSoundAlerts: () => set((state) => ({ soundAlerts: !state.soundAlerts })),
  toggleHapticFeedback: () => set((state) => ({ hapticFeedback: !state.hapticFeedback })),

  announce: (announcement, announcementPoliteness = 'polite') =>
    set({ announcement, announcementPoliteness }),

  clearAnnouncement: () => set({ announcement: null }),
}));
