'use client';
import { useState, useEffect } from 'react';
import { Download, Calendar, Printer, RotateCcw, Eye, X, CheckCircle, XCircle, AlertCircle, LayoutGrid, List, Building2, User as UserIcon } from 'lucide-react';
import { db, Attempt, User, Evaluation, Branch } from '@/lib/db';
import Certificate from '@/components/Certificate';

export default function ReportsPage() {
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [selectedAttempt, setSelectedAttempt] = useState<Attempt | null>(null);
  const [detailAttempt, setDetailAttempt] = useState<Attempt | null>(null);
  const [activeTab, setActiveTab] = useState<'history' | 'matrix'>('history');
  const [branchCompletion, setBranchCompletion] = useState<Record<string, number>>({});

  const fetchReports = async () => {
    const user = db.getCurrentUser();
    setCurrentUser(user);

    const [attemptsData, usersData, evalsData, branchesData] = await Promise.all([
      db.getAttempts(),
      db.getUsers(),
      db.getEvaluations(),
      db.getBranches()
    ]);
    
    // FILTRO IMPORTANTE: Solo evaluamos a quienes deben capacitarse (User y Supervisor)
    // El Encargado de Cumplimiento (admin) no aparece en la matriz
    const usersToEvaluate = usersData.filter(u => u.role === 'user' || u.role === 'supervisor');
    
    let filteredUsers = usersToEvaluate;
    let filteredAttempts = attemptsData;
    let filteredBranches = branchesData;

    if (user && user.role === 'supervisor') {
      filteredUsers = usersData.filter(u => u.branchId === user.branchId);
      filteredAttempts = attemptsData.filter(a => {
        const attemptUser = usersData.find(u => u.id === a.userId);
        return attemptUser?.branchId === user.branchId;
      });
      filteredBranches = branchesData.filter(b => b.id === user.branchId);
    }

    setAttempts(filteredAttempts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    setUsers(filteredUsers);
    setEvaluations(evalsData);
    setBranches(filteredBranches);

    // Calculate completion if supervisor
    if (user && user.role === 'supervisor') {
      const completion: Record<string, number> = {};
      evalsData.forEach(ev => {
        const totalInBranch = filteredUsers.length;
        const finishedInBranch = filteredUsers.filter(u => 
          attemptsData.some(a => a.userId === u.id && a.quizId === ev.id && a.score >= 70)
        ).length;
        completion[ev.id] = totalInBranch > 0 ? (finishedInBranch / totalInBranch) * 100 : 0;
      });
      setBranchCompletion(completion);
    }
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

  const getUserName = (userId: string) => users.find(u => u.id === userId)?.fullName || 'Usuario Desconocido';
  const getQuizName = (quizId: string) => evaluations.find(e => e.id === quizId)?.title || 'Módulo Desconocido';
  const getEvaluation = (quizId: string) => evaluations.find(e => e.id === quizId) || null;
  const getScoreColor = (score: number) => {
    if (score >= 80) return '#10b981';
    if (score >= 50) return '#fbbf24';
    return '#ef4444';
  };

  const getBestScore = (userId: string, quizId: string) => {
    const userAttempts = attempts.filter(a => a.userId === userId && a.quizId === quizId);
    if (userAttempts.length === 0) return null;
    return Math.max(...userAttempts.map(a => a.score));
  };

  const isModuleAccessible = (moduleId: string) => {
    if (!currentUser || currentUser.role === 'admin') return true;
    
    const evaluation = evaluations.find(e => e.id === moduleId);
    if (evaluation?.status === 'closed') return true;

    const branch = branches.find(b => b.id === currentUser.branchId);
    if (branch?.supervisorAuthorized) return true;

    const completion = branchCompletion[moduleId] || 0;
    return completion >= 100;
  };

  const renderDetail = () => {
    if (!detailAttempt) return null;
    const evaluation = getEvaluation(detailAttempt.quizId);
    if (!evaluation) return null;

    const allQuestions = evaluation.questions || [];
    const responses = detailAttempt.responses || [];

    const questionDetails = responses.map((resp, index) => {
      const question = allQuestions.find(q => q.id === resp.questionId);
      if (!question) return null;
      const selectedOption = question.options.find(o => o.id === resp.optionId);
      const isCorrect = selectedOption && selectedOption.weight > 0;
      return { index: index + 1, text: question.text, options: question.options, selectedId: resp.optionId, isCorrect };
    }).filter(Boolean);

    return (
      <div className="modal-overlay" onClick={() => setDetailAttempt(null)}>
        <div className="glass-modal large-modal animate-reveal" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <div>
              <h2>Revisión de Examen</h2>
              <p className="text-muted text-xs">{getUserName(detailAttempt.userId)} • {evaluation.title}</p>
            </div>
            <button className="icon-btn-close" onClick={() => setDetailAttempt(null)}><X size={24} /></button>
          </div>
          <div className="modal-body detail-questions">
            {questionDetails.map((q: any) => (
              <div key={q.index} className={`question-card-premium ${q.isCorrect ? 'correct' : 'wrong'}`}>
                <div className="flex-row justify-between align-center mb-4">
                  <span className="q-index-badge">Pregunta {q.index}</span>
                  <span className={`status-tag ${q.isCorrect ? 'correct' : 'wrong'}`}>
                    {q.isCorrect ? 'Correcta (+1)' : 'Incorrecta (0)'}
                  </span>
                </div>
                <p className="question-text">{q.text}</p>
                <div className="options-list-premium">
                  {q.options.map((opt: any) => {
                    const isSelected = opt.id === q.selectedId;
                    const isRightAnswer = opt.weight > 0;
                    return (
                      <div key={opt.id} className={`opt-row-premium ${isSelected ? (q.isCorrect ? 'selected-correct' : 'selected-wrong') : (isRightAnswer ? 'correct-not-selected' : '')}`}>
                        <div className="flex-row align-center gap-3">
                          <div className={`opt-indicator ${isSelected ? 'active' : ''}`} />
                          <span>{opt.text}</span>
                        </div>
                        {isSelected && (
                          <span className="indicator-icon">
                            {q.isCorrect ? <CheckCircle size={16} /> : <XCircle size={16} />}
                          </span>
                        )}
                        {!isSelected && isRightAnswer && (
                          <span className="text-xs font-700 uppercase" style={{ color: 'var(--accent)' }}>Respuesta Correcta</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="modal-footer" style={{ display: 'flex', justifyContent: 'space-between' }}>
            <button className="btn btn-primary shadow-lg no-print" onClick={() => window.print()}>
              <Printer size={18} /> Imprimir Revisión
            </button>
            <button className="btn btn-secondary no-print" style={{ background: '#f1f5f9', color: '#475569', boxShadow: 'none' }} onClick={() => setDetailAttempt(null)}>
              Cerrar Revisión
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`animate-reveal ${detailAttempt ? 'printing-mode' : ''}`}>
      <header className="flex-row justify-between align-center mb-12 hide-in-print-modal">
        <div>
          <h1>Reportes y Seguimiento</h1>
          <p className="text-muted">
            {currentUser?.role === 'supervisor' 
              ? `Sucursal: ${branches[0]?.name || 'Cargando...'}` 
              : 'Consolidado de cumplimiento normativo y trazabilidad.'}
          </p>
        </div>
        <div className="flex-row gap-3 no-print">
          {currentUser?.role === 'admin' && (
            <button className="btn btn-secondary" onClick={fetchReports} style={{ background: 'white', border: '1px solid #e2e8f0', boxShadow: 'var(--shadow-sm)' }}>
               <RotateCcw size={18} /> Sincronizar
            </button>
          )}
          <button className="btn btn-primary shadow-lg" onClick={() => window.print()}><Download size={18} /> Exportar Reporte</button>
        </div>
      </header>

      <div className="tabs-premium no-print mb-8 hide-in-print-modal">
        <button className={`tab-item ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>
          <List size={18} /> Historial de Exámenes
        </button>
        <button className={`tab-item ${activeTab === 'matrix' ? 'active' : ''}`} onClick={() => setActiveTab('matrix')}>
          <LayoutGrid size={18} /> Matriz de Cumplimiento
        </button>
      </div>

      {activeTab === 'history' ? (
        <div className="premium-card no-padding overflow-hidden animate-reveal stagger-1 hide-in-print-modal">
          <div className="table-responsive">
            <table className="premium-table">
              <thead>
                <tr>
                  <th>Colaborador / Módulo</th>
                  <th>Fecha de Intento</th>
                  <th>Resultado</th>
                  <th className="no-print" style={{ textAlign: 'right', paddingRight: '2.5rem' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map(attempt => (
                  <tr key={attempt.id}>
                    <td>
                      <div className="flex-row align-center gap-3">
                        <div className="avatar-mini">
                          <UserIcon size={14} />
                        </div>
                        <div className="flex-column">
                          <span className="font-800" style={{ color: 'var(--navy-deep)' }}>{getUserName(attempt.userId)}</span>
                          <span className="text-muted" style={{ fontSize: '0.75rem', fontWeight: 600 }}>{getQuizName(attempt.quizId)}</span>
                        </div>
                      </div>
                    </td>
                    <td className="text-muted font-600" style={{ fontSize: '0.85rem' }}>
                      <div className="flex-row align-center gap-2">
                        <Calendar size={14} /> {new Date(attempt.date).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}
                      </div>
                    </td>
                    <td>
                      <div className="flex-row align-center gap-2">
                        <div className="progress-mini-bg">
                          <div className="progress-mini-bar" style={{ width: `${attempt.score}%`, background: getScoreColor(attempt.score) }} />
                        </div>
                        <span className="font-800" style={{ color: getScoreColor(attempt.score), minWidth: '40px' }}>{attempt.score.toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="no-print">
                      <div className="flex-row gap-2 justify-end pr-6">
                        {isModuleAccessible(attempt.quizId) ? (
                          <>
                            <button className="premium-action-btn view" onClick={() => { setDetailAttempt(attempt); setSelectedAttempt(null); }} title="Ver detalles"><Eye size={16} /></button>
                            {attempt.score >= 70 && (
                              <button className="premium-action-btn print" onClick={() => { setSelectedAttempt(attempt); setDetailAttempt(null); setTimeout(() => window.print(), 100); }} title="Imprimir Diploma"><Printer size={16} /></button>
                            )}
                            {currentUser?.role === 'admin' && (
                              <button className="premium-action-btn reset" onClick={() => handleReset(attempt.userId, attempt.quizId, getUserName(attempt.userId))} title="Resetear Intentos"><RotateCcw size={16} /></button>
                            )}
                          </>
                        ) : (
                          <div className="access-locked-pill">
                             Bloqueado ({branchCompletion[attempt.quizId]?.toFixed(0)}%)
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="matrix-view animate-reveal hide-in-print-modal">
          {[...branches, { id: 'unassigned', name: 'Personal General / Sin Sucursal' }].map((branch, bIdx) => {
            const branchUsers = users.filter(u => 
              branch.id === 'unassigned' ? !u.branchId : u.branchId === branch.id
            );
            
            if (branchUsers.length === 0) return null;

            // Filtrar solo las evaluaciones que tienen al menos un usuario asignado o son globales
            const relevantEvals = evaluations.filter(e => 
              !e.assignedCompanyIds || e.assignedCompanyIds.length === 0 || e.assignedCompanyIds.includes(currentUser?.companyId || '')
            );

            return (
              <div key={branch.id} className={`mb-12 animate-reveal stagger-${(bIdx % 3) + 1}`}>
                <div className="branch-header-premium">
                  <div className="branch-icon">
                    <Building2 size={20} />
                  </div>
                  <div className="flex-1">
                    <div className="flex-row justify-between align-end">
                      <div>
                        <h3>{branch.name}</h3>
                        <p className="text-muted text-xs">{branchUsers.length} Colaboradores en este grupo</p>
                      </div>
                      <div className="semaphore-legend flex-row gap-4">
                        <div className="flex-row align-center gap-1 text-xs font-700 text-success"><CheckCircle size={14}/> Cumplido</div>
                        <div className="flex-row align-center gap-1 text-xs font-700 text-error"><AlertCircle size={14}/> Pendiente</div>
                      </div>
                    </div>
                  </div>
                </div>
                {/* ... resto de la tabla se mantiene igual ... */}
                <div className="premium-card no-padding overflow-x-auto shadow-sm">
                  <table className="matrix-table-premium">
                    <thead>
                      <tr>
                        <th className="sticky-col">Colaborador</th>
                        {relevantEvals.map(e => (
                          <th key={e.id} className="text-center">
                            <div className="flex-column align-center">
                              <span className="mb-2 block">{e.title}</span>
                              <div className="summary-pill">
                                {branchUsers.filter(u => (getBestScore(u.id, e.id) || 0) >= 70).length} / {branchUsers.length}
                              </div>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {branchUsers.map(u => (
                        <tr key={u.id}>
                          <td className="sticky-col font-700" style={{ color: 'var(--navy-deep)' }}>
                            <div className="flex-column">
                              <span>{u.fullName}</span>
                              <span className="text-muted" style={{fontSize: '0.65rem'}}>DNI: {u.username}</span>
                            </div>
                          </td>
                          {relevantEvals.map(e => {
                            const score = getBestScore(u.id, e.id);
                            const isPassed = score !== null && score >= 70;
                            
                            return (
                              <td key={e.id} className="text-center p-0">
                                <div className={`semaphore-cell ${isPassed ? 'bg-success-light' : 'bg-error-light'}`}>
                                  {isPassed ? (
                                    <div className="semaphore-content pass">
                                      <CheckCircle size={20} className="mb-1" />
                                      <span className="score-val">{score?.toFixed(0)}%</span>
                                      <span className="status-lbl">CUMPLIDO</span>
                                    </div>
                                  ) : (
                                    <div className="semaphore-content fail">
                                      <AlertCircle size={20} className="mb-1" />
                                      <span className="score-val">{score !== null ? `${score.toFixed(0)}%` : '—'}</span>
                                      <span className="status-lbl">PENDIENTE</span>
                                    </div>
                                  )}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {renderDetail()}
      {selectedAttempt && (
        <div className="print-only">
          <Certificate userName={getUserName(selectedAttempt.userId)} quizTitle={getQuizName(selectedAttempt.quizId)} date={selectedAttempt.date} score={selectedAttempt.score} hash={selectedAttempt.id} />
        </div>
      )}

      <style jsx>{`
        .tabs-premium { display: flex; gap: 1rem; border-bottom: 2px solid #e2e8f0; }
        .tab-item { 
          display: flex; align-items: center; gap: 0.6rem; 
          padding: 1rem 1.5rem; border: none; background: none; 
          font-family: inherit; font-weight: 700; color: #94a3b8; 
          cursor: pointer; position: relative; transition: 0.3s;
          font-size: 0.95rem;
        }
        .tab-item:hover { color: var(--navy-light); }
        .tab-item.active { color: var(--gold-refined); }
        .tab-item.active::after { content: ''; position: absolute; bottom: -2px; left: 0; right: 0; height: 3px; background: var(--gold-refined); border-radius: 99px; }
        
        .branch-header-premium { display: flex; align-items: center; gap: 1rem; margin-bottom: 1.5rem; }
        .branch-icon { width: 42px; height: 42px; background: var(--navy-deep); color: var(--gold-refined); border-radius: 12px; display: flex; align-items: center; justify-content: center; }
        .branch-header-premium h3 { margin: 0; font-size: 1.25rem; font-weight: 800; color: var(--navy-base); }
        
        .matrix-table-premium { width: 100%; border-collapse: collapse; min-width: 800px; }
        .matrix-table-premium th { background: #f8fafc; text-align: left; padding: 1.25rem 1rem; font-size: 0.7rem; font-weight: 800; text-transform: uppercase; border-bottom: 2px solid #e2e8f0; color: #64748b; letter-spacing: 0.05em; }
        .matrix-table-premium td { padding: 0; border-bottom: 1px solid #f1f5f9; vertical-align: stretch; }
        
        .summary-pill {
          background: var(--navy-deep);
          color: white;
          padding: 0.2rem 0.6rem;
          border-radius: 6px;
          font-size: 0.7rem;
          font-weight: 800;
          display: inline-block;
        }

        .semaphore-cell {
          height: 100%;
          min-height: 80px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1rem;
          transition: 0.3s;
        }
        .semaphore-content { display: flex; flex-direction: column; align-items: center; justify-content: center; opacity: 0.8; transition: 0.3s; }
        .semaphore-cell:hover .semaphore-content { opacity: 1; transform: scale(1.1); }
        
        .bg-success-light { background: #f0fdf4; }
        .bg-error-light { background: #fff1f2; }
        
        .semaphore-content.pass { color: #15803d; }
        .semaphore-content.fail { color: #b91c1c; }

        .score-val { font-size: 1.1rem; font-weight: 900; line-height: 1; }
        .status-lbl { font-size: 0.55rem; font-weight: 800; margin-top: 2px; letter-spacing: 0.05em; }

        .text-success { color: #10b981; }
        .text-error { color: #ef4444; }

        .sticky-col { position: sticky; left: 0; background: white; border-right: 2px solid #e2e8f0; z-index: 10; padding: 1.25rem 1rem !important; }
        .text-center { text-align: center; }
        
        .premium-action-btn { 
          width: 36px; height: 36px; 
          border-radius: 10px; border: 1px solid #e2e8f0; 
          background: white; color: #64748b; 
          display: flex; align-items: center; justify-content: center; 
          cursor: pointer; transition: 0.2s; 
        }
        .premium-action-btn:hover { transform: translateY(-2px); box-shadow: var(--shadow-sm); }
        .premium-action-btn.view:hover { background: #eff6ff; color: #2563eb; border-color: #bfdbfe; }
        .premium-action-btn.print:hover { background: #f0fdf4; color: #15803d; border-color: #bbf7d0; }
        .premium-action-btn.reset:hover { background: #fff1f2; color: #e11d48; border-color: #fecaca; }
        
        /* Modal Enhanced */
        .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(2, 6, 23, 0.7); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 1.5rem; }
        
        .glass-modal {
          background: var(--glass-bg);
          backdrop-filter: var(--glass-blur);
          border: 1px solid var(--glass-border);
          border-radius: var(--radius-xl);
          width: 100%;
          box-shadow: var(--shadow-lg);
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }
        .large-modal { max-width: 850px !important; max-height: 90vh; }
        
        .modal-header { padding: var(--space-md) var(--space-xl); border-bottom: 1px solid rgba(0,0,0,0.05); display: flex; justify-content: space-between; align-items: center; background: rgba(255, 255, 255, 0.4); }
        .modal-header h2 { margin: 0; font-size: 1.5rem; letter-spacing: -0.02em; color: var(--navy-deep); }
        
        .icon-btn-close { background: none; border: none; color: #94a3b8; cursor: pointer; transition: 0.2s; padding: 0.5rem; border-radius: 50%; }
        .icon-btn-close:hover { background: #f1f5f9; color: #020617; }
        
        .modal-body { overflow-y: auto; padding: var(--space-xl); }
        
        .question-card-premium { background: rgba(255,255,255,0.4); border: 1px solid var(--glass-border); border-radius: var(--radius-lg); padding: var(--space-lg); margin-bottom: 1.5rem; }
        .question-card-premium.correct { border-left: 6px solid var(--accent); }
        .question-card-premium.wrong { border-left: 6px solid var(--error); }
        
        .q-index-badge { font-size: 0.75rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; }
        .status-tag { padding: 0.25rem 0.6rem; border-radius: 6px; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; }
        .status-tag.correct { background: #dcfce7; color: #15803d; }
        .status-tag.wrong { background: #fee2e2; color: #b91c1c; }
        
        .question-text { font-size: 1.1rem; font-weight: 700; color: var(--navy-deep); margin-bottom: 1.5rem; }
        
        .options-list-premium { display: flex; flex-direction: column; gap: 0.75rem; }
        .opt-row-premium { 
          padding: 1rem 1.25rem; border-radius: 12px; 
          background: rgba(255,255,255,0.6); border: 1px solid #e2e8f0; 
          font-size: 0.95rem; font-weight: 500; color: #475569;
          display: flex; justify-content: space-between; align-items: center;
          transition: 0.2s;
        }
        
        .opt-indicator { width: 10px; height: 10px; border-radius: 50%; border: 2px solid #cbd5e1; }
        .opt-indicator.active { background: var(--gold-refined); border-color: var(--gold-refined); box-shadow: 0 0 0 4px var(--gold-glow); }
        
        .selected-correct { background: #f0fdf4; border-color: #bbf7d0; color: #15803d; font-weight: 700; }
        .selected-wrong { background: #fff1f2; border-color: #fecaca; color: #be123c; font-weight: 700; }
        .correct-not-selected { border: 1px dashed var(--accent); background: rgba(16, 185, 129, 0.05); }
        
        .indicator-icon { display: flex; align-items: center; }
        
        .modal-footer { padding: 1.5rem 2.5rem; border-top: 1px solid rgba(0,0,0,0.05); text-align: right; background: rgba(255,255,255,0.3); }
        
        .avatar-mini { width: 32px; height: 32px; background: var(--navy-light); color: var(--gold-refined); border-radius: 8px; display: flex; align-items: center; justify-content: center; }
        .progress-mini-bg { width: 60px; height: 6px; background: #f1f5f9; border-radius: 99px; overflow: hidden; }
        .progress-mini-bar { height: 100%; border-radius: 99px; transition: 0.5s cubic-bezier(0.16, 1, 0.3, 1); }
        
        .pr-6 { padding-right: 1.5rem; }
        .mb-12 { margin-bottom: 3rem; }

        .access-locked-pill {
          background: #f1f5f9;
          color: #94a3b8;
          padding: 0.35rem 0.75rem;
          border-radius: 8px;
          font-size: 0.75rem;
          font-weight: 700;
          border: 1px dashed #cbd5e1;
        }

        .matrix-lock {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.25rem;
          color: #cbd5e1;
        }
        .matrix-lock span { font-size: 0.65rem; font-weight: 800; }

        @media (max-width: 768px) {
          header.flex-row { flex-direction: column; align-items: flex-start; gap: 1rem; }
          .tabs-premium { flex-wrap: wrap; }
          .tab-item { width: 100%; justify-content: center; }
          .glass-modal { padding: 0; }
          .modal-header { padding: 1.5rem; }
          .modal-body { padding: 1.5rem; }
          .modal-footer { padding: 1rem 1.5rem; }
          .premium-card { padding: 1rem; }
        @media print {
          .no-print { display: none !important; }
          
          /* Modal Print Mode Layout Restructuring */
          .printing-mode .hide-in-print-modal { display: none !important; }
          .printing-mode .glass-modal { position: static; background: none; backdrop-filter: none; padding: 0; }
          .printing-mode .premium-modal, .printing-mode .premium-modal * { visibility: visible; }
          .printing-mode .premium-modal {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            height: auto;
            max-height: none !important;
            margin: 0;
            border: none;
            box-shadow: none;
            overflow: visible !important;
          }
          .printing-mode .modal-body { overflow: visible !important; height: auto; max-height: none !important; padding: 0 !important; }
          .printing-mode .question-card-premium { break-inside: avoid; margin-bottom: 2rem; }
        }
      `}</style>
    </div>
  );
}
