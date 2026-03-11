import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { timesheetsAPI } from '@/utils/api';
import { formatDate, getDayName } from '@/utils/helpers';

export default function TimesheetsTab({ timesheets, users, machines, onRefresh }) {
  const [editingTimesheet, setEditingTimesheet] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [filterUserId, setFilterUserId] = useState('all');
  const [filterMonth, setFilterMonth] = useState('');

  const handleUpdate = async (id, updates) => {
    try {
      await timesheetsAPI.update(id, updates);
      toast.success('Pointage modifié !');
      setDialogOpen(false);
      setEditingTimesheet(null);
      onRefresh();
    } catch (error) {
      toast.error('Erreur lors de la modification');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Supprimer ce pointage ?')) {
      try {
        await timesheetsAPI.delete(id);
        toast.success('Pointage supprimé !');
        onRefresh();
      } catch (error) {
        toast.error('Erreur lors de la suppression');
      }
    }
  };

  const filteredTimesheets = timesheets.filter(t => {
    if (filterUserId !== 'all' && t.user_id !== filterUserId) return false;
    if (filterMonth && !t.date.startsWith(filterMonth)) return false;
    return true;
  });

  return (
    <div className="bg-white border border-slate-200 p-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-heading font-bold uppercase">Gestion des Pointages</h2>
        
        <div className="flex gap-4">
          <Select value={filterUserId} onValueChange={setFilterUserId}>
            <SelectTrigger className="w-48" data-testid="filter-user-select">
              <SelectValue placeholder="Tous les agents" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les agents</SelectItem>
              {users.filter(u => u.role === 'agent').map(u => (
                <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Input
            type="month"
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
            className="w-48"
            placeholder="Filtrer par mois"
            data-testid="filter-month-input"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b-2 border-slate-200">
              <th className="text-left py-3 px-4 text-sm uppercase font-bold">Date</th>
              <th className="text-left py-3 px-4 text-sm uppercase font-bold">Agent</th>
              <th className="text-left py-3 px-4 text-sm uppercase font-bold">Statut</th>
              <th className="text-left py-3 px-4 text-sm uppercase font-bold">Arrivée</th>
              <th className="text-left py-3 px-4 text-sm uppercase font-bold">Départ</th>
              <th className="text-left py-3 px-4 text-sm uppercase font-bold">Pause</th>
              <th className="text-left py-3 px-4 text-sm uppercase font-bold">Heures</th>
              <th className="text-left py-3 px-4 text-sm uppercase font-bold">Machine</th>
              <th className="text-right py-3 px-4 text-sm uppercase font-bold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredTimesheets.length === 0 ? (
              <tr>
                <td colSpan="9" className="text-center py-8 text-slate-600">
                  Aucun pointage trouvé
                </td>
              </tr>
            ) : (
              filteredTimesheets.map(t => (
                <tr key={t.id} className="border-b border-slate-200 hover:bg-slate-50" data-testid={`admin-timesheet-row-${t.id}`}>
                  <td className="py-3 px-4">{formatDate(t.date)}</td>
                  <td className="py-3 px-4 font-bold">{t.user_name}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 text-xs uppercase font-bold ${
                      t.status === 'present' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">{t.arrival_time}</td>
                  <td className="py-3 px-4">{t.departure_time}</td>
                  <td className="py-3 px-4">{t.pause_duration}min</td>
                  <td className="py-3 px-4 font-bold">{t.hours_worked}h</td>
                  <td className="py-3 px-4">{t.machine_ref || '-'}</td>
                  <td className="py-3 px-4 text-right">
                    <Dialog open={dialogOpen && editingTimesheet?.id === t.id} onOpenChange={(open) => {
                      setDialogOpen(open);
                      if (!open) setEditingTimesheet(null);
                    }}>
                      <DialogTrigger asChild>
                        <Button
                          onClick={() => setEditingTimesheet(t)}
                          variant="ghost"
                          size="sm"
                          className="text-primary"
                          data-testid={`edit-timesheet-${t.id}`}
                        >
                          Modifier
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Modifier le Pointage</DialogTitle>
                        </DialogHeader>
                        {editingTimesheet && editingTimesheet.id === t.id && (
                          <EditTimesheetForm 
                            timesheet={editingTimesheet}
                            machines={machines}
                            onSave={(updates) => handleUpdate(t.id, updates)}
                            onCancel={() => {
                              setDialogOpen(false);
                              setEditingTimesheet(null);
                            }}
                          />
                        )}
                      </DialogContent>
                    </Dialog>
                    <Button
                      onClick={() => handleDelete(t.id)}
                      variant="ghost"
                      size="sm"
                      className="text-red-600 hover:text-red-800"
                      data-testid={`delete-admin-timesheet-${t.id}`}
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
        <Button type="submit" className="flex-1" data-testid="save-edit-button">Sauvegarder</Button>
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1">Annuler</Button>
      </div>
    </form>
  );
}