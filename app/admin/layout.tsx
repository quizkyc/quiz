'use client';
import Sidebar from '@/components/Sidebar';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="admin-layout">
      <Sidebar />
      <main className="admin-main">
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
        }

        @media (max-width: 768px) {
          .admin-main {
            margin-left: 0;
            padding: 1.5rem;
          }
        }
      `}</style>
    </div>
  );
}
