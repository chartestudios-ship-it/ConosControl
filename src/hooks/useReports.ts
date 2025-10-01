import { useState, useEffect, useCallback } from 'react';
import { Relatorio, Tarefa } from '@/components/cronograma/types';
import { DateRange } from 'react-day-picker';
import { format } from 'date-fns';
import jsPDF from 'jspdf';
import { showError, showSuccess } from '@/utils/toast';

export const useReports = (tarefas: Tarefa[]) => {
  const [relatorio, setRelatorio] = useState<Relatorio | null>(null);
  const [reportPeriod, setReportPeriod] = useState('7');
  const [customReportDateRange, setCustomReportDateRange] = useState<DateRange | undefined>({
    from: new Date(new Date().setDate(new Date().getDate() - 6)),
    to: new Date(),
  });

  const formatarTempo = (minutos: number) => {
    const h = Math.floor(minutos / 60);
    const m = minutos % 60;
    return h > 0 ? `${h}h ${m}min` : `${m}min`;
  };

  const calcularRelatorio = useCallback((range: DateRange | undefined, currentReportPeriod: string): Relatorio => {
    if (!range || !range.from || !range.to) return { periodo: 'Nenhum período', totalTarefas: 0, tarefasConcluidas: 0, tarefasPendentes: 0, taxaConclusao: 0, tempoTotal: 0, categorias: {} };
    
    const inicioPeriodo = new Date(range.from);
    inicioPeriodo.setHours(0, 0, 0, 0);
    const fimPeriodo = new Date(range.to);
    fimPeriodo.setHours(23, 59, 59, 999);

    let totalTarefas = 0, tarefasConcluidas = 0, tempoTotalSegundos = 0;
    const categorias: Record<string, number> = {};
    const tarefasRecorrentes = tarefas.filter(t => t.recorrente);
    const tarefasNormais = tarefas.filter(t => !t.recorrente);

    for (let d = new Date(inicioPeriodo); d <= fimPeriodo; d.setDate(d.getDate() + 1)) {
      const dataAtualStr = format(d, 'yyyy-MM-dd');
      const tarefasNormaisDoDia = tarefasNormais.filter(t => t.data === dataAtualStr);
      const tarefasDoDia = [...tarefasNormaisDoDia, ...tarefasRecorrentes];
      
      tarefasDoDia.forEach(t => {
        totalTarefas++;
        if (t.conclusoes.includes(dataAtualStr)) tarefasConcluidas++;
        if (t.tempoGasto && t.tempoGasto[dataAtualStr]) {
          tempoTotalSegundos += t.tempoGasto[dataAtualStr];
        }
        categorias[t.categoria] = (categorias[t.categoria] || 0) + 1;
      });
    }

    let periodoStr: string;
    if (currentReportPeriod === 'custom') {
      periodoStr = `${format(inicioPeriodo, 'dd/MM/yy')} - ${format(fimPeriodo, 'dd/MM/yy')}`;
    } else if (currentReportPeriod === '1') {
      periodoStr = 'Hoje';
    } else {
      periodoStr = `Últimos ${currentReportPeriod} dias`;
    }

    return {
      periodo: periodoStr,
      totalTarefas,
      tarefasConcluidas,
      tarefasPendentes: totalTarefas - tarefasConcluidas,
      taxaConclusao: totalTarefas > 0 ? Math.round((tarefasConcluidas / totalTarefas) * 100) : 0,
      tempoTotal: Math.floor(tempoTotalSegundos / 60),
      categorias,
    };
  }, [tarefas]);

  useEffect(() => {
    let range: DateRange | undefined;
    const hoje = new Date();
    if (reportPeriod === 'custom') {
      range = customReportDateRange;
    } else {
      const dias = parseInt(reportPeriod);
      range = { from: new Date(new Date().setDate(hoje.getDate() - (dias - 1))), to: hoje };
    }
    setRelatorio(calcularRelatorio(range, reportPeriod));
  }, [reportPeriod, customReportDateRange, tarefas, calcularRelatorio]);

  const handleDownloadPDF = () => {
    if (!relatorio) { showError("Nenhum relatório para baixar. Selecione um período primeiro."); return; }
    const doc = new jsPDF();
    const hoje = format(new Date(), 'dd/MM/yyyy');
    doc.setFontSize(22); doc.text("Relatório de Desempenho - Cronos Control", 105, 20, { align: 'center' });
    doc.setFontSize(12); doc.text(`Gerado em: ${hoje}`, 105, 28, { align: 'center' });
    doc.text(`Período: ${relatorio.periodo}`, 105, 36, { align: 'center' });
    doc.setFontSize(16); doc.text("Resumo Geral", 20, 50); doc.line(20, 52, 190, 52);
    doc.setFontSize(12);
    doc.text(`Total de Tarefas: ${relatorio.totalTarefas}`, 20, 60);
    doc.text(`Tarefas Concluídas: ${relatorio.tarefasConcluidas}`, 20, 68);
    doc.text(`Tarefas Pendentes: ${relatorio.tarefasPendentes}`, 20, 76);
    doc.text(`Taxa de Conclusão: ${relatorio.taxaConclusao}%`, 20, 84);
    doc.text(`Tempo Total Focado: ${formatarTempo(relatorio.tempoTotal)}`, 20, 92);
    doc.setFontSize(16); doc.text("Foco por Categoria", 20, 110); doc.line(20, 112, 190, 112);
    let y = 120;
    if (Object.keys(relatorio.categorias).length > 0) {
      Object.entries(relatorio.categorias).forEach(([categoria, count]) => {
        if (y > 280) { doc.addPage(); y = 20; }
        doc.setFontSize(12); doc.text(`${categoria}: ${count} tarefa${count > 1 ? 's' : ''}`, 20, y); y += 8;
      });
    } else doc.text("Nenhuma tarefa registrada nas categorias para este período.", 20, y);
    doc.save(`Relatorio_Cronos_Control_${hoje}.pdf`);
    showSuccess("Relatório PDF baixado com sucesso!");
  };

  return {
    relatorio,
    reportPeriod,
    setReportPeriod,
    customReportDateRange,
    setCustomReportDateRange,
    formatarTempo,
    handleDownloadPDF,
  };
};