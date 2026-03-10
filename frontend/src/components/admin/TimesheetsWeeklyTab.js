import { useState, useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function TimesheetsWeeklyTab({ timesheets, users }) {
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [selectedWeek, setSelectedWeek] = useState(0);

  // Générer la liste des mois
  const getMonths = () => {
    const months = [];
    const currentDate = new Date();
    for (let i = -3; i <= 3; i++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() + i, 1);
      months.push({
        value: date.toISOString().slice(0, 7),
        label: date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
      });
    }
    return months;
  };

  // Obtenir les semaines d'un mois
  const getWeeksInMonth = (yearMonth) => {
    const [year, month] = yearMonth.split('-').map(Number);
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);
    
    const weeks = [];
    let currentWeekStart = new Date(firstDay);
    currentWeekStart.setDate(currentWeekStart.getDate() - currentWeekStart.getDay() + 1); // Lundi
    
    while (currentWeekStart <= lastDay) {
      const weekEnd = new Date(currentWeekStart);
      weekEnd.setDate(weekEnd.getDate() + 6); // Dimanche
      
      weeks.push({
        start: new Date(currentWeekStart),
        end: new Date(weekEnd),
        label: `Semaine du ${currentWeekStart.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} au ${weekEnd.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}`
      });
      
      currentWeekStart.setDate(currentWeekStart.getDate() + 7);
    }
    
    return weeks;
  };

  const weeks = getWeeksInMonth(selectedMonth);
  const currentWeek = weeks[selectedWeek] || weeks[0];

  // Obtenir les jours de la semaine
  const getWeekDays = (weekStart) => {
    const days = [];
    const current = new Date(weekStart);
    
    for (let i = 0; i < 7; i++) {
      days.push({
        date: current.toISOString().split('T')[0],
        label: current.toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: '2-digit' })
      });
      current.setDate(current.getDate() + 1);
    }
    
    return days;
  };

  const weekDays = currentWeek ? getWeekDays(currentWeek.start) : [];

  // Obtenir les données d'un agent pour un jour
  const getAgentDayData = (agentId, date) => {
    const timesheet = timesheets.find(t => t.user_id === agentId && t.date === date);
    
    if (!timesheet) {
      return { hours: '-', machine: '-', status: 'none' };
    }
    
    if (timesheet.status === 'absent') {
      return { hours: 'Absent', machine: '-', status: 'absent' };
    }
    
    return {
      hours: `${timesheet.hours_worked}h`,
      machine: timesheet.machine_ref || '-',
      status: 'present'
    };
  };

  // Calculer le total d'heures de la semaine pour un agent
  const getWeekTotal = (agentId) => {
    let total = 0;
    weekDays.forEach(day => {
      const timesheet = timesheets.find(t => t.user_id === agentId && t.date === day.date);
      if (timesheet && timesheet.status !== 'absent') {
        total += timesheet.hours_worked || 0;
      }
    });
    return total.toFixed(2);
  };

  // Filtrer uniquement les agents (role !== 'admin')
  const agents = users.filter(u => u.role !== 'admin');

  return (
    <div className="space-y-6">
      {/* Sélecteurs */}
      <div className="bg-white p-6 border-2 border-blue-200 shadow-lg">
        <h2 className="text-2xl font-heading font-bold uppercase mb-6 text-blue-600">
          📊 Feuilles de Temps Hebdomadaires
        </h2>
        
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold mb-2">Mois</label>
            <Select value={selectedMonth} onValueChange={(val) => {
              setSelectedMonth(val);
              setSelectedWeek(0);
            }}>
              <SelectTrigger className="h-12 border-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {getMonths().map(month => (
                  <SelectItem key={month.value} value={month.value}>{month.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <label className="block text-sm font-bold mb-2">Semaine</label>
            <Select value={selectedWeek.toString()} onValueChange={(val) => setSelectedWeek(parseInt(val))}>
              <SelectTrigger className="h-12 border-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {weeks.map((week, idx) => (
                  <SelectItem key={idx} value={idx.toString()}>{week.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Tableaux par agent */}
      {agents.length === 0 ? (
        <div className="bg-white p-12 text-center border-2 border-dashed border-slate-300">
          <p className="text-slate-500 text-lg">Aucun agent trouvé</p>
        </div>
      ) : (
        <div className="space-y-8">
          {agents.map(agent => (
            <div key={agent.id} className="bg-white border-2 border-purple-200 shadow-xl overflow-hidden">
              {/* Header de l'agent */}
              <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-xl font-heading font-bold text-white">{agent.name}</h3>
                    <p className="text-sm text-white/80">Agent de Maintenance</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-white/80">Total Semaine</p>
                    <p className="text-3xl font-bold text-white">{getWeekTotal(agent.id)}h</p>
                  </div>
                </div>
              </div>

              {/* Tableau de la semaine */}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-purple-100">
                    <tr>
                      <th className="p-3 text-left font-bold text-purple-900 border-r border-purple-200">Jour</th>
                      {weekDays.map(day => (
                        <th key={day.date} className="p-3 text-center font-bold text-purple-900 border-r border-purple-200 min-w-[140px]">
                          {day.label}
                        </th>
                      ))}
                      <th className="p-3 text-center font-bold text-purple-900">TOTAL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Ligne Heures */}
                    <tr className="border-t-2 border-purple-200">
                      <td className="p-3 font-bold bg-purple-50 border-r border-purple-200">⏰ Heures</td>
                      {weekDays.map(day => {
                        const data = getAgentDayData(agent.id, day.date);
                        return (
                          <td 
                            key={day.date} 
                            className={`p-3 text-center border-r border-purple-200 ${
                              data.status === 'absent' ? 'bg-red-100 text-red-800' :
                              data.status === 'present' ? 'bg-green-50' :
                              'bg-slate-50 text-slate-400'
                            }`}
                          >
                            <span className="text-lg font-bold">{data.hours}</span>
                          </td>
                        );
                      })}
                      <td className="p-3 text-center bg-purple-100">
                        <span className="text-2xl font-bold text-purple-900">{getWeekTotal(agent.id)}h</span>
                      </td>
                    </tr>

                    {/* Ligne Machines */}
                    <tr className="border-t border-purple-200">
                      <td className="p-3 font-bold bg-purple-50 border-r border-purple-200">🔧 Machine</td>
                      {weekDays.map(day => {
                        const data = getAgentDayData(agent.id, day.date);
                        return (
                          <td 
                            key={day.date} 
                            className={`p-3 text-center border-r border-purple-200 ${
                              data.status === 'absent' ? 'bg-red-100' :
                              data.status === 'present' ? 'bg-green-50' :
                              'bg-slate-50'
                            }`}
                          >
                            <code className={`px-2 py-1 text-sm font-mono ${
                              data.machine !== '-' ? 'bg-blue-100 text-blue-800' : 'text-slate-400'
                            }`}>
                              {data.machine}
                            </code>
                          </td>
                        );
                      })}
                      <td className="p-3 bg-purple-100"></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
