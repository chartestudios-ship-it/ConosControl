import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Tarefa, Anotacao } from './types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Plus, Target, Loader2, Edit, Trash2, CheckCircle, Calendar as CalendarIcon } from 'lucide-react';
import { showError, showSuccess } from '@/utils/toast';
import { format } from 'date-fns';

interface Goal {
  id: string;
  title: string;
  description: string | null;
  target_date: string | null;
  status: 'in_progress' | 'completed';
  workspace_id: string | null;
  tasks: Tarefa[];
  progress: number;
}

interface GoalsTabProps {
  selectedWorkspace: string;
}

export const GoalsTab: React.FC<GoalsTabProps> = ({ selectedWorkspace }) => {
  const { user } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Partial<Goal> | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchGoalsAndTasks = async () => {
      if (!user) return;
      setLoading(true);

      let goalsQuery = supabase.from('goals').select('*');
      let tasksQuery = supabase.from('tarefas').select('*');

      if (selectedWorkspace === 'personal') {
        goalsQuery = goalsQuery.is('workspace_id', null).eq('user_id', user.id);
        tasksQuery = tasksQuery.is('workspace_id', null).eq('user_id', user.id);
      } else {
        goalsQuery = goalsQuery.eq('workspace_id', selectedWorkspace);
        tasksQuery = tasksQuery.eq('workspace_id', selectedWorkspace);
      }

      const [{ data: goalsData, error: goalsError }, { data: tasksData, error: tasksError }] = await Promise.all([
        goalsQuery.order('created_at', { ascending: false }),
        tasksQuery
      ]);

      if (goalsError || tasksError) {
        showError("Erro ao buscar metas ou tarefas.");
        setLoading(false);
        return;
      }

      const processedGoals = goalsData.map(goal => {
        const relatedTasks = tasksData.filter(task => task.goal_id === goal.id);
        const completedTasks = relatedTasks.filter(task => {
          // For recurring tasks, we need a more complex logic, for now, we check if it has any conclusion
          // For non-recurring, we check if the specific date is in conclusions
          return task.recorrente ? task.conclusoes.length > 0 : task.conclusoes.includes(task.data);
        }).length;
        const progress = relatedTasks.length > 0 ? Math.round((completedTasks / relatedTasks.length) * 100) : 0;
        
        return {
          ...goal,
          tasks: relatedTasks,
          progress: progress,
        };
      });

      setGoals(processedGoals);
      setLoading(false);
    };

    fetchGoalsAndTasks();
  }, [user, selectedWorkspace]);

  const handleOpenDialog = (goal: Partial<Goal> | null = null) => {
    setEditingGoal(goal || { title: '', description: '', target_date: null, status: 'in_progress' });
    setIsDialogOpen(true);
  };

  const handleSaveGoal = async () => {
    if (!user || !editingGoal || !editingGoal.title?.trim()) {
      showError("O título da meta é obrigatório.");
      return;
    }
    setIsSaving(true);

    const goalData = {
      title: editingGoal.title,
      description: editingGoal.description,
      target_date: editingGoal.target_date || null,
      status: editingGoal.status,
      user_id: user.id,
      workspace_id: selectedWorkspace === 'personal' ? null : selectedWorkspace,
    };

    let error;
    if (editingGoal.id) {
      // Update
      ({ error } = await supabase.from('goals').update(goalData).eq('id', editingGoal.id));
    } else {
      // Insert
      ({ error } = await supabase.from('goals').insert(goalData));
    }

    if (error) {
      showError("Erro ao salvar a meta.");
    } else {
      showSuccess(`Meta "${goalData.title}" salva com sucesso!`);
      setIsDialogOpen(false);
      setEditingGoal(null);
      // Refresh goals
      const event = new Event('refreshGoals');
      window.dispatchEvent(event);
    }
    setIsSaving(false);
  };
  
  // Effect to listen for refresh event
  useEffect(() => {
    const refresh = () => {
      // A bit of a hack to re-trigger the main fetch
      setLoading(true);
      setTimeout(() => setLoading(false), 10);
    };
    window.addEventListener('refreshGoals', refresh);
    return () => window.removeEventListener('refreshGoals', refresh);
  }, []);


  const handleDeleteGoal = async (goalId: string) => {
    if (!window.confirm("Tem certeza que deseja excluir esta meta? As tarefas associadas não serão excluídas.")) return;
    
    const { error } = await supabase.from('goals').delete().eq('id', goalId);
    if (error) {
      showError("Erro ao excluir a meta.");
    } else {
      showSuccess("Meta excluída.");
      // Refresh goals
      const event = new Event('refreshGoals');
      window.dispatchEvent(event);
    }
  };

  const handleToggleStatus = async (goal: Goal) => {
    const newStatus = goal.status === 'in_progress' ? 'completed' : 'in_progress';
    const { error } = await supabase.from('goals').update({ status: newStatus }).eq('id', goal.id);
    if (error) {
      showError("Erro ao atualizar status da meta.");
    } else {
      showSuccess("Status da meta atualizado.");
      // Refresh goals
      const event = new Event('refreshGoals');
      window.dispatchEvent(event);
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center p-8"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold">Minhas Metas</h2>
          <p className="text-gray-500">Crie e acompanhe seus objetivos de longo prazo.</p>
        </div>
        <Button onClick={() => handleOpenDialog()}>
          <Plus className="w-4 h-4 mr-2" />
          Nova Meta
        </Button>
      </div>

      {goals.length === 0 ? (
        <div className="text-center py-16 text-gray-500 border-2 border-dashed rounded-lg">
          <Target className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-semibold">Nenhuma meta encontrada</h3>
          <p className="text-sm">Comece a criar suas metas para organizar seus objetivos.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {goals.map(goal => (
            <Card key={goal.id} className={`flex flex-col ${goal.status === 'completed' ? 'bg-gray-50' : ''}`}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <CardTitle className={`text-lg ${goal.status === 'completed' ? 'text-gray-500 line-through' : ''}`}>{goal.title}</CardTitle>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenDialog(goal)}><Edit className="w-4 h-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-700" onClick={() => handleDeleteGoal(goal.id)}><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </div>
                {goal.target_date && (
                  <CardDescription className="flex items-center gap-1 text-xs">
                    <CalendarIcon className="w-3 h-3" />
                    Prazo: {format(new Date(goal.target_date + 'T00:00:00'), 'dd/MM/yyyy')}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent className="flex-grow">
                {goal.description && <p className="text-sm text-gray-600 mb-4">{goal.description}</p>}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-medium text-gray-700">Progresso</span>
                    <span className="text-xs font-semibold">{goal.progress}%</span>
                  </div>
                  <Progress value={goal.progress} />
                  <p className="text-xs text-gray-500 mt-1">{goal.tasks.length} tarefas vinculadas</p>
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  variant={goal.status === 'completed' ? 'outline' : 'default'} 
                  className="w-full"
                  onClick={() => handleToggleStatus(goal)}
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  {goal.status === 'completed' ? 'Reabrir Meta' : 'Concluir Meta'}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {editingGoal && (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingGoal.id ? 'Editar Meta' : 'Criar Nova Meta'}</DialogTitle>
              <DialogDescription>Defina os detalhes da sua meta para começar a acompanhar.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="goal-title">Título da Meta</Label>
                <Input id="goal-title" value={editingGoal.title} onChange={(e) => setEditingGoal(g => ({...g, title: e.target.value}))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="goal-desc">Descrição (Opcional)</Label>
                <Textarea id="goal-desc" value={editingGoal.description || ''} onChange={(e) => setEditingGoal(g => ({...g, description: e.target.value}))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="goal-date">Data Alvo (Opcional)</Label>
                <Input id="goal-date" type="date" value={editingGoal.target_date || ''} onChange={(e) => setEditingGoal(g => ({...g, target_date: e.target.value}))} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
              <Button onClick={handleSaveGoal} disabled={isSaving}>
                {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Salvar Meta
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};