import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  StyleSheet, 
  TouchableOpacity,
  RefreshControl,
  Alert,
  Platform 
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { GradientBackground } from '../../components/ui/GradientBackground';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../../hooks/useAuth';
import { useRecordings } from '../../hooks/useRecordings';
import { useStats } from '../../hooks/useStats';
import { router } from 'expo-router';
import { supabase } from '../../services/supabase';
import { AudioRecording, Grade } from '../../types';
import { Colors } from '../../constants/Colors';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { profile, user } = useAuth();
  const { recordings, loading: recordingsLoading, refreshRecordings, deleteRecording } = useRecordings();
  const { stats } = useStats();
  const [recordingGrades, setRecordingGrades] = useState<{[key: string]: Grade[]}>({});

  useEffect(() => {
    if (recordings.length > 0) {
      loadAllGrades();
    }
  }, [recordings]);

  const loadAllGrades = async () => {
    try {
      const recordingIds = recordings.map(r => r.id);
      
      const { data, error } = await supabase
        .from('grades')
        .select(`
          *,
          grader:profiles!grades_grader_id_fkey(*)
        `)
        .in('recording_id', recordingIds);

      if (error) throw error;

      // Group grades by recording_id
      const gradesByRecording = {};
      data?.forEach(grade => {
        if (!gradesByRecording[grade.recording_id]) {
          gradesByRecording[grade.recording_id] = [];
        }
        gradesByRecording[grade.recording_id].push(grade);
      });

      setRecordingGrades(gradesByRecording);
    } catch (error) {
      console.error('Error loading grades:', error);
    }
  };

  const getAverageGrade = (recordingId: string) => {
    const grades = recordingGrades[recordingId] || [];
    if (grades.length === 0) return null;
    return grades.reduce((sum, grade) => sum + grade.score, 0) / grades.length;
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return 'Unknown';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleDeleteRecording = (recording: AudioRecording) => {
    const alertFunction = Platform.OS === 'web' 
      ? (title: string, message: string, buttons: any[]) => {
          const result = window.confirm(`${title}\n${message}`);
          if (result) {
            buttons.find(b => b.text === 'Delete')?.onPress();
          }
        }
      : Alert.alert;

    alertFunction(
      'Delete Recording',
      `Are you sure you want to delete "${recording.title}"? This action cannot be undone.`,
      [
        {
          text: 'Cancel',
          style: 'cancel' as const,
        },
        {
          text: 'Delete',
          style: 'destructive' as const,
          onPress: async () => {
            try {
              await deleteRecording(recording.id);
              if (Platform.OS === 'web') {
                alert('Recording deleted successfully');
              } else {
                Alert.alert('Success', 'Recording deleted successfully');
              }
            } catch (error) {
              console.error('Error deleting recording:', error);
              if (Platform.OS === 'web') {
                alert('Failed to delete recording');
              } else {
                Alert.alert('Error', 'Failed to delete recording');
              }
            }
          },
        },
      ]
    );
  };

  const openRecordingDetails = (recording: AudioRecording) => {
    router.push({
      pathname: '/recording-details',
      params: {
        recordingId: recording.id,
        recordingTitle: recording.title,
        recordingDescription: recording.description || '',
        recordingDate: recording.created_at,
        recordingUrl: recording.audio_file_url,
        recordingUserId: recording.user_id,
      }
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderStars = (score: number) => {
    return (
      <View style={styles.starsContainer}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Ionicons
            key={star}
            name={star <= score ? 'star' : 'star-outline'}
            size={12}
            color={star <= score ? Colors.gold : Colors.textLight}
          />
        ))}
      </View>
    );
  };

  const openPlayback = (recording: AudioRecording) => {
    router.push({
      pathname: '/playback',
      params: {
        recordingId: recording.id,
        recordingTitle: recording.title,
        recordingDescription: recording.description || '',
        recordingDate: recording.created_at,
        recordingUrl: recording.audio_file_url,
      }
    });
  };

  const renderRecording = ({ item }: { item: AudioRecording }) => {
    const grades = recordingGrades[item.id] || [];
    const averageGrade = getAverageGrade(item.id);
    
    return (
      <TouchableOpacity onPress={() => openRecordingDetails(item)}>
        <Card style={styles.recordingCard}>
          <View style={styles.recordingHeader}>
            <View style={styles.recordingInfo}>
              <View style={styles.titleRow}>
                <Text style={styles.recordingTitle}>{item.title}</Text>
                <TouchableOpacity 
                  style={styles.deleteButton}
                  onPress={(e) => {
                    e.stopPropagation();
                    handleDeleteRecording(item);
                  }}
                >
                  <Ionicons 
                    name="trash-outline" 
                    size={18} 
                    color={Colors.error} 
                  />
                </TouchableOpacity>
              </View>
              
              <View style={styles.metaRow}>
                <Text style={styles.recordingDate}>{formatDate(item.created_at)}</Text>
                {item.duration && (
                  <Text style={styles.duration}>• {formatDuration(item.duration)}</Text>
                )}
              </View>
              
              {/* Grade Summary */}
              {grades.length > 0 ? (
                <View style={styles.gradeInfo}>
                  {renderStars(Math.round(averageGrade!))}
                  <Text style={styles.gradeText}>
                    {averageGrade!.toFixed(1)}/5 • {grades.length} review{grades.length !== 1 ? 's' : ''}
                  </Text>
                </View>
              ) : (
                <Text style={styles.noGradeText}>No grades yet</Text>
              )}
            </View>
            
            <View style={styles.actionButtons}>
              <TouchableOpacity 
                style={styles.playButton}
                onPress={(e) => {
                  e.stopPropagation();
                  openPlayback(item);
                }}
              >
                <Ionicons 
                  name="play" 
                  size={20} 
                  color={Colors.white} 
                />
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.detailsButton}
                onPress={() => openRecordingDetails(item)}
              >
                <Ionicons 
                  name="chevron-forward" 
                  size={20} 
                  color={Colors.primary} 
                />
              </TouchableOpacity>
            </View>
          </View>
          
          {item.description ? (
            <Text style={styles.recordingDescription} numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}
        </Card>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <Card style={styles.emptyCard}>
      <Ionicons name="mic-outline" size={64} color={Colors.textLight} />
      <Text style={styles.emptyTitle}>No recordings yet</Text>
      <Text style={styles.emptyDescription}>
        Start your learning journey by making your first recording!
      </Text>
    </Card>
  );

  return (
    <GradientBackground>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hello, {profile?.full_name?.split(' ')[0]}!</Text>
            <Text style={styles.subtitle}>Ready to learn today?</Text>
          </View>
          <TouchableOpacity style={styles.notificationButton}>
            <Ionicons name="notifications-outline" size={24} color={Colors.white} />
          </TouchableOpacity>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <Card style={[styles.statCard, { flex: 1, marginRight: 8 }]}>
            <View style={styles.statContent}>
              <Ionicons name="trophy" size={24} color={Colors.gold} />
              <Text style={styles.statValue}>{stats?.coins || 0}</Text>
              <Text style={styles.statLabel}>Coins</Text>
            </View>
          </Card>
          
          <Card style={[styles.statCard, { flex: 1, marginHorizontal: 8 }]}>
            <View style={styles.statContent}>
              <Ionicons name="flame" size={24} color={Colors.warning} />
              <Text style={styles.statValue}>{stats?.streak || 0}</Text>
              <Text style={styles.statLabel}>Streak</Text>
            </View>
          </Card>
          
          <Card style={[styles.statCard, { flex: 1, marginLeft: 8 }]}>
            <View style={styles.statContent}>
              <Ionicons name="star" size={24} color={Colors.primary} />
              <Text style={styles.statValue}>
                {stats?.average_grade ? stats.average_grade.toFixed(1) : '0.0'}
              </Text>
              <Text style={styles.statLabel}>Avg Grade</Text>
            </View>
          </Card>
        </View>

        {/* Recent Recordings */}
        <View style={styles.content}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Recordings</Text>
            <Text style={styles.recordingCount}>
              {recordings.length} recording{recordings.length !== 1 ? 's' : ''}
            </Text>
          </View>

          <FlatList
            data={recordings}
            keyExtractor={(item) => item.id}
            renderItem={renderRecording}
            ListEmptyComponent={renderEmptyState}
            refreshControl={
              <RefreshControl
                refreshing={recordingsLoading}
                onRefresh={() => {
                  refreshRecordings();
                  loadAllGrades();
                }}
                tintColor={Colors.white}
              />
            }
            showsVerticalScrollIndicator={false}
          />
        </View>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.white,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.white,
    opacity: 0.8,
    marginTop: 4,
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  statCard: {
    padding: 16,
  },
  statContent: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text,
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  content: {
    flex: 1,
    backgroundColor: Colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
  },
  recordingCount: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  recordingCard: {
    marginBottom: 12,
  },
  recordingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  recordingInfo: {
    flex: 1,
    marginRight: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  recordingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
    marginRight: 8,
  },
  deleteButton: {
    padding: 4,
    borderRadius: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  recordingDate: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  duration: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginLeft: 4,
  },
  gradeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  starsContainer: {
    flexDirection: 'row',
    marginRight: 6,
  },
  gradeText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  noGradeText: {
    fontSize: 12,
    color: Colors.textLight,
    marginTop: 6,
    fontStyle: 'italic',
  },
  recordingDescription: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 8,
    lineHeight: 20,
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  playButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyCard: {
    alignItems: 'center',
    padding: 32,
    marginTop: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
    marginTop: 16,
  },
  emptyDescription: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
});