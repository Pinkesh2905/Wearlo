import { create } from 'zustand';

interface OnboardingState {
  isOpen: boolean;
  currentStep: number;
  justRegistered: boolean;
  triggerFirstSignup: () => void;
  openTutorial: () => void;
  closeTutorial: () => void;
  nextStep: () => void;
  prevStep: () => void;
  setStep: (step: number) => void;
}

export const useOnboardingStore = create<OnboardingState>((set) => ({
  isOpen: false,
  currentStep: 0,
  justRegistered: false,

  triggerFirstSignup: () => {
    set({ justRegistered: true, isOpen: true, currentStep: 0 });
  },

  openTutorial: () => {
    set({ isOpen: true, currentStep: 0 });
  },

  closeTutorial: () => {
    set({ isOpen: false, currentStep: 0, justRegistered: false });
  },

  nextStep: () => {
    set((state) => ({ currentStep: Math.min(state.currentStep + 1, 3) }));
  },

  prevStep: () => {
    set((state) => ({ currentStep: Math.max(state.currentStep - 1, 0) }));
  },

  setStep: (step: number) => {
    set({ currentStep: Math.max(0, Math.min(step, 3)) });
  },
}));
