import React from 'react';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../contexts/AuthContext';
import { RecordingsProvider } from '../contexts/RecordingsContext';
import { RelationshipsProvider } from '../contexts/RelationshipsContext';
import { StatsProvider } from '../contexts/StatsContext';
import { GlobalNotification } from '../components/ui/GlobalNotification';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RecordingsProvider>
          <RelationshipsProvider>
            <StatsProvider>
              <GlobalNotification>
                <Stack 
                  screenOptions={{ 
                    headerShown: false,
                    animation: 'slide_from_right'
                  }} 
                />
              </GlobalNotification>
            </StatsProvider>
          </RelationshipsProvider>
        </RecordingsProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}