"use client";

import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  Plus, 
  CheckSquare, 
  Square, 
  BarChart3, 
  StickyNote, 
  TrendingUp, 
  Target,
  Filter,
  Search,
  Edit3,
  Save,
  X
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { showSuccess, showError } from '@/utils/toast';

interface Tarefa {
  id: string;
  titulo: string;
  descricao: string;
  data: string;
  hora: string;
  concluida: boolean;
  prioridade: 'alta' | 'media' | 'baixa';
  categoria: string;
  tempoGasto?: number; // em minutos
}

interface Anotacao {
  id: string;
  titulo: string;
  conteudo: string;
  data: string;
  categoria: string;
}

interface Relatorio {
  periodo: string;
  totalTarefas: number;
  tarefasConcluidas: number;
  tarefasPendentes: number;
  taxaConclusao: number;
  tempoTotal: number; // em minutos
  categorias: Record<string, number>;
}

const Cronograma = () => {
  const [tarefas, setTarefas] = useState<Tarefa[]>(() => {
    const saved = localStorage.getItem('tarefas');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [anotacoes, setAnotacoes] = useState<Anotacao[]>(() => {
    const saved = localStorage.getItem('anotacoes');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [novaTarefa, setNovaTarefa] = useState({
    titulo: '',
    descricao: '',
    data: new Date().toISOString().split('T')[0],
    hora: '09:00',
    prioridade: 'media' as const,
    categoria: 'Trabalho'
  });
  
  const [novaAnotacao, setNovaAnotacao] = useState({
    titulo: '',
    conteudo: '',
    categoria: 'Geral'
  });
  
  const [filtro, setFiltro] = useState({
    status: 'todas',
    prioridade: 'todas',
    categoria: 'todas',
    busca: ''
  });
  
  const [editandoAnotacao, setEditandoAnotacao] = useState<string | null>(null);
  const [conteudoEditando, setConteudoEditando] = useState('');
  
  const [categorias] = useState(['Trabalho', 'Estudo', 'Pessoal', 'Saúde', 'Lazer']);
  const [categoriasAnotacoes] = useState(['Geral', 'Ideias', 'Reuniões', 'Projetos', 'Metas']);

  // Salvar no localStorage sempre que houver mudanças
  useEffect(() => {
    localStorage.setItem('tarefas', JSON.stringify(tarefas));
  }, [tarefas]);

  useEffect(() => {
    localStorage.setItem('anotacoes', JSON.stringify(anotacoes));
  }, [anotacoes]);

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
      prioridade: 'media',
      categoria: 'Trabalho'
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

  const adicionarAnotacao = () => {
    if (!novaAnotacao.titulo.trim()) {
      showError('Por favor, insira um título para a anotação');
      return;
    }

    const anotacao: Anotacao = {
      id: Date.now().toString(),
      ...novaAnotacao,
      data: new Date().toISOString()
    };

    setAnotacoes([anotacao, ...anotacoes]);
    setNovaAnotacao({
      titulo: '',
      conteudo: '',
      categoria: 'Geral'
    });
    showSuccess('Anotação adicionada com sucesso!');
  };

  const iniciarEdicaoAnotacao = (id: string, conteudo: string) => {
    setEditandoAnotacao(id);
    setConteudoEditando(conteudo);
  };

  const salvarEdicaoAnotacao = (id: string) => {
    setAnotacoes(anotacoes.map(anotacao => 
      anotacao.id === id 
        ? { ...anotacao, conteudo: conteudoEditando } 
        : anotacao
    ));
    setEditandoAnotacao(null);
    setConteudoEditando('');
    showSuccess('Anotação atualizada!');
  };

  const cancelarEdicaoAnotacao = () => {
    setEditandoAnotacao(null);
    setConteudoEditando('');
  };

  const removerAnotacao = (id: string) => {
    setAnotacoes(anotacoes.filter(anotacao => anotacao.id !== id));
    showSuccess('Anotação removida!');
  };

  const filtrarTarefas = () => {
    return tarefas.filter(tarefa => {
      const correspondeStatus = filtro.status === 'todas' || 
        (filtro.status === 'concluidas' && tarefa.concluida) || 
        (filtro.status === 'pendentes' && !tarefa.concluida);
      
      const correspondePrioridade = filtro.prioridade === 'todas' || tarefa.prioridade === filtro.prioridade;
      const correspondeCategoria = filtro.categoria === 'todas' || tarefa.categoria === filtro.categoria;
      const correspondeBusca = filtro.busca === '' || 
        tarefa.titulo.toLowerCase().includes(filtro.busca.toLowerCase()) || 
        tarefa.descricao.toLowerCase().includes(filtro.busca.toLowerCase());
      
      return correspondeStatus && correspondePrioridade && correspondeCategoria && correspondeBusca;
    });
  };

  const tarefasFiltradas = filtrarTarefas();

  const tarefasPorData = tarefasFiltradas.reduce((acc, tarefa) => {
    const data = tarefa.data;
    if (!acc[data]) {
      acc[data] = [];
    }
    acc[data].push(tarefa);
    return acc;
  }, {} as Record<string, Tarefa[]>);

  const datasOrdenadas = Object.keys(tarefasPorData).sort();

  const calcularRelatorio = (): Relatorio => {
    const hoje = new Date();
    const inicioSemana = new Date(hoje);
    inicioSemana.setDate(hoje.getDate() - 7);
    
    const tarefasSemana = tarefas.filter(tarefa => 
      new Date(tarefa.data) >= inicioSemana && new Date(tarefa.data) <= hoje
    );
    
    const totalTarefas = tarefasSemana.length;
    const tarefasConcluidas = tarefasSemana.filter(t => t.concluida).length;
    const tarefasPendentes = totalTarefas - tarefasConcluidas;
    const taxaConclusao = totalTarefas > 0 ? Math.round((tarefasConcluidas / totalTarefas) * 100) : 0;
    const tempoTotal = tarefasSemana.reduce((acc, tarefa) => acc + (tarefa.tempoGasto || 0), 0);
    
    // Agrupar por categoria
    const categorias: Record<string, number> = {};
    tarefasSemana.forEach(tarefa => {
      if (!categorias[tarefa.categoria]) {
        categorias[tarefa.categoria] = 0;
      }
      categorias[tarefa.categoria]++;
    });
    
    return {
      periodo: 'Últimos 7 dias',
      totalTarefas,
      tarefasConcluidas,
      tarefasPendentes,
      taxaConclusao,
      tempoTotal,
      categorias
    };
  };

  const relatorio = calcularRelatorio();

  const getCorPrioridade = (prioridade: string) => {
    switch (prioridade) {
      case 'alta': return 'bg-red-100 text-red-800 border-red-200';
      case 'media': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'baixa': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatarTempo = (minutos: number) => {
    const horas = Math.floor(minutos / 60);
    const mins = minutos % 60;
    return horas > 0 ? `${horas}h ${mins}min` : `${mins}min`;
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 md:mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Cronograma 4.0 - Produtividade Avançada</h1>
            <p className="text-gray-600">Organize suas tarefas, anotações e acompanhe seu desempenho</p>
          </div>
          <div className="flex items-center space-x-2 mt-4 md:mt-0">
            <Calendar className="w-6 h-6 text-blue-600" />
            <span className="text-lg font-semibold">{new Date().toLocaleDateString('pt-BR')}</span>
          </div>
        </div>

        <Tabs defaultValue="cronograma" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="cronograma" className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Cronograma
            </TabsTrigger>
            <TabsTrigger value="anotacoes" className="flex items-center gap-2">
              <StickyNote className="w-4 h-4" />
              Anotações
            </TabsTrigger>
            <TabsTrigger value="relatorios" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Relatórios
            </TabsTrigger>
          </TabsList>

          {/* Aba Cronograma */}
          <TabsContent value="cronograma">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Formulário de Nova Tarefa */}
              <div className="lg:col-span-1">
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
                    <Select
                      value={novaTarefa.prioridade}
                      onValueChange={(value) => setNovaTarefa({...novaTarefa, prioridade: value as 'alta' | 'media' | 'baixa'})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Prioridade" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="alta">Alta Prioridade</SelectItem>
                        <SelectItem value="media">Média Prioridade</SelectItem>
                        <SelectItem value="baixa">Baixa Prioridade</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select
                      value={novaTarefa.categoria}
                      onValueChange={(value) => setNovaTarefa({...novaTarefa, categoria: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Categoria" />
                      </SelectTrigger>
                      <SelectContent>
                        {categorias.map(categoria => (
                          <SelectItem key={categoria} value={categoria}>{categoria}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button onClick={adicionarTarefa} className="w-full">
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Tarefa
                    </Button>
                  </CardContent>
                </Card>

                {/* Filtros */}
                <Card className="mt-6">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Filter className="w-5 h-5" />
                      Filtros
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Input
                      placeholder="Buscar tarefas..."
                      value={filtro.busca}
                      onChange={(e) => setFiltro({...filtro, busca: e.target.value})}
                      className="mb-2"
                    />
                    <Select
                      value={filtro.status}
                      onValueChange={(value) => setFiltro({...filtro, status: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todas">Todas</SelectItem>
                        <SelectItem value="pendentes">Pendentes</SelectItem>
                        <SelectItem value="concluidas">Concluídas</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select
                      value={filtro.prioridade}
                      onValueChange={(value) => setFiltro({...filtro, prioridade: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Prioridade" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todas">Todas</SelectItem>
                        <SelectItem value="alta">Alta</SelectItem>
                        <SelectItem value="media">Média</SelectItem>
                        <SelectItem value="baixa">Baixa</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select
                      value={filtro.categoria}
                      onValueChange={(value) => setFiltro({...filtro, categoria: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Categoria" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todas">Todas</SelectItem>
                        {categorias.map(categoria => (
                          <SelectItem key={categoria} value={categoria}>{categoria}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </CardContent>
                </Card>
              </div>

              {/* Visualização do Cronograma */}
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Clock className="w-5 h-5" />
                      Cronograma
                    </CardTitle>
                    <CardDescription>
                      {tarefasFiltradas.length} tarefa{tarefasFiltradas.length !== 1 ? 's' : ''} encontrada{tarefasFiltradas.length !== 1 ? 's' : ''}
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
                            <div className="space-y-3">
                              {tarefasPorData[data].map(tarefa => (
                                <div
                                  key={tarefa.id}
                                  className={`p-4 border rounded-lg flex items-start justify-between ${
                                    tarefa.concluida ? 'bg-green-50 border-green-200' : 'bg-white'
                                  }`}
                                >
                                  <div className="flex items-start gap-3 flex-1">
                                    <button
                                      onClick={() => toggleConclusao(tarefa.id)}
                                      className={`p-1 rounded mt-1 ${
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
                                        <div className="text-sm text-gray-600 mt-1">
                                          {tarefa.descricao}
                                        </div>
                                      )}
                                      <div className="flex flex-wrap items-center gap-2 mt-2">
                                        <div className="text-xs text-gray-500 flex items-center">
                                          <Clock className="w-3 h-3 mr-1" />
                                          {tarefa.hora}
                                        </div>
                                        <Badge className={getCorPrioridade(tarefa.prioridade)}>
                                          {tarefa.prioridade}
                                        </Badge>
                                        <Badge variant="outline">
                                          {tarefa.categoria}
                                        </Badge>
                                      </div>
                                    </div>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removerTarefa(tarefa.id)}
                                    className="ml-2 text-red-600 hover:text-red-800 hover:bg-red-50"
                                  >
                                    <X className="w-4 h-4" />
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
          </TabsContent>

          {/* Aba Anotações */}
          <TabsContent value="anotacoes">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Formulário de Nova Anotação */}
              <div className="lg:col-span-1">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Plus className="w-5 h-5" />
                      Nova Anotação
                    </CardTitle>
                    <CardDescription>Adicione uma nova anotação para registrar ideias</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Input
                      placeholder="Título da anotação"
                      value={novaAnotacao.titulo}
                      onChange={(e) => setNova<dyad-write path="src/pages/Cronograma.tsx" description="Versão 4.0 do sistema de cronograma com relatórios, anotações e mais funcionalidades">
"use client";

import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  Plus, 
  CheckSquare, 
  Square, 
  BarChart3, 
  StickyNote, 
  TrendingUp, 
  Target,
  Filter,
  Search,
  Edit3,
  Save,
  X,
  Trash2
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { showSuccess, showError } from '@/utils/toast';

interface Tarefa {
  id: string;
  titulo: string;
  descricao: string;
  data: string;
  hora: string;
  concluida: boolean;
  prioridade: 'alta' | 'media' | 'baixa';
  categoria: string;
  tempoGasto?: number; // em minutos
}

interface Anotacao {
  id: string;
  titulo: string;
  conteudo: string;
  data: string;
  categoria: string;
}

interface Relatorio {
  periodo: string;
  totalTarefas: number;
  tarefasConcluidas: number;
  tarefasPendentes: number;
  taxaConclusao: number;
  tempoTotal: number; // em minutos
  categorias: Record<string, number>;
}

const Cronograma = () => {
  const [tarefas, setTarefas] = useState<Tarefa[]>(() => {
    const saved = localStorage.getItem('tarefas');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [anotacoes, setAnotacoes] = useState<Anotacao[]>(() => {
    const saved = localStorage.getItem('anotacoes');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [novaTarefa, setNovaTarefa] = useState({
    titulo: '',
    descricao: '',
    data: new Date().toISOString().split('T')[0],
    hora: '09:00',
    prioridade: 'media' as const,
    categoria: 'Trabalho'
  });
  
  const [novaAnotacao, setNovaAnotacao] = useState({
    titulo: '',
    conteudo: '',
    categoria: 'Geral'
  });
  
  const [filtro, setFiltro] = useState({
    status: 'todas',
    prioridade: 'todas',
    categoria: 'todas',
    busca: ''
  });
  
  const [editandoAnotacao, setEditandoAnotacao] = useState<string | null>(null);
  const [conteudoEditando, setConteudoEditando] = useState('');
  
  const [categorias] = useState(['Trabalho', 'Estudo', 'Pessoal', 'Saúde', 'Lazer']);
  const [categoriasAnotacoes] = useState(['Geral', 'Ideias', 'Reuniões', 'Projetos', 'Metas']);

  // Salvar no localStorage sempre que houver mudanças
  useEffect(() => {
    localStorage.setItem('tarefas', JSON.stringify(tarefas));
  }, [tarefas]);

  useEffect(() => {
    localStorage.setItem('anotacoes', JSON.stringify(anotacoes));
  }, [anotacoes]);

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
      prioridade: 'media',
      categoria: 'Trabalho'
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

  const adicionarAnotacao = () => {
    if (!novaAnotacao.titulo.trim()) {
      showError('Por favor, insira um título para a anotação');
      return;
    }

    const anotacao: Anotacao = {
      id: Date.now().toString(),
      ...novaAnotacao,
      data: new Date().toISOString()
    };

    setAnotacoes([anotacao, ...anotacoes]);
    setNovaAnotacao({
      titulo: '',
      conteudo: '',
      categoria: 'Geral'
    });
    showSuccess('Anotação adicionada com sucesso!');
  };

  const iniciarEdicaoAnotacao = (id: string, conteudo: string) => {
    setEditandoAnotacao(id);
    setConteudoEditando(conteudo);
  };

  const salvarEdicaoAnotacao = (id: string) => {
    setAnotacoes(anotacoes.map(anotacao => 
      anotacao.id === id 
        ? { ...anotacao, conteudo: conteudoEditando } 
        : anotacao
    ));
    setEditandoAnotacao(null);
    setConteudoEditando('');
    showSuccess('Anotação atualizada!');
  };

  const cancelarEdicaoAnotacao = () => {
    setEditandoAnotacao(null);
    setConteudoEditando('');
  };

  const removerAnotacao = (id: string) => {
    setAnotacoes(anotacoes.filter(anotacao => anotacao.id !== id));
    showSuccess('Anotação removida!');
  };

  const filtrarTarefas = () => {
    return tarefas.filter(tarefa => {
      const correspondeStatus = filtro.status === 'todas' || 
        (filtro.status === 'concluidas' && tarefa.concluida) || 
        (filtro.status === 'pendentes' && !tarefa.concluida);
      
      const correspondePrioridade = filtro.prioridade === 'todas' || tarefa.prioridade === filtro.prioridade;
      const correspondeCategoria = filtro.categoria === 'todas' || tarefa.categoria === filtro.categoria;
      const correspondeBusca = filtro.busca === '' || 
        tarefa.titulo.toLowerCase().includes(filtro.busca.toLowerCase()) || 
        tarefa.descricao.toLowerCase().includes(filtro.busca.toLowerCase());
      
      return correspondeStatus && correspondePrioridade && correspondeCategoria && correspondeBusca;
    });
  };

  const tarefasFiltradas = filtrarTarefas();

  const tarefasPorData = tarefasFiltradas.reduce((acc, tarefa) => {
    const data = tarefa.data;
    if (!acc[data]) {
      acc[data] = [];
    }
    acc[data].push(tarefa);
    return acc;
  }, {} as Record<string, Tarefa[]>);

  const datasOrdenadas = Object.keys(tarefasPorData).sort();

  const calcularRelatorio = (): Relatorio => {
    const hoje = new Date();
    const inicioSemana = new Date(hoje);
    inicioSemana.setDate(hoje.getDate() - 7);
    
    const tarefasSemana = tarefas.filter(tarefa => 
      new Date(tarefa.data) >= inicioSemana && new Date(tarefa.data) <= hoje
    );
    
    const totalTarefas = tarefasSemana.length;
    const tarefasConcluidas = tarefasSemana.filter(t => t.concluida).length;
    const tarefasPendentes = totalTarefas - tarefasConcluidas;
    const taxaConclusao = totalTarefas > 0 ? Math.round((tarefasConcluidas / totalTarefas) * 100) : 0;
    const tempoTotal = tarefasSemana.reduce((acc, tarefa) => acc + (tarefa.tempoGasto || 0), 0);
    
    // Agrupar por categoria
    const categorias: Record<string, number> = {};
    tarefasSemana.forEach(tarefa => {
      if (!categorias[tarefa.categoria]) {
        categorias[tarefa.categoria] = 0;
      }
      categorias[tarefa.categoria]++;
    });
    
    return {
      periodo: 'Últimos 7 dias',
      totalTarefas,
      tarefasConcluidas,
      tarefasPendentes,
      taxaConclusao,
      tempoTotal,
      categorias
    };
  };

  const relatorio = calcularRelatorio();

  const getCorPrioridade = (prioridade: string) => {
    switch (prioridade) {
      case 'alta': return 'bg-red-100 text-red-800 border-red-200';
      case 'media': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'baixa': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatarTempo = (minutos: number) => {
    const horas = Math.floor(minutos / 60);
    const mins = minutos % 60;
    return horas > 0 ? `${horas}h ${mins}min` : `${mins}min`;
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 md:mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Cronograma 4.0 - Produtividade Avançada</h1>
            <p className="text-gray-600">Organize suas tarefas, anotações e acompanhe seu desempenho</p>
          </div>
          <div className="flex items-center space-x-2 mt-4 md:mt-0">
            <Calendar className="w-6 h-6 text-blue-600" />
            <span className="text-lg font-semibold">{new Date().toLocaleDateString('pt-BR')}</span>
          </div>
        </div>

        <Tabs defaultValue="cronograma" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="cronograma" className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Cronograma
            </TabsTrigger>
            <TabsTrigger value="anotacoes" className="flex items-center gap-2">
              <StickyNote className="w-4 h-4" />
              Anotações
            </TabsTrigger>
            <TabsTrigger value="relatorios" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Relatórios
            </TabsTrigger>
          </TabsList>

          {/* Aba Cronograma */}
          <TabsContent value="cronograma">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Formulário de Nova Tarefa */}
              <div className="lg:col-span-1">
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
                    <Select
                      value={novaTarefa.prioridade}
                      onValueChange={(value) => setNovaTarefa({...novaTarefa, prioridade: value as 'alta' | 'media' | 'baixa'})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Prioridade" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="alta">Alta Prioridade</SelectItem>
                        <SelectItem value="media">Média Prioridade</SelectItem>
                        <SelectItem value="baixa">Baixa Prioridade</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select
                      value={novaTarefa.categoria}
                      onValueChange={(value) => setNovaTarefa({...novaTarefa, categoria: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Categoria" />
                      </SelectTrigger>
                      <SelectContent>
                        {categorias.map(categoria => (
                          <SelectItem key={categoria} value={categoria}>{categoria}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button onClick={adicionarTarefa} className="w-full">
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Tarefa
                    </Button>
                  </CardContent>
                </Card>

                {/* Filtros */}
                <Card className="mt-6">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Filter className="w-5 h-5" />
                      Filtros
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Input
                      placeholder="Buscar tarefas..."
                      value={filtro.busca}
                      onChange={(e) => setFiltro({...filtro, busca: e.target.value})}
                      className="mb-2"
                    />
                    <Select
                      value={filtro.status}
                      onValueChange={(value) => setFiltro({...filtro, status: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todas">Todas</SelectItem>
                        <SelectItem value="pendentes">Pendentes</SelectItem>
                        <SelectItem value="concluidas">Concluídas</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select
                      value={filtro.prioridade}
                      onValueChange={(value) => setFiltro({...filtro, prioridade: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Prioridade" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todas">Todas</SelectItem>
                        <SelectItem value="alta">Alta</SelectItem>
                        <SelectItem value="media">Média</SelectItem>
                        <SelectItem value="baixa">Baixa</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select
                      value={filtro.categoria}
                      onValueChange={(value) => setFiltro({...filtro, categoria: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Categoria" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todas">Todas</SelectItem>
                        {categorias.map(categoria => (
                          <SelectItem key={categoria} value={categoria}>{categoria}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </CardContent>
                </Card>
              </div>

              {/* Visualização do Cronograma */}
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Clock className="w-5 h-5" />
                      Cronograma
                    </CardTitle>
                    <CardDescription>
                      {tarefasFiltradas.length} tarefa{tarefasFiltradas.length !== 1 ? 's' : ''} encontrada{tarefasFiltradas.length !== 1 ? 's' : ''}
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
                            <div className="space-y-3">
                              {tarefasPorData[data].map(tarefa => (
                                <div
                                  key={tarefa.id}
                                  className={`p-4 border rounded-lg flex items-start justify-between ${
                                    tarefa.concluida ? 'bg-green-50 border-green-200' : 'bg-white'
                                  }`}
                                >
                                  <div className="flex items-start gap-3 flex-1">
                                    <button
                                      onClick={() => toggleConclusao(tarefa.id)}
                                      className={`p-1 rounded mt-1 ${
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
                                        <div className="text-sm text-gray-600 mt-1">
                                          {tarefa.descricao}
                                        </div>
                                      )}
                                      <div className="flex flex-wrap items-center gap-2 mt-2">
                                        <div className="text-xs text-gray-500 flex items-center">
                                          <Clock className="w-3 h-3 mr-1" />
                                          {tarefa.hora}
                                        </div>
                                        <Badge className={getCorPrioridade(tarefa.prioridade)}>
                                          {tarefa.prioridade}
                                        </Badge>
                                        <Badge variant="outline">
                                          {tarefa.categoria}
                                        </Badge>
                                      </div>
                                    </div>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removerTarefa(tarefa.id)}
                                    className="ml-2 text-red-600 hover:text-red-800 hover:bg-red-50"
                                  >
                                    <X className="w-4 h-4" />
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
          </TabsContent>

          {/* Aba Anotações */}
          <TabsContent value="anotacoes">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Formulário de Nova Anotação */}
              <div className="lg:col-span-1">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Plus className="w-5 h-5" />
                      Nova Anotação
                    </CardTitle>
                    <CardDescription>Adicione uma nova anotação para registrar ideias</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Input
                      placeholder="Título da anotação"
                      value={novaAnotacao.titulo}
                      onChange={(e) => setNovaAnotacao({...novaAnotacao, titulo: e.target.value})}
                    />
                    <Textarea
                      placeholder="Conteúdo da anotação"
                      value={novaAnotacao.conteudo}
                      onChange={(e) => setNovaAnotacao({...novaAnotacao, conteudo: e.target.value})}
                      rows={4}
                    />
                    <Select
                      value={novaAnotacao.categoria}
                      onValueChange={(value) => setNovaAnotacao({...novaAnotacao, categoria: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Categoria" />
                      </SelectTrigger>
                      <SelectContent>
                        {categoriasAnotacoes.map(categoria => (
                          <SelectItem key={categoria} value={categoria}>{categoria}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button onClick={adicionarAnotacao} className="w-full">
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Anotação
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* Lista de Anotações */}
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <StickyNote className="w-5 h-5" />
                      Minhas Anotações
                    </CardTitle>
                    <CardDescription>
                      {anotacoes.length} anotação{anotacoes.length !== 1 ? 's' : ''} registrada{anotacoes.length !== 1 ? 's' : ''}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {anotacoes.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <StickyNote className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                        <p>Nenhuma anotação registrada</p>
                        <p className="text-sm">Adicione anotações para registrar suas ideias</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {anotacoes.map(anotacao => (
                          <Card key={anotacao.id} className="flex flex-col">
                            <CardHeader className="pb-2">
                              <div className="flex justify-between items-start">
                                <CardTitle className="text-lg">{anotacao.titulo}</CardTitle>
                                <Badge variant="outline">{anotacao.categoria}</Badge>
                              </div>
                              <CardDescription className="text-xs">
                                {new Date(anotacao.data).toLocaleDateString('pt-BR', {
                                  day: '2-digit',
                                  month: '2-digit',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 pb-3">
                              {editandoAnotacao === anotacao.id ? (
                                <Textarea
                                  value={conteudoEditando}
                                  onChange={(e) => setConteudoEditando(e.target.value)}
                                  rows={4}
                                  className="mb-2"
                                />
                              ) : (
                                <p className="text-sm text-gray-600 whitespace-pre-wrap">
                                  {anotacao.conteudo}
                                </p>
                              )}
                            </CardContent>
                            <div className="px-6 pb-4 flex justify-end space-x-2">
                              {editandoAnotacao === anotacao.id ? (
                                <>
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={cancelarEdicaoAnotacao}
                                  >
                                    <X className="w-4 h-4" />
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    onClick={() => salvarEdicaoAnotacao(anotacao.id)}
                                  >
                                    <Save className="w-4 h-4 mr-1" />
                                    Salvar
                                  </Button>
                                </>
                              ) : (
                                <>
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => iniciarEdicaoAnotacao(anotacao.id, anotacao.conteudo)}
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    variant="destructive"
                                    onClick={() => removerAnotacao(anotacao.id)}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </Card>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Aba Relatórios */}
          <TabsContent value="relatorios">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Estatísticas Resumo */}
              <div className="lg:col-span-1">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5" />
                      Resumo da Produtividade
                    </CardTitle>
                    <CardDescription>{relatorio.periodo}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <div className="text-2xl font-bold text-blue-700">{relatorio.totalTarefas}</div>
                        <div className="text-sm text-blue-600">Total de Tarefas</div>
                      </div>
                      <div className="bg-green-50 p-4 rounded-lg">
                        <div className="text-2xl font-bold text-green-700">{relatorio.tarefasConcluidas}</div>
                        <div className="text-sm text-green-600">Concluídas</div>
                      </div>
                      <div className="bg-yellow-50 p-4<dyad-write path="src/pages/Cronograma.tsx" description="Versão 4.0 do sistema de cronograma com relatórios, anotações e mais funcionalidades">
"use client";

import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  Plus, 
  CheckSquare, 
  Square, 
  BarChart3, 
  StickyNote, 
  TrendingUp, 
  Target,
  Filter,
  Search,
  Edit3,
  Save,
  X,
  Trash2
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { showSuccess, showError } from '@/utils/toast';

interface Tarefa {
  id: string;
  titulo: string;
  descricao: string;
  data: string;
  hora: string;
  concluida: boolean;
  prioridade: 'alta' | 'media' | 'baixa';
  categoria: string;
  tempoGasto?: number; // em minutos
}

interface Anotacao {
  id: string;
  titulo: string;
  conteudo: string;
  data: string;
  categoria: string;
}

interface Relatorio {
  periodo: string;
  totalTarefas: number;
  tarefasConcluidas: number;
  tarefasPendentes: number;
  taxaConclusao: number;
  tempoTotal: number; // em minutos
  categorias: Record<string, number>;
}

const Cronograma = () => {
  const [tarefas, setTarefas] = useState<Tarefa[]>(() => {
    const saved = localStorage.getItem('tarefas');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [anotacoes, setAnotacoes] = useState<Anotacao[]>(() => {
    const saved = localStorage.getItem('anotacoes');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [novaTarefa, setNovaTarefa] = useState({
    titulo: '',
    descricao: '',
    data: new Date().toISOString().split('T')[0],
    hora: '09:00',
    prioridade: 'media' as const,
    categoria: 'Trabalho'
  });
  
  const [novaAnotacao, setNovaAnotacao] = useState({
    titulo: '',
    conteudo: '',
    categoria: 'Geral'
  });
  
  const [filtro, setFiltro] = useState({
    status: 'todas',
    prioridade: 'todas',
    categoria: 'todas',
    busca: ''
  });
  
  const [editandoAnotacao, setEditandoAnotacao] = useState<string | null>(null);
  const [conteudoEditando, setConteudoEditando] = useState('');
  
  const [categorias] = useState(['Trabalho', 'Estudo', 'Pessoal', 'Saúde', 'Lazer']);
  const [categoriasAnotacoes] = useState(['Geral', 'Ideias', 'Reuniões', 'Projetos', 'Metas']);

  // Salvar no localStorage sempre que houver mudanças
  useEffect(() => {
    localStorage.setItem('tarefas', JSON.stringify(tarefas));
  }, [tarefas]);

  useEffect(() => {
    localStorage.setItem('anotacoes', JSON.stringify(anotacoes));
  }, [anotacoes]);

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
      prioridade: 'media',
      categoria: 'Trabalho'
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

  const adicionarAnotacao = () => {
    if (!novaAnotacao.titulo.trim()) {
      showError('Por favor, insira um título para a anotação');
      return;
    }

    const anotacao: Anotacao = {
      id: Date.now().toString(),
      ...novaAnotacao,
      data: new Date().toISOString()
    };

    setAnotacoes([anotacao, ...anotacoes]);
    setNovaAnotacao({
      titulo: '',
      conteudo: '',
      categoria: 'Geral'
    });
    showSuccess('Anotação adicionada com sucesso!');
  };

  const iniciarEdicaoAnotacao = (id: string, conteudo: string) => {
    setEditandoAnotacao(id);
    setConteudoEditando(conteudo);
  };

  const salvarEdicaoAnotacao = (id: string) => {
    setAnotacoes(anotacoes.map(anotacao => 
      anotacao.id === id 
        ? { ...anotacao, conteudo: conteudoEditando } 
        : anotacao
    ));
    setEditandoAnotacao(null);
    setConteudoEditando('');
    showSuccess('Anotação atualizada!');
  };

  const cancelarEdicaoAnotacao = () => {
    setEditandoAnotacao(null);
    setConteudoEditando('');
  };

  const removerAnotacao = (id: string) => {
    setAnotacoes(anotacoes.filter(anotacao => anotacao.id !== id));
    showSuccess('Anotação removida!');
  };

  const filtrarTarefas = () => {
    return tarefas.filter(tarefa => {
      const correspondeStatus = filtro.status === 'todas' || 
        (filtro.status === 'concluidas' && tarefa.concluida) || 
        (filtro.status === 'pendentes' && !tarefa.concluida);
      
      const correspondePrioridade = filtro.prioridade === 'todas' || tarefa.prioridade === filtro.prioridade;
      const correspondeCategoria = filtro.categoria === 'todas' || tarefa.categoria === filtro.categoria;
      const correspondeBusca = filtro.busca === '' || 
        tarefa.titulo.toLowerCase().includes(filtro.busca.toLowerCase()) || 
        tarefa.descricao.toLowerCase().includes(filtro.busca.toLowerCase());
      
      return correspondeStatus && correspondePrioridade && correspondeCategoria && correspondeBusca;
    });
  };

  const tarefasFiltradas = filtrarTarefas();

  const tarefasPorData = tarefasFiltradas.reduce((acc, tarefa) => {
    const data = tarefa.data;
    if (!acc[data]) {
      acc[data] = [];
    }
    acc[data].push(tarefa);
    return acc;
  }, {} as Record<string, Tarefa[]>);

  const datasOrdenadas = Object.keys(tarefasPorData).sort();

  const calcularRelatorio = (): Relatorio => {
    const hoje = new Date();
    const inicioSemana = new Date(hoje);
    inicioSemana.setDate(hoje.getDate() - 7);
    
    const tarefasSemana = tarefas.filter(tarefa => 
      new Date(tarefa.data) >= inicioSemana && new Date(tarefa.data) <= hoje
    );
    
    const totalTarefas = tarefasSemana.length;
    const tarefasConcluidas = tarefasSemana.filter(t => t.concluida).length;
    const tarefasPendentes = totalTarefas - tarefasConcluidas;
    const taxaConclusao = totalTarefas > 0 ? Math.round((tarefasConcluidas / totalTarefas) * 100) : 0;
    const tempoTotal = tarefasSemana.reduce((acc, tarefa) => acc + (tarefa.tempoGasto || 0), 0);
    
    // Agrupar por categoria
    const categorias: Record<string, number> = {};
    tarefasSemana.forEach(tarefa => {
      if (!categorias[tarefa.categoria]) {
        categorias[tarefa.categoria] = 0;
      }
      categorias[tarefa.categoria]++;
    });
    
    return {
      periodo: 'Últimos 7 dias',
      totalTarefas,
      tarefasConcluidas,
      tarefasPendentes,
      taxaConclusao,
      tempoTotal,
      categorias
    };
  };

  const relatorio = calcularRelatorio();

  const getCorPrioridade = (prioridade: string) => {
    switch (prioridade) {
      case 'alta': return 'bg-red-100 text-red-800 border-red-200';
      case 'media': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'baixa': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatarTempo = (minutos: number) => {
    const horas = Math.floor(minutos / 60);
    const mins = minutos % 60;
    return horas > 0 ? `${horas}h ${mins}min` : `${mins}min`;
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 md:mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Cronograma 4.0 - Produtividade Avançada</h1>
            <p className="text-gray-600">Organize suas tarefas, anotações e acompanhe seu desempenho</p>
          </div>
          <div className="flex items-center space-x-2 mt-4 md:mt-0">
            <Calendar className="w-6 h-6 text-blue-600" />
            <span className="text-lg font-semibold">{new Date().toLocaleDateString('pt-BR')}</span>
          </div>
        </div>

        <Tabs defaultValue="cronograma" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="cronograma" className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Cronograma
            </TabsTrigger>
            <TabsTrigger value="anotacoes" className="flex items-center gap-2">
              <StickyNote className="w-4 h-4" />
              Anotações
            </TabsTrigger>
            <TabsTrigger value="relatorios" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Relatórios
            </TabsTrigger>
          </TabsList>

          {/* Aba Cronograma */}
          <TabsContent value="cronograma">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Formulário de Nova Tarefa */}
              <div className="lg:col-span-1">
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
                    <Select
                      value={novaTarefa.prioridade}
                      onValueChange={(value) => setNovaTarefa({...novaTarefa, prioridade: value as 'alta' | 'media' | 'baixa'})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Prioridade" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="alta">Alta Prioridade</SelectItem>
                        <SelectItem value="media">Média Prioridade</SelectItem>
                        <SelectItem value="baixa">Baixa Prioridade</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select
                      value={novaTarefa.categoria}
                      onValueChange={(value) => setNovaTarefa({...novaTarefa, categoria: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Categoria" />
                      </SelectTrigger>
                      <SelectContent>
                        {categorias.map(categoria => (
                          <SelectItem key={categoria} value={categoria}>{categoria}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button onClick={adicionarTarefa} className="w-full">
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Tarefa
                    </Button>
                  </CardContent>
                </Card>

                {/* Filtros */}
                <Card className="mt-6">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Filter className="w-5 h-5" />
                      Filtros
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Input
                      placeholder="Buscar tarefas..."
                      value={filtro.busca}
                      onChange={(e) => setFiltro({...filtro, busca: e.target.value})}
                      className="mb-2"
                    />
                    <Select
                      value={filtro.status}
                      onValueChange={(value) => setFiltro({...filtro, status: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todas">Todas</SelectItem>
                        <SelectItem value="pendentes">Pendentes</SelectItem>
                        <SelectItem value="concluidas">Concluídas</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select
                      value={filtro.prioridade}
                      onValueChange={(value) => setFiltro({...filtro, prioridade: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Prioridade" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todas">Todas</SelectItem>
                        <SelectItem value="alta">Alta</SelectItem>
                        <SelectItem value="media">Média</SelectItem>
                        <SelectItem value="baixa">Baixa</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select
                      value={filtro.categoria}
                      onValueChange={(value) => setFiltro({...filtro, categoria: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Categoria" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todas">Todas</SelectItem>
                        {categorias.map(categoria => (
                          <SelectItem key={categoria} value={categoria}>{categoria}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </CardContent>
                </Card>
              </div>

              {/* Visualização do Cronograma */}
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Clock className="w-5 h-5" />
                      Cronograma
                    </CardTitle>
                    <CardDescription>
                      {tarefasFiltradas.length} tarefa{tarefasFiltradas.length !== 1 ? 's' : ''} encontrada{tarefasFiltradas.length !== 1 ? 's' : ''}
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
                            <div className="space-y-3">
                              {tarefasPorData[data].map(tarefa => (
                                <div
                                  key={tarefa.id}
                                  className={`p-4 border rounded-lg flex items-start justify-between ${
                                    tarefa.concluida ? 'bg-green-50 border-green-200' : 'bg-white'
                                  }`}
                                >
                                  <div className="flex items-start gap-3 flex-1">
                                    <button
                                      onClick={() => toggleConclusao(tarefa.id)}
                                      className={`p-1 rounded mt-1 ${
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
                                        <div className="text-sm text-gray-600 mt-1">
                                          {tarefa.descricao}
                                        </div>
                                      )}
                                      <div className="flex flex-wrap items-center gap-2 mt-2">
                                        <div className="text-xs text-gray-500 flex items-center">
                                          <Clock className="w-3 h-3 mr-1" />
                                          {tarefa.hora}
                                        </div>
                                        <Badge className={getCorPrioridade(tarefa.prioridade)}>
                                          {tarefa.prioridade}
                                        </Badge>
                                        <Badge variant="outline">
                                          {tarefa.categoria}
                                        </Badge>
                                      </div>
                                    </div>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removerTarefa(tarefa.id)}
                                    className="ml-2 text-red-600 hover:text-red-800 hover:bg-red-50"
                                  >
                                    <X className="w-4 h-4" />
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
          </TabsContent>

          {/* Aba Anotações */}
          <TabsContent value="anotacoes">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Formulário de Nova Anotação */}
              <div className="lg:col-span-1">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Plus className="w-5 h-5" />
                      Nova Anotação
                    </CardTitle>
                    <CardDescription>Adicione uma nova anotação para registrar ideias</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Input
                      placeholder="Título da anotação"
                      value={novaAnotacao.titulo}
                      onChange={(e) => setNovaAnotacao({...novaAnotacao, titulo: e.target.value})}
                    />
                    <Textarea
                      placeholder="Conteúdo da anotação"
                      value={novaAnotacao.conteudo}
                      onChange={(e) => setNovaAnotacao({...novaAnotacao, conteudo: e.target.value})}
                      rows={4}
                    />
                    <Select
                      value={novaAnotacao.categoria}
                      onValueChange={(value) => setNovaAnotacao({...novaAnotacao, categoria: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Categoria" />
                      </SelectTrigger>
                      <SelectContent>
                        {categoriasAnotacoes.map(categoria => (
                          <SelectItem key={categoria} value={categoria}>{categoria}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button onClick={adicionarAnotacao} className="w-full">
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Anotação
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* Lista de Anotações */}
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <StickyNote className="w-5 h-5" />
                      Minhas Anotações
                    </CardTitle>
                    <CardDescription>
                      {anotacoes.length} anotação{anotacoes.length !== 1 ? 's' : ''} registrada{anotacoes.length !== 1 ? 's' : ''}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {anotacoes.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <StickyNote className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                        <p>Nenhuma anotação registrada</p>
                        <p className="text-sm">Adicione anotações para registrar suas ideias</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {anotacoes.map(anotacao => (
                          <Card key={anotacao.id} className="flex flex-col">
                            <CardHeader className="pb-2">
                              <div className="flex justify-between items-start">
                                <CardTitle className="text-lg">{anotacao.titulo}</CardTitle>
                                <Badge variant="outline">{anotacao.categoria}</Badge>
                              </div>
                              <CardDescription className="text-xs">
                                {new Date(anotacao.data).toLocaleDateString('pt-BR', {
                                  day: '2-digit',
                                  month: '2-digit',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 pb-3">
                              {editandoAnotacao === anotacao.id ? (
                                <Textarea
                                  value={conteudoEditando}
                                  onChange={(e) => setConteudoEditando(e.target.value)}
                                  rows={4}
                                  className="mb-2"
                                />
                              ) : (
                                <p className="text-sm text-gray-600 whitespace-pre-wrap">
                                  {anotacao.conteudo}
                                </p>
                              )}
                            </CardContent>
                            <div className="px-6 pb-4 flex justify-end space-x-2">
                              {editandoAnotacao === anotacao.id ? (
                                <>
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={cancelarEdicaoAnotacao}
                                  >
                                    <X className="w-4 h-4" />
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    onClick={() => salvarEdicaoAnotacao(anotacao.id)}
                                  >
                                    <Save className="w-4 h-4 mr-1" />
                                    Salvar
                                  </Button>
                                </>
                              ) : (
                                <>
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => iniciarEdicaoAnotacao(anotacao.id, anotacao.conteudo)}
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    variant="destructive"
                                    onClick={() => removerAnotacao(anotacao.id)}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </Card>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Aba Relatórios */}
          <TabsContent value="relatorios">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Estatísticas Resumo */}
              <div className="lg:col-span-1">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5" />
                      Resumo da Produtividade
                    </CardTitle>
                    <CardDescription>{relatorio.periodo}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <div className="text-2xl font-bold text-blue-700">{relatorio.totalTarefas}</div>
                        <div className="text-sm text-blue-600">Total de Tarefas</div>
                      </div>
                      <div className="bg-green-50 p-4 rounded-lg">
                        <div className="text-2xl font-bold text-green-700">{relatorio.tarefasConcluidas}</div>
                        <div className="text-sm text-green-600">Concluídas</div>
                      </div>
                      <div className="bg-yellow-50 p-4 rounded-lg">
                        <div className="text-2xl font-bold text-yellow-700">{relatorio.tarefasPendentes}</div>
                        <div className="text-sm text-yellow-600">Pendentes</div>
                      </div>
                      <div className="bg-purple-50 p-4 rounded-lg">
                        <div className="text-2xl font-bold text-purple-700">{relatorio.taxaConclusao}%</div>
                        <div className="text-sm text-purple-600">Taxa de Conclusão</div>
                      </div>
                    </div>
                    
                    <div className="bg-indigo-50 p-4 rounded-lg">
                      <div className="text-2xl font-bold text-indigo-700">{formatarTempo(relatorio.tempoTotal)}</div>
                      <div className="text-sm text-indigo-600">Tempo Total Investido</div>
                    </div>
                  </CardContent>
                </Card>
                
                {/* Metas */}
                <Card className="mt-6">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Target className="w-5 h-5" />
                      Metas de Produtividade
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm font-medium">Conclusão de Tarefas</span>
                          <span className="text-sm font-medium">{relatorio.taxaConclusao}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-green-600 h-2 rounded-full" 
                            style={{ width: `${relatorio.taxaConclusao}%` }}
                          ></div>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">Meta: 80%</div>
                      </div>
                      
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm font-medium">Tempo Investido</span>
                          <span className="text-sm font-medium">{formatarTempo(relatorio.tempoTotal)}</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full" 
                            style={{ width: `${Math.min(100, relatorio.tempoTotal / 600 * 100)}%` }}
                          ></div>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">Meta: 10h semanais</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              {/* Detalhes do Relatório */}
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BarChart3 className="w-5 h-5" />
                      Detalhes do Relatório
                    </CardTitle>
                    <CardDescription>Análise detalhada da sua produtividade</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-6">
                      {/* Distribuição por Categoria */}
                      <div>
                        <h3 className="text-lg font-semibold mb-3">Distribuição por Categoria</h3>
                        <div className="space-y-3">
                          {Object.entries(relatorio.categorias).map(([categoria, quantidade]) => (
                            <div key={categoria}>
                              <div className="flex justify-between mb-1">
                                <span className="text-sm font-medium">{categoria}</span>
                                <span className="text-sm text-gray-600">{quantidade} tarefas</span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-2">
                                <div 
                                  className="bg-blue-600 h-2 rounded-full" 
                                  style={{ width: `${(quantidade / relatorio.totalTarefas) * 100}%` }}
                                ></div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      {/* Tendência de Conclusão */}
                      <div>
                        <h3 className="text-lg font-semibold mb-3">Tendência de Conclusão</h3>
                        <div className="bg-gray-50 p-4 rounded-lg">
                          <div className="flex items-end justify-between h-24">
                            {[65, 70, 75, 80, 78, 82, 85].map((percent, index) => (
                              <div key={index} className="flex flex-col items-center">
                                <div 
                                  className="w-8 bg-green-500 rounded-t"
                                  style={{ height: `${percent}%` }}
                                ></div>
                                <span className="text-xs mt-2 text-gray-600">
                                  {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][index]}
                                </span>
                              </div>
                            ))}
                          </div>
                          <div className="mt-4 text-center text-sm text-gray-600">
                            Tendência de conclusão nos últimos 7 dias
                          </div>
                        </div>
                      </div>
                      
                      {/* Insights */}
                      <div>
                        <h3 className="text-lg font-semibold mb-3">Insights de Produtividade</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <Card className="border-l-4 border-blue-500">
                            <CardContent className="pt-4">
                              <h4 className="font-medium">Foco nas Categorias</h4>
                              <p className="text-sm text-gray-600 mt-1">
                                {Object.keys(relatorio.categorias).length > 0 
                                  ? `Você está mais ativo na categoria ${Object.entries(relatorio.categorias).sort((a, b) => b[1] - a[1])[0][0]}`
                                  : 'Adicione tarefas para ver insights'}
                              </p>
                            </CardContent>
                          </Card>
                          <Card className="border-l-4 border-green-500">
                            <CardContent className="pt-4">
                              <h4 className="font-medium">Taxa de Conclusão</h4>
                              <p className="text-sm text-gray-600 mt-1">
                                {relatorio.taxaConclusao >= 80 
                                  ? 'Excelente! Sua taxa de conclusão está acima de 80%'
                                  : relatorio.taxaConclusao >= 60 
                                    ? 'Boa taxa de conclusão. Continue assim!'
                                    : 'Tente melhorar sua taxa de conclusão de tarefas'}
                              </p>
                            </CardContent>
                          </Card>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Cronograma;