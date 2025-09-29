import { MadeWithDyad } from "@/components/made-with-dyad";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const Index = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="text-center max-w-2xl mx-auto p-6">
        <div className="mb-8">
          <img
            src="https://see.fontimg.com/api/renderfont4/7Oq5w/eyJyIjoiZnMiLCJoIjo2NSwidyI6MTAwMCwiZnMiOjY1LCJmZ2MiOiIjMTY1QjkwIiwiYmdjIjoiI0ZGRjVGNSIwidCI6MX0/Q29ub3MgQ29udHJvbA/firehorndemo.png"
            alt="Conos Controlo Logo"
            className="mx-auto mb-4 max-w-full h-auto"
            style={{ maxWidth: '450px' }}
          />
          <p className="text-xl text-gray-600 mb-8">
            Organize suas tarefas, aumente sua produtividade e alcance seus objetivos
          </p>
        </div>
        
        <div className="space-y-4 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <h3 className="font-semibold text-lg mb-2 text-gray-900">✨ Funcionalidades</h3>
            <ul className="text-gray-600 space-y-1 text-left">
              <li>• Adicionar tarefas com data e hora específicas</li>
              <li>• Definir prioridades (alta, média, baixa)</li>
              <li>• Marcar tarefas como concluídas</li>
              <li>• Visualização organizada por data</li>
              <li>• Interface intuitiva e responsiva</li>
            </ul>
          </div>
        </div>

        <Link to="/cronograma">
          <Button size="lg" className="bg-blue-600 hover:bg-blue-700">
            Começar Agora
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </Link>
      </div>
      <MadeWithDyad />
    </div>
  );
};

export default Index;