import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { usersAPI } from '@/utils/api';

export default function UsersTab({ users, onRefresh }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  const agents = users.filter(u => u.role === 'agent');

  const handleDelete = async (id) => {
    if (window.confirm('Supprimer cet agent ?')) {
      try {
        await usersAPI.delete(id);
        toast.success('Agent supprimé !');
        onRefresh();
      } catch (error) {
        toast.error('Erreur lors de la suppression');
      }
    }
  };

  return (
    <div className="bg-white border border-slate-200 p-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-heading font-bold uppercase">Gestion des Agents</h2>
        
        <Dialog open={dialogOpen && !editingUser} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingUser(null);
        }}>
          <DialogTrigger asChild>
            <Button 
              className="bg-secondary hover:bg-secondary/90 uppercase font-bold"
              data-testid="add-user-button"
            >
              + Nouvel Agent
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nouvel Agent</DialogTitle>
            </DialogHeader>
            <UserForm 
              onSuccess={() => {
                setDialogOpen(false);
                onRefresh();
              }}
              onCancel={() => setDialogOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b-2 border-slate-200">
              <th className="text-left py-3 px-4 text-sm uppercase font-bold">Nom</th>
              <th className="text-left py-3 px-4 text-sm uppercase font-bold">Email</th>
              <th className="text-left py-3 px-4 text-sm uppercase font-bold">Code d'Accès</th>
              <th className="text-left py-3 px-4 text-sm uppercase font-bold">Type Salaire</th>
              <th className="text-right py-3 px-4 text-sm uppercase font-bold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {agents.length === 0 ? (
              <tr>
                <td colSpan="5" className="text-center py-8 text-slate-600">
                  Aucun agent
                </td>
              </tr>
            ) : (
              agents.map(user => (
                <tr key={user.id} className="border-b border-slate-200 hover:bg-slate-50" data-testid={`user-row-${user.id}`}>
                  <td className="py-3 px-4 font-bold">{user.name}</td>
                  <td className="py-3 px-4">{user.email}</td>
                  <td className="py-3 px-4">
                    <code className="bg-slate-100 px-2 py-1 text-sm">{user.access_code}</code>
                  </td>
                  <td className="py-3 px-4 capitalize">{user.salary_type?.replace('_', ' ') || '-'}</td>
                  <td className="py-3 px-4 text-right">
                    <Dialog open={dialogOpen && editingUser?.id === user.id} onOpenChange={(open) => {
                      setDialogOpen(open);
                      if (!open) setEditingUser(null);
                    }}>
                      <DialogTrigger asChild>
                        <Button
                          onClick={() => setEditingUser(user)}
                          variant="ghost"
                          size="sm"
                          className="text-primary"
                          data-testid={`edit-user-${user.id}`}
                        >
                          Modifier
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Modifier l'Agent</DialogTitle>
                        </DialogHeader>
                        {editingUser && editingUser.id === user.id && (
                          <UserForm 
                            user={editingUser}
                            onSuccess={() => {
                              setDialogOpen(false);
                              setEditingUser(null);
                              onRefresh();
                            }}
                            onCancel={() => {
                              setDialogOpen(false);
                              setEditingUser(null);
                            }}
                          />
                        )}
                      </DialogContent>
                    </Dialog>
                    <Button
                      onClick={() => handleDelete(user.id)}
                      variant="ghost"
                      size="sm"
                      className="text-red-600 hover:text-red-800"
                      data-testid={`delete-user-${user.id}`}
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

function UserForm({ user, onSuccess, onCancel }) {
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    access_code: user?.access_code || '',
    salary_type: user?.salary_type || 'smic',
    hourly_rate: user?.salary_config?.hourly_rate || 0,
    overtime_rate: user?.salary_config?.overtime_rate || 1.25,
    saturday_rate: user?.salary_config?.saturday_rate || 1.5,
    deduction: user?.salary_config?.deduction || 0,
    daily_deduction: user?.salary_config?.daily_deduction || 0
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      let salary_config = {};
      
      if (formData.salary_type === 'smic') {
        salary_config = {
          base: 'smic',
          overtime_rate: parseFloat(formData.overtime_rate),
          saturday_rate: parseFloat(formData.saturday_rate)
        };
      } else if (formData.salary_type === 'smic_minus') {
        salary_config = {
          base: 'smic',
          deduction: parseFloat(formData.deduction)
        };
      } else if (formData.salary_type === 'hourly') {
        salary_config = {
          hourly_rate: parseFloat(formData.hourly_rate),
          daily_deduction: parseFloat(formData.daily_deduction)
        };
      }

      const payload = {
        name: formData.name,
        email: formData.email,
        access_code: formData.access_code,
        role: 'agent',
        salary_type: formData.salary_type,
        salary_config
      };

      if (user) {
        await usersAPI.update(user.id, payload);
        toast.success('Agent modifié !');
      } else {
        await usersAPI.create(payload);
        toast.success('Agent créé !');
      }
      
      onSuccess();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erreur');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-bold mb-2">Nom *</label>
        <Input
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
          data-testid="user-name-input"
        />
      </div>

      <div>
        <label className="block text-sm font-bold mb-2">Email *</label>
        <Input
          type="email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          required
          data-testid="user-email-input"
        />
      </div>

      <div>
        <label className="block text-sm font-bold mb-2">Code d'Accès *</label>
        <Input
          value={formData.access_code}
          onChange={(e) => setFormData({ ...formData, access_code: e.target.value })}
          required
          data-testid="user-code-input"
        />
      </div>

      <div>
        <label className="block text-sm font-bold mb-2">Type de Salaire *</label>
        <Select value={formData.salary_type} onValueChange={(value) => setFormData({ ...formData, salary_type: value })}>
          <SelectTrigger data-testid="user-salary-type-select">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="smic">SMIC avec heures sup</SelectItem>
            <SelectItem value="smic_minus">SMIC moins déduction</SelectItem>
            <SelectItem value="hourly">Taux horaire fixe</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {formData.salary_type === 'smic_minus' && (
        <div>
          <label className="block text-sm font-bold mb-2">Déduction Mensuelle (€)</label>
          <Input
            type="number"
            step="0.01"
            value={formData.deduction}
            onChange={(e) => setFormData({ ...formData, deduction: e.target.value })}
            data-testid="user-deduction-input"
          />
        </div>
      )}

      {formData.salary_type === 'hourly' && (
        <>
          <div>
            <label className="block text-sm font-bold mb-2">Taux Horaire (€)</label>
            <Input
              type="number"
              step="0.01"
              value={formData.hourly_rate}
              onChange={(e) => setFormData({ ...formData, hourly_rate: e.target.value })}
              data-testid="user-hourly-rate-input"
            />
          </div>
          <div>
            <label className="block text-sm font-bold mb-2">Déduction Journalière (€)</label>
            <Input
              type="number"
              step="0.01"
              value={formData.daily_deduction}
              onChange={(e) => setFormData({ ...formData, daily_deduction: e.target.value })}
              data-testid="user-daily-deduction-input"
            />
          </div>
        </>
      )}

      <div className="flex gap-4 pt-4">
        <Button type="submit" disabled={loading} className="flex-1" data-testid="save-user-button">
          {loading ? 'Enregistrement...' : (user ? 'Modifier' : 'Créer')}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
          Annuler
        </Button>
      </div>
    </form>
  );
}