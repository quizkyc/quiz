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
      <div className="flex-row justify-between align-center">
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
        <div className="modal-overlay">
          <div className="modal-content premium-card">
            <div className="modal-header">
              <h3>{editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}</h3>
              <button onClick={closeModal}><X size={20} /></button>
            </div>
            <form onSubmit={handleSave} className="flex-column gap-4">
              <div className="flex-column gap-2">
                <label className="text-muted">Nombre Completo</label>
                <input 
                  className="input" 
                  value={formData.fullName} 
                  onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                  required 
                />
              </div>
              <div className="flex-column gap-2">
                <label className="text-muted">Nombre de Usuario</label>
                <input 
                  className="input" 
                  value={formData.username} 
                  onChange={(e) => setFormData({...formData, username: e.target.value})}
                  required 
                />
              </div>
              <div className="flex-column gap-2">
                <label className="text-muted">Contraseña</label>
                <input 
                  type="password"
                  className="input" 
                  value={formData.password} 
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  required 
                />
              </div>
              <div className="flex-column gap-2">
                <label className="text-muted">Rol</label>
                <select 
                  className="input" 
                  value={formData.role} 
                  onChange={(e) => setFormData({...formData, role: e.target.value})}
                >
                  <option value="user">Operador</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>
              <div className="flex-column gap-2">
                <label className="text-muted">Sucursal</label>
                <select 
                  className="input" 
                  value={formData.branchId} 
                  onChange={(e) => setFormData({...formData, branchId: e.target.value})}
                  required={formData.role === 'user'}
                >
                  <option value="">Seleccione una sucursal...</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div className="modal-footer flex-row gap-2">
                <button type="button" className="btn w-full" onClick={closeModal}>Cancelar</button>
                <button type="submit" className="btn btn-secondary w-full">Guardar</button>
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
          background: rgba(0,0,0,0.5);
          display: flex; align-items: center; justify-content: center;
          z-index: 1000;
          backdrop-filter: blur(4px);
        }
        .modal-content { width: 450px; padding: 2rem; margin-bottom: 0; }
        .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
        .modal-header button { background: none; border: none; cursor: pointer; color: #64748b; }
        .modal-footer { margin-top: 1rem; }
      `}</style>
    </div>
  );
}
