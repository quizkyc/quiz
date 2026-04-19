'use client';
import { useState, useEffect } from 'react';
import { db, Attempt, User } from '@/lib/db';
import { Download, Calendar, ArrowRight, Printer, RotateCcw } from 'lucide-react';
import Certificate from '@/components/Certificate';

export default function ReportsPage() {
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedAttempt, setSelectedAttempt] = useState<Attempt | null>(null);

  const fetchReports = async () => {
    const attemptsData = await db.getAttempts();
    setAttempts(attemptsData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    const usersData = await db.getUsers();
    setUsers(usersData);
  };

  useEffect(() => {
    fetchReports();

    // Sync across tabs
    const handleStorageChange = (e: StorageEvent) => {
      fetchReports();
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const handleReset = async (userId: string, quizId: string, userName: string) => {
    if (confirm(`¿Autorizar a ${userName} a volver a realizar la evaluación? Esto eliminará todos sus intentos anteriores para este módulo.`)) {
      await db.resetQuizForUser(userId, quizId);
      await fetchReports();
    }
  };

  const getUserName = (userId: string) => {
    return users.find(u => u.id === userId)?.fullName || 'Usuario Desconocido';
  };

  const getQuizName = (quizId: string) => {
    // Note: In a production app, we would ideally fetch the module name 
    // or map it from a state. For now, we return a fallback if not loaded.
    return "Módulo de Cumplimiento";
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#10b981';
    if (score >= 50) return '#fbbf24';
    return '#ef4444';
  };

  return (
    <div className="animate-reveal">
      <div className="flex-row justify-between align-center">
        <h1>Reportes de Cumplimiento</h1>
        <div className="flex-row gap-2">
          <button className="btn btn-secondary" onClick={fetchReports}>
             Actualizar
          </button>
          <button className="btn btn-primary" onClick={() => window.print()}>
            <Download size={18} /> Exportar Reporte (PDF)
          </button>
        </div>
      </div>

      <div className="stats-grid animate-reveal stagger-1">
        <div className="premium-card" style={{ background: 'var(--navy-deep)', border: 'none' }}>
          <p className="text-muted" style={{ color: 'rgba(255,255,255,0.5)' }}>Total de Pruebas</p>
          <h2 style={{ color: 'white' }}>{attempts.length}</h2>
        </div>
        <div className="premium-card">
          <p className="text-muted">Promedio General</p>
          <h2>{attempts.length > 0 ? (attempts.reduce((acc, curr) => acc + curr.score, 0) / attempts.length).toFixed(1) : 0}%</h2>
        </div>
        <div className="premium-card">
          <p className="text-muted">Tasa de Aprobación</p>
          <h2>{attempts.length > 0 ? ((attempts.filter(a => a.score >= 70).length / attempts.length) * 100).toFixed(0) : 0}%</h2>
        </div>
      </div>

      <div className="premium-card animate-reveal stagger-2 mt-8">
        <table className="premium-table">
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Fecha</th>
              <th>Puntaje</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {attempts.map((attempt) => (
              <tr key={attempt.id}>
                <td>
                  <div className="flex-column">
                    <span style={{ fontWeight: 600 }}>{getUserName(attempt.userId)}</span>
                    <span className="text-muted" style={{ fontSize: '0.75rem' }}>Módulo: {getQuizName(attempt.quizId)}</span>
                  </div>
                </td>
                <td>
                  <div className="flex-row align-center gap-2">
                    <Calendar size={14} className="text-muted" />
                    {new Date(attempt.date).toLocaleDateString()}
                  </div>
                </td>
                <td>
                  <span className="score-text" style={{ color: getScoreColor(attempt.score) }}>
                    {attempt.score.toFixed(1)}%
                  </span>
                </td>
                <td>
                  <div className="flex-row align-center justify-between">
                    <span className={`status-pill ${attempt.score >= 70 ? 'pass' : 'fail'}`}>
                      {attempt.score >= 70 ? 'Certificado' : 'No Aprobado'}
                    </span>
                    {attempt.score >= 70 && (
                      <div className="flex-row gap-2">
                        <button 
                          className="action-btn no-print" 
                          title="Ver Certificado" 
                          onClick={() => {
                            setSelectedAttempt(attempt);
                            setTimeout(() => window.print(), 100);
                          }}
                        >
                          <Printer size={16} />
                        </button>
                        <button 
                          className="action-btn no-print" 
                          title="Autorizar Re-examen" 
                          style={{ color: '#f59e0b' }}
                          onClick={() => handleReset(attempt.userId, attempt.quizId, getUserName(attempt.userId))}
                        >
                          <RotateCcw size={16} />
                        </button>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {attempts.length === 0 && (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', padding: '3rem' }}>
                  <p className="text-muted">No hay intentos registrados aún.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Persistent Printer logic for Admin */}
      {selectedAttempt && (
        <div className="print-only">
          <Certificate 
            userName={getUserName(selectedAttempt.userId)}
            quizTitle={getQuizName(selectedAttempt.quizId)}
            date={selectedAttempt.date}
            score={selectedAttempt.score}
            hash={selectedAttempt.id}
          />
        </div>
      )}

      <style jsx>{`
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1.5rem;
          margin-bottom: 2rem;
        }

        .bg-primary { background: var(--primary); }
        .text-white { color: white; }

        .score-text { font-size: 1.25rem; font-weight: 700; }

        .status-pill {
          padding: 0.25rem 0.75rem;
          border-radius: 4px;
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
        }
        .status-pill.pass { background: #dcfce7; color: #15803d; }
        .status-pill.fail { background: #fee2e2; color: #b91c1c; }

        @media print {
          .btn, .sidebar { display: none; }
          .admin-main { margin-left: 0; }
        }
      `}</style>
    </div>
  );
}
