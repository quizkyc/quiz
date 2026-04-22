'use client';
import Sidebar from '@/components/Sidebar';
import { useState } from 'react';
import { Menu } from 'lucide-react';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="admin-layout">
      <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      <main className="admin-main">
        <div className="mobile-header no-print">
          <button className="menu-toggle" onClick={() => setIsSidebarOpen(true)}>
            <Menu size={24} />
          </button>
          <h2>Panel de Control</h2>
        </div>
        {children}
      </main>

      <style jsx global>{`
        .admin-layout {
          display: flex;
          min-height: 100vh;
        }

        .admin-main {
          flex: 1;
          margin-left: 260px;
          padding: var(--space-page);
          background: var(--background);
          min-height: 100vh;
        }

        .mobile-header {
          display: none;
          align-items: center;
          gap: 1rem;
          margin-bottom: 2rem;
        }

        .menu-toggle {
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: white;
          border-radius: 8px;
          padding: 0.5rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        @media (max-width: 768px) {
          .admin-main {
            margin-left: 0;
            padding: 0;
            background: var(--navy-deep);
            min-height: 100vh;
          }
          .mobile-header {
            display: flex;
            padding: 1.5rem 1rem;
            margin-bottom: 0;
            background: var(--navy-deep);
            color: white;
            border-bottom: 1px solid rgba(255, 255, 255, 0.05);
          }
        }
      `}</style>
    </div>
  );
}
