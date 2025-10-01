"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { showSuccess, showError } from '@/utils/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Trash2, UserPlus, Crown, Copy, Check } from 'lucide-react';
import { Workspace } from '@/components/cronograma/types';
import { Badge } from '@/components/ui/badge';

interface Member {
  id: string;
  role: 'owner' | 'member';
  profiles: {
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  } | null;
}

const WorkspaceSettings = () => {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [isInviting, setIsInviting] = useState(false);
  const [inviteLink, setInviteLink] = useState('');
  const [copied, setCopied] = useState(false);

  const canManage = useMemo(() => {
    if (!user || !workspace) return false;
    const currentUserMember = members.find(m => m.id === user.id);
    return currentUserMember?.role === 'owner' || workspace.owner_id === user.id;
  }, [user, workspace, members]);

  const fetchWorkspace = async () => {
    if (!workspaceId) return;
    const { data, error } = await supabase
      .from('workspaces')
      .select('*')
      .eq('id', workspaceId)
      .single();

    if (error) {
      showError('Erro ao buscar dados do workspace.');
      navigate('/cronograma');
    } else {
      setWorkspace(data as Workspace);
    }
  };

  const fetchMembers = async () => {
    if (!workspaceId) return;
    const { data, error } = await supabase
      .from('workspace_members')
      .select(`
        role,
        user_id,
        profiles (
          first_name,
          last_name,
          avatar_url
        )
      `)
      .eq('workspace_id', workspaceId);

    if (error) {
      showError('Erro ao buscar membros do workspace.');
    } else {
      const formattedMembers = data.map(m => ({
        id: m.user_id,
        role: m.role,
        profiles: Array.isArray(m.profiles) ? m.profiles[0] || null : m.profiles,
      })) as Member[];
      setMembers(formattedMembers);
    }
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchWorkspace(), fetchMembers()]).finally(() => setLoading(false));
  }, [workspaceId]);

  const handleUpdateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace || !workspace.name.trim()) {
      showError('O nome do workspace não pode estar vazio.');
      return;
    }
    setIsSubmitting(true);
    const { error } = await supabase
      .from('workspaces')
      .update({ name: workspace.name })
      .eq('id', workspace.id);

    if (error) {
      showError('Erro ao atualizar o workspace.');
    } else {
      showSuccess('Workspace atualizado com sucesso!');
    }
    setIsSubmitting(false);
  };

  const handleDeleteWorkspace = async () => {
    if (!workspace) return;
    setIsSubmitting(true);
    const { error } = await supabase.rpc('delete_workspace', { p_workspace_id: workspace.id });
    
    if (error) {
      showError(`Erro ao deletar o workspace: ${error.message}`);
      setIsSubmitting(false);
    } else {
      showSuccess('Workspace deletado com sucesso.');
      navigate('/cronograma');
    }
  };

  const handleInviteMember = async () => {
    if (!inviteEmail.trim() || !workspaceId) return;
    setIsInviting(true);

    const { data: existingUser, error: userError } = await supabase
      .from('users')
      .select('id')
      .eq('email', inviteEmail.trim())
      .single();

    if (userError || !existingUser) {
      showError('Usuário não encontrado. Por favor, peça para que ele crie uma conta primeiro.');
      setIsInviting(false);
      return;
    }

    const { error: inviteError } = await supabase
      .from('workspace_members')
      .insert({
        workspace_id: workspaceId,
        user_id: existingUser.id,
        role: 'member'
      });

    if (inviteError) {
      if (inviteError.code === '23505') { // unique constraint violation
        showError('Este usuário já é membro do workspace.');
      } else {
        showError('Erro ao convidar o membro.');
      }
    } else {
      showSuccess('Membro convidado com sucesso!');
      setInviteEmail('');
      fetchMembers();
    }
    setIsInviting(false);
  };

  const handleGenerateInviteLink = async () => {
    if (!workspaceId) return;
    const { data, error } = await supabase.functions.invoke('generate-invite-link', {
      body: { workspaceId },
    });
    if (error) {
      showError('Erro ao gerar o link de convite.');
    } else {
      setInviteLink(data.inviteLink);
      showSuccess('Link de convite gerado!');
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!workspaceId) return;
    const { error } = await supabase
      .from('workspace_members')
      .delete()
      .eq('workspace_id', workspaceId)
      .eq('user_id', memberId);

    if (error) {
      showError('Erro ao remover membro.');
    } else {
      showSuccess('Membro removido com sucesso.');
      fetchMembers();
    }
  };

  const handleChangeRole = async (memberId: string, newRole: 'owner' | 'member') => {
    if (!workspaceId) return;
    const { error } = await supabase
      .from('workspace_members')
      .update({ role: newRole })
      .eq('workspace_id', workspaceId)
      .eq('user_id', memberId);

    if (error) {
      showError('Erro ao alterar a função do membro.');
    } else {
      showSuccess('Função alterada com sucesso.');
      fetchMembers();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p>Workspace não encontrado.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-4xl mx-auto space-y-8">
        <Button variant="outline" onClick={() => navigate('/cronograma')}>
          &larr; Voltar para o Cronograma
        </Button>

        <Card>
          <CardHeader>
            <CardTitle>Configurações do Workspace</CardTitle>
            <CardDescription>Gerencie o nome e outras configurações do seu workspace.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdateWorkspace} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="workspace-name">Nome do Workspace</Label>
                <Input
                  id="workspace-name"
                  value={workspace.name}
                  onChange={(e) => setWorkspace({ ...workspace, name: e.target.value })}
                  disabled={!canManage || isSubmitting}
                />
              </div>
              {canManage && (
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Salvar Alterações'}
                </Button>
              )}
            </form>
          </CardContent>
        </Card>

        {canManage && (
          <Card>
            <CardHeader>
              <CardTitle>Convidar Membros</CardTitle>
              <CardDescription>Adicione novos membros ao seu workspace por email ou link.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Input
                  type="email"
                  placeholder="email@exemplo.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  disabled={isInviting}
                />
                <Button onClick={handleInviteMember} disabled={isInviting || !inviteEmail.trim()}>
                  {isInviting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                  <span className="ml-2 hidden sm:inline">Convidar</span>
                </Button>
              </div>
              <div className="relative flex items-center justify-center">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-2 text-muted-foreground">OU</span>
                </div>
              </div>
              {!inviteLink ? (
                <Button variant="outline" className="w-full" onClick={handleGenerateInviteLink}>
                  Gerar Link de Convite
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <Input value={inviteLink} readOnly />
                  <Button size="icon" variant="ghost" onClick={copyToClipboard}>
                    {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Membros</CardTitle>
            <CardDescription>Veja quem faz parte deste workspace.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-4">
              {members.map(member => (
                <li key={member.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Avatar>
                      <AvatarImage src={member.profiles?.avatar_url || undefined} />
                      <AvatarFallback>{member.profiles?.first_name?.[0] || 'U'}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{member.profiles?.first_name || 'Usuário'}</p>
                      <div className="flex items-center gap-2">
                          <Badge variant={member.role === 'owner' ? 'default' : 'secondary'}>{member.role === 'owner' ? 'Proprietário' : 'Membro'}</Badge>
                          {canManage && user?.id !== member.id && member.role !== 'owner' && (
                            <Select onValueChange={(newRole) => handleChangeRole(member.id, newRole as 'owner' | 'member')}>
                              <SelectTrigger className="h-7 text-xs">
                                <SelectValue placeholder="Alterar função" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="member">Membro</SelectItem>
                                <SelectItem value="owner">Proprietário</SelectItem>
                              </SelectContent>
                            </Select>
                          )}
                        </div>
                    </div>
                  </div>
                  {canManage && user?.id !== member.id && member.role !== 'owner' && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-600">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta ação não pode ser desfeita. Isso removerá permanentemente o membro do workspace.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleRemoveMember(member.id)} className="bg-red-500 hover:bg-red-600">
                            Remover
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                  {member.role === 'owner' && <Crown className="w-5 h-5 text-yellow-500" />}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {canManage && (
          <Card className="border-red-500">
            <CardHeader>
              <CardTitle className="text-red-600">Zona de Perigo</CardTitle>
              <CardDescription>Ações destrutivas que não podem ser desfeitas.</CardDescription>
            </CardHeader>
            <CardContent>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" disabled={isSubmitting}>
                    Deletar Workspace
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Você tem certeza absoluta?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Esta ação não pode ser desfeita. Isso deletará permanentemente o workspace e todos os seus dados, incluindo tarefas, anotações e metas.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDeleteWorkspace} className="bg-red-600 hover:bg-red-700">
                      {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Sim, deletar workspace'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default WorkspaceSettings;