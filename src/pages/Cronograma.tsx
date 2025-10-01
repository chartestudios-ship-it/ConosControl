"use client";

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Calendar, ChevronLeft, ChevronRight, Loader2, BarChart3, StickyNote, Target, Repeat } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { showError } from '@/utils/toast';

// UI Components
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
import { AiAssistant } from '@/components/AiAssistant';

// Custom Hooks
import { useProfile } from '@/hooks/useProfile';
import { useWorkspaces } from '@/hooks/useWorkspaces';
import { useGoals } from '@/hooks/useGoals';
import { useTasks } from '@/hooks/useTasks';
import { useNotes } from '@/hooks/useNotes';
import { useTimer } from '@/hooks/useTimer';
import { useReports } from '@/hooks/useReports';
import { useAiAssistant } from '@/hooks/useAiAssistant';

const Cronograma = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // State & Logic Hooks
  const { profile } = useProfile(user);
  const {
    workspaces,
    selectedWorkspace,
    setSelectedWorkspace,
    isCreateWorkspaceOpen,
    setIsCreateWorkspaceOpen,
    createWorkspace,
  } = useWorkspaces(user);
  
  const {
    tarefas, setTarefas, novaTarefa, setNovaTarefa, tarefaEmEdicao, setTarefaEmEdicao,
    filtro, setFiltro, viewMode, setViewMode, singleDate, setSingleDate, dateRange, setDateRange,
    adicionarTarefa, salvarEdicao, toggleConclusao, removerTarefa, tarefasPorData,
  } = useTasks(user, selectedWorkspace);

  const { goals } = useGoals(user, selectedWorkspace);

  const {
    anotacoes, setAnotacoes, novaAnotacao, setNovaAnotacao, arquivosAnexo, setArquivosAnexo,
    isUploading, editandoAnotacao, setEditandoAnotacao, conteudoEditando, setConteudoEditando,
    adicionarAnotacao, salvarEdicaoAnotacao, removerAnotacao,
  } = useNotes(user, selectedWorkspace);

  const { activeTimer, handleTimerToggle } = useTimer(tarefas, setTarefas);
  const {
    relatorio, reportPeriod, setReportPeriod, customReportDateRange, setCustomReportDateRange,
    formatarTempo, handleDownloadPDF,
  } = useReports(tarefas);

  const {
    isAiLoading, handleAiSuggestion, handleCreateTaskFromAI, handleCreateNoteFromAI,
  } = useAiAssistant({ user, selectedWorkspace, setTarefas, setAnotacoes, novaTarefa, setNovaTarefa });

  // Constants
  const categorias = ['Trabalho', 'Estudo', 'Pessoal', 'Saúde', 'Lazer'];
  const categoriasAnotacoes = ['Geral', 'Ideias', 'Reuniões', 'Projetos', 'Metas'];

  // Handlers
  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (!error) navigate('/login');
    else showError('Erro ao sair. Tente novamente.');
  };

  const handleCreateWorkspaceAndNavigate = async (name: string) => {
    const newWorkspaceId = await createWorkspace(name);
    if (newWorkspaceId) {
      navigate(`/workspace/${newWorkspaceId}/settings`);
    }
  };

  const handlePrevDay = () => setSingleDate(d => { const n = new Date(d); n.setDate(n.getDate() - 1); return n; });
  const handleNextDay = () => setSingleDate(d => { const n = new Date(d); n.setDate(n.getDate() + 1); return n; });
  const formatarSegundos = (s: number) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60; const p = (n: number) => n.toString().padStart(2, '0'); return h > 0 ? `${p(h)}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`; };

  if (!user) {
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
                    {viewMode === 'day' && singleDate.toLocaleString('pt-BR')}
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
                  datasOrdenadas={Object.keys(tarefasPorData).sort()}
                  totalTarefasEncontradas={Object.values(tarefasPorData).reduce((sum, tasks) => sum + tasks.length, 0)}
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

          <TabsContent value="metas"><GoalsTab selectedWorkspace={selectedWorkspace} /></TabsContent>
          <TabsContent value="habitos"><HabitsTab selectedWorkspace={selectedWorkspace} /></TabsContent>

          <TabsContent value="anotacoes">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1">
                <NoteForm
                  novaAnotacao={novaAnotacao}
                  onNovaAnotacaoChange={setNovaAnotacao}
                  onFileSelect={(e) => e.target.files && setArquivosAnexo(Array.from(e.target.files))}
                  arquivosAnexo={arquivosAnexo}
                  categoriasAnotacoes={categoriasAnotacoes}
                  onAddAnotacao={adicionarAnotacao}
                  isUploading={isUploading}
                />
              </div>
              <div className="lg:col-span-2">
                <NoteList
                  anotacoes={anotacoes}
                  onEditAnotacao={(id, content) => { setEditandoAnotacao(id); setConteudoEditando(content); }}
                  onSaveAnotacao={salvarEdicaoAnotacao}
                  onCancelEdit={() => setEditandoAnotacao(null)}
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
          onSalvarEdicao={salvarEdicao}
          categorias={categorias}
          goals={goals}
        />

        <CreateWorkspaceDialog
          isOpen={isCreateWorkspaceOpen}
          onOpenChange={setIsCreateWorkspaceOpen}
          onCreateWorkspace={handleCreateWorkspaceAndNavigate}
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