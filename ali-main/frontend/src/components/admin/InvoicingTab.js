import { useState, useMemo } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { calculateInvoice } from '@/utils/helpers';

export default function InvoicingTab({ timesheets, users }) {
  const getCurrentMonth = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  };

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());

  // Générer les mois disponibles
  const getMonths = () => {
    const months = [];
    const currentDate = new Date();
    for (let i = -6; i <= 6; i++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() + i, 1);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      months.push({
        value: `${year}-${month}`,
        label: date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
      });
    }
    return months;
  };

  // Calculer les factures par agent
  const agentInvoices = useMemo(() => {
    const agents = users.filter(u => u.role !== 'admin');
    
    return agents.map(agent => {
      const agentTimesheets = timesheets.filter(t => 
        t.date.startsWith(selectedMonth) && 
        t.user_id === agent.id &&
        t.status !== 'absent'
      );

      const totalHours = agentTimesheets.reduce((sum, t) => sum + t.hours_worked, 0);
      const saturdayHours = agentTimesheets
        .filter(t => t.is_saturday)
        .reduce((sum, t) => sum + t.hours_worked, 0);

      const invoice = calculateInvoice(totalHours, saturdayHours);

      return {
        agent,
        totalHours,
        saturdayHours,
        invoice,
        daysWorked: agentTimesheets.length
      };
    });
  }, [timesheets, selectedMonth, users]);

  // Calculer le total global
  const globalTotal = useMemo(() => {
    return agentInvoices.reduce((acc, item) => ({
      regularHours: acc.regularHours + item.invoice.regularHours,
      saturdayHours: acc.saturdayHours + item.invoice.saturdayHours,
      totalHT: acc.totalHT + parseFloat(item.invoice.totalHT),
      totalTTC: acc.totalTTC + parseFloat(item.invoice.totalTTC)
    }), {
      regularHours: 0,
      saturdayHours: 0,
      totalHT: 0,
      totalTTC: 0
    });
  }, [agentInvoices]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 border-2 border-green-200 shadow-lg">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-heading font-bold uppercase text-green-600">
            💰 Factures Mensuelles
          </h2>
          
          <div className="flex gap-4 items-center">
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="w-64 h-12 border-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {getMonths().map(month => (
                  <SelectItem key={month.value} value={month.value}>
                    {month.label.toUpperCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Taux de facturation */}
      <div className="bg-white p-6 border-2 border-green-200 shadow-lg">
        <h3 className="text-xl font-bold mb-4 text-green-900">Taux de Facturation</h3>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="p-4 border-2 border-blue-200 bg-blue-50">
            <p className="text-sm uppercase tracking-wider text-slate-600 mb-2">Taux Horaire Standard</p>
            <p className="text-3xl font-heading font-bold text-blue-600">37.72€ / heure</p>
          </div>
          
          <div className="p-4 border-2 border-orange-200 bg-orange-50">
            <p className="text-sm uppercase tracking-wider text-slate-600 mb-2">Taux Samedi (+50%)</p>
            <p className="text-3xl font-heading font-bold text-orange-600">56.58€ / heure</p>
          </div>
        </div>
      </div>

      {/* Factures par agent */}
      {agentInvoices.length === 0 ? (
        <div className="bg-white p-12 text-center border-2 border-dashed border-slate-300">
          <p className="text-slate-500 text-lg">Aucun agent trouvé</p>
        </div>
      ) : (
        <div className="space-y-6">
          {agentInvoices.map(({ agent, totalHours, saturdayHours, invoice, daysWorked }) => (
            <div key={agent.id} className="bg-white border-2 border-green-200 shadow-xl overflow-hidden">
              {/* Header Agent */}
              <div className="bg-gradient-to-r from-green-500 to-green-600 p-6">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-2xl font-heading font-bold text-white">{agent.name}</h3>
                    <p className="text-white/80 mt-1">
                      Agent de Maintenance - {new Date(selectedMonth + '-01').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-white/80">FACTURE MENSUELLE</p>
                    <p className="text-5xl font-bold text-white">{invoice.totalTTC}€</p>
                    <p className="text-sm text-white/90">TTC</p>
                  </div>
                </div>
              </div>

              {/* Détails de la facture */}
              <div className="p-6">
                <div className="grid md:grid-cols-3 gap-6 mb-6">
                  {/* Total heures */}
                  <div className="p-4 bg-blue-50 border-l-4 border-blue-500">
                    <p className="text-sm text-slate-600 mb-1">Total Heures</p>
                    <p className="text-3xl font-bold text-blue-900">{totalHours.toFixed(2)}h</p>
                  </div>

                  {/* Jours travaillés */}
                  <div className="p-4 bg-purple-50 border-l-4 border-purple-500">
                    <p className="text-sm text-slate-600 mb-1">Jours Travaillés</p>
                    <p className="text-3xl font-bold text-purple-900">{daysWorked}</p>
                  </div>

                  {/* Heures samedi */}
                  <div className="p-4 bg-orange-50 border-l-4 border-orange-500">
                    <p className="text-sm text-slate-600 mb-1">Heures Samedi</p>
                    <p className="text-3xl font-bold text-orange-900">{saturdayHours.toFixed(2)}h</p>
                  </div>
                </div>

                {/* Calculs détaillés */}
                <div className="space-y-3">
                  {/* Heures normales */}
                  <div className="p-4 bg-slate-50 border border-slate-200">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-bold text-slate-900">Heures Normales</p>
                        <p className="text-sm text-slate-600">{invoice.regularHours.toFixed(2)}h × 37.72€</p>
                      </div>
                      <p className="text-2xl font-bold text-slate-900">{invoice.regularHT}€</p>
                    </div>
                  </div>

                  {/* Heures samedi */}
                  <div className="p-4 bg-orange-50 border border-orange-200">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-bold text-orange-900">Heures Samedi (+50%)</p>
                        <p className="text-sm text-orange-700">{invoice.saturdayHours.toFixed(2)}h × 56.58€</p>
                      </div>
                      <p className="text-2xl font-bold text-orange-900">{invoice.saturdayHT}€</p>
                    </div>
                  </div>

                  {/* Total HT */}
                  <div className="p-4 bg-green-100 border-2 border-green-300">
                    <div className="flex justify-between items-center">
                      <p className="text-lg font-bold text-green-900">TOTAL HT</p>
                      <p className="text-3xl font-heading font-bold text-green-900">{invoice.totalHT}€</p>
                    </div>
                  </div>

                  {/* TVA */}
                  <div className="p-4 bg-slate-100 border border-slate-300">
                    <div className="flex justify-between items-center">
                      <p className="text-slate-700">TVA (20%)</p>
                      <p className="text-xl font-bold text-slate-900">{invoice.tva}€</p>
                    </div>
                  </div>

                  {/* Total TTC */}
                  <div className="p-6 bg-gradient-to-r from-green-500 to-green-600 border-2 border-green-400">
                    <div className="flex justify-between items-center">
                      <p className="text-xl font-bold text-white uppercase">TOTAL TTC</p>
                      <p className="text-4xl font-heading font-bold text-white">{invoice.totalTTC}€</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Total Global */}
      {agentInvoices.length > 0 && (
        <div className="bg-gradient-to-r from-green-600 to-green-700 border-4 border-green-400 p-8 shadow-2xl">
          <h3 className="text-2xl font-heading font-bold text-white mb-6 text-center">
            📊 RÉCAPITULATIF GLOBAL DU MOIS
          </h3>
          
          <div className="grid md:grid-cols-4 gap-6 mb-6">
            <div className="text-center p-4 bg-white/20 backdrop-blur-sm">
              <p className="text-sm text-white/80 mb-2">Heures Normales</p>
              <p className="text-3xl font-bold text-white">{globalTotal.regularHours.toFixed(2)}h</p>
            </div>
            <div className="text-center p-4 bg-white/20 backdrop-blur-sm">
              <p className="text-sm text-white/80 mb-2">Heures Samedi</p>
              <p className="text-3xl font-bold text-white">{globalTotal.saturdayHours.toFixed(2)}h</p>
            </div>
            <div className="text-center p-4 bg-white/20 backdrop-blur-sm">
              <p className="text-sm text-white/80 mb-2">Total HT</p>
              <p className="text-3xl font-bold text-white">{globalTotal.totalHT.toFixed(2)}€</p>
            </div>
            <div className="text-center p-4 bg-white/30 backdrop-blur-sm border-2 border-white">
              <p className="text-sm text-white/80 mb-2">Total TTC</p>
              <p className="text-4xl font-bold text-white">{globalTotal.totalTTC.toFixed(2)}€</p>
            </div>
          </div>

          <p className="text-center text-white/90 text-sm">
            Factures générées pour {agentInvoices.length} agent(s) - {new Date(selectedMonth + '-01').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
          </p>
        </div>
      )}
    </div>
  );
}
