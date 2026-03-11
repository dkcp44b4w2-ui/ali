import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { authAPI } from '@/utils/api';

export default function LoginPage({ onLogin }) {
  const [accessCode, setAccessCode] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const response = await authAPI.login(accessCode);
      onLogin(response.data);
      toast.success(`Bienvenue ${response.data.name} !`);
      navigate(response.data.role === 'admin' ? '/admin' : '/dashboard');
    } catch (error) {
      toast.error('Code d\'accès invalide');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img 
            src="https://customer-assets.emergentagent.com/job_0a14d6dc-0d93-4d0f-83cc-5e848476a232/artifacts/4lbuggiv_1E42678A-DC10-4076-9445-DB16507ABC03.png"
            alt="MainTech-Pro Logo"
            className="h-24 md:h-32 lg:h-36 mx-auto mb-6"
          />
          <h1 className="text-4xl font-heading font-bold uppercase tracking-tight text-primary mb-2">
            Espace Équipe
          </h1>
          <p className="text-slate-600">Connectez-vous avec votre code d'accès</p>
        </div>

        <div className="bg-white border-2 border-slate-200 p-8">
          <form onSubmit={handleSubmit} className="space-y-6" data-testid="login-form">
            <div>
              <label className="block text-sm font-bold uppercase tracking-wider mb-2">
                Code d'Accès
              </label>
              <Input
                type="text"
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
                required
                placeholder="Entrez votre code"
                className="h-12 border-2 border-slate-200 focus:border-primary font-medium"
                data-testid="access-code-input"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-secondary hover:bg-secondary/90 text-white uppercase tracking-wider font-bold text-sm h-12"
              data-testid="login-submit-button"
            >
              {loading ? 'Connexion...' : 'Se Connecter'}
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-slate-200">
            <p className="text-sm text-slate-600 text-center">
              Codes par défaut : ADMIN2024 (admin), OMAR2024, AMINE2024, MALLOUK2024 (agents)
            </p>
          </div>
        </div>

        <div className="text-center mt-6">
          <Button
            onClick={() => navigate('/')}
            className="text-primary hover:underline"
            variant="ghost"
            data-testid="back-to-home-button"
          >
            ← Retour au site
          </Button>
        </div>
      </div>
    </div>
  );
}
