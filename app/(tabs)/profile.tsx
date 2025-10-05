import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity,
  Alert,
  ScrollView,
  Modal
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { GradientBackground } from '../../components/ui/GradientBackground';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import ShareScreen from '../../components/share/ShareScreen';
import { useAuth } from '../../hooks/useAuth';
import { useStats } from '../../hooks/useStats';
import { useRelationships } from '../../hooks/useRelationships';
import { useRecordings } from '../../hooks/useRecordings';
import { Colors } from '../../constants/Colors';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { profile, signOut } = useAuth();
  const { stats } = useStats();
  const { relationships } = useRelationships();
  const { recordings } = useRecordings();
  const [showShareScreen, setShowShareScreen] = useState(false);

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Sign Out', 
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
            } catch (error) {
              Alert.alert('Error', 'Failed to sign out');
            }
          }
        },
      ]
    );
  };

  const getStreakMessage = () => {
    const streak = stats?.streak || 0;
    if (streak === 0) return "Start your streak today! 🎯";
    if (streak === 1) return "Great start! Keep going! 🔥";
    if (streak < 7) return `${streak} days strong! 💪`;
    if (streak < 30) return `Amazing ${streak}-day streak! 🌟`;
    return `Incredible ${streak}-day streak! You're a champion! 🏆`;
  };

  const getCoinsMessage = () => {
    const coins = stats?.coins || 0;
    if (coins < 10) return "Record more to earn coins! 💰";
    if (coins < 50) return "Nice coin collection! 🪙";
    if (coins < 100) return "You're doing great! 💎";
    return "Wow! You're a recording star! ⭐";
  };

  const getGradeMessage = () => {
    const grade = stats?.average_grade || 0;
    if (grade === 0) return "Get your first grade! 📝";
    if (grade < 3) return "Keep practicing! You'll improve! 📈";
    if (grade < 4) return "Good progress! 👍";
    if (grade < 4.5) return "Excellent work! 🎉";
    return "Outstanding performance! 🌟";
  };

  return (
    <GradientBackground>
      <ScrollView style={[styles.container, { paddingTop: insets.top }]}>
        <Text style={styles.title}>Profile</Text>
        <Text style={styles.subtitle}>Your learning journey</Text>

        {/* User Info Card */}
        <Card style={styles.userCard}>
          <View style={styles.userHeader}>
            <View style={styles.avatarContainer}>
              <Text style={styles.avatarText}>
                {profile?.full_name?.charAt(0)?.toUpperCase() || 'U'}
              </Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={styles.userName}>{profile?.full_name}</Text>
              <Text style={styles.userUsername}>@{profile?.username}</Text>
            </View>
          </View>
        </Card>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <Card style={styles.statCard}>
            <View style={styles.statContent}>
              <Ionicons name="trophy" size={32} color={Colors.gold} />
              <Text style={styles.statValue}>{stats?.coins || 0}</Text>
              <Text style={styles.statLabel}>Coins Earned</Text>
              <Text style={styles.statMessage}>{getCoinsMessage()}</Text>
            </View>
          </Card>

          <Card style={styles.statCard}>
            <View style={styles.statContent}>
              <Ionicons name="flame" size={32} color={Colors.warning} />
              <Text style={styles.statValue}>{stats?.streak || 0}</Text>
              <Text style={styles.statLabel}>Day Streak</Text>
              <Text style={styles.statMessage}>{getStreakMessage()}</Text>
            </View>
          </Card>

          <Card style={styles.statCard}>
            <View style={styles.statContent}>
              <Ionicons name="star" size={32} color={Colors.primary} />
              <Text style={styles.statValue}>
                {stats?.average_grade ? stats.average_grade.toFixed(1) : '0.0'}
              </Text>
              <Text style={styles.statLabel}>Avg Grade</Text>
              <Text style={styles.statMessage}>{getGradeMessage()}</Text>
            </View>
          </Card>

          <Card style={styles.statCard}>
            <View style={styles.statContent}>
              <Ionicons name="mic" size={32} color={Colors.success} />
              <Text style={styles.statValue}>{recordings.length}</Text>
              <Text style={styles.statLabel}>Recordings</Text>
              <Text style={styles.statMessage}>
                {recordings.length === 0 ? "Make your first recording!" : 
                 recordings.length === 1 ? "Great start!" : 
                 "Keep it up!"}
              </Text>
            </View>
          </Card>
        </View>

        {/* Activity Summary */}
        <Card style={styles.activityCard}>
          <Text style={styles.activityTitle}>Activity Summary</Text>
          
          <View style={styles.activityItem}>
            <Ionicons name="people" size={20} color={Colors.primary} />
            <Text style={styles.activityText}>
              {relationships.length} active connection{relationships.length !== 1 ? 's' : ''}
            </Text>
          </View>
          
          <View style={styles.activityItem}>
            <Ionicons name="time" size={20} color={Colors.success} />
            <Text style={styles.activityText}>
              Member since {new Date(profile?.created_at || '').toLocaleDateString()}
            </Text>
          </View>
          
          <View style={styles.activityItem}>
            <Ionicons name="trending-up" size={20} color={Colors.warning} />
            <Text style={styles.activityText}>
              {stats?.total_recordings || 0} total recordings made
            </Text>
          </View>
        </Card>

        {/* Achievement Badges */}
        <Card style={styles.badgesCard}>
          <Text style={styles.badgesTitle}>Achievements</Text>
          <View style={styles.badgesGrid}>
            <View style={[styles.badge, (recordings.length >= 1) && styles.badgeUnlocked]}>
              <Ionicons 
                name="mic" 
                size={24} 
                color={(recordings.length >= 1) ? Colors.success : Colors.textLight} 
              />
              <Text style={[styles.badgeText, (recordings.length >= 1) && styles.badgeTextUnlocked]}>
                First Recording
              </Text>
            </View>
            
            <View style={[styles.badge, (stats?.streak || 0) >= 3 && styles.badgeUnlocked]}>
              <Ionicons 
                name="flame" 
                size={24} 
                color={(stats?.streak || 0) >= 3 ? Colors.warning : Colors.textLight} 
              />
              <Text style={[styles.badgeText, (stats?.streak || 0) >= 3 && styles.badgeTextUnlocked]}>
                3-Day Streak
              </Text>
            </View>
            
            <View style={[styles.badge, (stats?.coins || 0) >= 50 && styles.badgeUnlocked]}>
              <Ionicons 
                name="trophy" 
                size={24} 
                color={(stats?.coins || 0) >= 50 ? Colors.gold : Colors.textLight} 
              />
              <Text style={[styles.badgeText, (stats?.coins || 0) >= 50 && styles.badgeTextUnlocked]}>
                Coin Collector
              </Text>
            </View>
            
            <View style={[styles.badge, relationships.length >= 1 && styles.badgeUnlocked]}>
              <Ionicons 
                name="people" 
                size={24} 
                color={relationships.length >= 1 ? Colors.primary : Colors.textLight} 
              />
              <Text style={[styles.badgeText, relationships.length >= 1 && styles.badgeTextUnlocked]}>
                Connected
              </Text>
            </View>
          </View>
        </Card>

        {/* Share with Friend Button */}
        <Button
          title="Share with a friend"
          onPress={() => setShowShareScreen(true)}
          style={styles.shareButton}
          icon={<Ionicons name="share-social" size={20} color={Colors.white} />}
        />

        {/* Sign Out Button */}
        <Button
          title="Sign Out"
          onPress={handleSignOut}
          variant="outline"
          style={styles.signOutButton}
        />

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Share Screen Modal */}
      <Modal
        visible={showShareScreen}
        animationType="slide"
        presentationStyle="fullScreen"
      >
        <ShareScreen onClose={() => setShowShareScreen(false)} />
      </Modal>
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
  userCard: {
    marginBottom: 24,
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.white,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
  },
  userUsername: {
    fontSize: 16,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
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
    textAlign: 'center',
  },
  statMessage: {
    fontSize: 10,
    color: Colors.textLight,
    marginTop: 4,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  activityCard: {
    marginBottom: 24,
  },
  activityTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 16,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  activityText: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginLeft: 12,
  },
  badgesCard: {
    marginBottom: 24,
  },
  badgesTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 16,
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  badge: {
    flex: 1,
    minWidth: '45%',
    padding: 16,
    backgroundColor: Colors.cardBackground,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.border,
  },
  badgeUnlocked: {
    borderColor: Colors.success,
    backgroundColor: Colors.success + '10',
  },
  badgeText: {
    fontSize: 12,
    color: Colors.textLight,
    marginTop: 8,
    textAlign: 'center',
  },
  badgeTextUnlocked: {
    color: Colors.success,
    fontWeight: '600',
  },
  shareButton: {
    marginBottom: 16,
    backgroundColor: Colors.success,
  },
  signOutButton: {
    marginBottom: 24,
  },
  bottomSpacer: {
    height: 40,
  },
});