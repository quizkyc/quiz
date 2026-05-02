'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { db, User, Evaluation, Attempt } from '@/lib/db';
import Certificate from '@/components/Certificate';
import { Printer } from 'lucide-react';

export default function DiplomaPage() {
  const params = useParams();
  const [data, setData] = useState<{ user: User; evaluation: Evaluation; attempt: Attempt } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDiploma = async () => {
      const attemptId = params.id as string;
      if (!attemptId) return;

      // In a real app we'd fetch this securely. 
      // For this local DB, we need to find the attempt across all users or the current user.
      const currentUser = db.getCurrentUser();
      if (!currentUser) return;

      const attempts = await db.getAttempts(currentUser.id);
      const attempt = attempts.find(a => a.id === attemptId);
      
      if (!attempt) {
        setLoading(false);
        return;
      }

      const evalData = await db.getEvaluation(attempt.quizId);
      
      if (evalData && attempt) {
        setData({ user: currentUser, evaluation: evalData, attempt });
      }
      setLoading(false);
    };

    loadDiploma();
  }, [params.id]);

  if (loading) return <div className="loading-screen">Cargando Diploma...</div>;
  if (!data) return <div className="error-screen">Diploma no encontrado o no autorizado.</div>;

  return (
    <div className="diploma-page-wrapper">
      <div className="no-print action-bar">
        <button className="btn-print" onClick={() => window.print()}>
          <Printer size={20} />
          Imprimir / Descargar en PDF
        </button>
        <p className="instruction-text">Asegúrate de seleccionar "Horizontal" (Landscape) en las opciones de impresión de tu navegador.</p>
      </div>

      <div className="diploma-container">
        <Certificate 
          userName={data.user.fullName} 
          quizTitle={data.evaluation.title} 
          date={data.attempt.date} 
          score={data.attempt.score}
          hash={data.attempt.id}
        />
      </div>

      <style jsx>{`
        .diploma-page-wrapper {
          min-height: 100vh;
          background: #f1f5f9;
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 2rem;
          font-family: 'Inter', sans-serif;
        }

        .action-bar {
          margin-bottom: 2rem;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 1rem;
        }

        .btn-print {
          background: #0f172a;
          color: white;
          border: none;
          padding: 1rem 2rem;
          font-size: 1.1rem;
          font-weight: 600;
          border-radius: 99px;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          cursor: pointer;
          box-shadow: 0 10px 20px -5px rgba(15, 23, 42, 0.3);
          transition: 0.3s;
        }

        .btn-print:hover {
          transform: translateY(-2px);
          box-shadow: 0 15px 25px -5px rgba(15, 23, 42, 0.4);
        }

        .instruction-text {
          color: #64748b;
          font-size: 0.9rem;
        }

        .diploma-container {
          background: white;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
          border-radius: 4px;
          overflow: hidden;
          width: 297mm;
          height: 209mm;
        }

        .loading-screen, .error-screen {
          height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.2rem;
          color: #64748b;
        }

        @media print {
          .diploma-page-wrapper {
            padding: 0;
            background: white;
          }
          .no-print {
            display: none !important;
          }
          .diploma-container {
            box-shadow: none;
            width: 100% !important;
            height: 100% !important;
          }
        }
      `}</style>
    </div>
  );
}
