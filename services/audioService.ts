import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';
import { supabase } from './supabase';

let currentRecording: Audio.Recording | null = null;
let currentSound: Audio.Sound | null = null;
let mediaRecorder: MediaRecorder | null = null;
let audioChunks: Blob[] = [];

// Request audio permissions
const requestPermissions = async (): Promise<boolean> => {
  try {
    console.log('🎤 Requesting audio permissions...');
    
    if (Platform.OS === 'web') {
      console.log('🌐 Web platform - requesting MediaRecorder permissions');
      try {
        // Check if MediaRecorder is supported
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('MediaRecorder not supported in this browser');
        }
        
        const stream = await navigator.mediaDevices.getUserMedia({ 
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            sampleRate: 44100
          }
        });
        stream.getTracks().forEach(track => track.stop()); // Stop test stream
        console.log('✅ Web audio permissions granted');
        return true;
      } catch (webError) {
        console.error('❌ Web audio permission denied:', webError);
        return false;
      }
    } else {
      console.log('📱 Mobile platform - requesting Expo Audio permissions');
      const { status } = await Audio.requestPermissionsAsync();
      const granted = status === 'granted';
      console.log(`${granted ? '✅' : '❌'} Mobile audio permissions: ${status}`);
      return granted;
    }
  } catch (error) {
    console.error('❌ Permission request error:', error);
    return false;
  }
};

// Start audio recording
const startRecording = async (): Promise<void> => {
  try {
    console.log('🎤 Starting recording...');
    
    if (Platform.OS === 'web') {
      console.log('🌐 Starting web recording...');
      
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('MediaRecorder not supported in this browser');
      }
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100,
          channelCount: 1
        }
      });
      
      // Try different MIME types in order of preference
      const mimeTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus'
      ];
      
      let selectedMimeType = '';
      for (const mimeType of mimeTypes) {
        if (MediaRecorder.isTypeSupported(mimeType)) {
          selectedMimeType = mimeType;
          console.log('🎵 Selected MIME type:', mimeType);
          break;
        }
      }
      
      if (!selectedMimeType) {
        selectedMimeType = 'audio/webm'; // Fallback
        console.log('⚠️ Using fallback MIME type:', selectedMimeType);
      }
      
      mediaRecorder = new MediaRecorder(stream, {
        mimeType: selectedMimeType,
        audioBitsPerSecond: 128000
      });
      
      audioChunks = [];
      
      mediaRecorder.ondataavailable = (event) => {
        console.log('📊 Data available, size:', event.data.size);
        if (event.data.size > 0) {
          audioChunks.push(event.data);
        }
      };
      
      mediaRecorder.onerror = (event) => {
        console.error('❌ MediaRecorder error:', event);
        throw new Error(`Recording failed: ${event.error}`);
      };
      
      mediaRecorder.start(1000); // Collect data every second
      console.log('✅ Web recording started with MIME type:', selectedMimeType);
    } else {
      console.log('📱 Starting mobile recording...');
      
      // Configure audio session for iOS
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        playThroughEarpieceAndroid: false,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
      });
      
      // Create recording with high quality settings
      const recordingOptions = {
        ...Audio.RecordingOptionsPresets.HIGH_QUALITY,
        android: {
          extension: '.m4a',
          outputFormat: Audio.AndroidOutputFormat.MPEG_4,
          audioEncoder: Audio.AndroidAudioEncoder.AAC,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
        },
        ios: {
          extension: '.m4a',
          outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
          audioQuality: Audio.IOSAudioQuality.MAX,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
        web: {
          mimeType: 'audio/webm;codecs=opus',
          bitsPerSecond: 128000,
        },
      };
      
      currentRecording = new Audio.Recording();
      await currentRecording.prepareToRecordAsync(recordingOptions);
      await currentRecording.startAsync();
      console.log('✅ Mobile recording started');
    }
  } catch (error) {
    console.error('❌ Start recording error:', error);
    throw new Error(`Failed to start recording: ${error.message}`);
  }
};

// Stop audio recording
const stopRecording = async (): Promise<string> => {
  try {
    console.log('⏹️ Stopping recording...');
    
    if (Platform.OS === 'web') {
      console.log('🌐 Stopping web recording...');
      if (!mediaRecorder) {
        throw new Error('No active recording found');
      }
      
      return new Promise((resolve, reject) => {
        const handleStop = () => {
          try {
            console.log('📦 Processing recorded chunks:', audioChunks.length);
            
            if (audioChunks.length === 0) {
              throw new Error('No recording data collected');
            }
            
            // Determine the MIME type from the MediaRecorder
            const mimeType = mediaRecorder?.mimeType || 'audio/webm';
            console.log('🎵 Creating blob with MIME type:', mimeType);
            
            const audioBlob = new Blob(audioChunks, { type: mimeType });
            console.log('📦 Created blob, size:', audioBlob.size, 'bytes');
            
            if (audioBlob.size === 0) {
              throw new Error('Recording blob is empty');
            }
            
            const audioUrl = URL.createObjectURL(audioBlob);
            
            // Stop all tracks
            if (mediaRecorder?.stream) {
              mediaRecorder.stream.getTracks().forEach(track => {
                track.stop();
                console.log('🛑 Stopped audio track');
              });
            }
            
            mediaRecorder = null;
            audioChunks = [];
            
            console.log('✅ Web recording stopped, URL:', audioUrl);
            resolve(audioUrl);
          } catch (error) {
            console.error('❌ Web stop recording error:', error);
            reject(error);
          }
        };
        
        mediaRecorder.onstop = handleStop;
        
        if (mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
        } else {
          // If not recording, handle immediately
          handleStop();
        }
      });
    } else {
      console.log('📱 Stopping mobile recording...');
      if (!currentRecording) {
        throw new Error('No active recording found');
      }
      
      await currentRecording.stopAndUnloadAsync();
      const uri = currentRecording.getURI();
      
      // Reset audio mode
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        playThroughEarpieceAndroid: false,
        staysActiveInBackground: false,
      });
      
      currentRecording = null;
      
      if (!uri) {
        throw new Error('Recording failed to generate file');
      }
      
      console.log('✅ Mobile recording stopped, URI:', uri);
      return uri;
    }
  } catch (error) {
    console.error('❌ Stop recording error:', error);
    throw new Error(`Failed to stop recording: ${error.message}`);
  }
};

// Enhanced mobile debugging function
const logMobileDebugInfo = async (filePath: string, context: string) => {
  if (Platform.OS === 'web') return; // Only log on mobile
  
  console.log(`🔍 [${context}] MOBILE DEBUG INFO:`);
  console.log(`📁 File Path: ${filePath}`);
  
  // Extract folder and file info
  const pathParts = filePath.split('/');
  const folderName = pathParts.length > 1 ? pathParts[0] : 'NO_FOLDER';
  const fileName = pathParts.length > 1 ? pathParts.slice(1).join('/') : filePath;
  
  console.log(`📂 Folder Name: ${folderName}`);
  console.log(`📄 File Name: ${fileName}`);
  
  try {
    // Get current user info
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    console.log(`👤 Current User ID: ${user?.id || 'NO_USER'}`);
    console.log(`📧 Current User Email: ${user?.email || 'NO_EMAIL'}`);
    
    if (userError) {
      console.log(`❌ User Error: ${userError.message}`);
    }
    
    // Check if user owns this file
    const isOwnFile = user?.id === folderName;
    console.log(`🔐 Is Own File: ${isOwnFile}`);
    
    // Get user's relationships
    const { data: relationships, error: relError } = await supabase
      .from('relationships')
      .select(`
        *,
        requester:profiles!relationships_requester_id_fkey(id, username, full_name),
        addressee:profiles!relationships_addressee_id_fkey(id, username, full_name)
      `)
      .or(`requester_id.eq.${user?.id},addressee_id.eq.${user?.id}`)
      .eq('status', 'accepted');
    
    if (relError) {
      console.log(`❌ Relationships Error: ${relError.message}`);
    } else {
      console.log(`🤝 Active Relationships: ${relationships?.length || 0}`);
      relationships?.forEach((rel, index) => {
        console.log(`   ${index + 1}. Type: ${rel.type}, Status: ${rel.status}`);
        console.log(`      Requester: ${rel.requester?.username} (${rel.requester?.id})`);
        console.log(`      Addressee: ${rel.addressee?.username} (${rel.addressee?.id})`);
        
        const canAccessFile = rel.requester_id === user?.id && rel.addressee_id === folderName ||
                             rel.addressee_id === user?.id && rel.requester_id === folderName;
        console.log(`      Can Access This File: ${canAccessFile}`);
      });
    }
    
    // Check if current user has relationship with file owner
    const hasRelationshipWithOwner = relationships?.some(rel => 
      (rel.requester_id === user?.id && rel.addressee_id === folderName) ||
      (rel.addressee_id === user?.id && rel.requester_id === folderName)
    );
    console.log(`🔗 Has Relationship With File Owner: ${hasRelationshipWithOwner}`);
    
    // Test storage access
    console.log(`🧪 Testing Storage Access...`);
    
  } catch (debugError) {
    console.log(`❌ Debug Error: ${debugError.message}`);
  }
};

// Play audio with enhanced web implementation
const playAudio = async (uri: string): Promise<void> => {
  try {
    console.log('▶️ Playing audio:', uri);
    
    if (Platform.OS === 'web') {
      console.log('🌐 Playing on web...');
      
      // Clean up previous audio
      if (currentSound) {
        try {
          currentSound.pause();
          currentSound.currentTime = 0;
        } catch (e) {
          console.log('Previous audio cleanup error:', e);
        }
      }
      
      return new Promise((resolve, reject) => {
        const audio = new Audio(uri);
        currentSound = audio;
        
        // Set up event handlers
        const cleanup = () => {
          if (currentSound === audio) {
            currentSound = null;
          }
          // Clean up blob URL if it's a local blob
          if (uri.startsWith('blob:')) {
            URL.revokeObjectURL(uri);
            console.log('🧹 Cleaned up blob URL');
          }
        };
        
        audio.onloadstart = () => {
          console.log('🔄 Audio loading started');
        };
        
        audio.oncanplay = () => {
          console.log('✅ Audio can play, starting playback');
          audio.play().then(() => {
            console.log('🎵 Audio playback started');
          }).catch((playError) => {
            console.error('❌ Playback start error:', playError);
            cleanup();
            reject(new Error(`Playback failed: ${playError.message}`));
          });
        };
        
        audio.onended = () => {
          console.log('✅ Web playback finished');
          cleanup();
          resolve(undefined);
        };
        
        audio.onerror = (event) => {
          console.error('❌ Audio error:', event);
          const error = audio.error;
          let errorMessage = 'Unknown audio error';
          
          if (error) {
            switch (error.code) {
              case MediaError.MEDIA_ERR_ABORTED:
                errorMessage = 'Audio playback aborted';
                break;
              case MediaError.MEDIA_ERR_NETWORK:
                errorMessage = 'Network error during audio playback';
                break;
              case MediaError.MEDIA_ERR_DECODE:
                errorMessage = 'Audio decoding error';
                break;
              case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
                errorMessage = 'Audio format not supported';
                break;
              default:
                errorMessage = `Audio error code: ${error.code}`;
            }
          }
          
          cleanup();
          reject(new Error(errorMessage));
        };
        
        audio.onabort = () => {
          console.log('⚠️ Audio loading aborted');
          cleanup();
          reject(new Error('Audio loading aborted'));
        };
        
        // Start loading
        audio.load();
      });
    } else {
      console.log('📱 Playing on mobile...');
      
      // Unload previous sound
      if (currentSound) {
        await currentSound.unloadAsync();
        currentSound = null;
      }
      
      const { sound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true }
      );
      
      currentSound = sound;
      
      // Set up completion handler
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          console.log('✅ Mobile playback finished');
          sound.unloadAsync();
          currentSound = null;
        }
      });
    }
  } catch (error) {
    console.error('❌ Play audio error:', error);
    throw new Error(`Failed to play audio: ${error.message}`);
  }
};

// Upload audio to Supabase Storage
const uploadAudio = async (audioUri: string, userId: string, recordingId: string): Promise<string> => {
  try {
    console.log('📤 Uploading audio...', { audioUri, userId, recordingId });
    
    const fileName = `${recordingId}.${Platform.OS === 'web' ? 'webm' : 'm4a'}`;
    const filePath = `${userId}/${fileName}`;
    
    if (Platform.OS === 'web') {
      console.log('🌐 Web upload...');
      
      try {
        const response = await fetch(audioUri);
        console.log('📥 Fetch response status:', response.status);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch audio data: ${response.status}`);
        }
        
        const blob = await response.blob();
        console.log('📦 Blob created, size:', blob.size, 'type:', blob.type);
        
        if (blob.size === 0) {
          throw new Error('Audio blob is empty');
        }
        
        const { data, error } = await supabase.storage
          .from('recordings')
          .upload(filePath, blob, {
            contentType: blob.type || 'audio/webm',
            cacheControl: '3600',
            upsert: false
          });
        
        if (error) {
          console.error('📤 Upload error:', error);
          throw error;
        }
        
        console.log('✅ Web upload successful:', data.path);
        return data.path;
      } catch (fetchError) {
        console.error('❌ Web upload fetch error:', fetchError);
        throw new Error(`Web upload failed: ${fetchError.message}`);
      }
    } else {
      console.log('📱 Mobile upload...');
      const base64Data = await FileSystem.readAsStringAsync(audioUri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      
      // Convert base64 to Uint8Array
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      
      const { data, error } = await supabase.storage
        .from('recordings')
        .upload(filePath, byteArray, {
          contentType: 'audio/m4a',
          cacheControl: '3600',
          upsert: false
        });
      
      if (error) throw error;
      console.log('✅ Mobile upload successful:', data.path);
      return data.path;
    }
  } catch (error) {
    console.error('❌ Upload error:', error);
    throw new Error(`Failed to upload audio: ${error.message}`);
  }
};

// Get audio URL with comprehensive mobile debugging
const getAudioUrl = async (filePath: string): Promise<string> => {
  try {
    // Log comprehensive debug info for mobile
    await logMobileDebugInfo(filePath, 'GET_AUDIO_URL');
    
    console.log('🔗 Getting audio URL for:', filePath);
    
    // Test storage object existence first
    if (Platform.OS !== 'web') {
      console.log('📱 [MOBILE] Testing file existence...');
      try {
        const { data: listData, error: listError } = await supabase.storage
          .from('recordings')
          .list(filePath.split('/')[0], { search: filePath.split('/').slice(1).join('/') });
        
        console.log(`📱 [MOBILE] File list result:`, listData);
        if (listError) {
          console.log(`📱 [MOBILE] File list error:`, listError.message);
        }
      } catch (listTestError) {
        console.log(`📱 [MOBILE] File existence test error:`, listTestError.message);
      }
    }
    
    // First, try to create a signed URL (works for private buckets with RLS)
    console.log('🔐 Attempting signed URL...');
    const { data: signedData, error: signedError } = await supabase.storage
      .from('recordings')
      .createSignedUrl(filePath, 7200); // 2 hour expiry
    
    if (!signedError && signedData?.signedUrl) {
      console.log('✅ Signed URL created:', signedData.signedUrl);
      
      // Test if the signed URL is actually accessible
      try {
        if (Platform.OS === 'web') {
          console.log('🧪 Testing signed URL accessibility...');
          const testResponse = await fetch(signedData.signedUrl, { method: 'HEAD' });
          if (testResponse.ok) {
            console.log('✅ Signed URL is accessible');
            return signedData.signedUrl;
          } else {
            console.log('⚠️ Signed URL not accessible, status:', testResponse.status);
          }
        } else {
          console.log('📱 [MOBILE] Using signed URL without web test');
          return signedData.signedUrl;
        }
      } catch (testError) {
        console.log('⚠️ Signed URL test failed:', testError.message);
      }
    } else {
      console.log('⚠️ Signed URL creation failed:', signedError?.message);
      if (Platform.OS !== 'web') {
        console.log('📱 [MOBILE] Signed URL Error Details:', JSON.stringify(signedError, null, 2));
      }
    }
    
    // Fallback: try public URL
    console.log('🌐 Falling back to public URL...');
    const { data: publicData } = supabase.storage
      .from('recordings')
      .getPublicUrl(filePath);
    
    if (publicData?.publicUrl) {
      console.log('🔗 Public URL generated:', publicData.publicUrl);
      
      // Test if public URL is accessible
      if (Platform.OS === 'web') {
        try {
          console.log('🧪 Testing public URL accessibility...');
          const testResponse = await fetch(publicData.publicUrl, { method: 'HEAD' });
          if (testResponse.ok) {
            console.log('✅ Public URL is accessible');
            return publicData.publicUrl;
          } else {
            console.log('❌ Public URL not accessible, status:', testResponse.status);
            throw new Error(`Public URL not accessible (HTTP ${testResponse.status})`);
          }
        } catch (testError) {
          console.log('❌ Public URL test failed:', testError.message);
          throw new Error(`Public URL test failed: ${testError.message}`);
        }
      } else {
        console.log('📱 [MOBILE] Using public URL without web test');
        return publicData.publicUrl;
      }
    }
    
    throw new Error('Both signed and public URL generation failed');
    
  } catch (error) {
    console.error('❌ Get audio URL error:', error);
    if (Platform.OS !== 'web') {
      console.log('📱 [MOBILE] Complete Error Details:', JSON.stringify(error, null, 2));
    }
    throw new Error(`Failed to get audio URL: ${error.message}`);
  }
};

// Export all functions as named exports
export {
  requestPermissions,
  startRecording,
  stopRecording,
  playAudio,
  uploadAudio,
  getAudioUrl
};