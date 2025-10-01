"use client";

import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import { format } from 'date-fns';
import { DateRange } from 'react-day-picker';
import { 
  Calendar, 
  Clock, 
  Plus, 
  CheckSquare, 
  Square, 
  BarChart3, 
  StickyNote, 
  TrendingUp, 
  Target,
  Filter,
  Edit3,
  Save,
  X,
  Trash2,
  Download,
  ChevronLeft,
  ChevronRight,
  Repeat,
  Play,
  Pause,
  LogOut,
  Loader2,
  Sparkles,
  User,
  Paperclip,
  File,
  Link as LinkIcon
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { showSuccess, showError } from '@/utils/toast';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { AiAssistant } from '@/components/AiAssistant';

interface Tarefa {
  id: string;
  titulo: string;
  descricao: string;
  data: string;
  hora: string;
  recorrente: boolean;
  conclusoes: string[];
  prioridade: 'alta' | 'media' | 'baixa';
  categoria: string;
  tempoGasto: Record<string, number>;
  timerInicio: number | null;
}

interface Anexo {
  type: 'link' | 'image' | 'video' | 'file';
  url: string;
  name: string;
}

interface Anotacao {
  id: string;
  titulo: string;
  conteudo: string;
  data: string;
  categoria: string;
  anexos: Anexo[] | null;
}

interface Relatorio {
  periodo: string;
  totalTarefas: number;
  tarefasConcluidas: number;
  tarefasPendentes: number;
  taxaConclusao: number;
  tempoTotal: number;
  categorias: Record<string, number>;
}

interface Profile {
  firstName: string;
  lastName: string;
  avatarUrl: string;
}

const priorities = [
  { value: 'alta' as const, label: 'Alta Prioridade', color: 'bg-red-500' },
  { value: 'media' as const, label: 'Média Prioridade', color: 'bg-yellow-500' },
  { value: 'baixa' as const, label: 'Baixa Prioridade', color: 'bg-green-500' },
];

const priorityConfig = {
  alta: { label: 'Alta', color: 'bg-red-500', badge: 'bg-red-100 text-red-800 border-red-200' },
  media: { label: 'Média', color: 'bg-yellow-500', badge: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  baixa: { label: 'Baixa', color: 'bg-green-500', badge: 'bg-green-100 text-green-800 border-green-200' },
};

const Cronograma = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [anotacoes, setAnotacoes] = useState<Anotacao[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAiLoading, setIsAiLoading] = useState(false);
  
  const [novaTarefa, setNovaTarefa] = useState({
    titulo: '',
    descricao: '',
    data: new Date().toISOString().split('T')[0],
    hora: '09:00',
    prioridade: 'media' as const,
    categoria: 'Trabalho',
    recorrente: false,
  });
  
  const [novaAnotacao, setNovaAnotacao] = useState({
    titulo: '',
    conteudo: '',
    categoria: 'Geral',
    link: '',
  });
  const [arquivosAnexo, setArquivosAnexo] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  
  const [filtro, setFiltro] = useState({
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
  const [isRangePopoverOpen, setRangePopoverOpen] = useState(false);
  const [tempDateRange, setTempDateRange] = useState<DateRange | undefined>(dateRange);

  const [reportPeriod, setReportPeriod] = useState('7');
  const [customReportDateRange, setCustomReportDateRange] = useState<DateRange | undefined>({
    from: new Date(new Date().setDate(new Date().getDate() - 6)),
    to: new Date(),
  });
  const [isReportRangePopoverOpen, setReportRangePopoverOpen] = useState(false);
  const [tempCustomReportDateRange, setTempCustomReportDateRange] = useState<DateRange | undefined>(customReportDateRange);

  const [relatorio, setRelatorio] = useState<Relatorio | null>(null);
  const [activeTimer, setActiveTimer] = useState<{ taskId: string; date: string } | null>(null);
  const [tick, setTick] = useState(0);

  const fetchTarefas = async () => {
    if (!user) return;
    const { data, error } = await supabase.from('tarefas').select('*').eq('user_id', user.id);
    if (error) {
      showError('Erro ao buscar tarefas.');
    } else {
      const mappedTarefas = data.map(t => ({
        ...t,
        tempoGasto: t.tempo_gasto || {},
        timerInicio: null,
      }));
      setTarefas(mappedTarefas);
    }
  };

  const fetchAnotacoes = async () => {
    if (!user) return;
    const { data, error } = await supabase.from('anotacoes').select('*').eq('user_id', user.id).order('data', { ascending: false });
    if (error) {
      showError('Erro ao buscar anotações.');
    } else {
      setAnotacoes(data);
    }
  };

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

  useEffect(() => {
    if (user) {
      Promise.all([fetchTarefas(), fetchAnotacoes(), fetchProfile()]).then(() => {
        setLoading(false);
      });
    }
  }, [user]);

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (!error) {
      navigate('/login');
    } else {
      showError('Erro ao sair. Tente novamente.');
    }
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
    if (!novaTarefa.titulo.trim()) {
      showError('Por favor, insira um título para a tarefa');
      return;
    }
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
    };
    const { data, error } = await supabase.from('tarefas').insert(tarefaToInsert).select().single();
    if (error) {
      showError('Erro ao adicionar tarefa.');
    } else {
      const newTarefaState = { ...data, tempoGasto: data.tempo_gasto || {}, timerInicio: null };
      setTarefas([...tarefas, newTarefaState]);
      setNovaTarefa({ titulo: '', descricao: '', data: new Date().toISOString().split('T')[0], hora: '09:00', prioridade: 'media', categoria: 'Trabalho', recorrente: false });
      showSuccess('Tarefa adicionada com sucesso!');
    }
  };

  const handleAiSuggestion = async () => {
    if (!novaTarefa.titulo.trim()) {
      showError('Por favor, insira um título para a tarefa antes de pedir uma sugestão.');
      return;
    }
    setIsAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-suggestion', {
        body: { prompt: novaTarefa.titulo },
      });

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

  const handleSalvarEdicao = async () => {
    if (!tarefaEmEdicao) return;
    const { id, titulo, descricao, data, hora, prioridade, categoria, recorrente } = tarefaEmEdicao;
    const { error } = await supabase.from('tarefas').update({ titulo, descricao, data: recorrente ? null : data, hora, prioridade, categoria, recorrente }).eq('id', id);
    if (error) {
      showError('Erro ao atualizar tarefa.');
    } else {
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
    if (error) {
      showError('Erro ao atualizar status da tarefa.');
    } else {
      setTarefas(tarefas.map(t => t.id === id ? { ...t, conclusoes: newConclusoes } : t));
    }
  };

  const removerTarefa = async (id: string) => {
    const { error } = await supabase.from('tarefas').delete().eq('id', id);
    if (error) {
      showError('Erro ao remover tarefa.');
    } else {
      setTarefas(tarefas.filter(tarefa => tarefa.id !== id));
      showSuccess('Tarefa removida!');
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      setArquivosAnexo(Array.from(event.target.files));
    }
  };

  const adicionarAnotacao = async () => {
    if (!user) return;
    if (!novaAnotacao.titulo.trim()) {
      showError('Por favor, insira um título para a anotação');
      return;
    }
    setIsUploading(true);

    try {
      const anexos: Anexo[] = [];

      if (novaAnotacao.link.trim()) {
        anexos.push({
          type: 'link',
          url: novaAnotacao.link.trim(),
          name: novaAnotacao.link.trim(),
        });
      }

      for (const file of arquivosAnexo) {
        const fileExt = file.name.split('.').pop();
        const filePath = `${user.id}/${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from('anotacoes-anexos').upload(filePath, file);

        if (uploadError) {
          throw new Error(`Erro ao enviar o arquivo ${file.name}: ${uploadError.message}`);
        }

        const { data: { publicUrl } } = supabase.storage.from('anotacoes-anexos').getPublicUrl(filePath);
        
        let type: Anexo['type'] = 'file';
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
      };

      const { data, error } = await supabase.from('anotacoes').insert(anotacaoToInsert).select().single();
      if (error) {
        throw new Error(`Erro ao salvar anotação: ${error.message}`);
      }

      setAnotacoes([data, ...anotacoes]);
      setNovaAnotacao({ titulo: '', conteudo: '', categoria: 'Geral', link: '' });
      setArquivosAnexo([]);
      showSuccess('Anotação adicionada com sucesso!');
    } catch (error: any) {
      showError(error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const iniciarEdicaoAnotacao = (id: string, conteudo: string) => {
    setEditandoAnotacao(id);
    setConteudoEditando(conteudo);
  };

  const salvarEdicaoAnotacao = async (id: string) => {
    const { error } = await supabase.from('anotacoes').update({ conteudo: conteudoEditando }).eq('id', id);
    if (error) {
      showError('Erro ao atualizar anotação.');
    } else {
      setAnotacoes(anotacoes.map(a => a.id === id ? { ...a, conteudo: conteudoEditando } : a));
      setEditandoAnotacao(null);
      setConteudoEditando('');
      showSuccess('Anotação atualizada!');
    }
  };

  const cancelarEdicaoAnotacao = () => {
    setEditandoAnotacao(null);
    setConteudoEditando('');
  };

  const removerAnotacao = async (id: string) => {
    const anotacaoParaRemover = anotacoes.find(a => a.id === id);
    if (!anotacaoParaRemover) return;

    if (anotacaoParaRemover.anexos) {
      const filePaths = anotacaoParaRemover.anexos
        .filter(anexo => anexo.type !== 'link')
        .map(anexo => {
          const urlParts = anexo.url.split('/');
          return urlParts.slice(urlParts.length - 2).join('/');
        });
      
      if (filePaths.length > 0) {
        const { error: storageError } = await supabase.storage.from('anotacoes-anexos').remove(filePaths);
        if (storageError) {
          showError(`Erro ao remover anexos: ${storageError.message}`);
        }
      }
    }

    const { error } = await supabase.from('anotacoes').delete().eq('id', id);
    if (error) {
      showError('Erro ao remover anotação.');
    } else {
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
      if (activeTimer && activeTimer.taskId === taskId) {
        setActiveTimer(null);
        return newTarefas;
      }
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
      const correspondeBusca = filtro.busca === '' || 
        tarefa.titulo.toLowerCase().includes(filtro.busca.toLowerCase()) || 
        tarefa.descricao.toLowerCase().includes(filtro.busca.toLowerCase());
      return correspondePrioridade && correspondeCategoria && correspondeBusca;
    });
    const acc: Record<string, Tarefa[]> = {};
    const datas: string[] = [];
    if (viewMode === 'day') {
      datas.push(format(singleDate, 'yyyy-MM-dd'));
    } else if (viewMode === 'range' && dateRange?.from && dateRange?.to) {
      let current = new Date(dateRange.from);
      while (current <= dateRange.to) {
        datas.push(format(current, 'yyyy-MM-dd'));
        current.setDate(current.getDate() + 1);
      }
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
    if (currentReportPeriod === 'custom') {
      periodoStr = `${format(inicioPeriodo, 'dd/MM/yy')} - ${format(fimPeriodo, 'dd/MM/yy')}`;
    } else if (currentReportPeriod === '1') {
      periodoStr = 'Hoje';
    } else {
      periodoStr = `Últimos ${currentReportPeriod} dias`;
    }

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
    if (!relatorio) {
      showError("Nenhum relatório para baixar. Selecione um período primeiro.");
      return;
    }

    const doc = new jsPDF();
    const hoje = format(new Date(), 'dd/MM/yyyy');

    doc.setFontSize(22);
    doc.text("Relatório de Desempenho - Cronos Control", 105, 20, { align: 'center' });
    doc.setFontSize(12);
    doc.text(`Gerado em: ${hoje}`, 105, 28, { align: 'center' });
    doc.text(`Período: ${relatorio.periodo}`, 105, 36, { align: 'center' });

    doc.setFontSize(16);
    doc.text("Resumo Geral", 20, 50);
    doc.line(20, 52, 190, 52);

    doc.setFontSize(12);
    doc.text(`Total de Tarefas: ${relatorio.totalTarefas}`, 20, 60);
    doc.text(`Tarefas Concluídas: ${relatorio.tarefasConcluidas}`, 20, 68);
    doc.text(`Tarefas Pendentes: ${relatorio.tarefasPendentes}`, 20, 76);
    doc.text(`Taxa de Conclusão: ${relatorio.taxaConclusao}%`, 20, 84);
    doc.text(`Tempo Total Focado: ${formatarTempo(relatorio.tempoTotal)}`, 20, 92);

    doc.setFontSize(16);
    doc.text("Foco por Categoria", 20, 110);
    doc.line(20, 112, 190, 112);

    let y = 120;
    if (Object.keys(relatorio.categorias).length > 0) {
      Object.entries(relatorio.categorias).forEach(([categoria, count]) => {
        if (y > 280) {
          doc.addPage();
          y = 20;
        }
        doc.setFontSize(12);
        doc.text(`${categoria}: ${count} tarefa${count > 1 ? 's' : ''}`, 20, y);
        y += 8;
      });
    } else {
      doc.text("Nenhuma tarefa registrada nas categorias para este período.", 20, y);
    }

    doc.save(`Relatorio_Cronos_Control_${hoje}.pdf`);
    showSuccess("Relatório PDF baixado com sucesso!");
  };

  const renderAnexo = (anexo: Anexo, index: number) => {
    switch (anexo.type) {
      case 'link':
        return (
          <a href={anexo.url} target="_blank" rel="noopener noreferrer" key={index} className="flex items-center gap-2 p-2 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors">
            <LinkIcon className="w-4 h-4 text-blue-600" />
            <span className="text-sm text-blue-700 truncate">{anexo.name}</span>
          </a>
        );
      case 'image':
        return (
          <a href={anexo.url} target="_blank" rel="noopener noreferrer" key={index}>
            <img src={anexo.url} alt={anexo.name} className="max-h-40 rounded-md object-cover" />
          </a>
        );
      case 'video':
        return (
          <video src={anexo.url} controls className="max-h-40 rounded-md" key={index}></video>
        );
      default: // file
        return (
          <a href={anexo.url} target="_blank" rel="noopener noreferrer" key={index} className="flex items-center gap-2 p-2 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors">
            <File className="w-4 h-4 text-gray-600" />
            <span className="text-sm text-gray-700 truncate">{anexo.name}</span>
          </a>
        );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <header className="flex justify-between items-center mb-6 md:mb-8">
          <h1 className="text-4xl font-bold text-black">
            Cronos Control
          </h1>
          <div className="flex items-center gap-4">
            <Link to="/profile" className="flex items-center gap-3 text-right hover:bg-gray-100 p-2 rounded-md transition-colors">
              <div className="hidden sm:block">
                <p className="font-semibold text-sm text-gray-800">{profile?.firstName || user?.email?.split('@')[0]}</p>
                <p className="text-xs text-gray-500">Ver Perfil</p>
              </div>
              <Avatar className="h-10 w-10">
                <AvatarImage src={profile?.avatarUrl} alt="User avatar" />
                <AvatarFallback>{(profile?.firstName?.[0] || user?.email?.[0] || 'U').toUpperCase()}</AvatarFallback>
              </Avatar>
            </Link>
            <Button variant="outline" size="icon" onClick={handleLogout} aria-label="Sair">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </header>

        <div className="text-center mb-6 md:mb-8">
          <p className="text-gray-600 mb-4">Organize suas tarefas, anotações e acompanhe seu desempenho</p>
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

        <Tabs defaultValue="cronograma" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="cronograma" className="flex items-center gap-2"><Calendar className="w-4 h-4" />Cronograma</TabsTrigger>
            <TabsTrigger value="anotacoes" className="flex items-center gap-2"><StickyNote className="w-4 h-4" />Anotações</TabsTrigger>
            <TabsTrigger value="relatorios" className="flex items-center gap-2"><BarChart3 className="w-4 h-4" />Relatórios</TabsTrigger>
          </TabsList>

          <TabsContent value="cronograma">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1 space-y-6">
                <Card>
                  <CardHeader><CardTitle className="flex items-center gap-2"><Filter className="w-5 h-5" />Filtros</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2 pb-4 border-b">
                      <label className="text-sm font-medium">Visualização</label>
                      <Select value={viewMode} onValueChange={(value) => setViewMode(value as any)}>
                        <SelectTrigger><SelectValue placeholder="Modo de Visualização" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Ver Todas</SelectItem>
                          <SelectItem value="day">Ver por Dia</SelectItem>
                          <SelectItem value="range">Ver por Período</SelectItem>
                        </SelectContent>
                      </Select>
                      {viewMode === 'range' && (
                        <Popover open={isRangePopoverOpen} onOpenChange={(open) => {
                          if (open) setTempDateRange(dateRange);
                          setRangePopoverOpen(open);
                        }}>
                          <PopoverTrigger asChild>
                            <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !dateRange && "text-muted-foreground")}>
                              <Calendar className="mr-2 h-4 w-4" />
                              {dateRange?.from ? (dateRange.to ? (`${format(dateRange.from, "dd/MM/yyyy")} - ${format(dateRange.to, "dd/MM/yyyy")}`) : format(dateRange.from, "dd/MM/yyyy")) : (<span>Selecione um período</span>)}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0">
                            <CalendarComponent mode="range" selected={tempDateRange} onSelect={setTempDateRange} initialFocus />
                            <div className="p-2 border-t">
                              <Button className="w-full" onClick={() => {
                                setDateRange(tempDateRange);
                                setRangePopoverOpen(false);
                              }}>
                                Aplicar
                              </Button>
                            </div>
                          </PopoverContent>
                        </Popover>
                      )}
                    </div>
                    <Input placeholder="Buscar tarefas..." value={filtro.busca} onChange={(e) => setFiltro({...filtro, busca: e.target.value})} />
                    <Select value={filtro.status} onValueChange={(value) => setFiltro({...filtro, status: value})}>
                      <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
                      <SelectContent><SelectItem value="todas">Todas</SelectItem><SelectItem value="pendentes">Pendentes</SelectItem><SelectItem value="concluidas">Concluídas</SelectItem></SelectContent>
                    </Select>
                    <Select value={filtro.prioridade} onValueChange={(value) => setFiltro({...filtro, prioridade: value})}>
                      <SelectTrigger><SelectValue placeholder="Prioridade" /></SelectTrigger>
                      <SelectContent><SelectItem value="todas">Todas</SelectItem><SelectItem value="alta">Alta</SelectItem><SelectItem value="media">Média</SelectItem><SelectItem value="baixa">Baixa</SelectItem></SelectContent>
                    </Select>
                    <Select value={filtro.categoria} onValueChange={(value) => setFiltro({...filtro, categoria: value})}>
                      <SelectTrigger><SelectValue placeholder="Categoria" /></SelectTrigger>
                      <SelectContent><SelectItem value="todas">Todas</SelectItem>{categorias.map(c => (<SelectItem key={c} value={c}>{c}</SelectItem>))}</SelectContent>
                    </Select>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle className="flex items-center gap-2"><Plus className="w-5 h-5" />Nova Tarefa</CardTitle><CardDescription>Adicione uma nova tarefa ao seu cronograma</CardDescription></CardHeader>
                  <CardContent className="space-y-4">
                    <Input placeholder="Título da tarefa" value={novaTarefa.titulo} onChange={(e) => setNovaTarefa({...novaTarefa, titulo: e.target.value})} />
                    <Textarea placeholder="Descrição (opcional)" value={novaTarefa.descricao} onChange={(e) => setNovaTarefa({...novaTarefa, descricao: e.target.value})} />
                    <div className="flex items-center space-x-2"><Switch id="tarefa-diaria" checked={novaTarefa.recorrente} onCheckedChange={(c) => setNovaTarefa({...novaTarefa, recorrente: c})} /><Label htmlFor="tarefa-diaria">Tarefa Diária</Label></div>
                    <div className="grid grid-cols-2 gap-4">
                      {!novaTarefa.recorrente && (<Input type="date" value={novaTarefa.data} onChange={(e) => setNovaTarefa({...novaTarefa, data: e.target.value})} />)}
                      <Input type="time" value={novaTarefa.hora} onChange={(e) => setNovaTarefa({...novaTarefa, hora: e.target.value})} className={novaTarefa.recorrente ? 'col-span-2' : ''} />
                    </div>
                    <div className="space-y-2"><Label>Prioridade</Label>
                      <RadioGroup value={novaTarefa.prioridade} onValueChange={(v) => setNovaTarefa({ ...novaTarefa, prioridade: v as any })} className="pt-2">
                        {priorities.map((p) => (<div key={p.value} className="flex items-center space-x-3"><RadioGroupItem value={p.value} id={`nova-${p.value}`} /><Label htmlFor={`nova-${p.value}`} className="flex items-center gap-2 font-normal cursor-pointer"><span className={`w-3 h-3 rounded-full ${p.color}`}></span>{p.label}</Label></div>))}
                      </RadioGroup>
                    </div>
                    <Select value={novaTarefa.categoria} onValueChange={(v) => setNovaTarefa({...novaTarefa, categoria: v})}>
                      <SelectTrigger><SelectValue placeholder="Categoria" /></SelectTrigger>
                      <SelectContent>{categorias.map(c => (<SelectItem key={c} value={c}>{c}</SelectItem>))}</SelectContent>
                    </Select>
                    <div className="flex items-center gap-2">
                      <Button onClick={adicionarTarefa} className="w-full"><Plus className="w-4 h-4 mr-2" />Adicionar Tarefa</Button>
                      <Button onClick={handleAiSuggestion} disabled={isAiLoading} variant="outline" size="icon" className="shrink-0">
                        {isAiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader><CardTitle className="flex items-center gap-2"><Clock className="w-5 h-5" />Cronograma</CardTitle><CardDescription>{totalTarefasEncontradas} tarefa{totalTarefasEncontradas !== 1 ? 's' : ''} encontrada{totalTarefasEncontradas !== 1 ? 's' : ''}</CardDescription></CardHeader>
                  <CardContent>
                    {datasOrdenadas.length === 0 ? (
                      <div className="text-center py-8 text-gray-500"><Calendar className="w-12 h-12 mx-auto mb-4 text-gray-300" /><p>Nenhuma tarefa para a data selecionada</p><p className="text-sm">Adicione tarefas ou altere a data/filtros</p></div>
                    ) : (
                      <div className="space-y-6">
                        {datasOrdenadas.map(data => {
                          const isConcluida = (t: Tarefa) => t.conclusoes.includes(data);
                          return (
                            <div key={data} className="border-b pb-4 last:border-b-0">
                              <h3 className="font-semibold text-lg mb-3 text-gray-900">{new Date(data + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
                              <div className="space-y-3">
                                {tarefasPorData[data].map(tarefa => {
                                  const tempoDoDia = tarefa.tempoGasto[data] || 0;
                                  const isTimerActive = activeTimer?.taskId === tarefa.id && activeTimer?.date === data;
                                  let tempoExibido = tempoDoDia;
                                  if (isTimerActive && tarefa.timerInicio) {
                                    tempoExibido += Math.floor((Date.now() - tarefa.timerInicio) / 1000);
                                  }
                                  return (
                                    <div key={tarefa.id} className={`p-4 border rounded-lg flex items-start justify-between ${isConcluida(tarefa) ? 'bg-green-50 border-green-200' : 'bg-white'}`}>
                                      <div className="flex items-start gap-3 flex-1">
                                        <button onClick={() => toggleConclusao(tarefa.id, data)} className={`p-1 rounded mt-1 ${isConcluida(tarefa) ? 'text-green-600 bg-green-100' : 'text-gray-400 hover:text-gray-600'}`}>{isConcluida(tarefa) ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}</button>
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-center gap-2">{tarefa.recorrente && <Repeat className="w-4 h-4 text-blue-500" />}<div className={`font-medium ${isConcluida(tarefa) ? 'line-through text-gray-500' : 'text-gray-900'}`}>{tarefa.titulo}</div></div>
                                          {tarefa.descricao && (<div className="text-sm text-gray-600 mt-1 whitespace-pre-wrap">{tarefa.descricao}</div>)}
                                          <div className="flex flex-wrap items-center gap-2 mt-2">
                                            <div className="text-xs text-gray-500 flex items-center"><Clock className="w-3 h-3 mr-1" />{tarefa.hora}</div>
                                            <Badge className={priorityConfig[tarefa.prioridade].badge}><span className={`w-2 h-2 mr-1.5 rounded-full ${priorityConfig[tarefa.prioridade].color}`}></span>{priorityConfig[tarefa.prioridade].label}</Badge>
                                            <Badge variant="outline">{tarefa.categoria}</Badge>
                                          </div>
                                        </div>
                                      </div>
                                      <div className="flex items-center shrink-0 ml-2">
                                        <div className="text-sm text-gray-600 font-mono w-20 text-center">{formatarSegundos(tempoExibido)}</div>
                                        <Button variant="ghost" size="sm" onClick={() => handleTimerToggle(tarefa.id, data)} className={isTimerActive ? "text-yellow-600 hover:text-yellow-800" : "text-green-600 hover:text-green-800"}>{isTimerActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}</Button>
                                        <Button variant="ghost" size="sm" onClick={() => setTarefaEmEdicao({ ...tarefa })} className="text-blue-600 hover:text-blue-800 hover:bg-blue-50"><Edit3 className="w-4 h-4" /></Button>
                                        <Button variant="ghost" size="sm" onClick={() => removerTarefa(tarefa.id)} className="text-red-600 hover:text-red-800 hover:bg-red-50"><X className="w-4 h-4" /></Button>
                                      </div>
                                    </div>
                                  )
                                })}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="anotacoes">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1">
                <Card>
                  <CardHeader><CardTitle className="flex items-center gap-2"><Plus className="w-5 h-5" />Nova Anotação</CardTitle><CardDescription>Adicione uma nova anotação para registrar ideias</CardDescription></CardHeader>
                  <CardContent className="space-y-4">
                    <Input placeholder="Título da anotação" value={novaAnotacao.titulo} onChange={(e) => setNovaAnotacao({...novaAnotacao, titulo: e.target.value})} />
                    <Textarea placeholder="Conteúdo da anotação" value={novaAnotacao.conteudo} onChange={(e) => setNovaAnotacao({...novaAnotacao, conteudo: e.target.value})} rows={4} />
                    <Input placeholder="Adicionar link (opcional)" value={novaAnotacao.link} onChange={(e) => setNovaAnotacao({...novaAnotacao, link: e.target.value})} />
                    <div>
                      <Label htmlFor="anexo-upload" className="cursor-pointer">
                        <Button type="button" variant="outline" asChild className="w-full">
                          <span>
                            <Paperclip className="mr-2 h-4 w-4" />
                            Anexar Arquivos
                          </span>
                        </Button>
                      </Label>
                      <Input id="anexo-upload" type="file" multiple onChange={handleFileSelect} className="hidden" />
                    </div>
                    {arquivosAnexo.length > 0 && (
                      <div className="space-y-2 text-sm p-3 bg-gray-50 rounded-md">
                        <p className="font-medium">Arquivos selecionados:</p>
                        <ul className="list-disc list-inside text-gray-600">
                          {arquivosAnexo.map((file, index) => (
                            <li key={index}>{file.name}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <Select value={novaAnotacao.categoria} onValueChange={(v) => setNovaAnotacao({...novaAnotacao, categoria: v})}>
                      <SelectTrigger><SelectValue placeholder="Categoria" /></SelectTrigger>
                      <SelectContent>{categoriasAnotacoes.map(c => (<SelectItem key={c} value={c}>{c}</SelectItem>))}</SelectContent>
                    </Select>
                    <Button onClick={adicionarAnotacao} className="w-full" disabled={isUploading}>
                      {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
                      {isUploading ? 'Adicionando...' : 'Adicionar Anotação'}
                    </Button>
                  </CardContent>
                </Card>
              </div>
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader><CardTitle className="flex items-center gap-2"><StickyNote className="w-5 h-5" />Minhas Anotações</CardTitle><CardDescription>{anotacoes.length} anotação{anotacoes.length !== 1 ? 's' : ''} registrada{anotacoes.length !== 1 ? 's' : ''}</CardDescription></CardHeader>
                  <CardContent>
                    {anotacoes.length === 0 ? (
                      <div className="text-center py-8 text-gray-500"><StickyNote className="w-12 h-12 mx-auto mb-4 text-gray-300" /><p>Nenhuma anotação registrada</p><p className="text-sm">Adicione anotações para registrar suas ideias</p></div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {anotacoes.map(anotacao => (
                          <Card key={anotacao.id} className="flex flex-col">
                            <CardHeader className="pb-2">
                              <div className="flex justify-between items-start"><CardTitle className="text-lg">{anotacao.titulo}</CardTitle><Badge variant="outline">{anotacao.categoria}</Badge></div>
                              <CardDescription className="text-xs">{new Date(anotacao.data).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 pb-3">
                              {editandoAnotacao === anotacao.id ? (<Textarea value={conteudoEditando} onChange={(e) => setConteudoEditando(e.target.value)} rows={4} className="mb-2" />) : (<p className="text-sm text-gray-600 whitespace-pre-wrap">{anotacao.conteudo}</p>)}
                              {anotacao.anexos && anotacao.anexos.length > 0 && (
                                <div className="mt-4 space-y-2">
                                  <h4 className="text-xs font-semibold text-gray-500">Anexos</h4>
                                  <div className="flex flex-wrap gap-2">
                                    {anotacao.anexos.map(renderAnexo)}
                                  </div>
                                </div>
                              )}
                            </CardContent>
                            <div className="px-6 pb-4 flex justify-end space-x-2">
                              {editandoAnotacao === anotacao.id ? (
                                <><Button size="sm" variant="outline" onClick={cancelarEdicaoAnotacao}><X className="w-4 h-4" /></Button><Button size="sm" onClick={() => salvarEdicaoAnotacao(anotacao.id)}><Save className="w-4 h-4 mr-1" />Salvar</Button></>
                              ) : (
                                <><Button size="sm" variant="outline" onClick={() => iniciarEdicaoAnotacao(anotacao.id, anotacao.conteudo)}><Edit3 className="w-4 h-4" /></Button><Button size="sm" variant="destructive" onClick={() => removerAnotacao(anotacao.id)}><Trash2 className="w-4 h-4" /></Button></>
                              )}
                            </div>
                          </Card>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="relatorios">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Calendar className="w-5 h-5" />Período do Relatório
                    </CardTitle>
                    <CardDescription>Selecione o período para gerar o relatório de desempenho.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Select value={reportPeriod} onValueChange={setReportPeriod}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o período" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">Hoje</SelectItem>
                        <SelectItem value="7">Últimos 7 dias</SelectItem>
                        <SelectItem value="30">Últimos 30 dias</SelectItem>
                        <SelectItem value="90">Últimos 90 dias</SelectItem>
                        <SelectItem value="custom">Período Personalizado</SelectItem>
                      </SelectContent>
                    </Select>
                    {reportPeriod === 'custom' && (
                      <Popover open={isReportRangePopoverOpen} onOpenChange={(open) => {
                        if (open) setTempCustomReportDateRange(customReportDateRange);
                        setReportRangePopoverOpen(open);
                      }}>
                        <PopoverTrigger asChild>
                          <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !customReportDateRange && "text-muted-foreground")}>
                            <Calendar className="mr-2 h-4 w-4" />
                            {customReportDateRange?.from ? (customReportDateRange.to ? (`${format(customReportDateRange.from, "dd/MM/yyyy")} - ${format(customReportDateRange.to, "dd/MM/yyyy")}`) : format(customReportDateRange.from, "dd/MM/yyyy")) : (<span>Selecione um período</span>)}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <CalendarComponent mode="range" selected={tempCustomReportDateRange} onSelect={setTempCustomReportDateRange} initialFocus />
                          <div className="p-2 border-t">
                            <Button className="w-full" onClick={() => {
                              setCustomReportDateRange(tempCustomReportDateRange);
                              setReportRangePopoverOpen(false);
                            }}>
                              Aplicar
                            </Button>
                          </div>
                        </PopoverContent>
                      </Popover>
                    )}
                    <Button onClick={handleDownloadPDF} className="w-full">
                      <Download className="w-4 h-4 mr-2" />Baixar Relatório PDF
                    </Button>
                  </CardContent>
                </Card>
              </div>
              <div className="lg:col-span-2 space-y-6">
                {relatorio ? (
                  <>
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <TrendingUp className="w-5 h-5" />Resumo do Desempenho
                        </CardTitle>
                        <CardDescription>Período: {relatorio.periodo}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                          <div className="p-4 bg-blue-50 rounded-lg">
                            <p className="text-2xl font-bold text-blue-600">{relatorio.totalTarefas}</p>
                            <p className="text-sm text-blue-800">Total de Tarefas</p>
                          </div>
                          <div className="p-4 bg-green-50 rounded-lg">
                            <p className="text-2xl font-bold text-green-600">{relatorio.tarefasConcluidas}</p>
                            <p className="text-sm text-green-800">Concluídas</p>
                          </div>
                          <div className="p-4 bg-yellow-50 rounded-lg">
                            <p className="text-2xl font-bold text-yellow-600">{relatorio.tarefasPendentes}</p>
                            <p className="text-sm text-yellow-800">Pendentes</p>
                          </div>
                          <div className="p-4 bg-indigo-50 rounded-lg">
                            <p className="text-2xl font-bold text-indigo-600">{relatorio.taxaConclusao}%</p>
                            <p className="text-sm text-indigo-800">Taxa de Conclusão</p>
                          </div>
                        </div>
                        <div className="mt-6 p-4 bg-gray-100 rounded-lg flex items-center justify-center gap-4">
                          <Clock className="w-6 h-6 text-gray-600" />
                          <div>
                            <p className="text-xl font-bold text-gray-800">{formatarTempo(relatorio.tempoTotal)}</p>
                            <p className="text-sm text-gray-600">Tempo Total Focado</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Target className="w-5 h-5" />Foco por Categoria
                        </CardTitle>
                        <CardDescription>Distribuição de tarefas por categoria no período selecionado.</CardDescription>
                      </CardHeader>
                      <CardContent>
                        {Object.keys(relatorio.categorias).length > 0 ? (
                          <div className="space-y-3">
                            {Object.entries(relatorio.categorias).sort(([, a], [, b]) => b - a).map(([categoria, count]) => (
                              <div key={categoria}>
                                <div className="flex justify-between items-center mb-1">
                                  <span className="text-sm font-medium text-gray-700">{categoria}</span>
                                  <span className="text-sm text-gray-500">{count} tarefa{count > 1 ? 's' : ''}</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2.5">
                                  <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: `${(count / relatorio.totalTarefas) * 100}%` }}></div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-center text-gray-500 py-4">Nenhuma tarefa encontrada para este período.</p>
                        )}
                      </CardContent>
                    </Card>
                  </>
                ) : (
                  <Card>
                    <CardContent className="text-center py-12 text-gray-500">
                      <BarChart3 className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                      <p>Selecione um período para gerar o relatório.</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {tarefaEmEdicao && (
          <Dialog open={!!tarefaEmEdicao} onOpenChange={(isOpen) => !isOpen && setTarefaEmEdicao(null)}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader><DialogTitle>Editar Tarefa</DialogTitle><DialogDescription>Faça alterações na sua tarefa aqui. Clique em salvar quando terminar.</DialogDescription></DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2"><Label htmlFor="titulo-edicao">Título</Label><Input id="titulo-edicao" value={tarefaEmEdicao.titulo} onChange={(e) => setTarefaEmEdicao({ ...tarefaEmEdicao, titulo: e.target.value })} /></div>
                <div className="space-y-2"><Label htmlFor="descricao-edicao">Descrição</Label><Textarea id="descricao-edicao" value={tarefaEmEdicao.descricao} onChange={(e) => setTarefaEmEdicao({ ...tarefaEmEdicao, descricao: e.target.value })} /></div>
                <div className="flex items-center space-x-2"><Switch id="recorrente-edicao" checked={tarefaEmEdicao.recorrente} onCheckedChange={(c) => setTarefaEmEdicao({ ...tarefaEmEdicao, recorrente: c })} /><Label htmlFor="recorrente-edicao">Tarefa Diária</Label></div>
                <div className="grid grid-cols-2 gap-4">
                  {!tarefaEmEdicao.recorrente && (<Input type="date" value={tarefaEmEdicao.data} onChange={(e) => setTarefaEmEdicao({ ...tarefaEmEdicao, data: e.target.value })} />)}
                  <Input type="time" value={tarefaEmEdicao.hora} onChange={(e) => setTarefaEmEdicao({ ...tarefaEmEdicao, hora: e.target.value })} className={tarefaEmEdicao.recorrente ? 'col-span-2' : ''} />
                </div>
                <div className="space-y-2"><Label>Prioridade</Label>
                  <RadioGroup value={tarefaEmEdicao.prioridade} onValueChange={(v) => setTarefaEmEdicao({ ...tarefaEmEdicao, prioridade: v as any })} className="pt-2">
                    {priorities.map((p) => (<div key={p.value} className="flex items-center space-x-3"><RadioGroupItem value={p.value} id={`edicao-${p.value}`} /><Label htmlFor={`edicao-${p.value}`} className="flex items-center gap-2 font-normal cursor-pointer"><span className={`w-3 h-3 rounded-full ${p.color}`}></span>{p.label}</Label></div>))}
                  </RadioGroup>
                </div>
                <div className="space-y-2"><Label>Categoria</Label>
                  <Select value={tarefaEmEdicao.categoria} onValueChange={(v) => setTarefaEmEdicao({ ...tarefaEmEdicao, categoria: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{categorias.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter><Button variant="outline" onClick={() => setTarefaEmEdicao(null)}>Cancelar</Button><Button onClick={handleSalvarEdicao}>Salvar Alterações</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        )}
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