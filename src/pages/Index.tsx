import { MadeWithDyad } from "@/components/made-with-dyad";
import { Button } from "@/components/ui/button";
import { ArrowRight, CalendarPlus, CheckSquare, LayoutGrid, Signal, Smartphone } from "lucide-react";
import { Link } from "react-router-dom";

const Index = () => {
  const features = [
    { icon: <CalendarPlus className="w-5 h-5 text-blue-500" />, text: "Adicionar tarefas com data e hora específicas" },
    { icon: <Signal className="w-5 h-5 text-blue-500" />, text: "Definir prioridades (alta, média, baixa)" },
    { icon: <CheckSquare className="w-5 h-5 text-blue-500" />, text: "Marcar tarefas como concluídas" },
    { icon: <LayoutGrid className="w-5 h-5 text-blue-500" />, text: "Visualização organizada por data" },
    { icon: <Smartphone className="w-5 h-5 text-blue-500" />, text: "Interface intuitiva e responsiva" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="flex-grow flex items-center justify-center p-4 md:p-8">
        <div className="container mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left Column: Text content */}
          <div className="text-center lg:text-left">
            <img
              src="https://see.fontimg.com/api/rf5/R9LxM/Y2FmZjJjNzhhOWJiNGY2ODhiZGM2MmQ1NGE4YmJjYzUudHRm/Q29ub3MgQ29udHJvbA/solderwood-regular.png?r=fs&h=65&w=1000&fg=000000&bg=FFF5F5&tb=1&s=65"
              alt="Conos Controlo Logo"
              className="mx-auto lg:mx-0 mb-4 max-w-full h-auto"
              style={{ maxWidth: '400px' }}
            />
            <p className="text-xl text-gray-600 mb-8 max-w-md mx-auto lg:mx-0">
              Organize suas tarefas, aumente sua produtividade e alcance seus objetivos
            </p>
            
            <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-lg border max-w-md mx-auto lg:mx-0">
              <h3 className="font-semibold text-lg mb-4 text-gray-900 flex items-center justify-center lg:justify-start gap-2">
                ✨
                <span>Funcionalidades Principais</span>
              </h3>
              <ul className="space-y-3">
                {features.map((feature, index) => (
                  <li key={index} className="flex items-center gap-3">
                    {feature.icon}
                    <span className="text-gray-700">{feature.text}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link to="/cronograma" className="mt-8 inline-block">
              <Button size="lg" className="bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/30 transform hover:scale-105 transition-transform">
                Começar Agora
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </div>
          
          {/* Right Column: Illustration */}
          <div className="hidden lg:flex justify-center items-center">
            <img 
              src="https://cdni.iconscout.com/illustration/premium/thumb/project-management-4348889-3615698.png" 
              alt="Ilustração de produtividade" 
              className="max-w-full h-auto"
              style={{ maxWidth: '500px' }}
            />
          </div>
        </div>
      </div>
      <MadeWithDyad />
    </div>
  );
};

export default Index;