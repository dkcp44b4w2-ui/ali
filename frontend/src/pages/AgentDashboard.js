import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { timesheetsAPI, machinesAPI, reportsAPI } from '@/utils/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function AgentDashboard({ user, onLogout }) {
  const navigate = useNavigate();
  const [timesheets, setTimesheets] = useState([]);
  const [machines, setMachines] = useState([]);
  const [stats, setStats] = useState(null);
  const [globalStats, setGlobalStats] = useState({
    daily_hours: 0,
    weekly_hours: 0,
    monthly_hours: 0,
    yearly_hours: 0
  });
  const [todayPunches, setTodayPunches] = useState([]);
  const [currentMachine, setCurrentMachine] = useState('');
  const [showMachineDialog, setShowMachineDialog] = useState(false);
  const [newMachineRef, setNewMachineRef] = useState('');
  const [editingPunch, setEditingPunch] = useState(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [isAbsent, setIsAbsent] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedDatePunches, setSelectedDatePunches] = useState([]);
  const [selectedDateStatus, setSelectedDateStatus] = useState('present');
  const [showCalendar, setShowCalendar] = useState(false);
  
  // Pointeuse states
  const [arrivalTime, setArrivalTime] = useState('07:00');
  const [departureTime, setDepartureTime] = useState('');
  const [pauseDuration, setPauseDuration] = useState(0);
  const [hasPunchedIn, setHasPunchedIn] = useState(false);
  
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [timesheetsRes, machinesRes, statsRes, globalStatsRes] = await Promise.all([
        timesheetsAPI.getAll({ user_id: user.user_id }),
        machinesAPI.getAll(),
        reportsAPI.getStats({ user_id: user.user_id }),
        reportsAPI.getGlobalStats()
      ]);
      
      setTimesheets(timesheetsRes.data);
      setMachines(machinesRes.data);
      setStats(statsRes.data);
      setGlobalStats(globalStatsRes.data);
      
      // Load today's sheet
      const todaySheet = timesheetsRes.data.find(t => t.date === today);
      if (todaySheet) {
        setTodayPunches(todaySheet.punches || []);
        setIsAbsent(todaySheet.status === 'absent');
        setArrivalTime(todaySheet.arrival_time || '07:00');
        setDepartureTime(todaySheet.departure_time || '');
        setPauseDuration(todaySheet.pause_duration || 0);
        setCurrentMachine(todaySheet.machine_ref || '');
        setHasPunchedIn(true);
      }
      
      // Load selected date sheet
      const selectedSheet = timesheetsRes.data.find(t => t.date === selectedDate);
      if (selectedSheet) {
        setSelectedDatePunches(selectedSheet.punches || []);
        setSelectedDateStatus(selectedSheet.status || 'present');
      } else {
        setSelectedDatePunches([]);
        setSelectedDateStatus('present');
      }
    } catch (error) {
      toast.error('Erreur lors du chargement des données');
    }
  };

  const handlePunchIn = async () => {
    if (!currentMachine) {
      toast.error('Veuillez sélectionner une machine');
      return;
    }

    try {
      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      
      await timesheetsAPI.punch({
        user_id: user.user_id,
        user_name: user.name,
        date: today,
        arrival_time: arrivalTime || currentTime,
        departure_time: '',
        pause_duration: 0,
        machine_ref: currentMachine,
        status: 'present',
        punches: []
      });

      setHasPunchedIn(true);
      if (!arrivalTime) setArrivalTime(currentTime);
      toast.success('Pointage arrivée enregistré');
      fetchData();
    } catch (error) {
      toast.error('Erreur lors du pointage');
    }
  };

  const handlePunchOut = async () => {
    try {
      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      
      await timesheetsAPI.punch({
        user_id: user.user_id,
        user_name: user.name,
        date: today,
        arrival_time: arrivalTime,
        departure_time: departureTime || currentTime,
        pause_duration: pauseDuration,
        machine_ref: currentMachine,
        status: 'present',
        punches: []
      });

      if (!departureTime) setDepartureTime(currentTime);
      toast.success('Pointage départ enregistré');
      fetchData();
    } catch (error) {
      toast.error('Erreur lors du pointage');
    }
  };

  const handleEntryPunch = async () => {
    if (!currentMachine && !isAbsent) {
      toast.error('Veuillez sélectionner une machine');
      return;
    }

    // Vérifier le dernier pointage
    const lastPunch = todayPunches[todayPunches.length - 1];
    if (lastPunch && lastPunch.type === 'entree') {
      toast.error('⚠️ Vous devez pointer SORTIE avant de pointer une nouvelle ENTRÉE !');
      return;
    }

    const now = new Date();
    const time = now.toTimeString().slice(0, 5);
    const newPunch = { time, type: 'entree' };
    const updatedPunches = [...todayPunches, newPunch];
    
    await savePunch(updatedPunches);
  };

  const handleExitPunch = async () => {
    if (!currentMachine && !isAbsent) {
      toast.error('Veuillez sélectionner une machine');
      return;
    }

    // Vérifier le dernier pointage
    const lastPunch = todayPunches[todayPunches.length - 1];
    if (!lastPunch || lastPunch.type === 'sortie') {
      toast.error('⚠️ Vous devez pointer ENTRÉE avant de pointer SORTIE !');
      return;
    }

    const now = new Date();
    const time = now.toTimeString().slice(0, 5);
    const newPunch = { time, type: 'sortie' };
    const updatedPunches = [...todayPunches, newPunch];
    
    await savePunch(updatedPunches);
  };

  const savePunch = async (updatedPunches) => {
    setTodayPunches(updatedPunches);

    const firstEntry = updatedPunches.find(p => p.type === 'entree')?.time || '07:00';
    const lastExit = updatedPunches.filter(p => p.type === 'sortie').slice(-1)[0]?.time;
    
    let hoursWorked = 0;
    let pauseDuration = 0;

    if (lastExit && !isAbsent) {
      const [startH, startM] = firstEntry.split(':').map(Number);
      const [endH, endM] = lastExit.split(':').map(Number);
      const totalMinutes = (endH * 60 + endM) - (startH * 60 + startM);
      
      for (let i = 0; i < updatedPunches.length - 1; i++) {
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
        departure_time: lastExit || firstEntry,
        pause_duration: pauseDuration,
        machine_ref: currentMachine || '',
        status: isAbsent ? 'absent' : 'present',
        punches: updatedPunches
      };

      if (todaySheet) {
        await timesheetsAPI.update(todaySheet.id, payload);
      } else {
        await timesheetsAPI.create(payload);
      }

      toast.success('Pointage enregistré !');
      fetchData();
    } catch (error) {
      toast.error('Erreur lors de l\'enregistrement');
      console.error(error);
    }
  };

  const handleAbsenceToggle = async () => {
    const newAbsenceStatus = !isAbsent;
    setIsAbsent(newAbsenceStatus);

    try {
      const existing = await timesheetsAPI.getAll({ user_id: user.user_id });
      const todaySheet = existing.data.find(t => t.date === today);

      const payload = {
        user_id: user.user_id,
        user_name: user.name,
        date: today,
        arrival_time: '00:00',
        departure_time: '00:00',
        pause_duration: 0,
        machine_ref: '',
        status: newAbsenceStatus ? 'absent' : 'present',
        punches: []
      };

      if (todaySheet) {
        await timesheetsAPI.update(todaySheet.id, payload);
      } else {
        await timesheetsAPI.create(payload);
      }

      if (newAbsenceStatus) {
        setTodayPunches([]);
        setCurrentMachine('');
      }

      toast.success(newAbsenceStatus ? 'Absence déclarée' : 'Absence annulée');
      fetchData();
    } catch (error) {
      toast.error('Erreur lors de la déclaration d\'absence');
    }
  };

  const handleAddMachine = async () => {
    if (!newMachineRef.trim()) {
      toast.error('Veuillez entrer une référence');
      return;
    }

    try {
      await machinesAPI.create({ ref: newMachineRef });
      toast.success('Machine ajoutée !');
      setNewMachineRef('');
      setShowMachineDialog(false);
      fetchData();
    } catch (error) {
      toast.error('Erreur lors de l\'ajout');
    }
  };

  const handleDeletePunch = async (index) => {
    if (window.confirm('Supprimer ce pointage ?')) {
      const updatedPunches = todayPunches.filter((_, i) => i !== index);
      await savePunch(updatedPunches);
    }
  };

  const handleEditPunch = (punch, index) => {
    setEditingPunch({ ...punch, index });
    setEditDialogOpen(true);
  };

  const saveEditedPunch = async () => {
    if (!editingPunch.time) {
      toast.error('Veuillez entrer une heure valide');
      return;
    }

    if (editingPunch.forSelectedDate) {
      await saveEditedSelectedDatePunch();
    } else {
      const updatedPunches = [...todayPunches];
      updatedPunches[editingPunch.index] = {
        time: editingPunch.time,
        type: editingPunch.type
      };

      await savePunch(updatedPunches);
      setEditDialogOpen(false);
      setEditingPunch(null);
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

  const getChartData = () => {
    return timesheets.slice(-7).map(t => ({
      date: new Date(t.date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
      heures: parseFloat(t.hours_worked)
    }));
  };

  // Fonction pour déterminer quel bouton doit être actif
  const getNextExpectedPunch = (punches) => {
    if (!punches || punches.length === 0) return 'entree';
    const lastPunch = punches[punches.length - 1];
    return lastPunch.type === 'entree' ? 'sortie' : 'entree';
  };

  // Fonctions pour la date sélectionnée dans le calendrier
  const handleDateChange = (newDate) => {
    setSelectedDate(newDate);
    const selectedSheet = timesheets.find(t => t.date === newDate);
    if (selectedSheet) {
      setSelectedDatePunches(selectedSheet.punches || []);
      setSelectedDateStatus(selectedSheet.status || 'present');
    } else {
      setSelectedDatePunches([]);
      setSelectedDateStatus('present');
    }
  };

  const handleSelectedDateEntryPunch = async (customTime = null) => {
    if (!currentMachine) {
      toast.error('Veuillez sélectionner une machine');
      return;
    }

    // Vérifier le dernier pointage
    const lastPunch = selectedDatePunches[selectedDatePunches.length - 1];
    if (lastPunch && lastPunch.type === 'entree') {
      toast.error('⚠️ Vous devez pointer SORTIE avant de pointer une nouvelle ENTRÉE !');
      return;
    }

    const time = customTime || new Date().toTimeString().slice(0, 5);
    const newPunch = { time, type: 'entree' };
    const updatedPunches = [...selectedDatePunches, newPunch];
    
    await saveSelectedDatePunch(updatedPunches);
  };

  const handleSelectedDateExitPunch = async (customTime = null) => {
    if (!currentMachine) {
      toast.error('Veuillez sélectionner une machine');
      return;
    }

    // Vérifier le dernier pointage
    const lastPunch = selectedDatePunches[selectedDatePunches.length - 1];
    if (!lastPunch || lastPunch.type === 'sortie') {
      toast.error('⚠️ Vous devez pointer ENTRÉE avant de pointer SORTIE !');
      return;
    }

    const time = customTime || new Date().toTimeString().slice(0, 5);
    const newPunch = { time, type: 'sortie' };
    const updatedPunches = [...selectedDatePunches, newPunch];
    
    await saveSelectedDatePunch(updatedPunches);
  };

  const saveSelectedDatePunch = async (updatedPunches) => {
    setSelectedDatePunches(updatedPunches);

    const firstEntry = updatedPunches.find(p => p.type === 'entree')?.time || '07:00';
    const lastExit = updatedPunches.filter(p => p.type === 'sortie').slice(-1)[0]?.time;
    
    let hoursWorked = 0;
    let pauseDuration = 0;

    if (lastExit) {
      const [startH, startM] = firstEntry.split(':').map(Number);
      const [endH, endM] = lastExit.split(':').map(Number);
      const totalMinutes = (endH * 60 + endM) - (startH * 60 + startM);
      
      for (let i = 0; i < updatedPunches.length - 1; i++) {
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
      const existingSheet = existing.data.find(t => t.date === selectedDate);

      const payload = {
        user_id: user.user_id,
        user_name: user.name,
        date: selectedDate,
        arrival_time: firstEntry,
        departure_time: lastExit || firstEntry,
        pause_duration: pauseDuration,
        machine_ref: currentMachine || '',
        status: selectedDateStatus,
        punches: updatedPunches
      };

      if (existingSheet) {
        await timesheetsAPI.update(existingSheet.id, payload);
      } else {
        await timesheetsAPI.create(payload);
      }

      toast.success('Pointage enregistré !');
      fetchData();
    } catch (error) {
      toast.error('Erreur lors de l\'enregistrement');
      console.error(error);
    }
  };

  const handleDeleteSelectedDatePunch = async (index) => {
    if (window.confirm('Supprimer ce pointage ?')) {
      const updatedPunches = selectedDatePunches.filter((_, i) => i !== index);
      await saveSelectedDatePunch(updatedPunches);
    }
  };

  const handleEditSelectedDatePunch = (punch, index) => {
    setEditingPunch({ ...punch, index, forSelectedDate: true });
    setEditDialogOpen(true);
  };

  const saveEditedSelectedDatePunch = async () => {
    if (!editingPunch.time) {
      toast.error('Veuillez entrer une heure valide');
      return;
    }

    const updatedPunches = [...selectedDatePunches];
    updatedPunches[editingPunch.index] = {
      time: editingPunch.time,
      type: editingPunch.type
    };

    await saveSelectedDatePunch(updatedPunches);
    setEditDialogOpen(false);
    setEditingPunch(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-orange-50">
      <header className="bg-white border-b-4 border-gradient-to-r from-blue-500 to-orange-500 shadow-lg">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center gap-4">
              <img 
                src="https://customer-assets.emergentagent.com/job_completion-hub-20/artifacts/keho4mja_IMG_6268.jpeg"
                alt="MainTech-Pro Logo"
                className="h-16 md:h-20 lg:h-24"
              />
              <div>
                <p className="text-sm text-slate-600 font-semibold">Agent de Maintenance</p>
                <p className="text-xl font-bold text-blue-900" data-testid="user-name">{user.name}</p>
              </div>
            </div>
            <div className="flex gap-4">
              <Button
                onClick={() => navigate('/')}
                variant="ghost"
                className="text-sm uppercase font-bold hover:text-blue-600"
                data-testid="home-button"
              >
                🏠 Site Web
              </Button>
              <Button
                onClick={onLogout}
                className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white uppercase tracking-wider font-bold text-sm h-10 px-6"
                data-testid="logout-button"
              >
                Déconnexion
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Pointeuse en haut */}
        <div className="bg-white rounded-xl shadow-xl border-2 border-blue-200 p-6 mb-8">
          <h2 className="text-2xl font-bold mb-6 text-blue-900 flex items-center gap-2">
            <span>⏱️</span> Pointeuse
          </h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Machine</label>
              <Select value={currentMachine} onValueChange={setCurrentMachine} disabled={hasPunchedIn}>
                <SelectTrigger data-testid="machine-select">
                  <SelectValue placeholder="Sélectionner machine" />
                </SelectTrigger>
                <SelectContent>
                  {machines.map(m => (
                    <SelectItem key={m.id} value={m.ref}>{m.ref}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Heure d'arrivée</label>
              <Input
                type="time"
                value={arrivalTime}
                onChange={(e) => setArrivalTime(e.target.value)}
                disabled={hasPunchedIn}
                className="border-2"
                data-testid="arrival-time-input"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Heure de départ</label>
              <Input
                type="time"
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
                disabled={!hasPunchedIn}
                className="border-2"
                data-testid="departure-time-input"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Pause (min)</label>
              <Input
                type="number"
                value={pauseDuration}
                onChange={(e) => setPauseDuration(parseInt(e.target.value) || 0)}
                disabled={!hasPunchedIn}
                className="border-2"
                data-testid="pause-duration-input"
              />
            </div>
          </div>

          <div className="flex gap-4">
            {!hasPunchedIn ? (
              <Button
                onClick={handlePunchIn}
                className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-bold px-8 py-3 text-lg"
                data-testid="punch-in-button"
              >
                ▶️ Pointer Arrivée
              </Button>
            ) : (
              <Button
                onClick={handlePunchOut}
                className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-bold px-8 py-3 text-lg"
                data-testid="punch-out-button"
              >
                ⏹️ Pointer Départ
              </Button>
            )}
            
            <Button
              onClick={() => {
                setHasPunchedIn(false);
                setArrivalTime('07:00');
                setDepartureTime('');
                setPauseDuration(0);
                setCurrentMachine('');
              }}
              variant="outline"
              className="border-2 border-slate-300 hover:border-slate-400 font-bold"
              data-testid="reset-punch-button"
            >
              🔄 Réinitialiser
            </Button>
          </div>
        </div>

        {/* Stats Cards avec couleurs */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-6 shadow-xl hover:shadow-2xl transition-shadow border-2 border-blue-400">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm uppercase tracking-wider text-white/90 font-semibold">Total Heures</p>
              <span className="text-3xl">⏰</span>
            </div>
            <p className="text-5xl font-heading font-bold text-white">{stats?.total_hours || 0}h</p>
          </div>

          <div className="bg-gradient-to-br from-orange-500 to-orange-600 p-6 shadow-xl hover:shadow-2xl transition-shadow border-2 border-orange-400">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm uppercase tracking-wider text-white/90 font-semibold">Cette Semaine</p>
              <span className="text-3xl">📅</span>
            </div>
            <p className="text-5xl font-heading font-bold text-white">{getWeeklyTotal()}h</p>
          </div>

          <div className="bg-gradient-to-br from-green-500 to-green-600 p-6 shadow-xl hover:shadow-2xl transition-shadow border-2 border-green-400">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm uppercase tracking-wider text-white/90 font-semibold">Ce Mois</p>
              <span className="text-3xl">📊</span>
            </div>
            <p className="text-5xl font-heading font-bold text-white">{getMonthlyTotal()}h</p>
          </div>
        </div>

        {/* NOUVELLE SECTION CALENDRIER */}
        <div className="bg-white border-2 border-teal-200 p-8 shadow-xl mb-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-3xl font-heading font-bold uppercase text-teal-600 flex items-center gap-3">
              <span className="text-4xl">📆</span>
              Calendrier - Gestion des Pointages
            </h2>
            <Button
              onClick={() => setShowCalendar(!showCalendar)}
              className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700"
            >
              {showCalendar ? '🔽 Masquer' : '🔼 Afficher'}
            </Button>
          </div>

          {showCalendar && (
            <div className="space-y-6">
              {/* Sélecteur de Date */}
              <div className="bg-teal-50 p-6 border-l-4 border-teal-500">
                <label className="block text-sm font-bold uppercase tracking-wider text-teal-900 mb-3">
                  📅 Sélectionner une Date
                </label>
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  max={today}
                  className="h-14 text-lg border-2 border-teal-300"
                />
                <p className="text-sm text-teal-700 mt-2 font-semibold">
                  Date sélectionnée : {new Date(selectedDate).toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
              </div>

              {/* Sélection Machine pour la date sélectionnée */}
              <div className="bg-blue-50 p-4 border-l-4 border-blue-500">
                <label className="block text-sm font-bold uppercase tracking-wider text-blue-900 mb-2">🔧 Machine (Référence)</label>
                <Select 
                  value={currentMachine} 
                  onValueChange={setCurrentMachine}
                >
                  <SelectTrigger className="h-14 border-2 text-lg bg-white">
                    <SelectValue placeholder="Sélectionner une référence" />
                  </SelectTrigger>
                  <SelectContent>
                    {machines.map(m => (
                      <SelectItem key={m.id} value={m.ref}>{m.ref}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Boutons Entrée et Sortie pour la date sélectionnée */}
              <div className="grid grid-cols-2 gap-4">
                <Button
                  type="button"
                  onClick={() => handleSelectedDateEntryPunch()}
                  disabled={!currentMachine || getNextExpectedPunch(selectedDatePunches) !== 'entree'}
                  className="text-xl font-bold h-24 shadow-xl bg-gradient-to-br from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white disabled:bg-gray-300 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-3xl">🟢</span>
                    <span>ENTRÉE</span>
                  </div>
                </Button>

                <Button
                  type="button"
                  onClick={() => handleSelectedDateExitPunch()}
                  disabled={!currentMachine || getNextExpectedPunch(selectedDatePunches) !== 'sortie'}
                  className="text-xl font-bold h-24 shadow-xl bg-gradient-to-br from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white disabled:bg-gray-300 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-3xl">🔴</span>
                    <span>SORTIE</span>
                  </div>
                </Button>
              </div>

              {/* Liste des pointages de la date sélectionnée */}
              {selectedDatePunches.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-bold text-lg text-teal-900 uppercase">
                    Pointages du {new Date(selectedDate).toLocaleDateString('fr-FR')}
                  </h3>
                  <div className="space-y-2">
                    {selectedDatePunches.map((punch, index) => (
                      <div 
                        key={index}
                        className={`flex items-center justify-between p-3 border-2 ${
                          punch.type === 'entree' ? 'bg-green-50 border-green-300' : 'bg-red-50 border-red-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{punch.type === 'entree' ? '🟢' : '🔴'}</span>
                          <div>
                            <p className="font-bold text-lg">{punch.time}</p>
                            <p className="text-xs uppercase">{punch.type === 'entree' ? 'Entrée' : 'Sortie'}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditSelectedDatePunch(punch, index)}
                            className="bg-blue-100 hover:bg-blue-200"
                          >
                            ✏️ Modifier
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteSelectedDatePunch(index)}
                          >
                            🗑️
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedDatePunches.length === 0 && (
                <div className="text-center py-8 bg-slate-50 border-2 border-dashed border-slate-300">
                  <p className="text-slate-500 font-semibold">Aucun pointage pour cette date</p>
                  <p className="text-sm text-slate-400 mt-2">Utilisez les boutons ci-dessus pour ajouter un pointage</p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          {/* Pointeuse avec couleurs */}
          <div className="bg-white border-2 border-blue-200 p-8 shadow-xl">
            <h2 className="text-3xl font-heading font-bold uppercase mb-8 text-blue-600 flex items-center gap-3">
              <span className="text-4xl">⏱️</span>
              Pointeuse
            </h2>
            
            <div className="space-y-6">
              {/* Option Absence */}
              <div className="bg-red-50 p-4 border-l-4 border-red-500">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAbsent}
                    onChange={handleAbsenceToggle}
                    className="w-5 h-5"
                    data-testid="absence-checkbox"
                  />
                  <span className="font-bold text-red-700 uppercase">🚫 Déclarer une Absence</span>
                </label>
              </div>

              {!isAbsent && (
                <>
                  {/* Sélection Machine */}
                  <div className="bg-blue-50 p-4 border-l-4 border-blue-500">
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-bold uppercase tracking-wider text-blue-900">🔧 Machine (Référence)</label>
                      <Button
                        type="button"
                        onClick={() => setShowMachineDialog(true)}
                        variant="outline"
                        size="sm"
                        className="text-xs bg-blue-100 hover:bg-blue-200"
                        data-testid="add-machine-button"
                      >
                        + Machine
                      </Button>
                    </div>
                    <div className="flex gap-2">
                      <Select 
                        value={currentMachine} 
                        onValueChange={setCurrentMachine}
                        className="flex-1"
                      >
                        <SelectTrigger className="h-14 border-2 text-lg bg-white" data-testid="machine-select">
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
                                toast.error('Erreur');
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

                  {/* Boutons Entrée et Sortie */}
                  <div className="text-center py-6">
                    <p className="text-sm uppercase tracking-wider text-slate-600 mb-6 font-semibold">📅 {new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <Button
                        type="button"
                        onClick={handleEntryPunch}
                        disabled={!currentMachine || getNextExpectedPunch(todayPunches) !== 'entree'}
                        className="text-xl font-bold h-24 shadow-xl bg-gradient-to-br from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white disabled:bg-gray-300 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed disabled:opacity-50"
                        data-testid="entry-button"
                      >
                        <div className="flex flex-col items-center gap-2">
                          <span className="text-3xl">🟢</span>
                          <span>ENTRÉE</span>
                        </div>
                      </Button>

                      <Button
                        type="button"
                        onClick={handleExitPunch}
                        disabled={!currentMachine || getNextExpectedPunch(todayPunches) !== 'sortie'}
                        className="text-xl font-bold h-24 shadow-xl bg-gradient-to-br from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white disabled:bg-gray-300 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed disabled:opacity-50"
                        data-testid="exit-button"
                      >
                        <div className="flex flex-col items-center gap-2">
                          <span className="text-3xl">🔴</span>
                          <span>SORTIE</span>
                        </div>
                      </Button>
                    </div>
                  </div>
                </>
              )}

              {/* Liste des pointages du jour avec modification/suppression */}
              {todayPunches.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-bold text-lg text-blue-900 uppercase">Pointages du Jour</h3>
                  <div className="space-y-2">
                    {todayPunches.map((punch, index) => (
                      <div 
                        key={index}
                        className={`flex items-center justify-between p-3 border-2 ${
                          punch.type === 'entree' ? 'bg-green-50 border-green-300' : 'bg-red-50 border-red-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{punch.type === 'entree' ? '🟢' : '🔴'}</span>
                          <div>
                            <p className="font-bold text-lg">{punch.time}</p>
                            <p className="text-xs uppercase">{punch.type === 'entree' ? 'Entrée' : 'Sortie'}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditPunch(punch, index)}
                            className="bg-blue-100 hover:bg-blue-200"
                          >
                            ✏️ Modifier
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeletePunch(index)}
                          >
                            🗑️
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Graphique avec couleurs */}
          <div className="bg-white border-2 border-orange-200 p-8 shadow-xl">
            <h2 className="text-2xl font-heading font-bold uppercase mb-6 text-orange-600">📈 Activité des 7 derniers jours</h2>
            {getChartData().length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={getChartData()}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="heures" fill="#FF6F00" name="Heures travaillées" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-slate-500 py-12">Aucune donnée disponible</p>
            )}
          </div>
        </div>

        {/* Historique des pointages */}
        <div className="bg-white border-2 border-purple-200 p-8 shadow-xl">
          <h2 className="text-2xl font-heading font-bold uppercase mb-6 text-purple-600">📋 Historique des Pointages</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
                <tr>
                  <th className="p-3 text-left">Date</th>
                  <th className="p-3 text-left">Statut</th>
                  <th className="p-3 text-left">Arrivée</th>
                  <th className="p-3 text-left">Départ</th>
                  <th className="p-3 text-left">Pause</th>
                  <th className="p-3 text-left">Heures</th>
                  <th className="p-3 text-left">Machine</th>
                </tr>
              </thead>
              <tbody>
                {timesheets.slice(0, 10).map((ts, idx) => (
                  <tr key={ts.id} className={idx % 2 === 0 ? 'bg-purple-50' : 'bg-white'}>
                    <td className="p-3 font-semibold">{new Date(ts.date).toLocaleDateString('fr-FR')}</td>
                    <td className="p-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        ts.status === 'present' ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'
                      }`}>
                        {ts.status === 'present' ? '✅ Présent' : '🚫 Absent'}
                      </span>
                    </td>
                    <td className="p-3">{ts.arrival_time}</td>
                    <td className="p-3">{ts.departure_time}</td>
                    <td className="p-3">{ts.pause_duration} min</td>
                    <td className="p-3 font-bold text-blue-600">{ts.hours_worked}h</td>
                    <td className="p-3"><code className="bg-slate-100 px-2 py-1">{ts.machine_ref}</code></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Dialog Ajouter Machine */}
      <Dialog open={showMachineDialog} onOpenChange={setShowMachineDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajouter une Machine</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-bold mb-2">Référence Machine *</label>
              <Input
                value={newMachineRef}
                onChange={(e) => setNewMachineRef(e.target.value)}
                placeholder="ex: FANUC-001"
                data-testid="new-machine-ref-input"
              />
            </div>
            <div className="flex gap-4">
              <Button onClick={handleAddMachine} className="flex-1">Ajouter</Button>
              <Button variant="outline" onClick={() => {
                setShowMachineDialog(false);
                setNewMachineRef('');
              }} className="flex-1">Annuler</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Modifier Pointage */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifier le Pointage</DialogTitle>
          </DialogHeader>
          {editingPunch && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold mb-2">Type</label>
                <Select 
                  value={editingPunch.type} 
                  onValueChange={(val) => setEditingPunch({...editingPunch, type: val})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="entree">🟢 Entrée</SelectItem>
                    <SelectItem value="sortie">🔴 Sortie</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-bold mb-2">Heure</label>
                <Input
                  type="time"
                  value={editingPunch.time}
                  onChange={(e) => setEditingPunch({...editingPunch, time: e.target.value})}
                />
              </div>
              <div className="flex gap-4">
                <Button onClick={saveEditedPunch} className="flex-1">Enregistrer</Button>
                <Button variant="outline" onClick={() => {
                  setEditDialogOpen(false);
                  setEditingPunch(null);
                }} className="flex-1">Annuler</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Statistiques Personnelles en bas */}
      <div className="container mx-auto px-4 pb-8">
        <div className="bg-white rounded-xl shadow-xl border-2 border-purple-200 p-6">
          <h2 className="text-2xl font-bold mb-6 text-purple-900 flex items-center gap-2">
            <span>📊</span> Mes Statistiques
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-3">
                <span className="text-3xl">📅</span>
                <div className="text-right">
                  <p className="text-4xl font-bold">{globalStats.daily_hours}h</p>
                </div>
              </div>
              <p className="text-sm font-semibold uppercase tracking-wide opacity-90">Heures Aujourd'hui</p>
            </div>

            <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-3">
                <span className="text-3xl">📊</span>
                <div className="text-right">
                  <p className="text-4xl font-bold">{globalStats.weekly_hours}h</p>
                </div>
              </div>
              <p className="text-sm font-semibold uppercase tracking-wide opacity-90">Heures Cette Semaine</p>
            </div>

            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-3">
                <span className="text-3xl">📆</span>
                <div className="text-right">
                  <p className="text-4xl font-bold">{globalStats.monthly_hours}h</p>
                </div>
              </div>
              <p className="text-sm font-semibold uppercase tracking-wide opacity-90">Heures Ce Mois</p>
            </div>

            <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between mb-3">
                <span className="text-3xl">📈</span>
                <div className="text-right">
                  <p className="text-4xl font-bold">{globalStats.yearly_hours}h</p>
                </div>
              </div>
              <p className="text-sm font-semibold uppercase tracking-wide opacity-90">Heures Cette Année</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
