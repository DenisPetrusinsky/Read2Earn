import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity,
  Alert,
  Platform,
  Animated
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { LinearGradient } from 'expo-linear-gradient';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { getAudioUrl } from '../services/audioService';
import { AudioRecording } from '../types';
import { Colors } from '../constants/Colors';

interface PlaybackScreenProps {
  recording: AudioRecording;
  onClose: () => void;
}

export default function PlaybackScreen({ recording, onClose }: PlaybackScreenProps) {
  const insets = useSafeAreaInsets();
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [duration, setDuration] = useState<number>(0);
  const [position, setPosition] = useState<number>(0);
  const [isLoaded, setIsLoaded] = useState(false);
  
  const progressAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadAudio();
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, []);

  useEffect(() => {
    // Update progress animation
    if (duration > 0) {
      const progress = position / duration;
      Animated.timing(progressAnimation, {
        toValue: progress,
        duration: 100,
        useNativeDriver: false,
      }).start();
    }
  }, [position, duration]);

  const loadAudio = async () => {
    setIsLoading(true);
    try {
      console.log('🎵 Loading audio for playback:', recording.title);
      
      // Configure audio mode
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        playThroughEarpieceAndroid: false,
        shouldDuckAndroid: true,
        staysActiveInBackground: false,
      });

      const audioUrl = await getAudioUrl(recording.audio_file_url);
      console.log('🔗 Audio URL obtained:', audioUrl);

      const { sound: audioSound } = await Audio.Sound.createAsync(
        { uri: audioUrl },
        { shouldPlay: false, volume: 1.0, rate: 1.0 }
      );

      setSound(audioSound);
      setIsLoaded(true);

      // Set up status listener
      audioSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded) {
          setIsPlaying(status.isPlaying || false);
          setPosition((status.positionMillis || 0) / 1000);
          setDuration((status.durationMillis || 0) / 1000);

          if (status.didJustFinish) {
            setIsPlaying(false);
            setPosition(0);
          }
        } else if (status.error) {
          console.error('Audio playback error:', status.error);
          Alert.alert('Playback Error', 'Failed to play audio');
        }
      });

      console.log('✅ Audio loaded successfully');
    } catch (error) {
      console.error('❌ Failed to load audio:', error);
      Alert.alert('Error', `Failed to load audio: ${error.message}`);
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlay = async () => {
    if (!sound || !isLoaded) return;
    
    try {
      await sound.playAsync();
    } catch (error) {
      console.error('Play error:', error);
      Alert.alert('Error', 'Failed to play audio');
    }
  };

  const handlePause = async () => {
    if (!sound) return;
    
    try {
      await sound.pauseAsync();
    } catch (error) {
      console.error('Pause error:', error);
    }
  };

  const handleStop = async () => {
    if (!sound) return;
    
    try {
      await sound.stopAsync();
      setPosition(0);
    } catch (error) {
      console.error('Stop error:', error);
    }
  };

  const handleSeek = async (seekPosition: number) => {
    if (!sound || !isLoaded) return;
    
    try {
      await sound.setPositionAsync(seekPosition * 1000);
    } catch (error) {
      console.error('Seek error:', error);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
      <View style={[styles.content, { paddingTop: insets.top }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="chevron-down" size={28} color={Colors.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Now Playing</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Recording Info */}
        <Card style={styles.infoCard}>
          <View style={styles.recordingInfo}>
            <Text style={styles.recordingTitle}>{recording.title}</Text>
            <Text style={styles.recordingDate}>{formatDate(recording.created_at)}</Text>
            {recording.description && (
              <Text style={styles.recordingDescription}>{recording.description}</Text>
            )}
          </View>
        </Card>

        {/* Progress Section */}
        <View style={styles.progressSection}>
          <View style={styles.progressContainer}>
            <View style={styles.progressTrack}>
              <Animated.View 
                style={[
                  styles.progressFill,
                  {
                    width: progressAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '100%'],
                    }),
                  },
                ]}
              />
            </View>
            {/* Progress markers */}
            <View style={styles.progressMarkers}>
              {Array.from({ length: 11 }).map((_, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.progressMarker}
                  onPress={() => handleSeek((duration * i) / 10)}
                />
              ))}
            </View>
          </View>
          
          <View style={styles.timeContainer}>
            <Text style={styles.timeText}>{formatTime(position)}</Text>
            <Text style={styles.timeText}>{formatTime(duration)}</Text>
          </View>
        </View>

        {/* Control Buttons */}
        <View style={styles.controlsContainer}>
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Loading...</Text>
            </View>
          ) : (
            <>
              <TouchableOpacity 
                style={[styles.controlButton, styles.secondaryButton]}
                onPress={handleStop}
                disabled={!isLoaded}
              >
                <Ionicons name="stop" size={24} color={Colors.white} />
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.controlButton, styles.primaryButton]}
                onPress={isPlaying ? handlePause : handlePlay}
                disabled={!isLoaded}
              >
                <Ionicons 
                  name={isPlaying ? 'pause' : 'play'} 
                  size={32} 
                  color={Colors.white} 
                />
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.controlButton, styles.secondaryButton]}
                onPress={() => handleSeek(0)}
                disabled={!isLoaded}
              >
                <Ionicons name="refresh" size={24} color={Colors.white} />
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Status */}
        <Text style={styles.statusText}>
          {isLoading ? 'Loading audio...' : 
           isPlaying ? 'Playing' : 
           position > 0 ? 'Paused' : 'Ready to play'}
        </Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.white,
  },
  placeholder: {
    width: 44,
  },
  infoCard: {
    marginBottom: 40,
  },
  recordingInfo: {
    alignItems: 'center',
    padding: 8,
  },
  recordingTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  recordingDate: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 12,
  },
  recordingDescription: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  progressSection: {
    marginBottom: 60,
  },
  progressContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  progressTrack: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.white,
    borderRadius: 3,
  },
  progressMarkers: {
    position: 'absolute',
    top: -10,
    left: 0,
    right: 0,
    height: 26,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressMarker: {
    width: 20,
    height: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  timeText: {
    fontSize: 16,
    color: Colors.white,
    fontVariant: ['tabular-nums'],
  },
  controlsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 32,
    marginBottom: 24,
  },
  loadingContainer: {
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: Colors.white,
    opacity: 0.8,
  },
  controlButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  primaryButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  secondaryButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  statusText: {
    fontSize: 16,
    color: Colors.white,
    textAlign: 'center',
    opacity: 0.8,
  },
});