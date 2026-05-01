'use client';
import { useState, useEffect } from 'react';
import { db, User, Branch } from '@/lib/db';
import { Power, ShieldAlert, UserCheck, UserX, Settings, Image as ImageIcon, Building, Save, ChevronDown } from 'lucide-react';

// Roles que NUNCA deben aparecer en el panel de control de operadores
const PROTECTED_ROLES: User['role'][] = ['superadmin', 'consultant'];

export default function SettingsPage() {
  const [isEnabled, setIsEnabled] = useState(true);
  const [users, setUsers] = useState<User[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [expandedBranches, setExpandedBranches] = useState<string[]>([]);
  const [authorizations, setAuthorizations] = useState<Record<string, boolean>>({});
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  
  // Brand State
  const [companyName, setCompanyName] = useState('');
  const [companyLogo, setCompanyLogo] = useState('');
  const [companySignature, setCompanySignature] = useState('');

  const fetchData = async () => {
    const me = db.getCurrentUser();
    setCurrentUserId(me?.id || null);

    const [settings, allUsers, allBranches, auths] = await Promise.all([
      db.getSettings(),
      db.getUsers(),
      db.getBranches(),
      db.getAuthorizations()
    ]);

    setIsEnabled(settings.isEnabled);
    setCompanyName(settings.companyName || '');
    setCompanyLogo(settings.companyLogo || '');
    setCompanySignature(settings.companySignature || '');

    // Excluir roles privilegiados y al propio usuario logueado del panel de control
    const manageable = allUsers.filter(
      u => !PROTECTED_ROLES.includes(u.role) && u.id !== me?.id
    );
    setUsers(manageable);
    setBranches(allBranches);
    setAuthorizations(auths);
    
    // Expand first branch by default
    if (allBranches.length > 0) {
      setExpandedBranches([allBranches[0].id]);
    }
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
    await db.saveSettings({ isEnabled: newVal, companyName, companyLogo, companySignature });
  };

  const saveBrandSettings = async () => {
    await db.saveSettings({ isEnabled, companyName, companyLogo, companySignature });
    alert('Configuración institucional guardada correctamente.');
  };

  const toggleUserAuth = async (userId: string) => {
    // Protección extra: no permitir modificar al propio usuario
    if (userId === currentUserId) return;
    const currentStatus = authorizations[userId] || false;
    const newStatus = !currentStatus;
    const newAuths = { ...authorizations, [userId]: newStatus };
    setAuthorizations(newAuths);
    await db.setUserAuthorization(userId, newStatus);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert('La imagen es demasiado pesada. Máximo 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setCompanyLogo(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1 * 1024 * 1024) {
      alert('La firma es demasiado pesada. Máximo 1MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setCompanySignature(base64);
    };
    reader.readAsDataURL(file);
  };

  const triggerUpload = (id: string = 'logo-upload-input') => {
    document.getElementById(id)?.click();
  };

  const toggleBranch = (branchId: string) => {
    setExpandedBranches(prev => 
      prev.includes(branchId) 
        ? prev.filter(id => id !== branchId)
        : [...prev, branchId]
    );
  };

  return (
    <div className="animate-reveal">
      <div className="flex-row justify-between align-center mb-12">
        <div>
          <h1>Configuración del Sistema</h1>
          <p className="text-muted">Control global y parámetros institucionales.</p>
        </div>
        <div className="glass-card status-card animate-reveal stagger-1">
          <div className="flex-row align-center gap-4">
            <div className={`status-indicator-premium ${isEnabled ? 'on' : 'off'}`}>
              <div className="status-ping" />
            </div>
            <div>
              <p className="status-label">Sistema de Evaluación</p>
              <p className={`status-text ${isEnabled ? 'on' : 'off'}`}>{isEnabled ? 'OPERANDO' : 'DETENIDO'}</p>
            </div>
            <button 
              className={`control-btn ${isEnabled ? 'off' : 'on'}`}
              onClick={toggleMasterSwitch}
            >
              <Power size={18} /> {isEnabled ? 'Detener' : 'Activar'}
            </button>
          </div>
        </div>
      </div>

      <div className="settings-grid">
        <div className="flex-column gap-6">
          {/* Brand Identity Panel */}
          <section className="glass-card stagger-2">
            <div className="card-header-premium">
              <div className="icon-box-gold">
                <Building size={20} />
              </div>
              <div>
                <h3>Identidad Institucional</h3>
                <p className="text-muted text-xs">Información para certificados y diplomas oficiales.</p>
              </div>
            </div>
            
            <div className="flex-row gap-8 align-start mt-6" style={{ flexWrap: 'wrap' }}>
              <div className="logo-preview-container">
                <input 
                  type="file" 
                  id="logo-upload-input" 
                  hidden 
                  accept="image/*" 
                  onChange={handleLogoUpload} 
                />
                <div className="logo-preview-box-premium clickable" onClick={() => triggerUpload('logo-upload-input')}>
                  {companyLogo ? (
                    <img src={companyLogo} alt="Logo Preview" />
                  ) : (
                    <div className="placeholder-logo-premium">
                      <ImageIcon size={32} />
                      <span>Subir Logo</span>
                    </div>
                  )}
                  <div className="upload-overlay">
                    <ImageIcon size={24} />
                    <span>Cambiar Logo</span>
                  </div>
                </div>
                <div className="logo-decor" />
              </div>

              <div className="logo-preview-container">
                <input 
                  type="file" 
                  id="sig-upload-input" 
                  hidden 
                  accept="image/png, image/jpeg" 
                  onChange={handleSignatureUpload} 
                />
                <div className="logo-preview-box-premium clickable" onClick={() => triggerUpload('sig-upload-input')} style={{ background: 'rgba(255,255,255,0.02)', border: '1px dashed var(--gold-refined)' }}>
                  {companySignature ? (
                    <img src={companySignature} alt="Firma Preview" style={{ filter: 'brightness(0) invert(1) opacity(0.8)' }} />
                  ) : (
                    <div className="placeholder-logo-premium">
                      <ImageIcon size={32} />
                      <span>Subir Firma (PNG)</span>
                    </div>
                  )}
                  <div className="upload-overlay">
                    <ImageIcon size={24} />
                    <span>Cambiar Firma</span>
                  </div>
                </div>
                <div className="logo-decor" style={{ top: '-4px', right: '-4px', bottom: 'auto', left: 'auto', width: '20px', height: '20px', borderRight: '1px solid var(--gold-refined)', borderTop: '1px solid var(--gold-refined)' }} />
              </div>
              <div className="flex-grow flex-column justify-center gap-5">
                <div className="form-group">
                  <label className="label-sm">Nombre de la Empresa</label>
                  <input className="input-premium" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Ej: Varlix Casa de Cambio" />
                </div>
                <div className="hint-text">
                  <p>Haz clic en el cuadro de imagen para seleccionar un archivo local (JPG, PNG).</p>
                </div>
                <button className="btn btn-secondary w-full shadow-gold" onClick={saveBrandSettings}>
                  <Save size={18} /> Guardar Cambios Institucionales
                </button>
              </div>
            </div>
          </section>

          {/* User Authorizations Panel - Grouped by Branch with Accordions */}
          <section className="glass-card stagger-3">
            <div className="card-header-premium mb-8">
              <div className="icon-box-navy">
                <ShieldAlert size={20} />
              </div>
              <div>
                <h3>Control de Operadores</h3>
                <p className="text-muted text-xs">Gestión segmentada por sucursal y permisos de acceso.</p>
              </div>
            </div>

            <div className="accordions-container">
              {branches.map((branch) => {
                const branchOperators = users.filter(u => u.branchId === branch.id);
                const isExpanded = expandedBranches.includes(branch.id);
                
                return (
                  <div key={branch.id} className={`branch-accordion-item ${isExpanded ? 'is-expanded' : ''}`}>
                    <button className="accordion-trigger" onClick={() => toggleBranch(branch.id)}>
                      <div className="flex-row align-center gap-3">
                        <div className="branch-dot" />
                        <span className="branch-name">{branch.name}</span>
                        <span className="count-badge">{branchOperators.length} Op.</span>
                      </div>
                      <ChevronDown size={20} className={`chevron-icon ${isExpanded ? 'rotate' : ''}`} />
                    </button>
                      <div className="accordion-content">
                        <div className="accordion-inner-padding">
                          {branchOperators.length > 0 ? (
                            <div className="table-wrapper-premium">
                              <table className="premium-table">
                                <thead>
                                  <tr>
                                    <th>Nombre y Usuario</th>
                                    <th style={{ textAlign: 'center' }}>Estado de Acceso</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {branchOperators.map((user) => (
                                    <tr key={user.id} className="operator-row-card">
                                      <td>
                                        <div className="flex-row align-center gap-4">
                                          <div className="avatar-placeholder">
                                            {user.fullName.charAt(0)}
                                          </div>
                                          <div className="flex-column">
                                            <span className="font-800" style={{ color: 'var(--navy-deep)', fontSize: '1rem' }}>{user.fullName}</span>
                                            <span className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 600 }}>@{user.username}</span>
                                          </div>
                                        </div>
                                      </td>
                                      <td>
                                        <div className="flex-row justify-center">
                                          <button 
                                            className={`auth-pill-btn ${authorizations[user.id] ? 'authorized' : 'denied'}`}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              toggleUserAuth(user.id);
                                            }}
                                          >
                                            {authorizations[user.id] ? (
                                              <><UserCheck size={16} /> Habilitado</>
                                            ) : (
                                              <><UserX size={16} /> Inhabilitado</>
                                            )}
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <div className="empty-operators-state">No hay operadores asignados a esta sucursal.</div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
  
                {/* Unassigned Operators */}
                {users.filter(u => !u.branchId).length > 0 && (
                  <div key="unassigned" className={`branch-accordion-item ${expandedBranches.includes('unassigned') ? 'is-expanded' : ''}`}>
                    <button className="accordion-trigger unassigned" onClick={() => toggleBranch('unassigned')}>
                      <div className="flex-row align-center gap-3">
                        <div className="branch-dot gray" />
                        <span className="branch-name">Sin Sucursal Asignada</span>
                        <span className="count-badge">{users.filter(u => !u.branchId).length} Op.</span>
                      </div>
                      <ChevronDown size={20} className={`chevron-icon ${expandedBranches.includes('unassigned') ? 'rotate' : ''}`} />
                    </button>
                    <div className="accordion-content">
                      <div className="accordion-inner-padding">
                        <div className="table-wrapper-premium">
                          <table className="premium-table">
                            <thead>
                              <tr>
                                <th>Nombre y Usuario</th>
                                <th style={{ textAlign: 'center' }}>Estado de Acceso</th>
                              </tr>
                            </thead>
                            <tbody>
                              {users.filter(u => !u.branchId).map((user) => (
                                <tr key={user.id} className="operator-row-card">
                                  <td>
                                    <div className="flex-row align-center gap-4">
                                      <div className="avatar-placeholder">
                                        {user.fullName.charAt(0)}
                                      </div>
                                      <div className="flex-column">
                                        <span className="font-800" style={{ color: 'var(--navy-deep)', fontSize: '1rem' }}>{user.fullName}</span>
                                        <span className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 600 }}>@{user.username}</span>
                                      </div>
                                    </div>
                                  </td>
                                  <td>
                                    <div className="flex-row justify-center">
                                      <button 
                                        className={`auth-pill-btn ${authorizations[user.id] ? 'authorized' : 'denied'}`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          toggleUserAuth(user.id);
                                        }}
                                      >
                                        {authorizations[user.id] ? (
                                          <><UserCheck size={16} /> Habilitado</>
                                        ) : (
                                          <><UserX size={16} /> Inhabilitado</>
                                        )}
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
            </div>
          </section>
        </div>

        <aside className="flex-column gap-6 stagger-4">
          <div className="glass-card premium-sidebar-card shadow-lg">
            <h4 className="sidebar-title">Soporte de Marca</h4>
            <p className="sidebar-text"> El logo subido será procesado para ajustarse al formato oficial del diploma. Se recomienda usar imágenes con fondo transparente (PNG) para un acabado profesional y sin bordes blancos.</p>
            <div className="decor-line" />
          </div>
          
          <div className="glass-card">
            <h4 className="sidebar-title mb-6">Estado de Infraestructura</h4>
            <div className="flex-column gap-4">
               <div className="status-row-premium">
                  <div className="flex-row align-center gap-2">
                    <span className="dot on" />
                    <span className="text-muted font-600">Persistencia</span>
                  </div>
                  <span className="status-value success">Local + Supabase</span>
               </div>
               <div className="status-row-premium">
                  <div className="flex-row align-center gap-2">
                    <span className="dot warning" />
                    <span className="text-muted font-600">Cloud Sync</span>
                  </div>
                  <span className="status-value warning">En espera</span>
               </div>
            </div>
          </div>
        </aside>
      </div>

      <style jsx global>{`
        .settings-grid { display: grid; grid-template-columns: 1fr 340px; gap: var(--space-lg); }
        
        .glass-card {
          background: var(--glass-bg);
          backdrop-filter: var(--glass-blur);
          -webkit-backdrop-filter: var(--glass-blur);
          border: 1px solid var(--glass-border);
          border-radius: var(--radius-xl);
          padding: var(--space-lg);
          box-shadow: var(--shadow-md);
          position: relative;
          overflow: hidden;
        }

        .card-header-premium { display: flex; align-items: center; gap: 1rem; }
        .icon-box-gold { width: 44px; height: 44px; background: var(--gold-glow); color: var(--gold-refined); border-radius: 12px; display: flex; align-items: center; justify-content: center; border: 1px solid rgba(197, 160, 46, 0.2); }
        .icon-box-navy { width: 44px; height: 44px; background: rgba(15, 23, 42, 0.05); color: var(--navy-deep); border-radius: 12px; display: flex; align-items: center; justify-content: center; }
        
        .logo-preview-container { position: relative; padding: 10px; }
        .logo-preview-box-premium {
          width: 160px;
          height: 160px;
          background: rgba(255,255,255,0.5);
          backdrop-filter: blur(4px);
          border-radius: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          border: 2px dashed #cbd5e1;
          position: relative;
          z-index: 2;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .logo-preview-box-premium.clickable { cursor: pointer; }
        .logo-preview-box-premium.clickable:hover { border-color: var(--gold-refined); border-style: solid; box-shadow: 0 10px 25px rgba(197, 160, 46, 0.15); transform: translateY(-4px); }
        .logo-preview-box-premium.clickable:hover .upload-overlay { opacity: 1; }

        .upload-overlay {
          position: absolute; inset: 0; background: rgba(2, 6, 23, 0.6); 
          backdrop-filter: blur(4px); display: flex; flex-direction: column; 
          align-items: center; justify-content: center; color: white; gap: 0.5rem; 
          opacity: 0; transition: 0.3s; pointer-events: none; z-index: 3;
        }
        .upload-overlay span { font-size: 0.7rem; font-weight: 900; text-transform: uppercase; letter-spacing: 0.1em; }

        .logo-preview-box-premium img { max-width: 85%; max-height: 85%; object-fit: contain; }
        .placeholder-logo-premium { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; color: #94a3b8; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; }
        .logo-decor { position: absolute; bottom: -10px; right: -10px; width: 80px; height: 80px; background: var(--gold-glow); filter: blur(30px); z-index: 0; border-radius: 50%; opacity: 0.6; }

        .hint-text { padding: 1rem 1.25rem; background: rgba(2, 6, 23, 0.03); border-radius: 12px; border-left: 4px solid var(--gold-refined); margin: 0.5rem 0; }
        .hint-text p { font-size: 0.8rem; line-height: 1.5; color: #64748b; font-weight: 600; margin: 0; }

        .label-sm { font-size: 0.75rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.5rem; display: block; }
        
        .input-premium {
          width: 100%;
          padding: 0.875rem 1.25rem;
          background: rgba(255, 255, 255, 0.8);
          border: 1px solid #e2e8f0;
          border-radius: var(--radius-md);
          font-family: inherit;
          font-size: 0.95rem;
          transition: 0.2s;
        }
        .input-premium:focus {
          outline: none;
          border-color: var(--gold-refined);
          box-shadow: 0 0 0 4px rgba(197, 160, 46, 0.15);
        }

        /* Status & Master Switch */
        .status-card { padding: 0.75rem 1.25rem; }
        .status-indicator-premium { width: 12px; height: 12px; border-radius: 50%; position: relative; }
        .status-indicator-premium.on { background: #10b981; }
        .status-indicator-premium.off { background: #ef4444; }
        .status-ping { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border-radius: 50%; background: inherit; animation: ping 2s infinite; opacity: 0.5; }
        @keyframes ping { 0% { transform: scale(1); opacity: 0.5; } 100% { transform: scale(2.5); opacity: 0; } }
        
        .status-label { font-size: 0.65rem; color: #94a3b8; font-weight: 800; text-transform: uppercase; margin-bottom: 0; line-height: 1; }
        .status-text { font-size: 0.95rem; font-weight: 900; margin-bottom: 0; letter-spacing: 0.05em; }
        .status-text.on { color: #10b981; }
        .status-text.off { color: #ef4444; }

        .control-btn { 
          padding: 0.5rem 1rem; border-radius: 10px; border: 1px solid transparent; 
          font-weight: 800; font-size: 0.85rem; display: flex; align-items: center; gap: 0.5rem;
          cursor: pointer; transition: 0.3s;
        }
        .control-btn.on { background: #dcfce7; color: #15803d; border-color: #bbf7d0; }
        .control-btn.off { background: #fee2e2; color: #b91c1c; border-color: #fecaca; }

        /* Accordion System */
        .accordions-container { display: flex; flex-direction: column; gap: 1.25rem; }
        .branch-accordion-item { 
          background: var(--glass-bg); 
          backdrop-filter: var(--glass-blur);
          -webkit-backdrop-filter: var(--glass-blur);
          border: 1px solid var(--glass-border); 
          border-radius: var(--radius-xl); 
          overflow: hidden; 
          transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .branch-accordion-item:hover { border-color: rgba(197, 160, 46, 0.3); transform: translateY(-2px); box-shadow: var(--shadow-md); }
        .branch-accordion-item.is-expanded { background: rgba(255, 255, 255, 0.8) !important; border-color: var(--gold-refined) !important; box-shadow: var(--shadow-lg); }
        
        .accordion-trigger { 
          width: 100%; display: flex; align-items: center; justify-content: space-between; 
          padding: 1.5rem 2rem !important; background: none; border: none; cursor: pointer;
          transition: 0.2s;
        }
        .accordion-trigger:hover { background: rgba(255,255,255,0.4); }
        
        .branch-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--gold-refined); box-shadow: 0 0 10px var(--gold-glow); }
        .branch-dot.gray { background: #94a3b8; box-shadow: none; }
        .branch-name { font-weight: 800; font-size: 1.1rem; color: var(--navy-deep); letter-spacing: -0.01em; }
        .count-badge { padding: 0.35rem 0.8rem; background: var(--navy-base) !important; color: var(--gold-refined) !important; border-radius: 8px; font-size: 0.7rem; font-weight: 900; text-transform: uppercase; }
        .chevron-icon { color: #94a3b8; transition: 0.4s cubic-bezier(0.4, 0, 0.2, 1); }
        .chevron-icon.rotate { transform: rotate(180deg); color: var(--gold-refined) !important; }

        .accordion-content { max-height: 0; overflow: hidden; transition: max-height 0.6s cubic-bezier(0.4, 0, 0.2, 1); }
        .is-expanded .accordion-content { max-height: 3000px !important; }
        .accordion-inner-padding { padding: 0 2rem 2rem 2rem !important; }

        .empty-operators-state { padding: 3rem; text-align: center; color: #94a3b8; font-size: 1rem; font-weight: 600; background: rgba(0,0,0,0.02); border-radius: var(--radius-xl); border: 1px dashed #e2e8f0; }

        /* Internal Glass Elements (Table Rows as Cards) */
        .table-wrapper-premium { 
          border: none; 
          background: transparent; 
          border-radius: 0; 
          overflow: visible; 
          margin-top: 1.5rem;
        }
        
        .premium-table { width: 100% !important; border-collapse: separate !important; border-spacing: 0 1.25rem !important; }
        .premium-table thead tr th { 
          background: transparent; 
          color: var(--navy-deep) !important; 
          font-weight: 900 !important; 
          font-size: 0.8rem !important; 
          text-transform: uppercase; 
          letter-spacing: 0.2em !important;
          padding: 0 2rem 0.5rem 2rem !important;
          border: none !important;
          opacity: 0.5 !important;
        }

        .premium-table tbody tr {
          background: rgba(255, 255, 255, 0.5) !important;
          backdrop-filter: blur(16px) !important;
          -webkit-backdrop-filter: blur(16px) !important;
          transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1) !important;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03) !important;
        }
        
        .premium-table tbody tr:hover {
          transform: translateY(-3px) scale(1.01) !important;
          background: rgba(255, 255, 255, 0.8) !important;
          box-shadow: 0 20px 40px -10px rgba(15, 23, 42, 0.15) !important;
        }

        .premium-table td { 
          padding: 1.5rem 2rem !important; 
          border-top: 1px solid rgba(255,255,255,0.7) !important; 
          border-bottom: 1px solid rgba(255,255,255,0.7) !important; 
        }
        .premium-table td:first-child { 
          border-left: 1px solid rgba(255,255,255,0.7) !important; 
          border-top-left-radius: 24px !important; 
          border-bottom-left-radius: 24px !important; 
        }
        .premium-table td:last-child { 
          border-right: 1px solid rgba(255,255,255,0.7) !important; 
          border-top-right-radius: 24px !important; 
          border-bottom-right-radius: 24px !important; 
        }

        .auth-pill-btn {
          display: flex !important; align-items: center !important; gap: 0.75rem !important;
          padding: 0.8rem 1.8rem !important; border-radius: 99px !important; border: 1px solid transparent !important;
          font-weight: 800 !important; font-size: 0.8rem !important; cursor: pointer !important; transition: all 0.4s !important;
          text-transform: uppercase !important; letter-spacing: 0.1em !important;
          backdrop-filter: blur(8px) !important;
          -webkit-backdrop-filter: blur(8px) !important;
        }
        .auth-pill-btn.authorized { 
          background: rgba(16, 185, 129, 0.15) !important; 
          color: #059669 !important; 
          border-color: rgba(16, 185, 129, 0.3) !important;
          box-shadow: 0 4px 15px rgba(16, 185, 129, 0.1) !important;
        }
        .auth-pill-btn.authorized:hover {
          background: #10b981 !important;
          color: white !important;
          box-shadow: 0 10px 25px rgba(16, 185, 129, 0.3) !important;
          transform: scale(1.05) !important;
        }
        .auth-pill-btn.denied { 
          background: rgba(241, 245, 249, 0.7) !important; 
          color: #475569 !important; 
          border-color: rgba(226, 232, 240, 0.8) !important;
        }
        .auth-pill-btn.denied:hover {
          background: #64748b !important;
          color: white !important;
          transform: scale(1.05) !important;
        }

        .avatar-placeholder { 
          width: 48px !important; height: 48px !important; 
          background: var(--navy-deep) !important; 
          color: var(--gold-refined) !important; 
          border-radius: 16px !important; 
          display: flex !important; align-items: center !important; justify-content: center !important; 
          font-weight: 900 !important; font-size: 1.3rem !important;
          box-shadow: 0 6px 15px rgba(15, 23, 42, 0.2) !important;
          border: 2px solid rgba(197, 160, 46, 0.2) !important;
          transition: all 0.4s !important;
        }
        tr:hover .avatar-placeholder { transform: rotate(-8deg) scale(1.15) !important; border-color: var(--gold-refined) !important; box-shadow: 0 0 20px var(--gold-glow) !important; }

        .premium-sidebar-card { background: var(--navy-deep) !important; color: white; border: none; }
        .sidebar-title { color: var(--gold-refined) !important; font-size: 0.9rem !important; font-weight: 800 !important; text-transform: uppercase; margin-bottom: 1rem; letter-spacing: 0.05em; }
        .sidebar-text { font-size: 0.85rem !important; line-height: 1.6; color: rgba(255,255,255,0.7); }
        .decor-line { width: 40px; height: 4px; background: var(--gold-refined); border-radius: 99px; margin-top: 1.5rem; }

        .status-row-premium { display: flex; justify-content: space-between; align-items: center; padding: 0.75rem 0; border-bottom: 1px solid rgba(0,0,0,0.05); }
        .status-row-premium:last-child { border-bottom: none; }
        .dot { width: 8px; height: 8px; border-radius: 50%; }
        .dot.on { background: #10b981; box-shadow: 0 0 8px rgba(16, 185, 129, 0.5); }
        .dot.warning { background: #f59e0b; }
        .status-value { font-size: 0.85rem; font-weight: 800 !important; }
        .status-value.success { color: #10b981; }
        .status-value.warning { color: #f59e0b; }

        .mb-12 { margin-bottom: 3rem; }
        .mb-8 { margin-bottom: 2rem; }
        .mt-6 { margin-top: 1.5rem; }
        .gap-5 { gap: 1.25rem; }
        .shadow-gold { box-shadow: 0 10px 15px -3px rgba(197, 160, 46, 0.2); }

        @media (max-width: 768px) {
          .animate-reveal { padding: 1rem; }
          .flex-row.justify-between.align-center.mb-12 { flex-direction: column; align-items: flex-start; gap: 1rem; }
          .settings-grid { grid-template-columns: 1fr; }
          .flex-row.gap-8.align-start { flex-direction: column; align-items: center; gap: 1.5rem; }
          .logo-preview-box-premium { width: 120px; height: 120px; }
          .accordion-trigger { flex-direction: column; align-items: flex-start; padding: 1rem !important; gap: 1rem; }
          .accordion-inner-padding { padding: 0 1rem 1rem 1rem !important; }
          .premium-table td { padding: 1rem !important; }
          .operator-row-card td > .flex-row { flex-direction: column; align-items: flex-start; gap: 0.5rem; }
          .auth-pill-btn { font-size: 0.7rem !important; padding: 0.6rem 1.2rem !important; }
          .status-card { align-self: stretch; }
          .table-wrapper-premium { overflow-x: auto; -webkit-overflow-scrolling: touch; }
        }
      `}</style>
    </div>
  );
}
