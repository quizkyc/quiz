'use client';
import { useState, useEffect } from 'react';
import { db } from '@/lib/db';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Lock, User, ArrowRight, CheckCircle2 } from 'lucide-react';
import Head from 'next/head';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    
    try {
      const user = await db.login(username, password);
      if (user) {
        // Redirigir según rol
        if (user.role === 'superadmin') router.push('/admin/organizations');
        else if (user.role === 'consultant') router.push('/admin/companies');
        else if (user.role === 'admin') router.push('/admin/overview');
        else if (user.role === 'supervisor') router.push('/admin/reports');
        else router.push('/dashboard');
      } else {
        setError('Acceso denegado. Verifique sus credenciales.');
        setIsSubmitting(false);
      }
    } catch (err) {
      setError('Error de conexión con el servidor.');
      setIsSubmitting(false);
    }
  };

  return (
    <main className="login-container">
      {/* SEO Optimizado */}
      <title>Iniciar Sesión | Compliance Hub Portal</title>
      <meta name="description" content="Portal de gestión de cumplimiento normativo y capacitación de personal." />

      {/* Decorative background elements for premium feel WITHOUT image files (Pure CSS speed) */}
      <div className="bg-glow bg-glow-1"></div>
      <div className="bg-glow bg-glow-2"></div>

      <section className="login-card glass-panel animate-reveal">
        <div className="login-header">
          <div className="logo-box">
             <ShieldCheck size={42} className="logo-icon" />
          </div>
          <h1>Compliance Hub</h1>
          <p className="subtitle">Gestión Integral de Cumplimiento</p>
        </div>

        <form onSubmit={handleLogin} className="login-form">
          <div className="input-field">
            <label htmlFor="username">Usuario</label>
            <div className="input-wrapper">
              <User size={18} className="field-icon" />
              <input 
                id="username"
                type="text" 
                placeholder="Nombre de usuario"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required 
                autoComplete="username"
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="input-field">
            <label htmlFor="password">Contraseña</label>
            <div className="input-wrapper">
              <Lock size={18} className="field-icon" />
              <input 
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required 
                autoComplete="current-password"
                disabled={isSubmitting}
              />
            </div>
          </div>

          {error && (
            <div className="error-pill animate-shake">
              <ShieldCheck size={14} />
              <span>{error}</span>
            </div>
          )}

          <button 
            type="submit" 
            className={`login-submit-btn ${isSubmitting ? 'loading' : ''}`}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <span className="loader"></span>
            ) : (
              <>
                <span>Ingresar al Sistema</span>
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        <footer className="login-footer">
          <div className="security-badge">
             <CheckCircle2 size={12} />
             <span>Conexión Encriptada SSL</span>
          </div>
          <p>© 2026 Uruguay Compliance Solutions</p>
        </footer>
      </section>

      <style jsx>{`
        .login-container {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #020617;
          position: relative;
          overflow: hidden;
          padding: 1.5rem;
          font-family: 'Inter', -apple-system, sans-serif;
        }

        /* Bg Glows for LCP Optimization (Pure CSS is faster than images) */
        .bg-glow {
          position: absolute;
          border-radius: 50%;
          filter: blur(120px);
          opacity: 0.15;
          z-index: 0;
        }
        .bg-glow-1 { width: 50vw; height: 50vw; background: var(--gold-refined); top: -25vw; left: -10vw; }
        .bg-glow-2 { width: 40vw; height: 40vw; background: #3b82f6; bottom: -10vw; right: -5vw; }

        .glass-panel {
          background: rgba(15, 23, 42, 0.6);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 32px;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
          width: 100%;
          max-width: 440px;
          padding: 3.5rem 3rem;
          position: relative;
          z-index: 10;
        }

        .login-header { text-align: center; margin-bottom: 2.5rem; }
        .logo-box { 
          width: 80px; height: 80px; background: rgba(255,255,255,0.03); 
          border-radius: 24px; display: flex; align-items: center; justify-content: center; 
          margin: 0 auto 1.5rem; border: 1px solid rgba(197, 160, 46, 0.2);
        }
        .logo-icon { color: var(--gold-refined); filter: drop-shadow(0 0 10px rgba(197, 160, 46, 0.3)); }
        
        h1 { font-size: 1.85rem; font-weight: 800; color: white; letter-spacing: -0.02em; margin: 0; }
        .subtitle { font-size: 0.9rem; color: #94a3b8; margin-top: 0.5rem; font-weight: 500; }

        .login-form { display: flex; flex-direction: column; gap: 1.5rem; }
        
        .input-field { display: flex; flex-direction: column; gap: 0.5rem; }
        .input-field label { font-size: 0.75rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; padding-left: 0.25rem; }
        
        .input-wrapper { position: relative; }
        .field-icon { position: absolute; left: 1rem; top: 50%; transform: translateY(-50%); color: #475569; transition: 0.2s; }
        
        input {
          width: 100%;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 16px;
          padding: 1rem 1rem 1rem 3rem;
          color: white;
          font-size: 1rem;
          transition: 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        }
        input:focus {
          outline: none;
          background: rgba(255, 255, 255, 0.06);
          border-color: var(--gold-refined);
          box-shadow: 0 0 0 4px rgba(197, 160, 46, 0.1);
        }
        input:focus + .field-icon { color: var(--gold-refined); }

        .error-pill {
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.2);
          color: #f87171;
          padding: 0.75rem 1rem;
          border-radius: 12px;
          font-size: 0.85rem;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .login-submit-btn {
          margin-top: 1rem;
          background: var(--gold-refined);
          color: #020617;
          border: none;
          padding: 1.1rem;
          border-radius: 16px;
          font-size: 1rem;
          font-weight: 800;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.75rem;
          cursor: pointer;
          transition: 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .login-submit-btn:hover { transform: translateY(-2px); filter: brightness(1.1); box-shadow: 0 10px 25px rgba(197, 160, 46, 0.3); }
        .login-submit-btn:active { transform: translateY(0); }
        .login-submit-btn:disabled { opacity: 0.6; cursor: not-allowed; }

        .loader { width: 20px; height: 20px; border: 3px solid rgba(2, 6, 23, 0.2); border-top-color: #020617; border-radius: 50%; animation: spin 0.8s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }

        .login-footer { margin-top: 3rem; text-align: center; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 2rem; }
        .security-badge { display: inline-flex; align-items: center; gap: 0.35rem; font-size: 0.65rem; font-weight: 800; color: #10b981; background: rgba(16, 185, 129, 0.05); padding: 0.35rem 0.75rem; border-radius: 99px; margin-bottom: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; }
        .login-footer p { font-size: 0.7rem; color: #475569; font-weight: 600; }

        @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
        .animate-shake { animation: shake 0.3s ease-in-out; }

        @media (max-width: 480px) {
          .glass-panel { padding: 2.5rem 1.5rem; }
          h1 { font-size: 1.5rem; }
        }
      `}</style>
    </main>
  );
}
