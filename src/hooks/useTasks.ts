import { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Tarefa, Filtro } from '@/components/cronograma/types';
import { showError, showSuccess } from '@/utils/toast';
import { User } from '@supabase/supabase-js';
import { DateRange } from 'react-day-picker';
import { format, eachDayOfInterval } from 'date-fns';

export const useTasks = (user: User | null, selectedWorkspace: string) => {
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [tarefaEmEdicao, setTarefaEmEdicao] = useState<Tarefa | null>(null);
  const [novaTarefa, setNovaTarefa] = useState({
    titulo: '',
    descricao: '',
    data: new Date().toISOString().split('T')[0],
    hora: '09:00',
    prioridade: 'media' as 'alta' | 'media' | 'baixa',
    categoria: 'Trabalho',
    recorrente: false,
    goal_id: null as string | null,
  });
  const [filtro, setFiltro] = useState<Filtro>({
    status: 'todas',
    prioridade: 'todas',
    categoria: 'todas',
    busca: ''
  });
  const [viewMode, setViewMode] = useState<'all' | 'day' | 'range'>('all');
  const [singleDate, setSingleDate] = useState(new Date());
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: new Date(new Date().setDate(new Date().getDate() - 7)),
    to: new Date(),
  });

  const fetchTarefas = useCallback(async () => {
    if (!user) return;
    let query = supabase.from('tarefas').select('*');
    
    if (selectedWorkspace === 'personal') {
      query = query.is('workspace_id', null).eq('user_id', user.id);
    } else {
      query = query.eq('workspace_id', selectedWorkspace);
    }
    const { data, error } = await query.order('data').order('hora');
    if (error) {
      showError('Erro ao buscar tarefas.');
    } else {
      const mappedTarefas = data.map(t => ({ ...t, tempoGasto: t.tempo_gasto || {}, timerInicio: null }));
      setTarefas(mappedTarefas);
    }
  }, [user, selectedWorkspace]);

  useEffect(() => {
    fetchTarefas();
  }, [fetchTarefas]);

  const adicionarTarefa = async () => {
    if (!user) return;
    if (!novaTarefa.titulo.trim()) { showError('Por favor, insira um título para a tarefa'); return; }
    const tarefaToInsert = {
      user_id: user.id,
      titulo: novaTarefa.titulo,
      descricao: novaTarefa.descricao,
      data: novaTarefa.recorrente ? null : novaTarefa.data,
      hora: novaTarefa.hora,
      prioridade: novaTarefa.prioridade,
      categoria: novaTarefa.categoria,
      recorrente: novaTarefa.recorrente,
      conclusoes: [],
      tempo_gasto: {},
      workspace_id: selectedWorkspace === 'personal' ? null : selectedWorkspace,
      goal_id: novaTarefa.goal_id,
    };
    const { data, error } = await supabase.from('tarefas').insert(tarefaToInsert).select().single();
    if (error) showError('Erro ao adicionar tarefa.');
    else {
      const newTarefaState = { ...data, tempoGasto: data.tempo_gasto || {}, timerInicio: null };
      setTarefas(prev => [...prev, newTarefaState]);
      setNovaTarefa({ titulo: '', descricao: '', data: new Date().toISOString().split('T')[0], hora: '09:00', prioridade: 'media', categoria: 'Trabalho', recorrente: false, goal_id: null });
      showSuccess('Tarefa adicionada com sucesso!');
    }
  };

  const salvarEdicao = async () => {
    if (!tarefaEmEdicao) return;
    const { id, titulo, descricao, data, hora, prioridade, categoria, recorrente, goal_id } = tarefaEmEdicao;
    const { error } = await supabase.from('tarefas').update({ titulo, descricao, data: recorrente ? null : data, hora, prioridade, categoria, recorrente, goal_id }).eq('id', id);
    if (error) showError('Erro ao atualizar tarefa.');
    else {
      setTarefas(tarefas.map(t => t.id === id ? tarefaEmEdicao : t));
      setTarefaEmEdicao(null);
      showSuccess('Tarefa atualizada com sucesso!');
    }
  };

  const toggleConclusao = async (id: string, data: string) => {
    const tarefa = tarefas.find(t => t.id === id);
    if (!tarefa) return;
    const newConclusoes = tarefa.conclusoes.includes(data) ? tarefa.conclusoes.filter(d => d !== data) : [...tarefa.conclusoes, data];
    const { error } = await supabase.from('tarefas').update({ conclusoes: newConclusoes }).eq('id', id);
    if (error) showError('Erro ao atualizar status da tarefa.');
    else setTarefas(tarefas.map(t => t.id === id ? { ...t, conclusoes: newConclusoes } : t));
  };

  const removerTarefa = async (id: string) => {
    const { error } = await supabase.from('tarefas').delete().eq('id', id);
    if (error) showError('Erro ao remover tarefa.');
    else {
      setTarefas(tarefas.filter(tarefa => tarefa.id !== id));
      showSuccess('Tarefa removida!');
    }
  };

  const tarefasPorData = useMemo(() => {
    const tarefasFiltradas = tarefas.filter(tarefa => {
        const correspondePrioridade = filtro.prioridade === 'todas' || tarefa.prioridade === filtro.prioridade;
        const correspondeCategoria = filtro.categoria === 'todas' || tarefa.categoria === filtro.categoria;
        const correspondeBusca = filtro.busca === '' || tarefa.titulo.toLowerCase().includes(filtro.busca.toLowerCase()) || (tarefa.descricao && tarefa.descricao.toLowerCase().includes(filtro.busca.toLowerCase()));
        return correspondePrioridade && correspondeCategoria && correspondeBusca;
      });
      const acc: Record<string, Tarefa[]> = {};
      const datas: string[] = [];
      if (viewMode === 'day') datas.push(format(singleDate, 'yyyy-MM-dd'));
      else if (viewMode === 'range' && dateRange?.from && dateRange?.to) {
        eachDayOfInterval({ start: dateRange.from, end: dateRange.to }).forEach(d => {
          datas.push(format(d, 'yyyy-MM-dd'));
        });
      } else if (viewMode === 'all') {
        tarefasFiltradas.forEach(t => { if (!t.recorrente && t.data && !datas.includes(t.data)) datas.push(t.data); });
        if (datas.length === 0) datas.push(format(new Date(), 'yyyy-MM-dd'));
      }
      const tarefasRecorrentes = tarefasFiltradas.filter(t => t.recorrente);
      datas.sort().forEach(data => {
        const tarefasDoDia = tarefasFiltradas.filter(t => !t.recorrente && t.data === data);
        const todasAsTarefas = [...tarefasRecorrentes, ...tarefasDoDia];
        const tarefasFiltradasPorStatus = todasAsTarefas.filter(tarefa => {
          const isConcluida = tarefa.conclusoes.includes(data);
          return filtro.status === 'todas' || (filtro.status === 'concluidas' && isConcluida) || (filtro.status === 'pendentes' && !isConcluida);
        });
        if (tarefasFiltradasPorStatus.length > 0) acc[data] = tarefasFiltradasPorStatus;
      });
      return acc;
  }, [tarefas, filtro, viewMode, singleDate, dateRange]);

  return {
    tarefas,
    setTarefas,
    novaTarefa,
    setNovaTarefa,
    tarefaEmEdicao,
    setTarefaEmEdicao,
    filtro,
    setFiltro,
    viewMode,
    setViewMode,
    singleDate,
    setSingleDate,
    dateRange,
    setDateRange,
    adicionarTarefa,
    salvarEdicao,
    toggleConclusao,
    removerTarefa,
    tarefasPorData,
  };
};