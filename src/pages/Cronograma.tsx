"use client";

import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import { format } from 'date-fns';
import { DateRange } from 'react-day-picker';
import { Calendar, ChevronLeft, ChevronRight, Loader2, BarChart3, StickyNote, Target, Repeat } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { showSuccess, showError } from '@/utils/toast';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { AiAssistant } from '@/components/AiAssistant';

import { Tarefa, Anotacao, Relatorio, Profile, Workspace, Filtro, Goal } from '@/components/cronograma/types';
import { Header } from '@/components/cronograma/Header';
import { TaskFilters } from '@/components/cronograma/TaskFilters';
import { NewTaskForm } from '@/components/cronograma/NewTaskForm';
import { TaskList } from '@/components/cronograma/TaskList';
import { NoteForm } from '@/components/cronograma/NoteForm';
import { NoteList } from '@/components/cronograma/NoteList';
import { ReportDashboard } from '@/components/cronograma/ReportDashboard';
import { EditTaskDialog } from '@/components/cronograma/EditTaskDialog';
import { CreateWorkspaceDialog } from '@/components/cronograma/CreateWorkspaceDialog';
import { GoalsTab } from '@/components/cronograma/GoalsTab';
import { HabitsTab } from '@/components/cronograma/HabitsTab';

const Cronograma = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // States
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [anotacoes, setAnotacoes] = useState<Anotacao[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [selectedWorkspace, setSelectedWorkspace] = useState<string>('personal');
  const [loading, setLoading] = useState(true);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isCreateWorkspaceOpen, setIsCreateWorkspaceOpen] = useState(false);
  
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
  
  const [novaAnotacao, setNovaAnotacao] = useState({
    titulo: '',
    conteudo: '',
    categoria: 'Geral',
    link: '',
  });
  const [arquivosAnexo, setArquivosAnexo] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  
  const [filtro, setFiltro] = useState<Filtro>({
    status: 'todas',
    prioridade: 'todas',
    categoria: 'todas',
    busca: ''
  });
  
  const [editandoAnotacao, setEditandoAnotacao] = useState<string | null>(null);
  const [conteudoEditando, setConteudoEditando] = useState('');
  const [tarefaEmEdicao, setTarefaEmEdicao] = useState<Tarefa | null>(null);
  
  const [categorias] = useState(['Trabalho', 'Estudo', 'Pessoal', 'Saúde', 'Lazer']);
  const [categoriasAnotacoes] = useState(['Geral', 'Ideias', 'Reuniões', 'Projetos', 'Metas']);

  const [viewMode, setViewMode] = useState<'all' | 'day' | 'range'>('all');
  const [singleDate, setSingleDate] = useState(new Date());
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: new Date(new Date().setDate(new Date().getDate() - 7)),
    to: new Date(),
  });

  const [reportPeriod, setReportPeriod] = useState('7');
  const [customReportDateRange, setCustomReportDateRange] = useState<DateRange | undefined>({
    from: new Date(new Date().setDate(new Date().getDate() - 6)),
    to: new Date(),
  });

  const [relatorio, setRelatorio] = useState<Relatorio | null>(null);
  const [activeTimer, setActiveTimer] = useState<{ taskId: string; date: string } | null>(null);
  const [tick, setTick] = useState(0);

  // Data Fetching
  const fetchWorkspaces = async () => {
    if (!user) return;
    const { data, error } = await supabase.from('workspace_members').select('workspaces(*)').eq('user_id', user.id);
    if (error) {
      showError('Erro ao buscar workspaces.');
    } else if (data) {
      const fetchedWorkspaces = data.map(item => item.workspaces).filter(Boolean) as unknown as Workspace[];
      setWorkspaces(fetchedWorkspaces);
    }
  };

  const fetchGoals = async () => {
    if (!user) return;
    let query = supabase.from('goals').select('*').eq('status', 'in_progress');
    if (selectedWorkspace === 'personal') {
      query = query.is('workspace_id', null).eq('user_id', user.id);
    } else {
      query = query.eq('workspace_id', selectedWorkspace);
    }
    const { data, error } = await query;
    if (error) showError('Erro ao buscar metas.');
    else setGoals(data || []);
  };

  const fetchTarefas = async () => {
    if (!user) return;
    let query = supabase.from('tarefas').select('*');
    
    if (selectedWorkspace === 'personal') {
      query = query.is('workspace_id', null).eq('user_id', user.id);
    } else {
      query = query.eq('workspace_id', selectedWorkspace);
    }
    const { data, error } = await query;
    if (error) {
      showError('Erro ao buscar tarefas.');
    } else {
      const mappedTarefas = data.map(t => ({ ...t, tempoGasto: t.tempo_gasto || {}, timerInicio: null }));
      setTarefas(mappedTarefas);
    }
  };

  const fetchAnotacoes = async () => {
    if (!user) return;
    let query = supabase.from('anotacoes').select('*').order('data', { ascending: false });
    if (selectedWorkspace === 'personal') {
      query = query.is('workspace_id', null).eq('user_id', user.id);
    } else {
      query = query.eq('workspace_id', selectedWorkspace);
    }
    const { data, error } = await query;
    if (error) {
      showError('Erro ao buscar anotações.');
    } else {
      setAnotacoes(data);
    }
  };

  const fetchProfile = async () => {
    if (!user) return;
    const { data, error } = await supabase.from('profiles').select('first_name, last_name, avatar_url').eq('id', user.id).single();
    if (error) console.warn('Error fetching profile:', error);
    else if (data) setProfile({ firstName: data.first_name || '', lastName: data.last_name || '', avatarUrl: data.avatar_url || '' });
  };

  useEffect(() => {
    if (user) {
      setLoading(true);
      Promise.all([fetchWorkspaces(), fetchProfile()]).finally(() => setLoading(false));
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchTarefas();
      fetchAnotacoes();
      fetchGoals();
    }
  }, [user, selectedWorkspace]);

  const handleCreateWorkspace = async (name: string) => {
    if (!user) {
      showError("Você precisa estar logado para criar um workspace.");
      return;
    }
  
    const { data: workspaceData, error: workspaceError } = await supabase
      .from('workspaces')
      .insert({ name: name.trim(), owner_id: user.id })
      .select()
      .single();
  
    if (workspaceError || !workspaceData) {
      showError("Erro ao criar o workspace.");
      console.error(workspaceError);
      return;
    }
  
    const { error: memberError } = await supabase
      .from('workspace_members')
      .insert({ workspace_id: workspaceData.id, user_id: user.id, role: 'owner' });
  
    if (memberError) {
      showError("Erro ao adicionar você ao workspace.");
      console.error(memberError);
      return;
    }
  
    showSuccess(`Workspace "${workspaceData.name}" criado com sucesso!`);
    
    await fetchWorkspaces();
    setSelectedWorkspace(workspaceData.id);
  
    setIsCreateWorkspaceOpen(false);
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
    if (error) { showError('IA não conseguiu criar a tarefa.'); throw error; }
    else {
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
    if (error) { showError('IA não conseguiu criar a anotação.'); throw error; }
    else {
      setAnotacoes(prev => [data, ...prev]);
      showSuccess('Anotação criada pela IA!');
    }
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (!error) navigate('/login');
    else showError('Erro ao sair. Tente novamente.');
  };

  useEffect(() => {
    if (activeTimer) {
      const interval = setInterval(() => setTick(prev => prev + 1), 1000);
      return () => clearInterval(interval);
    }
  }, [activeTimer]);

  const handlePrevDay = () => setSingleDate(d => { const n = new Date(d); n.setDate(n.getDate() - 1); return n; });
  const handleNextDay = () => setSingleDate(d => { const n = new Date(d); n.setDate(n.getDate() + 1); return n; });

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
      setTarefas([...tarefas, newTarefaState]);
      setNovaTarefa({ titulo: '', descricao: '', data: new Date().toISOString().split('T')[0], hora: '09:00', prioridade: 'media', categoria: 'Trabalho', recorrente: false, goal_id: null });
      showSuccess('Tarefa adicionada com sucesso!');
    }
  };

  const handleAiSuggestion = async () => {
    if (!novaTarefa.titulo.trim()) { showError('Por favor, insira um título para a tarefa antes de pedir uma sugestão.'); return; }
    setIsAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-suggestion', { body: { prompt: novaTarefa.titulo } });
      if (error) throw error;
      const newDescription = novaTarefa.descricao ? `${novaTarefa.descricao}\n\nSugestão da IA:\n${data.suggestion}` : `Sugestão da IA:\n${data.suggestion}`;
      setNovaTarefa(prev => ({ ...prev, descricao: newDescription }));
      showSuccess('Sugestão gerada pela IA!');
    } catch (error: any) { showError(`Erro ao gerar sugestão: ${error.message}`); }
    finally { setIsAiLoading(false); }
  };

  const handleSalvarEdicao = async () => {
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

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) setArquivosAnexo(Array.from(event.target.files));
  };

  const adicionarAnotacao = async () => {
    if (!user) return;
    if (!novaAnotacao.titulo.trim()) { showError('Por favor, insira um título para a anotação'); return; }
    setIsUploading(true);
    try {
      const anexos: any[] = [];
      if (novaAnotacao.link.trim()) anexos.push({ type: 'link', url: novaAnotacao.link.trim(), name: novaAnotacao.link.trim() });
      for (const file of arquivosAnexo) {
        const fileExt = file.name.split('.').pop();
        const filePath = `${user.id}/${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from('anotacoes-anexos').upload(filePath, file);
        if (uploadError) throw new Error(`Erro ao enviar o arquivo ${file.name}: ${uploadError.message}`);
        const { data: { publicUrl } } = supabase.storage.from('anotacoes-anexos').getPublicUrl(filePath);
        let type: any['type'] = 'file';
        if (file.type.startsWith('image/')) type = 'image';
        if (file.type.startsWith('video/')) type = 'video';
        anexos.push({ type, url: publicUrl, name: file.name });
      }
      const anotacaoToInsert = {
        user_id: user.id,
        titulo: novaAnotacao.titulo,
        conteudo: novaAnotacao.conteudo,
        categoria: novaAnotacao.categoria,
        data: new Date().toISOString(),
        anexos: anexos.length > 0 ? anexos : null,
        workspace_id: selectedWorkspace === 'personal' ? null : selectedWorkspace,
      };
      const { data, error } = await supabase.from('anotacoes').insert(anotacaoToInsert).select().single();
      if (error) throw new Error(`Erro ao salvar anotação: ${error.message}`);
      setAnotacoes([data, ...anotacoes]);
      setNovaAnotacao({ titulo: '', conteudo: '', categoria: 'Geral', link: '' });
      setArquivosAnexo([]);
      showSuccess('Anotação adicionada com sucesso!');
    } catch (error: any) { showError(error.message); }
    finally { setIsUploading(false); }
  };

  const iniciarEdicaoAnotacao = (id: string, conteudo: string) => { setEditandoAnotacao(id); setConteudoEditando(conteudo); };
  const salvarEdicaoAnotacao = async (id: string) => {
    const { error } = await supabase.from('anotacoes').update({ conteudo: conteudoEditando }).eq('id', id);
    if (error) showError('Erro ao atualizar anotação.');
    else {
      setAnotacoes(anotacoes.map(a => a.id === id ? { ...a, conteudo: conteudoEditando } : a));
      setEditandoAnotacao(null);
      setConteudoEditando('');
      showSuccess('Anotação atualizada!');
    }
  };
  const cancelarEdicaoAnotacao = () => { setEditandoAnotacao(null); setConteudoEditando(''); };
  const removerAnotacao = async (id: string) => {
    const anotacaoParaRemover = anotacoes.find(a => a.id === id);
    if (!anotacaoParaRemover) return;
    if (anotacaoParaRemover.anexos) {
      const filePaths = anotacaoParaRemover.anexos.filter(anexo => anexo.type !== 'link').map(anexo => { const urlParts = anexo.url.split('/'); return urlParts.slice(urlParts.length - 2).join('/'); });
      if (filePaths.length > 0) {
        const { error: storageError } = await supabase.storage.from('anotacoes-anexos').remove(filePaths);
        if (storageError) showError(`Erro ao remover anexos: ${storageError.message}`);
      }
    }
    const { error } = await supabase.from('anotacoes').delete().eq('id', id);
    if (error) showError('Erro ao remover anotação.');
    else {
      setAnotacoes(anotacoes.filter(a => a.id !== id));
      showSuccess('Anotação removida!');
    }
  };

  const handleTimerToggle = async (taskId: string, date: string) => {
    if (activeTimer) {
      const prevTask = tarefas.find(t => t.id === activeTimer.taskId);
      if (prevTask && prevTask.timerInicio) {
        const elapsed = Math.floor((Date.now() - prevTask.timerInicio) / 1000);
        const newTempoGasto = { ...prevTask.tempoGasto };
        newTempoGasto[activeTimer.date] = (newTempoGasto[activeTimer.date] || 0) + elapsed;
        await supabase.from('tarefas').update({ tempo_gasto: newTempoGasto }).eq('id', prevTask.id);
      }
    }
    setTarefas(currentTarefas => {
      let newTarefas = [...currentTarefas];
      if (activeTimer) {
        const prevTaskIndex = newTarefas.findIndex(t => t.id === activeTimer.taskId);
        if (prevTaskIndex !== -1 && newTarefas[prevTaskIndex].timerInicio) {
          const prevTask = newTarefas[prevTaskIndex];
          const elapsed = Math.floor((Date.now() - prevTask.timerInicio) / 1000);
          const newTempoGasto = { ...prevTask.tempoGasto };
          newTempoGasto[activeTimer.date] = (newTempoGasto[activeTimer.date] || 0) + elapsed;
          newTarefas[prevTaskIndex] = { ...prevTask, tempoGasto: newTempoGasto, timerInicio: null };
        }
      }
      if (activeTimer && activeTimer.taskId === taskId) { setActiveTimer(null); return newTarefas; }
      const targetTaskIndex = newTarefas.findIndex(t => t.id === taskId);
      if (targetTaskIndex !== -1) {
        newTarefas[targetTaskIndex] = { ...newTarefas[targetTaskIndex], timerInicio: Date.now() };
        setActiveTimer({ taskId, date });
      }
      return newTarefas;
    });
  };

  const tarefasPorData = React.useMemo(() => {
    const tarefasFiltradas = tarefas.filter(tarefa => {
      const correspondePrioridade = filtro.prioridade === 'todas' || tarefa.prioridade === filtro.prioridade;
      const correspondeCategoria = filtro.categoria === 'todas' || tarefa.categoria === filtro.categoria;
      const correspondeBusca = filtro.busca === '' || tarefa.titulo.toLowerCase().includes(filtro.busca.toLowerCase()) || tarefa.descricao.toLowerCase().includes(filtro.busca.toLowerCase());
      return correspondePrioridade && correspondeCategoria && correspondeBusca;
    });
    const acc: Record<string, Tarefa[]> = {};
    const datas: string[] = [];
    if (viewMode === 'day') datas.push(format(singleDate, 'yyyy-MM-dd'));
    else if (viewMode === 'range' && dateRange?.from && dateRange?.to) {
      let current = new Date(dateRange.from);
      while (current <= dateRange.to) { datas.push(format(current, 'yyyy-MM-dd')); current.setDate(current.getDate() + 1); }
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

  const datasOrdenadas = Object.keys(tarefasPorData).sort();
  const totalTarefasEncontradas = datasOrdenadas.reduce((sum, data) => sum + tarefasPorData[data].length, 0);

  const calcularRelatorio = (range: DateRange | undefined, currentReportPeriod: string): Relatorio => {
    if (!range || !range.from || !range.to) return { periodo: 'Nenhum período', totalTarefas: 0, tarefasConcluidas: 0, tarefasPendentes: 0, taxaConclusao: 0, tempoTotal: 0, categorias: {} };
    const inicioPeriodo = new Date(range.from); inicioPeriodo.setHours(0, 0, 0, 0);
    const fimPeriodo = new Date(range.to); fimPeriodo.setHours(23, 59, 59, 999);
    let totalTarefas = 0, tarefasConcluidas = 0, tempoTotalSegundos = 0;
    const categorias: Record<string, number> = {};
    const tarefasRecorrentes = tarefas.filter(t => t.recorrente);
    const tarefasNormais = tarefas.filter(t => !t.recorrente);
    for (let d = new Date(inicioPeriodo); d <= fimPeriodo; d.setDate(d.getDate() + 1)) {
      const dataAtualStr = format(d, 'yyyy-MM-dd');
      const tarefasNormaisDoDia = tarefasNormais.filter(t => t.data === dataAtualStr);
      const tarefasDoDia = [...tarefasNormaisDoDia, ...tarefasRecorrentes];
      tarefasDoDia.forEach(t => {
        totalTarefas++;
        if (t.conclusoes.includes(dataAtualStr)) tarefasConcluidas++;
        if (t.tempoGasto && t.tempoGasto[dataAtualStr]) tempoTotalSegundos += t.tempoGasto[dataAtualStr];
        if (!categorias[t.categoria]) categorias[t.categoria] = 0;
        categorias[t.categoria]++;
      });
    }
    let periodoStr: string;
    if (currentReportPeriod === 'custom') periodoStr = `${format(inicioPeriodo, 'dd/MM/yy')} - ${format(fimPeriodo, 'dd/MM/yy')}`;
    else if (currentReportPeriod === '1') periodoStr = 'Hoje';
    else periodoStr = `Últimos ${currentReportPeriod} dias`;
    return { periodo: periodoStr, totalTarefas, tarefasConcluidas, tarefasPendentes: totalTarefas - tarefasConcluidas, taxaConclusao: totalTarefas > 0 ? Math.round((tarefasConcluidas / totalTarefas) * 100) : 0, tempoTotal: Math.floor(tempoTotalSegundos / 60), categorias };
  };

  useEffect(() => {
    let range: DateRange | undefined;
    const hoje = new Date();
    if (reportPeriod === 'custom') range = customReportDateRange;
    else { const dias = parseInt(reportPeriod); range = { from: new Date(new Date().setDate(hoje.getDate() - (dias - 1))), to: hoje }; }
    setRelatorio(calcularRelatorio(range, reportPeriod));
  }, [reportPeriod, customReportDateRange, tarefas]);

  const formatarTempo = (minutos: number) => { const h = Math.floor(minutos / 60), m = minutos % 60; return h > 0 ? `${h}h ${m}min` : `${m}min`; };
  const formatarSegundos = (s: number) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60; const p = (n: number) => n.toString().padStart(2, '0'); return h > 0 ? `${p(h)}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`; };

  const handleDownloadPDF = () => {
    if (!relatorio) { showError("Nenhum relatório para baixar. Selecione um período primeiro."); return; }
    const doc = new jsPDF();
    const hoje = format(new Date(), 'dd/MM/yyyy');
    doc.setFontSize(22); doc.text("Relatório de Desempenho - Cronos Control", 105, 20, { align: 'center' });
    doc.setFontSize(12); doc.text(`Gerado em: ${hoje}`, 105, 28, { align: 'center' });
    doc.text(`Período: ${relatorio.periodo}`, 105, 36, { align: 'center' });
    doc.setFontSize(16); doc.text("Resumo Geral", 20, 50); doc.line(20, 52, 190, 52);
    doc.setFontSize(12);
    doc.text(`Total de Tarefas: ${relatorio.totalTarefas}`, 20, 60);
    doc.text(`Tarefas Concluídas: ${relatorio.tarefasConcluidas}`, 20, 68);
    doc.text(`Tarefas Pendentes: ${relatorio.tarefasPendentes}`, 20, 76);
    doc.text(`Taxa de Conclusão: ${relatorio.taxaConclusao}%`, 20, 84);
    doc.text(`Tempo Total Focado: ${formatarTempo(relatorio.tempoTotal)}`, 20, 92);
    doc.setFontSize(16); doc.text("Foco por Categoria", 20, 110); doc.line(20, 112, 190, 112);
    let y = 120;
    if (Object.keys(relatorio.categorias).length > 0) {
      Object.entries(relatorio.categorias).forEach(([categoria, count]) => {
        if (y > 280) { doc.addPage(); y = 20; }
        doc.setFontSize(12); doc.text(`${categoria}: ${count} tarefa${count > 1 ? 's' : ''}`, 20, y); y += 8;
      });
    } else doc.text("Nenhuma tarefa registrada nas categorias para este período.", 20, y);
    doc.save(`Relatorio_Cronos_Control_${hoje}.pdf`);
    showSuccess("Relatório PDF baixado com sucesso!");
  };

  if (loading) {
    return (<div className="min-h-screen flex items-center justify-center bg-gray-50"><Loader2 className="w-12 h-12 text-blue-600 animate-spin" /></div>);
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <Header
          profile={profile}
          user={user}
          workspaces={workspaces}
          selectedWorkspace={selectedWorkspace}
          onWorkspaceChange={setSelectedWorkspace}
          onLogout={handleLogout}
          onOpenCreateWorkspace={() => setIsCreateWorkspaceOpen(true)}
        />

        <Tabs defaultValue="cronograma" className="w-full">
          <TabsList className="grid w-full grid-cols-5 mb-6">
            <TabsTrigger value="cronograma" className="flex items-center gap-2"><Calendar className="w-4 h-4" />Cronograma</TabsTrigger>
            <TabsTrigger value="metas" className="flex items-center gap-2"><Target className="w-4 h-4" />Metas</TabsTrigger>
            <TabsTrigger value="habitos" className="flex items-center gap-2"><Repeat className="w-4 h-4" />Hábitos</TabsTrigger>
            <TabsTrigger value="anotacoes" className="flex items-center gap-2"><StickyNote className="w-4 h-4" />Anotações</TabsTrigger>
            <TabsTrigger value="relatorios" className="flex items-center gap-2"><BarChart3 className="w-4 h-4" />Relatórios</TabsTrigger>
          </TabsList>

          <TabsContent value="cronograma">
            <div className="text-center mb-6 md:mb-8">
              <div className="flex items-center justify-center space-x-2 h-10">
                {viewMode === 'day' && <Button variant="ghost" size="icon" onClick={handlePrevDay}><ChevronLeft className="w-5 h-5" /></Button>}
                <div className="flex items-center space-x-2">
                  <Calendar className="w-6 h-6 text-blue-600" />
                  <span className="text-lg font-semibold">
                    {viewMode === 'all' && 'Todas as Tarefas'}
                    {viewMode === 'day' && singleDate.toLocaleDateString('pt-BR')}
                    {viewMode === 'range' && dateRange?.from && dateRange?.to && `${format(dateRange.from, 'dd/MM/yy')} - ${format(dateRange.to, 'dd/MM/yy')}`}
                    {viewMode === 'range' && (!dateRange?.from || !dateRange?.to) && 'Selecione um período'}
                  </span>
                </div>
                {viewMode === 'day' && <Button variant="ghost" size="icon" onClick={handleNextDay}><ChevronRight className="w-5 h-5" /></Button>}
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1 space-y-6">
                <TaskFilters
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  dateRange={dateRange}
                  onDateRangeChange={setDateRange}
                  filtro={filtro}
                  onFiltroChange={setFiltro}
                  categorias={categorias}
                />
                <NewTaskForm
                  novaTarefa={novaTarefa}
                  onNovaTarefaChange={setNovaTarefa}
                  onAddTask={adicionarTarefa}
                  onAiSuggestion={handleAiSuggestion}
                  isAiLoading={isAiLoading}
                  categorias={categorias}
                  goals={goals}
                />
              </div>
              <div className="lg:col-span-2">
                <TaskList
                  tarefasPorData={tarefasPorData}
                  datasOrdenadas={datasOrdenadas}
                  totalTarefasEncontradas={totalTarefasEncontradas}
                  onToggleConclusao={toggleConclusao}
                  onRemoveTarefa={removerTarefa}
                  onEditTarefa={setTarefaEmEdicao}
                  onTimerToggle={handleTimerToggle}
                  activeTimer={activeTimer}
                  formatarSegundos={formatarSegundos}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="metas">
            <GoalsTab selectedWorkspace={selectedWorkspace} />
          </TabsContent>

          <TabsContent value="habitos">
            <HabitsTab selectedWorkspace={selectedWorkspace} />
          </TabsContent>

          <TabsContent value="anotacoes">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1">
                <NoteForm
                  novaAnotacao={novaAnotacao}
                  onNovaAnotacaoChange={setNovaAnotacao}
                  onFileSelect={handleFileSelect}
                  arquivosAnexo={arquivosAnexo}
                  categoriasAnotacoes={categoriasAnotacoes}
                  onAddAnotacao={adicionarAnotacao}
                  isUploading={isUploading}
                />
              </div>
              <div className="lg:col-span-2">
                <NoteList
                  anotacoes={anotacoes}
                  onEditAnotacao={iniciarEdicaoAnotacao}
                  onSaveAnotacao={salvarEdicaoAnotacao}
                  onCancelEdit={cancelarEdicaoAnotacao}
                  onRemoveAnotacao={removerAnotacao}
                  editandoAnotacao={editandoAnotacao}
                  conteudoEditando={conteudoEditando}
                  onConteudoEditandoChange={setConteudoEditando}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="relatorios">
            <ReportDashboard
              reportPeriod={reportPeriod}
              onReportPeriodChange={setReportPeriod}
              customReportDateRange={customReportDateRange}
              onCustomReportDateRangeChange={setCustomReportDateRange}
              relatorio={relatorio}
              onDownloadPDF={handleDownloadPDF}
              formatarTempo={formatarTempo}
            />
          </TabsContent>
        </Tabs>

        <EditTaskDialog
          tarefaEmEdicao={tarefaEmEdicao}
          onTarefaEmEdicaoChange={setTarefaEmEdicao}
          onSalvarEdicao={handleSalvarEdicao}
          categorias={categorias}
          goals={goals}
        />

        <CreateWorkspaceDialog
          isOpen={isCreateWorkspaceOpen}
          onOpenChange={setIsCreateWorkspaceOpen}
          onCreateWorkspace={handleCreateWorkspace}
        />
      </div>
      <AiAssistant
        userProfile={profile}
        tasks={tarefas}
        notes={anotacoes}
        onTaskCreate={handleCreateTaskFromAI}
        onNoteCreate={handleCreateNoteFromAI}
      />
    </div>
  );
};

export default Cronograma;