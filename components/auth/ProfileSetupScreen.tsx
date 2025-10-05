import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  StyleSheet, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView,
  Alert 
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GradientBackground } from '../ui/GradientBackground';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { supabase } from '../../services/supabase';
import { Colors } from '../../constants/Colors';

interface ProfileSetupScreenProps {
  userId: string;
  email: string;
  onComplete: () => void;
}

export function ProfileSetupScreen({ userId, email, onComplete }: ProfileSetupScreenProps) {
  const insets = useSafeAreaInsets();
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!username?.trim() || !fullName?.trim()) {
      Alert.alert('Error', 'Please provide both username and full name');
      return;
    }

    if (username.length < 3) {
      Alert.alert('Error', 'Username must be at least 3 characters');
      return;
    }

    setLoading(true);
    try {
      console.log('Creating profile for user:', userId);
      
      // Check if username is available
      const { data: existingProfile, error: checkError } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', username.trim())
        .single();

      if (checkError && checkError.code !== 'PGRST116') {
        throw checkError;
      }

      if (existingProfile) {
        Alert.alert('Error', 'Username already taken. Please choose another.');
        return;
      }

      // Create profile
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: userId,
          username: username.trim(),
          full_name: fullName.trim(),
        });

      if (profileError) {
        console.error('Profile creation error:', profileError);
        throw new Error(`Failed to create profile: ${profileError.message}`);
      }

      console.log('Profile created successfully');
      
      // Create initial user stats record
      const { error: statsError } = await supabase
        .from('user_stats')
        .insert({
          user_id: userId,
          total_recordings: 0,
          average_grade: 0.0,
          coins: 0,
          streak: 0,
        });

      if (statsError) {
        console.warn('Failed to create user stats:', statsError);
        // Don't throw error for stats creation, it's not critical
      }
      
      // Profile created successfully - let AuthContext handle the transition
      Alert.alert(
        'Welcome to EchoLearn!', 
        'Your account has been created successfully. Let\'s get started!',
        [{ text: 'Continue', onPress: onComplete }]
      );
    } catch (error: any) {
      console.error('Profile setup error:', error);
      Alert.alert('Error', error.message || 'Failed to create profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <GradientBackground>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView 
          contentContainerStyle={[styles.content, { paddingTop: insets.top + 40 }]}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>Complete Setup</Text>
          <Text style={styles.subtitle}>
            Let's set up your profile to get started
          </Text>

          <Card style={styles.formCard}>
            <Text style={styles.formTitle}>Create Your Profile</Text>
            
            <View style={styles.emailContainer}>
              <Text style={styles.emailLabel}>Email</Text>
              <Text style={styles.emailText}>{email}</Text>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Username *</Text>
              <TextInput
                style={styles.input}
                placeholder="Choose a unique username"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                placeholderTextColor={Colors.textLight}
              />
              <Text style={styles.helpText}>Others will find you by this username</Text>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Full Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="Your full name"
                value={fullName}
                onChangeText={setFullName}
                placeholderTextColor={Colors.textLight}
              />
            </View>

            <Button
              title={loading ? "Creating Profile..." : "Complete Setup"}
              onPress={handleSubmit}
              size="large"
              style={styles.submitButton}
              disabled={loading}
            />
          </Card>

          <Text style={styles.footerText}>
            You're almost ready to start your learning journey!
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    padding: 24,
    justifyContent: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: Colors.white,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.white,
    textAlign: 'center',
    marginBottom: 40,
    opacity: 0.9,
  },
  formCard: {
    marginBottom: 24,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 24,
  },
  emailContainer: {
    marginBottom: 20,
    padding: 16,
    backgroundColor: Colors.backgroundGradient[0] + '10',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  emailText: {
    fontSize: 16,
    color: Colors.text,
    fontWeight: '500',
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
  },
  input: {
    backgroundColor: Colors.backgroundGradient[0] + '10',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  helpText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
    fontStyle: 'italic',
  },
  submitButton: {
    marginTop: 8,
  },
  footerText: {
    fontSize: 14,
    color: Colors.white,
    textAlign: 'center',
    opacity: 0.8,
  },
});