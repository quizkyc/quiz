'use client';
import { useState, useEffect } from 'react';
import { db, Branch } from '@/lib/db';
import { Plus, Trash2, Edit2, MapPin, Building2, Save, X } from 'lucide-react';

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
      <div className="flex-row justify-between align-center mb-12">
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
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="glass-modal animate-reveal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingBranch ? 'Editar Sucursal' : 'Nueva Sucursal'}</h2>
              <button className="icon-btn-close" onClick={() => setShowModal(false)}><X size={24} /></button>
            </div>
            <div className="modal-body">
              <div className="form-group mb-4">
                <label className="label-sm">Nombre de la Sucursal</label>
                <input className="input-premium" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Sucursal Centro" />
              </div>
              <div className="form-group mb-6">
                <label className="label-sm">Ubicación / Dirección</label>
                <input className="input-premium" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Ej: Montevideo, Av. 18 de Julio" />
              </div>
              <div className="flex-row gap-2 mt-4">
                <button className="btn btn-secondary w-full" onClick={() => setShowModal(false)}>Cancelar</button>
                <button className="btn btn-primary w-full shadow-lg" onClick={handleSave}>
                  <Save size={18} /> {editingBranch ? 'Actualizar' : 'Crear'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .grid-layout { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1.5rem; }
        .icon-box-navy { background: var(--navy-deep); color: var(--gold-refined); padding: 0.75rem; border-radius: 12px; }
        
        .modal-overlay {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(15, 23, 42, 0.65);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 1.5rem;
        }

        .glass-modal {
          background: rgba(255, 255, 255, 0.85);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.3);
          border-radius: 20px;
          width: 100%;
          max-width: 450px;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
          overflow: hidden;
        }

        .modal-header {
          padding: 1.5rem 2rem;
          border-bottom: 1px solid rgba(0, 0, 0, 0.05);
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: rgba(255, 255, 255, 0.5);
        }

        .modal-header h2 { margin: 0; font-size: 1.25rem; color: var(--navy-deep); }

        .icon-btn-close {
          background: none;
          border: none;
          color: #94a3b8;
          cursor: pointer;
          transition: 0.2s;
          padding: 0.5rem;
          border-radius: 50%;
        }
        .icon-btn-close:hover { background: #f1f5f9; color: #020617; }

        .modal-body { padding: var(--space-xl); }
        .label-sm { font-size: 0.8rem; font-weight: 700; color: #64748b; margin-bottom: var(--space-xs); display: block; text-transform: uppercase; letter-spacing: 0.05em; }

        .input-premium {
          width: 100%;
          padding: 0.875rem 1.25rem;
          background: rgba(255, 255, 255, 0.8);
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          font-family: inherit;
          font-size: 1rem;
          transition: 0.2s;
        }
        .input-premium:focus {
          outline: none;
          border-color: var(--secondary);
          box-shadow: 0 0 0 3px rgba(212, 175, 55, 0.15);
          background: white;
        }

        .mb-4 { margin-bottom: var(--space-md); }
        .mb-6 { margin-bottom: var(--space-lg); }
        .mt-4 { margin-top: var(--space-md); }
      `}</style>
    </div>
  );
}
