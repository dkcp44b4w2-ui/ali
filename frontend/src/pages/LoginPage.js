import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { authAPI } from '@/utils/api';
import { Lock, ArrowRight } from 'lucide-react';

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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 p-4">
      <div className="w-full max-w-md animate-fade-in">
        <div className="text-center mb-8">
          <div className="inline-block p-4 bg-white rounded-2xl shadow-soft mb-6">
            <img 
              src="https://customer-assets.emergentagent.com/job_0a14d6dc-0d93-4d0f-83cc-5e848476a232/artifacts/4lbuggiv_1E42678A-DC10-4076-9445-DB16507ABC03.png"
              alt="MainTech-Pro Logo"
              className="h-20 md:h-24"
            />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
            Espace Équipe
          </h1>
          <p className="text-muted-foreground">Connectez-vous avec votre code d'accès</p>
        </div>

        <Card className="shadow-soft-lg border-border/50 animate-slide-up">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Lock className="w-5 h-5 text-blue-600" />
              Connexion Sécurisée
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6" data-testid="login-form">
              <div>
                <label className="block text-sm font-medium mb-2 text-foreground">
                  Code d'Accès
                </label>
                <Input
                  type="text"
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  required
                  placeholder="Entrez votre code"
                  className="h-12 border-border focus:border-blue-500 transition-colors"
                  data-testid="access-code-input"
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium h-12 shadow-md hover:shadow-lg transition-all duration-200 group"
                data-testid="login-submit-button"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Connexion...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    Se Connecter
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </span>
                )}
              </Button>
            </form>

            <div className="mt-6 pt-6 border-t border-border/50">
              <div className="bg-blue-50/50 rounded-lg p-4">
                <p className="text-xs font-medium text-blue-900 mb-2">Codes de test disponibles :</p>
                <div className="space-y-1 text-xs text-blue-700">
                  <p>• <span className="font-mono bg-white px-2 py-0.5 rounded">ADMIN2024</span> - Administrateur</p>
                  <p>• <span className="font-mono bg-white px-2 py-0.5 rounded">OMAR2024</span> - Agent</p>
                  <p>• <span className="font-mono bg-white px-2 py-0.5 rounded">AMINE2024</span> - Agent</p>
                  <p>• <span className="font-mono bg-white px-2 py-0.5 rounded">MALLOUK2024</span> - Agent</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="text-center mt-6">
          <Button
            onClick={() => navigate('/')}
            className="text-blue-600 hover:text-blue-700 font-medium hover:underline"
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
