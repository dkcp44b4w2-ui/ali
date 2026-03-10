import { useState, useMemo } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { calculateSalary, SMIC_HOURLY } from '@/utils/helpers';

export default function SalaryTab({ timesheets, users }) {
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));

  const salaryData = useMemo(() => {
    const agents = users.filter(u => u.role === 'agent');
    
    return agents.map(agent => {
      const agentTimesheets = timesheets.filter(t => 
        t.user_id === agent.id && t.date.startsWith(selectedMonth)
      );

      const totalHours = agentTimesheets.reduce((sum, t) => sum + t.hours_worked, 0);
      const saturdayHours = agentTimesheets
        .filter(t => t.is_saturday)
        .reduce((sum, t) => sum + t.hours_worked, 0);
      const daysWorked = agentTimesheets.filter(t => t.status === 'present').length;

      const salary = calculateSalary(agent, totalHours, saturdayHours, daysWorked);

      return {
        agent,
        totalHours: totalHours.toFixed(2),
        saturdayHours: saturdayHours.toFixed(2),
        daysWorked,
        salary: salary.toFixed(2)
      };
    });
  }, [timesheets, users, selectedMonth]);

  return (
    <div className="bg-white border border-slate-200 p-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-heading font-bold uppercase">Estimation Salaires</h2>
        
        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
          <SelectTrigger className="w-48" data-testid="salary-month-select">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: 12 }, (_, i) => {
              const date = new Date(2024, i);
              const value = `2024-${String(i + 1).padStart(2, '0')}`;
              const label = date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
              return <SelectItem key={value} value={value}>{label}</SelectItem>;
            })}
          </SelectContent>
        </Select>
      </div>

      <div className="mb-8 p-4 bg-slate-100 border border-slate-200">
        <p className="text-sm uppercase font-bold mb-2">Informations</p>
        <div className="grid md:grid-cols-3 gap-4 text-sm">
          <div>
            <strong>SMIC Horaire:</strong> {SMIC_HOURLY}€
          </div>
          <div>
            <strong>Heures Sup:</strong> +25%
          </div>
          <div>
            <strong>Samedi:</strong> +50%
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {salaryData.map(({ agent, totalHours, saturdayHours, daysWorked, salary }) => (
          <div key={agent.id} className="border border-slate-200 p-6" data-testid={`salary-card-${agent.id}`}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-heading font-bold">{agent.name}</h3>
                <p className="text-sm text-slate-600 capitalize">{agent.salary_type?.replace('_', ' ')}</p>
              </div>
              <div className="text-right">
                <p className="text-sm uppercase tracking-wider text-slate-600 mb-1">Estimation</p>
                <p className="text-3xl font-heading font-bold text-primary" data-testid={`salary-amount-${agent.id}`}>
                  {salary}€
                </p>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-4 pt-4 border-t border-slate-200">
              <div>
                <p className="text-sm text-slate-600">Heures Totales</p>
                <p className="text-lg font-bold">{totalHours}h</p>
              </div>
              <div>
                <p className="text-sm text-slate-600">Heures Samedi</p>
                <p className="text-lg font-bold">{saturdayHours}h</p>
              </div>
              <div>
                <p className="text-sm text-slate-600">Jours Travaillés</p>
                <p className="text-lg font-bold">{daysWorked}</p>
              </div>
            </div>

            {agent.salary_config && (
              <div className="mt-4 p-3 bg-slate-50 text-sm">
                <strong className="font-bold">Règle de calcul:</strong>
                <ul className="mt-2 space-y-1 text-slate-600">
                  {agent.salary_type === 'smic' && (
                    <>
                      <li>• Base: SMIC horaire ({SMIC_HOURLY}€/h)</li>
                      <li>• Heures sup (>35h/semaine): +25%</li>
                      <li>• Samedi: +50%</li>
                    </>
                  )}
                  {agent.salary_type === 'smic_minus' && (
                    <>
                      <li>• Base: SMIC horaire ({SMIC_HOURLY}€/h)</li>
                      <li>• Déduction fixe: -{agent.salary_config.deduction}€</li>
                    </>
                  )}
                  {agent.salary_type === 'hourly' && (
                    <>
                      <li>• Taux horaire: {agent.salary_config.hourly_rate}€/h</li>
                      <li>• Déduction journalière: -{agent.salary_config.daily_deduction}€ par jour travaillé</li>
                    </>
                  )}
                </ul>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}