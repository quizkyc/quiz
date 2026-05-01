'use client';
import { useState, useEffect } from 'react';
import { db } from '@/lib/db';
import { ShieldCheck, Award, CheckCircle } from 'lucide-react';

interface CertificateProps {
  userName: string;
  quizTitle: string;
  date: string;
  score: number;
  hash: string;
}

export default function Certificate({ userName, quizTitle, date, score, hash }: CertificateProps) {
  const [settings, setSettings] = useState({ 
    companyName: 'Portal de Cumplimiento', 
    companyLogo: '', 
    companySignature: '' 
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSettings = async () => {
      const data = await db.getSettings();
      setSettings({
        companyName: data.companyName,
        companyLogo: data.companyLogo,
        companySignature: data.companySignature || ''
      });
      setLoading(false);
    };
    loadSettings();
  }, []);

  if (loading) return null;

  return (
    <div className="certificate-paper">
      <div className="certificate-border">
        <div className="certificate-inner-border">
          {/* Header with Logo */}
          <div className="certificate-header">
            {settings.companyLogo ? (
              <img src={settings.companyLogo} alt="Company Logo" className="cert-logo" />
            ) : (
              <div className="cert-logo-placeholder">
                <ShieldCheck size={48} />
                <span>{settings.companyName}</span>
              </div>
            )}
            <div className="cert-id">CERTIFICADO ID: {hash.toUpperCase()}</div>
          </div>

          {/* Body */}
          <section className="cert-body">
            <h1 className="cert-title">CERTIFICADO DE APROBACIÓN</h1>
            <p className="cert-subtitle">Este documento certifica que</p>
            
            <div className="cert-recipient">
              {userName}
            </div>

            <p className="cert-statement">
              Ha completado satisfactoriamente la evaluación de cumplimiento normativo:
            </p>
            
            <h2 className="cert-quiz-name">{quizTitle}</h2>

            <div className="cert-details">
              <div className="detail-item">
                <span className="label">Fecha:</span>
                <span className="value">{new Date(date).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
              </div>
              <div className="detail-item">
                <span className="label">Calificación:</span>
                <span className="value">{score.toFixed(1)}%</span>
              </div>
              <div className="detail-item">
                <span className="label">Estado:</span>
                <span className="value text-success">CERTIFICADO</span>
              </div>
            </div>
          </section>

          {/* Footer with Signatures */}
          <div className="cert-footer">
            <div className="signature-box">
              <div className="signature-wrap">
                {settings.companySignature ? (
                  <img src={settings.companySignature} alt="Firma Autorizada" className="cert-signature-img" />
                ) : (
                  <div className="signature-placeholder">Oficial de Cumplimiento</div>
                )}
              </div>
              <div className="signature-line"></div>
              <p className="signature-label">Encargado de Cumplimiento</p>
            </div>

            <div className="cert-seal">
              <div className="seal-circle">
                <Award size={40} />
                <div className="seal-text">COMPLIANCE VERIFIED</div>
              </div>
            </div>

            <div className="signature-box">
              <div className="signature-digital">VALIDADO DIGITALMENTE</div>
              <div className="signature-line"></div>
              <p className="signature-label">{settings.companyName}</p>
            </div>
          </div>

          <div className="cert-footnote">
            Este certificado es un documento oficial emitido por el sistema de gestión de cumplimiento. 
            La autenticidad puede verificarse mediante el código de reporte en los archivos internos de la institución.
          </div>
        </div>
      </div>

      <style jsx>{`
        @page {
          size: A4 landscape;
          margin: 0;
        }

        .certificate-paper {
          width: 297mm;
          height: 209mm; /* Slightly less than 210 to avoid extra page bleed */
          background: white;
          padding: 10mm;
          margin: 0 auto;
          box-sizing: border-box;
          position: relative;
          color: #0f172a;
          font-family: 'Times New Roman', serif;
          display: flex;
          flex-direction: column;
          box-shadow: 0 0 20px rgba(0,0,0,0.1); /* Only visible in preview, not print */
        }

        .certificate-border {
          border: 10px double var(--gold-refined);
          height: 100%;
          padding: 5mm;
          box-sizing: border-box;
        }

        .certificate-inner-border {
          border: 2px solid var(--gold-refined);
          height: 100%;
          padding: 5mm 10mm;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          text-align: center;
          box-sizing: border-box;
          background: radial-gradient(circle, rgba(197, 160, 46, 0.02) 0%, transparent 70%);
        }

        .certificate-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 10px;
        }

        .cert-logo { max-height: 70px; max-width: 200px; object-fit: contain; }
        .cert-logo-placeholder { display: flex; align-items: center; gap: 10px; color: var(--navy-base); font-weight: bold; }
        .cert-id { font-family: monospace; font-size: 10px; color: #94a3b8; }

        .cert-title {
          font-size: 38px;
          color: var(--navy-base);
          letter-spacing: 4px;
          margin-bottom: 10px;
          font-weight: 800;
        }

        .cert-subtitle { font-size: 16px; font-style: italic; color: #64748b; margin-bottom: 10px; }
        
        .cert-recipient {
          font-size: 48px;
          font-family: 'Great Vibes', cursive, serif; /* Note: In a real app we'd import a cursive font */
          color: var(--gold-refined);
          margin-bottom: 15px;
          border-bottom: 1px solid #e2e8f0;
          display: inline-block;
          min-width: 60%;
        }

        .cert-statement { font-size: 14px; line-height: 1.6; max-width: 80%; margin: 0 auto 10px; }
        .cert-quiz-name { font-size: 22px; color: var(--navy-base); font-weight: 800; margin-bottom: 20px; }

        .cert-details {
          display: flex;
          justify-content: center;
          gap: 60px;
          margin-bottom: 20px;
        }

        .detail-item { display: flex; flex-direction: column; gap: 5px; }
        .detail-item .label { font-size: 12px; text-transform: uppercase; color: #94a3b8; letter-spacing: 1px; }
        .detail-item .value { font-size: 18px; font-weight: bold; color: var(--navy-base); }

        .cert-footer {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          padding: 0 40px;
        }

        .signature-box { width: 220px; display: flex; flex-direction: column; align-items: center; }
        .signature-line { width: 100%; border-top: 2px solid #0f172a; margin-top: 5px; margin-bottom: 5px; }
        .signature-label { font-size: 11px; text-transform: uppercase; font-weight: 800; color: var(--navy-deep); margin: 0; letter-spacing: 0.5px; }
        
        .signature-wrap { height: 60px; display: flex; align-items: flex-end; justify-content: center; margin-bottom: -5px; width: 100%; }
        .cert-signature-img { max-height: 80px; max-width: 200px; transform: translateY(10px); }
        .signature-placeholder { font-family: 'Great Vibes', cursive, serif; font-size: 20px; color: #94a3b8; }
        
        .signature-digital { color: #10b981; font-weight: 900; font-size: 10px; letter-spacing: 1px; margin-bottom: 5px; }

        .seal-circle {
          width: 100px;
          height: 100px;
          border: 4px double var(--gold-refined);
          border-radius: 50%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: var(--gold-refined);
          position: relative;
        }
        .seal-text { font-size: 7px; font-weight: 800; text-align: center; margin-top: 5px; }

        .cert-footnote { font-size: 9px; color: #94a3b8; margin-top: 20px; font-style: italic; }

        @media print {
          body * { visibility: hidden; }
          .certificate-paper, .certificate-paper * { visibility: visible; }
          .certificate-paper {
            position: fixed;
            left: 0;
            top: 0;
            margin: 0;
            box-shadow: none;
          }
        }
      `}</style>
    </div>
  );
}
