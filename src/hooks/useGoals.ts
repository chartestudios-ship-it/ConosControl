import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Goal } from '@/components/cronograma/types';
import { showError } from '@/utils/toast';
import { User } from '@supabase/supabase-js';

export const useGoals = (user: User | null, selectedWorkspace: string) => {
  const [goals, setGoals] = useState<Goal[]>([]);

  const fetchGoals = useCallback(async () => {
    if (!user) return;
    let query = supabase.from('goals').select('*').eq('status', 'in_progress');
    if (selectedWorkspace === 'personal') {
      query = query.is('workspace_id', null).eq('user_id', user.id);
    } else {
      query = query.eq('workspace_id', selectedWorkspace);
    }
    const { data, error } = await query;
    if (error) {
      showError('Erro ao buscar metas.');
    } else {
      setGoals(data || []);
    }
  }, [user, selectedWorkspace]);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  return { goals };
};