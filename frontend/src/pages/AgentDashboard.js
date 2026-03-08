import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { timesheetsAPI, machinesAPI, reportsAPI } from '@/utils/api';
import { calculateHours, formatDate, getDayName } from '@/utils/helpers';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function AgentDashboard({ user, onLogout }) {
  const navigate = useNavigate();
  const [timesheets, setTimesheets] = useState([]);
  const [machines, setMachines] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    arrival_time: '07:00',
    departure_time: '',
    pause_duration: 0,
    machine_ref: '',
    status: 'present'
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [timesheetsRes, machinesRes, statsRes] = await Promise.all([
        timesheetsAPI.getAll({ user_id: user.user_id }),
        machinesAPI.getAll(),
        reportsAPI.getStats({ user_id: user.user_id })
      ]);
      
      const filteredTimesheets = timesheetsRes.data.filter(t => {
        const date = new Date(t.date);
        return date.getDay() !== 6 && date.getDay() !== 0;
      });
      
      setTimesheets(filteredTimesheets);
      setMachines(machinesRes.data);
      setStats(statsRes.data);
    } catch (error) {
      toast.error('Erreur lors du chargement des données');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await timesheetsAPI.create({
        ...formData,
        user_id: user.user_id,
        user_name: user.name
      });
      
      toast.success('Pointage enregistré !');
      setFormData({
        date: new Date().toISOString().split('T')[0],
        arrival_time: '07:00',
        departure_time: '',
        pause_duration: 0,
        machine_ref: '',
        status: 'present'
      });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erreur lors du pointage');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (id, updates) => {
    try {
      await timesheetsAPI.update(id, updates);
      toast.success('Pointage modifié !');
      fetchData();
    } catch (error) {
      toast.error('Erreur lors de la modification');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Supprimer ce pointage ?')) {
      try {
        await timesheetsAPI.delete(id);
        toast.success('Pointage supprimé !');
        fetchData();
      } catch (error) {
        toast.error('Erreur lors de la suppression');
      }
    }
  };

  const hoursWorked = calculateHours(
    formData.arrival_time,
    formData.departure_time,
    parseInt(formData.pause_duration)
  );

  const chartData = timesheets.slice(0, 7).reverse().map(t => ({
    date: formatDate(t.date),
    heures: t.hours_worked
  }));

  const getWeeklyTotal = () => {
    const today = new Date();
    const weekStart = new Date(today.setDate(today.getDate() - today.getDay() + 1));
    const weekTimesheets = timesheets.filter(t => {
      const tDate = new Date(t.date);
      return tDate >= weekStart;
    });
    return weekTimesheets.reduce((sum, t) => sum + t.hours_worked, 0).toFixed(2);
  };

  const getMonthlyTotal = () => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    const monthTimesheets = timesheets.filter(t => t.date.startsWith(currentMonth));
    return monthTimesheets.reduce((sum, t) => sum + t.hours_worked, 0).toFixed(2);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <header className="glassmorphism border-b-[3px] border-primary">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center gap-4">
              <img 
                src="https://customer-assets.emergentagent.com/job_0a14d6dc-0d93-4d0f-83cc-5e848476a232/artifacts/4lbuggiv_1E42678A-DC10-4076-9445-DB16507ABC03.png"
                alt="MainTech-Pro Logo"
                className="h-16 md:h-20 lg:h-24"
              />
              <div>
                <p className="text-sm text-slate-600">Agent de Maintenance</p>
                <p className="text-xl font-bold" data-testid="user-name">{user.name}</p>
              </div>
            </div>
            <div className="flex gap-4">
              <Button
                onClick={() => navigate('/')}
                variant="ghost"
                className="text-sm uppercase font-bold"
                data-testid="home-button"
              >
                Site Web
              </Button>
              <Button
                onClick={onLogout}
                className="bg-slate-600 hover:bg-slate-700 text-white uppercase tracking-wider font-bold text-sm h-10 px-6"
                data-testid="logout-button"
              >
                Déconnexion
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white border border-slate-200 p-6" data-testid="total-hours-card">
            <p className="text-sm uppercase tracking-wider text-slate-600 mb-2">Heures Totales</p>
            <p className="text-4xl font-heading font-bold text-primary">{stats?.total_hours || 0}h</p>
          </div>
          
          <div className="bg-white border border-slate-200 p-6" data-testid="week-hours-card">
            <p className="text-sm uppercase tracking-wider text-slate-600 mb-2">Cette Semaine</p>
            <p className="text-4xl font-heading font-bold text-secondary">{getWeeklyTotal()}h</p>
          </div>
          
          <div className="bg-white border border-slate-200 p-6" data-testid="month-hours-card">
            <p className="text-sm uppercase tracking-wider text-slate-600 mb-2">Ce Mois</p>
            <p className="text-4xl font-heading font-bold text-primary">{getMonthlyTotal()}h</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          <div className="bg-white border-2 border-primary/20 p-8 shadow-lg">
            <h2 className="text-3xl font-heading font-bold uppercase mb-8 text-primary flex items-center gap-3">
              <span className="text-4xl">📋</span>
              Nouveau Pointage
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-6" data-testid="timesheet-form">
              <div className="bg-slate-50 p-4 border-l-4 border-primary">
                <label className="block text-sm font-bold uppercase tracking-wider mb-2">📅 Date</label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                  className="h-14 border-2 border-slate-300 focus:border-primary text-lg font-bold"
                  data-testid="date-input"
                />
              </div>

              <div className="bg-slate-50 p-4 border-l-4 border-secondary">
                <label className="block text-sm font-bold uppercase tracking-wider mb-2">📌 Statut</label>
                <Select 
                  value={formData.status} 
                  onValueChange={(value) => setFormData({ ...formData, status: value })}
                >
                  <SelectTrigger className="h-14 border-2 text-lg font-bold" data-testid="status-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="present">✅ Présent</SelectItem>
                    <SelectItem value="absent">❌ Absent</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {formData.status === 'present' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-green-50 p-6 border-l-4 border-green-500">
                      <label className="block text-sm font-bold uppercase tracking-wider mb-3">🟢 Entrée</label>
                      {formData.arrival_time ? (
                        <div className="space-y-2">
                          <div className="text-4xl font-heading font-bold text-green-600">
                            {formData.arrival_time}
                          </div>
                          <Button
                            type="button"
                            onClick={() => setFormData({ ...formData, arrival_time: '' })}
                            variant="outline"
                            size="sm"
                            className="text-xs"
                          >
                            Modifier
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          onClick={() => {
                            const now = new Date();
                            const time = now.toTimeString().slice(0, 5);
                            setFormData({ ...formData, arrival_time: time });
                          }}
                          className="w-full bg-green-600 hover:bg-green-700 text-white text-xl font-bold h-20"
                          data-testid="arrival-button"
                        >
                          ⏱️ POINTER ENTRÉE
                        </Button>
                      )}
                    </div>
                    
                    <div className="bg-red-50 p-6 border-l-4 border-red-500">
                      <label className="block text-sm font-bold uppercase tracking-wider mb-3">🔴 Sortie</label>
                      {formData.departure_time ? (
                        <div className="space-y-2">
                          <div className="text-4xl font-heading font-bold text-red-600">
                            {formData.departure_time}
                          </div>
                          <Button
                            type="button"
                            onClick={() => setFormData({ ...formData, departure_time: '' })}
                            variant="outline"
                            size="sm"
                            className="text-xs"
                          >
                            Modifier
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          onClick={() => {
                            const now = new Date();
                            const time = now.toTimeString().slice(0, 5);
                            setFormData({ ...formData, departure_time: time });
                          }}
                          disabled={!formData.arrival_time}
                          className="w-full bg-red-600 hover:bg-red-700 text-white text-xl font-bold h-20 disabled:bg-gray-300"
                          data-testid="departure-button"
                        >
                          ⏱️ POINTER SORTIE
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="bg-orange-50 p-4 border-l-4 border-orange-500">
                    <label className="block text-sm font-bold uppercase tracking-wider mb-2">⏸️ Pause (minutes)</label>
                    <Input
                      type="number"
                      value={formData.pause_duration}
                      onChange={(e) => setFormData({ ...formData, pause_duration: e.target.value })}
                      min="0"
                      className="h-14 border-2 border-orange-300 focus:border-orange-500 text-lg font-bold"
                      data-testid="pause-input"
                    />
                  </div>

                  <div className="bg-blue-50 p-4 border-l-4 border-blue-500">
                    <label className="block text-sm font-bold uppercase tracking-wider mb-2">🔧 Machine</label>
                    <Select 
                      value={formData.machine_ref} 
                      onValueChange={(value) => setFormData({ ...formData, machine_ref: value })}
                    >
                      <SelectTrigger className="h-14 border-2 text-lg" data-testid="machine-select">
                        <SelectValue placeholder="Sélectionner une machine" />
                      </SelectTrigger>
                      <SelectContent>
                        {machines.map(m => (
                          <SelectItem key={m.id} value={m.ref}>{m.name} ({m.ref})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {formData.departure_time && (
                    <div className="p-6 bg-gradient-to-r from-primary/20 to-secondary/20 border-2 border-primary">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-bold uppercase tracking-wider mb-1">⏱️ Heures Travaillées</p>
                          <p className="text-sm text-slate-600">Calculées automatiquement</p>
                        </div>
                        <p className="text-5xl font-heading font-bold text-primary" data-testid="calculated-hours">
                          {hoursWorked}h
                        </p>
                      </div>
                    </div>
                  )}
                </>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-secondary hover:bg-secondary/90 text-white uppercase tracking-wider font-bold text-lg h-16 shadow-lg"
                data-testid="submit-timesheet-button"
              >
                {loading ? 'Enregistrement...' : '✅ Enregistrer le Pointage'}
              </Button>
            </form>
          </div>

          <div className="bg-white border border-slate-200 p-8">
            <h2 className="text-2xl font-heading font-bold uppercase mb-6">Évolution (7 derniers jours)</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="heures" fill="#0056D2" name="Heures" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="mt-8 bg-white border border-slate-200 p-8">
          <h2 className="text-2xl font-heading font-bold uppercase mb-6">Historique des Pointages</h2>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b-2 border-slate-200">
                  <th className="text-left py-3 px-4 text-sm uppercase font-bold">Date</th>
                  <th className="text-left py-3 px-4 text-sm uppercase font-bold">Jour</th>
                  <th className="text-left py-3 px-4 text-sm uppercase font-bold">Statut</th>
                  <th className="text-left py-3 px-4 text-sm uppercase font-bold">Heures</th>
                  <th className="text-left py-3 px-4 text-sm uppercase font-bold">Machine</th>
                  <th className="text-right py-3 px-4 text-sm uppercase font-bold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {timesheets.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-8 text-slate-600">
                      Aucun pointage enregistré
                    </td>
                  </tr>
                ) : (
                  timesheets.map(t => (
                    <tr key={t.id} className="border-b border-slate-200 hover:bg-slate-50" data-testid={`timesheet-row-${t.id}`}>
                      <td className="py-3 px-4">{formatDate(t.date)}</td>
                      <td className="py-3 px-4 capitalize">{getDayName(t.date)}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 text-xs uppercase font-bold ${
                          t.status === 'present' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {t.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold">{t.hours_worked}h</td>
                      <td className="py-3 px-4">{t.machine_ref || '-'}</td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          onClick={() => handleDelete(t.id)}
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:text-red-800"
                          data-testid={`delete-timesheet-${t.id}`}
                        >
                          Supprimer
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
