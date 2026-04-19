'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Users, BookOpen, BarChart3, LogOut, ShieldCheck, Settings, Building2 } from 'lucide-react';
import { db } from '@/lib/db';
import { useRouter } from 'next/navigation';

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = () => {
    db.logout();
    router.push('/login');
  };

  const navItems = [
    { name: 'Usuarios', href: '/admin/users', icon: Users },
    { name: 'Sucursales', href: '/admin/branches', icon: Building2 },
    { name: 'Evaluaciones', href: '/admin/evaluations', icon: BookOpen },
    { name: 'Reportes', href: '/admin/reports', icon: BarChart3 },
    { name: 'Configuración', href: '/admin/settings', icon: Settings },
  ];

  return (
    <aside className="sidebar">
      <div className="brand-wrapper">
        <div className="icon-box-gold">
          <ShieldCheck size={28} />
        </div>
        <h1>Compliance Hub</h1>
      </div>
      
      <nav className="flex-grow mt-8">
        {navItems.map((item) => {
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
      `}</style>
    </aside>
  );
}
