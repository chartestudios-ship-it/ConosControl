import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Profile } from '@/components/cronograma/types';
import { User } from '@supabase/supabase-js';

export const useProfile = (user: User | null) => {
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;
      const { data, error } = await supabase
        .from('profiles')
        .select('first_name, last_name, avatar_url')
        .eq('id', user.id)
        .single();
      if (error) {
        console.warn('Error fetching profile:', error);
      } else if (data) {
        setProfile({
          firstName: data.first_name || '',
          lastName: data.last_name || '',
          avatarUrl: data.avatar_url || '',
        });
      }
    };

    if (user) {
      fetchProfile();
    }
  }, [user]);

  return { profile };
};