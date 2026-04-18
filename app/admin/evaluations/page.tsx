'use client';
import { useState, useEffect } from 'react';
import { db, Evaluation, Question, Option } from '@/lib/db';
import { Plus, Trash2, Edit2, FileText, CheckCircle2, ChevronDown, ChevronUp, FileUp, Save } from 'lucide-react';

export default function EvaluationsPage() {
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [editingEval, setEditingEval] = useState<Evaluation | null>(null);
  const [showModal, setShowModal] = useState(false);
  
  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [studyText, setStudyText] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [shuffleOptions, setShuffleOptions] = useState(false);
  const [limitQuestions, setLimitQuestions] = useState(0);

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
      setPdfUrl(evalItem.pdfUrl || '');
      setQuestions([...evalItem.questions]);
      setShuffleQuestions(evalItem.shuffleQuestions);
      setShuffleOptions(evalItem.shuffleOptions);
      setLimitQuestions(evalItem.limitQuestions);
    } else {
      setEditingEval(null);
      setTitle('');
      setDescription('');
      setStudyText('');
      setPdfUrl('');
      setQuestions([]);
      setShuffleQuestions(true);
      setShuffleOptions(true);
      setLimitQuestions(0);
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

  const handleSave = async () => {
    if (!title) return alert('El título es obligatorio');
    
    const newEval: Evaluation = {
      id: editingEval?.id || Math.random().toString(36).substr(2, 9),
      title,
      description,
      studyText,
      pdfUrl,
      questions,
      shuffleQuestions,
      shuffleOptions,
      limitQuestions,
      createdAt: editingEval?.createdAt || new Date().toISOString()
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
                  <h3>{evalItem.title}</h3>
                  <p className="text-muted">{evalItem.questions.length} preguntas registradas</p>
                </div>
              </div>
              <div className="card-actions">
                <button className="action-btn" onClick={() => openModal(evalItem)} title="Editar"><Edit2 size={16} /></button>
                <button className="action-btn" style={{ color: 'var(--error)' }} onClick={() => handleDelete(evalItem.id)} title="Eliminar"><Trash2 size={16} /></button>
              </div>
            </div>
            
            <p className="eval-desc">{evalItem.description}</p>
            
            <div className="eval-footer mt-6 flex-row gap-2">
              <span className={`status-pill-premium ${evalItem.studyText ? 'active' : ''}`}>
                📚 Material Texto
              </span>
              <span className={`status-pill-premium ${evalItem.pdfUrl ? 'active' : ''}`}>
                📄 PDF Adjunto
              </span>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content large-modal animate-reveal">
            <div className="modal-header">
              <h2>{editingEval ? 'Editar Módulo' : 'Nuevo Módulo'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}><Plus size={24} style={{ transform: 'rotate(45deg)' }} /></button>
            </div>
            
            <div className="modal-body">
              <div className="tabs-container">
                <section className="form-section">
                  <h3>Información General</h3>
                  <div className="form-group">
                    <label>Título del Módulo</label>
                    <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej: Prevención de Lavado 2026" />
                  </div>
                  <div className="form-group">
                    <label>Descripción Corta</label>
                    <textarea className="input" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
                  </div>
                </section>

                <section className="form-section">
                  <h3>Material de Estudio</h3>
                  <div className="form-group">
                    <label>Texto de Estudio (Markdown soportado)</label>
                    <textarea className="input markdown-editor" value={studyText} onChange={(e) => setStudyText(e.target.value)} placeholder="Escribe el contenido educativo aquí..." rows={6} />
                  </div>
                  <div className="form-group">
                    <label>URL de Documento PDF (Opcional)</label>
                    <div className="flex-row gap-2">
                       <input className="input" value={pdfUrl} onChange={(e) => setPdfUrl(e.target.value)} placeholder="https://ejemplo.com/archivo.pdf" />
                       <FileUp size={24} className="text-muted" />
                    </div>
                  </div>
                </section>

                <section className="form-section integrity-settings">
                  <h3>Ajustes de Integridad y Aleatoriedad</h3>
                  <div className="integrity-grid">
                    <label className="toggle-label">
                      <input type="checkbox" checked={shuffleQuestions} onChange={(e) => setShuffleQuestions(e.target.checked)} />
                      <span>Barajar orden de preguntas</span>
                    </label>
                    <label className="toggle-label">
                      <input type="checkbox" checked={shuffleOptions} onChange={(e) => setShuffleOptions(e.target.checked)} />
                      <span>Barajar opciones (A, B, C)</span>
                    </label>
                    <div className="form-group mb-0">
                      <label>Cantidad de preguntas a mostrar (0 = Todas)</label>
                      <input type="number" className="input" value={limitQuestions} onChange={(e) => setLimitQuestions(parseInt(e.target.value) || 0)} min="0" max={questions.length} />
                      <p className="text-muted mt-2" style={{ fontSize: '0.75rem' }}>
                        De un total de {questions.length} preguntas disponibles.
                      </p>
                    </div>
                  </div>
                </section>

                <section className="form-section">
                  <div className="flex-row justify-between align-center mb-4">
                    <h3>Preguntas del Cuestionario</h3>
                    <button className="btn btn-secondary btn-sm" onClick={addQuestion}><Plus size={14} /> Añadir Pregunta</button>
                  </div>
                  
                  <div className="questions-list">
                    {questions.map((q, qIndex) => (
                      <div key={q.id} className="question-builder-item premium-card">
                        <div className="flex-row justify-between mb-4">
                          <span className="q-number">Pregunta {qIndex + 1}</span>
                          <button className="icon-btn text-error" onClick={() => removeQuestion(q.id)}><Trash2 size={16} /></button>
                        </div>
                        <input className="input mb-4" value={q.text} onChange={(e) => updateQuestion(q.id, e.target.value)} placeholder="Escribe la pregunta..." />
                        
                        <div className="options-grid">
                          {q.options.map((o) => (
                            <div key={o.id} className="option-row">
                              <input className="input input-sm" value={o.text} onChange={(e) => updateOption(q.id, o.id, e.target.value, o.weight)} placeholder="Opción..." />
                              <select 
                                className="input input-sm w-auto" 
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
                          <button className="btn-ghost-sm" onClick={() => addOption(q.id)}><Plus size={14} /> Añadir otra opción</button>
                        </div>
                      </div>
                    ))}
                    {questions.length === 0 && <p className="text-center text-muted p-8">No hay preguntas en este módulo aún.</p>}
                  </div>
                </section>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-primary" onClick={handleSave}><Save size={18} /> Guardar Módulo Completo</button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .grid-layout { display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: 2rem; }
        .eval-desc { font-size: 0.95rem; color: #64748b; margin-top: 1rem; line-height: 1.5; min-height: 3rem; }
        
        .status-pill-premium {
          padding: 0.4rem 0.75rem;
          background: #f1f5f9;
          border-radius: 8px;
          font-size: 0.75rem;
          font-weight: 700;
          color: #94a3b8;
          transition: 0.3s;
        }
        .status-pill-premium.active {
          background: var(--gold-glow);
          color: var(--gold-refined);
        }

        .mt-6 { margin-top: 1.5rem; }
        
        .large-modal { max-width: 900px !important; width: 95%; max-height: 90vh; display: flex; flex-direction: column; }
        .modal-body { overflow-y: auto; padding: 1.5rem; }
        .form-section { margin-bottom: 2.5rem; border-bottom: 1px solid rgba(0,0,0,0.05); padding-bottom: 2rem; }
        .form-section:last-child { border: none; }
        .form-group { margin-bottom: 1rem; }
        .form-group label { display: block; font-size: 0.85rem; font-weight: 700; margin-bottom: 0.5rem; color: #64748b; }
        
        .markdown-editor { font-family: 'Courier New', Courier, monospace; }
        
        .question-builder-item { background: rgba(255,255,255,0.5); border: 1px dashed rgba(0,0,0,0.1); margin-bottom: 1.5rem; }
        .q-number { font-weight: 800; color: var(--secondary); font-size: 0.8rem; text-transform: uppercase; }
        .options-grid { display: grid; gap: 0.75rem; }
        .option-row { display: grid; grid-template-columns: 1fr auto auto; gap: 0.5rem; align-items: center; }
        
        .btn-ghost-sm { background: none; border: 1px dashed var(--gold-refined); color: var(--gold-refined); padding: 0.5rem; border-radius: 8px; font-size: 0.8rem; font-weight: 700; cursor: pointer; transition: 0.2s; }
        .btn-ghost-sm:hover { background: var(--gold-glow); }
        
        .input-sm { padding: 0.5rem 0.75rem; font-size: 0.9rem; }
        .btn-sm { padding: 0.4rem 0.8rem; font-size: 0.8rem; }
        
        .modal-footer { padding: 1.5rem; border-top: 1px solid rgba(0,0,0,0.05); text-align: right; }
        .integrity-settings { background: rgba(15, 23, 42, 0.03); padding: 1.5rem; border-radius: 12px; }
        .integrity-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.5rem; align-items: flex-end; }
        .toggle-label { display: flex; align-items: center; gap: 0.75rem; cursor: pointer; font-size: 0.9rem; font-weight: 500; }
        .toggle-label input { width: 1.2rem; height: 1.2rem; accent-color: var(--gold-refined); }
        .mb-0 { margin-bottom: 0; }
      `}</style>
    </div>
  );
}
