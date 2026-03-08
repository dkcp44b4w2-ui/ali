import { useState, useMemo } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { calculateInvoice } from '@/utils/helpers';

export default function InvoicingTab({ timesheets, users }) {
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [selectedUserId, setSelectedUserId] = useState('all');

  const invoiceData = useMemo(() => {
    const filteredTimesheets = timesheets.filter(t => {
      if (!t.date.startsWith(selectedMonth)) return false;
      if (selectedUserId !== 'all' && t.user_id !== selectedUserId) return false;
      return true;
    });

    const totalHours = filteredTimesheets.reduce((sum, t) => sum + t.hours_worked, 0);
    const saturdayHours = filteredTimesheets
      .filter(t => t.is_saturday)
      .reduce((sum, t) => sum + t.hours_worked, 0);

    return calculateInvoice(totalHours, saturdayHours);
  }, [timesheets, selectedMonth, selectedUserId]);

  return (
    <div className="bg-white border border-slate-200 p-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-heading font-bold uppercase">Facturation Client</h2>
        
        <div className="flex gap-4">
          <Select value={selectedUserId} onValueChange={setSelectedUserId}>
            <SelectTrigger className="w-48" data-testid="invoice-user-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les agents</SelectItem>
              {users.filter(u => u.role === 'agent').map(u => (
                <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-48" data-testid="invoice-month-select">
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
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="p-6 border-2 border-primary/20 bg-primary/5">
            <p className="text-sm uppercase tracking-wider text-slate-600 mb-2">Taux Horaire Standard</p>
            <p className="text-3xl font-heading font-bold text-primary">37.72€ / heure</p>
          </div>
          
          <div className="p-6 border-2 border-secondary/20 bg-secondary/5">
            <p className="text-sm uppercase tracking-wider text-slate-600 mb-2">Taux Samedi (+50%)</p>
            <p className="text-3xl font-heading font-bold text-secondary">56.58€ / heure</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="p-4 border border-slate-200">
            <div className="flex justify-between mb-2">
              <span className="text-sm font-bold uppercase">Heures Normales</span>
              <span className="font-bold">{invoiceData.regularHours.toFixed(2)}h</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Montant</span>
              <span className="font-bold" data-testid="regular-amount">{invoiceData.regularHT}€</span>
            </div>
          </div>

          <div className="p-4 border border-slate-200">
            <div className="flex justify-between mb-2">
              <span className="text-sm font-bold uppercase">Heures Samedi</span>
              <span className="font-bold">{invoiceData.saturdayHours.toFixed(2)}h</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Montant</span>
              <span className="font-bold" data-testid="saturday-amount">{invoiceData.saturdayHT}€</span>
            </div>
          </div>

          <div className="p-6 bg-slate-100 border-2 border-slate-300">
            <div className="flex justify-between mb-4">
              <span className="text-lg font-bold uppercase">Total HT</span>
              <span className="text-2xl font-heading font-bold" data-testid="total-ht">{invoiceData.totalHT}€</span>
            </div>
            <div className="flex justify-between mb-4 text-slate-600">
              <span>TVA (20%)</span>
              <span className="font-bold" data-testid="tva-amount">{invoiceData.tva}€</span>
            </div>
            <div className="pt-4 border-t-2 border-slate-300 flex justify-between">
              <span className="text-lg font-bold uppercase text-primary">Total TTC</span>
              <span className="text-3xl font-heading font-bold text-primary" data-testid="total-ttc">{invoiceData.totalTTC}€</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}