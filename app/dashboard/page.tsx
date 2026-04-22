'use client';
import { useState, useEffect } from 'react';
import { db, Attempt, User, Evaluation } from '@/lib/db';
import { useRouter } from 'next/navigation';
import { 
  History, 
  BarChart, 
  PlayCircle, 
  LogOut, 
  User as UserIcon, 
  Award,
  Calendar,
  ChevronRight,
  TrendingUp,
  Printer
} from 'lucide-react';
import Certificate from '@/components/Certificate';

export default function OperatorDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [selectedAttempt, setSelectedAttempt] = useState<Attempt | null>(null);
  const router = useRouter();

  const fetchData = async () => {
    const currentUser = db.getCurrentUser();
    if (!currentUser) {
      router.push('/login');
      return;
    }
    setUser(currentUser);
    
    // Fetch all data in parallel
    const [attemptsData, evaluationsData, authStatus] = await Promise.all([
      db.getAttempts(currentUser.id),
      db.getEvaluations(),
      db.isUserAuthorized(currentUser.id)
    ]);

    setAttempts(attemptsData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    setEvaluations(evaluationsData);
    setIsAuthorized(authStatus);
  };

  useEffect(() => {
    fetchData();

    const handleStorageChange = () => {
      fetchData();
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [router]);

  if (!user) return null;

  const lastAttempt = attempts[0];
  const avgScore = attempts.length > 0 
    ? (attempts.reduce((acc, curr) => acc + curr.score, 0) / attempts.length) 
    : 0;

  return (
    <div className="dashboard-wrapper">
      <header className="dashboard-nav glass-nav">
        <div className="nav-container">
          <div className="brand">
            <Award size={28} className="text-secondary" />
            <span>Compliance Hub</span>
          </div>
          <div className="user-controls">
            <div className="user-profile-badge">
              <UserIcon size={16} />
              <span>{user.fullName}</span>
            </div>
            {user.role === 'supervisor' && (
              <button className="btn-supervisor-reports" onClick={() => router.push('/admin/reports')}>
                <BarChart size={18} />
                <span>Reportes de Sucursal</span>
              </button>
            )}
            <button className="logout-compact" onClick={() => { db.logout(); router.push('/login'); }}>
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-content container">
        <section className="welcome-hero animate-reveal">
          <div className="hero-content">
            <div className="flex-row align-center gap-4 mb-4">
               <div className="hero-status-pill">
                  <div className={`status-dot ${isAuthorized ? 'authorized' : 'pending'}`}></div>
                  <span>{isAuthorized ? 'Sistema Autorizado' : 'Pendiente de Autorización'}</span>
               </div>
            </div>
            <h1>Buen día, {user.fullName.split(' ')[0]}</h1>
            <p className="hero-subtitle">Continúa con tu plan de cumplimiento normativo hoy.</p>
          </div>
        </section>

        <section className="dashboard-grid">
          <div className="main-col">
            <div className="section-header">
              <Award size={20} className="text-secondary" />
              <h2>Módulos Disponibles</h2>
            </div>
            
            <div className="eval-cards-container">
              {evaluations.map((evalItem, idx) => {
                const passingAttempt = attempts.find(a => a.quizId === evalItem.id && a.score >= 70);
                const userHasPassed = !!passingAttempt;
                const isClosed = evalItem.status === 'closed';
                const hasPassed = userHasPassed || isClosed;
                
                return (
                  <div 
                    key={evalItem.id} 
                    className={`glass-card eval-card animate-reveal stagger-${(idx % 3) + 1} ${hasPassed ? 'passed' : ''} ${isClosed ? 'archived' : ''}`}
                  >
                     <div className="eval-card-header">
                        <div className="eval-icon">
                          <PlayCircle size={24} />
                        </div>
                        {isClosed ? (
                          <span className="badge-closed">Finalizado</span>
                        ) : (
                          hasPassed && <span className="badge-success"><Award size={14} /> Aprobado</span>
                        )}
                     </div>
                     
                     <div className="eval-body">
                        <h3>{evalItem.title}</h3>
                        <p>{evalItem.description}</p>
                     </div>

                     <div className="eval-footer" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {isClosed ? (
                          <div className="closed-info">
                             Módulo finalizado para esta sucursal.
                          </div>
                        ) : (
                          <button 
                            className={`btn-primary w-full ${hasPassed ? 'secondary' : 'gold'}`}
                            disabled={!isAuthorized}
                            onClick={() => router.push(`/study/${evalItem.id}`)}
                          >
                            {hasPassed ? 'Repasar Material' : 'Iniciar Capacitación'}
                          </button>
                        )}
                        {userHasPassed && passingAttempt && (
                          <button 
                            className="btn-primary w-full gold"
                            onClick={() => { setSelectedAttempt(passingAttempt); setTimeout(() => window.print(), 100); }}
                            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                          >
                            <Printer size={18} /> Imprimir Diploma
                          </button>
                        )}
                     </div>
                  </div>
                );
              })}
            </div>
          </div>

          <aside className="sidebar-col">
            <div className="section-header">
              <History size={20} className="text-secondary" />
              <h2>Tu Rendimiento</h2>
            </div>

            <div className="stats-stack">
              <div className="glass-card stat-item animate-reveal stagger-1">
                <div className="stat-icon-wrapper last">
                   <Award size={20} />
                </div>
                <div className="stat-data">
                   <span className="label">Último Score</span>
                   <span className="value">{lastAttempt ? lastAttempt.score.toFixed(0) : '--'}<small>%</small></span>
                </div>
              </div>
              <div className="glass-card stat-item animate-reveal stagger-2">
                <div className="stat-icon-wrapper avg">
                   <TrendingUp size={20} />
                </div>
                <div className="stat-data">
                   <span className="label">Promedio</span>
                   <span className="value">{avgScore.toFixed(0)}<small>%</small></span>
                </div>
              </div>
              <div className="glass-card stat-item animate-reveal stagger-3">
                <div className="stat-icon-wrapper total">
                   <History size={20} />
                </div>
                <div className="stat-data">
                   <span className="label">Intentos</span>
                   <span className="value">{attempts.length}</span>
                </div>
              </div>
            </div>

            <div className="section-header mt-8">
              <History size={20} className="text-secondary" />
              <h2>Historial</h2>
            </div>
            
            <div className="glass-card history-card animate-reveal stagger-2">
              {attempts.length > 0 ? (
                <div className="mini-history">
                  {attempts.slice(0, 5).map(attempt => (
                    <div key={attempt.id} className="history-row">
                       <span className="date">{new Date(attempt.date).toLocaleDateString()}</span>
                       <span className={`score ${attempt.score >= 70 ? 'pass' : 'fail'}`}>{attempt.score.toFixed(0)}%</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-history">Sin registros.</div>
              )}
            </div>
          </aside>
        </section>
      </main>

      {/* Hidden Certificate for Printing */}
      {selectedAttempt && (
        <div className="print-only">
          <Certificate 
            userName={user.fullName} 
            quizTitle={evaluations.find(e => e.id === selectedAttempt.quizId)?.title || ''} 
            date={selectedAttempt.date} 
            score={selectedAttempt.score}
            hash={selectedAttempt.id}
          />
        </div>
      )}

      <style jsx>{`
        .dashboard-wrapper {
          min-height: 100vh;
          background: var(--navy-deep);
          color: white;
          padding-top: 80px;
        }

        .glass-nav {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 80px;
          background: rgba(2, 6, 23, 0.8);
          backdrop-filter: blur(20px);
          border-bottom: 1px solid rgba(255, 255, 255, 0.05);
          z-index: 1000;
        }

        .nav-container {
          max-width: 1400px;
          margin: 0 auto;
          height: 100%;
          display: flex;
          align-items: center;
          padding: 0 2rem;
          justify-content: space-between;
        }

        .brand { display: flex; align-items: center; gap: 0.75rem; font-weight: 800; font-size: 1.25rem; color: white; }
        .user-controls { display: flex; align-items: center; gap: 1rem; }
        
        .user-profile-badge {
          background: rgba(255, 255, 255, 0.05);
          padding: 0.5rem 1.25rem;
          border-radius: 99px;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.85rem;
          font-weight: 600;
          border: 1px solid rgba(255, 255, 255, 0.05);
        }

        .btn-supervisor-reports {
          background: var(--gold-glow);
          color: var(--gold-refined);
          border: 1px solid rgba(197, 160, 46, 0.2);
          padding: 0.5rem 1.25rem;
          border-radius: 99px;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          transition: 0.3s;
        }
        .btn-supervisor-reports:hover { background: var(--gold-refined); color: white; transform: translateY(-2px); }

        .logout-compact { background: none; border: none; color: rgba(255, 255, 255, 0.3); cursor: pointer; transition: 0.3s; }
        .logout-compact:hover { color: var(--error); }

        .dashboard-content {
          max-width: 1400px;
          margin: 0 auto;
          padding: 3rem 2rem;
        }

        .welcome-hero { margin-bottom: 4rem; }
        .hero-status-pill {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          background: rgba(255, 255, 255, 0.03);
          padding: 0.4rem 1rem;
          border-radius: 99px;
          font-size: 0.75rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          border: 1px solid rgba(255, 255, 255, 0.05);
        }
        .status-dot { width: 8px; height: 8px; border-radius: 50%; }
        .status-dot.authorized { background: var(--accent); box-shadow: 0 0 10px var(--accent); }
        .status-dot.pending { background: var(--error); box-shadow: 0 0 10px var(--error); }

        .hero-content h1 { font-size: 3rem; font-weight: 800; color: white; margin-bottom: 0.5rem; letter-spacing: -0.04em; }
        .hero-subtitle { font-size: 1.15rem; color: rgba(255, 255, 255, 0.4); font-weight: 500; }

        .dashboard-grid { display: grid; grid-template-columns: 1fr 340px; gap: 3rem; }

        .section-header { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 2rem; }
        .section-header h2 { margin: 0; font-size: 1.15rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: white; }

        .eval-cards-container { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 1.5rem; }
        
        .glass-card {
          background: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.05);
          border-radius: 20px;
          transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .glass-card:hover { transform: translateY(-8px); border-color: rgba(255, 255, 255, 0.1); background: rgba(255, 255, 255, 0.05); }

        .eval-card { padding: 2rem; display: flex; flex-direction: column; gap: 1.5rem; }
        .eval-card-header { display: flex; justify-content: space-between; align-items: center; }
        .eval-icon { width: 44px; height: 44px; background: rgba(255, 255, 255, 0.05); border-radius: 12px; display: flex; align-items: center; justify-content: center; color: var(--gold-refined); }
        
        .badge-success { background: rgba(16, 185, 129, 0.1); color: var(--accent); padding: 0.35rem 0.75rem; border-radius: 8px; font-size: 0.7rem; font-weight: 800; display: flex; align-items: center; gap: 0.4rem; }
        .badge-closed { background: rgba(255, 255, 255, 0.05); color: rgba(255, 255, 255, 0.4); padding: 0.35rem 0.75rem; border-radius: 8px; font-size: 0.7rem; font-weight: 800; }

        .eval-body h3 { font-size: 1.25rem; font-weight: 700; margin-bottom: 0.75rem; color: white; }
        .eval-body p { font-size: 0.9rem; color: rgba(255, 255, 255, 0.4); line-height: 1.5; height: 4.5rem; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }

        .btn-primary { 
          padding: 0.875rem; border-radius: 12px; border: none; font-weight: 800; font-size: 0.9rem; cursor: pointer; transition: 0.3s;
        }
        .btn-primary.gold { background: linear-gradient(135deg, var(--gold-refined) 0%, #eab308 100%); color: var(--navy-deep); box-shadow: 0 8px 20px rgba(197, 160, 46, 0.2); }
        .btn-primary.secondary { background: rgba(255, 255, 255, 0.05); color: white; border: 1px solid rgba(255, 255, 255, 0.1); }
        .btn-primary:not(:disabled):hover { transform: scale(1.02); }
        .btn-primary:disabled { opacity: 0.3; cursor: not-allowed; }

        .closed-info { background: rgba(255, 255, 255, 0.02); border: 1px dashed rgba(255, 255, 255, 0.1); padding: 0.75rem; text-align: center; font-size: 0.8rem; color: rgba(255, 255, 255, 0.3); border-radius: 12px; font-style: italic; }

        .stats-stack { display: flex; flex-direction: column; gap: 1rem; }
        .stat-item { padding: 1.5rem; display: flex; align-items: center; gap: 1.25rem; }
        
        .stat-icon-wrapper { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
        .stat-icon-wrapper.last { background: rgba(239, 68, 68, 0.1); color: var(--error); }
        .stat-icon-wrapper.avg { background: rgba(16, 185, 129, 0.1); color: var(--accent); }
        .stat-icon-wrapper.total { background: rgba(2, 132, 199, 0.1); color: #0284c7; }

        .stat-data { display: flex; flex-direction: column; }
        .stat-data .label { font-size: 0.75rem; font-weight: 700; color: rgba(255, 255, 255, 0.3); text-transform: uppercase; letter-spacing: 0.05em; }
        .stat-data .value { font-size: 1.75rem; font-weight: 800; color: white; line-height: 1.2; }
        .stat-data .value small { font-size: 1rem; color: rgba(255, 255, 255, 0.2); margin-left: 2px; }

        .history-card { padding: 1.5rem; }
        .history-row { display: flex; justify-content: space-between; padding: 0.75rem 0; border-bottom: 1px solid rgba(255, 255, 255, 0.05); align-items: center; }
        .history-row:last-child { border: none; }
        .history-row .date { font-size: 0.85rem; color: rgba(255, 255, 255, 0.4); font-weight: 500; }
        .history-row .score { font-size: 0.9rem; font-weight: 800; }
        .score.pass { color: var(--accent); }
        .score.fail { color: var(--error); }
        .empty-history { text-align: center; color: rgba(255, 255, 255, 0.2); font-size: 0.85rem; padding: 1rem 0; }

        @media (max-width: 1024px) {
          .dashboard-grid { grid-template-columns: 1fr; }
          .sidebar-col { order: 2; }
          .main-col { order: 1; }
          .hero-content h1 { font-size: 2.25rem; }
        }

        @media (max-width: 768px) {
          .dashboard-content { padding: 1.5rem 1rem; }
          .nav-container { padding: 0 1rem; }
          .eval-cards-container { grid-template-columns: 1fr; }
          .glass-nav { height: 70px; }
          .dashboard-wrapper { padding-top: 70px; }
          .user-profile-badge { display: none; } /* Hide name on mobile header to save space */
        }
      `}</style>
    </div>
  );
}
