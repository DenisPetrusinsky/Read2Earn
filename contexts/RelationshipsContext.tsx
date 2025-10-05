import React, { createContext, useState, useEffect, ReactNode } from 'react';
import { supabase, isSupabaseConfigured } from '../services/supabase';
import { RelationshipsContextType, Relationship, Profile } from '../types';
import { useAuth } from '../hooks/useAuth';

export const RelationshipsContext = createContext<RelationshipsContextType | undefined>(undefined);

export function RelationshipsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [pendingRequests, setPendingRequests] = useState<Relationship[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setRelationships([]);
      setPendingRequests([]);
      return;
    }

    if (user) {
      refreshRelationships();
      
      // Set up real-time subscription for pending requests
      const channel = supabase
        .channel('relationships')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'relationships',
            filter: `addressee_id=eq.${user.id}`,
          },
          () => {
            refreshRelationships();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } else {
      setRelationships([]);
      setPendingRequests([]);
    }
  }, [user]);

  const refreshRelationships = async () => {
    if (!user || !isSupabaseConfigured) return;
    
    setLoading(true);
    try {
      // Fetch all relationships
      const { data, error } = await supabase
        .from('relationships')
        .select(`
          *,
          requester:profiles!relationships_requester_id_fkey(*),
          addressee:profiles!relationships_addressee_id_fkey(*)
        `)
        .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const allRelationships = data || [];
      setRelationships(allRelationships.filter(r => r.status === 'accepted'));
      setPendingRequests(allRelationships.filter(r => r.status === 'pending' && r.addressee_id === user.id));
    } catch (error) {
      console.error('Error fetching relationships:', error);
    } finally {
      setLoading(false);
    }
  };

  const searchUsers = async (username: string): Promise<Profile[]> => {
    if (!username.trim() || !isSupabaseConfigured) return [];
    
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .ilike('username', `%${username}%`)
        .neq('id', user?.id)
        .limit(10);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error searching users:', error);
      return [];
    }
  };

  const sendRequest = async (addresseeId: string, type: Relationship['type']) => {
    if (!user || !isSupabaseConfigured) return;

    try {
      const { error } = await supabase
        .from('relationships')
        .insert({
          requester_id: user.id,
          addressee_id: addresseeId,
          type,
          status: 'pending',
        });

      if (error) throw error;
    } catch (error) {
      console.error('Error sending request:', error);
      throw error;
    }
  };

  const respondToRequest = async (requestId: string, status: 'accepted' | 'declined') => {
    if (!isSupabaseConfigured) return;
    
    try {
      const { error } = await supabase
        .from('relationships')
        .update({ status })
        .eq('id', requestId);

      if (error) throw error;
      
      await refreshRelationships();
    } catch (error) {
      console.error('Error responding to request:', error);
      throw error;
    }
  };

  return (
    <RelationshipsContext.Provider value={{
      relationships,
      pendingRequests,
      loading,
      searchUsers,
      sendRequest,
      respondToRequest,
      refreshRelationships,
    }}>
      {children}
    </RelationshipsContext.Provider>
  );
}