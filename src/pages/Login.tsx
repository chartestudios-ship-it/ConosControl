import { Auth } from '@supabase/auth-ui-react';
import { ThemeSupa } from '@supabase/auth-ui-shared';
import { supabase } from '@/integrations/supabase/client';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

const Login = () => {
  const { session } = useAuth();

  if (session) {
    return <Navigate to="/cronograma" />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md">
        <img
          src="https://see.fontimg.com/api/rf5/R9LxM/Y2FmZjJjNzhhOWJiNGY2ODhiZGM2MmQ1NGE4YmJjYzUudHRm/Q29ub3MgQ29udHJvbA/solderwood-regular.png?r=fs&h=65&w=1000&fg=000000&bg=FFF5F5&tb=1&s=65"
          alt="Conos Controlo Logo"
          className="mx-auto mb-6 max-w-full h-auto"
          style={{ maxWidth: '300px' }}
        />
        <div className="bg-white p-8 rounded-xl shadow-md border">
          <Auth
            supabaseClient={supabase}
            appearance={{ theme: ThemeSupa }}
            providers={[]}
            theme="light"
            localization={{
              variables: {
                sign_in: {
                  email_label: 'Endereço de e-mail',
                  password_label: 'Sua senha',
                  email_input_placeholder: 'Seu endereço de e-mail',
                  password_input_placeholder: 'Sua senha',
                  button_label: 'Entrar',
                  social_provider_text: 'Entrar com {{provider}}',
                  link_text: 'Já tem uma conta? Entre',
                },
                sign_up: {
                  email_label: 'Endereço de e-mail',
                  password_label: 'Crie uma senha',
                  email_input_placeholder: 'Seu endereço de e-mail',
                  password_input_placeholder: 'Crie uma senha',
                  button_label: 'Cadastrar',
                  social_provider_text: 'Cadastrar com {{provider}}',
                  link_text: 'Não tem uma conta? Cadastre-se',
                },
                forgotten_password: {
                  email_label: 'Endereço de e-mail',
                  email_input_placeholder: 'Seu endereço de e-mail',
                  button_label: 'Enviar instruções de recuperação',
                  link_text: 'Esqueceu sua senha?',
                },
              },
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default Login;