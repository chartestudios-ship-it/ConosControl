import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { PartyPopper } from 'lucide-react';

interface CongratsDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  goalTitle: string;
  motivationalPhrase: string;
}

export const CongratsDialog: React.FC<CongratsDialogProps> = ({ isOpen, onOpenChange, goalTitle, motivationalPhrase }) => {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md text-center">
        <DialogHeader className="items-center">
          <div className="bg-green-100 p-4 rounded-full mb-4">
            <PartyPopper className="w-10 h-10 text-green-600" />
          </div>
          <DialogTitle className="text-2xl font-bold">Parabéns!</DialogTitle>
          <DialogDescription className="text-base">
            Você concluiu sua meta: <span className="font-semibold text-gray-800">{goalTitle}</span>
          </DialogDescription>
        </DialogHeader>
        <div className="my-6 p-4 bg-gray-50 rounded-lg border">
          <p className="text-lg italic text-gray-700">"{motivationalPhrase}"</p>
        </div>
        <Button onClick={() => onOpenChange(false)} className="w-full">
          Continuar
        </Button>
      </DialogContent>
    </Dialog>
  );
};