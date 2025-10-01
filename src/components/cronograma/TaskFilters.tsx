import React, { useState } from 'react';
import { format } from 'date-fns';
import { DateRange } from 'react-day-picker';
import { Calendar, Filter } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Filtro } from './types';

interface TaskFiltersProps {
  viewMode: 'all' | 'day' | 'range';
  onViewModeChange: (value: 'all' | 'day' | 'range') => void;
  dateRange: DateRange | undefined;
  onDateRangeChange: (range: DateRange | undefined) => void;
  filtro: Filtro;
  onFiltroChange: (filtro: Filtro) => void;
  categorias: string[];
}

export const TaskFilters: React.FC<TaskFiltersProps> = ({
  viewMode,
  onViewModeChange,
  dateRange,
  onDateRangeChange,
  filtro,
  onFiltroChange,
  categorias,
}) => {
  const [isRangePopoverOpen, setRangePopoverOpen] = useState(false);
  const [tempDateRange, setTempDateRange] = useState<DateRange | undefined>(dateRange);

  const handleFiltroPropChange = (prop: keyof Filtro, value: string) => {
    onFiltroChange({ ...filtro, [prop]: value });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Filter className="w-5 h-5" />
          Filtros
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2 pb-4 border-b">
          <label className="text-sm font-medium">Visualização</label>
          <Select value={viewMode} onValueChange={onViewModeChange}>
            <SelectTrigger>
              <SelectValue placeholder="Modo de Visualização" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Ver Todas</SelectItem>
              <SelectItem value="day">Ver por Dia</SelectItem>
              <SelectItem value="range">Ver por Período</SelectItem>
            </SelectContent>
          </Select>
          {viewMode === 'range' && (
            <Popover open={isRangePopoverOpen} onOpenChange={(open) => {
              if (open) setTempDateRange(dateRange);
              setRangePopoverOpen(open);
            }}>
              <PopoverTrigger asChild>
                <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !dateRange && "text-muted-foreground")}>
                  <Calendar className="mr-2 h-4 w-4" />
                  {dateRange?.from ? (dateRange.to ? (`${format(dateRange.from, "dd/MM/yyyy")} - ${format(dateRange.to, "dd/MM/yyyy")}`) : format(dateRange.from, "dd/MM/yyyy")) : (<span>Selecione um período</span>)}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <CalendarComponent mode="range" selected={tempDateRange} onSelect={setTempDateRange} initialFocus />
                <div className="p-2 border-t">
                  <Button className="w-full" onClick={() => {
                    onDateRangeChange(tempDateRange);
                    setRangePopoverOpen(false);
                  }}>
                    Aplicar
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          )}
        </div>
        <Input placeholder="Buscar tarefas..." value={filtro.busca} onChange={(e) => handleFiltroPropChange('busca', e.target.value)} />
        <Select value={filtro.status} onValueChange={(value) => handleFiltroPropChange('status', value)}>
          <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent><SelectItem value="todas">Todas</SelectItem><SelectItem value="pendentes">Pendentes</SelectItem><SelectItem value="concluidas">Concluídas</SelectItem></SelectContent>
        </Select>
        <Select value={filtro.prioridade} onValueChange={(value) => handleFiltroPropChange('prioridade', value)}>
          <SelectTrigger><SelectValue placeholder="Prioridade" /></SelectTrigger>
          <SelectContent><SelectItem value="todas">Todas</SelectItem><SelectItem value="alta">Alta</SelectItem><SelectItem value="media">Média</SelectItem><SelectItem value="baixa">Baixa</SelectItem></SelectContent>
        </Select>
        <Select value={filtro.categoria} onValueChange={(value) => handleFiltroPropChange('categoria', value)}>
          <SelectTrigger><SelectValue placeholder="Categoria" /></SelectTrigger>
          <SelectContent><SelectItem value="todas">Todas</SelectItem>{categorias.map(c => (<SelectItem key={c} value={c}>{c}</SelectItem>))}</SelectContent>
        </Select>
      </CardContent>
    </Card>
  );
};