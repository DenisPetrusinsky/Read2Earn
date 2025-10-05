import { supabase } from './supabase';

export interface UserRelationship {
  id: string;
  user1_id: string;
  user2_id: string;
  relationship_type: 'parent_child' | 'teacher_student';
  user1_role: 'parent' | 'child' | 'teacher' | 'student';
  user2_role: 'parent' | 'child' | 'teacher' | 'student';
  created_at: string;
  updated_at: string;
  other_user?: {
    id: string;
    full_name: string;
    role: string;
  };
}

export interface RelationshipRequest {
  id: string;
  requester_id: string;
  target_id: string;
  requester_role: 'parent' | 'child' | 'teacher' | 'student';
  target_role: 'parent' | 'child' | 'teacher' | 'student';
  relationship_type: 'parent_child' | 'teacher_student';
  status: 'pending' | 'approved' | 'declined';
  message?: string;
  created_at: string;
  updated_at: string;
  requester?: {
    id: string;
    full_name: string;
  };
  target?: {
    id: string;
    full_name: string;
  };
}

export interface DebugInfo {
  step: string;
  success: boolean;
  data: any;
  error?: string;
  userId?: string;
  actualUserId?: string;
  queryCount?: number;
}

export const relationshipService = {
  // Get user's actual user_id from profiles table
  async getUserActualId(): Promise<{ authId: string; actualUserId: string | null }> {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      throw new Error('User not authenticated');
    }

    // Get actual user_id from profiles table
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('user_id')
      .eq('user_id', user.id)
      .single();

    // If no profile found with auth.id, try to find by email
    if (profileError || !profile) {
      const { data: profileByEmail, error: emailError } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('user_id', user.id)
        .maybeSingle();

      return {
        authId: user.id,
        actualUserId: profileByEmail?.user_id || user.id
      };
    }

    return {
      authId: user.id,
      actualUserId: profile.user_id
    };
  },

  // COMPREHENSIVE DEBUG VERSION - Tests all possible issues
  async getDebugPendingRequests(): Promise<{ requests: RelationshipRequest[]; debug: DebugInfo[] }> {
    const debug: DebugInfo[] = [];
    
    try {
      // Step 1: Check authentication and get actual user_id
      debug.push({ step: 'Starting authentication check...', success: true, data: null });
      
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError) {
        debug.push({ step: 'Authentication', success: false, data: null, error: authError.message });
        return { requests: [], debug };
      }
      
      if (!user) {
        debug.push({ step: 'Authentication', success: false, data: null, error: 'No user found' });
        return { requests: [], debug };
      }
      
      debug.push({ 
        step: 'Authentication', 
        success: true, 
        data: { email: user.email }, 
        userId: user.id 
      });

      // Step 2: Get actual user_id from profiles
      debug.push({ step: 'Getting actual user_id from profiles...', success: true, data: null });
      
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('user_id, full_name')
        .eq('user_id', user.id)
        .single();

      let actualUserId = user.id; // Default to auth ID

      if (profileError || !profile) {
        debug.push({ 
          step: 'Profile Lookup', 
          success: false, 
          data: null, 
          error: profileError?.message || 'No profile found',
          userId: user.id,
          actualUserId: user.id
        });
      } else {
        actualUserId = profile.user_id;
        debug.push({ 
          step: 'Profile Lookup', 
          success: true, 
          data: { full_name: profile.full_name }, 
          userId: user.id,
          actualUserId: actualUserId
        });
      }

      // Step 3: Test simple count query first
      debug.push({ step: 'Testing basic table access...', success: true, data: null });
      
      const { count: totalCount, error: countError } = await supabase
        .from('relationship_requests')
        .select('*', { count: 'exact', head: true });
      
      if (countError) {
        debug.push({ 
          step: 'Table Access Test', 
          success: false, 
          data: null, 
          error: countError.message 
        });
      } else {
        debug.push({ 
          step: 'Table Access Test', 
          success: true, 
          data: null, 
          queryCount: totalCount || 0 
        });
      }

      // Step 4: Get ALL requests to see what's in the table
      debug.push({ step: 'Fetching all requests...', success: true, data: null });
      
      const { data: allRequests, error: allError } = await supabase
        .from('relationship_requests')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (allError) {
        debug.push({ 
          step: 'Fetch All Requests', 
          success: false, 
          data: null, 
          error: allError.message 
        });
      } else {
        debug.push({ 
          step: 'Fetch All Requests', 
          success: true, 
          data: allRequests?.map(req => ({
            id: req.id,
            target_id: req.target_id,
            status: req.status,
            isCurrentUser: req.target_id === actualUserId,
            isPending: req.status === 'pending'
          })) || [], 
          queryCount: allRequests?.length || 0,
          actualUserId: actualUserId
        });
      }

      // Step 5: Test user-specific requests using actual user_id
      debug.push({ step: 'Testing user-specific query with actual user_id...', success: true, data: null });
      
      const { data: userRequests, error: userError } = await supabase
        .from('relationship_requests')
        .select('*')
        .eq('target_id', actualUserId)
        .eq('status', 'pending');
      
      if (userError) {
        debug.push({ 
          step: 'User Basic Query', 
          success: false, 
          data: null, 
          error: userError.message,
          actualUserId: actualUserId
        });
      } else {
        debug.push({ 
          step: 'User Basic Query', 
          success: true, 
          data: userRequests || [], 
          queryCount: userRequests?.length || 0,
          actualUserId: actualUserId
        });
      }

      // Step 6: Test with JOIN to profiles using actual user_id
      debug.push({ step: 'Testing query with profile join using actual user_id...', success: true, data: null });
      
      const { data: joinRequests, error: joinError } = await supabase
        .from('relationship_requests')
        .select(`
          *,
          requester:profiles!relationship_requests_requester_id_fkey(user_id, full_name)
        `)
        .eq('target_id', actualUserId)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      
      if (joinError) {
        debug.push({ 
          step: 'Profile Join Query', 
          success: false, 
          data: null, 
          error: joinError.message,
          actualUserId: actualUserId
        });
      } else {
        debug.push({ 
          step: 'Profile Join Query', 
          success: true, 
          data: joinRequests || [], 
          queryCount: joinRequests?.length || 0,
          actualUserId: actualUserId
        });
      }

      // Return the best result we got
      const finalRequests = joinRequests || userRequests || [];
      
      debug.push({ 
        step: 'Final Result', 
        success: true, 
        data: finalRequests, 
        queryCount: finalRequests.length,
        actualUserId: actualUserId
      });

      return { requests: finalRequests, debug };
      
    } catch (error: any) {
      debug.push({ 
        step: 'Unexpected Error', 
        success: false, 
        data: null, 
        error: error.message || 'Unknown error' 
      });
      return { requests: [], debug };
    }
  },

  // Original method for backwards compatibility
  async getPendingRequests() {
    const result = await this.getDebugPendingRequests();
    return result.requests;
  },

  // Enhanced search with debugging - using user_id
  async getAllUsers() {
    try {
      const { authId, actualUserId } = await this.getUserActualId();

      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('user_id, full_name')
        .neq('user_id', actualUserId);

      if (error) throw error;
      return profiles || [];
    } catch (error) {
      console.error('❌ Get all users error:', error);
      throw error;
    }
  },

  async searchUsers(query: string) {
    try {
      const { authId, actualUserId } = await this.getUserActualId();

      const { data: results, error } = await supabase
        .from('profiles')
        .select('user_id, full_name')
        .neq('user_id', actualUserId)
        .ilike('full_name', `%${query}%`)
        .limit(10);

      if (error) throw error;
      return results || [];
    } catch (error) {
      console.error('❌ Search users error:', error);
      return [];
    }
  },

  async sendRelationshipRequest(
    targetUserId: string,
    requesterRole: 'parent' | 'child' | 'teacher' | 'student',
    targetRole: 'parent' | 'child' | 'teacher' | 'student',
    message?: string
  ) {
    try {
      const { authId, actualUserId } = await this.getUserActualId();

      const relationshipType = (requesterRole === 'parent' || requesterRole === 'child') 
        ? 'parent_child' 
        : 'teacher_student';

      const { data: existingRelationship } = await supabase
        .from('user_relationships')
        .select('id')
        .or(`and(user1_id.eq.${actualUserId},user2_id.eq.${targetUserId}),and(user1_id.eq.${targetUserId},user2_id.eq.${actualUserId})`)
        .single();

      if (existingRelationship) {
        throw new Error('Relationship already exists with this user');
      }

      const { data: existingRequest } = await supabase
        .from('relationship_requests')
        .select('id')
        .eq('requester_id', actualUserId)
        .eq('target_id', targetUserId)
        .eq('status', 'pending')
        .single();

      if (existingRequest) {
        throw new Error('Request already sent to this user');
      }

      const { data, error } = await supabase
        .from('relationship_requests')
        .insert({
          requester_id: actualUserId,
          target_id: targetUserId,
          requester_role: requesterRole,
          target_role: targetRole,
          relationship_type: relationshipType,
          message: message || null
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error: any) {
      console.error('❌ Send relationship request error:', error);
      throw error;
    }
  },

  async getSentRequests() {
    try {
      const { authId, actualUserId } = await this.getUserActualId();

      const { data, error } = await supabase
        .from('relationship_requests')
        .select(`
          *,
          target:profiles!relationship_requests_target_id_fkey(user_id, full_name)
        `)
        .eq('requester_id', actualUserId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('❌ Get sent requests error:', error);
      throw error;
    }
  },

  async respondToRequest(requestId: string, action: 'approve' | 'decline') {
    try {
      const { authId, actualUserId } = await this.getUserActualId();

      const { data: request, error: requestError } = await supabase
        .from('relationship_requests')
        .select('*')
        .eq('id', requestId)
        .eq('target_id', actualUserId)
        .eq('status', 'pending')
        .single();

      if (requestError || !request) {
        throw new Error('Request not found or already processed');
      }

      const { error: updateError } = await supabase
        .from('relationship_requests')
        .update({
          status: action === 'approve' ? 'approved' : 'declined',
          updated_at: new Date().toISOString()
        })
        .eq('id', requestId);

      if (updateError) throw updateError;

      if (action === 'approve') {
        const { error: relationshipError } = await supabase
          .from('user_relationships')
          .insert({
            user1_id: request.requester_id,
            user2_id: request.target_id,
            user1_role: request.requester_role,
            user2_role: request.target_role,
            relationship_type: request.relationship_type
          });

        if (relationshipError) throw relationshipError;
      }

      return { success: true, action };
    } catch (error: any) {
      console.error('❌ Respond to request error:', error);
      throw error;
    }
  },

  async getUserRelationships() {
    try {
      const { authId, actualUserId } = await this.getUserActualId();

      const { data, error } = await supabase
        .from('user_relationships')
        .select(`
          *,
          user1_profile:profiles!user_relationships_user1_id_fkey(user_id, full_name),
          user2_profile:profiles!user_relationships_user2_id_fkey(user_id, full_name)
        `)
        .or(`user1_id.eq.${actualUserId},user2_id.eq.${actualUserId}`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const relationships = (data || []).map((rel: any) => {
        const isUser1 = rel.user1_id === actualUserId;
        const otherUser = isUser1 ? rel.user2_profile : rel.user1_profile;
        const myRole = isUser1 ? rel.user1_role : rel.user2_role;
        const otherRole = isUser1 ? rel.user2_role : rel.user1_role;

        return {
          ...rel,
          my_role: myRole,
          other_user: {
            id: otherUser.user_id,
            full_name: otherUser.full_name,
            role: otherRole
          }
        };
      });

      return relationships;
    } catch (error) {
      console.error('❌ Get user relationships error:', error);
      throw error;
    }
  },

  async removeRelationship(relationshipId: string) {
    try {
      const { authId, actualUserId } = await this.getUserActualId();

      const { error } = await supabase
        .from('user_relationships')
        .delete()
        .eq('id', relationshipId)
        .or(`user1_id.eq.${actualUserId},user2_id.eq.${actualUserId}`);

      if (error) throw error;
      return { success: true };
    } catch (error: any) {
      console.error('❌ Remove relationship error:', error);
      throw error;
    }
  },

  async cancelRequest(requestId: string) {
    try {
      const { authId, actualUserId } = await this.getUserActualId();

      const { error } = await supabase
        .from('relationship_requests')
        .delete()
        .eq('id', requestId)
        .eq('requester_id', actualUserId);

      if (error) throw error;
      return { success: true };
    } catch (error: any) {
      console.error('❌ Cancel request error:', error);
      throw error;
    }
  }
};