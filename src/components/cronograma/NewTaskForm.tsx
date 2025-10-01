import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { PlusCircle, Sparkles, Loader2 } from 'lucide-react';
import { Goal, priorityConfig } from './types';

interface NewTaskFormProps {
  novaTarefa: {
    titulo: string;
    descricao: string;
    data: string;
    hora: string;
    prioridade: 'alta' | 'media' | 'baixa';
    categoria: string;
    recorrente: boolean;
    goal_id: string | null;
  };
  onNovaTarefaChange: (value: any) => void;
  onAddTask: () => void;
  onAiSuggestion: () => void;
  isAiLoading: boolean;
  categorias: string[];
  goals: Goal[];
}

export const NewTaskForm: React.FC<NewTaskFormProps> = ({
  novaTarefa,
  onNovaTarefaChange,
  onAddTask,
  onAiSuggestion,
  isAiLoading,
  categorias,
  goals,
}) => {
  const handleInputChange = (field: string, value: any) => {
    onNovaTarefaChange((prev: any) => ({ ...prev, [field]: value }));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <PlusCircle className="w-5 h-5 mr-2 text-blue-600" />
          Nova Tarefa
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative">
          <Input
            placeholder="Título da Tarefa"
            value={novaTarefa.titulo}
            onChange={(e) => handleInputChange('titulo', e.target.value)}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
            onClick={onAiSuggestion}
            disabled={isAiLoading}
            title="Gerar subtarefas com IA"
          >
            {isAiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-yellow-500" />}
          </Button>
        </div>
        <Textarea
          placeholder="Descrição (opcional)"
          value={novaTarefa.descricao}
          onChange={(e) => handleInputChange('descricao', e.target.value)}
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            type="date"
            value={novaTarefa.data}
            onChange={(e) => handleInputChange('data', e.target.value)}
            disabled={novaTarefa.recorrente}
          />
          <Input
            type="time"
            value={novaTarefa.hora}
            onChange={(e) => handleInputChange('hora', e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Select value={novaTarefa.prioridade} onValueChange={(v) => handleInputChange('prioridade', v)}>
            <SelectTrigger><SelectValue placeholder="Prioridade" /></SelectTrigger>
            <SelectContent>
              {Object.entries(priorityConfig).map(([key, { label }]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={novaTarefa.categoria} onValueChange={(v) => handleInputChange('categoria', v)}>
            <SelectTrigger><SelectValue placeholder="Categoria" /></SelectTrigger>
            <SelectContent>
              {categorias.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Select 
          value={novaTarefa.goal_id || 'none'} 
          onValueChange={(v) => handleInputChange('goal_id', v === 'none' ? null : v)}
        >
          <SelectTrigger><SelectValue placeholder="Vincular a uma Meta (Opcional)" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Nenhuma</SelectItem>
            {goals.map(goal => <SelectItem key={goal.id} value={goal.id}>{goal.title}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex items-center space-x-2">
          <Checkbox
            id="recorrente"
            checked={novaTarefa.recorrente}
            onCheckedChange={(checked) => handleInputChange('recorrente', checked)}
          />
          <Label htmlFor="recorrente">Tarefa Recorrente (todos os dias)</Label>
        </div>
        <Button onClick={onAddTask} className="w-full">
          Adicionar Tarefa
        </Button>
      </CardContent>
    </Card>
  );
};