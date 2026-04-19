'use client';
import { useState, useEffect } from 'react';
import { db, User, Evaluation } from '@/lib/db';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, BookOpen, FileText, CheckCircle, ExternalLink } from 'lucide-react';

export default function StudyPage() {
  const [user, setUser] = useState<User | null>(null);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const router = useRouter();
  const params = useParams();

  useEffect(() => {
    const currentUser = db.getCurrentUser();
    if (!currentUser) {
      router.push('/login');
      return;
    }
    setUser(currentUser);

    const fetchEvaluation = async () => {
      const evalId = params.id as string;
      const data = await db.getEvaluation(evalId);
      if (!data) {
        router.push('/dashboard');
        return;
      }
      setEvaluation(data);
    };
    fetchEvaluation();
  }, [params.id, router]);

  if (!user || !evaluation) return null;

  return (
    <div className="study-container animate-reveal">
      <header className="study-header">
        <button className="icon-btn-text" onClick={() => router.push('/dashboard')}>
          <ArrowLeft size={20} /> Volver al Dashboard
        </button>
        <div className="study-meta">
          <BookOpen size={24} className="text-secondary" />
          <h1>Material de Estudio: {evaluation.title}</h1>
        </div>
      </header>

      <main className="study-content-wrapper">
        <div className="study-layout">
          <aside className="study-sidebar">
            <div className="premium-card">
              <h3>Progreso Sugerido</h3>
              <ul className="progress-checklist">
                <li className="done"><CheckCircle size={16} /> Lectura de Normativa</li>
                <li><FileText size={16} /> Revisión de Casos</li>
                <li><CheckCircle size={16} /> Evaluación Final</li>
              </ul>
              <div className="alert-box mt-4">
                <p><strong>Nota:</strong> Al iniciar la evaluación, este material dejará de estar disponible para asegurar la integridad de la prueba.</p>
              </div>
            </div>

            {evaluation.materials && evaluation.materials.length > 0 && (
              <div className="premium-card mt-4 pdf-alert bg-secondary text-primary">
                <h4><FileText size={18} /> Materiales del Curso</h4>
                <p className="text-xs mb-3">Este módulo incluye documentos técnicos oficiales.</p>
                <div className="flex-column gap-2">
                  {evaluation.materials.map((mat, idx) => (
                    <button 
                      key={idx} 
                      className="btn btn-primary w-full text-xs flex-row justify-between align-center"
                      onClick={() => {
                        const link = document.createElement('a');
                        link.href = mat.data;
                        link.download = mat.name;
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                      }}
                    >
                      <span className="truncate" style={{ maxWidth: '180px' }}>{mat.name}</span>
                      <ExternalLink size={14} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>

          <article className="study-main-material">
            <div className="premium-card material-body">
              <div className="markdown-content">
                {evaluation.studyText ? (
                  evaluation.studyText.split('\n').map((line, i) => {
                    if (line.startsWith('## ')) return <h2 key={i}>{line.replace('## ', '')}</h2>;
                    if (line.startsWith('### ')) return <h3 key={i}>{line.replace('### ', '')}</h3>;
                    if (line.startsWith('* ')) return <li key={i}>{line.replace('* ', '')}</li>;
                    return <p key={i}>{line}</p>;
                  })
                ) : (
                  <p className="text-muted">No hay material de texto disponible para este módulo.</p>
                )}
              </div>
            </div>

            <div className="study-actions mt-8">
              <button className="btn btn-secondary btn-large" onClick={() => router.push(`/quiz?id=${evaluation.id}`)}>
                Entendido, Iniciar Evaluación ahora
              </button>
            </div>
          </article>
        </div>
      </main>

      <style jsx>{`
        .study-container { min-height: 100vh; background: #f8fafc; }
        .study-header { background: white; padding: 1.5rem 2rem; border-bottom: 1px solid rgba(0,0,0,0.05); display: flex; align-items: center; justify-content: space-between; }
        .study-meta { display: flex; align-items: center; gap: 1rem; }
        .study-meta h1 { font-size: 1.5rem; margin: 0; }
        
        .study-content-wrapper { max-width: 1200px; margin: 0 auto; padding: 3rem 2rem; }
        .study-layout { display: grid; grid-template-columns: 320px 1fr; gap: 2.5rem; }
        
        .progress-checklist { list-style: none; padding: 0; margin-top: 1rem; }
        .progress-checklist li { display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 0; font-size: 0.9rem; color: #94a3b8; border-bottom: 1px solid rgba(0,0,0,0.05); }
        .progress-checklist li.done { color: var(--accent); }
        
        .alert-box { background: #fffbeb; border: 1px solid #fef3c7; color: #92400e; padding: 1rem; border-radius: 8px; font-size: 0.85rem; }
        .pdf-alert { border: none !important; }
        .pdf-alert h4 { color: inherit; margin-bottom: 0.5rem; }

        .material-body { padding: 3rem; min-height: 500px; }
        .markdown-content h2 { margin-top: 2rem; border-bottom: 2px solid var(--secondary); padding-bottom: 0.5rem; margin-bottom: 1.5rem; }
        .markdown-content h3 { margin-top: 1.5rem; margin-bottom: 1rem; color: var(--primary); }
        .markdown-content p { margin-bottom: 1.25rem; color: #334155; line-height: 1.8; }
        .markdown-content li { margin-bottom: 0.5rem; margin-left: 1.5rem; }

        .btn-large { padding: 1.25rem 3rem; font-size: 1.1rem; border-radius: 99px; }
        .study-actions { text-align: center; }

        @media (max-width: 968px) {
          .study-layout { grid-template-columns: 1fr; }
          .study-sidebar { order: 2; }
          .study-main-material { order: 1; }
        }
      `}</style>
    </div>
  );
}
