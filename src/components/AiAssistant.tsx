import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sparkles, Send, Bot, User as UserIcon, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { showError } from '@/utils/toast';

interface Message {
  sender: 'user' | 'ai';
  text: string;
}

interface AiAssistantProps {
  userProfile: { firstName: string; lastName: string; } | null;
  tasks: any[];
  notes: any[];
  onTaskCreate: (task: any) => Promise<void>;
  onNoteCreate: (note: any) => Promise<void>;
}

export const AiAssistant = ({ userProfile, tasks, notes, onTaskCreate, onNoteCreate }: AiAssistantProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTo({ top: scrollAreaRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages]);

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { sender: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const tasksSummary = tasks.slice(0, 5).map(t => `- ${t.titulo} (Prioridade: ${t.prioridade})`).join('\n');
      const notesSummary = notes.slice(0, 3).map(n => `- ${n.titulo}`).join('\n');
      const userName = userProfile?.firstName || 'usuário';

      const { data, error } = await supabase.functions.invoke('ai-assistant', {
        body: {
          prompt: input,
          userName,
          tasksSummary,
          notesSummary,
        },
      });

      if (error) throw error;

      const aiMessage: Message = { sender: 'ai', text: data.responseText };
      setMessages(prev => [...prev, aiMessage]);

      if (data.action) {
        if (data.action.type === 'CREATE_TASK') {
          await onTaskCreate(data.action.payload);
        } else if (data.action.type === 'CREATE_NOTE') {
          await onNoteCreate(data.action.payload);
        }
      }
    } catch (err: any) {
      const friendlyError = 'Desculpe, não consegui processar sua solicitação. Tente novamente.';
      showError(`Erro ao comunicar com a IA: ${err.message}`);
      const errorMessage: Message = { sender: 'ai', text: friendlyError };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpen = () => {
    setIsOpen(true);
    if (messages.length === 0) {
      setMessages([{ sender: 'ai', text: `Olá, ${userProfile?.firstName || 'usuário'}! Sou a Cronos AI. Como posso te ajudar a ser mais produtivo hoje?` }]);
    }
  };

  return (
    <>
      <Button
        onClick={handleOpen}
        className="fixed bottom-6 right-6 h-16 w-16 rounded-full bg-blue-600 hover:bg-blue-700 shadow-lg z-50"
        size="icon"
      >
        <Sparkles className="h-8 w-8" />
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[425px] md:max-w-lg h-[70vh] flex flex-col p-0">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle className="flex items-center gap-2"><Bot /> Cronos AI Assistant</DialogTitle>
            <DialogDescription>Sua secretária de produtividade pessoal.</DialogDescription>
          </DialogHeader>
          <ScrollArea className="flex-1 px-6" ref={scrollAreaRef as any}>
            <div className="space-y-4 pr-4 py-4">
              {messages.map((msg, index) => (
                <div key={index} className={`flex items-start gap-3 ${msg.sender === 'user' ? 'justify-end' : ''}`}>
                  {msg.sender === 'ai' && <div className="bg-gray-200 p-2 rounded-full flex-shrink-0"><Bot className="w-5 h-5 text-gray-600" /></div>}
                  <div className={`max-w-[80%] rounded-lg px-4 py-2 ${msg.sender === 'user' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-800'}`}>
                    <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                  </div>
                  {msg.sender === 'user' && <div className="bg-gray-200 p-2 rounded-full flex-shrink-0"><UserIcon className="w-5 h-5 text-gray-600" /></div>}
                </div>
              ))}
              {isLoading && (
                <div className="flex items-start gap-3">
                  <div className="bg-gray-200 p-2 rounded-full"><Bot className="w-5 h-5 text-gray-600" /></div>
                  <div className="max-w-[80%] rounded-lg px-4 py-2 bg-gray-100 text-gray-800">
                    <Loader2 className="w-5 h-5 animate-spin" />
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
          <DialogFooter className="p-6 pt-4 border-t">
            <div className="w-full flex items-center gap-2">
              <Input
                placeholder="Peça para criar uma tarefa, anotação..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                disabled={isLoading}
              />
              <Button onClick={handleSendMessage} size="icon" disabled={isLoading}>
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};