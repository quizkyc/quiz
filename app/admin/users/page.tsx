'use client';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { db, User, Branch, Company } from '@/lib/db';
import { Plus, Edit2, Trash2, X, Search, Building2, ArrowLeft } from 'lucide-react';

export default function UsersPage() {
  const searchParams = useSearchParams();
  const companyFilterId = searchParams.get('company') || '';

  const [users, setUsers] = useState<User[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [currentUser] = useState(() => db.getCurrentUser());
  const [formData, setFormData] = useState({ 
    username: '', 
    password: '', 
    fullName: '', 
    role: 'user', 
    branchId: '',
    companyId: companyFilterId  // pre-fijado desde la URL
  });

  const fetchData = async () => {
    const [usersData, branchesData, companiesData] = await Promise.all([
      db.getUsers(),
      db.getBranches(),
      db.getCompanies()
    ]);
    setUsers(usersData);
    setBranches(branchesData);
    setCompanies(companiesData);
  };

  useEffect(() => {
    fetchData();

    const handleStorageChange = () => fetchData();
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentUser = db.getCurrentUser();
    const newUser: User = {
      id: editingUser ? editingUser.id : '',
      username: formData.username,
      password: formData.password,
      fullName: formData.fullName,
      role: formData.role as User['role'],
      branchId: formData.branchId || undefined,
      organizationId: editingUser?.organizationId || currentUser?.organizationId,
      companyId: formData.companyId || editingUser?.companyId || currentUser?.companyId,
    };
    await db.saveUser(newUser);
    await fetchData();
    closeModal();
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    setFormData({ 
      username: user.username, 
      password: user.password || '', 
      fullName: user.fullName, 
      role: user.role,
      branchId: user.branchId || '',
      companyId: user.companyId || ''
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Estás seguro de eliminar este usuario?')) {
      await db.deleteUser(id);
      await fetchData();
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingUser(null);
    // Al abrir un nuevo usuario, pre-fijar empresa si viene de la URL
    setFormData({ username: '', password: '', fullName: '', role: 'user', branchId: '', companyId: companyFilterId });
  };

  // Abrir modal de nuevo usuario con empresa pre-fijada
  const openNewUser = () => {
    setEditingUser(null);
    setFormData({ username: '', password: '', fullName: '', role: 'user', branchId: '', companyId: companyFilterId });
    setIsModalOpen(true);
  };

  const getCompanyName = (id?: string) => {
    if (!id) return '—';
    return companies.find(c => c.id === id)?.name || 'Empresa eliminada';
  };

  const getBranchName = (id?: string) => {
    if (!id) return 'N/A';
    return branches.find(b => b.id === id)?.name || 'Sucursal eliminada';
  };

  // Filtrar usuarios: si hay companyFilterId, solo mostrar los de esa empresa (excluir al consultor logueado)
  const displayedUsers = users.filter(u => {
    if (u.id === currentUser?.id) return false; // nunca muestra al consultor en la lista
    if (companyFilterId) return u.companyId === companyFilterId;
    return true;
  });

  const filteredUsers = displayedUsers.filter(user => 
    user.fullName.toLowerCase().includes(searchQuery.toLowerCase()) || 
    user.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Nombre de la empresa filtrada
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
              <h1>Usuarios de <span style={{ color: 'var(--gold-refined)' }}>{filteredCompanyName}</span></h1>
              <p className="text-muted">Colaboradores asignados a esta empresa.</p>
            </>
          ) : (
            <>
              <h1>Gestión de Usuarios</h1>
              <p className="text-muted">Administración central de colaboradores y permisos.</p>
            </>
          )}
        </div>
        <button className="btn btn-secondary shadow-gold" onClick={openNewUser}>
          <Plus size={18} /> Nuevo Usuario
        </button>
      </header>

      <div className="glass-card table-container animate-reveal stagger-1">
        <div className="table-header mb-6 flex-row justify-end">
          <div className="search-box">
            <Search size={16} className="text-muted mr-2" />
            <input 
              type="text" 
              placeholder="Buscar por usuario o nombre..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
        <div className="table-responsive">
          <table className="glass-table">
            <thead>
              <tr>
                <th>Nombre Completo</th>
                <th>Usuario</th>
                {!companyFilterId && <th>Empresa</th>}
                <th>Sucursal</th>
                <th>Rol</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length > 0 ? (
                filteredUsers.map((user, idx) => (
                <tr key={user.id} className={`animate-reveal stagger-${(idx % 3) + 1}`}>
                  <td className="font-800" style={{ color: 'white' }}>{user.fullName}</td>
                  <td className="text-muted">{user.username}</td>
                  {!companyFilterId && (
                    <td>
                      <div className="flex-row align-center gap-2">
                        <Building2 size={13} style={{ color: 'rgba(197,160,46,0.6)', flexShrink: 0 }} />
                        <span className="text-muted">{getCompanyName(user.companyId)}</span>
                      </div>
                    </td>
                  )}
                  <td>
                    <div className="flex-row align-center gap-2">
                       <span className="branch-dot"></span>
                       <span className="text-muted">{getBranchName(user.branchId)}</span>
                    </div>
                  </td>
                  <td>
                    <span className={`badge-premium ${user.role}`}>
                    {user.role === 'admin' ? 'Enc. Cumplimiento' : user.role === 'supervisor' ? 'Supervisor' : user.role === 'consultant' ? 'Consultor' : 'Operador'}
                  </span>
                  </td>
                  <td className="actions text-end" style={{ paddingRight: '1rem' }}>
                    <div className="flex-row justify-end gap-2">
                      <button className="action-btn-glass edit" onClick={() => handleEdit(user)} title="Editar"><Edit2 size={16} /></button>
                      <button className="action-btn-glass delete" onClick={() => handleDelete(user.id)} title="Eliminar"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))) : (
                <tr>
                  <td colSpan={6} className="text-center p-8 text-muted">No se encontraron usuarios que coincidan con la búsqueda.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="glass-modal-premium animate-reveal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>{editingUser ? 'Editar Perfil' : 'Alta de Usuario'}</h2>
                <p className="text-muted text-xs">Define los permisos y asignación del colaborador.</p>
              </div>
              <button className="icon-btn-close" onClick={closeModal}><X size={24} /></button>
            </div>
            <form onSubmit={handleSave} className="modal-body">
              <div className="form-grid">
                <div className="form-group span-2">
                  <label>Nombre Completo</label>
                  <input 
                    className="premium-input-glass" 
                    value={formData.fullName} 
                    onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                    required 
                    placeholder="Ej: Claudio Giusto"
                  />
                </div>
                <div className="form-group">
                  <label>Usuario</label>
                  <input 
                    className="premium-input-glass" 
                    value={formData.username} 
                    onChange={(e) => setFormData({...formData, username: e.target.value})}
                    required 
                    placeholder="cgiusto"
                  />
                </div>
                <div className="form-group">
                  <label>Contraseña</label>
                  <input 
                    type="password"
                    className="premium-input-glass" 
                    value={formData.password} 
                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                    required 
                    placeholder="••••••••"
                  />
                </div>
                <div className="form-group">
                  <label>Rol</label>
                  <select 
                    className="premium-input-glass" 
                    value={formData.role} 
                    onChange={(e) => setFormData({...formData, role: e.target.value})}
                  >
                    <option value="user">Operador / Cajero</option>
                    <option value="supervisor">Supervisor</option>
                    {(currentUser?.role === 'consultant' || currentUser?.role === 'superadmin') && (
                      <option value="admin">Encargado de Cumplimiento</option>
                    )}
                  </select>
                </div>

                {/* Empresa: oculto si ya viene fijada por URL; visible y requerido si es consultor sin filtro */}
                {(currentUser?.role === 'consultant' || currentUser?.role === 'superadmin') && (
                  <div className="form-group">
                    <label>Empresa</label>
                    {companyFilterId ? (
                      // Empresa ya definida por contexto — solo mostrar badge
                      <div className="company-badge-locked">
                        <Building2 size={14} />
                        {filteredCompanyName}
                        <span style={{ marginLeft: 'auto', fontSize: '0.7rem', opacity: 0.5 }}>Pre-asignada</span>
                      </div>
                    ) : (
                      <select 
                        className="premium-input-glass" 
                        value={formData.companyId} 
                        onChange={(e) => setFormData({...formData, companyId: e.target.value})}
                        required={formData.role === 'admin'}
                      >
                        <option value="">— Seleccionar empresa —</option>
                        {companies.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    )}
                  </div>
                )}
                <div className="form-group">
                  <label>Sucursal <span style={{ color: 'rgba(255,255,255,0.3)', fontWeight: 400 }}>(opcional)</span></label>
                  <select 
                    className="premium-input-glass" 
                    value={formData.branchId} 
                    onChange={(e) => setFormData({...formData, branchId: e.target.value})}
                  >
                    <option value="">Sin sucursal asignada</option>
                    {branches.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer-actions">
                <button type="button" className="btn-glass" onClick={closeModal}>Cancelar</button>
                <button type="submit" className="btn-gold-action">
                  {editingUser ? 'Actualizar Cambios' : 'Crear Usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style jsx>{`
        .admin-page-wrapper {
          min-height: 100vh;
          background: var(--navy-deep);
          color: white;
        }

        .text-muted { color: rgba(255, 255, 255, 0.4); font-size: 0.85rem; }
        .mb-10 { margin-bottom: 2.5rem; }
        .mb-6 { margin-bottom: 1.5rem; }
        .p-8 { padding: 2rem; }
        .mr-2 { margin-right: 0.5rem; }

        .glass-card {
          background: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 20px;
          padding: 1.5rem;
        }

        .search-box { display: flex; align-items: center; background: rgba(0, 0, 0, 0.2); border: 1px solid rgba(255, 255, 255, 0.1); padding: 0.6rem 1rem; border-radius: 12px; width: 320px; transition: 0.3s; }
        .search-box:focus-within { border-color: var(--secondary); box-shadow: 0 0 0 3px rgba(212, 175, 55, 0.15); }
        .search-box input { background: transparent; border: none; color: white; outline: none; width: 100%; font-size: 0.85rem; }
        .search-box input::placeholder { color: rgba(255, 255, 255, 0.3); }

        .glass-table { width: 100%; border-collapse: collapse; }
        .glass-table th { text-align: left; padding: 1.25rem 1.5rem; font-size: 0.75rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: rgba(255, 255, 255, 0.3); border-bottom: 1px solid rgba(255, 255, 255, 0.05); }
        .glass-table td { padding: 1.25rem 1.5rem; border-bottom: 1px solid rgba(255, 255, 255, 0.02); font-size: 0.9rem; }
        .glass-table tr:hover { background: rgba(255, 255, 255, 0.02); }

        .branch-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--gold-refined); opacity: 0.5; }

        .badge-premium { padding: 0.35rem 0.75rem; border-radius: 8px; font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.02em; }
        .badge-premium.admin { background: rgba(16, 185, 129, 0.1); color: var(--accent); }
        .badge-premium.supervisor { background: rgba(197, 160, 46, 0.1); color: var(--gold-refined); }
        .badge-premium.user { background: rgba(255, 255, 255, 0.05); color: rgba(255, 255, 255, 0.5); }

        .action-btn-glass { width: 34px; height: 34px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.05); background: rgba(255, 255, 255, 0.03); color: rgba(255, 255, 255, 0.3); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.3s; }
        .action-btn-glass:hover { transform: translateY(-2px); border-color: rgba(255, 255, 255, 0.1); color: white; }
        .action-btn-glass.delete:hover { background: rgba(239, 68, 68, 0.1); color: #ef4444; border-color: rgba(239, 68, 68, 0.2); }

        .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(2, 6, 23, 0.85); backdrop-filter: blur(12px); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 1.5rem; }
        .glass-modal-premium { background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 24px; width: 100%; max-width: 550px; box-shadow: 0 40px 100px rgba(0, 0, 0, 0.4); overflow: hidden; }
        
        .modal-header { padding: 2rem 2.5rem; border-bottom: 1px solid rgba(255, 255, 255, 0.05); display: flex; justify-content: space-between; align-items: center; background: rgba(255, 255, 255, 0.02); }
        .modal-header h2 { margin: 0; font-size: 1.5rem; letter-spacing: -0.02em; color: white; }
        
        .icon-btn-close { background: none; border: none; color: rgba(255, 255, 255, 0.2); cursor: pointer; transition: 0.2s; padding: 0.5rem; border-radius: 50%; }
        .icon-btn-close:hover { background: rgba(255, 255, 255, 0.05); color: white; }

        .modal-body { padding: 2.5rem; }
        .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }
        .form-group.span-2 { grid-column: span 2; }
        .form-group label { display: block; font-size: 0.75rem; font-weight: 800; color: rgba(255, 255, 255, 0.3); margin-bottom: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; }

        .premium-input-glass { width: 100%; padding: 1rem 1.25rem; background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 12px; color: white; font-family: inherit; font-size: 0.95rem; transition: 0.3s; appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 1rem center; }
        .premium-input-glass option { background-color: var(--navy-deep); color: white; }
        .premium-input-glass:focus { outline: none; border-color: var(--gold-refined); background: rgba(255, 255, 255, 0.06); box-shadow: 0 0 0 4px rgba(197, 160, 46, 0.1); }

        .modal-footer-actions { display: flex; gap: 1rem; margin-top: 2.5rem; }
        .btn-glass { flex: 1; padding: 1rem; border-radius: 12px; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); color: white; font-weight: 700; cursor: pointer; transition: 0.3s; }
        .btn-glass:hover { background: rgba(255, 255, 255, 0.1); }
        
        .btn-gold-action { flex: 1.5; padding: 1rem; border-radius: 12px; background: linear-gradient(135deg, var(--gold-refined) 0%, #eab308 100%); border: none; color: var(--navy-deep); font-weight: 800; cursor: pointer; transition: 0.3s; box-shadow: 0 10px 20px rgba(197, 160, 46, 0.2); }
        .btn-gold-action:hover { transform: translateY(-2px); box-shadow: 0 15px 30px rgba(197, 160, 46, 0.3); }

        .shadow-gold { box-shadow: 0 8px 20px rgba(197, 160, 46, 0.2); }

        .back-link { display: inline-flex; align-items: center; gap: 0.35rem; font-size: 0.78rem; font-weight: 700; color: rgba(255,255,255,0.4); text-decoration: none; margin-bottom: 0.5rem; transition: color 0.2s; }
        .back-link:hover { color: var(--gold-refined); }

        .company-badge-locked { display: flex; align-items: center; gap: 0.6rem; padding: 0.85rem 1.25rem; background: rgba(197,160,46,0.06); border: 1px solid rgba(197,160,46,0.2); border-radius: 12px; color: var(--gold-refined); font-size: 0.9rem; font-weight: 700; }

        @media (max-width: 768px) {
          .admin-page-wrapper { padding: 0.5rem; }
          header.flex-row { flex-direction: column; align-items: flex-start; gap: 1rem; }
          .search-box { width: 100%; max-width: 100%; }
          .table-header { flex-direction: column; align-items: stretch; }
          .form-grid { grid-template-columns: 1fr; }
          .form-group.span-2 { grid-column: auto; }
          .modal-header { padding: 1.5rem; }
          .modal-body { padding: 1.5rem; }
          .glass-card { padding: 1rem; }
          .modal-footer-actions { flex-direction: column; }
        }
      `}</style>
    </div>
  );
}
