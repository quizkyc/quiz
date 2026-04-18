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
    <div className="animate-fade-in">
      <div className="flex-row justify-between align-center">
        <h1>Gestión Operativa (Preguntas)</h1>
        <button className="btn btn-secondary" onClick={() => setIsModalOpen(true)}>
          <Plus size={18} /> Nueva Pregunta
        </button>
      </div>

      <div className="flex-column gap-4">
        {questions.map((q) => (
          <div key={q.id} className="premium-card question-card">
            <div className="flex-row justify-between align-start">
              <div className="flex-column gap-2">
                <h3>{q.text}</h3>
                <div className="options-preview">
                  {q.options.map(o => (
                    <div key={o.id} className="option-tag">
                      <span className={`weight-indicator w-${o.weight * 100}`}></span>
                      {o.text} ({o.weight === 1 ? 'Correcta' : o.weight === 0.5 ? 'Parcial' : 'Incorecta'})
                    </div>
                  ))}
                </div>
              </div>
              <div className="actions">
                <button className="icon-btn edit" onClick={() => handleEdit(q)}><Edit2 size={18} /></button>
                <button className="icon-btn delete" onClick={() => handleDelete(q.id)}><Trash2 size={18} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content premium-card">
            <div className="modal-header">
              <h3>{editingQuestion ? 'Editar Pregunta' : 'Nueva Pregunta'}</h3>
              <button onClick={closeModal}><X size={20} /></button>
            </div>
            <form onSubmit={handleSave} className="flex-column gap-4">
              <div className="flex-column gap-2">
                <label className="text-muted">Enunciado de la Pregunta</label>
                <textarea 
                  className="input" 
                  rows={3} 
                  value={text} 
                  onChange={(e) => setText(e.target.value)}
                  required 
                />
              </div>
              
              <div className="flex-column gap-2">
                <label className="text-muted">Opciones y Puntaje</label>
                {options.map((option, index) => (
                  <div key={option.id} className="flex-row gap-2 align-center">
                    <input 
                      placeholder={`Opción ${index + 1}`}
                      className="input" 
                      value={option.text} 
                      onChange={(e) => updateOption(option.id, 'text', e.target.value)}
                      required 
                    />
                    <select 
                      className="input" 
                      style={{ width: '150px' }}
                      value={option.weight}
                      onChange={(e) => updateOption(option.id, 'weight', parseFloat(e.target.value))}
                    >
                      <option value={1}>Correcta</option>
                      <option value={0.5}>Parcial</option>
                      <option value={0}>Incorrecta</option>
                    </select>
                    <button type="button" className="icon-btn delete" onClick={() => removeOption(option.id)}>
                      <Trash size={16} />
                    </button>
                  </div>
                ))}
                <button type="button" className="btn btn-primary" style={{ padding: '0.5rem' }} onClick={addOption}>
                  + Añadir Opción
                </button>
              </div>

              <div className="modal-footer flex-row gap-2">
                <button type="button" className="btn w-full" onClick={closeModal}>Cancelar</button>
                <button type="submit" className="btn btn-secondary w-full">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style jsx>{`
        .question-card { border-left: 4px solid var(--secondary); transition: transform 0.2s; }
        .question-card:hover { transform: translateX(5px); }
        .options-preview { display: flex; flex-wrap: wrap; gap: 0.5rem; }
        .option-tag {
          font-size: 0.8rem;
          background: #f1f5f9;
          padding: 0.25rem 0.75rem;
          border-radius: 99px;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .weight-indicator { width: 8px; height: 8px; border-radius: 50%; }
        .w-100 { background: #10b981; }
        .w-50 { background: #fbbf24; }
        .w-0 { background: #ef4444; }

        .modal-overlay {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(0,0,0,0.5);
          display: flex; align-items: center; justify-content: center;
          z-index: 1000;
          backdrop-filter: blur(4px);
        }
        .modal-content { width: 600px; padding: 2rem; max-height: 90vh; overflow-y: auto; }
        .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
        .modal-header button { background: none; border: none; cursor: pointer; color: #64748b; }
        
        .icon-btn { background: none; border: none; padding: 0.5rem; cursor: pointer; border-radius: 4px; }
        .icon-btn.edit { color: var(--primary); }
        .icon-btn.delete { color: #ef4444; }
      `}</style>
    </div>
  );
}
