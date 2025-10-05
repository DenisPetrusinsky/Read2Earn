import React from 'react';
import { useAuth } from '../hooks/useAuth';
import { AuthScreen } from '../components/auth/AuthScreen';
import { EmailVerificationScreen } from '../components/auth/EmailVerificationScreen';
import { ProfileSetupScreen } from '../components/auth/ProfileSetupScreen';
import { LoadingScreen } from '../components/ui/LoadingScreen';
import { Redirect } from 'expo-router';

export default function App() {
  const { 
    user, 
    profile, 
    loading, 
    signupEmail,
    showEmailVerification,
    showProfileSetup,
    handleEmailVerificationNext,
    handleProfileSetupComplete
  } = useAuth();

  if (loading) {
    return <LoadingScreen message="Loading EchoLearn..." />;
  }

  // Show email verification screen
  if (showEmailVerification && signupEmail) {
    return (
      <EmailVerificationScreen 
        email={signupEmail}
        onNext={handleEmailVerificationNext}
      />
    );
  }

  // Show profile setup screen for new users
  if (showProfileSetup && user && signupEmail) {
    return (
      <ProfileSetupScreen 
        userId={user.id}
        email={signupEmail}
        onComplete={handleProfileSetupComplete}
      />
    );
  }

  // User exists but no profile - fallback case (shouldn't happen with new flow)
  if (user && !profile && !showProfileSetup) {
    return (
      <ProfileSetupScreen 
        userId={user.id}
        email={user.email || ''}
        onComplete={handleProfileSetupComplete}
      />
    );
  }

  // No user - show auth screen
  if (!user) {
    return <AuthScreen />;
  }

  // User and profile exist - redirect to main app
  return <Redirect href="/(tabs)" />;
}