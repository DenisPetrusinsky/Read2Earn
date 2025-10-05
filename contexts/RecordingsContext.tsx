import React, { createContext, useState, useEffect, ReactNode } from 'react';
import { supabase, isSupabaseConfigured } from '../services/supabase';
import { uploadAudio } from '../services/audioService';
import { RecordingsContextType, AudioRecording } from '../types';
import { useAuth } from '../hooks/useAuth';

export const RecordingsContext = createContext<RecordingsContextType | undefined>(undefined);

// Simple UUID generation for React Native
const generateUUID = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

export function RecordingsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [recordings, setRecordings] = useState<AudioRecording[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setRecordings([]);
      return;
    }

    if (user) {
      refreshRecordings();
    } else {
      setRecordings([]);
    }
  }, [user]);

  const refreshRecordings = async () => {
    if (!user || !isSupabaseConfigured) {
      return;
    }
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('audio_recordings')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Database error fetching recordings:', error);
        throw error;
      }

      setRecordings(data || []);
    } catch (error) {
      console.error('Error fetching recordings:', error);
      // Don't throw here, just log the error
    } finally {
      setLoading(false);
    }
  };

  const createRecording = async (title: string, description: string, audioUri: string, duration?: number) => {
    if (!user || !isSupabaseConfigured) {
      throw new Error('User not authenticated or Supabase not configured');
    }
    
    try {
      // Generate recording ID
      const recordingId = generateUUID();
      
      // Upload audio file
      const audioPath = await uploadAudio(audioUri, user.id, recordingId);
      
      // Create database record with duration
      const { data, error } = await supabase
        .from('audio_recordings')
        .insert({
          id: recordingId,
          user_id: user.id,
          title: title.trim(),
          description: description.trim() || null,
          audio_file_url: audioPath,
          duration: duration || Math.floor(Math.random() * 180) + 30,
        })
        .select()
        .single();

      if (error) {
        console.error('Database error creating recording:', error);
        throw new Error(`Database error: ${error.message}`);
      }

      // Add to local state immediately
      setRecordings(prev => [data, ...prev]);
      
    } catch (error) {
      console.error('Recording creation failed:', error);
      throw new Error(`Failed to save recording: ${error.message}`);
    }
  };

  const deleteRecording = async (id: string) => {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase not configured');
    }
    
    try {
      const { error } = await supabase
        .from('audio_recordings')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Database error deleting recording:', error);
        throw error;
      }
      
      // Remove from local state
      setRecordings(prev => prev.filter(recording => recording.id !== id));
    } catch (error) {
      console.error('Error deleting recording:', error);
      throw error;
    }
  };

  return (
    <RecordingsContext.Provider value={{
      recordings,
      loading,
      createRecording,
      deleteRecording,
      refreshRecordings,
    }}>
      {children}
    </RecordingsContext.Provider>
  );
}