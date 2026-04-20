'use client';
import { useState, useEffect } from 'react';
import { db, Question, Option } from '@/lib/db';
import { Plus, Edit2, Trash2, X, Trash } from 'lucide-react';

export default function QuestionsPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [text, setText] = useState('');
  const [options, setOptions] = useState<Option[]>([
    { id: '1', text: '', weight: 0 },
    { id: '2', text: '', weight: 0 }
  ]);

  useEffect(() => {
    const fetchQuestions = async () => {
      const data = await db.getQuestions();
      setQuestions(data);
    };
    fetchQuestions();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const newQuestion: Question = {
      id: editingQuestion ? editingQuestion.id : Math.random().toString(36).substr(2, 9),
      text,
      options
    };
    await db.saveQuestion(newQuestion);
    const data = await db.getQuestions();
    setQuestions(data);
    closeModal();
  };

  const handleEdit = (q: Question) => {
    setEditingQuestion(q);
    setText(q.text);
    setOptions(q.options);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Eliminar esta pregunta?')) {
      await db.deleteQuestion(id);
      const data = await db.getQuestions();
      setQuestions(data);
    }
  };

  const addOption = () => {
    setOptions([...options, { id: Math.random().toString(36).substr(2, 9), text: '', weight: 0 }]);
  };

  const removeOption = (id: string) => {
    if (options.length > 2) setOptions(options.filter(o => o.id !== id));
  };

  const updateOption = (id: string, field: 'text' | 'weight', value: any) => {
    setOptions(options.map(o => o.id === id ? { ...o, [field]: value } : o));
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingQuestion(null);
    setText('');
    setOptions([{ id: '1', text: '', weight: 0 }, { id: '2', text: '', weight: 0 }]);
  };

  return (
    <div className="admin-page-wrapper">
      <header className="flex-row justify-between align-center mb-10 animate-reveal">
        <div>
          <h1>Gestión Operativa (Preguntas)</h1>
          <p className="text-muted">Configuración detallada de reactivos para cuestionarios.</p>
        </div>
        <button className="btn btn-secondary shadow-gold" onClick={() => setIsModalOpen(true)}>
          <Plus size={18} /> Nueva Pregunta
        </button>
      </header>

      <div className="flex-column gap-6 animate-reveal stagger-1">
        {questions.map((q, idx) => (
          <div key={q.id} className={`glass-card question-card animate-reveal stagger-${(idx % 3) + 1}`}>
            <div className="flex-row justify-between align-start">
              <div className="flex-column gap-4">
                <div className="flex-row align-center gap-3">
                   <div className="q-number-badge">{idx + 1}</div>
                   <h3 className="font-800" style={{ color: 'white', fontSize: '1.2rem' }}>{q.text}</h3>
                </div>
                <div className="options-preview-premium">
                  {q.options.map(o => (
                    <div key={o.id} className="option-pill-glass">
                      <span className={`weight-dot w-${o.weight * 100}`}></span>
                      <span className="text-xs font-700">{o.text}</span>
                      <span className="weight-label">({o.weight === 1 ? 'Correcta' : o.weight === 0.5 ? 'Parcial' : 'Incorecta'})</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="actions-glass">
                <button className="action-btn-glass edit" onClick={() => handleEdit(q)} title="Editar"><Edit2 size={16} /></button>
                <button className="action-btn-glass delete" onClick={() => handleDelete(q.id)} title="Eliminar"><Trash2 size={16} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="glass-modal-premium animate-reveal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>{editingQuestion ? 'Editar Pregunta' : 'Nueva Pregunta'}</h2>
                <p className="text-muted text-xs">Asegúrate de definir bien el peso de cada respuesta.</p>
              </div>
              <button className="icon-btn-close" onClick={closeModal}><X size={24} /></button>
            </div>
            <form onSubmit={handleSave} className="modal-body">
              <div className="form-group mb-6">
                <label>Enunciado de la Pregunta</label>
                <textarea 
                  className="premium-input-glass" 
                  rows={3} 
                  value={text} 
                  onChange={(e) => setText(e.target.value)}
                  required 
                  placeholder="Escribe la pregunta aquí..."
                />
              </div>
              
              <div className="form-group">
                <label className="mb-4 d-block">Opciones y Puntaje</label>
                <div className="flex-column gap-3">
                  {options.map((option, index) => (
                    <div key={option.id} className="option-builder-row">
                      <div className="flex-1">
                        <input 
                          placeholder={`Opción ${index + 1}`}
                          className="premium-input-glass" 
                          value={option.text} 
                          onChange={(e) => updateOption(option.id, 'text', e.target.value)}
                          required 
                        />
                      </div>
                      <div style={{ width: '140px' }}>
                        <select 
                          className="premium-input-glass select-fixed" 
                          value={option.weight}
                          onChange={(e) => updateOption(option.id, 'weight', parseFloat(e.target.value))}
                        >
                          <option value={1}>Correcta</option>
                          <option value={0.5}>Parcial</option>
                          <option value={0}>Incorrecta</option>
                        </select>
                      </div>
                      <button type="button" className="action-btn-glass delete" onClick={() => removeOption(option.id)}>
                        <Trash size={14} />
                      </button>
                    </div>
                  ))}
                </div>
                <button type="button" className="btn-add-option mt-4" onClick={addOption}>
                  <Plus size={14} /> Añadir Opción
                </button>
              </div>

              <div className="modal-footer-actions mt-10">
                <button type="button" className="btn-glass" onClick={closeModal}>Cancelar</button>
                <button type="submit" className="btn-gold-action">
                  {editingQuestion ? 'Guardar Cambios' : 'Crear Pregunta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style jsx>{`
        .admin-page-wrapper { min-height: 100vh; background: var(--navy-deep); color: white; }
        .text-muted { color: rgba(255, 255, 255, 0.4); font-size: 0.85rem; }
        .mb-10 { margin-bottom: 2.5rem; }
        .mt-10 { margin-top: 2.5rem; }
        .d-block { display: block; }
        .flex-1 { flex: 1; }

        .glass-card { background: rgba(255, 255, 255, 0.03); backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 20px; padding: 2rem; transition: 0.3s; }
        .glass-card:hover { transform: translateX(8px); background: rgba(255, 255, 255, 0.05); border-color: rgba(255, 255, 255, 0.2); }
        
        .q-number-badge { width: 28px; height: 28px; background: var(--gold-refined); color: var(--navy-deep); border-radius: 8px; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 0.8rem; }
        
        .options-preview-premium { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1rem; }
        .option-pill-glass { background: rgba(255, 255, 255, 0.05); padding: 0.5rem 1rem; border-radius: 12px; border: 1px solid rgba(255, 255, 255, 0.05); display: flex; align-items: center; gap: 0.75rem; }
        
        .weight-dot { width: 8px; height: 8px; border-radius: 50%; }
        .w-100 { background: var(--accent); box-shadow: 0 0 10px var(--accent); }
        .w-50 { background: #fbbf24; }
        .w-0 { background: var(--error); }
        .weight-label { font-size: 0.7rem; color: rgba(255, 255, 255, 0.3); font-weight: 700; }

        .actions-glass { display: flex; gap: 0.75rem; }
        .action-btn-glass { width: 36px; height: 36px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.05); background: rgba(255, 255, 255, 0.03); color: rgba(255, 255, 255, 0.3); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.3s; }
        .action-btn-glass:hover { transform: translateY(-2px); border-color: rgba(255, 255, 255, 0.1); color: white; }
        .action-btn-glass.delete:hover { background: rgba(239, 68, 68, 0.1); color: #ef4444; border-color: rgba(239, 68, 68, 0.2); }

        .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(2, 6, 23, 0.85); backdrop-filter: blur(12px); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 1.5rem; }
        .glass-modal-premium { background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 24px; width: 100%; max-width: 650px; box-shadow: 0 40px 100px rgba(0, 0, 0, 0.4); }
        
        .modal-header { padding: 2rem 2.5rem; border-bottom: 1px solid rgba(255, 255, 255, 0.05); display: flex; justify-content: space-between; align-items: center; }
        .modal-header h2 { margin: 0; font-size: 1.5rem; color: white; }
        
        .icon-btn-close { background: none; border: none; color: rgba(255, 255, 255, 0.2); cursor: pointer; transition: 0.2s; padding: 0.5rem; border-radius: 50%; }
        .icon-btn-close:hover { background: rgba(255, 255, 255, 0.05); color: white; }

        .modal-body { padding: 2.5rem; }
        .form-group label { display: block; font-size: 0.75rem; font-weight: 800; color: rgba(255, 255, 255, 0.3); margin-bottom: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; }

        .premium-input-glass { width: 100%; padding: 1rem 1.25rem; background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 12px; color: white; font-family: inherit; font-size: 0.95rem; transition: 0.3s; }
        .premium-input-glass:focus { outline: none; border-color: var(--gold-refined); background: rgba(255, 255, 255, 0.06); box-shadow: 0 0 0 4px rgba(197, 160, 46, 0.1); }
        .premium-input-glass option { background-color: var(--navy-deep); color: white; }

        .select-fixed { appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 1rem center; }

        .option-builder-row { display: flex; gap: 1rem; align-items: center; }
        .btn-add-option { background: none; border: 1px dashed rgba(255, 255, 255, 0.1); color: rgba(255, 255, 255, 0.4); padding: 0.75rem; border-radius: 12px; width: 100%; font-weight: 800; font-size: 0.8rem; cursor: pointer; transition: 0.3s; display: flex; align-items: center; justify-content: center; gap: 0.5rem; }
        .btn-add-option:hover { background: rgba(255, 255, 255, 0.02); color: white; border-color: white; }

        .modal-footer-actions { display: flex; gap: 1rem; }
        .btn-glass { flex: 1; padding: 1rem; border-radius: 12px; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); color: white; font-weight: 700; cursor: pointer; transition: 0.3s; }
        .btn-gold-action { flex: 2; padding: 1rem; border-radius: 12px; background: linear-gradient(135deg, var(--gold-refined) 0%, #eab308 100%); border: none; color: var(--navy-deep); font-weight: 800; cursor: pointer; transition: 0.3s; box-shadow: 0 10px 20px rgba(197, 160, 46, 0.2); }
        .btn-gold-action:hover { transform: translateY(-2px); box-shadow: 0 15px 30px rgba(197, 160, 46, 0.3); }

        .shadow-gold { box-shadow: 0 8px 20px rgba(197, 160, 46, 0.2); }
      `}</style>
    </div>
  );
}
