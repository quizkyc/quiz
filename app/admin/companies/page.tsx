'use client';
import { useState, useEffect } from 'react';
import { db, Company } from '@/lib/db';
import { Building2, Plus, Edit, CheckCircle, XCircle, Search, Users, BookOpen, X, MapPin } from 'lucide-react';

type ModalMode = 'none' | 'edit-company';

interface ModalState {
  mode: ModalMode;
  company: Company | null;
}

const CLOSED: ModalState = { mode: 'none', company: null };

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [modal, setModal] = useState<ModalState>(CLOSED);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState<Partial<Company>>({ name: '', isEnabled: true });

  const fetchCompanies = async () => {
    const data = await db.getCompanies();
    setCompanies(data);
  };

  useEffect(() => { fetchCompanies(); }, []);

  const openEditCompany = (company?: Company) => {
    setFormData(company ? { ...company } : { name: '', isEnabled: true });
    setModal({ mode: 'edit-company', company: company || null });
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
        <div className="companies-list">
          {filteredCompanies.map((company, idx) => (
            <div key={company.id} className="company-row animate-reveal" style={{ animationDelay: `${idx * 0.05}s` }}>
              
              {/* LEFT: identidad */}
              <div className="company-row-identity">
                <div className="company-icon">
                  <Building2 size={22} />
                </div>
                <div>
                  <div className="company-name">{company.name}</div>
                  <span className={`status-badge ${company.isEnabled ? 'active' : 'inactive'}`}>
                    {company.isEnabled ? <><CheckCircle size={10} /> Activa</> : <><XCircle size={10} /> Suspendida</>}
                  </span>
                </div>
              </div>

              {/* CENTER: accesos rápidos */}
              <div className="company-row-links">
                <a href={`/admin/users?company=${company.id}`} className="company-link-btn">
                  <Users size={14} /> Usuarios
                </a>
                <a href={`/admin/branches?company=${company.id}`} className="company-link-btn">
                  <MapPin size={14} /> Sucursales
                </a>
                <a href={`/admin/reports?company=${company.id}`} className="company-link-btn">
                  <BookOpen size={14} /> Reportes
                </a>
              </div>

              {/* RIGHT: acciones */}
              <div className="company-row-actions">
                <button className="action-pill edit" title="Editar empresa" onClick={() => openEditCompany(company)}>
                  <Edit size={14} /> Editar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL */}
      {isOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="glass-modal-premium animate-reveal" onClick={e => e.stopPropagation()}>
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
          </div>
        </div>
      )}

      <style jsx>{`
        .search-bar-premium { display: flex; align-items: center; gap: 1rem; background: #f8fafc; border: 1.5px solid #e2e8f0; padding: 0.75rem 1.5rem; border-radius: 14px; margin-bottom: 1.5rem; }
        .search-bar-premium input { background: none; border: none; color: var(--navy-deep); width: 100%; outline: none; font-size: 0.95rem; }
        .search-bar-premium input::placeholder { color: #94a3b8; }

        /* Lista de empresas */
        .companies-list { display: flex; flex-direction: column; gap: 0.75rem; }

        .company-row {
          display: flex; align-items: center; gap: 1.5rem;
          background: #ffffff;
          border: 1.5px solid #e2e8f0;
          border-radius: 16px;
          padding: 1.1rem 1.5rem;
          transition: all 0.2s ease;
          position: relative;
          overflow: hidden;
        }
        .company-row::before {
          content: '';
          position: absolute; left: 0; top: 0; bottom: 0;
          width: 4px;
          background: linear-gradient(to bottom, var(--gold-refined), #f59e0b);
          border-radius: 4px 0 0 4px;
          opacity: 0;
          transition: opacity 0.2s;
        }
        .company-row:hover {
          border-color: var(--gold-refined);
          box-shadow: 0 4px 20px rgba(197,160,46,0.12);
          transform: translateX(2px);
        }
        .company-row:hover::before { opacity: 1; }

        /* Identidad */
        .company-row-identity { display: flex; align-items: center; gap: 1rem; flex: 1; min-width: 0; }
        .company-icon { width: 44px; height: 44px; border-radius: 12px; flex-shrink: 0; background: rgba(197,160,46,0.08); color: var(--gold-refined); display: flex; align-items: center; justify-content: center; border: 1.5px solid rgba(197,160,46,0.2); }
        .company-name { font-size: 1rem; font-weight: 800; color: var(--navy-deep); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .status-badge { display: inline-flex; align-items: center; gap: 0.3rem; font-size: 0.68rem; font-weight: 700; padding: 0.2rem 0.6rem; border-radius: 99px; margin-top: 0.25rem; }
        .status-badge.active { background: rgba(16,185,129,0.1); color: #10b981; border: 1px solid rgba(16,185,129,0.2); }
        .status-badge.inactive { background: rgba(239,68,68,0.08); color: #ef4444; border: 1px solid rgba(239,68,68,0.15); }

        /* Links rápidos */
        .company-row-links { display: flex; gap: 0.5rem; flex-shrink: 0; }
        .company-link-btn { display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.45rem 0.875rem; border-radius: 8px; font-size: 0.78rem; font-weight: 700; background: #f1f5f9; color: #64748b; border: 1px solid #e2e8f0; text-decoration: none; transition: 0.2s; }
        .company-link-btn:hover { background: rgba(197,160,46,0.08); color: var(--gold-refined); border-color: rgba(197,160,46,0.25); }

        /* Botones de acción */
        .company-row-actions { display: flex; gap: 0.5rem; flex-shrink: 0; }
        .action-pill { display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.45rem 0.875rem; border-radius: 8px; font-size: 0.78rem; font-weight: 700; cursor: pointer; border: 1.5px solid; transition: 0.2s; }
        .action-pill.edit { background: white; color: #64748b; border-color: #e2e8f0; }
        .action-pill.edit:hover { background: #f8fafc; color: var(--navy-deep); border-color: #cbd5e1; }

        /* Modal */
        .empty-state { text-align: center; padding: 4rem 2rem; display: flex; flex-direction: column; align-items: center; gap: 1rem; }
        .empty-state h3 { color: white; font-size: 1.25rem; }
        .mb-6 { margin-bottom: 1.5rem; }

        @media (max-width: 768px) {
          .company-row { flex-wrap: wrap; gap: 1rem; }
          .company-row-links, .company-row-actions { width: 100%; }
          .company-link-btn, .action-pill { flex: 1; justify-content: center; }
        }
      `}</style>
    </div>
  );
}
