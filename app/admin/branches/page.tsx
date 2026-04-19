'use client';
import { useState, useEffect } from 'react';
import { db, Branch } from '@/lib/db';
import { Plus, Trash2, Edit2, MapPin, Building2, Save } from 'lucide-react';

export default function BranchesPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  
  // Form State
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');

  const fetchBranches = async () => {
    const data = await db.getBranches();
    setBranches(data);
  };

  useEffect(() => {
    fetchBranches();
  }, []);

  const openModal = (branch?: Branch) => {
    if (branch) {
      setEditingBranch(branch);
      setName(branch.name);
      setLocation(branch.location);
    } else {
      setEditingBranch(null);
      setName('');
      setLocation('');
    }
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!name) return alert('El nombre es obligatorio');
    
    const newBranch: Branch = {
      id: editingBranch?.id || Math.random().toString(36).substr(2, 9),
      name,
      location
    };

    await db.saveBranch(newBranch);
    await fetchBranches();
    setShowModal(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Estás seguro de eliminar esta sucursal?')) {
      await db.deleteBranch(id);
      await fetchBranches();
    }
  };

  return (
    <div className="animate-reveal">
      <div className="flex-row justify-between align-center mb-8">
        <div>
          <h1>Gestión de Sucursales</h1>
          <p className="text-muted">Administra los puntos de atención de la Casa de Cambio.</p>
        </div>
        <button className="btn btn-secondary" onClick={() => openModal()}>
          <Plus size={18} /> Nueva Sucursal
        </button>
      </div>

      <div className="grid-layout">
        {branches.map((branch) => (
          <div key={branch.id} className="premium-card animate-reveal">
            <div className="flex-row justify-between align-start">
              <div className="flex-row gap-4 align-center">
                <div className="icon-box-navy">
                  <Building2 size={24} />
                </div>
                <div>
                  <h3>{branch.name}</h3>
                  <div className="flex-row align-center gap-1 text-muted" style={{ fontSize: '0.85rem' }}>
                    <MapPin size={14} /> {branch.location || 'Sin ubicación específica'}
                  </div>
                </div>
              </div>
              <div className="card-actions">
                <button className="action-btn" onClick={() => openModal(branch)} title="Editar"><Edit2 size={16} /></button>
                <button className="action-btn text-error" onClick={() => handleDelete(branch.id)} title="Eliminar"><Trash2 size={16} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content animate-reveal">
            <div className="modal-header">
              <h2>{editingBranch ? 'Editar Sucursal' : 'Nueva Sucursal'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}><Plus size={24} style={{ transform: 'rotate(45deg)' }} /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Nombre de la Sucursal</label>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Sucursal Centro" />
              </div>
              <div className="form-group">
                <label>Ubicación / Dirección</label>
                <input className="input" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Ej: Montevideo, Av. 18 de Julio" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary w-full" onClick={handleSave}><Save size={18} /> Guardar Cambios</button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .grid-layout { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1.5rem; }
        .icon-box-navy { background: var(--navy-deep); color: var(--gold-refined); padding: 0.75rem; border-radius: 12px; }
        .modal-content { max-width: 450px; }
        .modal-body { padding: 1.5rem; }
        .modal-footer { padding: 1.5rem; border-top: 1px solid rgba(0,0,0,0.05); }
      `}</style>
    </div>
  );
}
