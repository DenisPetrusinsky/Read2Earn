import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
  Platform,
  KeyboardAvoidingView
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { GradientBackground } from '../../components/ui/GradientBackground';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../hooks/useAuth';
import { useRelationships } from '../../hooks/useRelationships';
import { useRecordings } from '../../hooks/useRecordings';
import { supabase } from '../../services/supabase';
import { router } from 'expo-router';
import { AudioRecording, Grade, Profile } from '../../types';
import { Colors } from '../../constants/Colors';

export default function GradesScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { relationships } = useRelationships();
  const [students, setStudents] = useState<Profile[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Profile | null>(null);
  const [studentRecordings, setStudentRecordings] = useState<AudioRecording[]>([]);
  const [selectedRecording, setSelectedRecording] = useState<AudioRecording | null>(null);
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [gradeScore, setGradeScore] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadStudents();
  }, [relationships]);

  useEffect(() => {
    if (selectedStudent) {
      loadStudentRecordings();
    }
  }, [selectedStudent]);

  const loadStudents = () => {
    // Get students/children from relationships where current user is mentor
    const mentorRelationships = relationships.filter(rel => 
      rel.requester_id === user?.id && 
      (rel.type === 'parent-child' || rel.type === 'teacher-student') ||
      rel.addressee_id === user?.id && 
      (rel.type === 'child-parent' || rel.type === 'student-teacher')
    );

    const studentProfiles = mentorRelationships.map(rel => {
      if (rel.requester_id === user?.id) {
        return rel.addressee;
      } else {
        return rel.requester;
      }
    }).filter(Boolean) as Profile[];

    setStudents(studentProfiles);
  };

  const loadStudentRecordings = async () => {
    if (!selectedStudent) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('audio_recordings')
        .select('*')
        .eq('user_id', selectedStudent.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setStudentRecordings(data || []);
    } catch (error) {
      console.error('Error loading student recordings:', error);
      Alert.alert('Error', 'Failed to load recordings');
    } finally {
      setLoading(false);
    }
  };

  const openGradeModal = (recording: AudioRecording) => {
    setSelectedRecording(recording);
    setGradeScore(5);
    setFeedbackComment('');
    setShowGradeModal(true);
  };

  const submitGrade = async () => {
    if (!selectedRecording || !user) return;

    setLoading(true);
    try {
      console.log('📝 Submitting grade:', {
        recording_id: selectedRecording.id,
        grader_id: user.id,
        score: gradeScore,
        feedback_comment: feedbackComment.trim() || null
      });
      
      // Validate inputs
      if (gradeScore < 1 || gradeScore > 5) {
        throw new Error('Grade score must be between 1 and 5');
      }
      
      const gradeData = {
        recording_id: selectedRecording.id,
        grader_id: user.id,
        score: gradeScore,
        feedback_comment: feedbackComment.trim() || null,
      };
      
      const { data, error } = await supabase
        .from('grades')
        .insert([gradeData])
        .select();

      if (error) {
        console.error('Grade submission error:', error);
        throw error;
      }
      
      console.log('✅ Grade submitted successfully:', data);
      
      // Use cross-platform alert
      if (Platform.OS === 'web') {
        alert('Grade submitted successfully!');
      } else {
        Alert.alert('Success', 'Grade submitted successfully!');
      }
      
      setShowGradeModal(false);
      
      // Clear form
      setSelectedRecording(null);
      setGradeScore(5);
      setFeedbackComment('');
      
      // Reload recordings to show updated grade status
      loadStudentRecordings();
    } catch (error) {
      console.error('❌ Error submitting grade:', error);
      const errorMessage = error?.message || 'Unknown error occurred';
      console.log('Error details:', JSON.stringify(error, null, 2));
      
      // Use cross-platform alert for errors too
      if (Platform.OS === 'web') {
        alert(`Failed to submit grade: ${errorMessage}`);
      } else {
        Alert.alert('Error', `Failed to submit grade: ${errorMessage}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const openPlayback = (recording: AudioRecording) => {
    // Navigate to playback screen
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
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderStudent = ({ item }: { item: Profile }) => (
    <TouchableOpacity onPress={() => setSelectedStudent(item)}>
      <Card style={[styles.studentCard, selectedStudent?.id === item.id && styles.selectedCard]}>
        <View style={styles.studentInfo}>
          <Text style={styles.studentName}>{item.full_name}</Text>
          <Text style={styles.studentUsername}>@{item.username}</Text>
        </View>
        <Ionicons 
          name="chevron-forward" 
          size={20} 
          color={selectedStudent?.id === item.id ? Colors.primary : Colors.textLight} 
        />
      </Card>
    </TouchableOpacity>
  );

  const renderRecording = ({ item }: { item: AudioRecording }) => {
    
    return (
      <Card style={styles.recordingCard}>
        <View style={styles.recordingHeader}>
          <View style={styles.recordingInfo}>
            <Text style={styles.recordingTitle}>{item.title}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.recordingDate}>{formatDate(item.created_at)}</Text>
              {item.duration && (
                <Text style={styles.duration}>• {formatDuration(item.duration)}</Text>
              )}
            </View>
            {item.description && (
              <Text style={styles.recordingDescription} numberOfLines={2}>
                {item.description}
              </Text>
            )}
          </View>
          <View style={styles.recordingActions}>
            <TouchableOpacity 
              style={styles.playButton}
              onPress={() => openPlayback(item)}
            >
              <Ionicons 
                name="play" 
                size={20} 
                color={Colors.white} 
              />
            </TouchableOpacity>
          </View>
        </View>
        
        <View style={styles.gradeSection}>
          <Button
            title="Grade Recording"
            onPress={() => openGradeModal(item)}
            size="small"
            style={styles.gradeButton}
          />
        </View>
      </Card>
    );
  };

  const renderStarRating = () => {
    return (
      <View style={styles.starContainer}>
        {[1, 2, 3, 4, 5].map((star) => (
          <TouchableOpacity
            key={star}
            onPress={() => setGradeScore(star)}
            style={styles.starButton}
          >
            <Ionicons
              name={star <= gradeScore ? 'star' : 'star-outline'}
              size={32}
              color={star <= gradeScore ? Colors.gold : Colors.textLight}
            />
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  if (students.length === 0) {
    return (
      <GradientBackground>
        <View style={[styles.container, { paddingTop: insets.top }]}>
          <Text style={styles.title}>Grades</Text>
          <Text style={styles.subtitle}>Grade your students' recordings</Text>
          
          <View style={styles.content}>
            <Card style={styles.emptyCard}>
              <Ionicons name="people-outline" size={64} color={Colors.textLight} />
              <Text style={styles.emptyTitle}>No Students Yet</Text>
              <Text style={styles.emptyDescription}>
                Connect with students through the Connect tab to start grading their recordings!
              </Text>
            </Card>
          </View>
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Text style={styles.title}>Grades</Text>
        <Text style={styles.subtitle}>Grade your students' recordings</Text>

        <View style={styles.content}>
          <View style={styles.studentsSection}>
            <Text style={styles.sectionTitle}>My Students ({students.length})</Text>
            <FlatList
              data={students}
              keyExtractor={(item) => item.id}
              renderItem={renderStudent}
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.studentsList}
            />
          </View>

          {selectedStudent && (
            <View style={styles.recordingsSection}>
              <Text style={styles.sectionTitle}>
                {selectedStudent.full_name}'s Recordings
              </Text>
              
              <FlatList
                data={studentRecordings}
                keyExtractor={(item) => item.id}
                renderItem={renderRecording}
                showsVerticalScrollIndicator={false}
                refreshing={loading}
                onRefresh={loadStudentRecordings}
                ListEmptyComponent={
                  <Text style={styles.emptyText}>
                    No recordings from this student yet
                  </Text>
                }
              />
            </View>
          )}
        </View>

        {/* Grade Modal */}
        <Modal
          visible={showGradeModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowGradeModal(false)}
        >
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalOverlay}
          >
            <View style={styles.modalOverlay}>
            <Card style={styles.gradeModal}>
              <Text style={styles.modalTitle}>Grade Recording</Text>
              <Text style={styles.modalSubtitle}>
                "{selectedRecording?.title}"
              </Text>

              <Text style={styles.ratingLabel}>Rating</Text>
              {renderStarRating()}
              
              <Text style={styles.ratingText}>
                {gradeScore} out of 5 stars
              </Text>

              <Text style={styles.feedbackLabel}>Feedback (Optional)</Text>
              <TextInput
                style={styles.feedbackInput}
                placeholder="Add encouraging feedback..."
                value={feedbackComment}
                onChangeText={setFeedbackComment}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                placeholderTextColor={Colors.textLight}
              />

              <View style={styles.modalButtons}>
                <Button
                  title="Cancel"
                  onPress={() => setShowGradeModal(false)}
                  variant="outline"
                  style={styles.modalButton}
                />
                <Button
                  title={loading ? "Submitting..." : "Submit Grade"}
                  onPress={submitGrade}
                  disabled={loading}
                  style={styles.modalButton}
                />
              </View>
            </Card>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  content: {
    flex: 1,
  },
  studentsSection: {
    marginBottom: 24,
  },
  recordingsSection: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.white,
    marginBottom: 12,
  },
  studentsList: {
    flexGrow: 0,
  },
  studentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginRight: 12,
    minWidth: 160,
  },
  selectedCard: {
    borderColor: Colors.primary,
    borderWidth: 2,
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  studentUsername: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  recordingCard: {
    marginBottom: 12,
  },
  recordingHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  recordingInfo: {
    flex: 1,
    marginRight: 12,
  },
  recordingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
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
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 8,
    lineHeight: 20,
  },
  recordingActions: {
    justifyContent: 'center',
  },
  playButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gradeSection: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: 12,
  },
  gradeButton: {
    alignSelf: 'flex-start',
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
  emptyText: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 32,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  gradeModal: {
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
    fontStyle: 'italic',
  },
  ratingLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 12,
  },
  starContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 8,
  },
  starButton: {
    padding: 4,
  },
  ratingText: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
  },
  feedbackLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
  },
  feedbackInput: {
    backgroundColor: Colors.cardBackground,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
    minHeight: 80,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
  },
});