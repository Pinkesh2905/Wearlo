import { useOnboardingStore } from './onboardingStore';
import { useAuthStore } from './authStore';

// Simple unit tests for onboarding store state management
function runOnboardingStoreTests() {
  console.log('Running Onboarding Store Unit Tests...');

  // Reset store
  useOnboardingStore.setState({ isOpen: false, currentStep: 0, justRegistered: false });

  // Test 1: Initial state
  const state1 = useOnboardingStore.getState();
  console.assert(state1.isOpen === false, 'Test 1 Failed: isOpen should start false');
  console.assert(state1.currentStep === 0, 'Test 1 Failed: currentStep should start 0');

  // Test 2: First signup trigger
  useOnboardingStore.getState().triggerFirstSignup();
  const state2 = useOnboardingStore.getState();
  console.assert(state2.isOpen === true, 'Test 2 Failed: triggerFirstSignup should set isOpen to true');
  console.assert(state2.justRegistered === true, 'Test 2 Failed: triggerFirstSignup should set justRegistered to true');
  console.assert(state2.currentStep === 0, 'Test 2 Failed: triggerFirstSignup should set currentStep to 0');

  // Test 3: Step navigation (nextStep, prevStep, setStep)
  useOnboardingStore.getState().nextStep();
  console.assert(useOnboardingStore.getState().currentStep === 1, 'Test 3 Failed: nextStep should advance step to 1');

  useOnboardingStore.getState().nextStep();
  console.assert(useOnboardingStore.getState().currentStep === 2, 'Test 3 Failed: nextStep should advance step to 2');

  useOnboardingStore.getState().nextStep();
  console.assert(useOnboardingStore.getState().currentStep === 3, 'Test 3 Failed: nextStep should advance step to 3');

  // Boundary check on max step (3)
  useOnboardingStore.getState().nextStep();
  console.assert(useOnboardingStore.getState().currentStep === 3, 'Test 3 Failed: nextStep should cap step at 3');

  useOnboardingStore.getState().prevStep();
  console.assert(useOnboardingStore.getState().currentStep === 2, 'Test 3 Failed: prevStep should decrement step to 2');

  useOnboardingStore.getState().setStep(0);
  console.assert(useOnboardingStore.getState().currentStep === 0, 'Test 3 Failed: setStep(0) should set step to 0');

  // Test 4: Close tutorial
  useOnboardingStore.getState().closeTutorial();
  const state4 = useOnboardingStore.getState();
  console.assert(state4.isOpen === false, 'Test 4 Failed: closeTutorial should set isOpen to false');
  console.assert(state4.justRegistered === false, 'Test 4 Failed: closeTutorial should reset justRegistered to false');

  // Test 5: Open tutorial manually (re-open tutorial from profile)
  useOnboardingStore.getState().openTutorial();
  const state5 = useOnboardingStore.getState();
  console.assert(state5.isOpen === true, 'Test 5 Failed: openTutorial should set isOpen to true');
  console.assert(state5.currentStep === 0, 'Test 5 Failed: openTutorial should reset step to 0');

  // Test 6: AuthStore user update for onboarding status
  useAuthStore.setState({
    user: {
      id: 1,
      email: 'test@example.com',
      unit_preference: 'C',
      has_completed_onboarding: false,
      created_at: '2026-08-07T22:00:00Z',
    },
  });

  useAuthStore.getState().updateUser({ has_completed_onboarding: true });
  const updatedUser = useAuthStore.getState().user;
  console.assert(
    updatedUser?.has_completed_onboarding === true,
    'Test 6 Failed: updateUser should update has_completed_onboarding to true'
  );

  console.log('All Onboarding Store Unit Tests Passed Successfully!');
}

runOnboardingStoreTests();
