import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity,
  TextInput,
  Alert,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView 
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { GradientBackground } from '../../components/ui/GradientBackground';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useRecordings } from '../../hooks/useRecordings';
import { requestPermissions, startRecording, stopRecording } from '../../services/audioService';
import { gamificationService } from '../../services/gamification';
import { Colors } from '../../constants/Colors';

export default function RecordScreen() {
  const insets = useSafeAreaInsets();
  const { createRecording } = useRecordings();
  
  const [isRecording, setIsRecording] = useState(false);
  const [recordingUri, setRecordingUri] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [recordingTime, setRecordingTime] = useState(0);
  const [hasPermission, setHasPermission] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const pulseAnimation = new Animated.Value(1);

  useEffect(() => {
    checkPermissions();
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
      
      // Pulse animation
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnimation, {
            toValue: 1.2,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnimation, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
    } else {
      pulseAnimation.setValue(1);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRecording]);

  const checkPermissions = async () => {
    try {
      console.log('🔍 Checking audio permissions...');
      const granted = await requestPermissions();
      console.log('📋 Permission result:', granted);
      setHasPermission(granted);
      if (!granted) {
        Alert.alert('Permission Required', 'Please grant microphone permission to record audio.');
      }
    } catch (error) {
      console.error('❌ Permission check error:', error);
      Alert.alert('Permission Error', 'Failed to check microphone permissions.');
    }
  };

  const handleStartRecording = async () => {
    if (!hasPermission) {
      await checkPermissions();
      return;
    }

    try {
      console.log('🎙️ Starting recording...');
      await startRecording();
      setIsRecording(true);
      setRecordingTime(0);
      console.log('✅ Recording started successfully');
    } catch (error) {
      console.error('❌ Start recording error:', error);
      Alert.alert('Recording Error', `Failed to start recording: ${error.message}`);
    }
  };

  const handleStopRecording = async () => {
    try {
      console.log('⏹️ Stopping recording...');
      const uri = await stopRecording();
      console.log('📁 Recording saved to:', uri);
      setRecordingUri(uri);
      setIsRecording(false);
      console.log('✅ Recording stopped successfully');
    } catch (error) {
      console.error('❌ Stop recording error:', error);
      Alert.alert('Recording Error', `Failed to stop recording: ${error.message}`);
      setIsRecording(false);
    }
  };

  const saveRecording = async () => {
    if (!recordingUri || !title.trim()) {
      Alert.alert('Error', 'Please provide a title for your recording');
      return;
    }

    if (isSaving) return; // Prevent double submission

    setIsSaving(true);
    try {
      console.log('💾 Saving recording...', { title, description });
      await createRecording(title.trim(), description.trim(), recordingUri, recordingTime);
      
      console.log('✅ Recording saved to database');
      
      // Award daily streak and coins
      try {
        const newStreak = await gamificationService.awardRecordingCompletion();
        if (newStreak && newStreak > 1) {
          Alert.alert(
            'Recording Saved!', 
            `Great job! You're on a ${newStreak}-day streak! 🔥\n+10 coins earned`
          );
        } else {
          Alert.alert('Success', 'Recording saved successfully!\n+10 coins earned');
        }
      } catch (streakError) {
        console.error('Error updating streak:', streakError);
        Alert.alert('Success', 'Recording saved successfully!');
      }
      
      // Reset form
      setTitle('');
      setDescription('');
      setRecordingUri(null);
      setRecordingTime(0);
    } catch (error) {
      console.error('❌ Save recording error:', error);
      Alert.alert('Save Error', `Failed to save recording: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const discardRecording = () => {
    Alert.alert(
      'Discard Recording',
      'Are you sure you want to discard this recording?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Discard', 
          style: 'destructive',
          onPress: () => {
            setRecordingUri(null);
            setRecordingTime(0);
            console.log('🗑️ Recording discarded');
          }
        },
      ]
    );
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <GradientBackground>
      <KeyboardAvoidingView 
        style={[styles.container, { paddingTop: insets.top }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>Record</Text>
          <Text style={styles.subtitle}>Create your learning recording</Text>

          {/* Recording Controls */}
          <Card style={styles.recordingCard}>
            <View style={styles.recordingInterface}>
              <Text style={styles.timeDisplay}>{formatTime(recordingTime)}</Text>
              
              <Animated.View style={[styles.recordButtonContainer, { transform: [{ scale: pulseAnimation }] }]}>
                <TouchableOpacity
                  style={[
                    styles.recordButton,
                    isRecording && styles.recordingButton,
                    recordingUri && styles.completedButton,
                  ]}
                  onPress={isRecording ? handleStopRecording : recordingUri ? null : handleStartRecording}
                  disabled={isSaving}
                >
                  <Ionicons 
                    name={
                      isRecording ? 'stop' : 
                      recordingUri ? 'checkmark' : 'mic'
                    } 
                    size={32} 
                    color={Colors.white} 
                  />
                </TouchableOpacity>
              </Animated.View>

              <Text style={styles.recordingStatus}>
                {isRecording ? 'Recording...' : 
                 recordingUri ? 'Recording complete' : 
                 'Tap to record'}
              </Text>
            </View>
          </Card>

          {/* Recording Form */}
          {recordingUri && (
            <Card style={styles.formCard}>
              <Text style={styles.formTitle}>Add Details</Text>
              
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Title *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="My awesome recording"
                  value={title}
                  onChangeText={setTitle}
                  placeholderTextColor={Colors.textLight}
                  editable={!isSaving}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Description</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="What did you practice today?"
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  placeholderTextColor={Colors.textLight}
                  editable={!isSaving}
                />
              </View>

              <View style={styles.buttonRow}>
                <Button
                  title="Discard"
                  onPress={discardRecording}
                  variant="outline"
                  style={{ flex: 1, marginRight: 8 }}
                  disabled={isSaving}
                />
                <Button
                  title={isSaving ? "Saving..." : "Save Recording"}
                  onPress={saveRecording}
                  style={{ 
                    flex: 2, 
                    marginLeft: 8,
                    opacity: isSaving ? 0.6 : 1 
                  }}
                  disabled={isSaving}
                />
              </View>
            </Card>
          )}

          {/* Recording Tips */}
          {!recordingUri && (
            <Card style={styles.tipsCard}>
              <Text style={styles.tipsTitle}>💡 Recording Tips</Text>
              <Text style={styles.tip}>• Find a quiet space</Text>
              <Text style={styles.tip}>• Speak clearly and at normal pace</Text>
              <Text style={styles.tip}>• Practice makes perfect!</Text>
              <Text style={styles.tip}>• Earn coins for each recording</Text>
            </Card>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: Colors.white,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.white,
    opacity: 0.8,
    marginBottom: 24,
  },
  recordingCard: {
    alignItems: 'center',
    padding: 32,
    marginBottom: 24,
  },
  recordingInterface: {
    alignItems: 'center',
  },
  timeDisplay: {
    fontSize: 48,
    fontWeight: 'bold',
    color: Colors.text,
    fontVariant: ['tabular-nums'],
    marginBottom: 32,
  },
  recordButtonContainer: {
    marginBottom: 24,
  },
  recordButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  recordingButton: {
    backgroundColor: Colors.error,
  },
  completedButton: {
    backgroundColor: Colors.success,
  },
  recordingStatus: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  formCard: {
    marginBottom: 24,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 20,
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
    backgroundColor: Colors.cardBackground,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  textArea: {
    minHeight: 80,
  },
  buttonRow: {
    flexDirection: 'row',
    marginTop: 8,
  },
  tipsCard: {
    backgroundColor: Colors.cardBackground,
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 12,
  },
  tip: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 4,
    lineHeight: 20,
  },
});