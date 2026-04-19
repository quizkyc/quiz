'use client';
import { useState, useEffect } from 'react';
import { db, User } from '@/lib/db';
import { Power, ShieldAlert, UserCheck, UserX, Settings, Image as ImageIcon, Building, Save } from 'lucide-react';

export default function SettingsPage() {
  const [isEnabled, setIsEnabled] = useState(true);
  const [users, setUsers] = useState<User[]>([]);
  const [authorizations, setAuthorizations] = useState<Record<string, boolean>>({});
  
  // Brand State
  const [companyName, setCompanyName] = useState('');
  const [companyLogo, setCompanyLogo] = useState('');

  const fetchData = async () => {
    const settings = await db.getSettings();
    setIsEnabled(settings.isEnabled);
    setCompanyName(settings.companyName || '');
    setCompanyLogo(settings.companyLogo || '');
    const allUsers = await db.getUsers();
    setUsers(allUsers.filter(u => u.role === 'user'));
    const auths = await db.getAuthorizations();
    setAuthorizations(auths);
  };

  useEffect(() => {
    fetchData();

    const handleStorageChange = () => fetchData();
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const toggleMasterSwitch = async () => {
    const newVal = !isEnabled;
    setIsEnabled(newVal);
    await db.saveSettings({ isEnabled: newVal, companyName, companyLogo });
  };

  const saveBrandSettings = async () => {
    await db.saveSettings({ isEnabled, companyName, companyLogo });
    alert('Configuración institucional guardada correctamente.');
  };

  const toggleUserAuth = async (userId: string) => {
    const currentStatus = authorizations[userId] || false;
    const newStatus = !currentStatus;
    const newAuths = { ...authorizations, [userId]: newStatus };
    setAuthorizations(newAuths);
    await db.setUserAuthorization(userId, newStatus);
  };

  return (
    <div className="animate-reveal">
      <div className="flex-row justify-between align-center mb-8">
        <h1>Configuración del Sistema</h1>
        <div className="premium-card control-mast-card" style={{ marginBottom: 0, padding: '1rem' }}>
          <div className="flex-row align-center gap-4">
            <div className={`status-indicator ${isEnabled ? 'on' : 'off'}`}></div>
            <div>
              <p className="text-muted" style={{ marginBottom: 0, fontSize: '0.7rem' }}>Sistema de Evaluación</p>
              <p style={{ fontWeight: 800, fontSize: '1rem', color: isEnabled ? '#10b981' : '#ef4444' }}>{isEnabled ? 'OPERANDO' : 'DETENIDO'}</p>
            </div>
            <button 
              className={`btn ${isEnabled ? 'btn-danger-soft' : 'btn-success-soft'}`}
              onClick={toggleMasterSwitch}
              style={{ padding: '0.5rem 1rem' }}
            >
              <Power size={18} /> {isEnabled ? 'Detener' : 'Activar'}
            </button>
          </div>
        </div>
      </div>

      <div className="settings-grid">
        <div className="flex-column gap-6">
          {/* Brand Identity Panel */}
          <section className="premium-card">
            <h3 className="mb-4 flex-row align-center gap-2">
              <Building size={20} className="text-secondary" /> Identidad Institucional
            </h3>
            <p className="text-muted mb-6">Esta información aparecerá automáticamente en los certificados de aprobación.</p>
            
            <div className="flex-row gap-8 align-start">
              <div className="logo-preview-box">
                {companyLogo ? (
                  <img src={companyLogo} alt="Logo Preview" />
                ) : (
                  <div className="placeholder-logo">
                    <ImageIcon size={32} />
                    <span>Sin Logo</span>
                  </div>
                )}
              </div>
              <div className="flex-grow flex-column gap-4">
                <div className="form-group">
                  <label className="label-sm">Nombre de la Empresa</label>
                  <input className="input" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Ej: Casa de Cambio S.A." />
                </div>
                <div className="form-group">
                  <label className="label-sm">URL del Logo (JPG/PNG)</label>
                  <input className="input" value={companyLogo} onChange={(e) => setCompanyLogo(e.target.value)} placeholder="https://tuempresa.com/logo.png" />
                </div>
                <button className="btn btn-secondary w-full" onClick={saveBrandSettings}>
                  <Save size={18} /> Guardar Identidad
                </button>
              </div>
            </div>
          </section>

          {/* User Authorizations Panel */}
          <section className="premium-card">
            <h3 className="mb-4 flex-row align-center gap-2">
              <ShieldAlert size={20} className="text-secondary" /> Control de Operadores
            </h3>
            <table className="premium-table">
              <thead>
                <tr>
                  <th>Operador</th>
                  <th>Autorización</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>
                       <div className="flex-column">
                          <span style={{ fontWeight: 700 }}>{user.fullName}</span>
                          <span className="text-muted" style={{ fontSize: '0.75rem' }}>@{user.username}</span>
                       </div>
                    </td>
                    <td>
                      <button 
                        className={`auth-toggle-btn ${authorizations[user.id] ? 'authorized' : 'denied'}`}
                        onClick={() => toggleUserAuth(user.id)}
                      >
                        {authorizations[user.id] ? (
                          <><UserCheck size={16} /> Habilitado</>
                        ) : (
                          <><UserX size={16} /> Bloqueado</>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>

        <aside className="flex-column gap-6">
          <div className="premium-card bg-navy-card text-white">
            <h4 style={{ color: 'var(--gold-refined)', marginBottom: '1rem' }}>Soporte de Marca</h4>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.6 }}> El logo subido será procesado para ajustarse al formato oficial del diploma. Se recomienda usar imágenes con fondo transparente (PNG) para un acabado perfecto.</p>
          </div>
          
          <div className="premium-card">
            <h4 className="mb-4">Estado del Servidor</h4>
            <div className="flex-column gap-2">
               <div className="status-item flex-row justify-between">
                  <span className="text-muted">Persistencia:</span>
                  <span className="text-success" style={{ fontWeight: 700 }}>Local + Sync</span>
               </div>
               <div className="status-item flex-row justify-between">
                  <span className="text-muted">Cloud Bridge:</span>
                  <span className="text-warning" style={{ fontWeight: 700 }}>Pendiente (Supabase)</span>
               </div>
            </div>
          </div>
        </aside>
      </div>

      <style jsx>{`
        .settings-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 2rem; }
        
        .logo-preview-box {
          width: 140px;
          height: 140px;
          background: #f1f5f9;
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          border: 2px dashed #e2e8f0;
        }
        .logo-preview-box img { max-width: 100%; max-height: 100%; object-fit: contain; }
        .placeholder-logo { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; color: #94a3b8; font-size: 0.75rem; }

        .label-sm { font-size: 0.75rem; font-weight: 800; color: #64748b; text-transform: uppercase; margin-bottom: 0.5rem; display: block; }
        
        .btn-danger-soft { background: #fee2e2; color: #ef4444; border: 1px solid #fecaca; }
        .btn-success-soft { background: #dcfce7; color: #10b981; border: 1px solid #bbf7d0; }

        .status-pill.pass { background: #dcfce7; color: #15803d; }
        .status-pill.fail { background: #fee2e2; color: #b91c1c; }

        .auth-toggle-btn {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.4rem 0.8rem;
          border-radius: 99px;
          border: none;
          font-weight: 700;
          font-size: 0.75rem;
          cursor: pointer;
          transition: 0.2s;
        }
        .auth-toggle-btn.authorized { background: var(--accent); color: white; }
        .auth-toggle-btn.denied { background: #f1f5f9; color: #94a3b8; }

        .status-indicator { width: 10px; height: 10px; border-radius: 50%; }
        .status-indicator.on { background: #10b981; box-shadow: 0 0 10px #10b981; }
        .status-indicator.off { background: #ef4444; }

        .status-item { font-size: 0.85rem; padding: 0.5rem 0; border-bottom: 1px solid #f1f5f9; }
      `}</style>
    </div>
  );
}
