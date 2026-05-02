'use client';
import React, { useState, useEffect } from 'react';
import { db, Evaluation, Question, Option, Company } from '@/lib/db';
import { Plus, Trash2, Edit2, FileText, CheckCircle2, ChevronDown, ChevronUp, FileUp, Save, X, BookOpen, Building2, Eye, EyeOff, Lock, FileDown } from 'lucide-react';

export default function EvaluationsPage() {
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [editingEval, setEditingEval] = useState<Evaluation | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [currentUser, setCurrentUser] = useState<ReturnType<typeof db.getCurrentUser>>(null);
  
  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [studyText, setStudyText] = useState('');
  const [materials, setMaterials] = useState<any[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [shuffleOptions, setShuffleOptions] = useState(false);
  const [limitQuestions, setLimitQuestions] = useState(0);
  const [status, setStatus] = useState<'active' | 'closed'>('active');
  const [assignedCompanyIds, setAssignedCompanyIds] = useState<string[]>([]);
  const [allowAdminView, setAllowAdminView] = useState(false);

  // State para expandir vista de solo lectura (admin)
  const [expandedReadOnly, setExpandedReadOnly] = useState<string | null>(null);

  useEffect(() => {
    const user = db.getCurrentUser();
    setCurrentUser(user);
    
    const fetchData = async () => {
      const [evalsData, companiesData] = await Promise.all([
        db.getEvaluations(),
        db.getCompanies()
      ]);
      setEvaluations(evalsData);
      setCompanies(companiesData);
    };
    fetchData();
  }, []);

  const canEdit = currentUser?.role === 'consultant' || currentUser?.role === 'superadmin';

  const openModal = (evalItem?: Evaluation) => {
    if (evalItem) {
      setEditingEval(evalItem);
      setTitle(evalItem.title);
      setDescription(evalItem.description);
      setStudyText(evalItem.studyText);
      setMaterials(evalItem.materials || []);
      setQuestions([...evalItem.questions]);
      setShuffleQuestions(evalItem.shuffleQuestions);
      setShuffleOptions(evalItem.shuffleOptions);
      setLimitQuestions(evalItem.limitQuestions);
      setStatus(evalItem.status || 'active');
      setAssignedCompanyIds(evalItem.assignedCompanyIds || []);
      setAllowAdminView(evalItem.allowAdminView ?? false);
    } else {
      setEditingEval(null);
      setTitle('');
      setDescription('');
      setStudyText('');
      setMaterials([]);
      setQuestions([]);
      setShuffleQuestions(true);
      setShuffleOptions(true);
      setLimitQuestions(0);
      setStatus('active');
      setAssignedCompanyIds([]);
      setAllowAdminView(false);
    }
    setShowModal(true);
  };

  const toggleCompanyAssignment = (companyId: string) => {
    setAssignedCompanyIds(prev => 
      prev.includes(companyId) 
        ? prev.filter(id => id !== companyId) 
        : [...prev, companyId]
    );
  };

  const addQuestion = () => {
    const newQ: Question = {
      id: Math.random().toString(36).substr(2, 9),
      text: '',
      options: [
        { id: 'o1', text: '', weight: 1 },
        { id: 'o2', text: '', weight: 0 },
        { id: 'o3', text: '', weight: 0 }
      ]
    };
    setQuestions([...questions, newQ]);
  };

  const removeQuestion = (id: string) => {
    setQuestions(questions.filter(q => q.id !== id));
  };

  const updateQuestion = (id: string, text: string) => {
    setQuestions(questions.map(q => q.id === id ? { ...q, text } : q));
  };

  const updateOption = (qId: string, oId: string, text: string, weight: number) => {
    setQuestions(questions.map(q => {
      if (q.id === qId) {
        return {
          ...q,
          options: q.options.map(o => o.id === oId ? { ...o, text, weight } : o)
        };
      }
      return q;
    }));
  };

  const addOption = (qId: string) => {
    setQuestions(questions.map(q => {
      if (q.id === qId) {
        return {
          ...q,
          options: [
            ...q.options,
            { id: Math.random().toString(36).substr(2, 9), text: '', weight: 0 }
          ]
        };
      }
      return q;
    }));
  };

  const removeOption = (qId: string, oId: string) => {
    setQuestions(questions.map(q => {
      if (q.id === qId) {
        return {
          ...q,
          options: q.options.filter(o => o.id !== oId)
        };
      }
      return q;
    }));
  };

  const handleMaterialUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    files.forEach(file => {
      if (file.size > 5 * 1024 * 1024) {
        alert(`El archivo ${file.name} es demasiado grande. Máximo 5MB.`);
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setMaterials(prev => [...prev, {
          name: file.name,
          data: base64,
          type: file.type
        }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeMaterial = (index: number) => {
    setMaterials(materials.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!title) return alert('El título es obligatorio');
    
    const newEval: Evaluation = {
      id: editingEval?.id || Math.random().toString(36).substr(2, 9),
      title,
      description,
      studyText,
      materials,
      questions,
      shuffleQuestions,
      shuffleOptions,
      limitQuestions,
      createdAt: editingEval?.createdAt || new Date().toISOString(),
      status,
      assignedCompanyIds,
      allowAdminView,
    };

    await db.saveEvaluation(newEval);
    const data = await db.getEvaluations();
    setEvaluations(data);
    setShowModal(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Estás seguro de eliminar este módulo?')) {
      await db.deleteEvaluation(id);
      const data = await db.getEvaluations();
      setEvaluations(data);
    }
  };

  const handleToggleStatus = async (evalItem: Evaluation) => {
    const newStatus = evalItem.status === 'active' ? 'closed' : 'active';
    const message = newStatus === 'closed' 
      ? '¿Estás seguro de cerrar este módulo? Los usuarios ya no podrán realizarlo y se habilitarán los reportes para supervisores.'
      : '¿Deseas reactivar este módulo?';
    
    if (confirm(message)) {
      await db.saveEvaluation({ ...evalItem, status: newStatus });
      const data = await db.getEvaluations();
      setEvaluations(data);
    }
  };

  return (
    <div className="admin-page-wrapper">
      <div className="animate-reveal">
        <header className="flex-row justify-between align-center mb-8">
          <div>
            <h1 className="text-white">Módulos de Evaluación</h1>
            <p className="text-muted">
              {canEdit ? 'Gestiona los cursos y cuestionarios de cumplimiento.' : 'Evaluaciones disponibles para tu organización (solo lectura).'}
            </p>
          </div>
          {canEdit && (
            <button className="btn btn-secondary shadow-gold" onClick={() => openModal()}>
              <Plus size={18} /> Nuevo Módulo
            </button>
          )}
        </header>

        {!canEdit && (
          <div className="readonly-banner mb-6">
            🔒 Solo la consultora puede crear o modificar evaluaciones. Aquí puedes ver los módulos disponibles para tus empleados.
          </div>
        )}

        <div className="glass-card table-container animate-reveal stagger-1">
          <div className="table-responsive">
            <table className="glass-table">
              <thead>
                <tr>
                  <th>Módulo</th>
                  <th>Estado</th>
                  {canEdit && <th>Asignación</th>}
                  <th>Contenido</th>
                  <th className="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                  {evaluations.length > 0 ? (
                    evaluations.map((evalItem, idx) => {
                      const isReadOnlyExpanded = expandedReadOnly === evalItem.id;
                      return (
                      <React.Fragment key={evalItem.id}>
                        <tr className={`animate-reveal stagger-${(idx % 3) + 1}`}>
                          <td>
                            <div className="flex-row align-center gap-3">
                              <div className="icon-circle-small">
                                <BookOpen size={14} />
                              </div>
                              <div>
                                <div className="font-800 text-white">{evalItem.title}</div>
                                <div className="text-xs text-muted">{evalItem.questions.length} preguntas</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className={`badge-premium ${evalItem.status === 'active' ? 'active' : 'closed'}`}>
                              {evalItem.status === 'active' ? 'En Curso' : 'Finalizado'}
                            </span>
                          </td>
                          {canEdit && (
                            <td>
                              <div className="flex-row align-center gap-2">
                                <Building2 size={13} style={{ color: 'rgba(197,160,46,0.6)' }} />
                                <span className="text-muted font-700" style={{ fontSize: '0.8rem' }}>
                                  {evalItem.assignedCompanyIds?.length || 0} empresas
                                </span>
                              </div>
                            </td>
                          )}
                          <td>
                            <div className="flex-row gap-2">
                              {evalItem.studyText && <span className="icon-badge-mini" title="Contiene material de estudio">📚</span>}
                              {evalItem.materials?.length > 0 && <span className="icon-badge-mini" title={`${evalItem.materials.length} adjuntos`}>📎</span>}
                              {canEdit && (
                                <span className={`icon-badge-mini ${evalItem.allowAdminView ? 'visible' : 'hidden'}`} title={evalItem.allowAdminView ? 'Visible para admin' : 'Oculto para admin'}>
                                  {evalItem.allowAdminView ? '👁️' : '🔒'}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="text-end">
                            <div className="flex-row justify-end gap-2">
                              {canEdit ? (
                                <>
                                  <button 
                                    className={`action-btn-status ${evalItem.status === 'active' ? 'close' : 'open'}`} 
                                    onClick={() => handleToggleStatus(evalItem)}
                                    title={evalItem.status === 'active' ? 'Cerrar Módulo' : 'Reabrir Módulo'}
                                  >
                                    {evalItem.status === 'active' ? <EyeOff size={14} /> : <Eye size={14} />}
                                  </button>
                                  <button className="action-btn-glass edit" onClick={() => openModal(evalItem)} title="Editar"><Edit2 size={16} /></button>
                                  <button className="action-btn-glass delete" onClick={() => handleDelete(evalItem.id)} title="Eliminar"><Trash2 size={16} /></button>
                                </>
                              ) : (
                                evalItem.allowAdminView ? (
                                  <button 
                                    className="btn-glass btn-xs flex-row align-center gap-2"
                                    onClick={() => setExpandedReadOnly(isReadOnlyExpanded ? null : evalItem.id)}
                                  >
                                    {isReadOnlyExpanded ? <EyeOff size={14} /> : <Eye size={14} />}
                                    <span>{isReadOnlyExpanded ? 'Ocultar' : 'Ver'}</span>
                                  </button>
                                ) : (
                                  <span className="text-muted text-xs italic">🔒 Sin acceso</span>
                                )
                              )}
                            </div>
                          </td>
                        </tr>
                        {/* Sub-fila expandible para modo lectura */}
                        {!canEdit && isReadOnlyExpanded && evalItem.allowAdminView && (
                          <tr className="expand-row">
                            <td colSpan={5}>
                              <div className="readonly-content-wrap animate-reveal">
                                {evalItem.studyText && (
                                  <div className="readonly-block">
                                    <h4 className="readonly-block-title">📚 Material de Estudio</h4>
                                    <pre className="study-text-preview">{evalItem.studyText}</pre>
                                  </div>
                                )}
                                {evalItem.materials?.length > 0 && (
                                  <div className="readonly-block">
                                    <h4 className="readonly-block-title">📎 Archivos Adjuntos</h4>
                                    <div className="readonly-files-list">
                                      {evalItem.materials.map((mat, idx) => (
                                        <a key={idx} href={mat.data} download={mat.name} className="readonly-file-item">
                                          <div className="icon-box-gold-sm"><FileDown size={14} /></div>
                                          <span>{mat.name}</span>
                                        </a>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                {evalItem.questions?.length > 0 && (
                                  <div className="readonly-block">
                                    <h4 className="readonly-block-title">❓ Cuestionario ({evalItem.questions.length} preguntas)</h4>
                                    <div className="readonly-notice mb-4">
                                      <Lock size={12} /> Las respuestas correctas están ocultas para este nivel de acceso.
                                    </div>
                                    <div className="readonly-questions-list">
                                      {evalItem.questions.map((q, qIdx) => (
                                        <div key={q.id} className="readonly-question-item">
                                          <p className="readonly-q-text"><strong>{qIdx + 1}.</strong> {q.text}</p>
                                          <ul className="readonly-options-list">
                                            {q.options.map((o) => (
                                              <li key={o.id} className="readonly-option-item">
                                                <span className="option-dot" /> {o.text}
                                              </li>
                                            ))}
                                          </ul>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={canEdit ? 5 : 4} className="text-center p-8 text-muted">No se encontraron módulos de evaluación.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="glass-modal large-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>{editingEval ? 'Editar Módulo' : 'Nuevo Módulo'}</h2>
                <p className="text-muted text-xs">Asegúrate de guardar los cambios antes de salir.</p>
              </div>
              <button className="icon-btn-close" onClick={() => setShowModal(false)}><X size={24} /></button>
            </div>
            
            <div className="modal-body">
              <div className="tabs-container">
                <section className="form-section">
                  <h3>Información General</h3>
                  <div className="form-group mb-4">
                    <label className="label-sm">Título del Módulo</label>
                    <input className="input-premium" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej: Prevención de Lavado 2026" />
                  </div>
                  <div className="form-group">
                    <label className="label-sm">Descripción Corta</label>
                    <textarea className="input-premium" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="Breve resumen del contenido..." />
                  </div>
                </section>

                <section className="form-section assignment-section">
                  <div className="flex-row align-center gap-2 mb-4">
                    <Building2 size={20} style={{ color: 'var(--gold-refined)' }} />
                    <h3>Asignación de Empresas</h3>
                  </div>
                  <p className="text-muted text-xs mb-4">Selecciona qué empresas cliente podrán visualizar y realizar esta evaluación.</p>
                  <div className="companies-assignment-grid">
                    {companies.map(company => (
                      <label key={company.id} className={`company-check-card ${assignedCompanyIds.includes(company.id) ? 'selected' : ''}`}>
                        <input 
                          type="checkbox" 
                          style={{ display: 'none' }} 
                          checked={assignedCompanyIds.includes(company.id)} 
                          onChange={() => toggleCompanyAssignment(company.id)} 
                        />
                        <div className="check-indicator">
                          {assignedCompanyIds.includes(company.id) && <CheckCircle2 size={16} />}
                        </div>
                        <span className="company-name">{company.name}</span>
                      </label>
                    ))}
                  </div>
                  {companies.length === 0 && (
                    <p className="text-center py-4 text-muted text-sm">No hay empresas creadas para asignar.</p>
                  )}

                  {/* ── Permiso de solo lectura para el Encargado de Cumplimiento ── */}
                  <div className="admin-view-permission-box">
                    <div className="flex-row align-center gap-3">
                      <div className={`permission-icon-box ${allowAdminView ? 'on' : 'off'}`}>
                        {allowAdminView ? <Eye size={18} /> : <EyeOff size={18} />}
                      </div>
                      <div className="flex-column" style={{ flex: 1 }}>
                        <span className="permission-title">Acceso del Encargado de Cumplimiento</span>
                        <span className="permission-desc">Si está activo, el Enc. de Cumplimiento podrá ver el material de estudio y las preguntas en modo solo lectura. Las respuestas correctas permanecen ocultas.</span>
                      </div>
                      <label className="permission-toggle-wrapper">
                        <input
                          type="checkbox"
                          checked={allowAdminView}
                          onChange={(e) => setAllowAdminView(e.target.checked)}
                          style={{ display: 'none' }}
                        />
                        <div className={`permission-toggle-track ${allowAdminView ? 'on' : ''}`}>
                          <div className="permission-toggle-thumb" />
                        </div>
                      </label>
                    </div>
                  </div>
                </section>

                <section className="form-section">
                  <h3>Material de Estudio (Texto)</h3>
                  <div className="form-group">
                    <label className="label-sm">Contenido Educativo (Markdown)</label>
                    <textarea 
                      className="input-premium markdown-editor" 
                      value={studyText} 
                      onChange={(e) => setStudyText(e.target.value)} 
                      placeholder="Escribe el contenido del curso aquí..." 
                      rows={6} 
                    />
                  </div>
                </section>

                <section className="form-section">
                  <h3>Documentos del Módulo</h3>
                  <div className="form-group">
                    <label className="label-sm">Subir PDFs o Presentaciones (Máximo 5MB por archivo)</label>
                    <div className="flex-column gap-3">
                      <div 
                        className="upload-dropzone"
                        onClick={() => document.getElementById('material-upload-input')?.click()}
                      >
                        <FileUp size={24} className="mb-2" />
                        <p className="font-800 text-xs">HAGA CLIC PARA CARGAR ARCHIVOS</p>
                        <p className="text-muted" style={{ fontSize: '0.65rem' }}>PDF, PPT, DOCX aceptados (Max 5MB)</p>
                        <input 
                          type="file" 
                          id="material-upload-input" 
                          hidden 
                          multiple 
                          accept=".pdf,.ppt,.pptx,.doc,.docx"
                          onChange={handleMaterialUpload}
                        />
                      </div>

                      {materials.length > 0 && (
                        <div className="materials-list-modern">
                          {materials.map((mat, idx) => (
                            <div key={idx} className="material-item-row">
                              <div className="flex-row align-center gap-3">
                                <div className="icon-box-gold-sm">
                                  <FileText size={14} />
                                </div>
                                <span className="material-file-name">{mat.name}</span>
                              </div>
                              <button 
                                className="action-btn text-error" 
                                onClick={() => removeMaterial(idx)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </section>

                <section className="form-section integrity-settings">
                  <div className="flex-row justify-between align-center mb-4">
                    <h3>Ajustes de Integridad</h3>
                    <div className="flex-row align-center gap-2">
                      <span className="text-xs font-800 text-muted">ESTADO DEL MÓDULO:</span>
                      <select 
                        className="input-premium py-1 w-auto" 
                        value={status} 
                        onChange={(e) => setStatus(e.target.value as 'active' | 'closed')}
                      >
                        <option value="active">Activo (En Curso)</option>
                        <option value="closed">Cerrado (Finalizado)</option>
                      </select>
                    </div>
                  </div>
                  <div className="integrity-grid">
                    <div className="flex-row gap-4 flex-1">
                      <label className="toggle-label">
                        <input type="checkbox" checked={shuffleQuestions} onChange={(e) => setShuffleQuestions(e.target.checked)} />
                        <span>Barajar preguntas</span>
                      </label>
                      <label className="toggle-label">
                        <input type="checkbox" checked={shuffleOptions} onChange={(e) => setShuffleOptions(e.target.checked)} />
                        <span>Barajar opciones</span>
                      </label>
                    </div>
                    <div className="form-group mb-0 flex-1">
                      <label className="label-sm">Preguntas a mostrar (0 = Todas)</label>
                      <input type="number" className="input-premium" value={limitQuestions} onChange={(e) => setLimitQuestions(parseInt(e.target.value) || 0)} min="0" max={questions.length} />
                    </div>
                  </div>
                </section>

                <section className="form-section" style={{ borderBottom: 'none' }}>
                  <div className="flex-row justify-between align-center mb-6">
                    <h3>Preguntas del Cuestionario</h3>
                    <button className="btn btn-secondary btn-sm" onClick={addQuestion}><Plus size={14} /> Añadir Pregunta</button>
                  </div>
                  
                  <div className="questions-list">
                    {questions.map((q, qIndex) => (
                      <div key={q.id} className="question-builder-item">
                        <div className="flex-row justify-between align-center mb-6">
                          <div className="flex-row align-center gap-3">
                            <span className="q-badge">{qIndex + 1}</span>
                            <span className="q-number">Configuración de Pregunta</span>
                          </div>
                          <button className="action-btn text-error" onClick={() => removeQuestion(q.id)} title="Eliminar Pregunta"><Trash2 size={16} /></button>
                        </div>
                        
                        <div className="form-group mb-6">
                          <label className="label-sm">Enunciado</label>
                          <input className="input-premium" value={q.text} onChange={(e) => updateQuestion(q.id, e.target.value)} placeholder="Escribe la pregunta aquí..." />
                        </div>
                        
                        <div className="options-grid">
                          <label className="label-sm">Opciones de Respuesta</label>
                          {q.options.map((o) => (
                            <div key={o.id} className="option-row">
                              <input className="input-premium" style={{ fontSize: '0.9rem' }} value={o.text} onChange={(e) => updateOption(q.id, o.id, e.target.value, o.weight)} placeholder="Texto de la opción..." />
                              <select 
                                className="input-premium w-auto" 
                                style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                                value={o.weight} 
                                onChange={(e) => updateOption(q.id, o.id, o.text, parseFloat(e.target.value))}
                              >
                                <option value="1">Correcta</option>
                                <option value="0.5">Parcial</option>
                                <option value="0">Incorrecta</option>
                              </select>
                              <button className="icon-btn text-error" onClick={() => removeOption(q.id, o.id)} title="Quitar Opción"><Trash2 size={14} /></button>
                            </div>
                          ))}
                          <button className="btn-ghost-sm mt-2" onClick={() => addOption(q.id)}><Plus size={14} /> Nueva Opción</button>
                        </div>
                      </div>
                    ))}
                    {questions.length === 0 && (
                      <div className="empty-state">
                        <FileText size={48} className="mb-4" />
                        <p>No hay preguntas definidas aún para este módulo.</p>
                        <button className="btn btn-secondary btn-sm mt-4" onClick={addQuestion}>Crear primera pregunta</button>
                      </div>
                    )}
                  </div>
                </section>
              </div>
            </div>

            <div className="modal-footer flex-row gap-3 justify-end">
              <button className="btn btn-secondary" style={{ background: '#f1f5f9', color: '#475569', boxShadow: 'none' }} onClick={() => setShowModal(false)}>Cancelar</button>
              <button className="btn btn-primary shadow-lg shadow-gold" onClick={handleSave}><Save size={18} /> Guardar Módulo Completo</button>
            </div>
          </div>
        </div>
      )}


      <style jsx>{`
        .admin-page-wrapper {
          min-height: 100vh;
          background: var(--navy-deep);
          color: white;
          padding: 2.5rem;
        }

        .text-muted { color: rgba(255, 255, 255, 0.4); font-size: 0.85rem; }
        .mb-10 { margin-bottom: 2.5rem; }
        .mb-8 { margin-bottom: 2rem; }
        .mb-6 { margin-bottom: 1.5rem; }
        .mb-4 { margin-bottom: 1rem; }
        .text-white { color: white; }
        .text-end { text-align: right; }

        .glass-card {
          background: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 20px;
          padding: 2rem;
          margin-bottom: 2rem;
        }

        .glass-table { width: 100%; border-collapse: collapse; }
        .glass-table th { text-align: left; padding: 1.25rem 1.5rem; font-size: 0.75rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: rgba(255, 255, 255, 0.3); border-bottom: 1px solid rgba(255, 255, 255, 0.05); }
        .glass-table td { padding: 1.25rem 1.5rem; border-bottom: 1px solid rgba(255, 255, 255, 0.02); font-size: 0.9rem; vertical-align: middle; }
        .glass-table tr:not(.expand-row):hover { background: rgba(255, 255, 255, 0.02); }

        .icon-circle-small { width: 28px; height: 28px; border-radius: 8px; background: rgba(197, 160, 46, 0.1); color: var(--gold-refined); display: flex; align-items: center; justify-content: center; }

        .badge-premium { padding: 0.35rem 0.75rem; border-radius: 8px; font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.02em; display: inline-block; }
        .badge-premium.active { background: rgba(16, 185, 129, 0.1); color: var(--accent); }
        .badge-premium.closed { background: rgba(255, 255, 255, 0.05); color: rgba(255, 255, 255, 0.5); }

        .action-btn-glass { width: 34px; height: 34px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.05); background: rgba(255, 255, 255, 0.03); color: rgba(255, 255, 255, 0.3); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.3s; }
        .action-btn-glass:hover { transform: translateY(-2px); border-color: rgba(255, 255, 255, 0.1); color: white; }
        .action-btn-glass.delete:hover { background: rgba(239, 68, 68, 0.1); color: #ef4444; border-color: rgba(239, 68, 68, 0.2); }

        .expand-row td { background: rgba(0,0,0,0.2); padding: 0; border: none; }
        .readonly-content-wrap { padding: 2.5rem; border-left: 4px solid var(--gold-refined); background: rgba(255,255,255,0.01); }
        .readonly-block { margin-bottom: 2rem; }
        .readonly-block-title { font-size: 0.8rem; font-weight: 800; color: var(--gold-refined); text-transform: uppercase; margin-bottom: 1.25rem; letter-spacing: 0.05em; }
        .study-text-preview { background: rgba(255,255,255,0.03); padding: 1.5rem; border-radius: 12px; color: rgba(255,255,255,0.8); font-family: inherit; font-size: 0.9rem; white-space: pre-wrap; line-height: 1.7; border: 1px solid rgba(255,255,255,0.05); }
        .readonly-files-list { display: flex; gap: 1rem; flex-wrap: wrap; }
        .readonly-file-item { display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 1.25rem; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; color: white; text-decoration: none; transition: 0.2s; }
        .readonly-file-item:hover { background: rgba(255,255,255,0.08); border-color: var(--gold-refined); color: var(--gold-refined); }
        
        .readonly-question-item { margin-bottom: 1.5rem; padding: 1.5rem; background: rgba(255,255,255,0.02); border-radius: 16px; border: 1px solid rgba(255,255,255,0.03); }
        .readonly-q-text { color: white; font-size: 0.95rem; margin-bottom: 1rem; font-weight: 700; line-height: 1.5; }
        .readonly-options-list { list-style: none; padding: 0; display: grid; gap: 0.6rem; }
        .readonly-option-item { display: flex; align-items: center; gap: 0.75rem; color: rgba(255,255,255,0.5); font-size: 0.9rem; }
        .option-dot { width: 6px; height: 6px; background: var(--gold-refined); border-radius: 50%; opacity: 0.3; }
        .readonly-notice { display: flex; align-items: center; gap: 0.5rem; font-size: 0.75rem; color: rgba(255,255,255,0.3); font-style: italic; margin-bottom: 1.5rem; }

        .modal-overlay { position: fixed; inset: 0; background: rgba(2, 6, 23, 0.9); backdrop-filter: blur(12px); z-index: 1000; display: flex; justify-content: center; align-items: flex-start; padding: 2rem 1.5rem; overflow-y: auto; }
        .glass-modal { background: #ffffff; border-radius: 32px; width: 100%; box-shadow: 0 50px 100px rgba(0,0,0,0.6); display: flex; flex-direction: column; color: var(--navy-deep); overflow: hidden; }
        .large-modal { max-width: 1000px; }
        .modal-header { padding: 2rem 3rem; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center; background: #f8fafc; }
        .modal-header h2 { margin: 0; font-size: 1.8rem; font-weight: 800; color: var(--navy-deep); letter-spacing: -0.02em; }
        .icon-btn-close { background: #f1f5f9; border: none; color: #94a3b8; cursor: pointer; transition: 0.2s; padding: 0.6rem; border-radius: 14px; }
        .icon-btn-close:hover { background: #e2e8f0; color: #0f172a; }
        .modal-body { padding: 3rem; }
        .form-section { margin-bottom: 3rem; padding-bottom: 2rem; border-bottom: 1px solid #f1f5f9; }
        .form-section h3 { margin: 0; font-size: 1.25rem; font-weight: 800; color: var(--navy-deep); margin-bottom: 1.75rem; }
        .label-sm { color: #475569; font-weight: 800; margin-bottom: 0.75rem; display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; }

        .input-premium { width: 100%; padding: 1rem 1.5rem; background: #f8fafc; border: 2px solid #e2e8f0; border-radius: 16px; color: var(--navy-deep); font-size: 1rem; transition: 0.3s; }
        .input-premium:focus { outline: none; border-color: var(--gold-refined); background: white; box-shadow: 0 0 0 4px rgba(197, 160, 46, 0.1); }

        .companies-assignment-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 1.25rem; }
        .company-check-card { display: flex; align-items: center; gap: 1rem; padding: 1.25rem; background: #f8fafc; border: 2px solid #e2e8f0; border-radius: 18px; cursor: pointer; transition: 0.2s; }
        .company-check-card:hover { border-color: var(--gold-refined); background: white; }
        .company-check-card.selected { border-color: var(--gold-refined); background: var(--gold-glow); }
        .check-indicator { width: 22px; height: 22px; border-radius: 8px; border: 2px solid #cbd5e1; background: white; display: flex; align-items: center; justify-content: center; color: var(--gold-refined); }
        .selected .check-indicator { border-color: var(--gold-refined); background: var(--gold-refined); color: white; }
          transform: translateY(-2px);
        }

        .materials-list-modern {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
          margin-top: 1rem;
        }
        .material-item-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.75rem 1rem;
          background: white;
          border-radius: 12px;
          border: 1px solid #e2e8f0;
          box-shadow: 0 2px 4px rgba(0,0,0,0.02);
          animation: slideIn 0.3s ease-out;
        }
        @keyframes slideIn { from { opacity: 0; transform: translateX(-10px); } to { opacity: 1; transform: translateX(0); } }
        
        .material-file-name { font-size: 0.85rem; font-weight: 700; color: var(--navy-deep); }
        .icon-box-gold-sm { background: var(--gold-glow); color: var(--gold-refined); padding: 0.4rem; border-radius: 8px; }

        .markdown-editor { font-family: 'Monaco', monospace; line-height: 1.6; }
        .shadow-lg { box-shadow: var(--shadow-lg); }

        .status-tag {
          padding: 0.2rem 0.6rem;
          border-radius: 4px;
          font-size: 0.65rem;
          font-weight: 800;
          text-transform: uppercase;
        }
        .status-tag.active { background: #dcfce7; color: #15803d; }
        .status-tag.closed { background: #f1f5f9; color: #64748b; }

        .btn-status-toggle {
          padding: 0.5rem 0.875rem;
          border-radius: 8px;
          font-size: 0.75rem;
          font-weight: 700;
          border: 1px solid #e2e8f0;
          background: white;
          cursor: pointer;
          transition: 0.2s;
        }
        .btn-status-toggle.close:hover { background: #fee2e2; color: #ef4444; border-color: #ef4444; }
        .btn-status-toggle.open:hover { background: #dcfce7; color: #15803d; border-color: #15803d; }

        .readonly-banner {
          display: flex; align-items: center; gap: 0.75rem;
          background: rgba(251,191,36,0.08); border: 1px solid rgba(251,191,36,0.2);
          color: rgba(251,191,36,0.9); border-radius: 12px;
          padding: 0.875rem 1.25rem; font-size: 0.875rem; font-weight: 600;
        }
        .readonly-badge {
          display: inline-flex; align-items: center; gap: 0.3rem;
          background: rgba(100,116,139,0.1); color: #94a3b8;
          border: 1px solid rgba(100,116,139,0.2);
          padding: 0.3rem 0.7rem; border-radius: 99px; font-size: 0.7rem; font-weight: 700;
        }
        
        .py-1 { padding-top: 0.5rem; padding-bottom: 0.5rem; }

        .status-pill-premium.admin-view-on { background: rgba(99,102,241,0.1); color: #6366f1; border: 1px solid rgba(99,102,241,0.2); }

        /* Admin permission toggle in modal */
        .admin-view-permission-box {
          margin-top: 1.5rem;
          padding: 1.25rem 1.5rem;
          background: linear-gradient(135deg, rgba(99,102,241,0.06), rgba(139,92,246,0.06));
          border: 1.5px solid rgba(99,102,241,0.2);
          border-radius: 16px;
        }
        .permission-icon-box {
          width: 40px; height: 40px; border-radius: 12px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
          transition: 0.3s;
        }
        .permission-icon-box.on { background: rgba(99,102,241,0.15); color: #6366f1; }
        .permission-icon-box.off { background: rgba(100,116,139,0.1); color: #94a3b8; }
        .permission-title { font-size: 0.9rem; font-weight: 800; color: var(--navy-deep); }
        .permission-desc { font-size: 0.75rem; color: #64748b; margin-top: 0.2rem; line-height: 1.4; }
        .permission-toggle-wrapper { cursor: pointer; flex-shrink: 0; }
        .permission-toggle-track {
          width: 48px; height: 26px; border-radius: 99px;
          background: #e2e8f0; position: relative;
          transition: background 0.3s;
        }
        .permission-toggle-track.on { background: #6366f1; }
        .permission-toggle-thumb {
          width: 20px; height: 20px; border-radius: 50%; background: white;
          position: absolute; top: 3px; left: 3px;
          transition: transform 0.3s cubic-bezier(0.4,0,0.2,1);
          box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        }
        .permission-toggle-track.on .permission-toggle-thumb { transform: translateX(22px); }

        /* Admin read-only panel on eval cards */
        .admin-readonly-section {
          margin-top: 1.25rem;
          border-top: 1px solid rgba(99,102,241,0.15);
          padding-top: 1rem;
        }
        .admin-readonly-toggle {
          display: flex; align-items: center; gap: 0.6rem;
          background: rgba(99,102,241,0.08);
          border: 1px solid rgba(99,102,241,0.2);
          color: #6366f1;
          border-radius: 99px;
          padding: 0.55rem 1.2rem;
          font-size: 0.8rem; font-weight: 800;
          cursor: pointer; transition: 0.2s;
          text-transform: uppercase; letter-spacing: 0.05em;
        }
        .admin-readonly-toggle:hover {
          background: rgba(99,102,241,0.15);
          transform: translateY(-1px);
        }
        .readonly-content {
          margin-top: 1.25rem;
          display: flex; flex-direction: column; gap: 1.25rem;
          animation: fadeIn 0.3s ease;
        }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
        .readonly-block {
          background: rgba(99,102,241,0.04);
          border: 1px solid rgba(99,102,241,0.1);
          border-radius: 16px;
          padding: 1.25rem 1.5rem;
        }
        .readonly-block-title {
          font-size: 0.8rem; font-weight: 800;
          text-transform: uppercase; letter-spacing: 0.05em;
          color: #6366f1; margin-bottom: 0.875rem;
        }
        .readonly-notice {
          display: inline-flex; align-items: center; gap: 0.4rem;
          background: rgba(100,116,139,0.08);
          border: 1px solid rgba(100,116,139,0.15);
          color: #64748b; border-radius: 8px;
          padding: 0.35rem 0.75rem; font-size: 0.7rem; font-weight: 700;
          margin-bottom: 1rem;
        }
        .study-text-preview {
          white-space: pre-wrap; word-break: break-word;
          font-family: inherit; font-size: 0.875rem;
          line-height: 1.7; color: #334155; margin: 0;
          max-height: 240px; overflow-y: auto;
        }
        .readonly-files-list { display: flex; flex-direction: column; gap: 0.5rem; }
        .readonly-file-item {
          display: flex; align-items: center; gap: 0.75rem;
          padding: 0.6rem 1rem;
          background: white; border: 1px solid #e2e8f0;
          border-radius: 10px; text-decoration: none;
          color: var(--navy-deep); font-size: 0.85rem; font-weight: 700;
          transition: 0.2s;
        }
        .readonly-file-item:hover { border-color: #6366f1; background: rgba(99,102,241,0.04); color: #6366f1; }
        .readonly-questions-list { display: flex; flex-direction: column; gap: 1.25rem; }
        .readonly-question-item {
          background: white; border: 1px solid #e2e8f0;
          border-radius: 12px; padding: 1rem 1.25rem;
        }
        .readonly-q-text {
          font-size: 0.9rem; font-weight: 700;
          color: var(--navy-deep); margin-bottom: 0.75rem; line-height: 1.5;
        }
        .readonly-q-num {
          display: inline-flex; align-items: center; justify-content: center;
          background: var(--navy-deep); color: white;
          width: 22px; height: 22px; border-radius: 6px;
          font-size: 0.7rem; font-weight: 900;
          margin-right: 0.5rem; flex-shrink: 0;
        }
        .readonly-options-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.4rem; }
        .readonly-option-item {
          display: flex; align-items: center; gap: 0.6rem;
          font-size: 0.85rem; color: #475569; padding: 0.4rem 0;
        }
        .option-dot {
          width: 7px; height: 7px; border-radius: 50%;
          background: #cbd5e1; flex-shrink: 0;
        }

        @media (max-width: 768px) {
          .admin-page-wrapper { padding: 0.5rem; }
          header.flex-row { flex-direction: column; align-items: flex-start; gap: 1rem; }
          .grid-layout { grid-template-columns: 1fr; }
          .premium-card { padding: 1.5rem; }
          .modal-header { padding: 1.5rem; }
          .modal-body { padding: 1.5rem; }
          .eval-footer { flex-direction: column; align-items: flex-start; }
          .card-actions { width: 100%; justify-content: flex-end; margin-top: 1rem; }
          .eval-card-header .flex-row { flex-direction: column; align-items: flex-start; }
          .admin-view-permission-box { padding: 1rem; }
          .permission-desc { display: none; }
        }
      `}</style>
    </div>
  );
}
