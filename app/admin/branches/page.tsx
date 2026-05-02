'use client';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { db, Branch, Company } from '@/lib/db';
import { Plus, Trash2, Edit2, MapPin, Building2, Save, X, ArrowLeft } from 'lucide-react';

export default function BranchesPage() {
  const searchParams = useSearchParams();
  const companyFilterId = searchParams.get('company') || '';

  const [branches, setBranches] = useState<Branch[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [currentUser] = useState(() => db.getCurrentUser());
  
  // Form State
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [supervisorAuthorized, setSupervisorAuthorized] = useState(false);
  const [selectedCompanyId, setSelectedCompanyId] = useState(companyFilterId);

  const fetchData = async () => {
    const [branchesData, companiesData] = await Promise.all([
      db.getBranches(),
      db.getCompanies()
    ]);
    setBranches(branchesData);
    setCompanies(companiesData);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openModal = (branch?: Branch) => {
    if (branch) {
      setEditingBranch(branch);
      setName(branch.name);
      setLocation(branch.location);
      setSupervisorAuthorized(branch.supervisorAuthorized || false);
      setSelectedCompanyId(branch.companyId || companyFilterId);
    } else {
      setEditingBranch(null);
      setName('');
      setLocation('');
      setSupervisorAuthorized(false);
      setSelectedCompanyId(companyFilterId);
    }
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!name) return alert('El nombre es obligatorio');
    
    try {
      const branchData: Branch = {
        id: editingBranch?.id || '',
        name,
        location,
        supervisorAuthorized,
        companyId: selectedCompanyId || undefined
      };

      await db.saveBranch(branchData);
      await fetchData();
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

  const filteredBranches = branches.filter(b => {
    if (companyFilterId) return b.companyId === companyFilterId;
    return true;
  });

  const filteredCompanyName = companyFilterId 
    ? companies.find(c => c.id === companyFilterId)?.name || ''
    : '';

  return (
    <div className="admin-page-wrapper">
      <header className="flex-row justify-between align-center mb-10 animate-reveal">
        <div>
          {filteredCompanyName ? (
            <>
              <a href="/admin/companies" className="back-link">
                <ArrowLeft size={14} /> Mis Empresas
              </a>
              <h1>Sucursales de <span style={{ color: 'var(--gold-refined)' }}>{filteredCompanyName}</span></h1>
              <p className="text-muted">Gestión de puntos de atención para esta empresa.</p>
            </>
          ) : (
            <>
              <h1>Gestión de Sucursales</h1>
              <p className="text-muted">Administra los puntos de atención y permisos de supervisión.</p>
            </>
          )}
        </div>
        <button className="btn btn-secondary shadow-gold" onClick={() => openModal()}>
          <Plus size={18} /> Nueva Sucursal
        </button>
      </header>

      <div className="glass-card table-container animate-reveal stagger-1">
        <div className="table-responsive">
          <table className="glass-table">
            <thead>
              <tr>
                <th>Sucursal</th>
                <th>Ubicación</th>
                {!companyFilterId && <th>Empresa</th>}
                <th>Supervisor</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredBranches.length > 0 ? (
                filteredBranches.map((branch, idx) => (
                  <tr key={branch.id} className={`animate-reveal stagger-${(idx % 3) + 1}`}>
                    <td className="font-800" style={{ color: 'white' }}>
                      <div className="flex-row align-center gap-3">
                        <div className="icon-circle-small">
                          <Building2 size={14} />
                        </div>
                        {branch.name}
                      </div>
                    </td>
                    <td className="text-muted">
                      <div className="flex-row align-center gap-2">
                        <MapPin size={12} opacity={0.5} />
                        {branch.location || '—'}
                      </div>
                    </td>
                    {!companyFilterId && (
                      <td>
                        <div className="flex-row align-center gap-2">
                          <Building2 size={13} style={{ color: 'rgba(197,160,46,0.6)', flexShrink: 0 }} />
                          <span className="text-muted">{companies.find(c => c.id === branch.companyId)?.name || '—'}</span>
                        </div>
                      </td>
                    )}
                    <td>
                      {branch.supervisorAuthorized ? (
                        <span className="badge-premium supervisor" title="Acceso anticipado autorizado">Autorizado</span>
                      ) : (
                        <span className="badge-premium user" title="Sin permisos especiales">Normal</span>
                      )}
                    </td>
                    <td className="actions text-end" style={{ paddingRight: '1rem' }}>
                      <div className="flex-row justify-end gap-2">
                        <button className="action-btn-glass edit" onClick={() => openModal(branch)} title="Editar"><Edit2 size={16} /></button>
                        <button className="action-btn-glass delete" onClick={() => handleDelete(branch.id)} title="Eliminar"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="text-center p-8 text-muted">No se encontraron sucursales.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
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
              <div className="form-group mb-6">
                <label>Empresa</label>
                {companyFilterId ? (
                  <div className="company-badge-locked">
                    <Building2 size={14} />
                    {filteredCompanyName}
                    <span style={{ marginLeft: 'auto', fontSize: '0.7rem', opacity: 0.5 }}>Pre-asignada</span>
                  </div>
                ) : (
                  <select 
                    className="premium-input-glass" 
                    value={selectedCompanyId} 
                    onChange={(e) => setSelectedCompanyId(e.target.value)}
                  >
                    <option value="">— Seleccionar empresa —</option>
                    {companies.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                )}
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
        .mb-10 { margin-bottom: 2.5rem; }
        .mb-6 { margin-bottom: 1.5rem; }

        .table-container { 
          background: rgba(255, 255, 255, 0.03); 
          border: 1px solid rgba(255, 255, 255, 0.08); 
          border-radius: 20px; 
          padding: 1.5rem; 
        }

        .glass-table { width: 100%; border-collapse: collapse; }
        .glass-table th { text-align: left; padding: 1.25rem 1.5rem; font-size: 0.75rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: rgba(255, 255, 255, 0.3); border-bottom: 1px solid rgba(255, 255, 255, 0.05); }
        .glass-table td { padding: 1.25rem 1.5rem; border-bottom: 1px solid rgba(255, 255, 255, 0.02); font-size: 0.9rem; }
        .glass-table tr:hover { background: rgba(255, 255, 255, 0.02); }

        .icon-circle-small { width: 28px; height: 28px; border-radius: 8px; background: rgba(197, 160, 46, 0.1); color: var(--gold-refined); display: flex; align-items: center; justify-content: center; }

        .badge-premium { padding: 0.35rem 0.75rem; border-radius: 8px; font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.02em; display: inline-block; }
        .badge-premium.supervisor { background: rgba(16, 185, 129, 0.1); color: var(--accent); }
        .badge-premium.user { background: rgba(255, 255, 255, 0.05); color: rgba(255, 255, 255, 0.3); }

        .action-btn-glass { width: 34px; height: 34px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.05); background: rgba(255, 255, 255, 0.03); color: rgba(255, 255, 255, 0.3); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.3s; }
        .action-btn-glass:hover { transform: translateY(-2px); border-color: rgba(255, 255, 255, 0.1); color: white; }
        .action-btn-glass.delete:hover { background: rgba(239, 68, 68, 0.1); color: #ef4444; border-color: rgba(239, 68, 68, 0.2); }

        .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(2, 6, 23, 0.85); backdrop-filter: blur(12px); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 1.5rem; }
        .glass-modal-premium { background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 24px; width: 100%; max-width: 500px; box-shadow: 0 40px 100px rgba(0, 0, 0, 0.4); overflow: hidden; }
        
        .modal-header { padding: 2rem 2.5rem; border-bottom: 1px solid rgba(255, 255, 255, 0.05); display: flex; justify-content: space-between; align-items: center; background: rgba(255, 255, 255, 0.02); }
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

        .back-link { display: inline-flex; align-items: center; gap: 0.35rem; font-size: 0.78rem; font-weight: 700; color: rgba(255,255,255,0.4); text-decoration: none; margin-bottom: 0.5rem; transition: color 0.2s; }
        .back-link:hover { color: var(--gold-refined); }

        .company-badge-locked { display: flex; align-items: center; gap: 0.6rem; padding: 0.85rem 1.25rem; background: rgba(197,160,46,0.06); border: 1px solid rgba(197,160,46,0.2); border-radius: 12px; color: var(--gold-refined); font-size: 0.9rem; font-weight: 700; }

        @media (max-width: 768px) {
          .admin-page-wrapper { padding: 0.5rem; }
          header.flex-row { flex-direction: column; align-items: flex-start; gap: 1rem; }
          .glass-card { padding: 1rem; }
          .modal-header { padding: 1.5rem; }
          .modal-body { padding: 1.5rem; }
          .modal-footer-actions { flex-direction: column; }
        }
      `}</style>
    </div>
  );
}
