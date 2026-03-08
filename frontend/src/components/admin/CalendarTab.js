import { useState, useMemo } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getWeekNumber } from '@/utils/helpers';

export default function CalendarTab({ timesheets, users }) {
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [selectedUserId, setSelectedUserId] = useState('all');

  const calendarData = useMemo(() => {
    const data = {};
    
    for (let week = 1; week <= 52; week++) {
      data[week] = {
        week,
        mon: 0, tue: 0, wed: 0, thu: 0, fri: 0, sat: 0, sun: 0
      };
    }

    const filteredTimesheets = timesheets.filter(t => {
      const year = t.date.split('-')[0];
      if (year !== selectedYear) return false;
      if (selectedUserId !== 'all' && t.user_id !== selectedUserId) return false;
      return true;
    });

    filteredTimesheets.forEach(t => {
      const weekNum = getWeekNumber(t.date);
      const date = new Date(t.date);
      const day = date.getDay();
      
      const dayMap = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
      const dayKey = dayMap[day];
      
      if (data[weekNum]) {
        data[weekNum][dayKey] += t.hours_worked;
      }
    });

    return Object.values(data);
  }, [timesheets, selectedYear, selectedUserId]);

  return (
    <div className="bg-white border border-slate-200 p-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-heading font-bold uppercase">Calendrier Annuel</h2>
        
        <div className="flex gap-4">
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
          
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-32" data-testid="calendar-year-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2024">2024</SelectItem>
              <SelectItem value="2025">2025</SelectItem>
              <SelectItem value="2026">2026</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead className="sticky top-0 bg-white">
            <tr className="border-b-2 border-slate-200">
              <th className="py-2 px-2 text-xs uppercase font-bold bg-slate-100">Semaine</th>
              <th className="py-2 px-2 text-xs uppercase font-bold">Lun</th>
              <th className="py-2 px-2 text-xs uppercase font-bold">Mar</th>
              <th className="py-2 px-2 text-xs uppercase font-bold">Mer</th>
              <th className="py-2 px-2 text-xs uppercase font-bold">Jeu</th>
              <th className="py-2 px-2 text-xs uppercase font-bold">Ven</th>
              <th className="py-2 px-2 text-xs uppercase font-bold bg-orange-50">Sam</th>
              <th className="py-2 px-2 text-xs uppercase font-bold bg-orange-50">Dim</th>
              <th className="py-2 px-2 text-xs uppercase font-bold bg-primary/10">Total</th>
            </tr>
          </thead>
          <tbody>
            {calendarData.map(week => {
              const total = week.mon + week.tue + week.wed + week.thu + week.fri + week.sat + week.sun;
              return (
                <tr key={week.week} className="border-b border-slate-200 hover:bg-slate-50" data-testid={`calendar-week-${week.week}`}>
                  <td className="py-2 px-2 font-bold bg-slate-50">S{week.week}</td>
                  <td className="py-2 px-2 text-center">{week.mon > 0 ? week.mon.toFixed(1) : '-'}</td>
                  <td className="py-2 px-2 text-center">{week.tue > 0 ? week.tue.toFixed(1) : '-'}</td>
                  <td className="py-2 px-2 text-center">{week.wed > 0 ? week.wed.toFixed(1) : '-'}</td>
                  <td className="py-2 px-2 text-center">{week.thu > 0 ? week.thu.toFixed(1) : '-'}</td>
                  <td className="py-2 px-2 text-center">{week.fri > 0 ? week.fri.toFixed(1) : '-'}</td>
                  <td className="py-2 px-2 text-center bg-orange-50">{week.sat > 0 ? week.sat.toFixed(1) : '-'}</td>
                  <td className="py-2 px-2 text-center bg-orange-50">{week.sun > 0 ? week.sun.toFixed(1) : '-'}</td>
                  <td className="py-2 px-2 text-center font-bold bg-primary/10">{total > 0 ? total.toFixed(1) : '-'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}