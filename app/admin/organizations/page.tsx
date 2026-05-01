'use client';
import { useState, useEffect } from 'react';
import { db, Organization, User } from '@/lib/db';
import { Building2, Plus, Edit, Mail, CheckCircle, XCircle, Search, UserPlus, X, Key } from 'lucide-react';

type ModalMode = 'org' | 'consultant';

export default function OrganizationsPage() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [modalMode, setModalMode] = useState<ModalMode>('org');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState<Organization | null>(null);
  const [targetOrgId, setTargetOrgId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const [orgForm, setOrgForm] = useState<Partial<Organization>>({ id: '', name: '', contactEmail: '', isEnabled: true });
  const [consultantForm, setConsultantForm] = useState({ username: '', password: '', fullName: '' });
  const [consultantSaved, setConsultantSaved] = useState(false);

  const fetchOrgs = async () => {
    const data = await db.getOrganizations();
    setOrganizations(data);
  };

  useEffect(() => { fetchOrgs(); }, []);

  const openOrgModal = (org?: Organization) => {
    setModalMode('org');
    setEditingOrg(org || null);
    setOrgForm(org || { id: '', name: '', contactEmail: '', isEnabled: true });
    setIsModalOpen(true);
  };

  const openConsultantModal = (orgId: string) => {
    setModalMode('consultant');
    setTargetOrgId(orgId);
    setConsultantForm({ username: '', password: '', fullName: '' });
    setConsultantSaved(false);
    setIsModalOpen(true);
  };

  const closeModal = () => { setIsModalOpen(false); setEditingOrg(null); };

  const handleSaveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    await db.saveOrganization(orgForm as Organization);
    closeModal();
    fetchOrgs();
  };

  const handleSaveConsultant = async (e: React.FormEvent) => {
    e.preventDefault();
    const user: User = {
      id: '',
      username: consultantForm.username,
      password: consultantForm.password,
      fullName: consultantForm.fullName,
      role: 'consultant',
      organizationId: targetOrgId,
    };
    await db.saveUser(user);
    setConsultantSaved(true);
  };

  const filteredOrgs = organizations.filter(o =>
    o.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    o.contactEmail?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="animate-reveal">
      <header className="flex-row justify-between align-center mb-12">
        <div>
          <h1>Gestión de Consultoras</h1>
          <p className="text-muted">Administra las organizaciones y partners del ecosistema SaaS.</p>
        </div>
        <button className="btn btn-primary shadow-gold" onClick={() => openOrgModal()}>
          <Plus size={18} /> Nueva Consultora
        </button>
      </header>

      <div className="search-bar-premium mb-8">
        <Search size={20} />
        <input type="text" placeholder="Buscar consultora..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
      </div>

      <div className="premium-card no-padding">
        <div className="table-responsive">
          <table className="premium-table">
            <thead>
              <tr>
                <th>Organización</th>
                <th>Contacto</th>
                <th>Estado</th>
                <th>ID Sistema</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrgs.length === 0 && (
                <tr><td colSpan={5} className="text-center p-8 text-muted">Sin consultoras. Crea la primera arriba.</td></tr>
              )}
              {filteredOrgs.map(org => (
                <tr key={org.id}>
                  <td>
                    <div className="flex-row align-center gap-3">
                      <div className="avatar-square"><Building2 size={16} /></div>
                      <span className="font-800">{org.name}</span>
                    </div>
                  </td>
                  <td>
                    <div className="flex-row align-center gap-2 text-muted">
                      <Mail size={14} /> {org.contactEmail || 'Sin email'}
                    </div>
                  </td>
                  <td>
                    {org.isEnabled
                      ? <span className="badge badge-success"><CheckCircle size={12} /> Activo</span>
                      : <span className="badge badge-error"><XCircle size={12} /> Suspendido</span>}
                  </td>
                  <td><code className="text-xs">{org.id}</code></td>
                  <td>
                    <div className="flex-row gap-2 justify-end">
                      <button className="icon-btn-gold" title="Editar" onClick={() => openOrgModal(org)}><Edit size={16} /></button>
                      <button className="icon-btn-accent" title="Crear usuario consultor" onClick={() => openConsultantModal(org.id)}>
                        <UserPlus size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="glass-modal-premium animate-reveal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{modalMode === 'org' ? (editingOrg ? 'Editar Consultora' : 'Nueva Consultora') : 'Crear Usuario Consultor'}</h2>
              <button className="icon-btn-close" onClick={closeModal}><X size={24} /></button>
            </div>

            {modalMode === 'org' && (
              <form onSubmit={handleSaveOrg} className="modal-body">
                <div className="form-grid">
                  <div className="form-group span-2">
                    <label>Nombre de la Organización</label>
                    <input className="premium-input-glass" value={orgForm.name} onChange={e => setOrgForm({ ...orgForm, name: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>Email de Contacto</label>
                    <input type="email" className="premium-input-glass" value={orgForm.contactEmail} onChange={e => setOrgForm({ ...orgForm, contactEmail: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Estado</label>
                    <select className="premium-input-glass" value={orgForm.isEnabled ? 'true' : 'false'} onChange={e => setOrgForm({ ...orgForm, isEnabled: e.target.value === 'true' })}>
                      <option value="true">Activo</option>
                      <option value="false">Suspendido</option>
                    </select>
                  </div>
                  {!editingOrg && (
                    <div className="form-group span-2">
                      <label>ID del Sistema (slug)</label>
                      <input className="premium-input-glass" value={orgForm.id} onChange={e => setOrgForm({ ...orgForm, id: e.target.value })} placeholder="ej: consultora-alfa" />
                      <p className="text-xs text-muted mt-1">Si se deja vacío, se genera desde el nombre.</p>
                    </div>
                  )}
                </div>
                <div className="modal-footer-actions">
                  <button type="button" className="btn-glass" onClick={closeModal}>Cancelar</button>
                  <button type="submit" className="btn-gold-action">{editingOrg ? 'Guardar Cambios' : 'Crear Consultora'}</button>
                </div>
              </form>
            )}

            {modalMode === 'consultant' && (
              <div className="modal-body">
                {consultantSaved ? (
                  <div className="success-state">
                    <CheckCircle size={48} style={{ color: '#10b981' }} />
                    <h3>¡Usuario Consultor Creado!</h3>
                    <div className="credentials-box">
                      <div className="cred-row"><Key size={14} /><span>Usuario:</span><strong>{consultantForm.username}</strong></div>
                      <div className="cred-row"><Key size={14} /><span>Password:</span><strong>{consultantForm.password}</strong></div>
                    </div>
                    <p className="text-muted text-xs">Entrega estas credenciales al responsable de la consultora.</p>
                    <button className="btn-gold-action mt-4" onClick={closeModal}>Cerrar</button>
                  </div>
                ) : (
                  <form onSubmit={handleSaveConsultant}>
                    <div className="consultant-org-badge mb-6">
                      <Building2 size={14} />
                      Consultora: <strong>{organizations.find(o => o.id === targetOrgId)?.name}</strong>
                    </div>
                    <div className="form-grid">
                      <div className="form-group span-2">
                        <label>Nombre Completo</label>
                        <input className="premium-input-glass" value={consultantForm.fullName} onChange={e => setConsultantForm({ ...consultantForm, fullName: e.target.value })} required placeholder="Ej: María González" />
                      </div>
                      <div className="form-group">
                        <label>Nombre de Usuario</label>
                        <input className="premium-input-glass" value={consultantForm.username} onChange={e => setConsultantForm({ ...consultantForm, username: e.target.value })} required placeholder="mgonzalez" />
                      </div>
                      <div className="form-group">
                        <label>Contraseña Inicial</label>
                        <input type="text" className="premium-input-glass" value={consultantForm.password} onChange={e => setConsultantForm({ ...consultantForm, password: e.target.value })} required placeholder="••••••••" />
                      </div>
                    </div>
                    <div className="modal-footer-actions">
                      <button type="button" className="btn-glass" onClick={closeModal}>Cancelar</button>
                      <button type="submit" className="btn-gold-action"><UserPlus size={16} /> Crear Consultor</button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <style jsx>{`
        .search-bar-premium { display: flex; align-items: center; gap: 1rem; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); padding: 0.75rem 1.5rem; border-radius: var(--radius-lg); color: rgba(255,255,255,0.4); }
        .search-bar-premium input { background: none; border: none; color: white; width: 100%; outline: none; }
        .avatar-square { width: 32px; height: 32px; background: var(--navy-light); color: var(--secondary); border-radius: 8px; display: flex; align-items: center; justify-content: center; }
        .badge { display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.25rem 0.6rem; border-radius: 99px; font-size: 0.75rem; font-weight: 700; }
        .badge-success { background: rgba(16,185,129,0.1); color: #10b981; }
        .badge-error { background: rgba(239,68,68,0.1); color: #ef4444; }
        .icon-btn-accent { width: 34px; height: 34px; border-radius: 8px; border: 1px solid rgba(16,185,129,0.2); background: rgba(16,185,129,0.08); color: #10b981; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.2s; }
        .icon-btn-accent:hover { background: #10b981; color: white; }
        .consultant-org-badge { display: inline-flex; align-items: center; gap: 0.5rem; background: rgba(197,160,46,0.1); color: var(--gold-refined); border: 1px solid rgba(197,160,46,0.2); padding: 0.4rem 0.75rem; border-radius: 8px; font-size: 0.85rem; }
        .success-state { display: flex; flex-direction: column; align-items: center; gap: 1rem; padding: 1rem; text-align: center; }
        .success-state h3 { color: white; font-size: 1.25rem; margin: 0; }
        .credentials-box { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 1rem 1.5rem; width: 100%; }
        .cred-row { display: flex; align-items: center; gap: 0.5rem; color: rgba(255,255,255,0.6); padding: 0.4rem 0; font-size: 0.9rem; }
        .cred-row strong { color: var(--gold-refined); margin-left: auto; font-family: monospace; font-size: 1rem; }
        .mt-4 { margin-top: 1rem; }
      `}</style>
    </div>
  );
}
