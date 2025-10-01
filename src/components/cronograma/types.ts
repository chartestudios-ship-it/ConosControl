import { DateRange } from 'react-day-picker';

export interface Tarefa {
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
  workspace_id: string | null;
  goal_id: string | null;
}

export interface Anexo {
  type: 'link' | 'image' | 'video' | 'file';
  url: string;
  name: string;
}

export interface Anotacao {
  id: string;
  titulo: string;
  conteudo: string;
  data: string;
  categoria: string;
  anexos: Anexo[] | null;
  workspace_id: string | null;
  goal_id: string | null;
}

export interface Goal {
  id: string;
  title: string;
  description: string | null;
  target_date: string | null;
  status: 'in_progress' | 'completed';
  workspace_id: string | null;
}

export interface Habit {
  id: string;
  name: string;
  description: string | null;
  frequency_type: 'daily' | 'weekly';
  frequency_days: number[] | null;
  workspace_id: string | null;
  entries: HabitEntry[];
  user_id: string;
}

export interface HabitEntry {
  id: string;
  habit_id: string;
  entry_date: string;
  completed: boolean;
}

export interface Relatorio {
  periodo: string;
  totalTarefas: number;
  tarefasConcluidas: number;
  tarefasPendentes: number;
  taxaConclusao: number;
  tempoTotal: number;
  categorias: Record<string, number>;
}

export interface Profile {
  firstName: string;
  lastName: string;
  avatarUrl: string;
}

export interface Workspace {
  id: string;
  name: string;
  owner_id: string;
}

export interface Filtro {
  status: string;
  prioridade: string;
  categoria: string;
  busca: string;
}

export const priorities = [
  { value: 'alta' as const, label: 'Alta Prioridade', color: 'bg-red-500' },
  { value: 'media' as const, label: 'Média Prioridade', color: 'bg-yellow-500' },
  { value: 'baixa' as const, label: 'Baixa Prioridade', color: 'bg-green-500' },
];

export const priorityConfig = {
  alta: { label: 'Alta', color: 'bg-red-500', badge: 'bg-red-100 text-red-800 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800' },
  media: { label: 'Média', color: 'bg-yellow-500', badge: 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-950 dark:text-yellow-300 dark:border-yellow-800' },
  baixa: { label: 'Baixa', color: 'bg-green-500', badge: 'bg-green-100 text-green-800 border-green-200 dark:bg-green-950 dark:text-green-300 dark:border-green-800' },
};