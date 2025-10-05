import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Platform,
  Linking
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { shareService } from '../../services/shareService';
import { ShareData } from '../../types/share';
import { Colors } from '../../constants/Colors';
import { LoadingScreen } from '../ui/LoadingScreen';

const { width } = Dimensions.get('window');

interface ShareScreenProps {
  onClose?: () => void;
}

export default function ShareScreen({ onClose }: ShareScreenProps) {
  const [shareData, setShareData] = useState<ShareData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      // Clear cache to ensure fresh config load
      shareService.clearCache();
      const data = await shareService.generateShareData();
      setShareData(data);
    } catch (error) {
      console.error('Error loading share data:', error);
      // Set fallback data
      setShareData({
        configMessage: "🎉 Check out this amazing app!",
        motivationalMessage: "🌟 You're absolutely amazing!",
        fullMessage: "🎉 Check out this amazing app!\n\n🌟 You're absolutely amazing!"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRenew = async () => {
    if (!shareData) return;
    
    try {
      setRegenerating(true);
      // Generate new motivational message but keep the same config message
      const motivationalMessage = shareService.generateMotivationalMessage();
      const fullMessage = `${shareData.configMessage}\n\n${motivationalMessage}`;
      
      setShareData({
        ...shareData,
        motivationalMessage,
        fullMessage
      });
    } catch (error) {
      console.error('Error regenerating message:', error);
    } finally {
      setRegenerating(false);
    }
  };

  const handleShare = async () => {
    if (!shareData) return;
    
    try {
      setSharing(true);
      const success = await shareService.shareMessage(shareData.fullMessage);
      
      if (success) {
        console.log('Share completed successfully');
        // Optionally show success message
        // You can add a toast or brief success indicator here if needed
      }
    } catch (error) {
      console.error('Error sharing:', error);
      // Error is already handled in shareService, but we can add additional handling here if needed
    } finally {
      setSharing(false);
    }
  };

  const handleUrlPress = (url: string) => {
    let fullUrl = url;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      fullUrl = `https://${url}`;
    }
    Linking.openURL(fullUrl);
  };

  const renderTextWithUrls = (text: string) => {
    const parts = shareService.detectUrls(text);
    
    return parts.map((part, index) => {
      if (part.isUrl) {
        return (
          <Text
            key={index}
            style={styles.urlText}
            onPress={() => handleUrlPress(part.text)}
          >
            {part.text}
          </Text>
        );
      }
      return (
        <Text key={index}>{part.text}</Text>
      );
    });
  };

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Share with a friend</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Message Preview */}
        <View style={styles.previewContainer}>
          <Text style={styles.previewLabel}>Message Preview</Text>
          <ScrollView style={styles.messageScroll} showsVerticalScrollIndicator={false}>
            <Text style={styles.messageText}>
              {shareData ? renderTextWithUrls(shareData.fullMessage) : ''}
            </Text>
          </ScrollView>
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonsContainer}>
          <TouchableOpacity
            style={[styles.button, styles.renewButton]}
            onPress={handleRenew}
            disabled={regenerating}
          >
            {regenerating ? (
              <MaterialIcons name="refresh" size={24} color="white" />
            ) : (
              <>
                <MaterialIcons name="refresh" size={24} color="white" />
                <Text style={styles.renewButtonText}>RENEW</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.shareButton]}
            onPress={handleShare}
            disabled={sharing}
          >
            {sharing ? (
              <MaterialIcons name="share" size={24} color="white" />
            ) : (
              <>
                <MaterialIcons name="share" size={24} color="white" />
                <Text style={styles.shareButtonText}>SHARE</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Motivational Message Highlight */}
        {shareData && (
          <View style={styles.motivationalContainer}>
            <Text style={styles.motivationalLabel}>Today's Motivational Message</Text>
            <Text style={styles.motivationalText}>{shareData.motivationalMessage}</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.white,
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  previewContainer: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  previewLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 12,
  },
  messageScroll: {
    flex: 1,
    maxHeight: 300,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 24,
    color: Colors.text,
  },
  urlText: {
    color: Colors.primary,
    textDecorationLine: 'underline',
  },
  buttonsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  renewButton: {
    backgroundColor: Colors.primary,
  },
  renewButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  shareButton: {
    backgroundColor: Colors.success,
  },
  shareButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  motivationalContainer: {
    backgroundColor: '#FFF3CD',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: Colors.gold,
  },
  motivationalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#856404',
    marginBottom: 8,
  },
  motivationalText: {
    fontSize: 16,
    color: '#856404',
    fontStyle: 'italic',
  },
});