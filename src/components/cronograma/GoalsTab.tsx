import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Plus, Target, Loader2, Edit, Trash2, CheckCircle, Calendar as CalendarIcon, Check, Trophy, Award, Medal, Star } from 'lucide-react';
import { showError, showSuccess } from '@/utils/toast';
import { format, differenceInDays, startOfDay } from 'date-fns';
import { CongratsDialog } from './CongratsDialog';

interface Goal {
  id: string;
  title: string;
  description: string | null;
  target_date: string;
  status: 'in_progress' | 'completed';
  workspace_id: string | null;
  progress: number;
  last_progress_date: string | null;
  created_at: string;
}

const trophies = [
  { Icon: Trophy, color: 'text-yellow-500' },
  { Icon: Award, color: 'text-indigo-500' },
  { Icon: Medal, color: 'text-green-500' },
  { Icon: Star, color: 'text-orange-500' },
];

export const GoalsTab: React.FC = () => {
  const { user } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Partial<Goal> | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isCongratsOpen, setIsCongratsOpen] = useState(false);
  const [congratsData, setCongratsData] = useState({ title: '', phrase: '' });

  const fetchGoals = async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('goals')
      .select('*')
      .is('workspace_id', null)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      showError("Erro ao buscar metas.");
    } else {
      setGoals(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchGoals();
  }, [user]);

  const handleOpenDialog = (goal: Partial<Goal> | null = null) => {
    setEditingGoal(goal || { title: '', description: '', target_date: '', status: 'in_progress' });
    setIsDialogOpen(true);
  };

  const handleSaveGoal = async () => {
    if (!user || !editingGoal || !editingGoal.title?.trim() || !editingGoal.target_date) {
      showError("Título e Data Alvo são obrigatórios.");
      return;
    }
    setIsSaving(true);

    const goalData = {
      title: editingGoal.title,
      description: editingGoal.description,
      target_date: editingGoal.target_date,
      status: editingGoal.status || 'in_progress',
      user_id: user.id,
      workspace_id: null,
      progress: editingGoal.progress || 0,
    };

    const { error } = editingGoal.id
      ? await supabase.from('goals').update(goalData).eq('id', editingGoal.id)
      : await supabase.from('goals').insert(goalData);

    if (error) {
      showError("Erro ao salvar a meta.");
    } else {
      showSuccess(`Meta salva com sucesso!`);
      setIsDialogOpen(false);
      setEditingGoal(null);
      fetchGoals();
    }
    setIsSaving(false);
  };

  const handleDeleteGoal = async (goalId: string) => {
    if (!window.confirm("Tem certeza que deseja excluir esta meta?")) return;
    const { error } = await supabase.from('goals').delete().eq('id', goalId);
    if (error) showError("Erro ao excluir a meta.");
    else {
      showSuccess("Meta excluída.");
      fetchGoals();
    }
  };

  const handleRegisterProgress = async (goal: Goal) => {
    const today = format(new Date(), 'yyyy-MM-dd');
    if (goal.last_progress_date === today) {
      showError("Progresso já registrado hoje para esta meta.");
      return;
    }

    if (!goal.target_date) {
      showError("A meta precisa de uma data alvo para registrar o progresso.");
      return;
    }

    if (!goal.created_at) {
      showError("A data de criação da meta é inválida. Por favor, edite e salve a meta novamente para poder registrar o progresso.");
      return;
    }

    const startDate = new Date(goal.created_at);
    const targetDate = new Date(goal.target_date + 'T00:00:00');
    const totalDays = differenceInDays(targetDate, startDate) + 1;
    
    const increment = totalDays > 0 ? 100 / totalDays : 100;
    
    const currentProgress = goal.progress || 0;
    let newProgress = Math.min(currentProgress + increment, 100);
    const isCompleted = newProgress >= 100;

    if (isCompleted) {
      newProgress = 100;
    }

    const { error } = await supabase.from('goals').update({
      progress: newProgress,
      last_progress_date: today,
      status: isCompleted ? 'completed' : 'in_progress'
    }).eq('id', goal.id);

    if (error) {
      showError("Erro ao registrar progresso.");
    } else {
      showSuccess("Progresso registrado!");
      if (isCompleted) {
        // Show dialog immediately with a placeholder
        setCongratsData({ title: goal.title, phrase: "Gerando uma mensagem especial..." });
        setIsCongratsOpen(true);

        // Asynchronously fetch the motivational phrase
        supabase.functions.invoke('generate-motivation', {
          body: { goalTitle: goal.title },
        }).then(({ data, error: funcError }) => {
          if (funcError) {
            // If there's an error, set a default fallback phrase
            setCongratsData({ title: goal.title, phrase: "Seu esforço te levou à vitória. Parabéns!" });
          } else {
            // On success, update the dialog with the AI-generated phrase
            setCongratsData({ title: goal.title, phrase: data.phrase });
          }
        });
      }
      fetchGoals();
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center p-8"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  const todayStr = format(startOfDay(new Date()), 'yyyy-MM-dd');
  const inProgressGoals = goals.filter(g => g.status === 'in_progress');
  const completedGoals = goals.filter(g => g.status === 'completed');

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold">Minhas Metas</h2>
          <p className="text-gray-500">Acompanhe seu progresso diário em direção aos seus objetivos.</p>
        </div>
        <Button onClick={() => handleOpenDialog()}>
          <Plus className="w-4 h-4 mr-2" />
          Nova Meta
        </Button>
      </div>

      {inProgressGoals.length === 0 ? (
        <div className="text-center py-16 text-gray-500 border-2 border-dashed rounded-lg">
          <Target className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-semibold">Nenhuma meta em andamento</h3>
          <p className="text-sm">Crie sua primeira meta e defina uma data alvo para começar.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {inProgressGoals.map(goal => (
            <Card key={goal.id} className="flex flex-col">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{goal.title}</CardTitle>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenDialog(goal)}><Edit className="w-4 h-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-700" onClick={() => handleDeleteGoal(goal.id)}><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </div>
                <CardDescription className="flex items-center gap-1 text-xs">
                  <CalendarIcon className="w-3 h-3" />
                  Prazo: {goal.target_date ? format(new Date(goal.target_date + 'T00:00:00'), 'dd/MM/yyyy') : 'Não definido'}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-grow">
                {goal.description && <p className="text-sm text-gray-600 mb-4">{goal.description}</p>}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-medium text-gray-700">Progresso</span>
                    <span className="text-xs font-semibold">{Math.floor(goal.progress)}%</span>
                  </div>
                  <Progress value={goal.progress} />
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  className="w-full"
                  onClick={() => handleRegisterProgress(goal)}
                  disabled={goal.last_progress_date === todayStr}
                >
                  <Check className="w-4 h-4 mr-2" />
                  {goal.last_progress_date === todayStr ? 'Progresso Registrado Hoje' : 'Registrar Progresso de Hoje'}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <div className="mt-12 pt-8 border-t">
        <h3 className="text-2xl font-bold mb-6">Histórico de Conquistas</h3>
        {completedGoals.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Trophy className="w-10 h-10 mx-auto mb-3 text-gray-300" />
            <p>Nenhuma meta concluída ainda.</p>
            <p className="text-sm">Continue progredindo para encher sua galeria de troféus!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {completedGoals.map((goal, index) => {
              const { Icon, color } = trophies[index % trophies.length];
              return (
                <Card key={goal.id} className="bg-gray-50">
                  <CardContent className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-4">
                      <Icon className={`w-8 h-8 ${color}`} />
                      <div>
                        <p className="font-semibold text-gray-700 line-through">{goal.title}</p>
                        <p className="text-sm text-gray-500">
                          Concluída em: {goal.target_date ? format(new Date(goal.target_date + 'T00:00:00'), 'dd/MM/yyyy') : 'Data não definida'}
                        </p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700" onClick={() => handleDeleteGoal(goal.id)}>
                      <Trash2 className="w-5 h-5" />
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {editingGoal && (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingGoal.id ? 'Editar Meta' : 'Criar Nova Meta'}</DialogTitle>
              <DialogDescription>Defina os detalhes e a data final da sua meta.</DialogDescription>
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
                <Label htmlFor="goal-date">Data Alvo</Label>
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

      <CongratsDialog 
        isOpen={isCongratsOpen}
        onOpenChange={setIsCongratsOpen}
        goalTitle={congratsData.title}
        motivationalPhrase={congratsData.phrase}
      />
    </div>
  );
};