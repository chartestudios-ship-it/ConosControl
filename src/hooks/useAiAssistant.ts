import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { showError, showSuccess } from '@/utils/toast';
import { User } from '@supabase/supabase-js';
import { Tarefa, Anotacao } from '@/components/cronograma/types';

interface AiAssistantProps {
  user: User | null;
  selectedWorkspace: string;
  setTarefas: React.Dispatch<React.SetStateAction<Tarefa[]>>;
  setAnotacoes: React.Dispatch<React.SetStateAction<Anotacao[]>>;
  novaTarefa: any;
  setNovaTarefa: React.Dispatch<React.SetStateAction<any>>;
}

export const useAiAssistant = ({
  user,
  selectedWorkspace,
  setTarefas,
  setAnotacoes,
  novaTarefa,
  setNovaTarefa,
}: AiAssistantProps) => {
  const [isAiLoading, setIsAiLoading] = useState(false);

  const handleAiSuggestion = async () => {
    if (!novaTarefa.titulo.trim()) {
      showError('Por favor, insira um título para a tarefa antes de pedir uma sugestão.');
      return;
    }
    setIsAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-suggestion', { body: { prompt: novaTarefa.titulo } });
      if (error) throw error;
      const newDescription = novaTarefa.descricao
        ? `${novaTarefa.descricao}\n\nSugestão da IA:\n${data.suggestion}`
        : `Sugestão da IA:\n${data.suggestion}`;
      setNovaTarefa(prev => ({ ...prev, descricao: newDescription }));
      showSuccess('Sugestão gerada pela IA!');
    } catch (error: any) {
      showError(`Erro ao gerar sugestão: ${error.message}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleCreateTaskFromAI = async (payload: any) => {
    if (!user) return;
    const tarefaToInsert = {
      user_id: user.id,
      titulo: payload.titulo || 'Nova Tarefa',
      descricao: payload.descricao || '',
      data: payload.data || new Date().toISOString().split('T')[0],
      hora: payload.hora || '09:00',
      prioridade: payload.prioridade || 'media',
      categoria: payload.categoria || 'Pessoal',
      recorrente: payload.recorrente || false,
      conclusoes: [],
      tempo_gasto: {},
      workspace_id: selectedWorkspace === 'personal' ? null : selectedWorkspace,
    };
    const { data, error } = await supabase.from('tarefas').insert(tarefaToInsert).select().single();
    if (error) {
      showError('IA não conseguiu criar a tarefa.');
      throw error;
    } else {
      const newTarefaState = { ...data, tempoGasto: data.tempo_gasto || {}, timerInicio: null };
      setTarefas(prev => [...prev, newTarefaState]);
      showSuccess('Tarefa criada pela IA!');
    }
  };

  const handleCreateNoteFromAI = async (payload: any) => {
    if (!user) return;
    const anotacaoToInsert = {
      user_id: user.id,
      titulo: payload.titulo || 'Nova Anotação',
      conteudo: payload.conteudo || '',
      categoria: payload.categoria || 'Geral',
      data: new Date().toISOString(),
      anexos: null,
      workspace_id: selectedWorkspace === 'personal' ? null : selectedWorkspace,
    };
    const { data, error } = await supabase.from('anotacoes').insert(anotacaoToInsert).select().single();
    if (error) {
      showError('IA não conseguiu criar a anotação.');
      throw error;
    } else {
      setAnotacoes(prev => [data, ...prev]);
      showSuccess('Anotação criada pela IA!');
    }
  };

  return {
    isAiLoading,
    handleAiSuggestion,
    handleCreateTaskFromAI,
    handleCreateNoteFromAI,
  };
};