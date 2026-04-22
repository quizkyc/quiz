'use client';
import { useState, useEffect } from 'react';
import { db, User, Evaluation } from '@/lib/db';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, BookOpen, FileText, CheckCircle, ExternalLink, AlertCircle, ChevronRight } from 'lucide-react';

export default function StudyPage() {
  const [user, setUser] = useState<User | null>(null);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [hasConsented, setHasConsented] = useState(false);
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
    <div className="study-wrapper">
      <header className="study-nav glass-nav">
        <div className="nav-container">
          <button className="back-link" onClick={() => router.push('/dashboard')}>
            <ArrowLeft size={18} />
            <span>Volver al Panel</span>
          </button>
          <div className="nav-title">
            <BookOpen size={24} className="text-secondary" />
            <h1>{evaluation.title}</h1>
          </div>
          <div className="nav-spacer"></div>
        </div>
      </header>

      <main className="study-layout container">
        <aside className="study-sidebar">
          <div className="glass-card sidebar-card animate-reveal stagger-1">
            <div className="card-header-icon">
              <CheckCircle size={20} className="text-secondary" />
              <h3>Ruta de Aprendizaje</h3>
            </div>
            <ul className="learning-steps">
              <li className="completed">
                <div className="step-dot"></div>
                <span>Lectura de Material</span>
              </li>
              <li className="active">
                <div className="step-dot"></div>
                <span>Análisis de Casos</span>
              </li>
              <li>
                <div className="step-dot"></div>
                <span>Evaluación Final</span>
              </li>
            </ul>
            
            <div className="warning-banner mt-6">
              <AlertCircle size={16} />
              <p>El material no estará disponible durante el examen.</p>
            </div>
          </div>

          {evaluation.materials && evaluation.materials.length > 0 && (
            <div className="glass-card sidebar-card mt-6 animate-reveal stagger-2">
              <div className="card-header-icon">
                <FileText size={20} className="text-secondary" />
                <h3>Documentos Oficiales</h3>
              </div>
              <div className="material-downloads mt-4">
                {evaluation.materials.map((mat, idx) => (
                  <button 
                    key={idx} 
                    className="download-pill"
                    onClick={() => {
                      const link = document.createElement('a');
                      link.href = mat.data;
                      link.download = mat.name;
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    }}
                  >
                    <span className="truncate">{mat.name}</span>
                    <ExternalLink size={14} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        <section className="study-main animate-reveal stagger-1">
          <div className="glass-card material-content">
            <div className="content-inner">
              {evaluation.studyText ? (
                evaluation.studyText.split('\n').map((line, i) => {
                  if (line.startsWith('## ')) return <h2 key={i} className="content-h2">{line.replace('## ', '')}</h2>;
                  if (line.startsWith('### ')) return <h3 key={i} className="content-h3">{line.replace('### ', '')}</h3>;
                  if (line.startsWith('* ')) return (
                    <div key={i} className="content-li">
                      <div className="bullet"></div>
                      <span>{line.replace('* ', '')}</span>
                    </div>
                  );
                  if (line.trim() === '') return <div key={i} className="content-spacer"></div>;
                  return <p key={i} className="content-p">{line}</p>;
                })
              ) : (
                <div className="empty-state">
                   <BookOpen size={48} />
                   <p>No hay contenido disponible para este módulo.</p>
                </div>
              )}
            </div>

            <div className="study-footer">
              <div className="footer-gradient"></div>
              
              <div className="consent-container mb-6">
                <label className="consent-checkbox-wrapper">
                  <input 
                    type="checkbox" 
                    checked={hasConsented} 
                    onChange={(e) => setHasConsented(e.target.checked)} 
                  />
                  <span className="checkmark"></span>
                  <span className="consent-text">
                    Declaro haber leído íntegramente este documento, comprender sus alcances legales y operacionales, y asumo la plena responsabilidad por su cumplimiento.
                  </span>
                </label>
              </div>

              <button 
                className={`btn-start-exam ${hasConsented ? 'animate-pulse-gold' : ''}`} 
                disabled={!hasConsented}
                onClick={async () => {
                  if (!hasConsented) return;
                  await db.logAuditAction(
                    'Aceptación Legal',
                    'Capacitación',
                    `Confirmó lectura y comprensión del material: ${evaluation.title}`
                  );
                  router.push(`/quiz?id=${evaluation.id}`);
                }}
              >
                <span>Entendido, Iniciar Evaluación</span>
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </section>
      </main>

      <style jsx>{`
        .study-wrapper {
          min-height: 100vh;
          background: var(--navy-deep);
          color: white;
          padding-top: 80px;
        }

        .glass-nav {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 80px;
          background: rgba(2, 6, 23, 0.8);
          backdrop-filter: blur(20px);
          border-bottom: 1px solid rgba(255, 255, 255, 0.05);
          z-index: 1000;
        }

        .nav-container {
          max-width: 1400px;
          margin: 0 auto;
          height: 100%;
          display: flex;
          align-items: center;
          padding: 0 2rem;
          justify-content: space-between;
        }

        .back-link {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          background: none;
          border: none;
          color: rgba(255, 255, 255, 0.5);
          font-weight: 600;
          cursor: pointer;
          transition: 0.3s;
        }
        .back-link:hover { color: white; transform: translateX(-4px); }

        .nav-title { display: flex; align-items: center; gap: 1rem; }
        .nav-title h1 { font-size: 1.25rem; margin: 0; color: white; letter-spacing: -0.02em; }
        .nav-spacer { width: 120px; }

        .study-layout {
          max-width: 1300px;
          margin: 0 auto;
          padding: 3rem 2rem;
          display: grid;
          grid-template-columns: 320px 1fr;
          gap: 3rem;
          align-items: start;
        }

        .glass-card {
          background: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 20px;
          padding: 2rem;
        }

        .card-header-icon { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1.5rem; }
        .card-header-icon h3 { font-size: 1rem; font-weight: 800; color: white; margin: 0; text-transform: uppercase; letter-spacing: 0.05em; }

        .learning-steps { list-style: none; padding: 0; }
        .learning-steps li { display: flex; align-items: center; gap: 1rem; padding: 1rem 0; color: rgba(255, 255, 255, 0.3); font-weight: 600; font-size: 0.9rem; position: relative; }
        .learning-steps li:not(:last-child)::after { content: ''; position: absolute; left: 4px; top: 2rem; bottom: -0.5rem; width: 1px; background: rgba(255, 255, 255, 0.1); }
        .step-dot { width: 9px; height: 9px; border-radius: 50%; background: currentColor; }
        
        .learning-steps li.completed { color: var(--accent); }
        .learning-steps li.active { color: white; }
        .learning-steps li.active .step-dot { box-shadow: 0 0 10px var(--gold-refined); background: var(--gold-refined); }

        .warning-banner {
          background: rgba(197, 160, 46, 0.1);
          border: 1px solid rgba(197, 160, 46, 0.2);
          padding: 1rem;
          border-radius: 12px;
          display: flex;
          gap: 0.75rem;
          color: var(--gold-refined);
          font-size: 0.8rem;
          font-weight: 600;
        }

        .material-downloads { display: flex; flex-direction: column; gap: 0.5rem; }
        .download-pill {
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: white;
          padding: 0.75rem 1rem;
          border-radius: 12px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          cursor: pointer;
          transition: 0.3s;
          font-size: 0.85rem;
        }
        .download-pill:hover { background: rgba(255, 255, 255, 0.1); border-color: var(--gold-refined); }

        .material-content { padding: 0; min-height: 600px; display: flex; flex-direction: column; }
        .content-inner { padding: 4rem; flex-grow: 1; }

        .content-h2 { font-size: 2rem; font-weight: 800; margin-bottom: 2rem; color: white; border-bottom: 2px solid var(--gold-glow); padding-bottom: 0.5rem; }
        .content-h3 { font-size: 1.25rem; font-weight: 700; margin-top: 2rem; margin-bottom: 1rem; color: var(--gold-refined); }
        .content-p { font-size: 1.1rem; line-height: 1.8; color: rgba(255, 255, 255, 0.7); margin-bottom: 1.5rem; text-wrap: pretty; }
        .content-li { display: flex; gap: 1rem; margin-bottom: 1rem; color: rgba(255, 255, 255, 0.7); font-size: 1.05rem; }
        .bullet { min-width: 6px; height: 6px; background: var(--gold-refined); border-radius: 50%; margin-top: 0.7rem; }
        .content-spacer { height: 2rem; }

        .study-footer {
          padding: 3rem 4rem;
          border-top: 1px solid rgba(255, 255, 255, 0.05);
          position: relative;
          background: rgba(2, 6, 23, 0.4);
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .consent-container { width: 100%; max-width: 600px; }
        .consent-checkbox-wrapper { display: flex; align-items: flex-start; gap: 1rem; cursor: pointer; position: relative; padding: 1rem; background: rgba(255, 255, 255, 0.02); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; transition: 0.3s; }
        .consent-checkbox-wrapper:hover { border-color: rgba(197, 160, 46, 0.4); background: rgba(197, 160, 46, 0.05); }
        .consent-checkbox-wrapper input { position: absolute; opacity: 0; cursor: pointer; height: 0; width: 0; }
        .checkmark { width: 22px; height: 22px; min-width: 22px; background: rgba(2, 6, 23, 0.5); border: 2px solid rgba(255, 255, 255, 0.2); border-radius: 6px; transition: 0.2s; display: flex; align-items: center; justify-content: center; margin-top: 2px; }
        .consent-checkbox-wrapper:hover input ~ .checkmark { border-color: var(--gold-refined); }
        .consent-checkbox-wrapper input:checked ~ .checkmark { background: var(--gold-refined); border-color: var(--gold-refined); }
        .checkmark:after { content: ""; display: none; width: 6px; height: 10px; border: solid #1e293b; border-width: 0 2px 2px 0; transform: rotate(45deg); margin-bottom: 2px; }
        .consent-checkbox-wrapper input:checked ~ .checkmark:after { display: block; }
        .consent-text { font-size: 0.9rem; color: rgba(255, 255, 255, 0.8); line-height: 1.5; font-weight: 500; }

        .btn-start-exam {
          background: linear-gradient(135deg, var(--gold-refined) 0%, #eab308 100%);
          color: var(--navy-deep);
          padding: 1.25rem 3.5rem;
          border-radius: 99px;
          font-size: 1.15rem;
          font-weight: 800;
          border: none;
          display: flex;
          align-items: center;
          gap: 1rem;
          cursor: pointer;
          transition: 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
          box-shadow: 0 10px 30px rgba(197, 160, 46, 0.3);
        }
        .btn-start-exam:disabled { background: rgba(255, 255, 255, 0.1); color: rgba(255, 255, 255, 0.3); box-shadow: none; cursor: not-allowed; transform: none !important; }
        .btn-start-exam:not(:disabled):hover { transform: translateY(-4px) scale(1.05); box-shadow: 0 20px 40px rgba(197, 160, 46, 0.4); }

        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 300px;
          color: rgba(255, 255, 255, 0.2);
          gap: 1rem;
        }

        @keyframes pulse-gold {
          0% { box-shadow: 0 0 0 0 rgba(197, 160, 46, 0.4); }
          70% { box-shadow: 0 0 0 20px rgba(197, 160, 46, 0); }
          100% { box-shadow: 0 0 0 0 rgba(197, 160, 46, 0); }
        }
        .animate-pulse-gold { animation: pulse-gold 2s infinite; }

        @media (max-width: 1024px) {
          .study-layout { grid-template-columns: 1fr; }
          .study-sidebar { order: 2; }
          .study-main { order: 1; }
          .content-inner { padding: 2.5rem; }
          .content-h2 { font-size: 1.5rem; }
        }
      `}</style>
    </div>
  );
}
