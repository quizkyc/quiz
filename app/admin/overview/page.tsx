'use client';
import { useState, useEffect } from 'react';
import { db } from '@/lib/db';
import { ShieldCheck, Users, Building2, BookOpen, LayoutDashboard } from 'lucide-react';

export default function AdminOverview() {
  const [stats, setStats] = useState({ users: 0, branches: 0, evaluations: 0 });
  const [adminName, setAdminName] = useState('Administrador');
  const [companyName, setCompanyName] = useState('Compliance Hub');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const [users, branches, evals, settings] = await Promise.all([
        db.getUsers(),
        db.getBranches(),
        db.getEvaluations(),
        db.getSettings()
      ]);
      
      setStats({
        users: users.length,
        branches: branches.length,
        evaluations: evals.length
      });
      
      if (settings.companyName) setCompanyName(settings.companyName);
      
      const currentUser = db.getCurrentUser();
      if (currentUser) setAdminName(currentUser.fullName);
      
      setLoading(false);
    };
    fetchStats();
  }, []);

  return (
    <main className="overview-wrapper">
      <title>Panel Principal | {companyName}</title>
      
      {/* Background ambient light - Pure CSS for PageSpeed */}
      <div className="ambient-orb orb-1"></div>
      <div className="ambient-orb orb-2"></div>

      <div className="content-container">
        
        {/* Superior Minimalist Section */}
        <header className="overview-header animate-reveal">
          <div className="welcome-text">
            <h1 className="text-display">Hola, {adminName.split(' ')[0]}.</h1>
            <nav className="breadcrumb text-muted tracking-wide uppercase text-xs font-800">
               <LayoutDashboard size={12} />
               <span>Panel de Control General</span>
            </nav>
          </div>
          <div className="icon-box-gold-large shadow-gold">
            <ShieldCheck size={36} strokeWidth={1.5} />
          </div>
        </header>

        {/* Central Authored Minimalist Block */}
        <section className="central-hero animate-reveal stagger-1">
          <div className="hero-glass-plate">
            <h2 className="brand-title">{companyName}</h2>
            <div className="divider"></div>
            <p className="author-text">Sistema de Compliance Institucional</p>
            <p className="author-signature">Supervisado por oficial de cumplimiento autorizado</p>
          </div>
        </section>

        {/* Essential Metrics */}
        <section className="metrics-grid animate-reveal stagger-2">
          
          <article className="metric-glass-card">
            <div className="metric-header">
              <Users size={16} className="text-muted" />
              <h3 className="metric-title">Usuarios</h3>
            </div>
            <div className="metric-value">{loading ? '...' : stats.users}</div>
            <div className="metric-sparkline"></div>
          </article>

          <article className="metric-glass-card">
            <div className="metric-header">
              <Building2 size={16} className="text-muted" />
              <h3 className="metric-title">Sucursales</h3>
            </div>
            <div className="metric-value">{loading ? '...' : stats.branches}</div>
            <div className="metric-sparkline highlight"></div>
          </article>

          <article className="metric-glass-card">
            <div className="metric-header">
              <BookOpen size={16} className="text-muted" />
              <h3 className="metric-title">Módulos</h3>
            </div>
            <div className="metric-value">{loading ? '...' : stats.evaluations}</div>
            <div className="metric-sparkline"></div>
          </article>

        </section>

      </div>

      <style jsx>{`
        .overview-wrapper {
          min-height: calc(100vh - 8rem);
          background: #020617;
          position: relative;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 32px;
          margin: 1rem;
          box-shadow: 0 40px 100px -20px rgba(0,0,0,0.5);
          font-family: 'Inter', -apple-system, sans-serif;
        }

        .ambient-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(120px);
          z-index: -1;
          opacity: 0.1;
        }
        .orb-1 { width: 500px; height: 500px; background: var(--gold-refined); top: -200px; right: -100px; }
        .orb-2 { width: 600px; height: 600px; background: #3b82f6; bottom: -300px; left: -200px; }

        .content-container {
          width: 100%;
          max-width: 1000px;
          display: flex;
          flex-direction: column;
          gap: 5rem;
          padding: 2rem;
        }

        .overview-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-bottom: 2rem;
          border-bottom: 1px solid rgba(255, 255, 255, 0.05);
        }

        .welcome-text h1 {
          font-size: 4rem;
          font-weight: 200;
          letter-spacing: -0.04em;
          color: white;
          margin: 0;
          line-height: 1;
        }

        .breadcrumb { 
          display: flex; 
          align-items: center; 
          gap: 0.5rem; 
          margin-top: 1rem; 
          color: rgba(255, 255, 255, 0.3);
        }

        .icon-box-gold-large {
          width: 90px;
          height: 90px;
          background: rgba(197, 160, 46, 0.05);
          color: var(--gold-refined);
          border-radius: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(197, 160, 46, 0.2);
          box-shadow: 0 20px 40px rgba(0,0,0,0.3);
        }

        .central-hero { display: flex; justify-content: center; }
        .hero-glass-plate {
          text-align: center;
          padding: 5rem 7rem;
          background: rgba(255, 255, 255, 0.015);
          backdrop-filter: blur(30px);
          -webkit-backdrop-filter: blur(30px);
          border: 1px solid rgba(255, 255, 255, 0.03);
          border-radius: 48px;
          box-shadow: 0 30px 60px rgba(0, 0, 0, 0.4);
        }

        .brand-title {
          font-size: 2.25rem;
          font-weight: 800;
          letter-spacing: -0.01em;
          color: white;
          margin: 0;
        }

        .divider {
          width: 50px;
          height: 3px;
          background: var(--gold-refined);
          margin: 2rem auto;
          border-radius: 99px;
          box-shadow: 0 0 15px var(--gold-glow);
        }

        .author-text {
          color: rgba(255, 255, 255, 0.5);
          font-size: 0.85rem;
          font-weight: 700;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          margin-bottom: 0.5rem;
        }

        .author-signature {
          color: rgba(255, 255, 255, 0.3);
          font-size: 0.8rem;
          font-style: italic;
        }

        .metrics-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 2.5rem;
        }

        .metric-glass-card {
          background: rgba(255, 255, 255, 0.01);
          border: 1px solid rgba(255, 255, 255, 0.02);
          border-radius: 28px;
          padding: 2rem;
          position: relative;
          transition: 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .metric-glass-card:hover {
          background: rgba(255, 255, 255, 0.03);
          transform: translateY(-8px);
          border-color: rgba(197, 160, 46, 0.2);
        }

        .metric-header { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1.5rem; }
        .metric-title { font-size: 0.75rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; color: rgba(255, 255, 255, 0.3); margin: 0; }
        .metric-value { font-size: 3rem; font-weight: 300; color: white; line-height: 1; }

        .metric-sparkline {
          position: absolute; bottom: 0; left: 0; height: 3px; width: 25%;
          background: rgba(255, 255, 255, 0.05); border-radius: 0 99px 99px 0;
        }
        .metric-sparkline.highlight { background: var(--gold-refined); box-shadow: 0 0 10px var(--gold-glow); width: 40%; }

        @media (max-width: 900px) {
          .content-container { gap: 3rem; }
          .metrics-grid { grid-template-columns: 1fr; }
          .welcome-text h1 { font-size: 3rem; }
          .hero-glass-plate { padding: 3rem 2rem; }
        }
      `}</style>
    </main>
  );
}
