'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shirt, Heart, Sparkles, Plane, X, ChevronRight, ChevronLeft, Check } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useOnboardingStore } from '@/store/onboardingStore';
import { api } from '@/lib/api';

const steps = [
  {
    stepNumber: 1,
    title: 'Upload your clothes',
    sentence: 'Digitize your wardrobe in seconds with auto background removal and color tagging.',
    icon: Shirt,
    badgeText: 'Closet Cataloging',
  },
  {
    stepNumber: 2,
    title: 'Mark your favorites',
    sentence: 'Save outfits you love for quick access whenever you need instant inspiration.',
    icon: Heart,
    badgeText: 'Favorites & Curation',
  },
  {
    stepNumber: 3,
    title: 'Get daily outfit picks',
    sentence: 'Receive weather-smart outfit recommendations tailored for any occasion.',
    icon: Sparkles,
    badgeText: 'Smart Recommendations',
  },
  {
    stepNumber: 4,
    title: "Planning a trip? We'll help you pack",
    sentence: 'Generate complete packing lists pulled directly from your personal closet.',
    icon: Plane,
    badgeText: 'Travel & Packing',
  },
];

export const OnboardingWalkthrough: React.FC = () => {
  const { user, updateUser } = useAuthStore();
  const { isOpen, currentStep, closeTutorial, nextStep, prevStep, setStep } = useOnboardingStore();
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const activeStep = steps[currentStep];
  const StepIcon = activeStep.icon;
  const isLastStep = currentStep === steps.length - 1;

  const markOnboardingCompleted = async () => {
    if (user && !user.has_completed_onboarding) {
      try {
        setIsSubmitting(true);
        await api.patch('/auth/profile/', { has_completed_onboarding: true });
        updateUser({ has_completed_onboarding: true });
      } catch (error) {
        console.error('Failed to update onboarding status:', error);
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handleFinish = async () => {
    await markOnboardingCompleted();
    closeTutorial();
  };

  const handleSkip = async () => {
    await markOnboardingCompleted();
    closeTutorial();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/70 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 16 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="w-full max-w-lg bg-bg rounded-xl border border-hairline shadow-2xl overflow-hidden relative"
        >
          {/* Top Bar: Step Indicator & Skip Button */}
          <div className="px-6 pt-5 pb-3 flex items-center justify-between border-b border-hairline/60">
            <div className="flex items-center space-x-2">
              <span className="font-mono text-xs font-bold text-brass uppercase tracking-widest bg-surface border border-hairline px-2.5 py-1 rounded">
                Step {activeStep.stepNumber} of {steps.length}
              </span>
            </div>

            <button
              onClick={handleSkip}
              disabled={isSubmitting}
              className="text-xs font-mono text-taupe hover:text-ink transition-colors flex items-center space-x-1 px-2 py-1 rounded hover:bg-surface border border-transparent hover:border-hairline"
            >
              <span>Skip</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Main Card Content */}
          <div className="p-6 sm:p-8 space-y-6 text-center">
            {/* Step Icon Badge */}
            <motion.div
              key={`icon-${activeStep.stepNumber}`}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className="mx-auto w-20 h-20 rounded-2xl bg-surface border-2 border-hairline flex items-center justify-center text-accent shadow-sm relative group"
            >
              <div className="absolute -inset-1 rounded-2xl bg-brass/10 blur-sm -z-10" />
              <StepIcon className="w-10 h-10 stroke-[1.5] text-accent" />
            </motion.div>

            {/* Step Heading & Short Sentence */}
            <div className="space-y-2 max-w-md mx-auto">
              <motion.h2
                key={`title-${activeStep.stepNumber}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-2xl sm:text-3xl font-display font-semibold italic text-ink leading-tight"
              >
                {activeStep.title}
              </motion.h2>
              <motion.p
                key={`sentence-${activeStep.stepNumber}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
                className="font-sans text-sm text-taupe leading-relaxed"
              >
                {activeStep.sentence}
              </motion.p>
            </div>

            {/* Step Dots Navigation */}
            <div className="flex items-center justify-center space-x-2 pt-2">
              {steps.map((step, idx) => (
                <button
                  key={step.stepNumber}
                  onClick={() => setStep(idx)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx === currentStep
                      ? 'w-7 bg-brass'
                      : 'w-2 bg-hairline hover:bg-taupe/40'
                  }`}
                  aria-label={`Go to step ${step.stepNumber}`}
                />
              ))}
            </div>
          </div>

          {/* Footer Controls */}
          <div className="px-6 py-4 bg-surface border-t border-hairline flex items-center justify-between">
            {currentStep > 0 ? (
              <button
                onClick={prevStep}
                disabled={isSubmitting}
                className="flex items-center space-x-1.5 font-sans text-xs font-semibold uppercase tracking-wider text-taupe hover:text-ink px-3 py-2 rounded-md hover:bg-bg border border-hairline transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}

            {isLastStep ? (
              <button
                onClick={handleFinish}
                disabled={isSubmitting}
                className="flex items-center space-x-2 font-sans text-xs font-bold uppercase tracking-widest bg-accent hover:bg-accent-hover text-white px-5 py-2.5 rounded-md shadow-sm transition-all duration-200"
              >
                <span>Get Started</span>
                <Check className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={nextStep}
                disabled={isSubmitting}
                className="flex items-center space-x-2 font-sans text-xs font-bold uppercase tracking-widest bg-accent hover:bg-accent-hover text-white px-5 py-2.5 rounded-md shadow-sm transition-all duration-200"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
