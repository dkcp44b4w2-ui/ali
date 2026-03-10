import { useState, useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function TimesheetsWeeklyTab({ timesheets, users }) {
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));

  // Générer la liste des mois
  const getMonths = () => {
    const months = [];
    const currentDate = new Date();
    for (let i = -3; i <= 3; i++) {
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

  // Obtenir les semaines d'un mois avec numéro de semaine de l'année
  const getWeeksInMonth = (yearMonth) => {
    const [year, month] = yearMonth.split('-').map(Number);
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);
    
    const weeks = [];
    let currentWeekStart = new Date(firstDay);
    
    // Trouver le lundi de la première semaine
    const dayOfWeek = currentWeekStart.getDay();
    const daysToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek; // Si dimanche (0), reculer de 6 jours, sinon aller au lundi
    currentWeekStart.setDate(currentWeekStart.getDate() + daysToMonday);
    
    while (currentWeekStart <= lastDay) {
      const weekEnd = new Date(currentWeekStart);
      weekEnd.setDate(weekEnd.getDate() + 6); // Dimanche
      
      // Calculer le numéro de semaine de l'année
      const startOfYear = new Date(currentWeekStart.getFullYear(), 0, 1);
      const daysSinceStart = Math.floor((currentWeekStart - startOfYear) / (24 * 60 * 60 * 1000));
      const weekNumber = Math.ceil((daysSinceStart + startOfYear.getDay() + 1) / 7);
      
      weeks.push({
        start: new Date(currentWeekStart),
        end: new Date(weekEnd),
        weekNumber: weekNumber,
        label: `Semaine ${weekNumber}`
      });
      
      currentWeekStart.setDate(currentWeekStart.getDate() + 7);
    }
    
    return weeks;
  };

  const weeks = getWeeksInMonth(selectedMonth);

  // Obtenir les jours de la semaine (sans utiliser toISOString pour éviter les décalages)
  const getWeekDays = (weekStart) => {
    const days = [];
    const current = new Date(weekStart);
    
    for (let i = 0; i < 7; i++) {
      const year = current.getFullYear();
      const month = String(current.getMonth() + 1).padStart(2, '0');
      const day = String(current.getDate()).padStart(2, '0');
      
      days.push({
        date: `${year}-${month}-${day}`,
        dayName: current.toLocaleDateString('fr-FR', { weekday: 'long' }),
        dayShort: current.toLocaleDateString('fr-FR', { weekday: 'short' }),
        dayNumber: current.getDate()
      });
      current.setDate(current.getDate() + 1);
    }
    
    return days;
  };

  // Obtenir les données de tous les agents pour un jour
  const getAllAgentsDataForDay = (date) => {
    const agents = users.filter(u => u.role !== 'admin');
    const dayData = [];
    
    agents.forEach(agent => {
      const timesheet = timesheets.find(t => t.user_id === agent.id && t.date === date);
      
      if (timesheet) {
        if (timesheet.status === 'absent') {
          dayData.push({
            agent: agent.name,
            hours: 'Absent',
            machine: '-',
            status: 'absent'
          });
        } else {
          dayData.push({
            agent: agent.name,
            hours: `${timesheet.hours_worked}h`,
            machine: timesheet.machine_ref || '-',
            status: 'present'
          });
        }
      }
    });
    
    return dayData;
  };

  // Obtenir le total d'heures pour une semaine (tous agents)
  const getWeekTotalAllAgents = (weekStart) => {
    const weekDays = getWeekDays(weekStart);
    let total = 0;
    
    weekDays.forEach(day => {
      const dayTimesheets = timesheets.filter(t => t.date === day.date && t.status !== 'absent');
      dayTimesheets.forEach(ts => {
        total += ts.hours_worked || 0;
      });
    });
    
    return total.toFixed(2);
  };

  return (
    <div className="space-y-6">
      {/* Sélecteur de mois */}
      <div className="bg-white p-6 border-2 border-indigo-200 shadow-lg">
        <h2 className="text-2xl font-heading font-bold uppercase mb-6 text-indigo-600">
          📊 Feuilles de Temps Mensuelles
        </h2>
        
        <div className="max-w-md">
          <label className="block text-sm font-bold mb-2">Sélectionner le Mois</label>
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="h-12 border-2">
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

      {/* Tableau unique par mois */}
      <div className="bg-white border-2 border-indigo-200 shadow-xl overflow-hidden">
        {/* Header du mois */}
        <div className="bg-gradient-to-r from-indigo-500 to-indigo-600 p-6">
          <h3 className="text-3xl font-heading font-bold text-white text-center">
            {new Date(selectedMonth + '-01').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }).toUpperCase()}
          </h3>
        </div>

        {/* Tableau des semaines */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-indigo-100">
              <tr>
                <th className="p-4 text-left font-bold text-indigo-900 border-r-2 border-indigo-200 min-w-[120px]">
                  SEMAINE
                </th>
                <th className="p-4 text-center font-bold text-indigo-900 border-r border-indigo-200 min-w-[150px]">
                  LUNDI
                </th>
                <th className="p-4 text-center font-bold text-indigo-900 border-r border-indigo-200 min-w-[150px]">
                  MARDI
                </th>
                <th className="p-4 text-center font-bold text-indigo-900 border-r border-indigo-200 min-w-[150px]">
                  MERCREDI
                </th>
                <th className="p-4 text-center font-bold text-indigo-900 border-r border-indigo-200 min-w-[150px]">
                  JEUDI
                </th>
                <th className="p-4 text-center font-bold text-indigo-900 border-r border-indigo-200 min-w-[150px]">
                  VENDREDI
                </th>
                <th className="p-4 text-center font-bold text-indigo-900 border-r border-indigo-200 min-w-[150px]">
                  SAMEDI
                </th>
                <th className="p-4 text-center font-bold text-indigo-900 border-r-2 border-indigo-200 min-w-[150px]">
                  DIMANCHE
                </th>
                <th className="p-4 text-center font-bold text-indigo-900 min-w-[120px]">
                  TOTAL
                </th>
              </tr>
            </thead>
            <tbody>
              {weeks.map((week, weekIdx) => {
                const weekDays = getWeekDays(week.start);
                
                return (
                  <tr key={weekIdx} className={`border-t-2 border-indigo-200 ${weekIdx % 2 === 0 ? 'bg-white' : 'bg-indigo-50'}`}>
                    {/* Colonne Semaine */}
                    <td className="p-4 font-bold bg-indigo-100 border-r-2 border-indigo-200 align-top">
                      <div className="text-center">
                        <div className="text-2xl text-indigo-900">S{week.weekNumber}</div>
                        <div className="text-xs text-indigo-600 mt-1">
                          {week.start.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} - {week.end.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}
                        </div>
                      </div>
                    </td>

                    {/* Colonnes Jours */}
                    {weekDays.map((day, dayIdx) => {
                      const dayData = getAllAgentsDataForDay(day.date);
                      const hasData = dayData.length > 0;
                      
                      return (
                        <td 
                          key={dayIdx} 
                          className={`p-3 border-r ${dayIdx === 6 ? 'border-r-2' : ''} border-indigo-200 align-top ${
                            !hasData ? 'bg-slate-50' : ''
                          }`}
                        >
                          {/* Date */}
                          <div className="text-xs font-bold text-slate-600 text-center mb-2 pb-1 border-b border-slate-200">
                            {day.dayNumber}
                          </div>

                          {/* Données par agent */}
                          {hasData ? (
                            <div className="space-y-2">
                              {dayData.map((data, idx) => (
                                <div 
                                  key={idx}
                                  className={`p-2 text-center ${
                                    data.status === 'absent' 
                                      ? 'bg-red-100 border border-red-300' 
                                      : 'bg-green-50 border border-green-200'
                                  }`}
                                >
                                  <div className="text-xs font-semibold text-slate-700 mb-1">
                                    {data.agent.split(' ')[0]}
                                  </div>
                                  <div className="text-lg font-bold text-slate-900">
                                    {data.hours}
                                  </div>
                                  <div className="text-xs mt-1">
                                    <code className={`px-1 py-0.5 text-xs font-mono ${
                                      data.machine !== '-' 
                                        ? 'bg-blue-100 text-blue-800' 
                                        : 'text-slate-400'
                                    }`}>
                                      {data.machine}
                                    </code>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-center text-slate-400 text-sm py-4">-</div>
                          )}
                        </td>
                      );
                    })}

                    {/* Colonne Total */}
                    <td className="p-4 bg-indigo-100 text-center align-middle">
                      <div className="text-3xl font-bold text-indigo-900">
                        {getWeekTotalAllAgents(week.start)}h
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Légende */}
        <div className="bg-indigo-50 p-4 border-t-2 border-indigo-200">
          <div className="flex gap-6 justify-center items-center text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-50 border border-green-200"></div>
              <span>Présent</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-100 border border-red-300"></div>
              <span>Absent</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-slate-50 border border-slate-200"></div>
              <span>Pas de données</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
