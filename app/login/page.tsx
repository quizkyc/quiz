'use client';
import { useState } from 'react';
import { db } from '@/lib/db';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Lock, User } from 'lucide-react';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const user = await db.login(username, password);
    if (user) {
      if (user.role === 'admin') {
        router.push('/admin/overview');
      } else {
        router.push('/dashboard');
      }
    } else {
      setError('Usuario o contraseña incorrectos');
    }
  };

  return (
    <div className="login-container">
      <div className="login-card premium-card animate-fade-in">
        <div className="login-header">
          <ShieldCheck size={48} className="text-secondary" />
          <h1>Compliance Portal</h1>
          <p className="text-muted">Casa de Cambio Uruguay</p>
        </div>

        <form onSubmit={handleLogin} className="flex-column gap-4">
          <div className="input-group">
            <User size={20} className="input-icon" />
            <input 
              className="input pl-10" 
              placeholder="Nombre de usuario"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required 
            />
          </div>

          <div className="input-group">
            <Lock size={20} className="input-icon" />
            <input 
              type="password"
              className="input pl-10" 
              placeholder="Contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required 
            />
          </div>

          {error && <p className="error-text">{error}</p>}

          <button type="submit" className="btn btn-primary w-full" style={{ padding: '0.875rem' }}>
            Ingresar al Sistema
          </button>
        </form>

        <div className="login-footer">
          <p className="text-muted">Uso exclusivo para personal autorizado</p>
        </div>
      </div>

      <style jsx>{`
        .login-container {
          height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
        }

        .login-card {
          width: 100%;
          max-width: 400px;
          padding: 3rem;
          background: rgba(255, 255, 255, 0.95);
        }

        .login-header {
          text-align: center;
          margin-bottom: 2.5rem;
        }

        .login-header h1 { margin-top: 1rem; margin-bottom: 0.25rem; }

        .input-group { position: relative; }
        .input-icon {
          position: absolute;
          left: 1rem;
          top: 50%;
          transform: translateY(-50%);
          color: #94a3b8;
        }
        .pl-10 { padding-left: 3rem; }

        .error-text {
          color: #ef4444;
          font-size: 0.875rem;
          text-align: center;
          background: #fee2e2;
          padding: 0.5rem;
          border-radius: 4px;
        }

        .login-footer {
          margin-top: 2rem;
          text-align: center;
          font-size: 0.75rem;
        }
      `}</style>
    </div>
  );
}
