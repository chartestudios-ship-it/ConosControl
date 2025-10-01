import React, { useState } from 'react';
import { format } from 'date-fns';
import { DateRange } from 'react-day-picker';
import { Calendar, Download, TrendingUp, Target, Clock, BarChart3 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Relatorio } from './types';

interface ReportDashboardProps {
  reportPeriod: string;
  onReportPeriodChange: (value: string) => void;
  customReportDateRange: DateRange | undefined;
  onCustomReportDateRangeChange: (range: DateRange | undefined) => void;
  relatorio: Relatorio | null;
  onDownloadPDF: () => void;
  formatarTempo: (minutes: number) => string;
}

export const ReportDashboard: React.FC<ReportDashboardProps> = ({
  reportPeriod,
  onReportPeriodChange,
  customReportDateRange,
  onCustomReportDateRangeChange,
  relatorio,
  onDownloadPDF,
  formatarTempo,
}) => {
  const [isReportRangePopoverOpen, setReportRangePopoverOpen] = useState(false);
  const [tempCustomReportDateRange, setTempCustomReportDateRange] = useState<DateRange | undefined>(customReportDateRange);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Período do Relatório
            </CardTitle>
            <CardDescription>Selecione o período para gerar o relatório de desempenho.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Select value={reportPeriod} onValueChange={onReportPeriodChange}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o período" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Hoje</SelectItem>
                <SelectItem value="7">Últimos 7 dias</SelectItem>
                <SelectItem value="30">Últimos 30 dias</SelectItem>
                <SelectItem value="90">Últimos 90 dias</SelectItem>
                <SelectItem value="custom">Período Personalizado</SelectItem>
              </SelectContent>
            </Select>
            {reportPeriod === 'custom' && (
              <Popover open={isReportRangePopoverOpen} onOpenChange={(open) => {
                if (open) setTempCustomReportDateRange(customReportDateRange);
                setReportRangePopoverOpen(open);
              }}>
                <PopoverTrigger asChild>
                  <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !customReportDateRange && "text-muted-foreground")}>
                    <Calendar className="mr-2 h-4 w-4" />
                    {customReportDateRange?.from ? (customReportDateRange.to ? (`${format(customReportDateRange.from, "dd/MM/yyyy")} - ${format(customReportDateRange.to, "dd/MM/yyyy")}`) : format(customReportDateRange.from, "dd/MM/yyyy")) : (<span>Selecione um período</span>)}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <CalendarComponent mode="range" selected={tempCustomReportDateRange} onSelect={setTempCustomReportDateRange} initialFocus />
                  <div className="p-2 border-t">
                    <Button className="w-full" onClick={() => {
                      onCustomReportDateRangeChange(tempCustomReportDateRange);
                      setReportRangePopoverOpen(false);
                    }}>
                      Aplicar
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>
            )}
            <Button onClick={onDownloadPDF} className="w-full">
              <Download className="w-4 h-4 mr-2" />
              Baixar Relatório PDF
            </Button>
          </CardContent>
        </Card>
      </div>
      <div className="lg:col-span-2 space-y-6">
        {relatorio ? (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Resumo do Desempenho
                </CardTitle>
                <CardDescription>Período: {relatorio.periodo}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                  <div className="p-4 bg-blue-50 rounded-lg"><p className="text-2xl font-bold text-blue-600">{relatorio.totalTarefas}</p><p className="text-sm text-blue-800">Total de Tarefas</p></div>
                  <div className="p-4 bg-green-50 rounded-lg"><p className="text-2xl font-bold text-green-600">{relatorio.tarefasConcluidas}</p><p className="text-sm text-green-800">Concluídas</p></div>
                  <div className="p-4 bg-yellow-50 rounded-lg"><p className="text-2xl font-bold text-yellow-600">{relatorio.tarefasPendentes}</p><p className="text-sm text-yellow-800">Pendentes</p></div>
                  <div className="p-4 bg-indigo-50 rounded-lg"><p className="text-2xl font-bold text-indigo-600">{relatorio.taxaConclusao}%</p><p className="text-sm text-indigo-800">Taxa de Conclusão</p></div>
                </div>
                <div className="mt-6 p-4 bg-gray-100 rounded-lg flex items-center justify-center gap-4">
                  <Clock className="w-6 h-6 text-gray-600" />
                  <div>
                    <p className="text-xl font-bold text-gray-800">{formatarTempo(relatorio.tempoTotal)}</p>
                    <p className="text-sm text-gray-600">Tempo Total Focado</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="w-5 h-5" />
                  Foco por Categoria
                </CardTitle>
                <CardDescription>Distribuição de tarefas por categoria no período selecionado.</CardDescription>
              </CardHeader>
              <CardContent>
                {Object.keys(relatorio.categorias).length > 0 ? (
                  <div className="space-y-3">
                    {Object.entries(relatorio.categorias).sort(([, a], [, b]) => b - a).map(([categoria, count]) => (
                      <div key={categoria}>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm font-medium text-gray-700">{categoria}</span>
                          <span className="text-sm text-gray-500">{count} tarefa{count > 1 ? 's' : ''}</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2.5">
                          <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: `${(count / relatorio.totalTarefas) * 100}%` }}></div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-gray-500 py-4">Nenhuma tarefa encontrada para este período.</p>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          <Card>
            <CardContent className="text-center py-12 text-gray-500">
              <BarChart3 className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p>Selecione um período para gerar o relatório.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};