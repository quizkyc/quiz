'use client';
import { useState, useEffect } from 'react';
import { db, User, Branch } from '@/lib/db';
import { Plus, Edit2, Trash2, X } from 'lucide-react';

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({ 
    username: '', 
    password: '', 
    fullName: '', 
    role: 'user', 
    branchId: '' 
  });

  const fetchData = async () => {
    const [usersData, branchesData] = await Promise.all([
      db.getUsers(),
      db.getBranches()
    ]);
    setUsers(usersData);
    setBranches(branchesData);
  };

  useEffect(() => {
    fetchData();

    const handleStorageChange = () => fetchData();
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const newUser: User = {
      id: editingUser ? editingUser.id : Math.random().toString(36).substr(2, 9),
      username: formData.username,
      password: formData.password,
      fullName: formData.fullName,
      role: formData.role as 'admin' | 'user',
      branchId: formData.branchId || undefined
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
      branchId: user.branchId || ''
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
    setFormData({ username: '', password: '', fullName: '', role: 'user', branchId: '' });
  };

  const getBranchName = (id?: string) => {
    if (!id) return 'N/A';
    return branches.find(b => b.id === id)?.name || 'Sucursal eliminada';
  };

  return (
    <div className="animate-fade-in">
      <div className="flex-row justify-between align-center mb-12">
        <h1>Gestión de Usuarios</h1>
        <button className="btn btn-secondary" onClick={() => setIsModalOpen(true)}>
          <Plus size={18} /> Nuevo Usuario
        </button>
      </div>

      <div className="premium-card">
        <table className="premium-table">
          <thead>
            <tr>
              <th>Nombre Completo</th>
              <th>Usuario</th>
              <th>Sucursal</th>
              <th>Rol</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.fullName}</td>
                <td>{user.username}</td>
                <td>
                  <span className="text-muted" style={{ fontSize: '0.85rem' }}>
                    {getBranchName(user.branchId)}
                  </span>
                </td>
                <td>
                  <span className={`badge ${user.role}`}>
                    {user.role === 'admin' ? 'Administrador' : 'Operador'}
                  </span>
                </td>
                <td className="actions">
                  <button className="icon-btn edit" onClick={() => handleEdit(user)}>
                    <Edit2 size={16} />
                  </button>
                  <button className="icon-btn delete" onClick={() => handleDelete(user.id)}>
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="glass-modal animate-reveal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>{editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}</h2>
                <p className="text-muted text-xs">Define los accesos y sucursal del colaborador.</p>
              </div>
              <button className="icon-btn-close" onClick={closeModal}><X size={24} /></button>
            </div>
            <form onSubmit={handleSave} className="modal-body flex-column gap-4">
              <div>
                <label className="label-sm">Nombre Completo</label>
                <input 
                  className="input-premium" 
                  value={formData.fullName} 
                  onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                  required 
                  placeholder="Ej: Juan Pérez"
                />
              </div>
              <div className="flex-row gap-3">
                <div className="flex-1">
                  <label className="label-sm">Nombre de Usuario</label>
                  <input 
                    className="input-premium" 
                    value={formData.username} 
                    onChange={(e) => setFormData({...formData, username: e.target.value})}
                    required 
                    placeholder="jperez"
                  />
                </div>
                <div className="flex-1">
                  <label className="label-sm">Contraseña</label>
                  <input 
                    type="password"
                    className="input-premium" 
                    value={formData.password} 
                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                    required 
                    placeholder="••••••••"
                  />
                </div>
              </div>
              <div className="flex-row gap-3">
                <div className="flex-1">
                  <label className="label-sm">Rol</label>
                  <select 
                    className="input-premium" 
                    value={formData.role} 
                    onChange={(e) => setFormData({...formData, role: e.target.value})}
                  >
                    <option value="user">Operador</option>
                    <option value="admin">Administrador</option>
                  </select>
                </div>
                <div className="flex-1">
                  <label className="label-sm">Sucursal</label>
                  <select 
                    className="input-premium" 
                    value={formData.branchId} 
                    onChange={(e) => setFormData({...formData, branchId: e.target.value})}
                    required={formData.role === 'user'}
                  >
                    <option value="">Selección...</option>
                    {branches.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex-row gap-2 mt-4">
                <button type="button" className="btn btn-secondary w-full" onClick={closeModal}>Cancelar</button>
                <button type="submit" className="btn btn-primary w-full shadow-lg">Guardar Usuario</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style jsx>{`
        .actions { display: flex; gap: 0.5rem; }
        .icon-btn {
          background: none;
          border: none;
          padding: 0.5rem;
          cursor: pointer;
          border-radius: 4px;
          transition: 0.2s;
        }
        .icon-btn.edit { color: var(--primary); }
        .icon-btn.edit:hover { background: rgba(15, 23, 42, 0.05); }
        .icon-btn.delete { color: #ef4444; }
        .icon-btn.delete:hover { background: rgba(239, 68, 68, 0.05); }

        .badge {
          padding: 0.25rem 0.75rem;
          border-radius: 99px;
          font-size: 0.75rem;
          font-weight: 600;
        }
        .badge.admin { background: #dcfce7; color: #15803d; }
        .badge.user { background: #f1f5f9; color: #475569; }

        .modal-overlay {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(15, 23, 42, 0.65);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center; justify-content: center;
          z-index: 1000;
          padding: 1.5rem;
        }

        .glass-modal {
          background: rgba(255, 255, 255, 0.85);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.3);
          border-radius: 20px;
          width: 100%;
          max-width: 500px;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
          overflow: hidden;
        }

        .modal-header {
          padding: 1.5rem 2rem;
          border-bottom: 1px solid rgba(0, 0, 0, 0.05);
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: rgba(255, 255, 255, 0.5);
        }

        .modal-header h2 { margin: 0; font-size: 1.25rem; color: var(--navy-deep); }

        .icon-btn-close {
          background: none;
          border: none;
          color: #94a3b8;
          cursor: pointer;
          transition: 0.2s;
          padding: 0.5rem;
          border-radius: 50%;
        }
        .icon-btn-close:hover { background: #f1f5f9; color: #020617; }

        .modal-body { padding: var(--space-xl); }
        .label-sm { font-size: 0.8rem; font-weight: 700; color: #64748b; margin-bottom: var(--space-xs); display: block; text-transform: uppercase; letter-spacing: 0.05em; }

        .input-premium {
          width: 100%;
          padding: 0.875rem 1.25rem;
          background: rgba(255, 255, 255, 0.8);
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          font-family: inherit;
          font-size: 0.95rem;
          transition: 0.2s;
        }
        .input-premium:focus {
          outline: none;
          border-color: var(--secondary);
          box-shadow: 0 0 0 3px rgba(212, 175, 55, 0.15);
          background: white;
        }

        .mb-4 { margin-bottom: var(--space-md); }
        .mt-4 { margin-top: var(--space-md); }
        .shadow-lg { box-shadow: var(--shadow-lg); }
      `}</style>
    </div>
  );
}
