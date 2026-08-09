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
      <div className="fixed inset-0 z-50 flex items-center justify-center p-sp-3 bg-black/50 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.98, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.98, y: 8 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="w-full max-w-lg bg-white rounded-2xl border border-hairline shadow-2xl overflow-hidden relative"
        >
          {/* Top Bar: Step Indicator & Skip Button */}
          <div className="px-sp-4 pt-sp-3 pb-sp-2 flex items-center justify-between border-b border-hairline">
            <div className="flex items-center space-x-sp-1">
              <span className="text-xs font-semibold text-secondary uppercase tracking-wide bg-[#F5F5F7] border border-hairline px-2.5 py-1 rounded-full">
                Step {activeStep.stepNumber} of {steps.length}
              </span>
            </div>

            <button
              onClick={handleSkip}
              disabled={isSubmitting}
              className="text-xs text-secondary hover:text-ink transition-colors flex items-center space-x-1 px-2.5 py-1 rounded-full hover:bg-[#F5F5F7] font-medium"
            >
              <span>Skip</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Main Card Content */}
          <div className="p-sp-4 sm:p-sp-5 space-y-sp-4 text-center">
            {/* Step Icon Badge */}
            <motion.div
              key={`icon-${activeStep.stepNumber}`}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 25 }}
              className="mx-auto w-20 h-20 rounded-2xl bg-[#F5F5F7] border border-hairline flex items-center justify-center text-accent shadow-xs relative group"
            >
              <StepIcon className="w-10 h-10 stroke-[1.5] text-accent" />
            </motion.div>

            {/* Step Heading & Short Sentence */}
            <div className="space-y-sp-1 max-w-md mx-auto">
              <motion.h2
                key={`title-${activeStep.stepNumber}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="text-2xl sm:text-3xl font-semibold text-ink leading-tight tracking-tight"
              >
                {activeStep.title}
              </motion.h2>
              <motion.p
                key={`sentence-${activeStep.stepNumber}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05, duration: 0.35 }}
                className="text-sm text-secondary leading-relaxed"
              >
                {activeStep.sentence}
              </motion.p>
            </div>

            {/* Step Dots Navigation */}
            <div className="flex items-center justify-center space-x-sp-1 pt-1">
              {steps.map((step, idx) => (
                <button
                  key={step.stepNumber}
                  onClick={() => setStep(idx)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx === currentStep
                      ? 'w-7 bg-accent'
                      : 'w-2 bg-hairline hover:bg-secondary/40'
                  }`}
                  aria-label={`Go to step ${step.stepNumber}`}
                />
              ))}
            </div>
          </div>

          {/* Footer Controls */}
          <div className="px-sp-4 py-3 bg-[#F5F5F7] border-t border-hairline flex items-center justify-between">
            {currentStep > 0 ? (
              <button
                onClick={prevStep}
                disabled={isSubmitting}
                className="flex items-center space-x-sp-1 text-xs font-semibold uppercase tracking-wider text-secondary hover:text-ink px-3.5 py-2 rounded-full hover:bg-white border border-hairline transition-colors"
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
                className="flex items-center space-x-sp-1 text-xs font-semibold uppercase tracking-wider bg-accent hover:bg-accent-hover text-white px-5 py-2.5 rounded-full transition-colors duration-200"
              >
                <span>Get Started</span>
                <Check className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={nextStep}
                disabled={isSubmitting}
                className="flex items-center space-x-sp-1 text-xs font-semibold uppercase tracking-wider bg-accent hover:bg-accent-hover text-white px-5 py-2.5 rounded-full transition-colors duration-200"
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
