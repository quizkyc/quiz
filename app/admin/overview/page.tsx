'use client';
import { useState, useEffect } from 'react';
import { db } from '@/lib/db';
import { ShieldCheck, Users, Building2, BookOpen } from 'lucide-react';

export default function AdminOverview() {
  const [stats, setStats] = useState({ users: 0, branches: 0, evaluations: 0 });
  const [adminName, setAdminName] = useState('Administrador');

  useEffect(() => {
    const fetchStats = async () => {
      const [users, branches, evals] = await Promise.all([
        db.getUsers(),
        db.getBranches(),
        db.getEvaluations()
      ]);
      setStats({
        users: users.length,
        branches: branches.length,
        evaluations: evals.length
      });
      const currentUser = db.getCurrentUser();
      if (currentUser) setAdminName(currentUser.fullName);
    };
    fetchStats();
  }, []);

  return (
    <div className="overview-wrapper">
      {/* Background ambient light */}
      <div className="ambient-orb orb-1"></div>
      <div className="ambient-orb orb-2"></div>

      <div className="content-container">
        
        {/* Superior Minimalist Section */}
        <header className="overview-header animate-reveal">
          <div className="welcome-text">
            <h1 className="text-display">Hola, {adminName.split(' ')[0]}.</h1>
            <p className="text-muted tracking-wide uppercase text-xs font-800">Panel de Control General</p>
          </div>
          <div className="icon-box-gold-large shadow-gold">
            <ShieldCheck size={36} strokeWidth={1.5} />
          </div>
        </header>

        {/* Central Authored Minimalist Block */}
        <div className="central-hero animate-reveal stagger-1">
          <div className="hero-glass-plate">
            <h2 className="brand-title">Compliance Hub</h2>
            <div className="divider"></div>
            <p className="author-text">Sistema de Compliance Institucional</p>
            <p className="author-signature">Desarrollado por <strong>Juan Bentos</strong></p>
          </div>
        </div>

        {/* Essential Metrics */}
        <div className="metrics-grid animate-reveal stagger-2">
          
          <div className="metric-glass-card">
            <div className="metric-header">
              <Users size={16} className="text-muted" />
              <span className="metric-title">Usuarios</span>
            </div>
            <div className="metric-value">{stats.users}</div>
            <div className="metric-sparkline"></div>
          </div>

          <div className="metric-glass-card">
            <div className="metric-header">
              <Building2 size={16} className="text-muted" />
              <span className="metric-title">Sucursales</span>
            </div>
            <div className="metric-value">{stats.branches}</div>
            <div className="metric-sparkline highlight"></div>
          </div>

          <div className="metric-glass-card">
            <div className="metric-header">
              <BookOpen size={16} className="text-muted" />
              <span className="metric-title">Módulos</span>
            </div>
            <div className="metric-value">{stats.evaluations}</div>
            <div className="metric-sparkline"></div>
          </div>

        </div>

      </div>

      <style jsx>{`
        .overview-wrapper {
          min-height: calc(100vh - 4rem);
          background: var(--navy-deep);
          position: relative;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 20px;
        }

        .ambient-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(100px);
          z-index: -1;
          opacity: 0.15;
        }

        .orb-1 { width: 400px; height: 400px; background: var(--gold-refined); top: -100px; right: -50px; }
        .orb-2 { width: 500px; height: 500px; background: #3b82f6; bottom: -200px; left: -100px; opacity: 0.08; }

        .content-container {
          width: 100%;
          max-width: 900px;
          display: flex;
          flex-direction: column;
          gap: 4rem;
        }

        .overview-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          padding-bottom: 2rem;
          border-bottom: 1px solid rgba(255, 255, 255, 0.05);
        }

        .text-display {
          font-size: 3.5rem;
          font-weight: 300;
          letter-spacing: -0.03em;
          color: white;
          margin-bottom: 0.5rem;
          line-height: 1;
        }

        .text-muted { color: rgba(255, 255, 255, 0.4); }
        .tracking-wide { letter-spacing: 0.1em; }

        .icon-box-gold-large {
          width: 80px;
          height: 80px;
          background: rgba(197, 160, 46, 0.1);
          color: var(--gold-refined);
          border-radius: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(197, 160, 46, 0.2);
          box-shadow: 0 0 40px rgba(197, 160, 46, 0.15);
        }

        .central-hero {
          display: flex;
          justify-content: center;
        }

        .hero-glass-plate {
          text-align: center;
          padding: 4rem 5rem;
          background: rgba(255, 255, 255, 0.02);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.05);
          border-radius: 32px;
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1);
        }

        .brand-title {
          font-size: 2rem;
          font-weight: 800;
          letter-spacing: -0.02em;
          background: linear-gradient(to right, #fff, rgba(255,255,255,0.5));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          margin: 0;
        }

        .divider {
          width: 40px;
          height: 2px;
          background: var(--gold-refined);
          margin: 1.5rem auto;
          border-radius: 2px;
          opacity: 0.8;
        }

        .author-text {
          color: rgba(255, 255, 255, 0.6);
          font-size: 0.9rem;
          font-weight: 400;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          margin-bottom: 0.5rem;
        }

        .author-signature {
          color: rgba(255, 255, 255, 0.4);
          font-size: 0.8rem;
        }

        .author-signature strong {
          color: var(--gold-refined);
          font-weight: 600;
        }

        .metrics-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 2rem;
        }

        .metric-glass-card {
          background: rgba(255, 255, 255, 0.015);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255, 255, 255, 0.04);
          border-radius: 20px;
          padding: 1.5rem;
          position: relative;
          overflow: hidden;
          transition: transform 0.4s ease, background 0.4s ease;
        }

        .metric-glass-card:hover {
          background: rgba(255, 255, 255, 0.03);
          transform: translateY(-5px);
        }

        .metric-header {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin-bottom: 1rem;
        }

        .metric-title {
          font-size: 0.75rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: rgba(255, 255, 255, 0.4);
        }

        .metric-value {
          font-size: 2.5rem;
          font-weight: 300;
          color: white;
          font-family: monospace;
          letter-spacing: -0.05em;
        }

        .metric-sparkline {
          position: absolute;
          bottom: 0;
          left: 0;
          height: 2px;
          width: 30%;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 0 2px 2px 0;
        }

        .metric-sparkline.highlight {
          background: var(--gold-refined);
          opacity: 0.5;
          width: 50%;
        }

        @media (max-width: 768px) {
          .metrics-grid {
            grid-template-columns: 1fr;
          }
          .hero-glass-plate {
            padding: 3rem 2rem;
          }
          .text-display {
            font-size: 2.5rem;
          }
          .overview-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 1.5rem;
          }
        }
      `}</style>
    </div>
  );
}
