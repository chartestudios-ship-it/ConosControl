import { Button } from "@/components/ui/button";
import { ArrowRight, CalendarPlus, CheckSquare, LayoutGrid, Signal, Smartphone } from "lucide-react";
import { Link } from "react-router-dom";
import { AnimatedLogo } from "@/components/AnimatedLogo";

const Index = () => {
  const features = [
    { icon: <CalendarPlus className="w-6 h-6 text-blue-600 transition-transform duration-200 group-hover:scale-110" />, text: "Adicionar tarefas com data e hora específicas" },
    { icon: <Signal className="w-6 h-6 text-blue-600 transition-transform duration-200 group-hover:scale-110" />, text: "Definir prioridades (alta, média, baixa)" },
    { icon: <CheckSquare className="w-6 h-6 text-blue-600 transition-transform duration-200 group-hover:scale-110" />, text: "Marcar tarefas como concluídas" },
    { icon: <LayoutGrid className="w-6 h-6 text-blue-600 transition-transform duration-200 group-hover:scale-110" />, text: "Visualização organizada por data" },
    { icon: <Smartphone className="w-6 h-6 text-blue-600 transition-transform duration-200 group-hover:scale-110" />, text: "Interface intuitiva e responsiva" },
  ];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-gray-900 p-4 overflow-x-hidden">
      <main className="flex flex-col items-center text-center w-full max-w-lg">
        {/* Header Section */}
        <header className="mb-8 opacity-0 animate-fade-in-slide-up" style={{ animationDelay: '0.1s' }}>
          <div className="flex flex-col items-center mb-4">
            <div className="[&_.main-logo-svg]:w-24 [&_.main-logo-svg]:h-24">
              <AnimatedLogo />
            </div>
          </div>
          <h1 className="text-5xl font-bold text-black">
            Cronos Control
          </h1>
          <p className="mt-4 text-lg text-gray-600 max-w-md">
            Organize suas tarefas, aumente sua produtividade e alcance seus objetivos
          </p>
        </header>

        {/* Features Card */}
        <div 
          className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 sm:p-10 mb-8 w-full opacity-0 animate-fade-in-slide-up transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl"
          style={{ animationDelay: '0.3s' }}
        >
          <h2 className="text-2xl font-semibold text-black mb-6">
            Funcionalidades
          </h2>
          <ul className="space-y-5">
            {features.map((feature, index) => (
              <li key={index} className="group flex items-center text-left gap-4 transition-transform duration-200 hover:translate-x-1.5">
                {feature.icon}
                <span className="text-gray-800 transition-colors group-hover:text-blue-600">{feature.text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* CTA Button */}
        <Link 
          to="/cronograma" 
          className="group opacity-0 animate-fade-in-slide-up"
          style={{ animationDelay: '0.5s' }}
        >
          <Button size="lg" className="bg-blue-600 hover:bg-blue-700 rounded-xl px-8 py-6 text-base font-semibold shadow-lg shadow-blue-500/20 transition-transform hover:-translate-y-1">
            Começar Agora
            <ArrowRight className="w-5 h-5 ml-2 transition-transform duration-200 group-hover:translate-x-1.5" />
          </Button>
        </Link>
      </main>
    </div>
  );
};

export default Index;