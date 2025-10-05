import { ShareConfig, ShareData } from '../types/share';
import { Share, Platform, Alert } from 'react-native';

// Fabulous motivational messages with emojis and celebrity references
const MOTIVATIONAL_MESSAGES = [
  "🦄 Unicorns are jealous of your magical sparkle!",
  "🎭 Shakespeare's ghost wants to write a sonnet about your magnificence!",
  "⭐ You shine brighter than a supernova in a galaxy of awesome!",
  "🎪 P.T. Barnum would call you 'The Greatest Show on Earth!'",
  "🦅 Even eagles wish they could soar as high as your potential!",
  "🌈 You're like a double rainbow - rare, beautiful, and absolutely breathtaking!",
  "🎵 Beethoven would compose symphonies just to capture your greatness!",
  "🦋 Butterflies study your transformation for inspiration!",
  "🌟 Hollywood stars dim their lights when you walk by!",
  "🦸 Superheroes ask for your autograph!",
  "🎨 Picasso would need 47 new colors just to paint your radiance!",
  "🏆 Olympic champions train by watching your determination!",
  "🦁 Lions roar softer so they don't disturb your majesty!",
  "🎪 Cirque du Soleil performers practice your everyday moves!",
  "🌊 Tsunamis pause to admire your wave of awesomeness!",
  "🎯 Cupid aims his arrows at your heart of gold!",
  "🦚 Peacocks hide their feathers when you strut by!",
  "🌙 The moon stays up late just to watch you dream!",
  "🎪 Even clowns get serious when witnessing your comedy gold!",
  "🦋 Monarchs abdicate their thrones to your butterfly effect!",
  "🎭 Broadway shows pause for standing ovations... of your life!",
  "🌪️ Tornadoes spin in the opposite direction to salute your energy!",
  "🎪 Trapeze artists practice their safety nets by studying your support system!",
  "🦄 Medieval legends are being rewritten to include your epic tale!",
  "🎨 The Sistine Chapel ceiling needs an update... with your portrait!",
  "🌟 NASA discovered a new constellation shaped like your smile!",
  "🦅 Mount Rushmore architects are designing a fifth face... yours!",
  "🎵 Mozart's ghost is composing 'Ode to Your Fabulousness'!",
  "🦋 Time itself slows down to appreciate your moments of brilliance!",
  "🌈 Leprechauns guard pots of gold less precious than your friendship!",
  "🎪 The greatest showmen of history would be your opening act!",
  "🦁 The Sphinx's riddle answer is simply... 'You'!",
  "🌊 Poseidon named a sea after your depth of character!",
  "🎯 Robin Hood's arrows fly straighter when aimed at your heart!",
  "🦚 Fashion Week designers sketch inspired by your natural style!",
  "🌙 Astronomers discovered your impact crater on the moon... it's heart-shaped!",
  "🎭 Hamlet's 'To be or not to be' has been updated to 'To be like you!'",
  "🦄 Fairy godmothers use your story as their success template!",
  "🎨 Da Vinci's notebooks contain sketches of your innovative spirit!",
  "🌟 Your aura is so bright, it has its own ZIP code!",
  "🦅 Phoenix birds study your comeback stories for resurrection tips!",
  "🎵 Beethoven's 9th Symphony was just the warm-up for your life's soundtrack!",
  "🦋 Darwin's theory of evolution points directly to your perfection!",
  "🌈 Somewhere over the rainbow, Dorothy is singing about finding you!",
  "🎪 The Big Top isn't big enough to contain your spectacular presence!",
  "🦁 The Cowardly Lion borrowed courage from your daily routine!",
  "🌊 Atlantis surfaced just to get a glimpse of your legendary status!",
  "🎯 William Tell's apple was impressed by your core values!",
  "🦚 The Garden of Eden's peacocks still talk about your visit!",
  "🌙 Neil Armstrong's giant leap was inspired by your baby steps!",
  "🎭 All the world's a stage, and you're the standing ovation!"
];

class ShareService {
  private config: ShareConfig | null = null;

  // Method to clear cache and force reload config
  clearCache() {
    this.config = null;
  }

  async loadConfig(): Promise<ShareConfig> {
    try {
      if (this.config) return this.config;
      
      // Load config from assets/config.json
      let configModule;
      try {
        configModule = require('../../assets/config.json');
      } catch (requireError) {
        console.warn('Could not load config.json with require, trying alternative path:', requireError);
        configModule = require('../assets/config.json');
      }
      
      this.config = {
        shareMessage: configModule.shareMessage || "🎉 Check out this amazing app!\n\nDownload: https://example.com/download"
      };
      
      console.log('Loaded config message:', this.config.shareMessage); // Debug log
      return this.config;
    } catch (error) {
      console.error('Error loading config:', error);
      // Return fallback config
      const fallbackConfig = {
        shareMessage: "🎉 Check out this amazing app!\n\nDownload: https://example.com/download"
      };
      console.log('Using fallback config:', fallbackConfig.shareMessage); // Debug log
      return fallbackConfig;
    }
  }

  generateMotivationalMessage(): string {
    const randomIndex = Math.floor(Math.random() * MOTIVATIONAL_MESSAGES.length);
    return MOTIVATIONAL_MESSAGES[randomIndex];
  }

  async generateShareData(): Promise<ShareData> {
    const config = await this.loadConfig();
    const motivationalMessage = this.generateMotivationalMessage();
    
    const fullMessage = `${config.shareMessage}\n\n${motivationalMessage}`;
    
    return {
      configMessage: config.shareMessage,
      motivationalMessage,
      fullMessage
    };
  }

  async shareMessage(message: string): Promise<boolean> {
    try {
      if (Platform.OS === 'web') {
        // Web sharing using Web Share API or fallback to clipboard
        if (typeof navigator !== 'undefined' && navigator.share) {
          await navigator.share({
            title: 'Share with a friend',
            text: message
          });
          return true;
        } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
          // Fallback to clipboard
          await navigator.clipboard.writeText(message);
          this.showAlert('Success', 'Message copied to clipboard!');
          return true;
        } else {
          // Final fallback for web
          this.showAlert('Info', 'Please copy this message manually:\n\n' + message);
          return true;
        }
      } else {
        // Mobile sharing using React Native's Share API
        const result = await Share.share({
          message: message,
          title: 'Share with a friend'
        });
        
        // Check if user actually shared or dismissed
        if (result.action === Share.sharedAction) {
          console.log('Share successful');
          return true;
        } else if (result.action === Share.dismissedAction) {
          console.log('Share dismissed');
          return true; // User dismissed, but not an error
        }
        return true;
      }
    } catch (error: any) {
      console.error('Error sharing:', error);
      
      // More specific error messages
      let errorMessage = 'Failed to share message. Please try again.';
      if (error.message) {
        errorMessage = `Sharing failed: ${error.message}`;
      }
      
      this.showAlert('Error', errorMessage);
      return false;
    }
  }

  private showAlert(title: string, message: string) {
    if (Platform.OS === 'web') {
      window.alert(`${title}: ${message}`);
    } else {
      Alert.alert(title, message);
    }
  }

  // Helper method to get just the config message for testing
  async getConfigMessage(): Promise<string> {
    const config = await this.loadConfig();
    return config.shareMessage;
  }

  // Helper method to detect and format URLs in text
  detectUrls(text: string): Array<{text: string, isUrl: boolean}> {
    const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;
    const parts: Array<{text: string, isUrl: boolean}> = [];
    let lastIndex = 0;
    let match;

    while ((match = urlRegex.exec(text)) !== null) {
      // Add text before URL
      if (match.index > lastIndex) {
        parts.push({
          text: text.substring(lastIndex, match.index),
          isUrl: false
        });
      }
      
      // Add URL
      parts.push({
        text: match[0],
        isUrl: true
      });
      
      lastIndex = match.index + match[0].length;
    }
    
    // Add remaining text
    if (lastIndex < text.length) {
      parts.push({
        text: text.substring(lastIndex),
        isUrl: false
      });
    }
    
    return parts.length > 0 ? parts : [{text, isUrl: false}];
  }
}

export const shareService = new ShareService();