import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Workspace } from '@/components/cronograma/types';
import { showError, showSuccess } from '@/utils/toast';
import { User } from '@supabase/supabase-js';

export const useWorkspaces = (user: User | null) => {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [selectedWorkspace, setSelectedWorkspace] = useState<string>('personal');
  const [isCreateWorkspaceOpen, setIsCreateWorkspaceOpen] = useState(false);

  const fetchWorkspaces = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('workspace_members')
      .select('workspaces(*)')
      .eq('user_id', user.id);
    if (error) {
      showError('Erro ao buscar workspaces.');
    } else if (data) {
      const fetchedWorkspaces = data.map(item => item.workspaces).filter(Boolean) as unknown as Workspace[];
      setWorkspaces(fetchedWorkspaces);
    }
  }, [user]);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  const createWorkspace = async (name: string): Promise<string | null> => {
    if (!user) {
      showError("Você precisa estar logado para criar um workspace.");
      return null;
    }
  
    const { data: workspaceData, error: workspaceError } = await supabase
      .from('workspaces')
      .insert({ name: name.trim(), owner_id: user.id })
      .select()
      .single();
  
    if (workspaceError || !workspaceData) {
      showError("Erro ao criar o workspace.");
      console.error(workspaceError);
      return null;
    }
  
    const { error: memberError } = await supabase
      .from('workspace_members')
      .insert({ workspace_id: workspaceData.id, user_id: user.id, role: 'owner' });
  
    if (memberError) {
      showError("Erro ao adicionar você ao workspace.");
      console.error(memberError);
      // Consider rolling back workspace creation if member insertion fails
      return null;
    }
  
    showSuccess(`Workspace "${workspaceData.name}" criado com sucesso!`);
    
    await fetchWorkspaces();
    setIsCreateWorkspaceOpen(false);
    
    return workspaceData.id;
  };

  return {
    workspaces,
    selectedWorkspace,
    setSelectedWorkspace,
    isCreateWorkspaceOpen,
    setIsCreateWorkspaceOpen,
    createWorkspace,
  };
};