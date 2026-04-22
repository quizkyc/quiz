'use client';
import { useState, useEffect } from 'react';
import { db, AuditLog } from '@/lib/db';
import { Activity, Search, ShieldAlert, History } from 'lucide-react';

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchLogs = async () => {
      const data = await db.getAuditLogs();
      setLogs(data);
      setLoading(false);
    };
    fetchLogs();
  }, []);

  const getActionColor = (action: string) => {
    switch (action.toUpperCase()) {
      case 'CREAR': return 'badge-create';
      case 'ACTUALIZAR': return 'badge-update';
      case 'ELIMINAR': return 'badge-delete';
      default: return 'badge-neutral';
    }
  };

  const filteredLogs = logs.filter(log => 
    log.actor.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.entity_type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="admin-page-wrapper">
      <header className="flex-row justify-between align-center mb-10 animate-reveal">
        <div>
          <h1>Registro de Auditoría</h1>
          <p className="text-muted">Historial inmutable de acciones operativas en el sistema.</p>
        </div>
      </header>

      <div className="glass-card table-container animate-reveal stagger-1">
        <div className="table-header flex-row justify-between align-center mb-6">
          <div className="flex-row align-center gap-2">
            <History size={20} color="var(--gold-refined)" />
            <span className="font-800 text-gold text-sm tracking-wide uppercase">Actividad Reciente</span>
          </div>
          <div className="search-box">
            <Search size={16} className="text-muted mr-2" />
            <input 
              type="text" 
              placeholder="Buscar por usuario o detalle..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="text-center p-10 text-muted">Cargando registros...</div>
        ) : (
          <div className="table-responsive">
            <table className="premium-table">
              <thead>
                <tr>
                  <th>Fecha y Hora</th>
                  <th>Actor (Usuario)</th>
                  <th>Acción</th>
                  <th>Módulo</th>
                  <th>Detalles Operativos</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.length > 0 ? (
                  filteredLogs.map((log) => (
                    <tr key={log.id} className="animate-reveal">
                      <td className="text-xs text-muted-premium whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString('es-UY', {
                          year: 'numeric', month: 'short', day: 'numeric',
                          hour: '2-digit', minute: '2-digit', second: '2-digit'
                        })}
                      </td>
                      <td className="font-700 text-white">{log.actor}</td>
                      <td>
                        <span className={`status-badge ${getActionColor(log.action)}`}>
                          {log.action}
                        </span>
                      </td>
                      <td>
                        <span className="module-badge">
                          {log.entity_type}
                        </span>
                      </td>
                      <td className="text-sm font-400" style={{ color: 'rgba(255, 255, 255, 0.8)' }}>
                        {log.details}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="text-center p-8 text-muted">No se encontraron registros que coincidan con la búsqueda.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <style jsx>{`
        .admin-page-wrapper { min-height: 100vh; background: var(--navy-deep); color: white; padding-bottom: 2rem; }
        .text-muted { color: rgba(255, 255, 255, 0.4); font-size: 0.85rem; }
        .text-muted-premium { color: rgba(255, 255, 255, 0.5); font-weight: 500; font-family: monospace; }
        .text-gold { color: var(--gold-refined); }
        .mb-10 { margin-bottom: 2.5rem; }
        .mb-6 { margin-bottom: 1.5rem; }
        .p-10 { padding: 2.5rem; }
        .p-8 { padding: 2rem; }
        .mr-2 { margin-right: 0.5rem; }
        .whitespace-nowrap { white-space: nowrap; }
        .tracking-wide { letter-spacing: 0.05em; }

        .glass-card { background: rgba(255, 255, 255, 0.03); backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 20px; padding: 2rem; }
        
        .search-box { display: flex; align-items: center; background: rgba(0, 0, 0, 0.2); border: 1px solid rgba(255, 255, 255, 0.1); padding: 0.6rem 1rem; border-radius: 12px; width: 300px; transition: 0.3s; }
        .search-box:focus-within { border-color: var(--secondary); box-shadow: 0 0 0 3px rgba(212, 175, 55, 0.15); }
        .search-box input { background: transparent; border: none; color: white; outline: none; width: 100%; font-size: 0.85rem; }
        .search-box input::placeholder { color: rgba(255, 255, 255, 0.3); }

        .table-responsive { overflow-x: auto; }
        .premium-table { width: 100%; border-collapse: collapse; text-align: left; }
        .premium-table th { padding: 1rem; border-bottom: 1px solid rgba(255, 255, 255, 0.1); color: rgba(255, 255, 255, 0.3); font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 800; }
        .premium-table td { padding: 1.25rem 1rem; border-bottom: 1px solid rgba(255, 255, 255, 0.03); vertical-align: middle; }
        .premium-table tbody tr:hover { background: rgba(255, 255, 255, 0.02); }

        .status-badge { padding: 0.35rem 0.75rem; border-radius: 6px; font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; display: inline-block; border: 1px solid transparent; }
        .badge-create { background: rgba(16, 185, 129, 0.1); color: #34d399; border-color: rgba(16, 185, 129, 0.2); } /* Emerald */
        .badge-update { background: rgba(59, 130, 246, 0.1); color: #60a5fa; border-color: rgba(59, 130, 246, 0.2); } /* Blue */
        .badge-delete { background: rgba(239, 68, 68, 0.1); color: #f87171; border-color: rgba(239, 68, 68, 0.2); } /* Red */
        .badge-neutral { background: rgba(156, 163, 175, 0.1); color: #9ca3af; border-color: rgba(156, 163, 175, 0.2); }

        .module-badge { padding: 0.25rem 0.6rem; border-radius: 4px; background: rgba(255, 255, 255, 0.05); color: #cbd5e1; font-size: 0.75rem; font-weight: 600; border: 1px solid rgba(255, 255, 255, 0.1); }

        @media (max-width: 768px) {
          .admin-page-wrapper { padding: 0.5rem; overflow: hidden; width: 100%; }
          header.flex-row { flex-direction: column; align-items: flex-start; gap: 1rem; }
          .table-header { flex-direction: column; align-items: stretch; gap: 1rem; width: 100%; }
          .search-box { width: 100%; max-width: 100%; }
          .glass-card { padding: 1rem; width: 100%; max-width: 100vw; overflow: hidden; }
          .table-responsive { width: 100%; overflow-x: auto; display: block; -webkit-overflow-scrolling: touch; }
        }
      `}</style>
    </div>
  );
}
