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
  LogOut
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
import { cn } from '@/lib/utils';
import { showSuccess, showError } from '@/utils/toast';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

interface Tarefa {
  id: string;
  titulo: string;
  descricao: string;
  data: string;
  hora: string;
  recorrente: boolean;
  conclusoes: string[]; // Array of date strings 'YYYY-MM-DD'
  prioridade: 'alta' | 'media' | 'baixa';
  categoria: string;
  tempoGasto: Record<string, number>; // in seconds, keyed by date 'YYYY-MM-DD'
  timerInicio: number | null;
}

interface Anotacao {
  id: string;
  titulo: string;
  conteudo: string;
  data: string;
  categoria: string;
}

interface Relatorio {
  periodo: string;
  totalTarefas: number;
  tarefasConcluidas: number;
  tarefasPendentes: number;
  taxaConclusao: number;
  tempoTotal: number; // in minutes
  categorias: Record<string, number>;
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

  const [tarefas, setTarefas] = useState<Tarefa[]>(() => {
    const saved = localStorage.getItem('tarefas');
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed.map((t: any) => ({
        ...t,
        recorrente: t.recorrente || false,
        conclusoes: t.conclusoes || (t.concluida ? [t.data] : []),
        tempoGasto: t.tempoGasto || {},
        timerInicio: null, // Always start with timers off
        concluida: undefined,
      }));
    }
    return [];
  });
  
  const [anotacoes, setAnotacoes] = useState<Anotacao[]>(() => {
    const saved = localStorage.getItem('anotacoes');
    return saved ? JSON.parse(saved) : [];
  });
  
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
    categoria: 'Geral'
  });
  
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

  const [reportPeriod, setReportPeriod] = useState('7');
  const [customReportDateRange, setCustomReportDateRange] = useState<DateRange | undefined>({
    from: new Date(new Date().setDate(new Date().getDate() - 6)),
    to: new Date(),
  });
  const [relatorio, setRelatorio] = useState<Relatorio | null>(null);
  const [activeTimer, setActiveTimer] = useState<{ taskId: string; date: string } | null>(null);
  const [tick, setTick] = useState(0);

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
      const interval = setInterval(() => {
        setTick(prev => prev + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [activeTimer]);

  useEffect(() => {
    localStorage.setItem('tarefas', JSON.stringify(tarefas));
  }, [tarefas]);

  useEffect(() => {
    localStorage.setItem('anotacoes', JSON.stringify(anotacoes));
  }, [anotacoes]);

  const handlePrevDay = () => {
    setSingleDate(prevDate => {
        const newDate = new Date(prevDate);
        newDate.setDate(newDate.getDate() - 1);
        return newDate;
    });
  };

  const handleNextDay = () => {
    setSingleDate(prevDate => {
        const newDate = new Date(prevDate);
        newDate.setDate(newDate.getDate() + 1);
        return newDate;
    });
  };

  const adicionarTarefa = () => {
    if (!novaTarefa.titulo.trim()) {
      showError('Por favor, insira um título para a tarefa');
      return;
    }

    const tarefa: Tarefa = {
      id: Date.now().toString(),
      titulo: novaTarefa.titulo,
      descricao: novaTarefa.descricao,
      data: novaTarefa.recorrente ? '' : novaTarefa.data,
      hora: novaTarefa.hora,
      prioridade: novaTarefa.prioridade,
      categoria: novaTarefa.categoria,
      recorrente: novaTarefa.recorrente,
      conclusoes: [],
      tempoGasto: {},
      timerInicio: null,
    };

    setTarefas([...tarefas, tarefa]);
    setNovaTarefa({
      titulo: '',
      descricao: '',
      data: new Date().toISOString().split('T')[0],
      hora: '09:00',
      prioridade: 'media',
      categoria: 'Trabalho',
      recorrente: false,
    });
    showSuccess('Tarefa adicionada com sucesso!');
  };

  const handleSalvarEdicao = () => {
    if (!tarefaEmEdicao) return;

    setTarefas(tarefas.map(t => t.id === tarefaEmEdicao.id ? tarefaEmEdicao : t));
    setTarefaEmEdicao(null);
    showSuccess('Tarefa atualizada com sucesso!');
  };

  const toggleConclusao = (id: string, data: string) => {
    setTarefas(tarefas.map(tarefa => {
      if (tarefa.id === id) {
        const newConclusoes = tarefa.conclusoes.includes(data)
          ? tarefa.conclusoes.filter(d => d !== data)
          : [...tarefa.conclusoes, data];
        return { ...tarefa, conclusoes: newConclusoes };
      }
      return tarefa;
    }));
  };

  const removerTarefa = (id: string) => {
    setTarefas(tarefas.filter(tarefa => tarefa.id !== id));
    showSuccess('Tarefa removida!');
  };

  const adicionarAnotacao = () => {
    if (!novaAnotacao.titulo.trim()) {
      showError('Por favor, insira um título para a anotação');
      return;
    }

    const anotacao: Anotacao = {
      id: Date.now().toString(),
      ...novaAnotacao,
      data: new Date().toISOString()
    };

    setAnotacoes([anotacao, ...anotacoes]);
    setNovaAnotacao({
      titulo: '',
      conteudo: '',
      categoria: 'Geral'
    });
    showSuccess('Anotação adicionada com sucesso!');
  };

  const iniciarEdicaoAnotacao = (id: string, conteudo: string) => {
    setEditandoAnotacao(id);
    setConteudoEditando(conteudo);
  };

  const salvarEdicaoAnotacao = (id: string) => {
    setAnotacoes(anotacoes.map(anotacao => 
      anotacao.id === id 
        ? { ...anotacao, conteudo: conteudoEditando } 
        : anotacao
    ));
    setEditandoAnotacao(null);
    setConteudoEditando('');
    showSuccess('Anotação atualizada!');
  };

  const cancelarEdicaoAnotacao = () => {
    setEditandoAnotacao(null);
    setConteudoEditando('');
  };

  const removerAnotacao = (id: string) => {
    setAnotacoes(anotacoes.filter(anotacao => anotacao.id !== id));
    showSuccess('Anotação removida!');
  };

  const handleTimerToggle = (taskId: string, date: string) => {
    setTarefas(currentTarefas => {
      let newTarefas = [...currentTarefas];
      let previouslyActiveTask: Tarefa | undefined;
      let targetTask: Tarefa | undefined;
      let previouslyActiveTaskIndex = -1;
      let targetTaskIndex = -1;

      for (let i = 0; i < newTarefas.length; i++) {
        if (activeTimer && newTarefas[i].id === activeTimer.taskId) {
          previouslyActiveTask = newTarefas[i];
          previouslyActiveTaskIndex = i;
        }
        if (newTarefas[i].id === taskId) {
          targetTask = newTarefas[i];
          targetTaskIndex = i;
        }
      }

      if (previouslyActiveTask && previouslyActiveTask.timerInicio) {
        const elapsed = Math.floor((Date.now() - previouslyActiveTask.timerInicio) / 1000);
        const prevDate = activeTimer!.date;
        const newTempoGasto = { ...previouslyActiveTask.tempoGasto };
        newTempoGasto[prevDate] = (newTempoGasto[prevDate] || 0) + elapsed;
        
        newTarefas[previouslyActiveTaskIndex] = {
          ...previouslyActiveTask,
          tempoGasto: newTempoGasto,
          timerInicio: null,
        };
      }

      if (activeTimer && activeTimer.taskId === taskId) {
        setActiveTimer(null);
        return newTarefas;
      }

      if (targetTask) {
        newTarefas[targetTaskIndex] = {
          ...targetTask,
          timerInicio: Date.now(),
        };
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
      tarefasFiltradas.forEach(t => {
        if (!t.recorrente && !datas.includes(t.data)) {
          datas.push(t.data);
        }
      });
      if (datas.length === 0) datas.push(format(new Date(), 'yyyy-MM-dd'));
    }

    const tarefasRecorrentes = tarefasFiltradas.filter(t => t.recorrente);

    datas.sort().forEach(data => {
      const tarefasDoDia = tarefasFiltradas.filter(t => !t.recorrente && t.data === data);
      const todasAsTarefas = [...tarefasRecorrentes, ...tarefasDoDia];

      const tarefasFiltradasPorStatus = todasAsTarefas.filter(tarefa => {
        const isConcluida = tarefa.conclusoes.includes(data);
        return filtro.status === 'todas' ||
               (filtro.status === 'concluidas' && isConcluida) ||
               (filtro.status === 'pendentes' && !isConcluida);
      });

      if (tarefasFiltradasPorStatus.length > 0) {
        acc[data] = tarefasFiltradasPorStatus;
      }
    });

    return acc;
  }, [tarefas, filtro, viewMode, singleDate, dateRange]);

  const datasOrdenadas = Object.keys(tarefasPorData).sort();
  const totalTarefasEncontradas = datasOrdenadas.reduce((sum, data) => sum + tarefasPorData[data].length, 0);

  const calcularRelatorio = (range: DateRange | undefined, currentReportPeriod: string): Relatorio => {
    if (!range || !range.from || !range.to) {
      return {
        periodo: 'Nenhum período selecionado',
        totalTarefas: 0,
        tarefasConcluidas: 0,
        tarefasPendentes: 0,
        taxaConclusao: 0,
        tempoTotal: 0,
        categorias: {}
      };
    }

    const inicioPeriodo = new Date(range.from);
    inicioPeriodo.setHours(0, 0, 0, 0);
    const fimPeriodo = new Date(range.to);
    fimPeriodo.setHours(23, 59, 59, 999);

    let totalTarefas = 0;
    let tarefasConcluidas = 0;
    let tempoTotalSegundos = 0;
    const categorias: Record<string, number> = {};

    const tarefasRecorrentes = tarefas.filter(t => t.recorrente);
    const tarefasNormais = tarefas.filter(t => !t.recorrente);

    for (let d = new Date(inicioPeriodo); d <= fimPeriodo; d.setDate(d.getDate() + 1)) {
      const dataAtualStr = format(d, 'yyyy-MM-dd');
      const diaAtualInicio = new Date(d);
      diaAtualInicio.setHours(0, 0, 0, 0);

      const tarefasNormaisDoDia = tarefasNormais.filter(t => t.data === dataAtualStr);
      
      const tarefasRecorrentesDoDia = tarefasRecorrentes.filter(t => {
        try {
          const dataCriacao = new Date(parseInt(t.id));
          dataCriacao.setHours(0, 0, 0, 0);
          return diaAtualInicio >= dataCriacao;
        } catch (e) {
          return false;
        }
      });

      const tarefasDoDia = [...tarefasNormaisDoDia, ...tarefasRecorrentesDoDia];
      
      tarefasDoDia.forEach(t => {
        totalTarefas++;
        if (t.conclusoes.includes(dataAtualStr)) {
          tarefasConcluidas++;
        }
        if (t.tempoGasto && t.tempoGasto[dataAtualStr]) {
          tempoTotalSegundos += t.tempoGasto[dataAtualStr];
        }
        if (!categorias[t.categoria]) categorias[t.categoria] = 0;
        categorias[t.categoria]++;
      });
    }
    
    const tarefasPendentes = totalTarefas - tarefasConcluidas;
    const taxaConclusao = totalTarefas > 0 ? Math.round((tarefasConcluidas / totalTarefas) * 100) : 0;
    
    let periodoStr;
    if (currentReportPeriod === 'custom') {
        periodoStr = `${format(inicioPeriodo, 'dd/MM/yy')} - ${format(fimPeriodo, 'dd/MM/yy')}`;
    } else {
        periodoStr = `Últimos ${currentReportPeriod} dias`;
    }

    return {
      periodo: periodoStr,
      totalTarefas,
      tarefasConcluidas,
      tarefasPendentes,
      taxaConclusao,
      tempoTotal: Math.floor(tempoTotalSegundos / 60),
      categorias
    };
  };

  useEffect(() => {
    let range: DateRange | undefined;
    const hoje = new Date();
    
    if (reportPeriod === 'custom') {
        range = customReportDateRange;
    } else {
        const dias = parseInt(reportPeriod);
        range = {
            from: new Date(new Date().setDate(hoje.getDate() - (dias - 1))),
            to: hoje,
        };
    }
    
    setRelatorio(calcularRelatorio(range, reportPeriod));
  }, [reportPeriod, customReportDateRange, tarefas]);

  const formatarTempo = (minutos: number) => {
    const horas = Math.floor(minutos / 60);
    const mins = minutos % 60;
    return horas > 0 ? `${horas}h ${mins}min` : `${mins}min`;
  };

  const formatarSegundos = (totalSegundos: number) => {
    const horas = Math.floor(totalSegundos / 3600);
    const minutos = Math.floor((totalSegundos % 3600) / 60);
    const segundos = totalSegundos % 60;
    
    const pad = (num: number) => num.toString().padStart(2, '0');

    if (horas > 0) {
      return `${pad(horas)}:${pad(minutos)}:${pad(segundos)}`;
    }
    return `${pad(minutos)}:${pad(segundos)}`;
  };

  const handleDownloadPDF = () => {
    let range: DateRange | undefined;
    const hoje = new Date();
    
    if (reportPeriod === 'custom') {
        range = customReportDateRange;
    } else {
        const dias = parseInt(reportPeriod);
        range = {
            from: new Date(new Date().setDate(hoje.getDate() - (dias - 1))),
            to: hoje,
        };
    }

    if (!range || !range.from || !range.to) {
        showError("Selecione um período válido para gerar o PDF.");
        return;
    }

    const doc = new jsPDF();
    const relatorioData = calcularRelatorio(range, reportPeriod);

    const inicioPeriodo = new Date(range.from);
    inicioPeriodo.setHours(0, 0, 0, 0);
    const fimPeriodo = new Date(range.to);
    fimPeriodo.setHours(23, 59, 59, 999);

    const tarefasParaPDF: (Tarefa & { instanceDate: string })[] = [];
    const tarefasRecorrentes = tarefas.filter(t => t.recorrente);
    const tarefasNormais = tarefas.filter(t => !t.recorrente);

    for (let d = new Date(inicioPeriodo); d <= fimPeriodo; d.setDate(d.getDate() + 1)) {
      const dataAtualStr = format(d, 'yyyy-MM-dd');
      const diaAtualInicio = new Date(d);
      diaAtualInicio.setHours(0, 0, 0, 0);

      const tarefasNormaisDoDia = tarefasNormais.filter(t => t.data === dataAtualStr);
      tarefasNormaisDoDia.forEach(t => {
        tarefasParaPDF.push({ ...t, instanceDate: dataAtualStr });
      });

      const tarefasRecorrentesDoDia = tarefasRecorrentes.filter(t => {
        try {
          const dataCriacao = new Date(parseInt(t.id));
          dataCriacao.setHours(0, 0, 0, 0);
          return diaAtualInicio >= dataCriacao;
        } catch (e) {
          return false;
        }
      });
      tarefasRecorrentesDoDia.forEach(t => {
        tarefasParaPDF.push({ ...t, instanceDate: dataAtualStr });
      });
    }

    tarefasParaPDF.sort((a, b) => new Date(a.instanceDate).getTime() - new Date(b.instanceDate).getTime());

    let y = 15;
    const pageHeight = doc.internal.pageSize.height;
    const margin = 15;

    const checkPageBreak = (spaceNeeded = 10) => {
      if (y + spaceNeeded > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
    };

    doc.setFontSize(18);
    doc.text('Relatório de Produtividade', 105, y, { align: 'center' });
    y += 10;
    doc.setFontSize(12);
    doc.text(`Período: ${relatorioData.periodo}`, 105, y, { align: 'center' });
    y += 15;
    checkPageBreak();

    doc.setFontSize(14);
    doc.text('Resumo', 14, y);
    y += 8;
    doc.setFontSize(11);
    doc.text(`- Total de Tarefas: ${relatorioData.totalTarefas}`, 14, y); y += 7;
    doc.text(`- Tarefas Concluídas: ${relatorioData.tarefasConcluidas}`, 14, y); y += 7;
    doc.text(`- Tarefas Pendentes: ${relatorioData.tarefasPendentes}`, 14, y); y += 7;
    doc.text(`- Taxa de Conclusão: ${relatorioData.taxaConclusao}%`, 14, y); y += 7;
    doc.text(`- Tempo Total Investido: ${formatarTempo(relatorioData.tempoTotal)}`, 14, y); y += 15;
    checkPageBreak();

    if (Object.keys(relatorioData.categorias).length > 0) {
      doc.setFontSize(14);
      doc.text('Distribuição por Categoria', 14, y);
      y += 8;
      doc.setFontSize(11);
      Object.entries(relatorioData.categorias).forEach(([categoria, quantidade]) => {
        checkPageBreak();
        doc.text(`- ${categoria}: ${quantidade} tarefa(s)`, 14, y);
        y += 7;
      });
      y += 8;
    }
    checkPageBreak();

    if (tarefasParaPDF.length > 0) {
      doc.setFontSize(14);
      doc.text('Detalhes das Tarefas', 14, y);
      y += 10;
      
      tarefasParaPDF.forEach(tarefa => {
        checkPageBreak(40);
        doc.setFontSize(12);
        doc.setFont(undefined, 'bold');
        doc.text(tarefa.titulo, 14, y);
        y += 6;

        doc.setFontSize(10);
        doc.setFont(undefined, 'normal');
        
        const dataFormatada = new Date(tarefa.instanceDate + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
        const status = tarefa.conclusoes.includes(tarefa.instanceDate) ? 'Concluída' : 'Pendente';
        
        doc.text(`Data: ${dataFormatada} às ${tarefa.hora}`, 16, y); y += 5;
        doc.text(`Status: ${status}`, 16, y); y += 5;
        doc.text(`Prioridade: ${tarefa.prioridade.charAt(0).toUpperCase() + tarefa.prioridade.slice(1)}`, 16, y); y += 5;
        doc.text(`Categoria: ${tarefa.categoria}`, 16, y); y += 5;
        
        if (tarefa.descricao) {
          const splitDescription = doc.splitTextToSize(`Descrição: ${tarefa.descricao}`, 175);
          doc.text(splitDescription, 16, y);
          y += 5 * splitDescription.length;
        }
        
        y += 6;
      });
    }

    doc.save('relatorio-produtividade.pdf');
    showSuccess('Relatório em PDF completo gerado com sucesso!');
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6 relative">
      <div className="absolute top-4 right-6 flex items-center gap-4 z-10">
        <span className="text-sm text-gray-700 hidden sm:inline">Olá, {user?.email}</span>
        <Button variant="outline" size="sm" onClick={handleLogout}>
          <LogOut className="w-4 h-4 sm:mr-2" />
          <span className="hidden sm:inline">Sair</span>
        </Button>
      </div>
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col items-center justify-center text-center mb-6 md:mb-8">
          <img
            src="https://see.fontimg.com/api/rf5/R9LxM/Y2FmZjJjNzhhOWJiNGY2ODhiZGM2MmQ1NGE4YmJjYzUudHRm/Q29ub3MgQ29udHJvbA/solderwood-regular.png?r=fs&h=65&w=1000&fg=000000&bg=FFF5F5&tb=1&s=65"
            alt="Conos Controlo Logo"
            className="mx-auto mb-2 max-w-full h-auto"
            style={{ maxWidth: '350px' }}
          />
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
            <TabsTrigger value="cronograma" className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Cronograma
            </TabsTrigger>
            <TabsTrigger value="anotacoes" className="flex items-center gap-2">
              <StickyNote className="w-4 h-4" />
              Anotações
            </TabsTrigger>
            <TabsTrigger value="relatorios" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Relatórios
            </TabsTrigger>
          </TabsList>

          <TabsContent value="cronograma">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Filter className="w-5 h-5" />
                      Filtros
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2 pb-4 border-b">
                      <label className="text-sm font-medium">Visualização</label>
                      <Select value={viewMode} onValueChange={(value) => setViewMode(value as any)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Modo de Visualização" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Ver Todas</SelectItem>
                          <SelectItem value="day">Ver por Dia</SelectItem>
                          <SelectItem value="range">Ver por Período</SelectItem>
                        </SelectContent>
                      </Select>
                      {viewMode === 'range' && (
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "w-full justify-start text-left font-normal",
                                !dateRange && "text-muted-foreground"
                              )}
                            >
                              <Calendar className="mr-2 h-4 w-4" />
                              {dateRange?.from ? (
                                dateRange.to ? (
                                  <>
                                    {format(dateRange.from, "dd/MM/yyyy")} - {format(dateRange.to, "dd/MM/yyyy")}
                                  </>
                                ) : (
                                  format(dateRange.from, "dd/MM/yyyy")
                                )
                              ) : (
                                <span>Selecione um período</span>
                              )}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0">
                            <CalendarComponent
                              mode="range"
                              selected={dateRange}
                              onSelect={setDateRange}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                      )}
                    </div>
                    <Input
                      placeholder="Buscar tarefas..."
                      value={filtro.busca}
                      onChange={(e) => setFiltro({...filtro, busca: e.target.value})}
                    />
                    <Select
                      value={filtro.status}
                      onValueChange={(value) => setFiltro({...filtro, status: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todas">Todas</SelectItem>
                        <SelectItem value="pendentes">Pendentes</SelectItem>
                        <SelectItem value="concluidas">Concluídas</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select
                      value={filtro.prioridade}
                      onValueChange={(value) => setFiltro({...filtro, prioridade: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Prioridade" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todas">Todas</SelectItem>
                        <SelectItem value="alta">Alta</SelectItem>
                        <SelectItem value="media">Média</SelectItem>
                        <SelectItem value="baixa">Baixa</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select
                      value={filtro.categoria}
                      onValueChange={(value) => setFiltro({...filtro, categoria: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Categoria" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todas">Todas</SelectItem>
                        {categorias.map(categoria => (
                          <SelectItem key={categoria} value={categoria}>{categoria}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Plus className="w-5 h-5" />
                      Nova Tarefa
                    </CardTitle>
                    <CardDescription>Adicione uma nova tarefa ao seu cronograma</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Input
                      placeholder="Título da tarefa"
                      value={novaTarefa.titulo}
                      onChange={(e) => setNovaTarefa({...novaTarefa, titulo: e.target.value})}
                    />
                    <Textarea
                      placeholder="Descrição (opcional)"
                      value={novaTarefa.descricao}
                      onChange={(e) => setNovaTarefa({...novaTarefa, descricao: e.target.value})}
                    />
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="tarefa-diaria"
                        checked={novaTarefa.recorrente}
                        onCheckedChange={(checked) => setNovaTarefa({...novaTarefa, recorrente: checked})}
                      />
                      <Label htmlFor="tarefa-diaria">Tarefa Diária</Label>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      {!novaTarefa.recorrente && (
                        <Input
                          type="date"
                          value={novaTarefa.data}
                          onChange={(e) => setNovaTarefa({...novaTarefa, data: e.target.value})}
                        />
                      )}
                      <Input
                        type="time"
                        value={novaTarefa.hora}
                        onChange={(e) => setNovaTarefa({...novaTarefa, hora: e.target.value})}
                        className={novaTarefa.recorrente ? 'col-span-2' : ''}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Prioridade</Label>
                      <RadioGroup
                        value={novaTarefa.prioridade}
                        onValueChange={(value) => setNovaTarefa({ ...novaTarefa, prioridade: value as 'alta' | 'media' | 'baixa' })}
                        className="pt-2"
                      >
                        {priorities.map((p) => (
                          <div key={p.value} className="flex items-center space-x-3">
                            <RadioGroupItem value={p.value} id={`nova-${p.value}`} />
                            <Label htmlFor={`nova-${p.value}`} className="flex items-center gap-2 font-normal cursor-pointer">
                              <span className={`w-3 h-3 rounded-full ${p.color}`}></span>
                              {p.label}
                            </Label>
                          </div>
                        ))}
                      </RadioGroup>
                    </div>
                    <Select
                      value={novaTarefa.categoria}
                      onValueChange={(value) => setNovaTarefa({...novaTarefa, categoria: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Categoria" />
                      </SelectTrigger>
                      <SelectContent>
                        {categorias.map(categoria => (
                          <SelectItem key={categoria} value={categoria}>{categoria}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button onClick={adicionarTarefa} className="w-full">
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Tarefa
                    </Button>
                  </CardContent>
                </Card>
              </div>

              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Clock className="w-5 h-5" />
                      Cronograma
                    </CardTitle>
                    <CardDescription>
                      {totalTarefasEncontradas} tarefa{totalTarefasEncontradas !== 1 ? 's' : ''} encontrada{totalTarefasEncontradas !== 1 ? 's' : ''}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {datasOrdenadas.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                        <p>Nenhuma tarefa para a data selecionada</p>
                        <p className="text-sm">Adicione tarefas ou altere a data/filtros</p>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {datasOrdenadas.map(data => {
                          const isConcluida = (tarefa: Tarefa) => tarefa.conclusoes.includes(data);
                          return (
                            <div key={data} className="border-b pb-4 last:border-b-0">
                              <h3 className="font-semibold text-lg mb-3 text-gray-900">
                                {new Date(data + 'T00:00:00').toLocaleDateString('pt-BR', {
                                  weekday: 'long',
                                  day: 'numeric',
                                  month: 'long'
                                })}
                              </h3>
                              <div className="space-y-3">
                                {tarefasPorData[data].map(tarefa => {
                                  const tempoDoDia = tarefa.tempoGasto[data] || 0;
                                  const isTimerActive = activeTimer?.taskId === tarefa.id && activeTimer?.date === data;
                                  let tempoExibido = tempoDoDia;
                                  if (isTimerActive && tarefa.timerInicio) {
                                    const elapsed = Math.floor((Date.now() - tarefa.timerInicio) / 1000);
                                    tempoExibido += elapsed;
                                  }

                                  return (
                                    <div
                                      key={tarefa.id}
                                      className={`p-4 border rounded-lg flex items-start justify-between ${
                                        isConcluida(tarefa) ? 'bg-green-50 border-green-200' : 'bg-white'
                                      }`}
                                    >
                                      <div className="flex items-start gap-3 flex-1">
                                        <button
                                          onClick={() => toggleConclusao(tarefa.id, data)}
                                          className={`p-1 rounded mt-1 ${
                                            isConcluida(tarefa)
                                              ? 'text-green-600 bg-green-100'
                                              : 'text-gray-400 hover:text-gray-600'
                                          }`}
                                        >
                                          {isConcluida(tarefa) ? (
                                            <CheckSquare className="w-5 h-5" />
                                          ) : (
                                            <Square className="w-5 h-5" />
                                          )}
                                        </button>
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-center gap-2">
                                            {tarefa.recorrente && <Repeat className="w-4 h-4 text-blue-500" />}
                                            <div className={`font-medium ${isConcluida(tarefa) ? 'line-through text-gray-500' : 'text-gray-900'}`}>
                                              {tarefa.titulo}
                                            </div>
                                          </div>
                                          {tarefa.descricao && (
                                            <div className="text-sm text-gray-600 mt-1">
                                              {tarefa.descricao}
                                            </div>
                                          )}
                                          <div className="flex flex-wrap items-center gap-2 mt-2">
                                            <div className="text-xs text-gray-500 flex items-center">
                                              <Clock className="w-3 h-3 mr-1" />
                                              {tarefa.hora}
                                            </div>
                                            <Badge className={priorityConfig[tarefa.prioridade].badge}>
                                              <span className={`w-2 h-2 mr-1.5 rounded-full ${priorityConfig[tarefa.prioridade].color}`}></span>
                                              {priorityConfig[tarefa.prioridade].label}
                                            </Badge>
                                            <Badge variant="outline">
                                              {tarefa.categoria}
                                            </Badge>
                                          </div>
                                        </div>
                                      </div>
                                      <div className="flex items-center shrink-0 ml-2">
                                        <div className="text-sm text-gray-600 font-mono w-20 text-center">
                                          {formatarSegundos(tempoExibido)}
                                        </div>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => handleTimerToggle(tarefa.id, data)}
                                          className={isTimerActive ? "text-yellow-600 hover:text-yellow-800" : "text-green-600 hover:text-green-800"}
                                        >
                                          {isTimerActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => setTarefaEmEdicao({ ...tarefa })}
                                          className="text-blue-600 hover:text-blue-800 hover:bg-blue-50"
                                        >
                                          <Edit3 className="w-4 h-4" />
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => removerTarefa(tarefa.id)}
                                          className="text-red-600 hover:text-red-800 hover:bg-red-50"
                                        >
                                          <X className="w-4 h-4" />
                                        </Button>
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
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Plus className="w-5 h-5" />
                      Nova Anotação
                    </CardTitle>
                    <CardDescription>Adicione uma nova anotação para registrar ideias</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Input
                      placeholder="Título da anotação"
                      value={novaAnotacao.titulo}
                      onChange={(e) => setNovaAnotacao({...novaAnotacao, titulo: e.target.value})}
                    />
                    <Textarea
                      placeholder="Conteúdo da anotação"
                      value={novaAnotacao.conteudo}
                      onChange={(e) => setNovaAnotacao({...novaAnotacao, conteudo: e.target.value})}
                      rows={4}
                    />
                    <Select
                      value={novaAnotacao.categoria}
                      onValueChange={(value) => setNovaAnotacao({...novaAnotacao, categoria: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Categoria" />
                      </SelectTrigger>
                      <SelectContent>
                        {categoriasAnotacoes.map(categoria => (
                          <SelectItem key={categoria} value={categoria}>{categoria}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button onClick={adicionarAnotacao} className="w-full">
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Anotação
                    </Button>
                  </CardContent>
                </Card>
              </div>

              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <StickyNote className="w-5 h-5" />
                      Minhas Anotações
                    </CardTitle>
                    <CardDescription>
                      {anotacoes.length} anotação{anotacoes.length !== 1 ? 's' : ''} registrada{anotacoes.length !== 1 ? 's' : ''}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {anotacoes.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <StickyNote className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                        <p>Nenhuma anotação registrada</p>
                        <p className="text-sm">Adicione anotações para registrar suas ideias</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {anotacoes.map(anotacao => (
                          <Card key={anotacao.id} className="flex flex-col">
                            <CardHeader className="pb-2">
                              <div className="flex justify-between items-start">
                                <CardTitle className="text-lg">{anotacao.titulo}</CardTitle>
                                <Badge variant="outline">{anotacao.categoria}</Badge>
                              </div>
                              <CardDescription className="text-xs">
                                {new Date(anotacao.data).toLocaleDateString('pt-BR', {
                                  day: '2-digit',
                                  month: '2-digit',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 pb-3">
                              {editandoAnotacao === anotacao.id ? (
                                <Textarea
                                  value={conteudoEditando}
                                  onChange={(e) => setConteudoEditando(e.target.value)}
                                  rows={4}
                                  className="mb-2"
                                />
                              ) : (
                                <p className="text-sm text-gray-600 whitespace-pre-wrap">
                                  {anotacao.conteudo}
                                </p>
                              )}
                            </CardContent>
                            <div className="px-6 pb-4 flex justify-end space-x-2">
                              {editandoAnotacao === anotacao.id ? (
                                <>
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={cancelarEdicaoAnotacao}
                                  >
                                    <X className="w-4 h-4" />
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    onClick={() => salvarEdicaoAnotacao(anotacao.id)}
                                  >
                                    <Save className="w-4 h-4 mr-1" />
                                    Salvar
                                  </Button>
                                </>
                              ) : (
                                <>
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => iniciarEdicaoAnotacao(anotacao.id, anotacao.conteudo)}
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    variant="destructive"
                                    onClick={() => removerAnotacao(anotacao.id)}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </>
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
            {!relatorio ? (
              <div className="text-center py-8 text-gray-500">Carregando relatório...</div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1 space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Filter className="w-5 h-5" />
                        Filtrar Período
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Select value={reportPeriod} onValueChange={setReportPeriod}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o período" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="7">Últimos 7 dias</SelectItem>
                          <SelectItem value="15">Últimos 15 dias</SelectItem>
                          <SelectItem value="30">Últimos 30 dias</SelectItem>
                          <SelectItem value="custom">Período customizado</SelectItem>
                        </SelectContent>
                      </Select>
                      {reportPeriod === 'custom' && (
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "w-full justify-start text-left font-normal",
                                !customReportDateRange && "text-muted-foreground"
                              )}
                            >
                              <Calendar className="mr-2 h-4 w-4" />
                              {customReportDateRange?.from ? (
                                customReportDateRange.to ? (
                                  <>
                                    {format(customReportDateRange.from, "dd/MM/yyyy")} - {format(customReportDateRange.to, "dd/MM/yyyy")}
                                  </>
                                ) : (
                                  format(customReportDateRange.from, "dd/MM/yyyy")
                                )
                              ) : (
                                <span>Selecione um período</span>
                              )}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0">
                            <CalendarComponent
                              mode="range"
                              selected={customReportDateRange}
                              onSelect={setCustomReportDateRange}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="w-5 h-5" />
                        Resumo da Produtividade
                      </CardTitle>
                      <CardDescription>{relatorio.periodo}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-blue-50 p-4 rounded-lg">
                          <div className="text-2xl font-bold text-blue-700">{relatorio.totalTarefas}</div>
                          <div className="text-sm text-blue-600">Total de Tarefas</div>
                        </div>
                        <div className="bg-green-50 p-4 rounded-lg">
                          <div className="text-2xl font-bold text-green-700">{relatorio.tarefasConcluidas}</div>
                          <div className="text-sm text-green-600">Concluídas</div>
                        </div>
                        <div className="bg-yellow-50 p-4 rounded-lg">
                          <div className="text-2xl font-bold text-yellow-700">{relatorio.tarefasPendentes}</div>
                          <div className="text-sm text-yellow-600">Pendentes</div>
                        </div>
                        <div className="bg-purple-50 p-4 rounded-lg">
                          <div className="text-2xl font-bold text-purple-700">{relatorio.taxaConclusao}%</div>
                          <div className="text-sm text-purple-600">Taxa de Conclusão</div>
                        </div>
                      </div>
                      
                      <div className="bg-indigo-50 p-4 rounded-lg">
                        <div className="text-2xl font-bold text-indigo-700">{formatarTempo(relatorio.tempoTotal)}</div>
                        <div className="text-sm text-indigo-600">Tempo Total Investido</div>
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Target className="w-5 h-5" />
                        Metas de Produtividade
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div>
                          <div className="flex justify-between mb-1">
                            <span className="text-sm font-medium">Conclusão de Tarefas</span>
                            <span className="text-sm font-medium">{relatorio.taxaConclusao}%</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-green-600 h-2 rounded-full" 
                              style={{ width: `${relatorio.taxaConclusao}%` }}
                            ></div>
                          </div>
                          <div className="text-xs text-gray-500 mt-1">Meta: 80%</div>
                        </div>
                        
                        <div>
                          <div className="flex justify-between mb-1">
                            <span className="text-sm font-medium">Tempo Investido</span>
                            <span className="text-sm font-medium">{formatarTempo(relatorio.tempoTotal)}</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-blue-600 h-2 rounded-full" 
                              style={{ width: `${Math.min(100, relatorio.tempoTotal / 600 * 100)}%` }}
                            ></div>
                          </div>
                          <div className="text-xs text-gray-500 mt-1">Meta: 10h semanais</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
                
                <div className="lg:col-span-2">
                  <Card>
                    <CardHeader>
                      <div className="flex justify-between items-center">
                        <CardTitle className="flex items-center gap-2">
                          <BarChart3 className="w-5 h-5" />
                          Detalhes do Relatório
                        </CardTitle>
                        <Button onClick={handleDownloadPDF} size="sm" variant="outline">
                          <Download className="w-4 h-4 mr-2" />
                          Baixar PDF
                        </Button>
                      </div>
                      <CardDescription>Análise detalhada da sua produtividade</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-6">
                        <div>
                          <h3 className="text-lg font-semibold mb-3">Distribuição por Categoria</h3>
                          <div className="space-y-3">
                            {Object.entries(relatorio.categorias).length > 0 ? Object.entries(relatorio.categorias).map(([categoria, quantidade]) => (
                              <div key={categoria}>
                                <div className="flex justify-between mb-1">
                                  <span className="text-sm font-medium">{categoria}</span>
                                  <span className="text-sm text-gray-600">{quantidade} tarefas</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                  <div 
                                    className="bg-blue-600 h-2 rounded-full" 
                                    style={{ width: `${(quantidade / relatorio.totalTarefas) * 100}%` }}
                                  ></div>
                                </div>
                              </div>
                            )) : <p className="text-sm text-gray-500">Nenhuma tarefa no período.</p>}
                          </div>
                        </div>
                        
                        <div>
                          <h3 className="text-lg font-semibold mb-3">Tendência de Conclusão</h3>
                          <div className="bg-gray-50 p-4 rounded-lg">
                            <div className="flex items-end justify-between h-24">
                              {[65, 70, 75, 80, 78, 82, 85].map((percent, index) => (
                                <div key={index} className="flex flex-col items-center">
                                  <div 
                                    className="w-8 bg-green-500 rounded-t"
                                    style={{ height: `${percent}%` }}
                                  ></div>
                                  <span className="text-xs mt-2 text-gray-600">
                                    {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][index]}
                                  </span>
                                </div>
                              ))}
                            </div>
                            <div className="mt-4 text-center text-sm text-gray-600">
                              Tendência de conclusão no período selecionado (dado de exemplo)
                            </div>
                          </div>
                        </div>
                        
                        <div>
                          <h3 className="text-lg font-semibold mb-3">Insights de Produtividade</h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Card className="border-l-4 border-blue-500">
                              <CardContent className="pt-4">
                                <h4 className="font-medium">Foco nas Categorias</h4>
                                <p className="text-sm text-gray-600 mt-1">
                                  {Object.keys(relatorio.categorias).length > 0 
                                    ? `Você está mais ativo na categoria ${Object.entries(relatorio.categorias).sort((a, b) => b[1] - a[1])[0][0]}`
                                    : 'Adicione tarefas para ver insights'}
                                </p>
                              </CardContent>
                            </Card>
                            <Card className="border-l-4 border-green-500">
                              <CardContent className="pt-4">
                                <h4 className="font-medium">Taxa de Conclusão</h4>
                                <p className="text-sm text-gray-600 mt-1">
                                  {relatorio.taxaConclusao >= 80 
                                    ? 'Excelente! Sua taxa de conclusão está acima de 80%'
                                    : relatorio.taxaConclusao >= 60 
                                      ? 'Boa taxa de conclusão. Continue assim!'
                                      : 'Tente melhorar sua taxa de conclusão de tarefas'}
                                </p>
                              </CardContent>
                            </Card>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {tarefaEmEdicao && (
          <Dialog open={!!tarefaEmEdicao} onOpenChange={(isOpen) => !isOpen && setTarefaEmEdicao(null)}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Editar Tarefa</DialogTitle>
                <DialogDescription>
                  Faça alterações na sua tarefa aqui. Clique em salvar quando terminar.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="titulo-edicao">Título</Label>
                  <Input
                    id="titulo-edicao"
                    value={tarefaEmEdicao.titulo}
                    onChange={(e) => setTarefaEmEdicao({ ...tarefaEmEdicao, titulo: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="descricao-edicao">Descrição</Label>
                  <Textarea
                    id="descricao-edicao"
                    value={tarefaEmEdicao.descricao}
                    onChange={(e) => setTarefaEmEdicao({ ...tarefaEmEdicao, descricao: e.target.value })}
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="recorrente-edicao"
                    checked={tarefaEmEdicao.recorrente}
                    onCheckedChange={(checked) => setTarefaEmEdicao({ ...tarefaEmEdicao, recorrente: checked })}
                  />
                  <Label htmlFor="recorrente-edicao">Tarefa Diária</Label>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {!tarefaEmEdicao.recorrente && (
                    <Input
                      type="date"
                      value={tarefaEmEdicao.data}
                      onChange={(e) => setTarefaEmEdicao({ ...tarefaEmEdicao, data: e.target.value })}
                    />
                  )}
                  <Input
                    type="time"
                    value={tarefaEmEdicao.hora}
                    onChange={(e) => setTarefaEmEdicao({ ...tarefaEmEdicao, hora: e.target.value })}
                    className={tarefaEmEdicao.recorrente ? 'col-span-2' : ''}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Prioridade</Label>
                  <RadioGroup
                    value={tarefaEmEdicao.prioridade}
                    onValueChange={(value) => setTarefaEmEdicao({ ...tarefaEmEdicao, prioridade: value as 'alta' | 'media' | 'baixa' })}
                    className="pt-2"
                  >
                    {priorities.map((p) => (
                      <div key={p.value} className="flex items-center space-x-3">
                        <RadioGroupItem value={p.value} id={`edicao-${p.value}`} />
                        <Label htmlFor={`edicao-${p.value}`} className="flex items-center gap-2 font-normal cursor-pointer">
                          <span className={`w-3 h-3 rounded-full ${p.color}`}></span>
                          {p.label}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>
                <div className="space-y-2">
                  <Label>Categoria</Label>
                  <Select
                    value={tarefaEmEdicao.categoria}
                    onValueChange={(value) => setTarefaEmEdicao({ ...tarefaEmEdicao, categoria: value })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {categorias.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setTarefaEmEdicao(null)}>Cancelar</Button>
                <Button onClick={handleSalvarEdicao}>Salvar Alterações</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
};

export default Cronograma;