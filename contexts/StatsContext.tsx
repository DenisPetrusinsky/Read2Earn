import React, { createContext, useState, useEffect, ReactNode } from 'react';
import { supabase, isSupabaseConfigured } from '../services/supabase';
import { StatsContextType, UserStats } from '../types';
import { useAuth } from '../hooks/useAuth';

export const StatsContext = createContext<StatsContextType | undefined>(undefined);

export function StatsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setStats(null);
      return;
    }

    if (user) {
      refreshStats();
      
      // Set up real-time subscription for stats updates
      const channel = supabase
        .channel('user_stats')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'user_stats',
            filter: `user_id=eq.${user.id}`,
          },
          () => {
            refreshStats();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } else {
      setStats(null);
    }
  }, [user]);

  const refreshStats = async () => {
    if (!user || !isSupabaseConfigured) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('user_stats')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      setStats(data || null);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <StatsContext.Provider value={{
      stats,
      loading,
      refreshStats,
    }}>
      {children}
    </StatsContext.Provider>
  );
}