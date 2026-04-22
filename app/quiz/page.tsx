'use client';
import { useState, useEffect, Suspense } from 'react';
import { db, Question, User, Evaluation } from '@/lib/db';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, ChevronRight, LogOut, History, User as UserIcon, Download, Printer, Award, ShieldCheck } from 'lucide-react';
import Certificate from '@/components/Certificate';

function QuizContent() {
  const [user, setUser] = useState<User | null>(null);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [isFinished, setIsFinished] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [attemptId, setAttemptId] = useState('');
  const [showCertificate, setShowCertificate] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [alreadyPassed, setAlreadyPassed] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const initQuiz = async () => {
      const currentUser = db.getCurrentUser();
      if (!currentUser) {
        router.push('/login');
        return;
      }
      
      // Check authorization
      const authorized = await db.isUserAuthorized(currentUser.id);
      if (!authorized) {
        router.push('/dashboard');
        return;
      }

      const quizId = searchParams.get('id');
      if (!quizId) {
        router.push('/dashboard');
        return;
      }

      const evalData = await db.getEvaluation(quizId);
      if (!evalData) {
        router.push('/dashboard');
        return;
      }

      // Check if user already passed this quiz
      const passed = await db.hasPassedQuiz(currentUser.id, quizId);
      if (passed) {
        setUser(currentUser);
        setEvaluation(evalData);
        setAlreadyPassed(true);
        setIsLoading(false);
        return;
      }

      setUser(currentUser);
      setEvaluation(evalData);

      // --- INTEGRITY LOGIC: Shuffle and Limit ---
      let finalQuestions = [...evalData.questions];

      // 1. Shuffle Questions if enabled
      if (evalData.shuffleQuestions) {
        for (let i = finalQuestions.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [finalQuestions[i], finalQuestions[j]] = [finalQuestions[j], finalQuestions[i]];
        }
      }

      // 2. Limit number of questions if enabled
      if (evalData.limitQuestions > 0 && evalData.limitQuestions < finalQuestions.length) {
        finalQuestions = finalQuestions.slice(0, evalData.limitQuestions);
      }

      // 3. Shuffle Options within each question if enabled
      if (evalData.shuffleOptions) {
        finalQuestions = finalQuestions.map(q => {
          const shuffledOptions = [...q.options];
          for (let i = shuffledOptions.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffledOptions[i], shuffledOptions[j]] = [shuffledOptions[j], shuffledOptions[i]];
          }
          return { ...q, options: shuffledOptions };
        });
      }

      setQuestions(finalQuestions);
      setIsLoading(false);
    };

    initQuiz().catch(err => {
      console.error(err);
      setError("Error al cargar el cuestionario");
      setIsLoading(false);
    });
  }, [router, searchParams]);

  const handleSelect = (questionId: string, optionId: string) => {
    setSelectedOptions({ ...selectedOptions, [questionId]: optionId });
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = async () => {
    let totalScore = 0;
    const responses = Object.entries(selectedOptions).map(([qId, oId]) => {
      const question = questions.find(q => q.id === qId);
      const option = question?.options.find(o => o.id === oId);
      totalScore += (option?.weight || 0);
      return { questionId: qId, optionId: oId };
    });

    const scorePercent = (totalScore / questions.length) * 100;
    setFinalScore(scorePercent);

    if (user && evaluation) {
      const id = Math.random().toString(36).substr(2, 9);
      setAttemptId(id);
      await db.saveAttempt({
        id,
        userId: user.id,
        quizId: evaluation.id,
        score: scorePercent,
        date: new Date().toISOString(),
        responses
      });
    }

    setIsFinished(true);
  };

  if (isLoading) return <div className="p-20 text-center">Cargando cuestionario...</div>;
  if (error) return <div className="p-20 text-center text-error">{error}</div>;

  if (alreadyPassed) {
    return (
      <div style={{ maxWidth: 600, margin: '0 auto', padding: '4rem 2rem', textAlign: 'center' }}>
        <div className="premium-card" style={{ padding: '3rem' }}>
          <ShieldCheck size={64} style={{ color: '#10b981', marginBottom: '1.5rem' }} />
          <h1>Módulo Ya Aprobado</h1>
          <p className="text-muted" style={{ margin: '1rem 0 2rem' }}>
            Ya completaste exitosamente la evaluación <strong>{evaluation?.title}</strong>. 
            Solo el administrador puede autorizar un nuevo intento.
          </p>
          <button className="btn btn-primary" onClick={() => router.push('/dashboard')}>Volver al Dashboard</button>
        </div>
      </div>
    );
  }

  if (!user || questions.length === 0) {
    return (
      <div style={{ maxWidth: 600, margin: '0 auto', padding: '4rem 2rem', textAlign: 'center' }}>
        <h2>No hay preguntas disponibles</h2>
        <p className="text-muted" style={{ marginBottom: '1rem' }}>Este módulo aún no tiene preguntas asignadas por el administrador.</p>
        <button className="btn btn-primary" onClick={() => router.push('/dashboard')}>Volver al Dashboard</button>
      </div>
    );
  }
  const currentQuestion = questions[currentIndex];
  const progress = ((currentIndex + 1) / questions.length) * 100;

  if (isFinished) {
    return (
      <div className="quiz-container">
        <div className="premium-card result-card animate-fade-in text-center">
          <CheckCircle2 size={80} className="text-accent mb-4" />
          <h1>{finalScore >= 70 ? '¡Certificación Obtenida!' : 'Prueba Completada'}</h1>
          <p className="text-muted mb-4">Módulo: {evaluation?.title}</p>
          
          <div className="score-display">
            <span className="score-value" style={{ color: finalScore >= 70 ? 'var(--accent)' : 'var(--error)' }}>
              {finalScore.toFixed(0)}%
            </span>
            <p>Puntaje Final</p>
          </div>

          {finalScore >= 70 ? (
            <div className="certificate-cta-container mt-6">
              <div className="alert-box mb-6" style={{ background: 'var(--gold-glow)', borderColor: 'var(--gold-refined)', color: 'var(--navy-base)' }}>
                <Award className="inline-block mr-2" size={20} />
                ¡Felicidades! Has aprobado con éxito. Puedes descargar tu diploma oficial ahora.
              </div>
              <button className="btn btn-secondary btn-large w-full mb-4" onClick={() => window.print()}>
                <Printer size={20} /> Imprimir / Descargar Diploma PDF
              </button>
            </div>
          ) : (
            <p className="mt-4 text-error">
              No has alcanzado el puntaje mínimo de aprobación (70%). Te recomendamos revisar el material e intentar nuevamente.
            </p>
          )}

          <div className="flex-row gap-4 justify-center mt-8 no-print">
            <button className="btn btn-primary" onClick={() => router.push('/dashboard')}>Volver al Dashboard</button>
          </div>
        </div>

        {/* Hidden Certificate for Printing */}
        <div className="print-only">
          <Certificate 
            userName={user?.fullName || ''} 
            quizTitle={evaluation?.title || ''} 
            date={new Date().toISOString()} 
            score={finalScore}
            hash={attemptId}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="quiz-container">
      <header className="quiz-header">
        <div className="flex-row items-center gap-4">
          <div className="user-info">
            <UserIcon size={16} />
            <span>{user.fullName}</span>
          </div>
        </div>
        <div className="flex-row gap-4">
          <button className="icon-btn-text" onClick={() => router.push('/dashboard')}><History size={18} /> Mi Historial</button>
          <button className="icon-btn-text" onClick={() => { db.logout(); router.push('/login'); }}><LogOut size={18} /> Salir</button>
        </div>
      </header>

      <div className="progress-bar-container">
        <div className="progress-bar" style={{ width: `${progress}%` }}></div>
      </div>

      <div className="quiz-content animate-fade-in">
        <div className="question-header">
          <span className="step-label">Pregunta {currentIndex + 1} de {questions.length}</span>
          <h2>{currentQuestion.text}</h2>
        </div>

        <div className="options-grid">
          {currentQuestion.options.map((option) => (
            <button 
              key={option.id}
              className={`option-btn ${selectedOptions[currentQuestion.id] === option.id ? 'selected' : ''}`}
              onClick={() => handleSelect(currentQuestion.id, option.id)}
            >
              <div className="radio-circle">
                {selectedOptions[currentQuestion.id] === option.id && <div className="radio-dot"></div>}
              </div>
              <span>{option.text}</span>
            </button>
          ))}
        </div>

        <div className="quiz-footer">
          <button 
            className="btn btn-primary" 
            disabled={!selectedOptions[currentQuestion.id]}
            onClick={handleNext}
          >
            {currentIndex === questions.length - 1 ? 'Finalizar' : 'Siguiente'} <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <style jsx>{`
        .quiz-container {
          max-width: 800px;
          margin: 0 auto;
          padding: 2rem;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }

        .quiz-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 2rem;
          background: white;
          padding: 1rem 1.5rem;
          border-radius: var(--radius-md);
          box-shadow: var(--shadow-sm);
        }

        .user-info { display: flex; align-items: center; gap: 0.5rem; font-weight: 600; font-size: 0.9rem; }
        .icon-btn-text { background: none; border: none; display: flex; align-items: center; gap: 0.5rem; color: #64748b; cursor: pointer; font-family: inherit; }
        .icon-btn-text:hover { color: var(--navy-base); }

        .progress-bar-container {
          width: 100%;
          height: 8px;
          background: #e2e8f0;
          border-radius: 4px;
          margin-bottom: 3rem;
          overflow: hidden;
        }

        .progress-bar {
          height: 100%;
          background: var(--gold-refined);
          transition: width 0.3s ease;
        }

        .step-label { color: var(--gold-refined); font-weight: 700; font-size: 0.875rem; text-transform: uppercase; letter-spacing: 0.05em; }
        .question-header h2 { font-size: 1.75rem; margin-top: 0.5rem; margin-bottom: 2.5rem; line-height: 1.3; }

        .options-grid { display: flex; flex-direction: column; gap: 1rem; }

        .option-btn {
          display: flex;
          align-items: center;
          gap: 1.5rem;
          padding: 1.25rem 1.5rem;
          background: white;
          border: 2px solid #e2e8f0;
          border-radius: var(--radius-md);
          cursor: pointer;
          text-align: left;
          font-family: inherit;
          font-size: 1.125rem;
          transition: all 0.2s;
        }

        .option-btn:hover { border-color: var(--gold-refined); background: #fffcf0; }
        .option-btn.selected { border-color: var(--gold-refined); background: #fffcf0; box-shadow: 0 0 0 4px rgba(197, 160, 46, 0.1); }

        .radio-circle {
          width: 24px;
          height: 24px;
          border: 2px solid #cbd5e1;
          border-radius: 50%;
          flex-shrink: 0;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .option-btn.selected .radio-circle { border-color: var(--gold-refined); }

        .radio-dot {
          width: 12px;
          height: 12px;
          background: var(--gold-refined);
          border-radius: 50%;
        }

        .quiz-footer { margin-top: 3rem; display: flex; justify-content: flex-end; }
        .score-display { margin: 2rem 0; padding: 2rem; background: #f8fafc; border-radius: var(--radius-md); }
        .score-value { font-size: 4rem; font-weight: 800; color: var(--navy-base); display: block; }
        
        .result-card { padding: 4rem 2rem; }
        .mb-4 { margin-bottom: 1rem; }
        .mt-4 { margin-top: 1rem; }
        .mt-8 { margin-top: 2rem; }
        .text-center { text-align: center; }
        .justify-center { justify-content: center; }

        @media (max-width: 768px) {
          .quiz-container { padding: 1rem; }
          .quiz-header { flex-direction: column; align-items: flex-start; gap: 1rem; padding: 1rem; }
          .quiz-header .flex-row { width: 100%; justify-content: space-between; }
          .question-header h2 { font-size: 1.25rem; margin-bottom: 1.5rem; }
          .option-btn { padding: 1rem; font-size: 1rem; gap: 1rem; }
          .result-card { padding: 2rem 1rem; }
          .score-value { font-size: 3rem; }
          .score-display { padding: 1rem; margin: 1rem 0; }
        }
      `}</style>
    </div>
  );
}

export default function QuizPage() {
  return (
    <Suspense fallback={<div>Cargando Quiz...</div>}>
      <QuizContent />
    </Suspense>
  );
}
