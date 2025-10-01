import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tarefa, priorities, Goal } from './types';

interface EditTaskDialogProps {
  tarefaEmEdicao: Tarefa | null;
  onTarefaEmEdicaoChange: (tarefa: Tarefa | null) => void;
  onSalvarEdicao: () => void;
  categorias: string[];
  goals: Goal[];
}

export const EditTaskDialog: React.FC<EditTaskDialogProps> = ({
  tarefaEmEdicao,
  onTarefaEmEdicaoChange,
  onSalvarEdicao,
  categorias,
  goals,
}) => {
  if (!tarefaEmEdicao) return null;

  const handleChange = (field: keyof Tarefa, value: any) => {
    onTarefaEmEdicaoChange({ ...tarefaEmEdicao, [field]: value });
  };

  return (
    <Dialog open={!!tarefaEmEdicao} onOpenChange={(isOpen) => !isOpen && onTarefaEmEdicaoChange(null)}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Editar Tarefa</DialogTitle>
          <DialogDescription>Faça alterações na sua tarefa aqui. Clique em salvar quando terminar.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="titulo-edicao">Título</Label>
            <Input id="titulo-edicao" value={tarefaEmEdicao.titulo} onChange={(e) => handleChange('titulo', e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="descricao-edicao">Descrição</Label>
            <Textarea id="descricao-edicao" value={tarefaEmEdicao.descricao} onChange={(e) => handleChange('descricao', e.target.value)} />
          </div>
          <div className="flex items-center space-x-2">
            <Switch id="recorrente-edicao" checked={tarefaEmEdicao.recorrente} onCheckedChange={(c) => handleChange('recorrente', c)} />
            <Label htmlFor="recorrente-edicao">Tarefa Diária</Label>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {!tarefaEmEdicao.recorrente && (<Input type="date" value={tarefaEmEdicao.data} onChange={(e) => handleChange('data', e.target.value)} />)}
            <Input type="time" value={tarefaEmEdicao.hora} onChange={(e) => handleChange('hora', e.target.value)} className={tarefaEmEdicao.recorrente ? 'col-span-2' : ''} />
          </div>
          <div className="space-y-2">
            <Label>Prioridade</Label>
            <RadioGroup value={tarefaEmEdicao.prioridade} onValueChange={(v) => handleChange('prioridade', v as any)} className="pt-2">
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
            <Select value={tarefaEmEdicao.categoria} onValueChange={(v) => handleChange('categoria', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{categorias.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Meta</Label>
            <Select value={tarefaEmEdicao.goal_id || 'none'} onValueChange={(v) => handleChange('goal_id', v === 'none' ? null : v)}>
              <SelectTrigger><SelectValue placeholder="Vincular a uma meta" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhuma meta</SelectItem>
                {goals.map(goal => (
                  <SelectItem key={goal.id} value={goal.id}>{goal.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onTarefaEmEdicaoChange(null)}>Cancelar</Button>
          <Button onClick={onSalvarEdicao}>Salvar Alterações</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};