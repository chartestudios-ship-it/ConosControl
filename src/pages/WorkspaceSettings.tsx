"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { showSuccess, showError } from '@/utils/toast';
import { Header } from '@/components/cronograma/Header';
import { Workspace, Profile } from '@/components/cronograma/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Loader2, Settings, Users, Trash2, UserPlus, Send, ArrowLeft } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';

interface Member {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  role: string;
}

interface Invite {
  id: string;
  email: string;
  role: string;
}

const WorkspaceSettings = () => {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [workspaceName, setWorkspaceName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isConfirmDeleteDialogOpen, setConfirmDeleteDialogOpen] = useState(false);
  
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [newInviteEmail, setNewInviteEmail] = useState('');
  const [newInviteRole, setNewInviteRole] = useState('member');
  const [isInviting, setIsInviting] = useState(false);

  const fetchWorkspaceData = useCallback(async () => {
    if (!user || !workspaceId) return;

    // Fetch workspace details and user's role in it
    const { data, error } = await supabase
      .from('workspace_members')
      .select('role, workspaces(*)')
      .eq('user_id', user.id)
      .eq('workspace_id', workspaceId)
      .single();

    if (error || !data) {
      showError("Você não tem acesso a este workspace ou ele não existe.");
      navigate('/cronograma');
      return;
    }
    
    const ws = data.workspaces as Workspace;
    setWorkspace(ws);
    setWorkspaceName(ws.name);
    setUserRole(data.role);

    // Fetch members
    const { data: membersData, error: membersError } = await supabase
      .from('workspace_members')
      .select('role, profiles(id, email, first_name, last_name, avatar_url)')
      .eq('workspace_id', workspaceId);

    if (membersError) {
      showError("Erro ao buscar membros.");
    } else {
      const formattedMembers = membersData.map(m => ({
        ...(m.profiles as any),
        role: m.role,
      }));
      setMembers(formattedMembers);
    }

    // Fetch invites
    const { data: invitesData, error: invitesError } = await supabase
      .from('workspace_invites')
      .select('id, email, role')
      .eq('workspace_id', workspaceId);
    
    if (invitesError) {
      showError("Erro ao buscar convites pendentes.");
    } else {
      setInvites(invitesData);
    }

  }, [user, workspaceId, navigate]);

  useEffect(() => {
    setLoading(true);
    fetchWorkspaceData().finally(() => setLoading(false));
  }, [fetchWorkspaceData]);

  const handleUpdateWorkspaceName = async () => {
    if (!workspace || !workspaceName.trim() || workspaceName.trim() === workspace.name) return;
    setIsSaving(true);
    const { error } = await supabase
      .from('workspaces')
      .update({ name: workspaceName.trim() })
      .eq('id', workspace.id);
    
    if (error) {
      showError("Erro ao atualizar o nome do workspace.");
    } else {
      showSuccess("Nome do workspace atualizado!");
      setWorkspace(prev => prev ? { ...prev, name: workspaceName.trim() } : null);
    }
    setIsSaving(false);
  };

  const handleDeleteWorkspace = async () => {
    if (!workspace) return;
    setIsDeleting(true);
    const { error } = await supabase.from('workspaces').delete().eq('id', workspace.id);
    if (error) {
      showError("Erro ao excluir o workspace.");
      setIsDeleting(false);
    } else {
      showSuccess("Workspace excluído com sucesso.");
      navigate('/cronograma');
    }
  };

  const handleInviteMember = async () => {
    if (!workspace || !newInviteEmail.trim() || !user) return;
    setIsInviting(true);

    // Check if user is already a member
    if (members.some(m => m.email === newInviteEmail.trim())) {
      showError("Este usuário já é um membro do workspace.");
      setIsInviting(false);
      return;
    }

    // Check if user is already invited
    if (invites.some(i => i.email === newInviteEmail.trim())) {
      showError("Um convite para este email já está pendente.");
      setIsInviting(false);
      return;
    }

    const { error } = await supabase.from('workspace_invites').insert({
      workspace_id: workspace.id,
      email: newInviteEmail.trim(),
      role: newInviteRole,
      invited_by: user.id,
    });

    if (error) {
      showError("Erro ao enviar convite.");
    } else {
      showSuccess("Convite enviado!");
      setNewInviteEmail('');
      fetchWorkspaceData(); // Refresh invites
    }
    setIsInviting(false);
  };

  const handleCancelInvite = async (inviteId: string) => {
    const { error } = await supabase.from('workspace_invites').delete().eq('id', inviteId);
    if (error) {
      showError("Erro ao cancelar convite.");
    } else {
      showSuccess("Convite cancelado.");
      fetchWorkspaceData(); // Refresh invites
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!workspace || !user) return;
    if (memberId === user.id) {
      showError("Você não pode remover a si mesmo. Use a opção 'Sair do Workspace'.");
      return;
    }
    const { error } = await supabase.from('workspace_members').delete()
      .eq('workspace_id', workspace.id)
      .eq('user_id', memberId);
    
    if (error) {
      showError("Erro ao remover membro.");
    } else {
      showSuccess("Membro removido.");
      fetchWorkspaceData(); // Refresh members
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50"><Loader2 className="w-12 h-12 text-blue-600 animate-spin" /></div>;
  }

  if (!workspace) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50">Workspace não encontrado.</div>;
  }

  const canManage = userRole === 'owner' || userRole === 'admin';

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <Button variant="ghost" onClick={() => navigate('/cronograma')} className="text-sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar para o Cronograma
          </Button>
        </div>
        <header className="mb-8">
          <h1 className="text-4xl font-bold text-black">Gerenciar Workspace</h1>
          <p className="text-lg text-gray-600">{workspace.name}</p>
        </header>

        <Tabs defaultValue="members">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="members" className="flex items-center gap-2"><Users className="w-4 h-4" />Membros</TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2"><Settings className="w-4 h-4" />Configurações</TabsTrigger>
          </TabsList>

          <TabsContent value="members">
            <Card>
              <CardHeader>
                <CardTitle>Gerenciar Membros</CardTitle>
                <CardDescription>Convide, visualize e gerencie os membros do seu workspace.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-8">
                {canManage && (
                  <div className="p-4 border rounded-lg bg-gray-50">
                    <h3 className="font-semibold mb-2 text-gray-800">Convidar novo membro</h3>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input
                        type="email"
                        placeholder="Email do novo membro"
                        value={newInviteEmail}
                        onChange={(e) => setNewInviteEmail(e.target.value)}
                        className="flex-grow"
                      />
                      <Select value={newInviteRole} onValueChange={setNewInviteRole}>
                        <SelectTrigger className="w-full sm:w-[120px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="member">Membro</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button onClick={handleInviteMember} disabled={isInviting || !newInviteEmail.trim()}>
                        {isInviting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                        <span className="ml-2">Convidar</span>
                      </Button>
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="font-semibold mb-4 text-gray-800">Membros Atuais ({members.length})</h3>
                  <div className="space-y-3">
                    {members.map(member => (
                      <div key={member.id} className="flex items-center justify-between p-3 bg-white border rounded-md">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarImage src={member.avatar_url || ''} />
                            <AvatarFallback>{(member.first_name?.[0] || member.email[0]).toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-sm">{member.first_name ? `${member.first_name} ${member.last_name || ''}`.trim() : 'Novo Usuário'}</p>
                            <p className="text-xs text-gray-500">{member.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={member.role === 'owner' ? 'default' : 'secondary'}>{member.role === 'owner' ? 'Proprietário' : 'Membro'}</Badge>
                          {canManage && user?.id !== member.id && member.role !== 'owner' && (
                            <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-700" onClick={() => handleRemoveMember(member.id)}>
                              Remover
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {invites.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-4 text-gray-800">Convites Pendentes ({invites.length})</h3>
                    <div className="space-y-3">
                      {invites.map(invite => (
                        <div key={invite.id} className="flex items-center justify-between p-3 bg-white border rounded-md">
                          <div>
                            <p className="font-medium text-sm">{invite.email}</p>
                            <p className="text-xs text-gray-500">Convidado como: {invite.role === 'admin' ? 'Admin' : 'Membro'}</p>
                          </div>
                          {canManage && (
                            <Button variant="ghost" size="sm" className="text-gray-600 hover:text-gray-800" onClick={() => handleCancelInvite(invite.id)}>
                              Cancelar
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <Card>
              <CardHeader>
                <CardTitle>Configurações do Workspace</CardTitle>
                <CardDescription>Gerencie as configurações gerais do seu workspace.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="workspaceName">Nome do Workspace</Label>
                  <Input
                    id="workspaceName"
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    disabled={userRole !== 'owner'}
                  />
                  {userRole !== 'owner' && <p className="text-xs text-gray-500">Apenas o proprietário pode alterar o nome.</p>}
                </div>
                <Button onClick={handleUpdateWorkspaceName} disabled={isSaving || userRole !== 'owner'}>
                  {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Salvar Alterações
                </Button>
              </CardContent>
            </Card>

            {userRole === 'owner' && (
              <Card className="mt-6 border-red-500">
                <CardHeader>
                  <CardTitle className="text-red-700">Zona de Perigo</CardTitle>
                  <CardDescription>Estas ações são destrutivas e não podem ser desfeitas.</CardDescription>
                </CardHeader>
                <CardContent className="flex justify-between items-center">
                  <div>
                    <p className="font-semibold">Excluir este workspace</p>
                    <p className="text-sm text-gray-600">Todo o conteúdo, tarefas e membros serão removidos permanentemente.</p>
                  </div>
                  <Button variant="destructive" onClick={() => setConfirmDeleteDialogOpen(true)}>
                    <Trash2 className="w-4 h-4 mr-2" />
                    Excluir Workspace
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={isConfirmDeleteDialogOpen} onOpenChange={setConfirmDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Você tem certeza absoluta?</DialogTitle>
            <DialogDescription>
              Esta ação não pode ser desfeita. Isso excluirá permanentemente o workspace
              <span className="font-bold"> {workspace.name}</span> e removerá todos os dados associados.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDeleteDialogOpen(false)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDeleteWorkspace} disabled={isDeleting}>
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Sim, excluir workspace
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WorkspaceSettings;