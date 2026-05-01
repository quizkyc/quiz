'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Users, BookOpen, BarChart3, LogOut, ShieldCheck, Settings, Building2, Activity, LayoutDashboard } from 'lucide-react';
import { db } from '@/lib/db';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { User as UserType } from '@/lib/db';
import { Home, X } from 'lucide-react';

interface SidebarProps {
  isOpen?: boolean;
  setIsOpen?: (open: boolean) => void;
}

export default function Sidebar({ isOpen, setIsOpen }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  // Initialize immediately (lazy) so the menu never flashes empty.
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<UserType | null>(null);
  
  // Re-read on every navigation so it stays in sync with the session.
  useEffect(() => {
    setMounted(true);
    const currentUser = db.getCurrentUser();
    setUser(currentUser);
  }, [pathname]);

  const handleLogout = () => {
    db.logout();
    router.push('/login');
  };

  const allNavItems = [
    // SUPER ADMIN
    { name: 'Organizaciones', href: '/admin/organizations', icon: ShieldCheck, roles: ['superadmin'] },
    // CONSULTANT
    { name: 'Mis Empresas', href: '/admin/companies', icon: Building2, roles: ['consultant'] },
    { name: 'Evaluaciones', href: '/admin/evaluations', icon: BookOpen, roles: ['consultant'] },
    { name: 'Reportes Global', href: '/admin/reports', icon: BarChart3, roles: ['consultant'] },
    { name: 'Auditoría', href: '/admin/audit', icon: Activity, roles: ['consultant', 'superadmin'] },
    { name: 'Configuración', href: '/admin/settings', icon: Settings, roles: ['consultant', 'superadmin'] },
    // ADMIN (Encargado de Cumplimiento)
    { name: 'Inicio', href: '/admin/overview', icon: LayoutDashboard, roles: ['admin'] },
    { name: 'Usuarios', href: '/admin/users', icon: Users, roles: ['admin'] },
    { name: 'Sucursales', href: '/admin/branches', icon: Building2, roles: ['admin'] },
    { name: 'Evaluaciones', href: '/admin/evaluations', icon: BookOpen, roles: ['admin'] },
    { name: 'Reportes', href: '/admin/reports', icon: BarChart3, roles: ['admin'] },
    { name: 'Configuración', href: '/admin/settings', icon: Settings, roles: ['admin'] },
    // SUPERVISOR
    { name: 'Reportes', href: '/admin/reports', icon: BarChart3, roles: ['supervisor'] },
  ];

  const filteredNavItems = allNavItems.filter(item => 
    user?.role && item.roles.includes(user.role)
  );

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div 
          className="sidebar-overlay" 
          onClick={() => setIsOpen && setIsOpen(false)}
        />
      )}
      
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="brand-wrapper">
          <div className="icon-box-gold">
            <ShieldCheck size={28} />
          </div>
          <h1>Compliance Hub</h1>
          {/* Close button for mobile */}
          <button 
            className="mobile-close-btn" 
            onClick={() => setIsOpen && setIsOpen(false)}
          >
            <X size={24} />
          </button>
        </div>
      
      <nav className="flex-grow mt-8">
        {mounted && filteredNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link 
              key={item.href} 
              href={item.href}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setIsOpen && setIsOpen(false)}
            >
              <Icon size={20} />
              <span>{item.name}</span>
            </Link>
          );
        })}
        {mounted && user?.role === 'supervisor' && (
          <Link 
            href="/dashboard" 
            className="nav-item dashboard-return"
            onClick={() => setIsOpen && setIsOpen(false)}
          >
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
          background: var(--navy-deep);
          border-right: 1px solid rgba(255, 255, 255, 0.05);
          transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .sidebar-overlay {
          display: none;
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(4px);
          z-index: 90;
        }

        .mobile-close-btn {
          display: none;
          background: none;
          border: none;
          color: rgba(255, 255, 255, 0.5);
          cursor: pointer;
          margin-left: auto;
        }

        .brand-wrapper {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 2rem 1.5rem;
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

        @media (max-width: 768px) {
          .sidebar {
            transform: translateX(-100%);
            width: 80%;
            max-width: 320px;
            box-shadow: 20px 0 50px rgba(0, 0, 0, 0.5);
          }
          
          .sidebar.open {
            transform: translateX(0);
          }

          .sidebar-overlay {
            display: block;
          }

          .mobile-close-btn {
            display: block;
          }
        }
      `}</style>
    </aside>
    </>
  );
}
