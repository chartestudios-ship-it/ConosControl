import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Habit, HabitEntry } from './types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Plus, Loader2, Edit, Trash2, ChevronLeft, ChevronRight, Check, Calendar as CalendarIcon } from 'lucide-react';
import { showError, showSuccess } from '@/utils/toast';
import { format, startOfWeek, endOfWeek, addDays, subDays, eachDayOfInterval, getDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';

const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const dayMapping = [0, 1, 2, 3, 4, 5, 6]; // Sunday is 0

export const HabitsTab: React.FC = () => {
  const { user } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Partial<Habit> | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());

  const weekInterval = {
    start: startOfWeek(currentDate, { weekStartsOn: 0 }),
    end: endOfWeek(currentDate, { weekStartsOn: 0 }),
  };
  const daysInWeek = eachDayOfInterval(weekInterval);

  const fetchHabits = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const { data: habitsData, error: habitsError } = await supabase
      .from('habits')
      .select('*')
      .is('workspace_id', null)
      .eq('user_id', user.id)
      .order('created_at');

    if (habitsError) {
      showError("Erro ao buscar hábitos.");
      setLoading(false);
      return;
    }

    const habitIds = habitsData.map(h => h.id);
    const { data: entriesData, error: entriesError } = await supabase
      .from('habit_entries')
      .select('*')
      .in('habit_id', habitIds)
      .gte('entry_date', format(weekInterval.start, 'yyyy-MM-dd'))
      .lte('entry_date', format(weekInterval.end, 'yyyy-MM-dd'));

    if (entriesError) {
      showError("Erro ao buscar registros de hábitos.");
    }

    const habitsWithEntries = habitsData.map(habit => ({
      ...habit,
      entries: entriesData?.filter(e => e.habit_id === habit.id) || [],
    }));

    setHabits(habitsWithEntries);
    setLoading(false);
  }, [user, currentDate]);

  useEffect(() => {
    fetchHabits();
  }, [fetchHabits]);

  const handleOpenDialog = (habit: Partial<Habit> | null = null) => {
    setEditingHabit(habit || { name: '', description: '', frequency_type: 'daily', frequency_days: [] });
    setIsDialogOpen(true);
  };

  const handleSaveHabit = async () => {
    if (!user || !editingHabit || !editingHabit.name?.trim()) {
      showError("O nome do hábito é obrigatório.");
      return;
    }
    setIsSaving(true);

    const habitData = {
      name: editingHabit.name,
      description: editingHabit.description,
      frequency_type: editingHabit.frequency_type,
      frequency_days: editingHabit.frequency_type === 'weekly' ? editingHabit.frequency_days : null,
      user_id: user.id,
      workspace_id: null,
    };

    const { error } = editingHabit.id
      ? await supabase.from('habits').update(habitData).eq('id', editingHabit.id)
      : await supabase.from('habits').insert(habitData);

    if (error) {
      showError("Erro ao salvar o hábito.");
    } else {
      showSuccess(`Hábito salvo com sucesso!`);
      setIsDialogOpen(false);
      setEditingHabit(null);
      fetchHabits();
    }
    setIsSaving(false);
  };

  const handleDeleteHabit = async (habitId: string) => {
    if (!window.confirm("Tem certeza que deseja excluir este hábito e todos os seus registros?")) return;
    const { error } = await supabase.from('habits').delete().eq('id', habitId);
    if (error) showError("Erro ao excluir o hábito.");
    else {
      showSuccess("Hábito excluído.");
      fetchHabits();
    }
  };

  const handleToggleEntry = async (habit: Habit, date: Date) => {
    if (!user) return;
    const dateString = format(date, 'yyyy-MM-dd');
    const existingEntry = habit.entries.find(e => e.entry_date === dateString);

    if (existingEntry) {
      const { error } = await supabase.from('habit_entries').delete().eq('id', existingEntry.id);
      if (error) showError("Erro ao desmarcar hábito.");
    } else {
      const { error } = await supabase.from('habit_entries').insert({
        habit_id: habit.id,
        user_id: user.id,
        entry_date: dateString,
        completed: true,
      });
      if (error) showError("Erro ao marcar hábito.");
    }
    fetchHabits(); // Refresh data
  };

  const isDayActive = (habit: Habit, date: Date) => {
    if (habit.frequency_type === 'daily') return true;
    const dayOfWeek = getDay(date);
    return habit.frequency_days?.includes(dayOfWeek);
  };

  if (loading) {
    return <div className="flex justify-center items-center p-8"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-6">
        <div className="flex items-center gap-2 w-full md:w-auto">
          <Button variant="outline" size="icon" onClick={() => setCurrentDate(subDays(currentDate, 7))}><ChevronLeft /></Button>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="flex-1 md:flex-initial md:w-64 justify-center text-center font-semibold">
                <CalendarIcon className="w-4 h-4 mr-2" />
                <span className="truncate">
                  {format(weekInterval.start, 'dd MMM', { locale: ptBR })} - {format(weekInterval.end, 'dd MMM, yyyy', { locale: ptBR })}
                </span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <CalendarComponent
                mode="single"
                selected={currentDate}
                onSelect={(date) => date && setCurrentDate(date)}
                initialFocus
                locale={ptBR}
              />
            </PopoverContent>
          </Popover>
          <Button variant="outline" size="icon" onClick={() => setCurrentDate(addDays(currentDate, 7))}><ChevronRight /></Button>
        </div>
        <Button onClick={() => handleOpenDialog()} className="w-full md:w-auto">
          <Plus className="w-4 h-4 mr-2" />
          Novo Hábito
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="p-4 text-left font-semibold w-1/3">Hábito</th>
                  {daysInWeek.map(day => (
                    <th key={day.toString()} className="p-4 text-center font-semibold">
                      <div className="flex flex-col items-center">
                        <span>{weekDays[getDay(day)]}</span>
                        <span className="text-sm font-normal">{format(day, 'dd')}</span>
                      </div>
                    </th>
                  ))}
                  <th className="p-4"></th>
                </tr>
              </thead>
              <tbody>
                {habits.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-16 text-gray-500">
                      <p className="font-semibold">Nenhum hábito encontrado.</p>
                      <p className="text-sm">Crie seu primeiro hábito para começar a rastreá-lo.</p>
                    </td>
                  </tr>
                ) : (
                  habits.map(habit => (
                    <tr key={habit.id} className="border-b last:border-none">
                      <td className="p-4 font-medium">{habit.name}</td>
                      {daysInWeek.map(day => {
                        const isActive = isDayActive(habit, day);
                        const isCompleted = habit.entries.some(e => e.entry_date === format(day, 'yyyy-MM-dd'));
                        return (
                          <td key={day.toString()} className="p-4 text-center">
                            {isActive && (
                              <Button
                                variant={isCompleted ? 'default' : 'outline'}
                                size="icon"
                                className={`h-8 w-8 rounded-full ${isCompleted ? 'bg-green-500 hover:bg-green-600' : 'border-slate-300 hover:bg-slate-100'}`}
                                onClick={() => handleToggleEntry(habit, day)}
                              >
                                {isCompleted && <Check className="w-5 h-5" />}
                              </Button>
                            )}
                          </td>
                        );
                      })}
                      <td className="p-4 text-right">
                        <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(habit)}><Edit className="w-4 h-4" /></Button>
                        <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700" onClick={() => handleDeleteHabit(habit.id)}><Trash2 className="w-4 h-4" /></Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {editingHabit && (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingHabit.id ? 'Editar Hábito' : 'Criar Novo Hábito'}</DialogTitle>
              <DialogDescription>Defina os detalhes do seu hábito.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="habit-name">Nome</Label>
                <Input id="habit-name" value={editingHabit.name} onChange={(e) => setEditingHabit(h => ({...h, name: e.target.value}))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="habit-desc">Descrição (Opcional)</Label>
                <Textarea id="habit-desc" value={editingHabit.description || ''} onChange={(e) => setEditingHabit(h => ({...h, description: e.target.value}))} />
              </div>
              <div className="space-y-2">
                <Label>Frequência</Label>
                <RadioGroup value={editingHabit.frequency_type} onValueChange={(v) => setEditingHabit(h => ({...h, frequency_type: v as any}))}>
                  <div className="flex items-center space-x-2"><RadioGroupItem value="daily" id="daily" /><Label htmlFor="daily">Diariamente</Label></div>
                  <div className="flex items-center space-x-2"><RadioGroupItem value="weekly" id="weekly" /><Label htmlFor="weekly">Dias Específicos</Label></div>
                </RadioGroup>
              </div>
              {editingHabit.frequency_type === 'weekly' && (
                <div className="space-y-2">
                  <Label>Selecione os dias</Label>
                  <ToggleGroup type="multiple" value={editingHabit.frequency_days?.map(String) || []} onValueChange={(v) => setEditingHabit(h => ({...h, frequency_days: v.map(Number)}))}>
                    {weekDays.map((day, index) => (
                      <ToggleGroupItem key={day} value={String(dayMapping[index])}>{day}</ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
              <Button onClick={handleSaveHabit} disabled={isSaving}>
                {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Salvar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};