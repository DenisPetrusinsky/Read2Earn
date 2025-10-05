import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  KeyboardAvoidingView, 
  Platform 
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { GradientBackground } from '../ui/GradientBackground';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Colors } from '../../constants/Colors';

interface EmailVerificationScreenProps {
  email: string;
  onNext: () => void;
}

export function EmailVerificationScreen({ email, onNext }: EmailVerificationScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <GradientBackground>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <View style={[styles.content, { paddingTop: insets.top + 40 }]}>
          <Text style={styles.title}>Check Your Email</Text>
          <Text style={styles.subtitle}>
            We've sent a verification link to your email
          </Text>

          <Card style={styles.verificationCard}>
            <View style={styles.iconContainer}>
              <Ionicons name="mail" size={64} color={Colors.primary} />
            </View>
            
            <Text style={styles.instructionTitle}>Verify Your Email</Text>
            <Text style={styles.instructionText}>
              Please check your inbox and click the verification link we sent to:
            </Text>
            <Text style={styles.emailText}>{email}</Text>
            
            <Text style={styles.noteText}>
              Don't see the email? Check your spam folder or wait a few minutes.
            </Text>

            <Button
              title="Next"
              onPress={onNext}
              size="large"
              style={styles.nextButton}
            />
          </Card>

          <Text style={styles.footerText}>
            Once verified, you'll complete your profile setup
          </Text>
        </View>
      </KeyboardAvoidingView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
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
  verificationCard: {
    alignItems: 'center',
    marginBottom: 24,
  },
  iconContainer: {
    marginBottom: 24,
  },
  instructionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 16,
  },
  instructionText: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 12,
  },
  emailText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primary,
    textAlign: 'center',
    marginBottom: 20,
  },
  noteText: {
    fontSize: 14,
    color: Colors.textLight,
    textAlign: 'center',
    fontStyle: 'italic',
    marginBottom: 32,
    lineHeight: 20,
  },
  nextButton: {
    width: '100%',
  },
  footerText: {
    fontSize: 14,
    color: Colors.white,
    textAlign: 'center',
    opacity: 0.8,
  },
});