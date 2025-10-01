import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Goal } from '@/components/cronograma/types';
import { showError } from '@/utils/toast';
import { User } from '@supabase/supabase-js';

export const useGoals = (user: User | null) => {
  const [goals, setGoals] = useState<Goal[]>([]);

  const fetchGoals = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('goals')
      .select('*')
      .eq('status', 'in_progress')
      .is('workspace_id', null)
      .eq('user_id', user.id);

    if (error) {
      showError('Erro ao buscar metas.');
    } else {
      setGoals(data || []);
    }
  }, [user]);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  return { goals };
};