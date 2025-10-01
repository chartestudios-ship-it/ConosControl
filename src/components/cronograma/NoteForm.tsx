import React from 'react';
import { Plus, Paperclip, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';

interface NoteFormProps {
  novaAnotacao: {
    titulo: string;
    conteudo: string;
    categoria: string;
    link: string;
  };
  onNovaAnotacaoChange: (value: NoteFormProps['novaAnotacao']) => void;
  onFileSelect: (event: React.ChangeEvent<HTMLInputElement>) => void;
  arquivosAnexo: File[];
  categoriasAnotacoes: string[];
  onAddAnotacao: () => void;
  isUploading: boolean;
}

export const NoteForm: React.FC<NoteFormProps> = ({
  novaAnotacao,
  onNovaAnotacaoChange,
  onFileSelect,
  arquivosAnexo,
  categoriasAnotacoes,
  onAddAnotacao,
  isUploading,
}) => {
  const handleChange = (field: keyof NoteFormProps['novaAnotacao'], value: string) => {
    onNovaAnotacaoChange({ ...novaAnotacao, [field]: value });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Plus className="w-5 h-5" />
          Nova Anotação
        </CardTitle>
        <CardDescription>Adicione uma nova anotação para registrar ideias</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Input placeholder="Título da anotação" value={novaAnotacao.titulo} onChange={(e) => handleChange('titulo', e.target.value)} />
        <Textarea placeholder="Conteúdo da anotação" value={novaAnotacao.conteudo} onChange={(e) => handleChange('conteudo', e.target.value)} rows={4} />
        <Input placeholder="Adicionar link (opcional)" value={novaAnotacao.link} onChange={(e) => handleChange('link', e.target.value)} />
        <div>
          <Label htmlFor="anexo-upload" className="cursor-pointer">
            <Button type="button" variant="outline" asChild className="w-full">
              <span>
                <Paperclip className="mr-2 h-4 w-4" />
                Anexar Arquivos
              </span>
            </Button>
          </Label>
          <Input id="anexo-upload" type="file" multiple onChange={onFileSelect} className="hidden" />
        </div>
        {arquivosAnexo.length > 0 && (
          <div className="space-y-2 text-sm p-3 bg-gray-50 rounded-md">
            <p className="font-medium">Arquivos selecionados:</p>
            <ul className="list-disc list-inside text-gray-600">
              {arquivosAnexo.map((file, index) => (
                <li key={index}>{file.name}</li>
              ))}
            </ul>
          </div>
        )}
        <Select value={novaAnotacao.categoria} onValueChange={(v) => handleChange('categoria', v)}>
          <SelectTrigger><SelectValue placeholder="Categoria" /></SelectTrigger>
          <SelectContent>{categoriasAnotacoes.map(c => (<SelectItem key={c} value={c}>{c}</SelectItem>))}</SelectContent>
        </Select>
        <Button onClick={onAddAnotacao} className="w-full" disabled={isUploading}>
          {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
          {isUploading ? 'Adicionando...' : 'Adicionar Anotação'}
        </Button>
      </CardContent>
    </Card>
  );
};