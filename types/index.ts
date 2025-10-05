export interface Profile {
  id: string;
  username: string;
  full_name: string;
  created_at: string;
}

export interface AudioRecording {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  audio_file_url: string;
  duration?: number; // Duration in seconds
  created_at: string;
}

export interface Relationship {
  id: string;
  requester_id: string;
  addressee_id: string;
  type: 'parent-child' | 'child-parent' | 'teacher-student' | 'student-teacher';
  status: 'pending' | 'accepted' | 'declined';
  created_at: string;
  requester?: Profile;
  addressee?: Profile;
}

export interface Grade {
  id: string;
  recording_id: string;
  grader_id: string;
  score: number;
  feedback_comment?: string;
  created_at: string;
  grader?: Profile;
}

export interface UserStats {
  id: string;
  user_id: string;
  total_recordings: number;
  average_grade: number;
  coins: number;
  streak: number;
  last_recording_date?: string;
  created_at: string;
}

export interface AuthContextType {
  user: any;
  profile: Profile | null;
  loading: boolean;
  signupEmail: string | null;
  showEmailVerification: boolean;
  showProfileSetup: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  handleEmailVerificationNext: () => void;
  handleProfileSetupComplete: () => void;
}

export interface RecordingsContextType {
  recordings: AudioRecording[];
  loading: boolean;
  createRecording: (title: string, description: string, audioUri: string, duration?: number) => Promise<void>;
  deleteRecording: (id: string) => Promise<void>;
  refreshRecordings: () => Promise<void>;
}

export interface RelationshipsContextType {
  relationships: Relationship[];
  pendingRequests: Relationship[];
  loading: boolean;
  searchUsers: (username: string) => Promise<Profile[]>;
  sendRequest: (addresseeId: string, type: Relationship['type']) => Promise<void>;
  respondToRequest: (requestId: string, status: 'accepted' | 'declined') => Promise<void>;
  refreshRelationships: () => Promise<void>;
}

export interface StatsContextType {
  stats: UserStats | null;
  loading: boolean;
  refreshStats: () => Promise<void>;
}

export interface ApiError {
  message: string;
  code?: string;
  details?: any;
}