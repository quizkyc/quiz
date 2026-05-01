'use client';

import { supabase } from './supabase';

// ============================================================
// TYPES
// ============================================================

export interface User {
  id: string;
  username: string;
  password?: string;
  fullName: string;
  role: 'superadmin' | 'consultant' | 'admin' | 'supervisor' | 'user';
  organizationId?: string; // consultora
  companyId?: string;      // empresa cliente
  branchId?: string;       // sucursal
}

export interface Organization {
  id: string;
  name: string;
  contactEmail?: string;
  isEnabled: boolean;
  createdAt?: string;
}

export interface Company {
  id: string;
  name: string;
  organizationId: string;
  isEnabled: boolean;
  createdAt?: string;
}

export interface Branch {
  id: string;
  name: string;
  location: string;
  supervisorAuthorized?: boolean;
  companyId?: string;
}

export interface Option {
  id: string;
  text: string;
  weight: number;
}

export interface Question {
  id: string;
  text: string;
  options: Option[];
}

export interface EvaluationMaterial {
  name: string;
  data: string;
  type: string;
}

export interface Evaluation {
  id: string;
  title: string;
  description: string;
  studyText: string;
  materials?: EvaluationMaterial[];
  questions: Question[];
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  limitQuestions: number;
  createdAt: string;
  status: 'active' | 'closed';
  organizationId?: string;
  assignedCompanyIds?: string[];
  allowAdminView?: boolean;  // almacenado en settings table, no requiere columna extra
}

export interface Attempt {
  id: string;
  userId: string;
  quizId: string;
  score: number;
  date: string;
  responses: { questionId: string; optionId: string }[];
  companyId?: string;
}

export interface AuditLog {
  id: string;
  created_at: string;
  actor: string;
  action: string;
  entity_type: string;
  details: string;
  organization_id?: string;
  company_id?: string;
}

const SESSION_KEY = 'compliance_session';
const isServer = typeof window === 'undefined';

// ============================================================
// HELPER: get current user from localStorage
// ============================================================
const getCurrentUser = (): User | null => {
  if (isServer) return null;
  const session = localStorage.getItem(SESSION_KEY);
  return session ? JSON.parse(session) : null;
};

// ============================================================
// DB
// ============================================================
export const db = {
  getCurrentUser,

  // ----------------------------------------------------------
  // AUTH
  // ----------------------------------------------------------
  login: async (username: string, password: string): Promise<User | null> => {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('username', username)
      .eq('password', password)
      .single();

    if (data && !error) {
      const user: User = {
        id: data.id,
        username: data.username,
        fullName: data.full_name,
        role: data.role as User['role'],
        organizationId: data.organization_id || undefined,
        companyId: data.company_id || undefined,
        branchId: data.branch_id || undefined,
      };
      if (!isServer) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      return user;
    }
    return null;
  },

  logout: () => {
    if (!isServer) localStorage.removeItem(SESSION_KEY);
  },

  // ----------------------------------------------------------
  // AUDIT
  // ----------------------------------------------------------
  logAuditAction: async (action: string, entityType: string, details: string) => {
    const user = getCurrentUser();
    try {
      await supabase.from('audit_logs').insert([{
        actor: user?.fullName || 'Sistema',
        action,
        entity_type: entityType,
        details,
        organization_id: user?.organizationId || null,
        company_id: user?.companyId || null,
      }]);
    } catch (err) {
      console.error('Audit log error:', err);
    }
  },

  getAuditLogs: async (): Promise<AuditLog[]> => {
    const user = getCurrentUser();
    if (!user) return [];

    let query = supabase.from('audit_logs').select('*').order('created_at', { ascending: false });

    // AISLAMIENTO DE DATOS
    if (user.role === 'consultant') {
      // La consultora SOLO ve logs de su propia organización (y de sus empresas cliente)
      query = query.eq('organization_id', user.organizationId!);
    } else if (user.role === 'superadmin') {
      // El superadmin no tiene filtros por defecto (ve todo)
    } else {
      // Cualquier otro rol (como 'admin' de empresa) no debería llegar aquí según el Sidebar,
      // pero por seguridad, si llegara, solo vería los de su propia empresa.
      if (user.companyId) {
        query = query.eq('company_id', user.companyId);
      } else {
        return []; // Si no tiene empresa y no es admin global, no ve nada.
      }
    }

    const { data, error } = await query;
    if (error) return [];
    return data as AuditLog[];
  },

  // ----------------------------------------------------------
  // ORGANIZATIONS (Consultoras — solo superadmin)
  // ----------------------------------------------------------
  getOrganizations: async (): Promise<Organization[]> => {
    const { data, error } = await supabase.from('organizations').select('*').order('name');
    if (error) return [];
    return data.map(d => ({
      id: d.id,
      name: d.name,
      contactEmail: d.contact_email,
      isEnabled: d.is_enabled,
      createdAt: d.created_at,
    }));
  },

  saveOrganization: async (org: Organization) => {
    const payload = {
      name: org.name,
      contact_email: org.contactEmail,
      is_enabled: org.isEnabled,
    };
    // Check if exists
    const { data: existing } = await supabase.from('organizations').select('id').eq('id', org.id).single();
    if (existing) {
      await supabase.from('organizations').update(payload).eq('id', org.id);
    } else {
      const id = org.id || org.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      await supabase.from('organizations').insert([{ ...payload, id }]);
    }
    await db.logAuditAction('GUARDAR', 'Organización', `Organización: ${org.name}`);
  },

  // ----------------------------------------------------------
  // COMPANIES (Empresas Clientes — gestionadas por consultores)
  // ----------------------------------------------------------
  getCompanies: async (): Promise<Company[]> => {
    const user = getCurrentUser();
    if (!user) return [];

    let query = supabase.from('companies').select('*').order('name');
    // Superadmin ve todo; consultant ve solo las suyas; admin ve solo la propia
    if (user.role === 'consultant') {
      query = query.eq('organization_id', user.organizationId!);
    } else if (user.role === 'admin' || user.role === 'supervisor') {
      query = query.eq('id', user.companyId!);
    }

    const { data, error } = await query;
    if (error) return [];
    return data.map(d => ({
      id: d.id,
      name: d.name,
      organizationId: d.organization_id,
      isEnabled: d.is_enabled,
      createdAt: d.created_at,
    }));
  },

  // Devuelve la empresa del usuario logueado (para admin/supervisor)
  getMyCompany: async (): Promise<Company | null> => {
    const user = getCurrentUser();
    if (!user?.companyId) return null;
    const { data, error } = await supabase
      .from('companies')
      .select('*')
      .eq('id', user.companyId)
      .single();
    if (error || !data) return null;
    return {
      id: data.id,
      name: data.name,
      organizationId: data.organization_id,
      isEnabled: data.is_enabled,
      createdAt: data.created_at,
    };
  },

  saveCompany: async (company: Partial<Company>) => {
    const user = getCurrentUser();
    const orgId = company.organizationId || user?.organizationId;
    const payload = {
      name: company.name,
      organization_id: orgId,
      is_enabled: company.isEnabled ?? true,
    };

    if (company.id) {
      await supabase.from('companies').update(payload).eq('id', company.id);
    } else {
      await supabase.from('companies').insert([payload]);
    }
    await db.logAuditAction('GUARDAR', 'Empresa', `Empresa: ${company.name}`);
  },

  // ----------------------------------------------------------
  // USERS
  // ----------------------------------------------------------
  getUsers: async (): Promise<User[]> => {
    const user = getCurrentUser();
    if (!user) return [];

    let query = supabase.from('users').select('*').order('full_name');

    if (user.role === 'superadmin') {
      // Ve todos
    } else if (user.role === 'consultant') {
      // Ve todos los usuarios de sus empresas (misma org)
      query = query.eq('organization_id', user.organizationId!);
    } else if (user.role === 'admin') {
      // Ve a todos los de su empresa
      query = query.eq('company_id', user.companyId!);
    } else if (user.role === 'supervisor') {
      // Ve solo cajeros de su sucursal
      query = query
        .eq('company_id', user.companyId!)
        .eq('role', 'user');
    } else {
      return [];
    }

    const { data, error } = await query;
    if (error) return [];
    return data.map(d => ({
      id: d.id,
      username: d.username,
      fullName: d.full_name,
      role: d.role as User['role'],
      organizationId: d.organization_id,
      companyId: d.company_id,
      branchId: d.branch_id,
    }));
  },

  saveUser: async (user: Partial<User> & { id: string }) => {
    const currentUser = getCurrentUser();
    const payload = {
      username: user.username,
      password: user.password || '123',
      full_name: user.fullName,
      role: user.role,
      organization_id: user.organizationId || currentUser?.organizationId || null,
      company_id: user.companyId || currentUser?.companyId || null,
      branch_id: user.branchId || null,
    };

    const isNew = !user.id || user.id.length < 20;
    if (!isNew) {
      await supabase.from('users').update(payload).eq('id', user.id);
      await db.logAuditAction('ACTUALIZAR', 'Usuario', `Actualizado: ${user.fullName} (${user.role})`);
    } else {
      await supabase.from('users').insert([payload]);
      await db.logAuditAction('CREAR', 'Usuario', `Creado: ${user.fullName} (${user.role})`);
    }
  },

  deleteUser: async (id: string) => {
    await supabase.from('users').delete().eq('id', id);
    await db.logAuditAction('ELIMINAR', 'Usuario', `Eliminado usuario ID: ${id}`);
  },

  // ----------------------------------------------------------
  // EVAL PERMISSIONS (allowAdminView — almacenado en settings, sin DDL)
  // Clave especial: settings.id = 'eval_permissions'
  // Valor: { [evalId]: boolean }
  // ----------------------------------------------------------
  getEvalPermissions: async (): Promise<Record<string, boolean>> => {
    try {
      const { data, error } = await supabase
        .from('settings')
        .select('company_name')
        .eq('id', 'eval_permissions')
        .single();
      if (error || !data) return {};
      return JSON.parse(data.company_name || '{}');
    } catch {
      return {};
    }
  },

  saveEvalPermission: async (evalId: string, allowed: boolean): Promise<void> => {
    const current = await db.getEvalPermissions();
    const updated = { ...current, [evalId]: allowed };
    await supabase.from('settings').upsert({
      id: 'eval_permissions',
      company_name: JSON.stringify(updated),
      updated_at: new Date().toISOString(),
    });
  },

  // ----------------------------------------------------------
  // EVALUATIONS (Pertenecen a la Consultora)
  // ----------------------------------------------------------
  getEvaluations: async (): Promise<Evaluation[]> => {
    const user = getCurrentUser();
    if (!user) return [];

    let query = supabase.from('evaluations').select('*').order('created_at', { ascending: false });

    // Traemos todos los de la consultora para filtrar de forma más robusta en JS
    if (user.role !== 'superadmin') {
      if (!user.organizationId) return [];
      query = query.eq('organization_id', user.organizationId);
    }

    const { data, error } = await query;
    if (error || !data) return [];

    // Cargar permisos de allowAdminView desde settings
    const permissions = await db.getEvalPermissions();

    // Transformamos y filtramos en JS
    const allEvals = data.map(d => {
      let materials: EvaluationMaterial[] = [];
      try {
        materials = d.pdf_url ? JSON.parse(d.pdf_url) : [];
      } catch {
        if (d.pdf_url) materials = [{ name: 'Documento', data: d.pdf_url, type: 'application/pdf' }];
      }
      return {
        id: d.id,
        title: d.title,
        description: d.description,
        studyText: d.study_text,
        materials,
        questions: d.questions || [],
        shuffleQuestions: d.shuffle_questions,
        shuffleOptions: d.shuffle_options,
        limitQuestions: d.limit_questions,
        createdAt: d.created_at,
        status: (d.status as 'active' | 'closed') || 'active',
        organizationId: d.organization_id,
        assignedCompanyIds: d.assigned_company_ids || [],
        allowAdminView: permissions[d.id] ?? false,
      };
    });

    // Si es consultor o superadmin, ve todos los de la organización
    if (user.role === 'consultant' || user.role === 'superadmin') {
      return allEvals;
    }

    // Si es un empleado/admin de empresa, solo ve los asignados a su empresa
    return allEvals.filter(e => 
      e.assignedCompanyIds && e.assignedCompanyIds.includes(user.companyId || '')
    );
  },

  getEvaluation: async (id: string): Promise<Evaluation | null> => {
    const evals = await db.getEvaluations();
    return evals.find(e => e.id === id) || null;
  },

  saveEvaluation: async (evaluation: Partial<Evaluation> & { id: string }) => {
    const user = getCurrentUser();
    const orgId = evaluation.organizationId || user?.organizationId;
    const payload = {
      title: evaluation.title,
      description: evaluation.description,
      study_text: evaluation.studyText,
      pdf_url: JSON.stringify(evaluation.materials || []),
      questions: evaluation.questions,
      shuffle_questions: evaluation.shuffleQuestions,
      shuffle_options: evaluation.shuffleOptions,
      limit_questions: evaluation.limitQuestions,
      status: evaluation.status || 'active',
      organization_id: orgId,
      assigned_company_ids: evaluation.assignedCompanyIds || [],
    };

    const isNew = !evaluation.id || evaluation.id.length < 20;
    if (!isNew) {
      await supabase.from('evaluations').update(payload).eq('id', evaluation.id);
      await db.logAuditAction('ACTUALIZAR', 'Evaluación', `Actualizada: ${evaluation.title}`);
    } else {
      await supabase.from('evaluations').insert([payload]);
      await db.logAuditAction('CREAR', 'Evaluación', `Creada: ${evaluation.title}`);
    }

    // Guardar el permiso allowAdminView en settings (no requiere DDL)
    if (evaluation.allowAdminView !== undefined && evaluation.id) {
      await db.saveEvalPermission(evaluation.id, evaluation.allowAdminView);
    }
  },

  deleteEvaluation: async (id: string) => {
    await supabase.from('evaluations').delete().eq('id', id);
    await db.logAuditAction('ELIMINAR', 'Evaluación', `Eliminada evaluación ID: ${id}`);
  },

  // ----------------------------------------------------------
  // QUESTIONS (Banco de preguntas — por consultora)
  // ----------------------------------------------------------
  getQuestions: async (): Promise<Question[]> => {
    const user = getCurrentUser();
    let query = supabase.from('questions').select('*').order('created_at');
    if (user?.organizationId) {
      query = query.eq('organization_id', user.organizationId);
    }
    const { data, error } = await query;
    if (error) return [];
    return data.map(d => ({ id: d.id, text: d.text, options: d.options as Option[] }));
  },

  saveQuestion: async (question: Question) => {
    const user = getCurrentUser();
    const payload = { text: question.text, options: question.options, organization_id: user?.organizationId };
    const isNew = !question.id || question.id.length < 20;
    if (!isNew) {
      await supabase.from('questions').update(payload).eq('id', question.id);
    } else {
      await supabase.from('questions').insert([payload]);
    }
  },

  deleteQuestion: async (id: string) => {
    await supabase.from('questions').delete().eq('id', id);
  },

  // ----------------------------------------------------------
  // BRANCHES (Sucursales — por empresa cliente)
  // ----------------------------------------------------------
  getBranches: async (): Promise<Branch[]> => {
    const user = getCurrentUser();
    if (!user) return [];

    let query = supabase.from('branches').select('*').order('name');

    if (user.role === 'admin' || user.role === 'supervisor') {
      query = query.eq('company_id', user.companyId!);
    } else if (user.role === 'consultant') {
      // Obtener todas las branches de las empresas de esta consultora
      const { data: companies } = await supabase
        .from('companies')
        .select('id')
        .eq('organization_id', user.organizationId!);
      const companyIds = companies?.map(c => c.id) || [];
      if (companyIds.length === 0) return [];
      query = query.in('company_id', companyIds);
    }

    const { data, error } = await query;
    if (error) return [];
    return data.map(d => ({
      id: d.id,
      name: d.name,
      location: d.location,
      supervisorAuthorized: d.supervisor_authorized,
      companyId: d.company_id,
    }));
  },

  saveBranch: async (branch: Branch) => {
    const user = getCurrentUser();
    const companyId = branch.companyId || user?.companyId;
    const payload = {
      name: branch.name,
      location: branch.location,
      supervisor_authorized: branch.supervisorAuthorized,
      company_id: companyId,
    };

    const isNew = !branch.id || branch.id.length < 20;
    if (!isNew) {
      await supabase.from('branches').update(payload).eq('id', branch.id);
      await db.logAuditAction('ACTUALIZAR', 'Sucursal', `Actualizada: ${branch.name}`);
    } else {
      await supabase.from('branches').insert([payload]);
      await db.logAuditAction('CREAR', 'Sucursal', `Creada: ${branch.name}`);
    }
  },

  deleteBranch: async (id: string) => {
    await supabase.from('branches').delete().eq('id', id);
    await db.logAuditAction('ELIMINAR', 'Sucursal', `Eliminada sucursal ID: ${id}`);
  },

  // ----------------------------------------------------------
  // ATTEMPTS
  // ----------------------------------------------------------
  getAttempts: async (userId?: string): Promise<Attempt[]> => {
    const user = getCurrentUser();
    if (!user) return [];

    let query = supabase.from('attempts').select('*').order('created_at', { ascending: false });

    if (user.role === 'user') {
      query = query.eq('user_id', user.id);
    } else if (user.role === 'admin' || user.role === 'supervisor') {
      query = query.eq('company_id', user.companyId!);
    } else if (user.role === 'consultant') {
      const { data: companies } = await supabase
        .from('companies')
        .select('id')
        .eq('organization_id', user.organizationId!);
      const companyIds = companies?.map(c => c.id) || [];
      if (companyIds.length > 0) {
        query = query.in('company_id', companyIds);
      }
    }

    if (userId) query = query.eq('user_id', userId);

    const { data, error } = await query;
    if (error) return [];
    return data.map(d => ({
      id: d.id,
      userId: d.user_id,
      quizId: d.quiz_id,
      score: d.score,
      date: d.created_at,
      responses: d.responses,
      companyId: d.company_id,
    }));
  },

  saveAttempt: async (attempt: Attempt) => {
    const user = getCurrentUser();
    await supabase.from('attempts').insert([{
      user_id: attempt.userId,
      quiz_id: attempt.quizId,
      score: attempt.score,
      responses: attempt.responses,
      company_id: user?.companyId || null,
    }]);
  },

  hasPassedQuiz: async (userId: string, quizId: string): Promise<boolean> => {
    const { data, error } = await supabase
      .from('attempts')
      .select('id')
      .eq('user_id', userId)
      .eq('quiz_id', quizId)
      .gte('score', 70)
      .limit(1);
    if (error || !data) return false;
    return data.length > 0;
  },

  resetQuizForUser: async (userId: string, quizId: string) => {
    await supabase.from('attempts').delete().eq('user_id', userId).eq('quiz_id', quizId);
  },

  // ----------------------------------------------------------
  // SETTINGS (por empresa cliente — id = company_id)
  // ----------------------------------------------------------
  getSettings: async () => {
    const user = getCurrentUser();
    const settingsId = user?.companyId || user?.id || 'default';

    try {
      const { data, error } = await supabase
        .from('settings')
        .select('*')
        .eq('id', settingsId)
        .single();

      if (error || !data) {
        return { isEnabled: true, companyName: 'Portal de Cumplimiento', companyLogo: '', companySignature: '' };
      }
      return {
        isEnabled: data.is_enabled !== false, // Default to true if not explicitly false
        companyName: data.company_name,
        companyLogo: data.company_logo,
        companySignature: data.company_signature || '',
      };
    } catch (e) {
      return { isEnabled: true, companyName: 'Portal de Cumplimiento', companyLogo: '', companySignature: '' };
    }
  },

  saveSettings: async (settings: { isEnabled: boolean; companyName: string; companyLogo: string; companySignature?: string }) => {
    const user = getCurrentUser();
    const settingsId = user?.companyId || user?.id || 'default';
    
    // NO guardar el logo completo en LocalStorage para evitar QuotaExceededError
    if (!isServer) {
      try {
        const lightSettings = { ...settings, companyLogo: '', companySignature: '' };
        localStorage.setItem('appSettings', JSON.stringify(lightSettings));
      } catch (e) {
        console.warn('LocalStorage error:', e);
      }
    }

    try {
      await supabase.from('settings').upsert({
        id: settingsId,
        is_enabled: settings.isEnabled,
        company_name: settings.companyName,
        company_logo: settings.companyLogo,
        company_signature: settings.companySignature || '',
        updated_at: new Date().toISOString(),
      });
    } catch (e) {
      console.error('Database save error:', e);
    }
  },

  // ----------------------------------------------------------
  // AUTHORIZATIONS (stub — se puede expandir)
  // ----------------------------------------------------------
  getAuthorizations: async (): Promise<Record<string, boolean>> => {
    const users = await db.getUsers();
    const auths: Record<string, boolean> = {};
    users.forEach(u => auths[u.id] = true);
    return auths;
  },

  setUserAuthorization: async (_userId: string, _isAuthorized: boolean) => {},
  isUserAuthorized: async (_userId: string): Promise<boolean> => true,
};
