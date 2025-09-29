"use client";

import React, { useState } from 'react';
import { Calendar, Clock, Plus, CheckSquare, Square } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { showSuccess, showError } from '@/utils/toast';

interface Tarefa {
  id: string;
  titulo: string;
  descricao: string;
  data: string;
  hora: string;
  concluida: boolean;
  prioridade: 'alta' | 'media' | 'baixa';
}

const Cronograma = () => {
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [novaTarefa, setNovaTarefa] = useState({
    titulo: '',
    descricao: '',
    data: new Date().toISOString().split('T')[0],
    hora: '09:00',
    prioridade: 'media' as const
  });

  const adicionarTarefa = () => {
    if (!novaTarefa.titulo.trim()) {
      showError('Por favor, insira um título para a tarefa');
      return;
    }

    const tarefa: Tarefa = {
      id: Date.now().toString(),
      ...novaTarefa,
      concluida: false
    };

    setTarefas([...tarefas, tarefa]);
    setNovaTarefa({
      titulo: '',
      descricao: '',
      data: new Date().toISOString().split('T')[0],
      hora: '09:00',
      prioridade: 'media'
    });
    showSuccess('Tarefa adicionada com sucesso!');
  };

  const toggleConclusao = (id: string) => {
    setTarefas(tarefas.map(tarefa =>
      tarefa.id === id
        ? { ...tarefa, concluida: !tarefa.concluida }
        : tarefa
    ));
  };

  const removerTarefa = (id: string) => {
    setTarefas(tarefas.filter(tarefa => tarefa.id !== id));
    showSuccess('Tarefa removida!');
  };

  const tarefasPorData = tarefas.reduce((acc, tarefa) => {
    const data = tarefa.data;
    if (!acc[data]) {
      acc[data] = [];
    }
    acc[data].push(tarefa);
    return acc;
  }, {} as Record<string, Tarefa[]>);

  const datasOrdenadas = Object.keys(tarefasPorData).sort();

  const getCorPrioridade = (prioridade: string) => {
    switch (prioridade) {
      case 'alta': return 'bg-red-100 text-red-800 border-red-200';
      case 'media': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'baixa': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Cronograma de Produtividade</h1>
            <p className="text-gray-600">Organize suas tarefas e aumente sua produtividade</p>
          </div>
          <div className="flex items-center space-x-2">
            <Calendar className="w-8 h-8 text-blue-600" />
            <span className="text-2xl font-semibold">{new Date().toLocaleDateString('pt-BR')}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Formulário de Nova Tarefa */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Nova Tarefa
              </CardTitle>
              <CardDescription>Adicione uma nova tarefa ao seu cronograma</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                placeholder="Título da tarefa"
                value={novaTarefa.titulo}
                onChange={(e) => setNovaTarefa({...novaTarefa, titulo: e.target.value})}
              />
              <Textarea
                placeholder="Descrição (opcional)"
                value={novaTarefa.descricao}
                onChange={(e) => setNovaTarefa({...novaTarefa, descricao: e.target.value})}
              />
              <div className="grid grid-cols-2 gap-4">
                <Input
                  type="date"
                  value={novaTarefa.data}
                  onChange={(e) => setNovaTarefa({...novaTarefa, data: e.target.value})}
                />
                <Input
                  type="time"
                  value={novaTarefa.hora}
                  onChange={(e) => setNovaTarefa({...novaTarefa, hora: e.target.value})}
                />
              </div>
              <select
                className="w-full p-2 border rounded-md"
                value={novaTarefa.prioridade}
                onChange={(e) => setNovaTarefa({...novaTarefa, prioridade: e.target.value as 'alta' | 'media' | 'baixa'})}
              >
                <option value="alta">Alta Prioridade</option>
                <option value="media">Média Prioridade</option>
                <option value="baixa">Baixa Prioridade</option>
              </select>
              <Button onClick={adicionarTarefa} className="w-full">
                <Plus className="w-4 h-4 mr-2" />
                Adicionar Tarefa
              </Button>
            </CardContent>
          </Card>

          {/* Visualização do Cronograma */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Cronograma
              </CardTitle>
              <CardDescription>
                {tarefas.length} tarefa{tarefas.length !== 1 ? 's' : ''} programada{tarefas.length !== 1 ? 's' : ''}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {datasOrdenadas.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>Nenhuma tarefa programada</p>
                  <p className="text-sm">Adicione tarefas para ver seu cronograma</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {datasOrdenadas.map(data => (
                    <div key={data} className="border-b pb-4 last:border-b-0">
                      <h3 className="font-semibold text-lg mb-3 text-gray-900">
                        {new Date(data).toLocaleDateString('pt-BR', {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long'
                        })}
                      </h3>
                      <div className="space-y-2">
                        {tarefasPorData[data].map(tarefa => (
                          <div
                            key={tarefa.id}
                            className={`p-3 border rounded-lg flex items-center justify-between ${
                              tarefa.concluida ? 'bg-green-50 border-green-200' : 'bg-white'
                            }`}
                          >
                            <div className="flex items-center gap-3 flex-1">
                              <button
                                onClick={() => toggleConclusao(tarefa.id)}
                                className={`p-1 rounded ${
                                  tarefa.concluida
                                    ? 'text-green-600 bg-green-100'
                                    : 'text-gray-400 hover:text-gray-600'
                                }`}
                              >
                                {tarefa.concluida ? (
                                  <CheckSquare className="w-5 h-5" />
                                ) : (
                                  <Square className="w-5 h-5" />
                                )}
                              </button>
                              <div className="flex-1 min-w-0">
                                <div className={`font-medium ${tarefa.concluida ? 'line-through text-gray-500' : 'text-gray-900'}`}>
                                  {tarefa.titulo}
                                </div>
                                {tarefa.descricao && (
                                  <div className="text-sm text-gray-600 truncate">
                                    {tarefa.descricao}
                                  </div>
                                )}
                                <div className="text-xs text-gray-500 mt-1">
                                  {tarefa.hora}
                                </div>
                              </div>
                              <Badge className={getCorPrioridade(tarefa.prioridade)}>
                                {tarefa.prioridade}
                              </Badge>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removerTarefa(tarefa.id)}
                              className="ml-2 text-red-600 hover:text-red-800 hover:bg-red-50"
                            >
                              ×
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Cronograma;