import React from 'react';
import { StickyNote, Edit3, Trash2, X, Save, Link as LinkIcon, File } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Anotacao, Anexo } from './types';

interface NoteListProps {
  anotacoes: Anotacao[];
  onEditAnotacao: (id: string, content: string) => void;
  onSaveAnotacao: (id: string) => void;
  onCancelEdit: () => void;
  onRemoveAnotacao: (id: string) => void;
  editandoAnotacao: string | null;
  conteudoEditando: string;
  onConteudoEditandoChange: (value: string) => void;
}

const renderAnexo = (anexo: Anexo, index: number) => {
  switch (anexo.type) {
    case 'link':
      return (
        <a href={anexo.url} target="_blank" rel="noopener noreferrer" key={index} className="flex items-center gap-2 p-2 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors min-w-0">
          <LinkIcon className="w-4 h-4 text-blue-600 flex-shrink-0" />
          <span className="text-sm text-blue-700 truncate">{anexo.name}</span>
        </a>
      );
    case 'image':
      return (
        <a href={anexo.url} target="_blank" rel="noopener noreferrer" key={index}>
          <img src={anexo.url} alt={anexo.name} className="max-h-40 rounded-md object-cover" />
        </a>
      );
    case 'video':
      return (
        <video src={anexo.url} controls className="max-h-40 rounded-md" key={index}></video>
      );
    default: // file
      return (
        <a href={anexo.url} target="_blank" rel="noopener noreferrer" key={index} className="flex items-center gap-2 p-2 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors min-w-0">
          <File className="w-4 h-4 text-gray-600 flex-shrink-0" />
          <span className="text-sm text-gray-700 truncate">{anexo.name}</span>
        </a>
      );
  }
};

export const NoteList: React.FC<NoteListProps> = ({
  anotacoes,
  onEditAnotacao,
  onSaveAnotacao,
  onCancelEdit,
  onRemoveAnotacao,
  editandoAnotacao,
  conteudoEditando,
  onConteudoEditandoChange,
}) => {
  return (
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
                    {new Date(anotacao.data).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1 pb-3">
                  {editandoAnotacao === anotacao.id ? (
                    <Textarea value={conteudoEditando} onChange={(e) => onConteudoEditandoChange(e.target.value)} rows={4} className="mb-2" />
                  ) : (
                    <p className="text-sm text-gray-600 whitespace-pre-wrap">{anotacao.conteudo}</p>
                  )}
                  {anotacao.anexos && anotacao.anexos.length > 0 && (
                    <div className="mt-4 space-y-2">
                      <h4 className="text-xs font-semibold text-gray-500">Anexos</h4>
                      <div className="flex flex-wrap gap-2">
                        {anotacao.anexos.map(renderAnexo)}
                      </div>
                    </div>
                  )}
                </CardContent>
                <div className="px-6 pb-4 flex justify-end space-x-2">
                  {editandoAnotacao === anotacao.id ? (
                    <>
                      <Button size="sm" variant="outline" onClick={onCancelEdit}><X className="w-4 h-4" /></Button>
                      <Button size="sm" onClick={() => onSaveAnotacao(anotacao.id)}><Save className="w-4 h-4 mr-1" />Salvar</Button>
                    </>
                  ) : (
                    <>
                      <Button size="sm" variant="outline" onClick={() => onEditAnotacao(anotacao.id, anotacao.conteudo)}><Edit3 className="w-4 h-4" /></Button>
                      <Button size="sm" variant="destructive" onClick={() => onRemoveAnotacao(anotacao.id)}><Trash2 className="w-4 h-4" /></Button>
                    </>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};