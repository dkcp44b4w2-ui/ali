import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { timesheetsAPI, machinesAPI, reportsAPI } from '@/utils/api';
import { calculateHours, formatDate, getDayName } from '@/utils/helpers';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function AgentDashboard({ user, onLogout }) {
  const navigate = useNavigate();
  const [timesheets, setTimesheets] = useState([]);
  const [machines, setMachines] = useState([]);
  const [stats, setStats] = useState(null);
  const [todayPunches, setTodayPunches] = useState([]);
  const [currentMachine, setCurrentMachine] = useState('');
  const [showMachineDialog, setShowMachineDialog] = useState(false);
  const [newMachineName, setNewMachineName] = useState('');
  const [newMachineRef, setNewMachineRef] = useState('');
  const [editingPunch, setEditingPunch] = useState(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  
  const today = new Date().toISOString().split('T')[0];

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
      
      const todaySheet = filteredTimesheets.find(t => t.date === today);
      if (todaySheet && todaySheet.punches) {
        setTodayPunches(todaySheet.punches);
      }
    } catch (error) {
      toast.error('Erreur lors du chargement des données');
    }
  };

  const handlePunch = async () => {
    if (!currentMachine) {
      toast.error('Veuillez sélectionner une machine');
      return;
    }

    const now = new Date();
    const time = now.toTimeString().slice(0, 5);
    const isEntry = todayPunches.length === 0 || todayPunches[todayPunches.length - 1].type === 'sortie';
    const punchType = isEntry ? 'entree' : 'sortie';
    
    const newPunch = { time, type: punchType };
    const updatedPunches = [...todayPunches, newPunch];
    setTodayPunches(updatedPunches);

    const firstEntry = updatedPunches.find(p => p.type === 'entree')?.time || time;
    const lastExit = updatedPunches.filter(p => p.type === 'sortie').slice(-1)[0]?.time;
    
    let hoursWorked = 0;
    let pauseDuration = 0;

    if (lastExit) {
      const [startH, startM] = firstEntry.split(':').map(Number);
      const [endH, endM] = lastExit.split(':').map(Number);
      const totalMinutes = (endH * 60 + endM) - (startH * 60 + startM);
      
      for (let i = 0; i < updatedPunches.length - 1; i += 2) {
        if (updatedPunches[i].type === 'sortie' && updatedPunches[i + 1]?.type === 'entree') {
          const [exitH, exitM] = updatedPunches[i].time.split(':').map(Number);
          const [entryH, entryM] = updatedPunches[i + 1].time.split(':').map(Number);
          pauseDuration += (entryH * 60 + entryM) - (exitH * 60 + exitM);
        }
      }
      
      hoursWorked = (totalMinutes - pauseDuration) / 60;
    }

    try {
      const existing = await timesheetsAPI.getAll({ user_id: user.user_id });
      const todaySheet = existing.data.find(t => t.date === today);

      const payload = {
        user_id: user.user_id,
        user_name: user.name,
        date: today,
        arrival_time: firstEntry,
        departure_time: lastExit || time,
        pause_duration: Math.round(pauseDuration),
        machine_ref: currentMachine,
        status: 'present',
        punches: updatedPunches
      };

      if (todaySheet) {
        await timesheetsAPI.update(todaySheet.id, payload);
      } else {
        await timesheetsAPI.create(payload);
      }

      toast.success(`${punchType === 'entree' ? '🟢 Entrée' : '🔴 Sortie'} pointée à ${time}`);
      fetchData();
    } catch (error) {
      toast.error('Erreur lors du pointage');
      setTodayPunches(todayPunches);
    }
  };

  const handleAddMachine = async () => {
    if (!newMachineName || !newMachineRef) {
      toast.error('Veuillez remplir tous les champs');
      return;
    }

    try {
      const result = await machinesAPI.create({
        name: newMachineName,
        ref: newMachineRef
      });
      toast.success('Machine ajoutée !');
      setNewMachineName('');
      setNewMachineRef('');
      setShowMachineDialog(false);
      fetchData();
      setCurrentMachine(result.data.ref);
    } catch (error) {
      toast.error('Erreur lors de l\'ajout de la machine');
    }
  };

  const handleEditTimesheet = async (timesheet) => {
    setEditingPunch(timesheet);
    setEditDialogOpen(true);
  };

  const handleSaveEdit = async (updates) => {
    try {
      await timesheetsAPI.update(editingPunch.id, updates);
      toast.success('Pointage modifié !');
      setEditDialogOpen(false);
      setEditingPunch(null);
      fetchData();
    } catch (error) {
      toast.error('Erreur lors de la modification');
    }
  };

  const getNextAction = () => {
    if (todayPunches.length === 0) return 'entree';
    return todayPunches[todayPunches.length - 1].type === 'sortie' ? 'entree' : 'sortie';
  };

  const calculateTodayHours = () => {
    if (todayPunches.length === 0) return 0;
    
    const entries = todayPunches.filter(p => p.type === 'entree');
    const exits = todayPunches.filter(p => p.type === 'sortie');
    
    if (entries.length === 0) return 0;
    
    const firstEntry = entries[0].time;
    const lastExit = exits.length > 0 ? exits[exits.length - 1].time : null;
    
    if (!lastExit) return 0;
    
    const [startH, startM] = firstEntry.split(':').map(Number);
    const [endH, endM] = lastExit.split(':').map(Number);
    const totalMinutes = (endH * 60 + endM) - (startH * 60 + startM);
    
    let pauseMinutes = 0;
    for (let i = 0; i < todayPunches.length - 1; i++) {
      if (todayPunches[i].type === 'sortie' && todayPunches[i + 1]?.type === 'entree') {
        const [exitH, exitM] = todayPunches[i].time.split(':').map(Number);
        const [entryH, entryM] = todayPunches[i + 1].time.split(':').map(Number);
        pauseMinutes += (entryH * 60 + entryM) - (exitH * 60 + exitM);
      }
    }
    
    return ((totalMinutes - pauseMinutes) / 60).toFixed(2);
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
        <div className="grid lg:grid-cols-3 gap-8 mb-8">
          <div className="lg:col-span-2 bg-white border-2 border-primary/20 p-8 shadow-lg">
            <h2 className="text-3xl font-heading font-bold uppercase mb-8 text-primary flex items-center gap-3">
              <span className="text-4xl">⏱️</span>
              Pointeuse
            </h2>
            
            <div className="space-y-6">
              <div className="bg-blue-50 p-4 border-l-4 border-blue-500">
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-bold uppercase tracking-wider">🔧 Machine (Référence)</label>
                  <Button
                    type="button"
                    onClick={() => setShowMachineDialog(true)}
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    data-testid="add-machine-button"
                  >
                    + Nouvelle Machine
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Select 
                    value={currentMachine} 
                    onValueChange={setCurrentMachine}
                    className="flex-1"
                  >
                    <SelectTrigger className="h-14 border-2 text-lg" data-testid="machine-select">
                      <SelectValue placeholder="Sélectionner une référence" />
                    </SelectTrigger>
                    <SelectContent>
                      {machines.map(m => (
                        <SelectItem key={m.id} value={m.ref}>{m.ref}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {currentMachine && (
                    <Button
                      type="button"
                      onClick={async () => {
                        if (window.confirm(`Supprimer la machine ${currentMachine} ?`)) {
                          try {
                            const machineToDelete = machines.find(m => m.ref === currentMachine);
                            if (machineToDelete) {
                              await machinesAPI.delete(machineToDelete.id);
                              toast.success('Machine supprimée !');
                              setCurrentMachine('');
                              fetchData();
                            }
                          } catch (error) {
                            toast.error('Erreur lors de la suppression');
                          }
                        }
                      }}
                      variant="destructive"
                      size="sm"
                      className="h-14 px-4"
                      data-testid="delete-current-machine-button"
                    >
                      🗑️
                    </Button>
                  )}
                </div>
              </div>

              <div className="text-center py-8">
                <p className="text-sm uppercase tracking-wider text-slate-600 mb-4">Date: {new Date().toLocaleDateString('fr-FR')}</p>
                
                <Button
                  type="button"
                  onClick={handlePunch}
                  disabled={!currentMachine}
                  className={`w-full text-2xl font-bold h-32 shadow-2xl transition-all ${
                    getNextAction() === 'entree' 
                      ? 'bg-green-600 hover:bg-green-700 text-white' 
                      : 'bg-red-600 hover:bg-red-700 text-white'
                  } disabled:bg-gray-300`}
                  data-testid="punch-button"
                >
                  {getNextAction() === 'entree' ? '🟢 POINTER ENTRÉE' : '🔴 POINTER SORTIE'}
                </Button>
              </div>

              {todayPunches.length > 0 && (
                <div className="space-y-4">
                  <div className="p-6 bg-gradient-to-r from-primary/20 to-secondary/20 border-2 border-primary">
                    <div className="text-center">
                      <p className="text-sm font-bold uppercase tracking-wider mb-2">⏱️ Heures Travaillées Aujourd'hui</p>
                      <p className="text-6xl font-heading font-bold text-primary">
                        {calculateTodayHours()}h
                      </p>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-4 border border-slate-200">
                    <p className="text-sm font-bold uppercase tracking-wider mb-3">📋 Pointages du jour</p>
                    <div className="space-y-2">
                      {todayPunches.map((punch, idx) => (
                        <div key={idx} className={`flex items-center justify-between p-2 ${
                          punch.type === 'entree' ? 'bg-green-100' : 'bg-red-100'
                        }`}>
                          <span className="font-bold">
                            {punch.type === 'entree' ? '🟢 Entrée' : '🔴 Sortie'}
                          </span>
                          <span className="text-xl font-heading font-bold">
                            {punch.time}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {todayPunches.length === 0 && (
                <div className="text-center py-8 text-slate-400">
                  <p className="text-sm">Aucun pointage aujourd'hui</p>
                  <p className="text-sm">Sélectionnez une machine et cliquez pour pointer</p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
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
        </div>

        <div className="grid lg:grid-cols-2 gap-8">

          <div className="bg-white border border-slate-200 p-8">
            <h2 className="text-2xl font-heading font-bold uppercase mb-6">Évolution (7 derniers jours)</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={timesheets.slice(0, 7).reverse().map(t => ({
                date: formatDate(t.date),
                heures: t.hours_worked
              }))}>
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
                          onClick={() => handleEditTimesheet(t)}
                          variant="ghost"
                          size="sm"
                          className="text-primary hover:text-primary/80"
                          data-testid={`edit-timesheet-${t.id}`}
                        >
                          ✏️ Modifier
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

      <Dialog open={showMachineDialog} onOpenChange={setShowMachineDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajouter une Machine</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-bold mb-2">Nom de la Machine *</label>
              <Input
                value={newMachineName}
                onChange={(e) => setNewMachineName(e.target.value)}
                placeholder="ex: Robot Fanuc R-2000iB"
                data-testid="new-machine-name-input"
              />
            </div>
            <div>
              <label className="block text-sm font-bold mb-2">Référence *</label>
              <Input
                value={newMachineRef}
                onChange={(e) => setNewMachineRef(e.target.value)}
                placeholder="ex: FANUC-001"
                data-testid="new-machine-ref-input"
              />
            </div>
            <div className="flex gap-4">
              <Button
                onClick={handleAddMachine}
                className="flex-1 bg-secondary hover:bg-secondary/90"
                data-testid="save-new-machine-button"
              >
                Ajouter
              </Button>
              <Button
                onClick={() => {
                  setShowMachineDialog(false);
                  setNewMachineName('');
                  setNewMachineRef('');
                }}
                variant="outline"
                className="flex-1"
              >
                Annuler
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifier le Pointage</DialogTitle>
          </DialogHeader>
          {editingPunch && (
            <EditTimesheetForm
              timesheet={editingPunch}
              machines={machines}
              onSave={handleSaveEdit}
              onCancel={() => {
                setEditDialogOpen(false);
                setEditingPunch(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EditTimesheetForm({ timesheet, machines, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    arrival_time: timesheet.arrival_time,
    departure_time: timesheet.departure_time,
    pause_duration: timesheet.pause_duration,
    machine_ref: timesheet.machine_ref,
    status: timesheet.status
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-bold mb-2">Statut</label>
        <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
          <SelectTrigger data-testid="edit-status-select">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="present">Présent</SelectItem>
            <SelectItem value="absent">Absent</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {formData.status === 'present' && (
        <>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold mb-2">Arrivée</label>
              <Input
                type="time"
                value={formData.arrival_time}
                onChange={(e) => setFormData({ ...formData, arrival_time: e.target.value })}
                data-testid="edit-arrival-input"
              />
            </div>
            <div>
              <label className="block text-sm font-bold mb-2">Départ</label>
              <Input
                type="time"
                value={formData.departure_time}
                onChange={(e) => setFormData({ ...formData, departure_time: e.target.value })}
                data-testid="edit-departure-input"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold mb-2">Pause (minutes)</label>
            <Input
              type="number"
              value={formData.pause_duration}
              onChange={(e) => setFormData({ ...formData, pause_duration: parseInt(e.target.value) })}
              data-testid="edit-pause-input"
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-2">Machine</label>
            <Select value={formData.machine_ref} onValueChange={(value) => setFormData({ ...formData, machine_ref: value })}>
              <SelectTrigger data-testid="edit-machine-select">
                <SelectValue placeholder="Sélectionner" />
              </SelectTrigger>
              <SelectContent>
                {machines.map(m => (
                  <SelectItem key={m.id} value={m.ref}>{m.name} ({m.ref})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </>
      )}

      <div className="flex gap-4">
        <Button type="submit" className="flex-1 bg-secondary hover:bg-secondary/90" data-testid="save-edit-button">
          Sauvegarder
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
          Annuler
        </Button>
      </div>
    </form>
  );
}
