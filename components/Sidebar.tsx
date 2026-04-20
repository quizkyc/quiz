'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Users, BookOpen, BarChart3, LogOut, ShieldCheck, Settings, Building2, Activity } from 'lucide-react';
import { db } from '@/lib/db';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { User as UserType } from '@/lib/db';
import { Home } from 'lucide-react';

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<UserType | null>(null);
  
  useEffect(() => {
    setUser(db.getCurrentUser());
  }, []);

  const handleLogout = () => {
    db.logout();
    router.push('/login');
  };

  const allNavItems = [
    { name: 'Usuarios', href: '/admin/users', icon: Users, role: 'admin' },
    { name: 'Sucursales', href: '/admin/branches', icon: Building2, role: 'admin' },
    { name: 'Evaluaciones', href: '/admin/evaluations', icon: BookOpen, role: 'admin' },
    { name: 'Reportes', href: '/admin/reports', icon: BarChart3, role: 'any' },
    { name: 'Auditoría', href: '/admin/audit', icon: Activity, role: 'admin' },
    { name: 'Configuración', href: '/admin/settings', icon: Settings, role: 'admin' },
  ];

  const isAdmin = user?.role === 'admin';
  const filteredNavItems = allNavItems.filter(item => item.role === 'any' || isAdmin);

  return (
    <aside className="sidebar">
      <div className="brand-wrapper">
        <div className="icon-box-gold">
          <ShieldCheck size={28} />
        </div>
        <h1>Compliance Hub</h1>
      </div>
      
      <nav className="flex-grow mt-8">
        {filteredNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link 
              key={item.href} 
              href={item.href}
              className={`nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={20} />
              <span>{item.name}</span>
            </Link>
          );
        })}
        {user?.role === 'supervisor' && (
          <Link href="/dashboard" className="nav-item dashboard-return">
            <Home size={20} />
            <span>Mi Dashboard</span>
          </Link>
        )}
      </nav>

      <div className="sidebar-footer">
        <button onClick={handleLogout} className="logout-btn">
          <LogOut size={20} />
          <span>Cerrar Sesión</span>
        </button>
      </div>

      <style jsx>{`
        .sidebar {
          width: 280px;
          height: 100vh;
          display: flex;
          flex-direction: column;
          position: fixed;
          left: 0;
          top: 0;
          z-index: 100;
        }

        .sidebar-footer {
          padding: 2rem 1.5rem;
          border-top: 1px solid rgba(255, 255, 255, 0.05);
        }

        .logout-btn {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 0.875rem 1.25rem;
          background: rgba(239, 68, 68, 0.1);
          border: none;
          color: #f87171;
          cursor: pointer;
          border-radius: var(--radius-md);
          font-family: inherit;
          font-weight: 600;
          transition: 0.3s;
        }

        .logout-btn:hover {
          background: #ef4444;
          color: white;
        }

        .dashboard-return {
          margin-top: 2rem;
          border-top: 1px solid rgba(255, 255, 255, 0.05);
          color: var(--secondary);
        }
        .dashboard-return:hover {
          background: rgba(212, 175, 55, 0.1);
          color: white;
        }
      `}</style>
    </aside>
  );
}
