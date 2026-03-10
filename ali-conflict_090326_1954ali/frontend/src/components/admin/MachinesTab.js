import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { machinesAPI } from '@/utils/api';

export default function MachinesTab({ machines, onRefresh }) {
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleDelete = async (id) => {
    if (window.confirm('Supprimer cette machine ?')) {
      try {
        await machinesAPI.delete(id);
        toast.success('Machine supprimée !');
        onRefresh();
      } catch (error) {
        toast.error('Erreur lors de la suppression');
      }
    }
  };

  return (
    <div className="bg-white border border-slate-200 p-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-heading font-bold uppercase">Gestion des Machines</h2>
        
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button 
              className="bg-secondary hover:bg-secondary/90 uppercase font-bold"
              data-testid="add-machine-button"
            >
              + Nouvelle Machine
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nouvelle Machine</DialogTitle>
            </DialogHeader>
            <MachineForm 
              onSuccess={() => {
                setDialogOpen(false);
                onRefresh();
              }}
              onCancel={() => setDialogOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {machines.length === 0 ? (
          <div className="col-span-3 text-center py-12 text-slate-600">
            Aucune machine enregistrée
          </div>
        ) : (
          machines.map(machine => (
            <div 
              key={machine.id} 
              className="border border-slate-200 p-6 hover:shadow-lg transition-all"
              data-testid={`machine-card-${machine.id}`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-primary/10 flex items-center justify-center">
                  <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                  </svg>
                </div>
                <Button
                  onClick={() => handleDelete(machine.id)}
                  variant="ghost"
                  size="sm"
                  className="text-red-600 hover:text-red-800 -mt-2 -mr-2"
                  data-testid={`delete-machine-${machine.id}`}
                >
                  ✕
                </Button>
              </div>
              
              <h3 className="text-lg font-heading font-bold mb-2">{machine.name}</h3>
              <p className="text-sm text-slate-600">
                <strong>Référence:</strong> <code className="bg-slate-100 px-2 py-1">{machine.ref}</code>
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function MachineForm({ onSuccess, onCancel }) {
  const [formData, setFormData] = useState({
    name: '',
    ref: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await machinesAPI.create(formData);
      toast.success('Machine créée !');
      onSuccess();
    } catch (error) {
      toast.error('Erreur lors de la création');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-bold mb-2">Nom de la Machine *</label>
        <Input
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
          placeholder="ex: Robot Fanuc R-2000iB"
          data-testid="machine-name-input"
        />
      </div>

      <div>
        <label className="block text-sm font-bold mb-2">Référence *</label>
        <Input
          value={formData.ref}
          onChange={(e) => setFormData({ ...formData, ref: e.target.value })}
          required
          placeholder="ex: FANUC-001"
          data-testid="machine-ref-input"
        />
      </div>

      <div className="flex gap-4 pt-4">
        <Button type="submit" disabled={loading} className="flex-1" data-testid="save-machine-button">
          {loading ? 'Création...' : 'Créer'}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
          Annuler
        </Button>
      </div>
    </form>
  );
}