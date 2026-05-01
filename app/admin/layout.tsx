'use client';
import Sidebar from '@/components/Sidebar';
import { useState, useEffect } from 'react';
import { Menu, ShieldCheck } from 'lucide-react';
import { db, User } from '@/lib/db';

const ROLE_LABELS: Record<string, { label: string; color: string }> = {
  superadmin:  { label: 'Super Admin',             color: '#f59e0b' },
  consultant:  { label: 'Consultor',               color: '#3b82f6' },
  admin:       { label: 'Enc. Cumplimiento',       color: '#10b981' },
  supervisor:  { label: 'Supervisor',              color: '#8b5cf6' },
  user:        { label: 'Operador',                color: '#64748b' },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [companyName, setCompanyName] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    const u = db.getCurrentUser();
    setCurrentUser(u);
    if (u?.companyId) {
      db.getMyCompany().then(c => setCompanyName(c?.name || null));
    }
  }, []);

  const roleInfo = currentUser ? (ROLE_LABELS[currentUser.role] ?? { label: currentUser.role, color: '#64748b' }) : null;
  const initials = currentUser?.fullName
    ? currentUser.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  return (
    <div className="admin-layout">
      <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      <main className="admin-main">
        {/* Top Bar */}
        <div className="top-bar no-print">
          {/* Mobile: hamburger */}
          <button className="menu-toggle" onClick={() => setIsSidebarOpen(true)}>
            <Menu size={22} />
          </button>
          <div className="top-bar-spacer" />
          {/* User chip — only after mount to avoid SSR mismatch */}
          {mounted && currentUser && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              {/* Company badge for admin/supervisor */}
              {companyName && (
                <div className="company-badge">
                  <span>🏢</span>
                  <span>{companyName}</span>
                </div>
              )}
              <div className="user-chip">
                <div className="user-avatar" style={{ background: `${roleInfo?.color}22`, borderColor: `${roleInfo?.color}44` }}>
                  <span style={{ color: roleInfo?.color }}>{initials}</span>
                </div>
                <div className="user-info">
                  <span className="user-name">{currentUser.fullName}</span>
                  <span className="user-role" style={{ color: roleInfo?.color }}>{roleInfo?.label}</span>
                </div>
                <div className="role-indicator" style={{ background: roleInfo?.color }} />
              </div>
            </div>
          )}
        </div>


        {/* Page content */}
        <div className="admin-content">
          {children}
        </div>
      </main>

      <style jsx global>{`
        .admin-layout {
          display: flex;
          min-height: 100vh;
        }

        .admin-main {
          flex: 1;
          margin-left: 280px;
          display: flex;
          flex-direction: column;
          background: var(--background);
          min-height: 100vh;
        }

        .top-bar {
          position: sticky;
          top: 0;
          z-index: 50;
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 0.875rem 2rem;
          background: rgba(15, 23, 42, 0.85);
          backdrop-filter: blur(16px);
          border-bottom: 1px solid rgba(255, 255, 255, 0.05);
        }

        .top-bar-spacer { flex: 1; }

        .company-badge {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          background: rgba(16, 185, 129, 0.08);
          border: 1px solid rgba(16, 185, 129, 0.2);
          color: #10b981;
          padding: 0.35rem 0.85rem;
          border-radius: 99px;
          font-size: 0.75rem;
          font-weight: 700;
        }

        .menu-toggle {
          display: none;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: white;
          border-radius: 8px;
          padding: 0.5rem;
          cursor: pointer;
          align-items: center;
          justify-content: center;
        }

        .user-chip {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 99px;
          padding: 0.375rem 1rem 0.375rem 0.375rem;
          transition: background 0.2s;
        }

        .user-chip:hover {
          background: rgba(255, 255, 255, 0.07);
        }

        .user-avatar {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          border: 1.5px solid;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
          font-size: 0.75rem;
          flex-shrink: 0;
        }

        .user-info {
          display: flex;
          flex-direction: column;
          line-height: 1.2;
        }

        .user-name {
          font-size: 0.85rem;
          font-weight: 700;
          color: white;
        }

        .user-role {
          font-size: 0.7rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .role-indicator {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          flex-shrink: 0;
          margin-left: 0.25rem;
          box-shadow: 0 0 6px currentColor;
        }

        .admin-content {
          flex: 1;
          padding: var(--space-page);
        }

        @media (max-width: 768px) {
          .admin-main {
            margin-left: 0;
          }
          .menu-toggle {
            display: flex;
          }
          .admin-content {
            padding: 1rem;
          }
        }
      `}</style>
    </div>
  );
}
