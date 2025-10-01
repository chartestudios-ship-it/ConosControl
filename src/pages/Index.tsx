import { MadeWithDyad } from "@/components/made-with-dyad";
import { Button } from "@/components/ui/button";
import { ArrowRight, CalendarPlus, CheckSquare, LayoutGrid, Signal, Smartphone } from "lucide-react";
import { Link } from "react-router-dom";

const Index = () => {
  const features = [
    { icon: <CalendarPlus className="w-6 h-6 text-blue-600" />, text: "Adicionar tarefas com data e hora específicas" },
    { icon: <Signal className="w-6 h-6 text-blue-600" />, text: "Definir prioridades (alta, média, baixa)" },
    { icon: <CheckSquare className="w-6 h-6 text-blue-600" />, text: "Marcar tarefas como concluídas" },
    { icon: <LayoutGrid className="w-6 h-6 text-blue-600" />, text: "Visualização organizada por data" },
    { icon: <Smartphone className="w-6 h-6 text-blue-600" />, text: "Interface intuitiva e responsiva" },
  ];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-gray-900 p-4 relative">
      <main className="flex flex-col items-center text-center w-full max-w-lg">
        {/* Header Section */}
        <header className="mb-8">
          <h1 className="text-5xl font-bold tracking-tight text-black">
            Conos Control
          </h1>
          <p className="mt-4 text-lg text-gray-600 max-w-md">
            Organize suas tarefas, aumente sua produtividade e alcance seus objetivos
          </p>
        </header>

        {/* Features Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 sm:p-10 mb-8 w-full">
          <h2 className="text-2xl font-semibold text-black mb-6">
            Funcionalidades
          </h2>
          <ul className="space-y-5">
            {features.map((feature, index) => (
              <li key={index} className="flex items-center text-left gap-4">
                {feature.icon}
                <span className="text-gray-800">{feature.text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* CTA Button */}
        <Link to="/cronograma">
          <Button size="lg" className="bg-blue-600 hover:bg-blue-700 rounded-xl px-8 py-6 text-base font-semibold shadow-lg shadow-blue-500/20 transition-transform hover:scale-105">
            Começar Agora
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </Link>
      </main>
      <div className="absolute bottom-0 w-full">
        <MadeWithDyad />
      </div>
    </div>
  );
};

export default Index;