'use client';
import { useState, useEffect } from 'react';
import { db, Company, User } from '@/lib/db';
import { Building2, Plus, Edit, CheckCircle, XCircle, Search, Users, BookOpen, X, UserPlus, Key } from 'lucide-react';

type ModalMode = 'none' | 'edit-company' | 'create-admin';

interface ModalState {
  mode: ModalMode;
  company: Company | null;
  saved: boolean;
}

const CLOSED: ModalState = { mode: 'none', company: null, saved: false };

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [modal, setModal] = useState<ModalState>(CLOSED);
  const [searchTerm, setSearchTerm] = useState('');

  // Company form
  const [formData, setFormData] = useState<Partial<Company>>({ name: '', isEnabled: true });

  // Admin form
  const [adminForm, setAdminForm] = useState({ username: '', password: '', fullName: '' });

  const fetchCompanies = async () => {
    const data = await db.getCompanies();
    setCompanies(data);
  };

  useEffect(() => { fetchCompanies(); }, []);

  // --- Openers (always reset to a clean state) ---
  const openEditCompany = (company?: Company) => {
    setFormData(company ? { ...company } : { name: '', isEnabled: true });
    setModal({ mode: 'edit-company', company: company || null, saved: false });
  };

  const openCreateAdmin = (company: Company) => {
    setAdminForm({ username: '', password: '', fullName: '' });
    setModal({ mode: 'create-admin', company, saved: false });
  };

  const closeModal = () => setModal(CLOSED);

  // --- Handlers ---
  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await db.saveCompany({ ...formData, id: modal.company?.id });
      closeModal();
      fetchCompanies();
    } catch {
      alert('Error al guardar la empresa');
    }
  };

  const handleSaveAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentUser = db.getCurrentUser();
    const user: User = {
      id: '',
      username: adminForm.username,
      password: adminForm.password,
      fullName: adminForm.fullName,
      role: 'admin',
      organizationId: currentUser?.organizationId,
      companyId: modal.company?.id,
    };
    await db.saveUser(user);
    setModal(prev => ({ ...prev, saved: true }));
  };

  const filteredCompanies = companies.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const isOpen = modal.mode !== 'none';

  return (
    <div className="animate-reveal">
      <header className="flex-row justify-between align-center mb-12">
        <div>
          <h1>Mis Empresas Clientes</h1>
          <p className="text-muted">Gestiona las empresas que contratan tus servicios de compliance.</p>
        </div>
        <button className="btn btn-primary shadow-gold" onClick={() => openEditCompany()}>
          <Plus size={18} /> Nueva Empresa Cliente
        </button>
      </header>

      <div className="search-bar-premium mb-8">
        <Search size={20} style={{ color: 'rgba(255,255,255,0.4)', flexShrink: 0 }} />
        <input
          type="text"
          placeholder="Buscar empresa..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
        />
      </div>

      {filteredCompanies.length === 0 ? (
        <div className="empty-state glass-card">
          <Building2 size={48} style={{ opacity: 0.3, color: 'var(--gold-refined)' }} />
          <h3>Aún no hay empresas registradas</h3>
          <p className="text-muted">Crea tu primera empresa cliente para comenzar.</p>
          <button className="btn btn-primary mt-4" onClick={() => openEditCompany()}>
            <Plus size={18} /> Crear Primera Empresa
          </button>
        </div>
      ) : (
        <div className="companies-grid">
          {filteredCompanies.map(company => (
            <div key={company.id} className="company-card glass-card animate-reveal">
              <div className="company-card-header">
                <div className="company-icon">
                  <Building2 size={24} />
                </div>
                <div style={{ flex: 1 }}>
                  <h3 className="company-name">{company.name}</h3>
                  <span className={`status-badge ${company.isEnabled ? 'active' : 'inactive'}`}>
                    {company.isEnabled ? <><CheckCircle size={11} /> Activa</> : <><XCircle size={11} /> Suspendida</>}
                  </span>
                </div>
                <button className="icon-btn-gold" title="Editar empresa" onClick={() => openEditCompany(company)}>
                  <Edit size={16} />
                </button>
                <button className="icon-btn-accent" title="Crear Encargado de Cumplimiento" onClick={() => openCreateAdmin(company)}>
                  <UserPlus size={16} />
                </button>
              </div>

              <div className="company-card-actions">
                <a href={`/admin/users?company=${company.id}`} className="company-action-btn">
                  <Users size={14} /> Usuarios
                </a>
                <a href={`/admin/reports?company=${company.id}`} className="company-action-btn">
                  <BookOpen size={14} /> Reportes
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SINGLE MODAL */}
      {isOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="glass-modal-premium animate-reveal" onClick={e => e.stopPropagation()}>

            {/* EDIT COMPANY */}
            {modal.mode === 'edit-company' && (
              <>
                <div className="modal-header">
                  <h2>{modal.company ? 'Editar Empresa' : 'Nueva Empresa Cliente'}</h2>
                  <button className="icon-btn-close" onClick={closeModal}><X size={24} /></button>
                </div>
                <form onSubmit={handleSaveCompany} className="modal-body">
                  <div className="form-group mb-6">
                    <label>Nombre de la Empresa</label>
                    <input
                      className="premium-input-glass"
                      value={formData.name || ''}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Ej: Casa de Cambio Norte S.A."
                      required
                    />
                  </div>
                  <div className="form-group mb-6">
                    <label>Estado</label>
                    <select
                      className="premium-input-glass"
                      value={formData.isEnabled ? 'true' : 'false'}
                      onChange={e => setFormData({ ...formData, isEnabled: e.target.value === 'true' })}
                    >
                      <option value="true">Activa</option>
                      <option value="false">Suspendida</option>
                    </select>
                  </div>
                  <div className="modal-footer-actions">
                    <button type="button" className="btn-glass" onClick={closeModal}>Cancelar</button>
                    <button type="submit" className="btn-gold-action">
                      {modal.company ? 'Guardar Cambios' : 'Crear Empresa'}
                    </button>
                  </div>
                </form>
              </>
            )}

            {/* CREATE ADMIN */}
            {modal.mode === 'create-admin' && modal.company && (
              <>
                <div className="modal-header">
                  <h2>Encargado de Cumplimiento</h2>
                  <button className="icon-btn-close" onClick={closeModal}><X size={24} /></button>
                </div>
                <div className="modal-body">
                  {modal.saved ? (
                    <div className="success-state">
                      <CheckCircle size={48} style={{ color: '#10b981' }} />
                      <h3>¡Encargado Creado!</h3>
                      <p className="text-muted text-xs">{modal.company.name}</p>
                      <div className="credentials-box">
                        <div className="cred-row"><Key size={14} /><span>Usuario:</span><strong>{adminForm.username}</strong></div>
                        <div className="cred-row"><Key size={14} /><span>Password:</span><strong>{adminForm.password}</strong></div>
                      </div>
                      <button className="btn-gold-action mt-4" onClick={closeModal}>Cerrar</button>
                    </div>
                  ) : (
                    <form onSubmit={handleSaveAdmin}>
                      <div className="consultant-badge mb-6">
                        <Building2 size={14} /> Empresa: <strong>{modal.company.name}</strong>
                      </div>
                      <div className="form-grid">
                        <div className="form-group span-2">
                          <label>Nombre Completo</label>
                          <input className="premium-input-glass" value={adminForm.fullName} onChange={e => setAdminForm({ ...adminForm, fullName: e.target.value })} required placeholder="Ej: Carlos Méndez" />
                        </div>
                        <div className="form-group">
                          <label>Usuario</label>
                          <input className="premium-input-glass" value={adminForm.username} onChange={e => setAdminForm({ ...adminForm, username: e.target.value })} required placeholder="cmendez" />
                        </div>
                        <div className="form-group">
                          <label>Contraseña Inicial</label>
                          <input type="text" className="premium-input-glass" value={adminForm.password} onChange={e => setAdminForm({ ...adminForm, password: e.target.value })} required />
                        </div>
                      </div>
                      <div className="modal-footer-actions">
                        <button type="button" className="btn-glass" onClick={closeModal}>Cancelar</button>
                        <button type="submit" className="btn-gold-action"><UserPlus size={16} /> Crear Encargado</button>
                      </div>
                    </form>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <style jsx>{`
        .search-bar-premium { display: flex; align-items: center; gap: 1rem; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); padding: 0.75rem 1.5rem; border-radius: var(--radius-lg); }
        .search-bar-premium input { background: none; border: none; color: white; width: 100%; outline: none; }
        .companies-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1.5rem; }
        .company-card { padding: 1.5rem; display: flex; flex-direction: column; gap: 1.25rem; transition: transform 0.2s ease; }
        .company-card:hover { transform: translateY(-2px); }
        .company-card-header { display: flex; align-items: flex-start; gap: 1rem; }
        .company-icon { width: 48px; height: 48px; border-radius: 14px; flex-shrink: 0; background: rgba(197,160,46,0.1); color: var(--gold-refined); display: flex; align-items: center; justify-content: center; border: 1px solid rgba(197,160,46,0.2); }
        .company-name { font-size: 1.1rem; font-weight: 800; color: white; margin: 0 0 0.4rem; }
        .status-badge { display: inline-flex; align-items: center; gap: 0.3rem; font-size: 0.7rem; font-weight: 700; padding: 0.2rem 0.6rem; border-radius: 99px; }
        .status-badge.active { background: rgba(16,185,129,0.12); color: #10b981; }
        .status-badge.inactive { background: rgba(239,68,68,0.12); color: #ef4444; }
        .company-card-actions { display: flex; gap: 0.75rem; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 1rem; }
        .company-action-btn { flex: 1; display: flex; align-items: center; justify-content: center; gap: 0.4rem; padding: 0.6rem; border-radius: 8px; font-size: 0.8rem; font-weight: 700; background: rgba(255,255,255,0.03); color: rgba(255,255,255,0.6); border: 1px solid rgba(255,255,255,0.06); text-decoration: none; transition: 0.2s; }
        .company-action-btn:hover { background: rgba(197,160,46,0.1); color: var(--gold-refined); }
        .icon-btn-accent { width: 34px; height: 34px; border-radius: 8px; border: 1px solid rgba(16,185,129,0.2); background: rgba(16,185,129,0.08); color: #10b981; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.2s; }
        .icon-btn-accent:hover { background: #10b981; color: white; }
        .consultant-badge { display: inline-flex; align-items: center; gap: 0.5rem; background: rgba(197,160,46,0.1); color: var(--gold-refined); border: 1px solid rgba(197,160,46,0.2); padding: 0.4rem 0.75rem; border-radius: 8px; font-size: 0.85rem; }
        .success-state { display: flex; flex-direction: column; align-items: center; gap: 1rem; padding: 1rem; text-align: center; }
        .success-state h3 { color: white; font-size: 1.25rem; margin: 0; }
        .credentials-box { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 1rem 1.5rem; width: 100%; }
        .cred-row { display: flex; align-items: center; gap: 0.5rem; color: rgba(255,255,255,0.6); padding: 0.4rem 0; font-size: 0.9rem; }
        .cred-row strong { color: var(--gold-refined); margin-left: auto; font-family: monospace; font-size: 1rem; }
        .mt-4 { margin-top: 1rem; }
        .empty-state { text-align: center; padding: 4rem 2rem; display: flex; flex-direction: column; align-items: center; gap: 1rem; }
        .empty-state h3 { color: white; font-size: 1.25rem; }
        .mb-6 { margin-bottom: 1.5rem; }
      `}</style>
    </div>
  );
}
