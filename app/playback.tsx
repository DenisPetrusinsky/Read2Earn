import React, { useState, useEffect } from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import PlaybackScreen from '../components/PlaybackScreen';
import { AudioRecording } from '../types';

export default function PlaybackRoute() {
  const params = useLocalSearchParams();
  
  const recording: AudioRecording = {
    id: params.recordingId as string,
    title: params.recordingTitle as string,
    description: params.recordingDescription as string,
    audio_file_url: params.recordingUrl as string,
    created_at: params.recordingDate as string,
    user_id: '', // Not needed for playback
  };

  const handleClose = () => {
    router.back();
  };

  return (
    <PlaybackScreen 
      recording={recording} 
      onClose={handleClose} 
    />
  );
}