import React from 'react';
import { Plus, Sparkles, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { priorities, Goal } from './types';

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
  onNovaTarefaChange: (value: NewTaskFormProps['novaTarefa']) => void;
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
  const handleChange = (field: keyof NewTaskFormProps['novaTarefa'], value: any) => {
    onNovaTarefaChange({ ...novaTarefa, [field]: value });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Plus className="w-5 h-5" />
          Nova Tarefa
        </CardTitle>
        <CardDescription>Adicione uma nova tarefa ao seu cronograma</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Input placeholder="Título da tarefa" value={novaTarefa.titulo} onChange={(e) => handleChange('titulo', e.target.value)} />
        <Textarea placeholder="Descrição (opcional)" value={novaTarefa.descricao} onChange={(e) => handleChange('descricao', e.target.value)} />
        <div className="flex items-center space-x-2">
          <Switch id="tarefa-diaria" checked={novaTarefa.recorrente} onCheckedChange={(c) => handleChange('recorrente', c)} />
          <Label htmlFor="tarefa-diaria">Tarefa Diária</Label>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {!novaTarefa.recorrente && (<Input type="date" value={novaTarefa.data} onChange={(e) => handleChange('data', e.target.value)} />)}
          <Input type="time" value={novaTarefa.hora} onChange={(e) => handleChange('hora', e.target.value)} className={novaTarefa.recorrente ? 'col-span-2' : ''} />
        </div>
        <div className="space-y-2">
          <Label>Prioridade</Label>
          <RadioGroup value={novaTarefa.prioridade} onValueChange={(v) => handleChange('prioridade', v as any)} className="pt-2">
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
        <Select value={novaTarefa.categoria} onValueChange={(v) => handleChange('categoria', v)}>
          <SelectTrigger><SelectValue placeholder="Categoria" /></SelectTrigger>
          <SelectContent>{categorias.map(c => (<SelectItem key={c} value={c}>{c}</SelectItem>))}</SelectContent>
        </Select>
        <Select value={novaTarefa.goal_id || 'none'} onValueChange={(v) => handleChange('goal_id', v === 'none' ? null : v)}>
          <SelectTrigger><SelectValue placeholder="Vincular a uma meta" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Nenhuma meta</SelectItem>
            {goals.map(goal => (
              <SelectItem key={goal.id} value={goal.id}>{goal.title}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Button onClick={onAddTask} className="w-full">
            <Plus className="w-4 h-4 mr-2" />
            Adicionar Tarefa
          </Button>
          <Button onClick={onAiSuggestion} disabled={isAiLoading} variant="outline" size="icon" className="shrink-0">
            {isAiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};