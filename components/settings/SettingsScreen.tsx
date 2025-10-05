import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Card, Text, Button, Avatar, Divider, TextInput, Badge, Chip, List, IconButton } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { useRelationships } from '../../hooks/useRelationships';
import { authService } from '../../services/auth';
import { useAlert } from '../ui/CustomAlert';

export default function SettingsScreen() {
  const { user, signOut, refreshProfile } = useAuth();
  const { 
    relationships, 
    pendingRequests, 
    sentRequests, 
    searchResults, 
    searching,
    pendingRequestsCount,
    allUsers,
    loading,
    debugInfo, // NEW: Debug information
    getAllUsers,
    searchUsers,
    sendRequest,
    respondToRequest,
    removeRelationship,
    cancelRequest,
    refreshData,
    forceRefresh // NEW: Force refresh function
  } = useRelationships();
  
  const { showAlert, AlertModal } = useAlert();
  const [signingOut, setSigningOut] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState<'parent' | 'child' | 'teacher' | 'student'>('parent');
  const [selectedTargetRole, setSelectedTargetRole] = useState<'parent' | 'child' | 'teacher' | 'student'>('child');
  const [showAddRelation, setShowAddRelation] = useState(false);
  const [requestMessage, setRequestMessage] = useState('');
  const [showDebugDetails, setShowDebugDetails] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      showAlert('Signed Out', 'You have been successfully signed out.');
    } catch (error: any) {
      console.error('❌ Sign out error:', error);
      showAlert('Error', 'Failed to sign out. Please try again.');
      setSigningOut(false);
    }
  };

  const handleSearchUsers = async (query: string) => {
    setSearchQuery(query);
    
    if (query.length >= 2) {
      try {
        await searchUsers(query);
      } catch (error: any) {
        showAlert('Search Error', error.message || 'Failed to search users');
      }
    }
  };

  const handleSendRequest = async (targetUserId: string) => {
    try {
      await sendRequest(targetUserId, selectedRole, selectedTargetRole, requestMessage);
      showAlert('Request Sent', 'Relationship request sent successfully!');
      setSearchQuery('');
      setRequestMessage('');
      setShowAddRelation(false);
    } catch (error: any) {
      showAlert('Error', error.message);
    }
  };

  const handleRespondToRequest = async (requestId: string, action: 'approve' | 'decline') => {
    try {
      await respondToRequest(requestId, action);
      showAlert(
        action === 'approve' ? 'Request Approved' : 'Request Declined',
        `Relationship request ${action === 'approve' ? 'accepted' : 'declined'} successfully.`
      );
    } catch (error: any) {
      showAlert('Error', error.message);
    }
  };

  const handleRemoveRelationship = async (relationshipId: string, otherUserName: string) => {
    showAlert(
      'Remove Relationship',
      `Are you sure you want to remove your relationship with ${otherUserName}?`,
      () => removeRelationship(relationshipId)
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'parent': return 'supervisor-account';
      case 'child': return 'child-care';
      case 'teacher': return 'school';
      case 'student': return 'person';
      default: return 'person';
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'parent': return '#2196F3';
      case 'child': return '#4CAF50';
      case 'teacher': return '#FF9800';
      case 'student': return '#9C27B0';
      default: return '#666';
    }
  };

  return (
    <LinearGradient colors={['#FF6B6B', '#4ECDC4']} style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Settings</Text>
            <Text style={styles.headerSubtitle}>Manage your account and relationships</Text>
          </View>

          {/* 🚨 SUPER ENHANCED DEBUG CARD - TOP PRIORITY */}
          <Card style={styles.superDebugCard}>
            <Card.Content>
              <Text style={styles.superDebugTitle}>🔧 DEBUG INFO FOR HELENA</Text>
              <View style={styles.debugStats}>
                <Text style={styles.debugText}>
                  Pending: {pendingRequests.length} | Sent: {sentRequests.length} | Loading: {loading ? 'Yes' : 'No'}
                </Text>
                <Text style={styles.debugText}>
                  User ID: {user?.id?.substring(0, 8)}...
                </Text>
                <Text style={styles.debugText}>
                  Debug Steps: {debugInfo.length} | Success: {debugInfo.filter(d => d.success).length}
                </Text>
              </View>
              
              <View style={styles.debugButtonRow}>
                <Button
                  mode="contained"
                  onPress={forceRefresh}
                  style={styles.debugRefreshButton}
                  icon="refresh"
                  loading={loading}
                >
                  🔄 Force Refresh Data
                </Button>
                <Button
                  mode="outlined"
                  onPress={() => setShowDebugDetails(!showDebugDetails)}
                  style={styles.debugDetailsButton}
                  icon={showDebugDetails ? "eye-off" : "eye"}
                >
                  {showDebugDetails ? 'Hide' : 'Show'} Details
                </Button>
              </View>

              {/* Detailed Debug Information */}
              {showDebugDetails && (
                <View style={styles.debugDetails}>
                  <Text style={styles.debugDetailsTitle}>📋 Debug Steps:</Text>
                  {debugInfo.map((debug, index) => (
                    <View key={index} style={styles.debugStep}>
                      <View style={styles.debugStepHeader}>
                        <MaterialIcons 
                          name={debug.success ? "check-circle" : "error"} 
                          size={16} 
                          color={debug.success ? "#4CAF50" : "#F44336"} 
                        />
                        <Text style={styles.debugStepTitle}>{debug.step}</Text>
                      </View>
                      
                      {debug.userId && (
                        <Text style={styles.debugStepData}>User ID: {debug.userId}</Text>
                      )}
                      
                      {debug.queryCount !== undefined && (
                        <Text style={styles.debugStepData}>Found: {debug.queryCount} items</Text>
                      )}
                      
                      {debug.error && (
                        <Text style={styles.debugStepError}>Error: {debug.error}</Text>
                      )}
                      
                      {debug.data && Array.isArray(debug.data) && debug.data.length > 0 && (
                        <View style={styles.debugStepDataContainer}>
                          <Text style={styles.debugStepDataTitle}>Data:</Text>
                          {debug.data.slice(0, 3).map((item, itemIndex) => (
                            <Text key={itemIndex} style={styles.debugStepDataItem}>
                              {typeof item === 'object' ? JSON.stringify(item).substring(0, 100) + '...' : String(item)}
                            </Text>
                          ))}
                          {debug.data.length > 3 && (
                            <Text style={styles.debugStepDataItem}>... and {debug.data.length - 3} more</Text>
                          )}
                        </View>
                      )}
                    </View>
                  ))}
                </View>
              )}
            </Card.Content>
          </Card>

          {/* 🔔 SUPER PROMINENT PENDING REQUESTS NOTIFICATION */}
          {pendingRequestsCount > 0 && (
            <Card style={styles.superAlertCard}>
              <Card.Content style={styles.superAlertContent}>
                <MaterialIcons name="notifications-active" size={40} color="#FF9800" />
                <View style={styles.superAlertText}>
                  <Text style={styles.superAlertTitle}>
                    🚨 YOU HAVE {pendingRequestsCount} RELATIONSHIP REQUEST{pendingRequestsCount > 1 ? 'S' : ''}!
                  </Text>
                  <Text style={styles.superAlertSubtitle}>Scroll down to accept or decline</Text>
                </View>
              </Card.Content>
            </Card>
          )}

          {/* 🔔 SUPER PROMINENT PENDING REQUESTS SECTION */}
          <View style={styles.superProminentRequestsSection}>
            <Text style={styles.superProminentRequestsTitle}>
              {pendingRequests.length > 0 
                ? `🔔 PENDING REQUESTS (${pendingRequests.length})` 
                : '📭 NO PENDING REQUESTS'
              }
            </Text>
            
            {pendingRequests.length === 0 && (
              <Card style={styles.noRequestsCard}>
                <Card.Content style={styles.noRequestsContent}>
                  <MaterialIcons name="inbox" size={48} color="#ccc" />
                  <Text style={styles.noRequestsTitle}>No Relationship Requests</Text>
                  <Text style={styles.noRequestsSubtitle}>
                    Check the debug info above to see why Helena's requests aren't loading
                  </Text>
                </Card.Content>
              </Card>
            )}
            
            {pendingRequests.map((request) => (
              <Card key={request.id} style={styles.superProminentRequestCard}>
                <Card.Content style={styles.superProminentRequestContent}>
                  <View style={styles.superProminentRequestHeader}>
                    <MaterialIcons name="person-add" size={40} color="#FF9800" />
                    <View style={styles.superProminentRequestInfo}>
                      <Text style={styles.superProminentRequestName}>
                        {request.requester?.full_name || 'Unknown User'}
                      </Text>
                      <Text style={styles.superProminentRequestDetails}>
                        Wants to be your {request.requester_role}
                      </Text>
                      {request.message && (
                        <Text style={styles.superProminentRequestMessage}>
                          Message: "{request.message}"
                        </Text>
                      )}
                      <Text style={styles.superProminentRequestDate}>
                        Sent: {formatDate(request.created_at)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.superProminentRequestActions}>
                    <Button
                      mode="contained"
                      onPress={() => handleRespondToRequest(request.id, 'approve')}
                      style={styles.superAcceptButton}
                      icon="check"
                    >
                      ✅ ACCEPT
                    </Button>
                    <Button
                      mode="outlined"
                      onPress={() => handleRespondToRequest(request.id, 'decline')}
                      style={styles.superDeclineButton}
                      icon="close"
                    >
                      ❌ DECLINE
                    </Button>
                  </View>
                </Card.Content>
              </Card>
            ))}
          </View>

          {/* User Profile Card */}
          <Card style={styles.profileCard}>
            <Card.Content style={styles.cardContent}>
              <View style={styles.profileSection}>
                <Avatar.Icon
                  size={80}
                  icon="account"
                  style={styles.avatar}
                />
                <View style={styles.profileInfo}>
                  <Text style={styles.userName}>{user?.full_name || 'User'}</Text>
                  <Text style={styles.userEmail}>{user?.email}</Text>
                  <View style={styles.emailStatus}>
                    <MaterialIcons 
                      name={user?.email_confirmed_at ? "verified" : "warning"} 
                      size={16} 
                      color={user?.email_confirmed_at ? "#4CAF50" : "#FF9800"} 
                    />
                    <Text style={[styles.statusText, {
                      color: user?.email_confirmed_at ? "#4CAF50" : "#FF9800"
                    }]}>
                      {user?.email_confirmed_at ? "Email Verified" : "Email Not Verified"}
                    </Text>
                  </View>
                </View>
              </View>

              <Divider style={styles.divider} />

              {/* Account Information */}
              <View style={styles.infoSection}>
                <Text style={styles.sectionTitle}>Account Information</Text>
                
                <View style={styles.infoRow}>
                  <MaterialIcons name="calendar-today" size={20} color="#666" />
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Member Since</Text>
                    <Text style={styles.infoValue}>
                      {user?.created_at ? formatDate(user.created_at) : 'Unknown'}
                    </Text>
                  </View>
                </View>

                {user?.points !== undefined && (
                  <View style={styles.infoRow}>
                    <MaterialIcons name="star" size={20} color="#FFD700" />
                    <View style={styles.infoContent}>
                      <Text style={styles.infoLabel}>Total Points</Text>
                      <Text style={styles.infoValue}>{user.points} points</Text>
                    </View>
                  </View>
                )}

                {user?.level !== undefined && (
                  <View style={styles.infoRow}>
                    <MaterialIcons name="trending-up" size={20} color="#4CAF50" />
                    <View style={styles.infoContent}>
                      <Text style={styles.infoLabel}>Current Level</Text>
                      <Text style={styles.infoValue}>Level {user.level}</Text>
                    </View>
                  </View>
                )}
              </View>

              <Divider style={styles.divider} />

              {/* Relationships Section */}
              <View style={styles.relationshipsSection}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>My Relationships</Text>
                  {pendingRequestsCount > 0 && (
                    <Badge style={styles.pendingBadge}>{pendingRequestsCount}</Badge>
                  )}
                </View>
                
                <Button
                  mode="contained"
                  onPress={() => setShowAddRelation(!showAddRelation)}
                  style={styles.addRelationButton}
                  icon="plus"
                >
                  Add New Relationship
                </Button>

                {/* Add Relationship Form */}
                {showAddRelation && (
                  <View style={styles.addRelationForm}>
                    <Text style={styles.formTitle}>Find User & Send Request</Text>
                    
                    <View style={styles.roleSelection}>
                      <Text style={styles.roleLabel}>I am a:</Text>
                      <View style={styles.roleChips}>
                        {['parent', 'child', 'teacher', 'student'].map((role) => (
                          <Chip
                            key={role}
                            selected={selectedRole === role}
                            onPress={() => {
                              setSelectedRole(role as any);
                              if (role === 'parent') setSelectedTargetRole('child');
                              else if (role === 'child') setSelectedTargetRole('parent');
                              else if (role === 'teacher') setSelectedTargetRole('student');
                              else if (role === 'student') setSelectedTargetRole('teacher');
                            }}
                            style={[styles.roleChip, selectedRole === role && styles.selectedChip]}
                          >
                            {role.charAt(0).toUpperCase() + role.slice(1)}
                          </Chip>
                        ))}
                      </View>
                    </View>
                    
                    <View style={styles.roleSelection}>
                      <Text style={styles.roleLabel}>Looking for a:</Text>
                      <View style={styles.roleChips}>
                        {['parent', 'child', 'teacher', 'student'].map((role) => (
                          <Chip
                            key={role}
                            selected={selectedTargetRole === role}
                            onPress={() => setSelectedTargetRole(role as any)}
                            style={[styles.roleChip, selectedTargetRole === role && styles.selectedChip]}
                          >
                            {role.charAt(0).toUpperCase() + role.slice(1)}
                          </Chip>
                        ))}
                      </View>
                    </View>

                    <TextInput
                      label="Search by name"
                      value={searchQuery}
                      onChangeText={handleSearchUsers}
                      mode="outlined"
                      style={styles.searchInput}
                      right={searching ? <TextInput.Icon icon="loading" /> : undefined}
                    />

                    {searchQuery.length >= 2 && (
                      <TextInput
                        label="Message (optional)"
                        value={requestMessage}
                        onChangeText={setRequestMessage}
                        mode="outlined"
                        multiline
                        numberOfLines={2}
                        style={styles.messageInput}
                      />
                    )}

                    {searchResults.length > 0 && (
                      <View style={styles.searchResultsContainer}>
                        <Text style={styles.searchResultsTitle}>👥 Found Users:</Text>
                        {searchResults.map((result) => (
                          <View key={result.user_id} style={styles.searchResult}>
                            <View style={styles.searchResultInfo}>
                              <Text style={styles.searchResultName}>{result.full_name}</Text>
                            </View>
                            <Button
                              mode="contained"
                              compact
                              onPress={() => handleSendRequest(result.user_id)}
                              style={styles.sendRequestButton}
                              disabled={searching}
                            >
                              Send Request
                            </Button>
                          </View>
                        ))}
                      </View>
                    )}

                    {searchQuery.length >= 2 && searchResults.length === 0 && !searching && (
                      <View style={styles.noResultsContainer}>
                        <Text style={styles.noResultsText}>❌ No users found with that name</Text>
                        <Text style={styles.noResultsHint}>Try typing different names or check spelling</Text>
                      </View>
                    )}
                  </View>
                )}

                {/* Current Relationships */}
                {relationships.length > 0 && (
                  <View style={styles.relationshipsContainer}>
                    <Text style={styles.subsectionTitle}>Connected ({relationships.length})</Text>
                    {relationships.map((relationship) => (
                      <View key={relationship.id} style={styles.relationshipItem}>
                        <View style={styles.relationshipInfo}>
                          <MaterialIcons 
                            name={getRoleIcon(relationship.other_user?.role || '')} 
                            size={24} 
                            color={getRoleColor(relationship.other_user?.role || '')} 
                          />
                          <View style={styles.relationshipDetails}>
                            <Text style={styles.relationshipName}>
                              {relationship.other_user?.full_name}
                            </Text>
                            <Text style={styles.relationshipRole}>
                              My {relationship.other_user?.role}
                            </Text>
                          </View>
                        </View>
                        <IconButton
                          icon="delete"
                          iconColor="#F44336"
                          onPress={() => handleRemoveRelationship(
                            relationship.id, 
                            relationship.other_user?.full_name || 'user'
                          )}
                        />
                      </View>
                    ))}
                  </View>
                )}

                {/* Sent Requests */}
                {sentRequests.length > 0 && (
                  <View style={styles.requestsSection}>
                    <Text style={styles.subsectionTitle}>Sent Requests ({sentRequests.length})</Text>
                    {sentRequests.map((request) => (
                      <View key={request.id} style={styles.requestItem}>
                        <View style={styles.requestInfo}>
                          <Text style={styles.requestName}>{request.target?.full_name}</Text>
                          <Text style={styles.requestDetails}>
                            Status: {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                          </Text>
                        </View>
                        {request.status === 'pending' && (
                          <IconButton
                            icon="close"
                            iconColor="#F44336"
                            onPress={() => cancelRequest(request.id)}
                          />
                        )}
                      </View>
                    ))}
                  </View>
                )}
              </View>

              <Divider style={styles.divider} />

              {/* Actions */}
              <View style={styles.actionsSection}>
                <Text style={styles.sectionTitle}>Account Actions</Text>
                
                <Button
                  mode="outlined"
                  onPress={() => showAlert(
                    'Switch Account',
                    'You will be signed out and can sign in with a different account or create a new one.',
                    handleSignOut
                  )}
                  style={styles.switchAccountButton}
                  icon="swap-horiz"
                >
                  Switch to Different Account
                </Button>

                <Button
                  mode="contained"
                  onPress={handleSignOut}
                  loading={signingOut}
                  disabled={signingOut}
                  style={styles.signOutButton}
                  icon="logout"
                >
                  Sign Out
                </Button>
              </View>
            </Card.Content>
          </Card>
        </ScrollView>
      </SafeAreaView>
      <AlertModal />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#ffffff',
    textAlign: 'center',
    opacity: 0.9,
    marginTop: 4,
  },
  
  // 🚨 SUPER DEBUG STYLES
  superDebugCard: {
    borderRadius: 12,
    marginBottom: 16,
    backgroundColor: '#E3F2FD',
    borderWidth: 3,
    borderColor: '#1976D2',
    elevation: 8,
  },
  superDebugTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0D47A1',
    marginBottom: 12,
    textAlign: 'center',
  },
  debugStats: {
    marginBottom: 12,
  },
  debugText: {
    fontSize: 14,
    color: '#1565C0',
    fontFamily: 'monospace',
    marginBottom: 4,
    textAlign: 'center',
  },
  debugButtonRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  debugRefreshButton: {
    flex: 2,
    backgroundColor: '#1976D2',
  },
  debugDetailsButton: {
    flex: 1,
    borderColor: '#1976D2',
  },
  debugDetails: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#BBDEFB',
    borderRadius: 8,
  },
  debugDetailsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0D47A1',
    marginBottom: 8,
  },
  debugStep: {
    marginBottom: 12,
    padding: 8,
    backgroundColor: '#E3F2FD',
    borderRadius: 6,
  },
  debugStepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  debugStepTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1565C0',
    marginLeft: 8,
  },
  debugStepData: {
    fontSize: 12,
    color: '#1976D2',
    marginLeft: 24,
  },
  debugStepError: {
    fontSize: 12,
    color: '#D32F2F',
    marginLeft: 24,
    fontWeight: 'bold',
  },
  debugStepDataContainer: {
    marginLeft: 24,
    marginTop: 4,
  },
  debugStepDataTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1976D2',
  },
  debugStepDataItem: {
    fontSize: 11,
    color: '#424242',
    marginLeft: 8,
  },

  // 🔔 SUPER ALERT STYLES
  superAlertCard: {
    borderRadius: 12,
    marginBottom: 16,
    backgroundColor: '#FFF3E0',
    borderWidth: 3,
    borderColor: '#FF8F00',
    elevation: 10,
  },
  superAlertContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 20,
  },
  superAlertText: {
    marginLeft: 16,
    flex: 1,
  },
  superAlertTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#E65100',
    marginBottom: 6,
  },
  superAlertSubtitle: {
    fontSize: 16,
    color: '#F57C00',
  },

  // 🔔 SUPER PROMINENT REQUESTS STYLES
  superProminentRequestsSection: {
    marginBottom: 20,
  },
  superProminentRequestsTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FF6D00',
    marginBottom: 16,
    textAlign: 'center',
    backgroundColor: '#FFF3E0',
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#FFB74D',
  },
  noRequestsCard: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    elevation: 2,
  },
  noRequestsContent: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  noRequestsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 12,
  },
  noRequestsSubtitle: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  superProminentRequestCard: {
    backgroundColor: '#FFF8E1',
    borderRadius: 12,
    elevation: 8,
    marginBottom: 12,
    borderWidth: 3,
    borderColor: '#FFB74D',
  },
  superProminentRequestContent: {
    padding: 20,
  },
  superProminentRequestHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  superProminentRequestInfo: {
    marginLeft: 16,
    flex: 1,
  },
  superProminentRequestName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#E65100',
    marginBottom: 4,
  },
  superProminentRequestDetails: {
    fontSize: 18,
    color: '#F57C00',
    marginBottom: 6,
  },
  superProminentRequestMessage: {
    fontSize: 16,
    color: '#FF8F00',
    fontStyle: 'italic',
    marginBottom: 6,
  },
  superProminentRequestDate: {
    fontSize: 14,
    color: '#FF9800',
  },
  superProminentRequestActions: {
    flexDirection: 'row',
    gap: 12,
  },
  superAcceptButton: {
    flex: 1,
    backgroundColor: '#4CAF50',
  },
  superDeclineButton: {
    flex: 1,
    borderColor: '#F44336',
    borderWidth: 2,
  },

  profileCard: {
    borderRadius: 16,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  cardContent: {
    padding: 20,
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  avatar: {
    backgroundColor: '#FF6B6B',
    marginRight: 16,
  },
  profileInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  emailStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
  },
  divider: {
    marginVertical: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  subsectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
    marginTop: 16,
  },
  infoSection: {
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  infoContent: {
    marginLeft: 12,
    flex: 1,
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  relationshipsSection: {
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  pendingBadge: {
    backgroundColor: '#FF9800',
    marginLeft: 8,
  },
  addRelationButton: {
    backgroundColor: '#4CAF50',
    marginBottom: 16,
  },
  addRelationForm: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  roleSelection: {
    marginBottom: 12,
  },
  roleLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
    color: '#333',
  },
  roleChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  roleChip: {
    backgroundColor: '#e9ecef',
  },
  selectedChip: {
    backgroundColor: '#4CAF50',
  },
  searchInput: {
    backgroundColor: 'white',
    marginBottom: 8,
  },
  messageInput: {
    backgroundColor: 'white',
    marginBottom: 12,
  },
  searchResultsContainer: {
    marginTop: 8,
  },
  searchResultsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  searchResult: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: 'white',
    borderRadius: 8,
    marginBottom: 8,
    elevation: 2,
  },
  searchResultInfo: {
    flex: 1,
  },
  searchResultName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  sendRequestButton: {
    backgroundColor: '#2196F3',
  },
  noResultsContainer: {
    padding: 16,
    alignItems: 'center',
    backgroundColor: '#fff3cd',
    borderRadius: 8,
    marginTop: 8,
  },
  noResultsText: {
    fontSize: 14,
    color: '#856404',
    fontWeight: '500',
    marginBottom: 4,
  },
  noResultsHint: {
    fontSize: 12,
    color: '#856404',
    textAlign: 'center',
  },
  requestsSection: {
    marginTop: 8,
  },
  requestItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginBottom: 8,
  },
  requestInfo: {
    flex: 1,
  },
  requestName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  requestDetails: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  relationshipsContainer: {
    marginTop: 8,
  },
  relationshipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#e8f5e8',
    borderRadius: 8,
    marginBottom: 8,
  },
  relationshipInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  relationshipDetails: {
    marginLeft: 12,
  },
  relationshipName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  relationshipRole: {
    fontSize: 14,
    color: '#4CAF50',
    marginTop: 2,
  },
  actionsSection: {
    marginBottom: 8,
  },
  switchAccountButton: {
    borderColor: '#FF6B6B',
    marginBottom: 12,
  },
  signOutButton: {
    backgroundColor: '#FF6B6B',
  },
});