'use client';
import { useState, useEffect } from 'react';
import { db, Evaluation, Question, Option } from '@/lib/db';
import { Plus, Trash2, Edit2, FileText, CheckCircle2, ChevronDown, ChevronUp, FileUp, Save, X } from 'lucide-react';

export default function EvaluationsPage() {
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [editingEval, setEditingEval] = useState<Evaluation | null>(null);
  const [showModal, setShowModal] = useState(false);
  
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

  useEffect(() => {
    const fetchEvaluations = async () => {
      const data = await db.getEvaluations();
      setEvaluations(data);
    };
    fetchEvaluations();
  }, []);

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
    }
    setShowModal(true);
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
      status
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
    <div className="animate-reveal">
      <div className="flex-row justify-between align-center mb-8">
        <div>
          <h1>Módulos de Evaluación</h1>
          <p className="text-muted">Gestiona los cursos y cuestionarios de cumplimiento.</p>
        </div>
        <button className="btn btn-secondary" onClick={() => openModal()}>
          <Plus size={18} /> Nuevo Módulo
        </button>
      </div>

      <div className="grid-layout">
        {evaluations.map((evalItem) => (
          <div key={evalItem.id} className="premium-card animate-reveal">
            <div className="eval-card-header">
              <div className="flex-row gap-4 align-center">
                <div className="icon-box-gold">
                  <FileText size={24} />
                </div>
                <div>
                  <div className="flex-row align-center gap-2">
                    <h3>{evalItem.title}</h3>
                    <span className={`status-tag ${evalItem.status}`}>
                      {evalItem.status === 'active' ? 'En Curso' : 'Finalizado'}
                    </span>
                  </div>
                  <p className="text-muted">{evalItem.questions.length} preguntas registradas</p>
                </div>
              </div>
              <div className="card-actions">
                {evalItem.status === 'active' ? (
                  <button className="btn-status-toggle close" onClick={() => handleToggleStatus(evalItem)}>Cerrar Módulo</button>
                ) : (
                  <button className="btn-status-toggle open" onClick={() => handleToggleStatus(evalItem)}>Reabrir</button>
                )}
                <button className="action-btn" onClick={() => openModal(evalItem)} title="Editar"><Edit2 size={16} /></button>
                <button className="action-btn" style={{ color: 'var(--error)' }} onClick={() => handleDelete(evalItem.id)} title="Eliminar"><Trash2 size={16} /></button>
              </div>
            </div>
            
            <p className="eval-desc">{evalItem.description}</p>
            
            <div className="eval-footer mt-6 flex-row flex-wrap gap-2">
              <span className={`status-pill-premium ${evalItem.studyText ? 'active' : ''}`}>
                📚 Material Texto
              </span>
              <span className={`status-pill-premium ${evalItem.materials?.length ? 'active' : ''}`}>
                📎 {evalItem.materials?.length ? `${evalItem.materials.length} Archivo(s)` : 'Sin adjuntos'}
              </span>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="glass-modal large-modal animate-reveal" onClick={(e) => e.stopPropagation()}>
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
              <button className="btn btn-primary shadow-lg" onClick={handleSave}><Save size={18} /> Guardar Módulo Completo</button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .grid-layout { display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: var(--space-lg); }
        .eval-desc { font-size: 0.95rem; color: #64748b; margin-top: 1rem; line-height: 1.5; min-height: 3rem; }
        
        .modal-overlay {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(2, 6, 23, 0.7);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 1.5rem;
        }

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

        .large-modal { max-width: 950px !important; max-height: 94vh; }

        .modal-header {
          padding: var(--space-md) var(--space-xl);
          border-bottom: 1px solid rgba(0, 0, 0, 0.05);
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: rgba(255, 255, 255, 0.4);
        }

        .modal-header h2 { margin: 0; font-size: 1.5rem; letter-spacing: -0.02em; color: var(--navy-deep); }

        .icon-btn-close {
          background: none;
          border: none;
          color: #94a3b8;
          cursor: pointer;
          transition: 0.2s;
          padding: 0.5rem;
          border-radius: 50%;
        }
        .icon-btn-close:hover { background: #f1f5f9; color: #020617; }

        .modal-body { overflow-y: auto; padding: var(--space-xl); }
        .form-section { margin-bottom: var(--space-xl); border-bottom: 1px solid rgba(0,0,0,0.05); padding-bottom: var(--space-xl); }
        .form-section h3 { margin-bottom: var(--space-md); font-size: 1.1rem; font-weight: 800; color: var(--navy-deep); display: flex; align-items: center; gap: 0.5rem; }
        
        .label-sm { font-size: 0.75rem; font-weight: 800; color: #64748b; margin-bottom: 0.5rem; display: block; text-transform: uppercase; letter-spacing: 0.05em; }

        .input-premium {
          width: 100%;
          padding: 0.875rem 1.25rem;
          background: rgba(255, 255, 255, 1);
          border: 1px solid #e2e8f0;
          border-radius: var(--radius-md);
          font-family: inherit;
          font-size: 0.95rem;
          transition: 0.2s;
        }
        .input-premium option {
          background-color: white;
          color: var(--navy-deep);
        }
        .input-premium:focus {
          outline: none;
          border-color: var(--gold-refined);
          box-shadow: 0 0 0 3px rgba(197, 160, 46, 0.15);
          background: white;
        }

        .status-pill-premium {
          padding: 0.4rem 0.75rem;
          background: #f1f5f9;
          border-radius: 99px;
          font-size: 0.7rem;
          font-weight: 800;
          color: #94a3b8;
          transition: 0.3s;
          text-transform: uppercase;
          letter-spacing: 0.02em;
        }
        .status-pill-premium.active { background: var(--gold-glow); color: var(--gold-refined); border: 1px solid rgba(197, 160, 46, 0.2); }

        .question-builder-item { 
          background: rgba(255,255,255,0.4); 
          border: 1px solid var(--glass-border); 
          margin-bottom: var(--space-md); 
          border-radius: var(--radius-lg); 
          padding: var(--space-lg);
          transition: 0.3s;
        }
        .question-builder-item:hover {
          border-color: var(--gold-refined);
          background: rgba(255,255,255,0.6);
          box-shadow: var(--shadow-md);
        }

        .q-badge {
          background: var(--navy-deep);
          color: white;
          width: 24px; height: 24px;
          border-radius: 6px;
          display: flex; align-items: center; justify-content: center;
          font-size: 0.75rem; font-weight: 800;
        }
        .q-number { font-weight: 800; color: var(--navy-deep); font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.02em; }
        
        .options-grid { display: grid; gap: 0.75rem; margin-top: 1rem; }
        .option-row { display: grid; grid-template-columns: 1fr auto auto; gap: 0.75rem; align-items: center; }
        
        .btn-ghost-sm { background: none; border: 1px dashed #cbd5e1; color: #64748b; padding: 0.6rem; border-radius: 10px; font-size: 0.8rem; font-weight: 700; cursor: pointer; transition: 0.2s; }
        .btn-ghost-sm:hover { border-color: var(--gold-refined); color: var(--gold-refined); background: var(--gold-glow); }
        
        .modal-footer { padding: var(--space-md) var(--space-xl); border-top: 1px solid rgba(0,0,0,0.05); text-align: right; background: rgba(255,255,255,0.3); }
        
        .integrity-settings { 
          background: linear-gradient(to right, rgba(15, 23, 42, 0.03), transparent); 
          padding: var(--space-lg); 
          border-radius: var(--radius-lg); 
          border: 1px solid var(--glass-border); 
        }
        .integrity-grid { display: flex; flex-wrap: wrap; gap: var(--space-xl); align-items: flex-end; }
        .toggle-label { display: flex; align-items: center; gap: 0.75rem; cursor: pointer; font-size: 0.95rem; font-weight: 600; color: #334155; }
        .toggle-label input { width: 1.25rem; height: 1.25rem; accent-color: var(--gold-refined); }
        
        .empty-state {
          padding: var(--space-xl);
          display: flex; flex-direction: column; align-items: center;
          color: #94a3b8;
          background: rgba(0,0,0,0.02);
          border-radius: var(--radius-lg);
          border: 2px dashed #e2e8f0;
        }

        .flex-wrap { flex-wrap: wrap; }
        .gap-2 { gap: 0.5rem; }
        .w-auto { width: auto; }
        
        .upload-dropzone {
          padding: 2rem;
          border: 2px dashed #e2e8f0;
          border-radius: var(--radius-lg);
          text-align: center;
          cursor: pointer;
          transition: 0.3s;
          background: rgba(255,255,255,0.4);
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        .upload-dropzone:hover {
          border-color: var(--gold-refined);
          background: var(--gold-glow);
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
        
        .py-1 { padding-top: 0.5rem; padding-bottom: 0.5rem; }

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
        }
      `}</style>
    </div>
  );
}
