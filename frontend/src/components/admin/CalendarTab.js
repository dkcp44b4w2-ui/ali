import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function CalendarTab({ timesheets, users }) {
  // Initialiser avec construction manuelle pour éviter décalage timezone
  const getCurrentMonth = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  };
  
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [selectedUserId, setSelectedUserId] = useState('all');

  const getDaysInMonth = (yearMonth) => {
    const [year, month] = yearMonth.split('-').map(Number);
    return new Date(year, month, 0).getDate();
  };

  const getFirstDayOfMonth = (yearMonth) => {
    const [year, month] = yearMonth.split('-').map(Number);
    const firstDay = new Date(year, month - 1, 1);
    // Ajuster pour que Lundi = 0, Dimanche = 6
    let day = firstDay.getDay();
    return day === 0 ? 6 : day - 1;
  };

  const calendarData = useMemo(() => {
    const daysInMonth = getDaysInMonth(selectedMonth);
    const firstDay = getFirstDayOfMonth(selectedMonth);
    const data = [];

    const filteredTimesheets = timesheets.filter(t => {
      if (!t.date.startsWith(selectedMonth)) return false;
      if (selectedUserId !== 'all' && t.user_id !== selectedUserId) return false;
      return true;
    });

    const timesheetsByDate = {};
    filteredTimesheets.forEach(t => {
      const day = parseInt(t.date.split('-')[2]);
      if (!timesheetsByDate[day]) {
        timesheetsByDate[day] = 0;
      }
      timesheetsByDate[day] += t.hours_worked;
    });

    for (let i = 0; i < firstDay; i++) {
      data.push({ day: null, hours: 0, isEmpty: true });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(selectedMonth + '-' + String(day).padStart(2, '0'));
      const dayOfWeek = date.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      
      data.push({
        day,
        hours: timesheetsByDate[day] || 0,
        isEmpty: false,
        isWeekend,
        date: `${selectedMonth}-${String(day).padStart(2, '0')}`
      });
    }

    return data;
  }, [timesheets, selectedMonth, selectedUserId]);

  const goToPreviousMonth = () => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const newDate = new Date(year, month - 2, 1);
    const newYear = newDate.getFullYear();
    const newMonth = String(newDate.getMonth() + 1).padStart(2, '0');
    setSelectedMonth(`${newYear}-${newMonth}`);
  };

  const goToNextMonth = () => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const newDate = new Date(year, month, 1);
    const newYear = newDate.getFullYear();
    const newMonth = String(newDate.getMonth() + 1).padStart(2, '0');
    setSelectedMonth(`${newYear}-${newMonth}`);
  };

  const getMonthName = () => {
    const [year, month] = selectedMonth.split('-');
    const date = new Date(year, month - 1);
    return date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  };

  return (
    <div className="bg-white border border-slate-200 p-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-heading font-bold uppercase">Calendrier Mensuel</h2>
        
        <div className="flex gap-4 items-center">
          <Select value={selectedUserId} onValueChange={setSelectedUserId}>
            <SelectTrigger className="w-48" data-testid="calendar-user-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les agents</SelectItem>
              {users.filter(u => u.role === 'agent').map(u => (
                <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <div className="flex items-center gap-2">
            <Button
              onClick={goToPreviousMonth}
              variant="outline"
              size="sm"
              data-testid="previous-month-button"
            >
              ←
            </Button>
            <span className="text-lg font-bold uppercase min-w-[200px] text-center" data-testid="current-month">
              {getMonthName()}
            </span>
            <Button
              onClick={goToNextMonth}
              variant="outline"
              size="sm"
              data-testid="next-month-button"
            >
              →
            </Button>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="grid grid-cols-7 gap-2">
          <div className="text-center font-bold uppercase text-sm py-2 bg-slate-100">Lun</div>
          <div className="text-center font-bold uppercase text-sm py-2 bg-slate-100">Mar</div>
          <div className="text-center font-bold uppercase text-sm py-2 bg-slate-100">Mer</div>
          <div className="text-center font-bold uppercase text-sm py-2 bg-slate-100">Jeu</div>
          <div className="text-center font-bold uppercase text-sm py-2 bg-slate-100">Ven</div>
          <div className="text-center font-bold uppercase text-sm py-2 bg-orange-50">Sam</div>
          <div className="text-center font-bold uppercase text-sm py-2 bg-orange-50">Dim</div>
          
          {calendarData.map((cell, idx) => (
            <div
              key={idx}
              className={`min-h-[80px] border p-2 ${
                cell.isEmpty 
                  ? 'bg-slate-50' 
                  : cell.isWeekend 
                    ? 'bg-orange-50' 
                    : cell.hours > 0 
                      ? 'bg-primary/5 border-primary/20' 
                      : 'bg-white'
              }`}
              data-testid={cell.day ? `calendar-day-${cell.day}` : `calendar-empty-${idx}`}
            >
              {!cell.isEmpty && (
                <>
                  <div className="text-right font-bold text-lg mb-2">{cell.day}</div>
                  {cell.hours > 0 && (
                    <div className="text-center">
                      <span className="text-sm font-bold text-primary">
                        {cell.hours.toFixed(1)}h
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 p-4 bg-slate-50 border border-slate-200">
        <div className="flex justify-between items-center">
          <span className="text-sm uppercase font-bold">Total du mois</span>
          <span className="text-2xl font-heading font-bold text-primary" data-testid="month-total">
            {calendarData.reduce((sum, cell) => sum + cell.hours, 0).toFixed(1)}h
          </span>
        </div>
      </div>
    </div>
  );
}