import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Alert
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { GradientBackground } from '../components/ui/GradientBackground';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { supabase } from '../services/supabase';
import { Grade, AudioRecording } from '../types';
import { Colors } from '../constants/Colors';

export default function RecordingDetailsScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const [grades, setGrades] = useState<Grade[]>([]);
  const [loading, setLoading] = useState(false);
  
  const recording: AudioRecording = {
    id: params.recordingId as string,
    title: params.recordingTitle as string,
    description: params.recordingDescription as string,
    audio_file_url: params.recordingUrl as string,
    created_at: params.recordingDate as string,
    user_id: params.recordingUserId as string,
  };

  useEffect(() => {
    loadGrades();
  }, []);

  const loadGrades = async () => {
    setLoading(true);
    try {
      console.log('📊 Loading grades for recording:', recording.id);
      
      const { data, error } = await supabase
        .from('grades')
        .select(`
          *,
          grader:profiles!grades_grader_id_fkey(*)
        `)
        .eq('recording_id', recording.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Error loading grades:', error);
        throw error;
      }

      console.log('✅ Grades loaded:', data?.length || 0);
      setGrades(data || []);
    } catch (error) {
      console.error('❌ Failed to load grades:', error);
      Alert.alert('Error', 'Failed to load grades and feedback');
    } finally {
      setLoading(false);
    }
  };

  const openPlayback = () => {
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

  const formatDuration = (seconds?: number) => {
    if (!seconds) return 'Unknown';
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

  const renderStars = (score: number) => {
    return (
      <View style={styles.starsContainer}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Ionicons
            key={star}
            name={star <= score ? 'star' : 'star-outline'}
            size={16}
            color={star <= score ? Colors.gold : Colors.textLight}
            style={styles.starIcon}
          />
        ))}
      </View>
    );
  };

  const getGraderTypeLabel = (grader: any, relationships: any[]) => {
    // This is simplified - in a real app you'd need to check relationships
    return 'Teacher/Parent'; // Could be determined by relationship type
  };

  const renderGrade = (grade: Grade) => (
    <Card key={grade.id} style={styles.gradeCard}>
      <View style={styles.gradeHeader}>
        <View style={styles.graderInfo}>
          <Text style={styles.graderName}>
            {grade.grader?.full_name || 'Unknown Grader'}
          </Text>
          <Text style={styles.graderType}>
            @{grade.grader?.username}
          </Text>
        </View>
        <View style={styles.scoreSection}>
          {renderStars(grade.score)}
          <Text style={styles.scoreText}>
            {grade.score}/5
          </Text>
        </View>
      </View>
      
      {grade.feedback_comment && (
        <View style={styles.feedbackSection}>
          <Text style={styles.feedbackLabel}>Feedback:</Text>
          <Text style={styles.feedbackText}>{grade.feedback_comment}</Text>
        </View>
      )}
      
      <Text style={styles.gradeDate}>
        {formatDate(grade.created_at)}
      </Text>
    </Card>
  );

  const averageScore = grades.length > 0 
    ? (grades.reduce((sum, grade) => sum + grade.score, 0) / grades.length)
    : 0;

  return (
    <GradientBackground>
      <ScrollView 
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingTop: insets.top }]}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={loadGrades}
            tintColor={Colors.white}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color={Colors.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Recording Details</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Recording Info */}
        <Card style={styles.recordingCard}>
          <View style={styles.recordingHeader}>
            <View style={styles.recordingInfo}>
              <Text style={styles.recordingTitle}>{recording.title}</Text>
              <View style={styles.metaRow}>
                <Text style={styles.recordingDate}>{formatDate(recording.created_at)}</Text>
                {recording.duration && (
                  <Text style={styles.duration}>• {formatDuration(recording.duration)}</Text>
                )}
              </View>
              {recording.description && (
                <Text style={styles.recordingDescription}>{recording.description}</Text>
              )}
            </View>
            <TouchableOpacity style={styles.playButton} onPress={openPlayback}>
              <Ionicons name="play" size={24} color={Colors.white} />
            </TouchableOpacity>
          </View>
          
          {grades.length > 0 && (
            <View style={styles.summarySection}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Average Score</Text>
                <View style={styles.summaryValue}>
                  {renderStars(Math.round(averageScore))}
                  <Text style={styles.averageText}>
                    {averageScore.toFixed(1)}/5
                  </Text>
                </View>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Total Reviews</Text>
                <Text style={styles.summaryNumber}>{grades.length}</Text>
              </View>
            </View>
          )}
        </Card>

        {/* Grades and Feedback */}
        <View style={styles.gradesSection}>
          <Text style={styles.sectionTitle}>
            Grades & Feedback ({grades.length})
          </Text>
          
          {grades.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Ionicons name="school-outline" size={48} color={Colors.textLight} />
              <Text style={styles.emptyTitle}>No grades yet</Text>
              <Text style={styles.emptyDescription}>
                Your teachers and parents haven't graded this recording yet.
              </Text>
            </Card>
          ) : (
            <View>
              {grades.map(renderGrade)}
            </View>
          )}
        </View>
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    marginBottom: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.white,
  },
  placeholder: {
    width: 44,
  },
  recordingCard: {
    marginBottom: 24,
  },
  recordingHeader: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  recordingInfo: {
    flex: 1,
    marginRight: 16,
  },
  recordingTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 4,
  },
  recordingDate: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 8,
  },
  duration: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginLeft: 4,
  },
  recordingDescription: {
    fontSize: 16,
    color: Colors.text,
    lineHeight: 22,
  },
  playButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summarySection: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  summaryValue: {
    alignItems: 'center',
  },
  averageText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text,
    marginTop: 4,
  },
  summaryNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text,
  },
  gradesSection: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.white,
    marginBottom: 16,
  },
  gradeCard: {
    marginBottom: 12,
  },
  gradeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  graderInfo: {
    flex: 1,
  },
  graderName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  graderType: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  scoreSection: {
    alignItems: 'flex-end',
  },
  starsContainer: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  starIcon: {
    marginLeft: 2,
  },
  scoreText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.text,
  },
  feedbackSection: {
    marginBottom: 12,
  },
  feedbackLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  feedbackText: {
    fontSize: 15,
    color: Colors.text,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  gradeDate: {
    fontSize: 12,
    color: Colors.textLight,
    textAlign: 'right',
  },
  emptyCard: {
    alignItems: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginTop: 12,
  },
  emptyDescription: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
});