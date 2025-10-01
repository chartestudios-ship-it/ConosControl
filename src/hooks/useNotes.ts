import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Anotacao, Anexo } from '@/components/cronograma/types';
import { showError, showSuccess } from '@/utils/toast';
import { User } from '@supabase/supabase-js';

export const useNotes = (user: User | null, selectedWorkspace: string) => {
  const [anotacoes, setAnotacoes] = useState<Anotacao[]>([]);
  const [novaAnotacao, setNovaAnotacao] = useState({
    titulo: '',
    conteudo: '',
    categoria: 'Geral',
    link: '',
  });
  const [arquivosAnexo, setArquivosAnexo] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [editandoAnotacao, setEditandoAnotacao] = useState<string | null>(null);
  const [conteudoEditando, setConteudoEditando] = useState('');

  const fetchAnotacoes = useCallback(async () => {
    if (!user) return;
    let query = supabase.from('anotacoes').select('*').order('data', { ascending: false });
    if (selectedWorkspace === 'personal') {
      query = query.is('workspace_id', null).eq('user_id', user.id);
    } else {
      query = query.eq('workspace_id', selectedWorkspace);
    }
    const { data, error } = await query;
    if (error) {
      showError('Erro ao buscar anotações.');
    } else {
      setAnotacoes(data || []);
    }
  }, [user, selectedWorkspace]);

  useEffect(() => {
    fetchAnotacoes();
  }, [fetchAnotacoes]);

  const adicionarAnotacao = async () => {
    if (!user) return;
    if (!novaAnotacao.titulo.trim()) { showError('Por favor, insira um título para a anotação'); return; }
    setIsUploading(true);
    try {
      const anexos: Anexo[] = [];
      if (novaAnotacao.link.trim()) anexos.push({ type: 'link', url: novaAnotacao.link.trim(), name: novaAnotacao.link.trim() });
      
      for (const file of arquivosAnexo) {
        const fileExt = file.name.split('.').pop();
        const filePath = `${user.id}/${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from('anotacoes-anexos').upload(filePath, file);
        if (uploadError) throw new Error(`Erro ao enviar o arquivo ${file.name}: ${uploadError.message}`);
        
        const { data: { publicUrl } } = supabase.storage.from('anotacoes-anexos').getPublicUrl(filePath);
        let type: Anexo['type'] = 'file';
        if (file.type.startsWith('image/')) type = 'image';
        if (file.type.startsWith('video/')) type = 'video';
        anexos.push({ type, url: publicUrl, name: file.name });
      }

      const anotacaoToInsert = {
        user_id: user.id,
        titulo: novaAnotacao.titulo,
        conteudo: novaAnotacao.conteudo,
        categoria: novaAnotacao.categoria,
        data: new Date().toISOString(),
        anexos: anexos.length > 0 ? anexos : null,
        workspace_id: selectedWorkspace === 'personal' ? null : selectedWorkspace,
      };
      const { data, error } = await supabase.from('anotacoes').insert(anotacaoToInsert).select().single();
      if (error) throw new Error(`Erro ao salvar anotação: ${error.message}`);
      
      setAnotacoes(prev => [data, ...prev]);
      setNovaAnotacao({ titulo: '', conteudo: '', categoria: 'Geral', link: '' });
      setArquivosAnexo([]);
      showSuccess('Anotação adicionada com sucesso!');
    } catch (error: any) { 
      showError(error.message); 
    } finally { 
      setIsUploading(false); 
    }
  };

  const salvarEdicaoAnotacao = async (id: string) => {
    const { error } = await supabase.from('anotacoes').update({ conteudo: conteudoEditando }).eq('id', id);
    if (error) showError('Erro ao atualizar anotação.');
    else {
      setAnotacoes(anotacoes.map(a => a.id === id ? { ...a, conteudo: conteudoEditando } : a));
      setEditandoAnotacao(null);
      setConteudoEditando('');
      showSuccess('Anotação atualizada!');
    }
  };

  const removerAnotacao = async (id: string) => {
    const anotacaoParaRemover = anotacoes.find(a => a.id === id);
    if (!anotacaoParaRemover) return;

    if (anotacaoParaRemover.anexos) {
      const filePaths = anotacaoParaRemover.anexos
        .filter(anexo => anexo.type !== 'link')
        .map(anexo => {
          const urlParts = anexo.url.split('/');
          return urlParts.slice(urlParts.length - 2).join('/');
        });
      if (filePaths.length > 0) {
        const { error: storageError } = await supabase.storage.from('anotacoes-anexos').remove(filePaths);
        if (storageError) showError(`Erro ao remover anexos: ${storageError.message}`);
      }
    }

    const { error } = await supabase.from('anotacoes').delete().eq('id', id);
    if (error) showError('Erro ao remover anotação.');
    else {
      setAnotacoes(anotacoes.filter(a => a.id !== id));
      showSuccess('Anotação removida!');
    }
  };

  return {
    anotacoes,
    setAnotacoes,
    novaAnotacao,
    setNovaAnotacao,
    arquivosAnexo,
    setArquivosAnexo,
    isUploading,
    editandoAnotacao,
    setEditandoAnotacao,
    conteudoEditando,
    setConteudoEditando,
    adicionarAnotacao,
    salvarEdicaoAnotacao,
    removerAnotacao,
  };
};