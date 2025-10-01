import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PlusCircle, Settings, LogOut, User, Users } from 'lucide-react';
import { Profile, Workspace } from './types';
import { User as SupabaseUser } from '@supabase/supabase-js';

interface HeaderProps {
  profile: Profile | null;
  user: SupabaseUser | null;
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
  const selectedWorkspaceName = selectedWorkspace === 'personal'
    ? 'Pessoal'
    : workspaces.find(ws => ws.id === selectedWorkspace)?.name || 'Equipe';

  return (
    <header className="flex items-center justify-between mb-6 pb-4 border-b">
      <div className="flex items-center gap-4">
        <img src="/assets/logo.png" alt="Cronos Control Logo" className="h-10 w-10" />
        <div className="flex items-center gap-2">
          <Select value={selectedWorkspace} onValueChange={onWorkspaceChange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue>
                <div className="flex items-center gap-2">
                  {selectedWorkspace === 'personal' ? <User className="w-4 h-4" /> : <Users className="w-4 h-4" />}
                  <span>{selectedWorkspaceName}</span>
                </div>
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="personal">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  <span>Pessoal</span>
                </div>
              </SelectItem>
              {workspaces.map(ws => (
                <SelectItem key={ws.id} value={ws.id}>
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    <span>{ws.name}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {selectedWorkspace !== 'personal' && (
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => navigate(`/workspace/${selectedWorkspace}/settings`)}
              aria-label="Configurações do Workspace"
            >
              <Settings className="w-5 h-5" />
            </Button>
          )}
        </div>
      </div>
      <div className="flex items-center gap-4">
        <Button variant="outline" size="sm" onClick={onOpenCreateWorkspace}>
          <PlusCircle className="w-4 h-4 mr-2" />
          Criar Equipe
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-10 w-10 rounded-full">
              <Avatar className="h-10 w-10">
                <AvatarImage src={profile?.avatarUrl || undefined} alt="Avatar" />
                <AvatarFallback>{profile?.firstName?.[0] || 'U'}</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{`${profile?.firstName || ''} ${profile?.lastName || ''}`.trim() || 'Usuário'}</p>
                <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate('/profile')}>
              <User className="mr-2 h-4 w-4" />
              <span>Perfil</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              <span>Sair</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};