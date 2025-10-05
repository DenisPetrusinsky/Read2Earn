import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput,
  FlatList,
  TouchableOpacity,
  Alert,
  Modal
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { GradientBackground } from '../../components/ui/GradientBackground';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { NotificationBell } from '../../components/ui/NotificationBell';
import { useAuth } from '../../hooks/useAuth';
import { useRelationships } from '../../hooks/useRelationships';
import { Profile, Relationship } from '../../types';
import { Colors } from '../../constants/Colors';

export default function ConnectScreen() {
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const { 
    relationships, 
    pendingRequests, 
    searchUsers, 
    sendRequest, 
    respondToRequest,
    loading 
  } = useRelationships();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Profile[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedUser, setSelectedUser] = useState<Profile | null>(null);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'search' | 'connections' | 'requests'>('search');

  // Auto-navigate to requests tab when there are new pending requests
  useEffect(() => {
    if (pendingRequests.length > 0 && selectedTab !== 'requests') {
      // Only auto-navigate if we have pending requests and we're not already on requests tab
    }
  }, [pendingRequests.length]);

  const handleBellPress = () => {
    setSelectedTab('requests');
  };

  const handleSearch = async () => {
    if (searchQuery.trim().length < 2) {
      Alert.alert('Search Error', 'Please enter at least 2 characters to search');
      return;
    }

    setSearchLoading(true);
    try {
      const results = await searchUsers(searchQuery.trim());
      setSearchResults(results);
      console.log('Search results:', results.length);
    } catch (error) {
      console.error('Search error:', error);
      Alert.alert('Search Error', 'Failed to search users. Please try again.');
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSendRequest = async (type: Relationship['type']) => {
    if (!selectedUser) return;
    
    try {
      await sendRequest(selectedUser.id, type);
      setShowRequestModal(false);
      setSelectedUser(null);
      Alert.alert('Success', 'Connection request sent!');
    } catch (error) {
      Alert.alert('Error', 'Failed to send request. Please try again.');
    }
  };

  const handleRespondToRequest = async (requestId: string, status: 'accepted' | 'declined') => {
    try {
      await respondToRequest(requestId, status);
      Alert.alert('Success', `Request ${status} successfully!`);
    } catch (error) {
      Alert.alert('Error', 'Failed to respond to request. Please try again.');
    }
  };

  const getRelationshipTypeDisplay = (type: string) => {
    const typeMap = {
      'parent-child': 'Parent → Child',
      'child-parent': 'Child → Parent',
      'teacher-student': 'Teacher → Student',
      'student-teacher': 'Student → Teacher',
    };
    return typeMap[type] || type;
  };

  const renderSearchResult = ({ item }: { item: Profile }) => (
    <Card style={styles.resultCard}>
      <View style={styles.resultHeader}>
        <View style={styles.resultInfo}>
          <Text style={styles.resultName}>{item.full_name}</Text>
          <Text style={styles.resultUsername}>@{item.username}</Text>
        </View>
        <Button
          title="Connect"
          onPress={() => {
            setSelectedUser(item);
            setShowRequestModal(true);
          }}
          size="small"
        />
      </View>
    </Card>
  );

  const renderConnection = ({ item }: { item: Relationship }) => {
    const otherUser = item.requester_id === profile?.id ? item.addressee : item.requester;
    if (!otherUser) return null;

    return (
      <Card style={styles.connectionCard}>
        <View style={styles.connectionHeader}>
          <View style={styles.connectionInfo}>
            <Text style={styles.connectionName}>{otherUser.full_name}</Text>
            <Text style={styles.connectionUsername}>@{otherUser.username}</Text>
            <Text style={styles.connectionType}>
              {getRelationshipTypeDisplay(item.type)}
            </Text>
          </View>
          <Ionicons name="checkmark-circle" size={24} color={Colors.success} />
        </View>
      </Card>
    );
  };

  const renderPendingRequest = ({ item }: { item: Relationship }) => {
    const requester = item.requester;
    if (!requester) return null;

    return (
      <Card style={styles.requestCard}>
        <View style={styles.requestInfo}>
          <Text style={styles.requestName}>{requester.full_name}</Text>
          <Text style={styles.requestUsername}>@{requester.username}</Text>
          <Text style={styles.requestType}>
            Wants to be your {getRelationshipTypeDisplay(item.type)}
          </Text>
        </View>
        <View style={styles.requestActions}>
          <Button
            title="Accept"
            onPress={() => handleRespondToRequest(item.id, 'accepted')}
            size="small"
            style={styles.acceptButton}
          />
          <Button
            title="Decline"
            onPress={() => handleRespondToRequest(item.id, 'declined')}
            variant="outline"
            size="small"
            style={styles.declineButton}
          />
        </View>
      </Card>
    );
  };

  return (
    <GradientBackground>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Connect</Text>
            <Text style={styles.subtitle}>Find mentors and students</Text>
          </View>
        </View>

        {/* Tab Navigation */}
        <View style={styles.tabContainer}>
          <TouchableOpacity 
            style={[styles.tab, selectedTab === 'search' && styles.activeTab]}
            onPress={() => setSelectedTab('search')}
          >
            <Text style={[styles.tabText, selectedTab === 'search' && styles.activeTabText]}>
              Search
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.tab, selectedTab === 'connections' && styles.activeTab]}
            onPress={() => setSelectedTab('connections')}
          >
            <Text style={[styles.tabText, selectedTab === 'connections' && styles.activeTabText]}>
              Connections ({relationships.length})
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.tab, selectedTab === 'requests' && styles.activeTab]}
            onPress={() => setSelectedTab('requests')}
          >
            <Text style={[styles.tabText, selectedTab === 'requests' && styles.activeTabText]}>
              Requests ({pendingRequests.length})
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {selectedTab === 'search' && (
            <>
              <View style={styles.searchContainer}>
                <View style={styles.searchInputContainer}>
                  <Ionicons name="search" size={20} color={Colors.textLight} style={styles.searchIcon} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search by username..."
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholderTextColor={Colors.textLight}
                    returnKeyType="search"
                    onSubmitEditing={handleSearch}
                  />
                </View>
                <Button
                  title={searchLoading ? "Searching..." : "Search"}
                  onPress={handleSearch}
                  disabled={searchLoading || searchQuery.trim().length < 2}
                  size="small"
                  style={styles.searchButton}
                />
              </View>

              <FlatList
                data={searchResults}
                keyExtractor={(item) => item.id}
                renderItem={renderSearchResult}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                  searchQuery.length >= 2 && !searchLoading ? (
                    <Text style={styles.emptyText}>No users found</Text>
                  ) : (
                    <Text style={styles.emptyText}>
                      {searchQuery.length < 2 ? 'Enter at least 2 characters and tap Search' : ''}
                    </Text>
                  )
                }
              />
            </>
          )}

          {selectedTab === 'connections' && (
            <FlatList
              data={relationships}
              keyExtractor={(item) => item.id}
              renderItem={renderConnection}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No connections yet. Start by searching for users!</Text>
              }
            />
          )}

          {selectedTab === 'requests' && (
            <FlatList
              data={pendingRequests}
              keyExtractor={(item) => item.id}
              renderItem={renderPendingRequest}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No pending requests</Text>
              }
            />
          )}
        </View>

        {/* Connection Request Modal */}
        <Modal
          visible={showRequestModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowRequestModal(false)}
        >
          <View style={styles.modalOverlay}>
            <Card style={styles.modalCard}>
              <Text style={styles.modalTitle}>Send Connection Request</Text>
              <Text style={styles.modalSubtitle}>
                How would you like to connect with {selectedUser?.full_name}?
              </Text>

              <View style={styles.modalButtons}>
                <Button
                  title="I'm a Parent"
                  onPress={() => handleSendRequest('parent-child')}
                  style={styles.modalButton}
                />
                <Button
                  title="I'm a Child"
                  onPress={() => handleSendRequest('child-parent')}
                  style={styles.modalButton}
                />
                <Button
                  title="I'm a Teacher"
                  onPress={() => handleSendRequest('teacher-student')}
                  style={styles.modalButton}
                />
                <Button
                  title="I'm a Student"
                  onPress={() => handleSendRequest('student-teacher')}
                  style={styles.modalButton}
                />
                <Button
                  title="Cancel"
                  onPress={() => setShowRequestModal(false)}
                  variant="outline"
                  style={styles.modalButton}
                />
              </View>
            </Card>
          </View>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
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
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    padding: 4,
    marginBottom: 24,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: Colors.white,
  },
  tabText: {
    fontSize: 12,
    color: Colors.white,
    fontWeight: '600',
  },
  activeTabText: {
    color: Colors.primary,
  },
  content: {
    flex: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 16,
    color: Colors.text,
  },
  searchButton: {
    minWidth: 80,
  },
  resultCard: {
    marginBottom: 8,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultInfo: {
    flex: 1,
  },
  resultName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  resultUsername: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  connectionCard: {
    marginBottom: 8,
  },
  connectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  connectionInfo: {
    flex: 1,
  },
  connectionName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  connectionUsername: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  connectionType: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '600',
    marginTop: 4,
  },
  requestCard: {
    marginBottom: 8,
  },
  requestInfo: {
    marginBottom: 12,
  },
  requestName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  requestUsername: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  requestType: {
    fontSize: 14,
    color: Colors.text,
    marginTop: 4,
  },
  requestActions: {
    flexDirection: 'row',
    gap: 8,
  },
  acceptButton: {
    flex: 1,
  },
  declineButton: {
    flex: 1,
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
  modalCard: {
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
  },
  modalButtons: {
    gap: 12,
  },
  modalButton: {
    width: '100%',
  },
});