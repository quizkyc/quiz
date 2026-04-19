'use client';
import { useState, useEffect } from 'react';
import { db, Attempt, User, Evaluation } from '@/lib/db';
import { Download, Calendar, Printer, RotateCcw, Eye, X, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import Certificate from '@/components/Certificate';

export default function ReportsPage() {
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [selectedAttempt, setSelectedAttempt] = useState<Attempt | null>(null);
  const [detailAttempt, setDetailAttempt] = useState<Attempt | null>(null);

  const fetchReports = async () => {
    const [attemptsData, usersData, evalsData] = await Promise.all([
      db.getAttempts(),
      db.getUsers(),
      db.getEvaluations()
    ]);
    setAttempts(attemptsData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    setUsers(usersData);
    setEvaluations(evalsData);
  };

  useEffect(() => {
    fetchReports();
    const handleStorageChange = () => fetchReports();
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
    return evaluations.find(e => e.id === quizId)?.title || 'Módulo de Cumplimiento';
  };

  const getEvaluation = (quizId: string) => {
    return evaluations.find(e => e.id === quizId) || null;
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#10b981';
    if (score >= 50) return '#fbbf24';
    return '#ef4444';
  };

  // Build the detail view for a specific attempt
  const renderDetail = () => {
    if (!detailAttempt) return null;
    const evaluation = getEvaluation(detailAttempt.quizId);
    const allQuestions = evaluation?.questions || [];
    const responses = detailAttempt.responses || [];

    let correctCount = 0;
    let wrongCount = 0;

    const questionDetails = responses.map((resp, index) => {
      const question = allQuestions.find(q => q.id === resp.questionId);
      if (!question) return null;

      const selectedOption = question.options.find(o => o.id === resp.optionId);
      const correctOption = question.options.find(o => o.weight > 0);
      const isCorrect = selectedOption && selectedOption.weight > 0;

      if (isCorrect) correctCount++;
      else wrongCount++;

      return {
        index: index + 1,
        questionText: question.text,
        options: question.options,
        selectedId: resp.optionId,
        correctId: correctOption?.id,
        isCorrect
      };
    }).filter(Boolean);

    return (
      <div className="modal-overlay" onClick={() => setDetailAttempt(null)}>
        <div className="detail-modal" onClick={(e) => e.stopPropagation()}>
          <div className="detail-header">
            <div>
              <h2>Detalle del Intento</h2>
              <p className="text-muted">
                {getUserName(detailAttempt.userId)} — {getQuizName(detailAttempt.quizId)}
              </p>
              <p className="text-muted" style={{ fontSize: '0.8rem' }}>
                {new Date(detailAttempt.date).toLocaleString('es-ES')}
              </p>
            </div>
            <button className="close-btn" onClick={() => setDetailAttempt(null)}><X size={24} /></button>
          </div>

          <div className="detail-summary">
            <div className="summary-item">
              <span className="summary-label">Puntaje</span>
              <span className="summary-value" style={{ color: getScoreColor(detailAttempt.score) }}>
                {detailAttempt.score.toFixed(1)}%
              </span>
            </div>
            <div className="summary-item">
              <CheckCircle size={18} style={{ color: '#10b981' }} />
              <span className="summary-label">Correctas</span>
              <span className="summary-value" style={{ color: '#10b981' }}>{correctCount}</span>
            </div>
            <div className="summary-item">
              <XCircle size={18} style={{ color: '#ef4444' }} />
              <span className="summary-label">Incorrectas</span>
              <span className="summary-value" style={{ color: '#ef4444' }}>{wrongCount}</span>
            </div>
            <div className="summary-item">
              <AlertCircle size={18} style={{ color: '#64748b' }} />
              <span className="summary-label">Total</span>
              <span className="summary-value">{responses.length}</span>
            </div>
          </div>

          <div className="detail-questions">
            {questionDetails.map((q: any) => (
              <div key={q.index} className={`question-card ${q.isCorrect ? 'correct' : 'wrong'}`}>
                <div className="question-num">
                  {q.isCorrect
                    ? <CheckCircle size={20} style={{ color: '#10b981' }} />
                    : <XCircle size={20} style={{ color: '#ef4444' }} />
                  }
                  <span>Pregunta {q.index}</span>
                </div>
                <p className="question-text">{q.questionText}</p>
                <div className="options-list">
                  {q.options.map((opt: any) => {
                    const isSelected = opt.id === q.selectedId;
                    const isCorrectOpt = opt.id === q.correctId;
                    let optClass = 'opt-default';
                    if (isSelected && isCorrectOpt) optClass = 'opt-correct';
                    else if (isSelected && !isCorrectOpt) optClass = 'opt-wrong';
                    else if (isCorrectOpt) optClass = 'opt-right-answer';

                    return (
                      <div key={opt.id} className={`opt-row ${optClass}`}>
                        <span className="opt-indicator">
                          {isSelected && isCorrectOpt && <CheckCircle size={14} />}
                          {isSelected && !isCorrectOpt && <XCircle size={14} />}
                          {!isSelected && isCorrectOpt && <CheckCircle size={14} />}
                        </span>
                        <span>{opt.text}</span>
                        {isSelected && <span className="opt-tag">{isCorrectOpt ? 'Respuesta del usuario ✓' : 'Respuesta del usuario ✗'}</span>}
                        {!isSelected && isCorrectOpt && <span className="opt-tag correct-tag">Respuesta correcta</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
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
              <th>Acciones</th>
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
                  <span className={`status-pill ${attempt.score >= 70 ? 'pass' : 'fail'}`}>
                    {attempt.score >= 70 ? 'Certificado' : 'No Aprobado'}
                  </span>
                </td>
                <td>
                  <div className="actions-col">
                    <button 
                      className="labeled-btn detail-btn no-print" 
                      onClick={() => setDetailAttempt(attempt)}
                    >
                      <Eye size={14} /> Ver Detalle
                    </button>
                    {attempt.score >= 70 && (
                      <>
                        <button 
                          className="labeled-btn cert-btn no-print" 
                          onClick={() => {
                            setSelectedAttempt(attempt);
                            setTimeout(() => window.print(), 100);
                          }}
                        >
                          <Printer size={14} /> Certificado
                        </button>
                        <button 
                          className="labeled-btn reset-btn no-print" 
                          onClick={() => handleReset(attempt.userId, attempt.quizId, getUserName(attempt.userId))}
                        >
                          <RotateCcw size={14} /> Re-examen
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {attempts.length === 0 && (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '3rem' }}>
                  <p className="text-muted">No hay intentos registrados aún.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Detail Modal */}
      {renderDetail()}

      {/* Print Certificate */}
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

        .actions-col {
          display: flex;
          flex-direction: row;
          gap: 0.5rem;
          flex-wrap: wrap;
        }

        .labeled-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          padding: 0.3rem 0.6rem;
          border-radius: 6px;
          cursor: pointer;
          font-family: inherit;
          font-size: 0.75rem;
          font-weight: 600;
          transition: 0.2s;
          white-space: nowrap;
          border: 1px solid;
        }

        .detail-btn {
          background: #eff6ff;
          color: #2563eb;
          border-color: #bfdbfe;
        }
        .detail-btn:hover { background: #dbeafe; }

        .cert-btn {
          background: #f0fdf4;
          color: #15803d;
          border-color: #bbf7d0;
        }
        .cert-btn:hover { background: #dcfce7; }

        .reset-btn {
          background: #fffbeb;
          color: #b45309;
          border-color: #fde68a;
        }
        .reset-btn:hover { background: #fef3c7; }

        /* Detail Modal */
        .modal-overlay {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(0,0,0,0.6);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          backdrop-filter: blur(4px);
        }

        .detail-modal {
          background: white;
          border-radius: 16px;
          width: 90%;
          max-width: 750px;
          max-height: 85vh;
          overflow-y: auto;
          box-shadow: 0 25px 50px rgba(0,0,0,0.25);
        }

        .detail-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding: 1.5rem 2rem;
          border-bottom: 1px solid #e2e8f0;
          position: sticky;
          top: 0;
          background: white;
          z-index: 10;
          border-radius: 16px 16px 0 0;
        }
        .detail-header h2 { margin: 0 0 0.25rem 0; }
        .close-btn {
          background: none;
          border: none;
          cursor: pointer;
          color: #94a3b8;
          padding: 0.25rem;
        }
        .close-btn:hover { color: #0f172a; }

        .detail-summary {
          display: flex;
          gap: 2rem;
          padding: 1.25rem 2rem;
          background: #f8fafc;
          border-bottom: 1px solid #e2e8f0;
        }
        .summary-item {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .summary-label { font-size: 0.8rem; color: #64748b; }
        .summary-value { font-weight: 800; font-size: 1.1rem; }

        .detail-questions { padding: 1.5rem 2rem 2rem; }

        .question-card {
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 1.25rem;
          margin-bottom: 1rem;
          transition: 0.2s;
        }
        .question-card.correct { border-left: 4px solid #10b981; }
        .question-card.wrong { border-left: 4px solid #ef4444; }

        .question-num {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-weight: 700;
          font-size: 0.85rem;
          color: #475569;
          margin-bottom: 0.5rem;
        }

        .question-text {
          font-size: 1rem;
          font-weight: 600;
          margin-bottom: 1rem;
          color: #0f172a;
        }

        .options-list { display: flex; flex-direction: column; gap: 0.5rem; }

        .opt-row {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.6rem 0.75rem;
          border-radius: 8px;
          font-size: 0.9rem;
          color: #475569;
          background: #f8fafc;
        }

        .opt-indicator { width: 18px; display: flex; align-items: center; }

        .opt-correct {
          background: #dcfce7;
          color: #15803d;
          font-weight: 600;
        }
        .opt-wrong {
          background: #fee2e2;
          color: #b91c1c;
          font-weight: 600;
        }
        .opt-right-answer {
          background: #f0fdf4;
          border: 1px dashed #86efac;
          color: #166534;
        }

        .opt-tag {
          margin-left: auto;
          font-size: 0.7rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.03em;
        }
        .correct-tag { color: #15803d; }

        @media print {
          .btn, .sidebar, .no-print { display: none; }
          .admin-main { margin-left: 0; }
        }
      `}</style>
    </div>
  );
}
