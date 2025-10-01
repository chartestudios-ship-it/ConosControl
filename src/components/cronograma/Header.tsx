import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, PlusCircle, Settings, Users, LogOut as LogOutIcon } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Profile, Workspace } from './types';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { showError, showSuccess } from '@/utils/toast';

interface HeaderProps {
  profile: Profile | null;
  user: User | null;
  workspaces: Workspace[];
  selectedWorkspace: string;
  onWorkspaceChange: (value: string) => void;
  onLogout: () => void;
  onOpenCreateWorkspace: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  profile,
  user,
  workspaces,
  selectedWorkspace,
  onWorkspaceChange,
  onLogout,
  onOpenCreateWorkspace,
}) => {
  const navigate = useNavigate();

  const handleLeaveWorkspace = async () => {
    if (!user || selectedWorkspace === 'personal') return;

    if (!window.confirm("Você tem certeza que deseja sair deste workspace?")) return;

    const { error } = await supabase.from('workspace_members')
      .delete()
      .eq('workspace_id', selectedWorkspace)
      .eq('user_id', user.id);

    if (error) {
      showError("Erro ao sair do workspace.");
    } else {
      showSuccess("Você saiu do workspace.");
      onWorkspaceChange('personal'); // Switch back to personal
      // We might need a function to refresh the workspace list here
    }
  };

  const isTeamWorkspaceSelected = selectedWorkspace !== 'personal';

  return (
    <header className="flex justify-between items-center mb-6 md:mb-8">
      <div className="flex items-center gap-2">
        <h1 className="text-4xl font-bold text-black hidden sm:block">Cronos Control</h1>
        <h1 className="text-4xl font-bold text-black sm:hidden">CC</h1>
        <div className="flex items-center gap-1">
          <Select value={selectedWorkspace} onValueChange={onWorkspaceChange}>
            <SelectTrigger className="w-[180px] sm:w-[200px]">
              <SelectValue placeholder="Selecione o workspace" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>Pessoal</SelectLabel>
                <SelectItem value="personal">Meu Workspace</SelectItem>
              </SelectGroup>
              <SelectGroup>
                <SelectLabel>Equipes</SelectLabel>
                {workspaces.map(ws => (
                  <SelectItem key={ws.id} value={ws.id}>{ws.name}</SelectItem>
                ))}
                <Button variant="ghost" className="w-full justify-start pl-2 mt-1 text-sm" onClick={onOpenCreateWorkspace}>
                  <PlusCircle className="w-4 h-4 mr-2" /> Criar Workspace
                </Button>
              </SelectGroup>
            </SelectContent>
          </Select>
          {isTeamWorkspaceSelected && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Settings className="w-5 h-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem onClick={() => navigate(`/workspace/${selectedWorkspace}/settings`)}>
                  <Users className="w-4 h-4 mr-2" />
                  Gerenciar Membros
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLeaveWorkspace} className="text-red-600 focus:text-red-600">
                  <LogOutIcon className="w-4 h-4 mr-2" />
                  Sair do Workspace
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
      <div className="flex items-center gap-4">
        <Link to="/profile" className="flex items-center gap-3 text-right hover:bg-gray-100 p-2 rounded-md transition-colors">
          <div className="hidden sm:block">
            <p className="font-semibold text-sm text-gray-800">{profile?.firstName || user?.email?.split('@')[0]}</p>
            <p className="text-xs text-gray-500">Ver Perfil</p>
          </div>
          <Avatar className="h-10 w-10">
            <AvatarImage src={profile?.avatarUrl} alt="User avatar" />
            <AvatarFallback>{(profile?.firstName?.[0] || user?.email?.[0] || 'U').toUpperCase()}</AvatarFallback>
          </Avatar>
        </Link>
        <Button variant="outline" size="icon" onClick={onLogout} aria-label="Sair">
          <LogOut className="w-4 h-4" />
        </Button>
      </div>
    </header>
  );
};