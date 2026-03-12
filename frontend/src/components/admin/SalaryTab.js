import { useState, useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { salariesAPI } from '@/utils/api';
import { toast } from 'sonner';

export default function SalaryTab({ users }) {
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [salaries, setSalaries] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchSalaries();
  }, [selectedMonth]);

  const fetchSalaries = async () => {
    setLoading(true);
    try {
      const response = await salariesAPI.calculate({ month: selectedMonth });
      setSalaries(response.data);
    } catch (error) {
      toast.error('Erreur lors du calcul des salaires');
      setSalaries([]);
    } finally {
      setLoading(false);
    }
  };

  const getSalaryTypeLabel = (type) => {
    const labels = {
      'fixed_plus': 'Salaire Fixe + Primes',
      'smic_net_deduction': 'SMIC avec Déductions',
      'hourly': 'Taux Horaire',
      'smic_simple': 'SMIC Simple'
    };
    return labels[type] || type;
  };

  return (
    <div className="bg-white border border-slate-200 p-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-heading font-bold uppercase">💰 Calcul des Salaires</h2>
        
        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
          <SelectTrigger className="w-48" data-testid="salary-month-select">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: 12 }, (_, i) => {
              const date = new Date(2026, i);
              const value = `2026-${String(i + 1).padStart(2, '0')}`;
              const label = date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
              return <SelectItem key={value} value={value}>{label}</SelectItem>;
            })}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="text-center py-8">
          <p className="text-slate-600">Calcul en cours...</p>
        </div>
      ) : salaries.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-slate-600">Aucun pointage pour ce mois</p>
        </div>
      ) : (
        <div className="space-y-6">
          {salaries.map((salary) => (
            <div key={salary.user_id} className="border-2 border-slate-200 rounded-lg overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-4">
                <div className="flex justify-between items-center text-white">
                  <div>
                    <h3 className="text-xl font-bold">{salary.user_name}</h3>
                    <p className="text-sm opacity-90">{getSalaryTypeLabel(salary.salary_type)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm opacity-90">Heures travaillées</p>
                    <p className="text-3xl font-bold">{salary.total_hours}h</p>
                  </div>
                </div>
              </div>

              {/* Breakdown */}
              <div className="p-6 bg-slate-50">
                <div className="grid md:grid-cols-2 gap-4">
                  {/* Left Column - Details */}
                  <div className="space-y-3">
                    <h4 className="font-bold text-slate-700 mb-3 uppercase text-sm">Détails</h4>
                    
                    {Object.entries(salary.breakdown).map(([key, value]) => {
                      if (key === 'gross_salary' || key === 'net_salary') return null;
                      
                      const labels = {
                        'base_salary': 'Salaire de base',
                        'base_smic': 'SMIC de base',
                        'total_hours': 'Heures totales',
                        'overtime_hours': 'Heures supplémentaires',
                        'overtime_pay': 'Prime heures sup',
                        'saturday_hours': 'Heures samedi',
                        'saturday_bonus': 'Prime samedi',
                        'meal_allowance': 'Panier repas',
                        'transport_allowance': 'Indemnités transport',
                        'social_charges_rate': 'Taux charges sociales',
                        'social_charges': 'Charges sociales',
                        'after_charges': 'Après charges',
                        'net_deduction': 'Déduction net',
                        'base_net': 'Base nette',
                        'monthly_deduction': 'Déduction mensuelle',
                        'adjusted_base': 'Base ajustée',
                        'hourly_rate': 'Taux horaire',
                        'gross_from_hours': 'Brut des heures',
                        'days_worked': 'Jours travaillés',
                        'daily_deduction': 'Déduction journalière',
                        'total_deduction': 'Déduction totale',
                        'deduction_rate': 'Taux de charges',
                        'deduction_amount': 'Montant des charges'
                      };
                      
                      const label = labels[key] || key;
                      const isNegative = key.includes('deduction');
                      const isRate = key.includes('rate');
                      
                      return (
                        <div key={key} className="flex justify-between items-center py-2 border-b border-slate-200">
                          <span className="text-slate-600">{label}</span>
                          <span className={`font-semibold ${isNegative ? 'text-red-600' : 'text-slate-800'}`}>
                            {isRate ? value : typeof value === 'number' ? `${value}€` : value}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Right Column - Summary */}
                  <div className="space-y-4">
                    <h4 className="font-bold text-slate-700 mb-3 uppercase text-sm">Résumé</h4>
                    
                    <div className="bg-white border-2 border-blue-200 rounded-lg p-4">
                      <p className="text-sm text-slate-600 mb-1">Salaire Brut</p>
                      <p className="text-3xl font-bold text-blue-600">
                        {salary.breakdown.gross_salary}€
                      </p>
                    </div>

                    {salary.breakdown.deduction_rate && (
                      <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4">
                        <p className="text-sm text-red-600 mb-1">
                          Charges Sociales ({salary.breakdown.deduction_rate})
                        </p>
                        <p className="text-xl font-bold text-red-600">
                          -{salary.breakdown.deduction_amount}€
                        </p>
                      </div>
                    )}

                    <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg p-4 text-white">
                      <p className="text-sm opacity-90 mb-1">💰 Salaire Net</p>
                      <p className="text-4xl font-bold">
                        {salary.breakdown.net_salary}€
                      </p>
                    </div>

                    <div className="bg-slate-100 rounded-lg p-3 text-center">
                      <p className="text-xs text-slate-600">Jours travaillés</p>
                      <p className="text-2xl font-bold text-slate-800">{salary.days_worked}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
