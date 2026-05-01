-- ============================================================
-- COMPLIANCE SAAS — SCHEMA v2.0  (Ejecutar en Supabase SQL Editor)
-- ============================================================

-- Limpiar todo
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS attempts CASCADE;
DROP TABLE IF EXISTS settings CASCADE;
DROP TABLE IF EXISTS evaluations CASCADE;
DROP TABLE IF EXISTS questions CASCADE;
DROP TABLE IF EXISTS branches CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS companies CASCADE;
DROP TABLE IF EXISTS organizations CASCADE;

-- 1. ORGANIZATIONS (Consultoras)
CREATE TABLE organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contact_email TEXT,
  is_enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. COMPANIES (Empresas Clientes de cada Consultora)
CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
  is_enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. BRANCHES (Sucursales de cada Empresa Cliente)
CREATE TABLE branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  location TEXT,
  supervisor_authorized BOOLEAN DEFAULT false,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. USERS
-- superadmin → sin org ni company
-- consultant → solo organization_id
-- admin      → organization_id + company_id (Encargado de Cumplimiento)
-- supervisor → organization_id + company_id + branch_id
-- user       → organization_id + company_id (Cajero/Operador)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('superadmin','consultant','admin','supervisor','user')),
  organization_id TEXT REFERENCES organizations(id),
  company_id UUID REFERENCES companies(id),
  branch_id UUID REFERENCES branches(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. EVALUATIONS (Creadas por la Consultora, usadas por sus empresas cliente)
CREATE TABLE evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  study_text TEXT,
  pdf_url TEXT,
  questions JSONB DEFAULT '[]',
  shuffle_questions BOOLEAN DEFAULT false,
  shuffle_options BOOLEAN DEFAULT false,
  limit_questions INTEGER DEFAULT 10,
  status TEXT DEFAULT 'active',
  organization_id TEXT REFERENCES organizations(id),
  assigned_company_ids JSONB DEFAULT '[]',
  allow_admin_view BOOLEAN DEFAULT false,  -- Si true, el admin (Enc. Cumplimiento) puede ver material y preguntas en solo lectura
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Migración para bases de datos existentes
-- ALTER TABLE evaluations ADD COLUMN IF NOT EXISTS assigned_company_ids JSONB DEFAULT '[]';
-- ALTER TABLE evaluations ADD COLUMN IF NOT EXISTS allow_admin_view BOOLEAN DEFAULT false;

-- 6. QUESTIONS (Banco de preguntas, por consultora)
CREATE TABLE questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  text TEXT NOT NULL,
  options JSONB DEFAULT '[]',
  organization_id TEXT REFERENCES organizations(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 7. ATTEMPTS (Intentos de examen, vinculados a empresa cliente)
CREATE TABLE attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  quiz_id UUID REFERENCES evaluations(id) ON DELETE CASCADE,
  score FLOAT DEFAULT 0,
  responses JSONB DEFAULT '[]',
  company_id UUID REFERENCES companies(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 8. SETTINGS (Logo/firma por empresa cliente, id = company_id)
CREATE TABLE settings (
  id TEXT PRIMARY KEY,
  company_name TEXT,
  company_logo TEXT,
  company_signature TEXT,
  is_enabled BOOLEAN DEFAULT true,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 9. AUDIT LOGS
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor TEXT,
  action TEXT,
  entity_type TEXT,
  details TEXT,
  organization_id TEXT,
  company_id TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Usuario Super Admin inicial
INSERT INTO users (username, password, full_name, role)
VALUES ('admin', 'admin123', 'Super Admin', 'superadmin');
