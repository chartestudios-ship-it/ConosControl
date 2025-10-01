import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Tarefa } from '@/components/cronograma/types';

export const useTimer = (
  tarefas: Tarefa[],
  setTarefas: React.Dispatch<React.SetStateAction<Tarefa[]>>
) => {
  const [activeTimer, setActiveTimer] = useState<{ taskId: string; date: string } | null>(null);
  const [tick, setTick] = useState(0); // Used to force re-render

  useEffect(() => {
    if (activeTimer) {
      const interval = setInterval(() => setTick(prev => prev + 1), 1000);
      return () => clearInterval(interval);
    }
  }, [activeTimer]);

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
      // Stop the currently active timer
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

      // If the clicked timer was the active one, we just stop it
      if (activeTimer && activeTimer.taskId === taskId) {
        setActiveTimer(null);
        return newTarefas;
      }

      // Otherwise, start a new timer
      const targetTaskIndex = newTarefas.findIndex(t => t.id === taskId);
      if (targetTaskIndex !== -1) {
        newTarefas[targetTaskIndex] = { ...newTarefas[targetTaskIndex], timerInicio: Date.now() };
        setActiveTimer({ taskId, date });
      }
      return newTarefas;
    });
  };

  return { activeTimer, handleTimerToggle };
};