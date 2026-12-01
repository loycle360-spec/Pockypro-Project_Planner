import { create } from 'zustand';
import { projectRepository } from '@/src/db/project-repository';

type AppState = {
  startup: 'loading' | 'ready' | 'error';
  onboardingComplete: boolean;
  initialize: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
};

let initialization: Promise<void> | undefined;

export const useAppStore = create<AppState>((set) => ({
  startup: 'loading',
  onboardingComplete: false,
  initialize: () => {
    if (initialization) return initialization;
    set({ startup: 'loading' });
    initialization = projectRepository.isOnboarded()
      .then((onboardingComplete) => set({ onboardingComplete, startup: 'ready' }))
      .catch(() => set({ startup: 'error' }))
      .finally(() => { initialization = undefined; });
    return initialization;
  },
  completeOnboarding: async () => {
    await projectRepository.setOnboarded();
    set({ onboardingComplete: true });
  },
}));
