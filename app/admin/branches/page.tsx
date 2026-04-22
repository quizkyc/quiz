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
  const [supervisorAuthorized, setSupervisorAuthorized] = useState(false);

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
      setSupervisorAuthorized(branch.supervisorAuthorized || false);
    } else {
      setEditingBranch(null);
      setName('');
      setLocation('');
      setSupervisorAuthorized(false);
    }
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!name) return alert('El nombre es obligatorio');
    
    try {
      const newBranch: Branch = {
        id: editingBranch?.id || Math.random().toString(36).substr(2, 9),
        name,
        location,
        supervisorAuthorized
      };

      await db.saveBranch(newBranch);
      await fetchBranches();
      setShowModal(false);
    } catch (error) {
      console.error('Error in handleSave:', error);
      alert('Error al guardar la sucursal. Por favor, intente de nuevo.');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Estás seguro de eliminar esta sucursal?')) {
      await db.deleteBranch(id);
      await fetchBranches();
    }
  };

  return (
    <div className="admin-page-wrapper">
      <header className="flex-row justify-between align-center mb-10 animate-reveal">
        <div>
          <h1>Gestión de Sucursales</h1>
          <p className="text-muted">Administra los puntos de atención y permisos de supervisión.</p>
        </div>
        <button className="btn btn-secondary shadow-gold" onClick={() => openModal()}>
          <Plus size={18} /> Nueva Sucursal
        </button>
      </header>

      <div className="grid-layout animate-reveal stagger-1">
        {branches.map((branch, idx) => (
          <div key={branch.id} className={`glass-card branch-card animate-reveal stagger-${(idx % 3) + 1}`}>
            <div className="flex-row justify-between align-start">
              <div className="flex-row gap-5 align-center">
                <div className="icon-box-premium">
                  <Building2 size={28} />
                </div>
                <div>
                  <h3 className="font-800" style={{ color: 'white', fontSize: '1.25rem', marginBottom: '0.25rem' }}>{branch.name}</h3>
                  <div className="flex-row align-center gap-2 text-muted-premium">
                    <MapPin size={14} /> {branch.location || 'Sin ubicación específica'}
                  </div>
                  {branch.supervisorAuthorized && (
                    <div className="badge-authorized-premium mt-3">
                       Acceso Anticipado Supervisor
                    </div>
                  )}
                </div>
              </div>
              <div className="actions-glass">
                <button className="action-btn-glass edit" onClick={() => openModal(branch)} title="Editar"><Edit2 size={16} /></button>
                <button className="action-btn-glass delete" onClick={() => handleDelete(branch.id)} title="Eliminar"><Trash2 size={16} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="glass-modal-premium animate-reveal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>{editingBranch ? 'Editar Sucursal' : 'Nueva Sucursal'}</h2>
                <p className="text-muted text-xs">Completa la información geográfica y de permisos.</p>
              </div>
              <button className="icon-btn-close" onClick={() => setShowModal(false)}><X size={24} /></button>
            </div>
            <div className="modal-body">
              <div className="form-group mb-6">
                <label>Nombre de la Sucursal</label>
                <input 
                  className="premium-input-glass" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  placeholder="Ej: Sucursal Pocitos" 
                />
              </div>
              <div className="form-group mb-8">
                <label>Ubicación / Dirección</label>
                <input 
                  className="premium-input-glass" 
                  value={location} 
                  onChange={(e) => setLocation(e.target.value)} 
                  placeholder="Ej: Montevideo, Uruguay" 
                />
              </div>
              <div className="form-group mb-10">
                <label className="toggle-label-premium">
                  <input type="checkbox" checked={supervisorAuthorized} onChange={(e) => setSupervisorAuthorized(e.target.checked)} />
                  <div className="toggle-info">
                    <span className="d-block font-800" style={{ fontSize: '0.9rem' }}>Autorizar Supervisión Anticipada</span>
                    <span className="text-xs text-muted" style={{ display: 'block', marginTop: '2px' }}>Permite al supervisor ver reportes antes del 100% de completitud.</span>
                  </div>
                </label>
              </div>
              <div className="modal-footer-actions">
                <button className="btn-glass" onClick={() => setShowModal(false)}>Cancelar</button>
                <button className="btn-gold-action" onClick={handleSave}>
                  {editingBranch ? 'Actualizar Sucursal' : 'Crear Sucursal'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .admin-page-wrapper { min-height: 100vh; background: var(--navy-deep); color: white; }
        .text-muted { color: rgba(255, 255, 255, 0.4); font-size: 0.85rem; }
        .text-muted-premium { color: rgba(255, 255, 255, 0.3); font-size: 0.9rem; font-weight: 500; }
        .mb-10 { margin-bottom: 2.5rem; }
        .mb-8 { margin-bottom: 2rem; }
        .mb-6 { margin-bottom: 1.5rem; }
        .mt-3 { margin-top: 0.75rem; }
        .d-block { display: block; }

        .grid-layout { display: grid; grid-template-columns: repeat(auto-fill, minmax(380px, 1fr)); gap: 2rem; }
        
        .glass-card { background: rgba(255, 255, 255, 0.03); backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 20px; padding: 2rem; transition: 0.3s; }
        .glass-card:hover { transform: translateY(-5px); background: rgba(255, 255, 255, 0.05); border-color: rgba(255, 255, 255, 0.2); }

        .icon-box-premium { width: 56px; height: 56px; background: rgba(197, 160, 46, 0.1); color: var(--gold-refined); border-radius: 16px; display: flex; align-items: center; justify-content: center; box-shadow: inset 0 0 20px rgba(197, 160, 46, 0.05); }
        
        .badge-authorized-premium { background: rgba(16, 185, 129, 0.1); color: var(--accent); padding: 0.4rem 0.8rem; border-radius: 8px; font-size: 0.65rem; font-weight: 800; display: inline-block; text-transform: uppercase; letter-spacing: 0.03em; border: 1px solid rgba(16, 185, 129, 0.2); }

        .actions-glass { display: flex; gap: 0.75rem; }
        .action-btn-glass { width: 36px; height: 36px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.05); background: rgba(255, 255, 255, 0.03); color: rgba(255, 255, 255, 0.3); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.3s; }
        .action-btn-glass:hover { transform: translateY(-2px); border-color: rgba(255, 255, 255, 0.1); color: white; }
        .action-btn-glass.delete:hover { background: rgba(239, 68, 68, 0.1); color: #ef4444; border-color: rgba(239, 68, 68, 0.2); }

        .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(2, 6, 23, 0.85); backdrop-filter: blur(12px); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 1.5rem; }
        .glass-modal-premium { background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 24px; width: 100%; max-width: 500px; box-shadow: 0 40px 100px rgba(0, 0, 0, 0.4); overflow: hidden; }
        
        .modal-header { padding: 2rem 2.5rem; border-bottom: 1px solid rgba(255, 255, 255, 0.05); display: flex; justify-content: space-between; align-items: center; }
        .modal-header h2 { margin: 0; font-size: 1.5rem; color: white; }
        
        .icon-btn-close { background: none; border: none; color: rgba(255, 255, 255, 0.2); cursor: pointer; transition: 0.2s; padding: 0.5rem; border-radius: 50%; }
        .icon-btn-close:hover { background: rgba(255, 255, 255, 0.05); color: white; }

        .modal-body { padding: 2.5rem; }
        .form-group label { display: block; font-size: 0.75rem; font-weight: 800; color: rgba(255, 255, 255, 0.3); margin-bottom: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; }

        .premium-input-glass { width: 100%; padding: 1.125rem 1.25rem; background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 12px; color: white; font-family: inherit; font-size: 1rem; transition: 0.3s; }
        .premium-input-glass:focus { outline: none; border-color: var(--gold-refined); background: rgba(255, 255, 255, 0.06); box-shadow: 0 0 0 4px rgba(197, 160, 46, 0.1); }

        .toggle-label-premium { display: flex; align-items: flex-start; gap: 1rem; cursor: pointer; }
        .toggle-label-premium input { width: 1.25rem; height: 1.25rem; accent-color: var(--gold-refined); margin-top: 0.25rem; }
        .toggle-info { flex: 1; }

        .modal-footer-actions { display: flex; gap: 1rem; margin-top: 1rem; }
        .btn-glass { flex: 1; padding: 1rem; border-radius: 12px; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); color: white; font-weight: 700; cursor: pointer; transition: 0.3s; }
        .btn-gold-action { flex: 2; padding: 1rem; border-radius: 12px; background: linear-gradient(135deg, var(--gold-refined) 0%, #eab308 100%); border: none; color: var(--navy-deep); font-weight: 800; cursor: pointer; transition: 0.3s; box-shadow: 0 10px 20px rgba(197, 160, 46, 0.2); }
        .btn-gold-action:hover { transform: translateY(-2px); box-shadow: 0 15px 30px rgba(197, 160, 46, 0.3); }

        .shadow-gold { box-shadow: 0 8px 20px rgba(197, 160, 46, 0.2); }

        @media (max-width: 768px) {
          .admin-page-wrapper { padding: 0.5rem; }
          header.flex-row { flex-direction: column; align-items: flex-start; gap: 1rem; }
          .grid-layout { grid-template-columns: 1fr; gap: 1rem; }
          .glass-card { padding: 1.5rem; }
          .modal-header { padding: 1.5rem; }
          .modal-body { padding: 1.5rem; }
          .modal-footer-actions { flex-direction: column; }
        }
      `}</style>
    </div>
  );
}
