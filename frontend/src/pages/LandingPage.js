import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { contactAPI } from '@/utils/api';

export default function LandingPage() {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await contactAPI.submit(formData);
      toast.success('Message envoyé avec succès !');
      setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (error) {
      toast.error('Erreur lors de l\'envoi du message');
    } finally {
      setLoading(false);
    }
  };

  const clientLogos = [
    {
      name: 'KNAPP',
      url: 'https://customer-assets.emergentagent.com/job_0a14d6dc-0d93-4d0f-83cc-5e848476a232/artifacts/jeyu1lmp_IMG_6142.jpeg'
    },
    {
      name: 'Geodis',
      url: 'https://customer-assets.emergentagent.com/job_0a14d6dc-0d93-4d0f-83cc-5e848476a232/artifacts/2pos8iqk_IMG_6140.jpeg'
    },
    {
      name: 'Vanderlande',
      url: 'https://customer-assets.emergentagent.com/job_0a14d6dc-0d93-4d0f-83cc-5e848476a232/artifacts/sq7tzw90_IMG_6141.jpeg'
    },
    {
      name: 'Tecma Aries',
      url: 'https://customer-assets.emergentagent.com/job_0a14d6dc-0d93-4d0f-83cc-5e848476a232/artifacts/38c461tu_IMG_6144.jpeg'
    }
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="w-full px-2 md:px-6 py-4">
          <div className="flex flex-col items-center">
            {/* Logo grand format prenant toute la largeur */}
            <div className="w-full mb-4">
              <img 
                src="https://customer-assets.emergentagent.com/job_completion-hub-20/artifacts/8bve1ijy_1E42678A-DC10-4076-9445-DB16507ABC03.png"
                alt="MainTech-Pro Logo"
                className="w-full h-auto object-contain"
                style={{ maxHeight: '250px' }}
              />
            </div>
            
            <button 
              className="md:hidden text-primary p-2 mb-4"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Menu"
            >
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>

            <nav className={`${mobileMenuOpen ? 'flex' : 'hidden'} md:flex flex-col md:flex-row gap-1 md:gap-6 lg:gap-10 items-center w-full md:w-auto justify-center flex-wrap`}>
              <a href="#accueil" onClick={() => setMobileMenuOpen(false)} className="text-sm uppercase font-semibold tracking-widest hover:text-primary transition-colors py-3 md:py-0 border-b-2 border-transparent hover:border-primary">Accueil</a>
              <a href="#apropos" onClick={() => setMobileMenuOpen(false)} className="text-sm uppercase font-semibold tracking-widest hover:text-primary transition-colors py-3 md:py-0 border-b-2 border-transparent hover:border-primary">À Propos</a>
              <a href="#services" onClick={() => setMobileMenuOpen(false)} className="text-sm uppercase font-semibold tracking-widest hover:text-primary transition-colors py-3 md:py-0 border-b-2 border-transparent hover:border-primary">Services</a>
              <a href="#clients" onClick={() => setMobileMenuOpen(false)} className="text-sm uppercase font-semibold tracking-widest hover:text-primary transition-colors py-3 md:py-0 border-b-2 border-transparent hover:border-primary">Clients</a>
              <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="text-sm uppercase font-semibold tracking-widest hover:text-primary transition-colors py-3 md:py-0 border-b-2 border-transparent hover:border-primary">FAQ</a>
              <a href="#actualites" onClick={() => setMobileMenuOpen(false)} className="text-sm uppercase font-semibold tracking-widest hover:text-primary transition-colors py-3 md:py-0 border-b-2 border-transparent hover:border-primary">Actualités</a>
              <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="text-sm uppercase font-semibold tracking-widest hover:text-primary transition-colors py-3 md:py-0 border-b-2 border-transparent hover:border-primary">Contact</a>
            </nav>
          </div>
        </div>
      </header>

      <section id="accueil" className="relative min-h-[700px] flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#001F3F] via-[#003D7A] to-[#0056D2]">
        <div 
          className="absolute inset-0 z-0"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1647427060118-4911c9821b82?crop=entropy&cs=srgb&fm=jpg&q=85)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-primary/90 to-primary/70"></div>
        </div>
        
        <div className="container mx-auto px-4 z-10 relative text-white">
          <div className="max-w-3xl">
            <h1 className="text-6xl md:text-8xl font-heading font-bold uppercase tracking-tight mb-6">
              MAINTENANCE<br />INDUSTRIELLE
            </h1>
            <p className="text-xl md:text-2xl mb-8 leading-relaxed">
              Expertise en mécanique, pneumatique, hydraulique, électrique, automatisme et robotique
            </p>
            <div className="flex flex-wrap gap-4">
              <Button 
                onClick={() => navigate('/login')}
                className="bg-secondary hover:bg-secondary/90 text-white uppercase tracking-wider font-bold text-lg h-16 px-12 shadow-2xl"
                data-testid="effectif-cta-button"
              >
                📋 MON EFFECTIF
              </Button>
              <Button 
                onClick={() => document.getElementById('contact').scrollIntoView({ behavior: 'smooth' })}
                className="border-2 border-white text-white hover:bg-white hover:text-primary uppercase tracking-wider font-bold text-sm h-12 px-8"
                data-testid="contact-cta-button"
              >
                Nous Contacter
              </Button>
              <Button 
                onClick={() => document.getElementById('services').scrollIntoView({ behavior: 'smooth' })}
                className="border-2 border-white text-white hover:bg-white hover:text-primary uppercase tracking-wider font-bold text-sm h-12 px-8"
                data-testid="services-cta-button"
              >
                Nos Services
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section id="apropos" className="py-24 md:py-32 bg-slate-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <p className="text-sm uppercase tracking-widest text-secondary font-bold mb-4">Notre Histoire</p>
            <h2 className="text-4xl md:text-5xl font-heading font-bold uppercase tracking-tight">À Propos de MainTech-Pro</h2>
          </div>

          <div className="max-w-4xl mx-auto mb-16">
            <div className="bg-white border border-slate-200 p-8 md:p-12">
              <h3 className="text-2xl font-heading font-bold mb-6 text-primary">Notre Vision</h3>
              <p className="text-lg leading-relaxed text-slate-700 mb-6">
                MainTech-Pro est née de la passion pour l'excellence technique et l'innovation industrielle. 
                Spécialisés dans la maintenance industrielle, nous accompagnons les entreprises dans l'optimisation 
                et la pérennité de leurs équipements de production.
              </p>
              <p className="text-lg leading-relaxed text-slate-700">
                Notre expertise couvre l'ensemble des technologies industrielles : mécanique, pneumatique, hydraulique, 
                électrique, automatisme et robotique. Nous intervenons sur les plus grandes marques (Fanuc, ABB, Omron, Sepro) 
                avec une approche à la fois préventive, curative et d'amélioration continue.
              </p>
            </div>
          </div>

          <div className="mb-16">
            <h3 className="text-3xl font-heading font-bold text-center mb-12">Notre Équipe</h3>
            <div className="grid md:grid-cols-4 gap-8">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 border-2 border-blue-400 p-6 text-center hover:shadow-xl transition-all transform hover:-translate-y-1">
                <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm">
                  <span className="text-3xl font-heading font-bold text-white">KA</span>
                </div>
                <h4 className="font-heading font-bold text-xl mb-2 text-white">Khattabi Ali</h4>
                <p className="text-sm uppercase tracking-wider text-white/90 font-bold mb-2">Président</p>
                <p className="text-sm text-white/80">Direction & Management</p>
              </div>

              <div className="bg-gradient-to-br from-orange-500 to-orange-600 border-2 border-orange-400 p-6 text-center hover:shadow-xl transition-all transform hover:-translate-y-1">
                <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm">
                  <span className="text-3xl font-heading font-bold text-white">OO</span>
                </div>
                <h4 className="font-heading font-bold text-xl mb-2 text-white">Omar Ouabdelmoumen</h4>
                <p className="text-sm uppercase tracking-wider text-white/90 font-bold mb-2">Agent de Maintenance</p>
                <p className="text-sm text-white/80">Expert Technique</p>
              </div>

              <div className="bg-gradient-to-br from-purple-500 to-purple-600 border-2 border-purple-400 p-6 text-center hover:shadow-xl transition-all transform hover:-translate-y-1">
                <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm">
                  <span className="text-3xl font-heading font-bold text-white">AL</span>
                </div>
                <h4 className="font-heading font-bold text-xl mb-2 text-white">Amine Lajdel</h4>
                <p className="text-sm uppercase tracking-wider text-white/90 font-bold mb-2">Agent de Maintenance</p>
                <p className="text-sm text-white/80">Spécialiste Robotique</p>
              </div>

              <div className="bg-gradient-to-br from-teal-500 to-teal-600 border-2 border-teal-400 p-6 text-center hover:shadow-xl transition-all transform hover:-translate-y-1">
                <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm">
                  <span className="text-3xl font-heading font-bold text-white">AM</span>
                </div>
                <h4 className="font-heading font-bold text-xl mb-2 text-white">Abdelillah Mallouk</h4>
                <p className="text-sm uppercase tracking-wider text-white/90 font-bold mb-2">Agent de Maintenance</p>
                <p className="text-sm text-white/80">Expert Automatisme</p>
              </div>
            </div>
          </div>

          <div className="max-w-4xl mx-auto">
            <h3 className="text-3xl font-heading font-bold text-center mb-12">Nos Valeurs</h3>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 border-2 border-blue-400 p-6 shadow-lg hover:shadow-xl transition-all">
                <h4 className="font-heading font-bold text-2xl mb-3 text-white">🏆 Excellence</h4>
                <p className="text-white/90">Un travail de qualité irréprochable sur chaque intervention</p>
              </div>
              <div className="bg-gradient-to-br from-green-500 to-green-600 border-2 border-green-400 p-6 shadow-lg hover:shadow-xl transition-all">
                <h4 className="font-heading font-bold text-2xl mb-3 text-white">⚡ Réactivité</h4>
                <p className="text-white/90">Disponibilité et intervention rapide pour minimiser les arrêts</p>
              </div>
              <div className="bg-gradient-to-br from-purple-500 to-purple-600 border-2 border-purple-400 p-6 shadow-lg hover:shadow-xl transition-all">
                <h4 className="font-heading font-bold text-2xl mb-3 text-white">💡 Innovation</h4>
                <p className="text-white/90">Amélioration continue de vos process industriels</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="services" className="py-24 md:py-32">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <p className="text-sm uppercase tracking-widest text-secondary font-bold mb-4">Excellence Technique</p>
            <h2 className="text-4xl md:text-5xl font-heading font-bold uppercase tracking-tight">Nos Compétences</h2>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-300 p-8 hover:shadow-xl transition-all duration-200 transform hover:-translate-y-1">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center mb-6 rounded-lg shadow-md">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <h3 className="text-2xl font-heading font-semibold mb-4 text-blue-900">Maintenance Préventive</h3>
              <p className="text-blue-800 leading-relaxed">
                Inspection régulière et entretien programmé pour éviter les pannes et optimiser la durée de vie de vos équipements.
              </p>
            </div>

            <div className="bg-gradient-to-br from-orange-50 to-orange-100 border-2 border-orange-300 p-8 hover:shadow-xl transition-all duration-200 transform hover:-translate-y-1">
              <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center mb-6 rounded-lg shadow-md">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h3 className="text-2xl font-heading font-semibold mb-4 text-orange-900">Maintenance Curative</h3>
              <p className="text-orange-800 leading-relaxed">
                Intervention rapide en cas de panne pour remettre en service vos installations dans les meilleurs délais.
              </p>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-green-100 border-2 border-green-300 p-8 hover:shadow-xl transition-all duration-200 transform hover:-translate-y-1">
              <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center mb-6 rounded-lg shadow-md">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <h3 className="text-2xl font-heading font-semibold mb-4 text-green-900">Amélioration Continue</h3>
              <p className="text-green-800 leading-relaxed">
                Modernisation et optimisation de vos process industriels pour améliorer performance et efficacité.
              </p>
            </div>
          </div>

          <div className="mt-16 bg-white border border-slate-200 p-8">
            <h3 className="text-2xl font-heading font-semibold mb-6">Technologies Maîtrisées</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-secondary mt-2"></div>
                <div>
                  <strong className="font-bold">Robotique:</strong> Fanuc, ABB, Omron, Sepro
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-secondary mt-2"></div>
                <div>
                  <strong className="font-bold">Automatisme:</strong> Programmation API, supervision
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-secondary mt-2"></div>
                <div>
                  <strong className="font-bold">Mécanique:</strong> Montage, ajustement, dépannage
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-secondary mt-2"></div>
                <div>
                  <strong className="font-bold">Électrique:</strong> Installation, câblage, diagnostic
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-secondary mt-2"></div>
                <div>
                  <strong className="font-bold">Pneumatique & Hydraulique:</strong> Circuits, vérins, pompes
                </div>
              </div>
            </div>
          </div>

          <div className="mt-16">
            <h3 className="text-2xl font-heading font-semibold mb-6 text-center">Nos Réalisations</h3>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="overflow-hidden border border-slate-200 hover:shadow-xl transition-all duration-300">
                <img 
                  src="https://customer-assets.emergentagent.com/job_maint-solutions-2/artifacts/wv490uw6_IMG_5926.jpeg"
                  alt="Robots industriels Tecma Aries"
                  className="w-full h-64 object-cover"
                />
                <div className="p-4 bg-white">
                  <p className="text-sm font-bold uppercase text-primary">Robots Industriels</p>
                  <p className="text-sm text-slate-600">Installation et maintenance robots Tecma Aries</p>
                </div>
              </div>
              
              <div className="overflow-hidden border border-slate-200 hover:shadow-xl transition-all duration-300">
                <img 
                  src="https://customer-assets.emergentagent.com/job_maint-solutions-2/artifacts/0v5s2z1c_IMG_5925.jpeg"
                  alt="Robot de production"
                  className="w-full h-64 object-cover"
                />
                <div className="p-4 bg-white">
                  <p className="text-sm font-bold uppercase text-primary">Automatisation</p>
                  <p className="text-sm text-slate-600">Intégration systèmes automatisés</p>
                </div>
              </div>
              
              <div className="overflow-hidden border border-slate-200 hover:shadow-xl transition-all duration-300">
                <img 
                  src="https://customer-assets.emergentagent.com/job_maint-solutions-2/artifacts/0m9ju7nx_IMG_5917.jpeg"
                  alt="Machine d'emballage Tecma"
                  className="w-full h-64 object-cover"
                />
                <div className="p-4 bg-white">
                  <p className="text-sm font-bold uppercase text-primary">Machines Spéciales</p>
                  <p className="text-sm text-slate-600">Maintenance machines d'emballage</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="clients" className="py-24 md:py-32 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <p className="text-sm uppercase tracking-widest text-secondary font-bold mb-4">Ils Nous Font Confiance</p>
            <h2 className="text-4xl md:text-5xl font-heading font-bold uppercase tracking-tight">Nos Références</h2>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 items-center mb-16">
            {clientLogos.map((client, idx) => (
              <div 
                key={idx}
                className="flex items-center justify-center p-6 grayscale hover:grayscale-0 transition-all duration-300"
                data-testid={`client-logo-${client.name.toLowerCase().replace(' ', '-')}`}
              >
                <img 
                  src={client.url} 
                  alt={`Logo ${client.name}`}
                  className="max-w-full h-16 object-contain"
                />
              </div>
            ))}
          </div>

          <div className="max-w-4xl mx-auto">
            <div className="bg-slate-50 border-l-4 border-secondary p-8">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-secondary/10 flex-shrink-0 flex items-center justify-center">
                  <svg className="w-6 h-6 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-xl font-heading font-bold mb-3 text-primary">TECMA ARIES</h3>
                  <p className="text-slate-700 leading-relaxed">
                    <strong>Mission:</strong> Assistance technique au montage, ajustage mécanique et câblage électrique de machine spéciale d'emballage en atelier
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="faq" className="py-24 md:py-32 bg-slate-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <p className="text-sm uppercase tracking-widest text-secondary font-bold mb-4">Questions Fréquentes</p>
            <h2 className="text-4xl md:text-5xl font-heading font-bold uppercase tracking-tight">FAQ</h2>
          </div>

          <div className="max-w-4xl mx-auto space-y-4">
            <details className="bg-white border border-slate-200 p-6 group">
              <summary className="font-heading font-bold text-lg cursor-pointer flex justify-between items-center">
                Quels types de machines prenez-vous en charge ?
                <span className="text-secondary group-open:rotate-180 transition-transform">▼</span>
              </summary>
              <p className="mt-4 text-slate-600 leading-relaxed">
                Nous intervenons sur tous types d'équipements industriels : robots (Fanuc, ABB, Omron, Sepro), 
                systèmes pneumatiques et hydrauliques, installations électriques, automates programmables et 
                machines spéciales d'emballage. Notre équipe maîtrise les technologies des principaux fabricants.
              </p>
            </details>

            <details className="bg-white border border-slate-200 p-6 group">
              <summary className="font-heading font-bold text-lg cursor-pointer flex justify-between items-center">
                Proposez-vous des contrats de maintenance préventive ?
                <span className="text-secondary group-open:rotate-180 transition-transform">▼</span>
              </summary>
              <p className="mt-4 text-slate-600 leading-relaxed">
                Oui, nous proposons des contrats de maintenance préventive adaptés à vos besoins. Ces contrats 
                incluent des inspections régulières, l'entretien programmé de vos équipements et un suivi personnalisé 
                pour anticiper les pannes et optimiser la durée de vie de vos installations.
              </p>
            </details>

            <details className="bg-white border border-slate-200 p-6 group">
              <summary className="font-heading font-bold text-lg cursor-pointer flex justify-between items-center">
                Quel est votre délai d'intervention en cas de panne ?
                <span className="text-secondary group-open:rotate-180 transition-transform">▼</span>
              </summary>
              <p className="mt-4 text-slate-600 leading-relaxed">
                Nous nous engageons à intervenir rapidement en cas de panne. Selon l'urgence et la disponibilité, 
                nos équipes peuvent se mobiliser dans les 24h pour une intervention curative. Pour nos clients sous 
                contrat, les délais d'intervention sont encore plus courts avec une priorisation des demandes.
              </p>
            </details>

            <details className="bg-white border border-slate-200 p-6 group">
              <summary className="font-heading font-bold text-lg cursor-pointer flex justify-between items-center">
                Travaillez-vous sur site ou en atelier ?
                <span className="text-secondary group-open:rotate-180 transition-transform">▼</span>
              </summary>
              <p className="mt-4 text-slate-600 leading-relaxed">
                Nous intervenons aussi bien sur site client que dans notre atelier selon les besoins. Pour les 
                interventions urgentes, les maintenances courantes et les installations, nous nous déplaçons chez vous. 
                Pour les réparations complexes nécessitant un environnement contrôlé, nous pouvons accueillir vos 
                équipements dans notre atelier équipé.
              </p>
            </details>

            <details className="bg-white border border-slate-200 p-6 group">
              <summary className="font-heading font-bold text-lg cursor-pointer flex justify-between items-center">
                Comment obtenir un devis ?
                <span className="text-secondary group-open:rotate-180 transition-transform">▼</span>
              </summary>
              <p className="mt-4 text-slate-600 leading-relaxed">
                Pour obtenir un devis personnalisé, contactez-nous via notre formulaire de contact ou directement 
                par email à info@maintech-pro.fr. Décrivez votre besoin (maintenance préventive, dépannage, 
                amélioration) et nous vous répondrons rapidement avec une proposition adaptée à votre situation.
              </p>
            </details>
          </div>
        </div>
      </section>

      <section id="actualites" className="py-24 md:py-32">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <p className="text-sm uppercase tracking-widest text-secondary font-bold mb-4">Restez Informé</p>
            <h2 className="text-4xl md:text-5xl font-heading font-bold uppercase tracking-tight">Actualités</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <article className="bg-white border border-slate-200 overflow-hidden hover:shadow-lg transition-all">
              <div className="h-48 bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
                <span className="text-6xl">🤖</span>
              </div>
              <div className="p-6">
                <p className="text-xs uppercase tracking-wider text-secondary font-bold mb-2">Mars 2024</p>
                <h3 className="text-xl font-heading font-bold mb-3">Nouvelle Collaboration avec Tecma Aries</h3>
                <p className="text-slate-600 leading-relaxed mb-4">
                  MainTech-Pro renforce son partenariat avec Tecma Aries pour l'assistance technique au montage 
                  et à la maintenance de machines spéciales d'emballage en atelier.
                </p>
              </div>
            </article>

            <article className="bg-white border border-slate-200 overflow-hidden hover:shadow-lg transition-all">
              <div className="h-48 bg-gradient-to-br from-secondary to-secondary/70 flex items-center justify-center">
                <span className="text-6xl">⚙️</span>
              </div>
              <div className="p-6">
                <p className="text-xs uppercase tracking-wider text-secondary font-bold mb-2">Février 2024</p>
                <h3 className="text-xl font-heading font-bold mb-3">Formation Robotique Avancée</h3>
                <p className="text-slate-600 leading-relaxed mb-4">
                  Notre équipe a suivi une formation spécialisée sur les dernières générations de robots Fanuc 
                  pour toujours offrir le meilleur service à nos clients.
                </p>
              </div>
            </article>

            <article className="bg-white border border-slate-200 overflow-hidden hover:shadow-lg transition-all">
              <div className="h-48 bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
                <span className="text-6xl">🏆</span>
              </div>
              <div className="p-6">
                <p className="text-xs uppercase tracking-wider text-secondary font-bold mb-2">Janvier 2024</p>
                <h3 className="text-xl font-heading font-bold mb-3">Extension de Notre Zone d'Intervention</h3>
                <p className="text-slate-600 leading-relaxed mb-4">
                  MainTech-Pro élargit sa zone d'intervention pour mieux servir ses clients avec des délais 
                  d'intervention encore plus rapides sur toute la région.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section id="contact" className="py-24 md:py-32 bg-slate-50">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-12">
              <p className="text-sm uppercase tracking-widest text-secondary font-bold mb-4">Restons en Contact</p>
              <h2 className="text-4xl md:text-5xl font-heading font-bold uppercase tracking-tight">Contactez-Nous</h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 bg-white border border-slate-200 p-8" data-testid="contact-form">
              <div>
                <label className="block text-sm font-bold uppercase tracking-wider mb-2">Nom *</label>
                <Input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="h-12 border-2 border-slate-200 focus:border-primary font-medium"
                  data-testid="contact-name-input"
                />
              </div>
              
              <div>
                <label className="block text-sm font-bold uppercase tracking-wider mb-2">Email *</label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  className="h-12 border-2 border-slate-200 focus:border-primary font-medium"
                  data-testid="contact-email-input"
                />
              </div>
              
              <div>
                <label className="block text-sm font-bold uppercase tracking-wider mb-2">Téléphone</label>
                <Input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="h-12 border-2 border-slate-200 focus:border-primary font-medium"
                  data-testid="contact-phone-input"
                />
              </div>
              
              <div>
                <label className="block text-sm font-bold uppercase tracking-wider mb-2">Sujet *</label>
                <Input
                  type="text"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  required
                  className="h-12 border-2 border-slate-200 focus:border-primary font-medium"
                  data-testid="contact-subject-input"
                />
              </div>
              
              <div>
                <label className="block text-sm font-bold uppercase tracking-wider mb-2">Message *</label>
                <Textarea
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  required
                  rows={6}
                  className="border-2 border-slate-200 focus:border-primary font-medium resize-none"
                  data-testid="contact-message-input"
                />
              </div>
              
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-secondary hover:bg-secondary/90 text-white uppercase tracking-wider font-bold text-sm h-12 px-8"
                data-testid="contact-submit-button"
              >
                {loading ? 'Envoi en cours...' : 'Envoyer le message'}
              </Button>
            </form>

            <div className="mt-12 text-center">
              <p className="text-slate-600 mb-2">
                <strong className="font-bold">Email:</strong> info@maintech-pro.fr
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-[#0F172A] text-white py-12">
        <div className="container mx-auto px-4 text-center">
          <img 
            src="https://customer-assets.emergentagent.com/job_0a14d6dc-0d93-4d0f-83cc-5e848476a232/artifacts/4lbuggiv_1E42678A-DC10-4076-9445-DB16507ABC03.png"
            alt="MainTech-Pro Logo"
            className="h-20 md:h-24 lg:h-28 mx-auto mb-6"
          />
          <p className="text-slate-400">© 2024 MainTech-Pro. Tous droits réservés.</p>
        </div>
      </footer>
    </div>
  );
}
