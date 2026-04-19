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
  TrendingUp
} from 'lucide-react';

export default function OperatorDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [isAuthorized, setIsAuthorized] = useState(false);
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
    <div className="dashboard-wrapper animate-fade-in">
      <header className="dashboard-nav">
        <div className="brand">
          <Award size={28} className="text-secondary" />
          <span>Compliance Hub</span>
        </div>
        <div className="user-controls">
          <div className="user-profile-badge">
            <UserIcon size={16} />
            <span>{user.fullName}</span>
          </div>
          <button className="logout-compact" onClick={() => { db.logout(); router.push('/login'); }}>
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <main className="dashboard-content">
        <section className="welcome-hero animate-reveal">
          <div className="hero-text">
            <h1>Bienvenido, {user.fullName.split(' ')[0]}</h1>
            <p className={isAuthorized ? 'text-success' : 'text-danger'}>
              {isAuthorized ? '✓ Sistema autorizado' : '⚠ Esperando autorización del administrador'}
            </p>
          </div>
        </section>

        <section className="evaluations-grid animate-reveal stagger-1">
          <div className="section-header">
            <h2><Award size={20} /> Módulos Disponibles</h2>
          </div>
          <div className="eval-cards-container">
            {evaluations.map((evalItem) => {
              const hasPassed = attempts.some(a => a.quizId === evalItem.id && a.score >= 70);
              return (
                <div key={evalItem.id} className={`eval-card premium-card ${hasPassed ? 'passed' : ''}`}>
                   <div className="eval-card-content">
                      <div className="eval-info">
                        <div className="flex-row justify-between align-center mb-2">
                          <h3>{evalItem.title}</h3>
                          {hasPassed && <span className="badge-success"><Award size={14} /> Aprobado</span>}
                        </div>
                        <p className="text-muted">{evalItem.description}</p>
                      </div>
                      <div className="eval-actions">
                        <button 
                          className={`btn w-full ${hasPassed ? 'btn-outline-success' : 'btn-secondary'}`}
                          disabled={!isAuthorized}
                          onClick={() => router.push(`/study/${evalItem.id}`)}
                        >
                          <PlayCircle size={18} /> {hasPassed ? 'Repasar Material' : 'Ver Material y Empezar'}
                        </button>
                      </div>
                   </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="stats-overview animate-reveal stagger-2">
          <div className="stat-card premium-card">
            <div className="stat-icon last-score">
              <Award size={24} />
            </div>
            <div className="stat-info">
              <span className="stat-label">Último Puntaje</span>
              <span className="stat-value">{lastAttempt ? lastAttempt.score.toFixed(0) : '--'}%</span>
            </div>
          </div>
          <div className="stat-card premium-card">
            <div className="stat-icon avg-score">
              <TrendingUp size={24} />
            </div>
            <div className="stat-info">
              <span className="stat-label">Promedio General</span>
              <span className="stat-value">{avgScore.toFixed(0)}%</span>
            </div>
          </div>
          <div className="stat-card premium-card">
            <div className="stat-icon total-attempts">
              <History size={24} />
            </div>
            <div className="stat-info">
              <span className="stat-label">Intentos Totales</span>
              <span className="stat-value">{attempts.length}</span>
            </div>
          </div>
        </section>

        <section className="history-section animate-reveal stagger-2">
          <div className="section-header">
            <h2><History size={20} /> Historial Reciente</h2>
          </div>
          <div className="premium-card no-padding overflow-hidden">
            <table className="premium-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Resultado</th>
                  <th>Estado</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((attempt) => (
                  <tr key={attempt.id}>
                    <td>
                      <div className="flex-row align-center gap-2 text-muted">
                        <Calendar size={14} />
                        {new Date(attempt.date).toLocaleDateString()}
                      </div>
                    </td>
                    <td>
                      <div className="score-badge" style={{ 
                        color: attempt.score >= 70 ? 'var(--accent)' : 'var(--error)' 
                      }}>
                        {attempt.score.toFixed(0)}%
                      </div>
                    </td>
                    <td>
                      <span className={`status-pill ${attempt.score >= 70 ? 'pass' : 'fail'}`}>
                        {attempt.score >= 70 ? 'Certificado' : 'No Alcanzado'}
                      </span>
                    </td>
                    <td>
                      <ChevronRight size={18} className="text-muted" />
                    </td>
                  </tr>
                ))}
                {attempts.length === 0 && (
                  <tr>
                    <td colSpan={4} className="empty-state">
                      <p>No tienes evaluaciones registradas.</p>
                      <button onClick={() => router.push('/quiz')} className="btn btn-primary compact">Comenzar Mi Primera Evaluación</button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <style jsx>{`
        .dashboard-wrapper {
          min-height: 100vh;
        }

        .dashboard-nav {
          background: var(--navy-deep);
          color: white;
          padding: 1.5rem 2rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
          box-shadow: var(--shadow-md);
          border-bottom: 1px solid rgba(255, 255, 255, 0.05);
        }

        .brand { display: flex; align-items: center; gap: 0.75rem; font-weight: 700; font-size: 1.25rem; }
        .user-controls { display: flex; align-items: center; gap: 1rem; }
        .user-profile-badge {
          background: rgba(255,255,255,0.1);
          padding: 0.5rem 1rem;
          border-radius: 99px;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.875rem;
          font-weight: 500;
        }

        .logout-compact {
          background: none;
          border: none;
          color: rgba(255,255,255,0.6);
          cursor: pointer;
          transition: 0.2s;
        }
        .logout-compact:hover { color: #ef4444; }

        .dashboard-content {
          max-width: 1000px;
          margin: 0 auto;
          padding: 3rem 2rem;
        }

        .welcome-hero {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 3rem;
        }

        .hero-text h1 { font-size: 2.25rem; margin-bottom: 0.25rem; }
        .hero-text p { color: #64748b; font-size: 1.125rem; }

        .start-quiz-cta {
          padding: 1rem 2rem;
          font-size: 1.125rem;
          border-radius: 99px;
          box-shadow: 0 10px 15px -3px rgba(212, 175, 55, 0.3);
        }

        .evaluations-grid { margin-bottom: 3.5rem; }
        .eval-cards-container { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1.5rem; }
        .eval-card { border-top: 4px solid var(--secondary); transition: transform 0.2s; }
        .eval-card:hover { transform: translateY(-5px); }
        .eval-card.passed { border-top-color: #10b981; }
        
        .badge-success {
          background: #dcfce7;
          color: #15803d;
          padding: 0.25rem 0.5rem;
          border-radius: 6px;
          font-size: 0.7rem;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 0.25rem;
          text-transform: uppercase;
        }

        .btn-outline-success {
          background: white;
          color: #15803d;
          border: 1px solid #10b981;
        }
        .btn-outline-success:hover { background: #f0fdf4; }

        .eval-card-content { display: flex; flex-direction: column; height: 100%; justify-content: space-between; gap: 1.5rem; }
        .eval-info h3 { margin-bottom: 0; font-size: 1.1rem; }
        .mb-2 { margin-bottom: 0.5rem; }
        .eval-info p { font-size: 0.9rem; line-height: 1.4; color: #64748b; }

        .stats-overview {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1.5rem;
          margin-bottom: 3.5rem;
        }

        .stat-card {
          display: flex;
          align-items: center;
          gap: 1.25rem;
          padding: 1.75rem;
        }

        .stat-icon {
          width: 50px;
          height: 50px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .last-score { background: #fee2e2; color: #ef4444; }
        .avg-score { background: #dcfce7; color: #10b981; }
        .total-attempts { background: #e0f2fe; color: #0284c7; }

        .stat-label { display: block; font-size: 0.875rem; color: #64748b; font-weight: 500; }
        .stat-value { font-size: 1.5rem; font-weight: 800; color: var(--primary); }

        .section-header { margin-bottom: 1.5rem; display: flex; align-items: center; gap: 0.75rem; }
        .section-header h2 { margin-bottom: 0; font-size: 1.25rem; display: flex; align-items: center; gap: 0.5rem; }

        .no-padding { padding: 0; }
        .overflow-hidden { overflow: hidden; }

        .score-badge { font-weight: 800; font-size: 1.125rem; }
        
        .status-pill {
          padding: 0.2rem 0.6rem;
          border-radius: 4px;
          font-size: 0.7rem;
          font-weight: 800;
        }
        .status-pill.pass { background: #dcfce7; color: #15803d; }
        .status-pill.fail { background: #f1f5f9; color: #64748b; }

        .empty-state { text-align: center; padding: 4rem 2rem; }
        .empty-state p { margin-bottom: 1.5rem; color: #94a3b8; }
        .compact { padding: 0.5rem 1rem; font-size: 0.875rem; }

        @media (max-width: 768px) {
          .welcome-hero { flex-direction: column; text-align: center; gap: 2rem; }
          .stats-overview { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}
