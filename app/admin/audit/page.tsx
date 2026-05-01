'use client';
import { useState, useEffect } from 'react';
import { db, AuditLog, Organization, Company } from '@/lib/db';
import { Activity, Search, ShieldAlert, History, Filter, Building2, Building, X } from 'lucide-react';

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Filter States
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<string>('');
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');

  useEffect(() => {
    const user = db.getCurrentUser();
    setCurrentUser(user);

    const fetchData = async () => {
      setLoading(true);
      const logData = await db.getAuditLogs();
      setLogs(logData);

      if (user?.role === 'superadmin') {
        const orgs = await db.getOrganizations();
        setOrganizations(orgs);
      } else if (user?.role === 'consultant') {
        const comps = await db.getCompanies();
        setCompanies(comps);
      }
      setLoading(false);
    };

    fetchData();
  }, []);

  // Fetch companies when org changes (for superadmin)
  useEffect(() => {
    if (currentUser?.role === 'superadmin' && selectedOrgId) {
      const fetchOrgCompanies = async () => {
        const allComps = await db.getCompanies();
        setCompanies(allComps.filter(c => c.organizationId === selectedOrgId));
        setSelectedCompanyId('');
      };
      fetchOrgCompanies();
    } else if (currentUser?.role === 'superadmin' && !selectedOrgId) {
      setCompanies([]);
      setSelectedCompanyId('');
    }
  }, [selectedOrgId, currentUser]);

  const getActionColor = (action: string) => {
    switch (action.toUpperCase()) {
      case 'CREAR': return 'badge-create';
      case 'ACTUALIZAR': return 'badge-update';
      case 'ELIMINAR': return 'badge-delete';
      case 'ERROR': return 'badge-error';
      default: return 'badge-neutral';
    }
  };

  if (loading && logs.length === 0) return (
    <div className="flex-column align-center justify-center p-20 text-center animate-reveal">
      <div className="loading-spinner mb-4"></div>
      <p className="text-muted">Analizando registros de auditoría...</p>
    </div>
  );

  if (currentUser?.role !== 'superadmin' && currentUser?.role !== 'consultant') {
    return (
      <div className="flex-column align-center justify-center p-20 text-center animate-reveal">
        <ShieldAlert size={64} color="var(--error)" className="mb-6 opacity-20" />
        <h2 className="text-xl mb-2 font-800">Acceso Denegado</h2>
        <p className="text-muted max-w-md">Este módulo es de uso exclusivo para administradores de sistema. Su intento de acceso ha sido registrado para auditoría.</p>
      </div>
    );
  }

  // Filter Logic
  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.actor.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.entity_type.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesOrg = !selectedOrgId || log.organization_id === selectedOrgId;
    const matchesCompany = !selectedCompanyId || log.company_id === selectedCompanyId;

    return matchesSearch && matchesOrg && matchesCompany;
  });

  return (
    <>
      <div className="admin-page-wrapper">
        <header className="flex-row justify-between align-center mb-10 animate-reveal">
          <div>
            <h1>Registro de Auditoría</h1>
            <p className="text-muted">Trazabilidad completa de operaciones del sistema.</p>
          </div>
        </header>

        {/* FILTROS DE DISCRIMINACIÓN */}
        <div className="glass-card mb-8 p-6 animate-reveal">
          <div className="flex-row align-center gap-6 flex-wrap">
            <div className="flex-row align-center gap-2 text-gold">
              <Filter size={18} />
              <span className="text-xs font-800 uppercase tracking-widest">Filtrar por:</span>
            </div>

            {currentUser?.role === 'superadmin' && (
              <div className="filter-group">
                <label className="label-xs text-muted mb-1 block uppercase font-800">Consultora</label>
                <div className="select-wrapper">
                  <Building size={14} className="select-icon" />
                  <select 
                    className="filter-select" 
                    value={selectedOrgId} 
                    onChange={(e) => setSelectedOrgId(e.target.value)}
                  >
                    <option value="">Todas las Consultoras</option>
                    {organizations.map(org => (
                      <option key={org.id} value={org.id}>{org.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="filter-group">
              <label className="label-xs text-muted mb-1 block uppercase font-800">Empresa Cliente</label>
              <div className="select-wrapper">
                <Building2 size={14} className="select-icon" />
                <select 
                  className="filter-select" 
                  value={selectedCompanyId} 
                  onChange={(e) => setSelectedCompanyId(e.target.value)}
                  disabled={currentUser?.role === 'superadmin' && !selectedOrgId}
                >
                  <option value="">Todas las Empresas</option>
                  {companies.map(comp => (
                    <option key={comp.id} value={comp.id}>{comp.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="filter-group flex-1" style={{ minWidth: '250px' }}>
              <label className="label-xs text-muted mb-1 block uppercase font-800">Búsqueda rápida</label>
              <div className="search-box">
                <Search size={16} className="search-icon" />
                <input 
                  type="text" 
                  placeholder="Usuario, entidad o detalle..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button className="clear-search" onClick={() => setSearchTerm('')}>
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="glass-card table-container animate-reveal stagger-1">
          <div className="table-header flex-row justify-between align-center mb-6">
            <div className="flex-row align-center gap-2">
              <History size={20} color="var(--gold-refined)" />
              <span className="font-800 text-gold text-sm tracking-wide uppercase">Historial Discriminado</span>
            </div>
            <div className="text-xs font-700 text-muted bg-slate-100 px-3 py-1 rounded-full">
              {filteredLogs.length} registros encontrados
            </div>
          </div>

          <div className="scroll-x">
            <table className="premium-table">
              <thead>
                <tr>
                  <th>FECHA Y HORA</th>
                  <th>ACTOR</th>
                  <th>ACCIÓN</th>
                  <th>MÓDULO</th>
                  <th>DETALLES OPERATIVOS</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="animate-reveal border-b border-slate-50 last:border-0 hover:bg-slate-50/50">
                    <td className="font-700 text-xs py-5 text-slate-500">
                      {new Date(log.created_at).toLocaleString('es-AR', { 
                        day: '2-digit', month: 'short', 
                        hour: '2-digit', minute: '2-digit', second: '2-digit',
                        hour12: true 
                      })}
                    </td>
                    <td>
                      <div className="flex-column">
                        <span className="font-800 text-slate-900">{log.actor}</span>
                        <span className="text-slate-400" style={{ fontSize: '0.65rem' }}>ID: {log.id.substring(0,8)}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`status-badge ${getActionColor(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td>
                      <span className="entity-tag">{log.entity_type}</span>
                    </td>
                    <td>
                      <p className="detail-text">{log.details}</p>
                      {(selectedOrgId === '' || selectedCompanyId === '') && (
                         <div className="flex-row gap-2 mt-2">
                           {log.organization_id && (
                             <span className="tag-micro">Org: {log.organization_id}</span>
                           )}
                         </div>
                      )}
                    </td>
                </tr>
                ))}
                {filteredLogs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-20 text-center text-muted">
                      <div className="flex-column align-center opacity-40">
                        <Search size={48} className="mb-4" />
                        <p className="font-700">No se encontraron resultados</p>
                        <p className="text-xs">Intenta ajustar los filtros o la búsqueda.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <style jsx>{`
        .filter-select {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          padding: 0.6rem 2.2rem 0.6rem 2.2rem;
          border-radius: 10px;
          font-size: 0.85rem;
          font-weight: 700;
          color: var(--navy-deep);
          min-width: 200px;
          appearance: none;
          cursor: pointer;
          transition: 0.2s;
        }
        .filter-select:hover { border-color: var(--gold-refined); }
        .filter-select:focus { outline: none; border-color: var(--gold-refined); box-shadow: 0 0 0 3px var(--gold-glow); }
        .filter-select:disabled { opacity: 0.5; cursor: not-allowed; background: #f1f5f9; }

        .select-wrapper { position: relative; display: flex; align-items: center; }
        .select-icon { position: absolute; left: 0.8rem; color: #94a3b8; pointer-events: none; }
        .select-wrapper::after {
          content: '▼';
          position: absolute;
          right: 0.8rem;
          font-size: 0.6rem;
          color: #94a3b8;
          pointer-events: none;
        }

        .label-xs { font-size: 0.65rem; font-weight: 800; letter-spacing: 0.05em; margin-bottom: 0.4rem; }

        .search-box { position: relative; }
        .search-icon { position: absolute; left: 1rem; top: 50%; transform: translateY(-50%); color: #94a3b8; }
        .clear-search { position: absolute; right: 0.8rem; top: 50%; transform: translateY(-50%); background: none; border: none; color: #94a3b8; cursor: pointer; }
        .search-box input {
          width: 100%;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          padding: 0.7rem 1rem 0.7rem 2.5rem;
          border-radius: 10px;
          font-size: 0.85rem;
          font-weight: 500;
        }
        .search-box input:focus { outline: none; border-color: var(--gold-refined); background: white; }

        .status-badge {
          padding: 0.35rem 0.75rem;
          border-radius: 8px;
          font-size: 0.65rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .badge-create { background: #dcfce7; color: #15803d; }
        .badge-update { background: #e0f2fe; color: #0369a1; }
        .badge-delete { background: #fee2e2; color: #b91c1c; }
        .badge-error { background: #fef3c7; color: #92400e; }
        .badge-neutral { background: #f1f5f9; color: #64748b; }

        .entity-tag {
          padding: 0.25rem 0.5rem;
          background: rgba(15, 23, 42, 0.05);
          color: #475569;
          border-radius: 6px;
          font-size: 0.75rem;
          font-weight: 700;
        }

        .detail-text { font-size: 0.85rem; color: #334155; line-height: 1.5; max-width: 450px; }
        
        .tag-micro {
          font-size: 0.6rem;
          font-weight: 800;
          background: #f1f5f9;
          color: #94a3b8;
          padding: 0.1rem 0.4rem;
          border-radius: 4px;
          text-transform: uppercase;
        }

        .loading-spinner { 
          width: 30px; height: 30px; border: 3px solid var(--gold-glow); 
          border-top-color: var(--gold-refined); border-radius: 50%; 
          animation: spin 1s linear infinite; 
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        
        .premium-table { width: 100%; border-collapse: collapse; }
        .premium-table th { text-align: left; padding: 1rem; font-size: 0.7rem; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 2px solid #f1f5f9; }
        .premium-table td { padding: 0.75rem 1rem; vertical-align: middle; }
      `}</style>
    </>
  );
}
