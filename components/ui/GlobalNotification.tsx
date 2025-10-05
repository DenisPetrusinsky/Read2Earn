import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NotificationBell } from './NotificationBell';
import { useRelationships } from '../../hooks/useRelationships';

interface GlobalNotificationProps {
  children: React.ReactNode;
}

export function GlobalNotification({ children }: GlobalNotificationProps) {
  const insets = useSafeAreaInsets();
  const { pendingRequests } = useRelationships();

  const handleBellPress = () => {
    // Use a safer navigation method
    try {
      const { router } = require('expo-router');
      router.push('/(tabs)/connect');
    } catch (error) {
      console.warn('Navigation error:', error);
    }
  };

  return (
    <View style={styles.container}>
      {children}
      {pendingRequests && pendingRequests.length > 0 && (
        <View style={[styles.bellContainer, { top: insets.top + 16 }]}>
          <NotificationBell 
            count={pendingRequests.length} 
            onPress={handleBellPress}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  bellContainer: {
    position: 'absolute',
    right: 16,
    zIndex: 1000,
  },
});