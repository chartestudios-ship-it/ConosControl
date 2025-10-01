import React from 'react';
import { Calendar, Clock, CheckSquare, Square, Repeat, Play, Pause, Edit3, X } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tarefa, priorityConfig } from './types';

interface TaskListProps {
  tarefasPorData: Record<string, Tarefa[]>;
  datasOrdenadas: string[];
  totalTarefasEncontradas: number;
  onToggleConclusao: (id: string, data: string) => void;
  onRemoveTarefa: (id: string) => void;
  onEditTarefa: (tarefa: Tarefa) => void;
  onTimerToggle: (taskId: string, date: string) => void;
  activeTimer: { taskId: string; date: string } | null;
  formatarSegundos: (s: number) => string;
}

export const TaskList: React.FC<TaskListProps> = ({
  tarefasPorData,
  datasOrdenadas,
  totalTarefasEncontradas,
  onToggleConclusao,
  onRemoveTarefa,
  onEditTarefa,
  onTimerToggle,
  activeTimer,
  formatarSegundos,
}) => {
  return (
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
              const isConcluida = (t: Tarefa) => t.conclusoes.includes(data);
              return (
                <div key={data} className="border-b pb-4 last:border-b-0">
                  <h3 className="font-semibold text-lg mb-3 text-gray-900">
                    {new Date(data + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
                  </h3>
                  <div className="space-y-3">
                    {tarefasPorData[data].map(tarefa => {
                      const tempoDoDia = tarefa.tempoGasto[data] || 0;
                      const isTimerActive = activeTimer?.taskId === tarefa.id && activeTimer?.date === data;
                      let tempoExibido = tempoDoDia;
                      if (isTimerActive && tarefa.timerInicio) {
                        tempoExibido += Math.floor((Date.now() - tarefa.timerInicio) / 1000);
                      }
                      return (
                        <div key={tarefa.id} className={`p-4 border rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between ${isConcluida(tarefa) ? 'bg-green-50 border-green-200' : 'bg-white'}`}>
                          <div className="flex items-start gap-3 flex-1 w-full">
                            <button onClick={() => onToggleConclusao(tarefa.id, data)} className={`p-1 rounded mt-1 ${isConcluida(tarefa) ? 'text-green-600 bg-green-100' : 'text-gray-400 hover:text-gray-600'}`}>
                              {isConcluida(tarefa) ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                            </button>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                {tarefa.recorrente && <Repeat className="w-4 h-4 text-blue-500" />}
                                <div className={`font-medium ${isConcluida(tarefa) ? 'line-through text-gray-500' : 'text-gray-900'}`}>{tarefa.titulo}</div>
                              </div>
                              {tarefa.descricao && (<div className="text-sm text-gray-600 mt-1 whitespace-pre-wrap">{tarefa.descricao}</div>)}
                              <div className="flex flex-wrap items-center gap-2 mt-2">
                                <div className="text-xs text-gray-500 flex items-center"><Clock className="w-3 h-3 mr-1" />{tarefa.hora}</div>
                                <Badge className={priorityConfig[tarefa.prioridade].badge}>
                                  <span className={`w-2 h-2 mr-1.5 rounded-full ${priorityConfig[tarefa.prioridade].color}`}></span>
                                  {priorityConfig[tarefa.prioridade].label}
                                </Badge>
                                <Badge variant="outline">{tarefa.categoria}</Badge>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center shrink-0 self-end sm:self-center mt-2 sm:mt-0">
                            <div className="text-sm text-gray-600 font-mono w-20 text-center">{formatarSegundos(tempoExibido)}</div>
                            <Button variant="ghost" size="sm" onClick={() => onTimerToggle(tarefa.id, data)} className={isTimerActive ? "text-yellow-600 hover:text-yellow-800" : "text-green-600 hover:text-green-800"}>
                              {isTimerActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => onEditTarefa({ ...tarefa })} className="text-blue-600 hover:text-blue-800 hover:bg-blue-50">
                              <Edit3 className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => onRemoveTarefa(tarefa.id)} className="text-red-600 hover:text-red-800 hover:bg-red-50">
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
  );
};