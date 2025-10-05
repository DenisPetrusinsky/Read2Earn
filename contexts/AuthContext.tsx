import React, { createContext, useState, useEffect, ReactNode } from 'react';
import { supabase, isSupabaseConfigured } from '../services/supabase';
import { AuthContextType, Profile } from '../types';
import { Alert } from 'react-native';

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [signupEmail, setSignupEmail] = useState<string | null>(null);
  const [showEmailVerification, setShowEmailVerification] = useState(false);
  const [showProfileSetup, setShowProfileSetup] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      console.log('Supabase not configured - running in mock mode');
      setLoading(false);
      return;
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      console.log('Initial session:', session?.user?.id);
      setUser(session?.user ?? null);
      if (session?.user) {
        loadProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      console.log('Auth state change:', _event, session?.user?.id);
      setUser(session?.user ?? null);
      if (session?.user) {
        loadProfile(session.user.id);
      } else {
        setProfile(null);
        setShowEmailVerification(false);
        setShowProfileSetup(false);
        setSignupEmail(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadProfile = async (userId: string) => {
    if (!isSupabaseConfigured) return;
    
    try {
      console.log('Loading profile for user:', userId);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Profile load error:', error);
        throw error;
      }

      console.log('Profile loaded:', data);
      setProfile(data || null);
      
      // If user exists but no profile, show profile setup
      if (!data) {
        setShowProfileSetup(true);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      Alert.alert('Supabase Not Connected', 'Please connect your Supabase project to enable authentication.');
      throw new Error('Supabase not configured');
    }

    if (!email?.trim() || !password?.trim()) {
      throw new Error('Email and password are required');
    }

    if (password.length < 1) {
      throw new Error('Password is required');
    }

    setLoading(true);
    try {
      console.log('Starting signup process for:', email);

      // Sign up user with email and password
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });

      if (authError) {
        console.error('Auth signup error:', authError);
        throw authError;
      }

      if (!authData.user) {
        throw new Error('Signup failed - no user created');
      }

      console.log('Auth user created:', authData.user.id);
      
      // Show email verification screen
      setSignupEmail(email);
      setShowEmailVerification(true);
      setLoading(false);
      
    } catch (error) {
      console.error('Complete signup error:', error);
      setLoading(false);
      throw error;
    }
  };

  const signIn = async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      Alert.alert('Supabase Not Connected', 'Please connect your Supabase project to enable authentication.');
      throw new Error('Supabase not configured');
    }

    if (!email?.trim() || !password?.trim()) {
      throw new Error('Email and password are required');
    }

    setLoading(true);
    try {
      console.log('Signing in user:', email);
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        console.error('Sign in error:', error);
        throw error;
      }

      console.log('Sign in successful');
    } catch (error) {
      console.error('Sign in failed:', error);
      setLoading(false);
      throw error;
    }
  };

  const signOut = async () => {
    if (!isSupabaseConfigured) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  const handleEmailVerificationNext = () => {
    setShowEmailVerification(false);
    setShowProfileSetup(true);
  };

  const handleProfileSetupComplete = async () => {
    setShowProfileSetup(false);
    setSignupEmail(null);
    
    // Reload the user's profile to complete the login process
    if (user) {
      console.log('Profile setup complete, reloading profile for user:', user.id);
      await loadProfile(user.id);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      profile,
      loading,
      signupEmail,
      showEmailVerification,
      showProfileSetup,
      signIn,
      signUp,
      signOut,
      handleEmailVerificationNext,
      handleProfileSetupComplete,
    }}>
      {children}
    </AuthContext.Provider>
  );
}