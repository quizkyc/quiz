'use client';

import { supabase } from './supabase';

// Types
export interface User {
  id: string;
  username: string;
  password?: string;
  fullName: string;
  role: 'admin' | 'user' | 'supervisor';
  branchId?: string;
}

export interface Branch {
  id: string;
  name: string;
  location: string;
  supervisorAuthorized?: boolean;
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
}

export interface Attempt {
  id: string;
  userId: string;
  quizId: string;
  score: number;
  date: string;
  responses: { questionId: string; optionId: string }[];
}

export interface AuditLog {
  id: string;
  created_at: string;
  actor: string;
  action: string;
  entity_type: string;
  details: string;
}

const STORAGE_KEYS = {
  SESSION: 'compliance_session'
};

const isServer = typeof window === 'undefined';

export const db = {
  // Audit
  logAuditAction: async (action: string, entityType: string, details: string) => {
    const user = db.getCurrentUser();
    const actorName = user ? user.fullName : 'Sistema / Desconocido';
    
    try {
      await supabase.from('audit_logs').insert([{
        actor: actorName,
        action,
        entity_type: entityType,
        details
      }]);
    } catch (err) {
      console.error('Error logging audit action:', err);
    }
  },

  getAuditLogs: async (): Promise<AuditLog[]> => {
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) return [];
    return data as AuditLog[];
  },

  // Auth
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
        role: data.role as 'admin' | 'user' | 'supervisor',
        branchId: data.branch_id
      };
      if (!isServer) localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(user));
      return user;
    }
    return null;
  },

  getCurrentUser: (): User | null => {
    if (isServer) return null;
    const session = localStorage.getItem(STORAGE_KEYS.SESSION);
    return session ? JSON.parse(session) : null;
  },

  logout: () => {
    if (!isServer) localStorage.removeItem(STORAGE_KEYS.SESSION);
  },

  // Users
  getUsers: async (): Promise<User[]> => {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('full_name');
    
    if (error) return [];
    return data.map(d => ({
      id: d.id,
      username: d.username,
      fullName: d.full_name,
      role: d.role as 'admin' | 'user' | 'supervisor',
      branchId: d.branch_id
    }));
  },

  saveUser: async (user: User) => {
    const upsertData = {
      username: user.username,
      password: user.password || '123',
      full_name: user.fullName,
      role: user.role,
      branch_id: user.branchId
    };

    if (user.id.length > 20) {
       await supabase.from('users').update(upsertData).eq('id', user.id);
       await db.logAuditAction('ACTUALIZAR', 'Usuario', `Actualizado usuario: ${user.fullName} (${user.role})`);
    } else {
       await supabase.from('users').insert([upsertData]);
       await db.logAuditAction('CREAR', 'Usuario', `Creado usuario: ${user.fullName} (${user.role})`);
    }
  },

  deleteUser: async (id: string) => {
    await supabase.from('users').delete().eq('id', id);
    await db.logAuditAction('ELIMINAR', 'Usuario', `Eliminado usuario con ID: ${id}`);
  },

  // Questions (Global Bank)
  getQuestions: async (): Promise<Question[]> => {
    const { data, error } = await supabase
      .from('questions')
      .select('*')
      .order('created_at');
    
    if (error) return [];
    return data.map(d => ({
      id: d.id,
      text: d.text,
      options: d.options as Option[]
    }));
  },

  saveQuestion: async (question: Question) => {
    const upsertData = {
      text: question.text,
      options: question.options
    };

    if (question.id.length > 20) {
      await supabase.from('questions').update(upsertData).eq('id', question.id);
      await db.logAuditAction('ACTUALIZAR', 'Pregunta', `Actualizada pregunta ID: ${question.id}`);
    } else {
      await supabase.from('questions').insert([upsertData]);
      await db.logAuditAction('CREAR', 'Pregunta', `Creada nueva pregunta: ${question.text.substring(0, 30)}...`);
    }
  },

  deleteQuestion: async (id: string) => {
    await supabase.from('questions').delete().eq('id', id);
    await db.logAuditAction('ELIMINAR', 'Pregunta', `Eliminada pregunta ID: ${id}`);
  },

  // Evaluations
  getEvaluations: async (): Promise<Evaluation[]> => {
    const { data, error } = await supabase
      .from('evaluations')
      .select('*')
      .order('created_at');
    
    if (error || !data || data.length === 0) {
      return [];
    }

    return data.map(d => {
      let materials = [];
      try {
        materials = d.pdf_url ? JSON.parse(d.pdf_url) : [];
      } catch (e) {
        // Fallback for old single URL data
        if (d.pdf_url) materials = [{ name: 'Documento original', data: d.pdf_url, type: 'application/pdf' }];
      }

      return {
        id: d.id,
        title: d.title,
        description: d.description,
        studyText: d.study_text,
        materials,
        questions: d.questions,
        shuffleQuestions: d.shuffle_questions,
        shuffleOptions: d.shuffle_options,
        limitQuestions: d.limit_questions,
        createdAt: d.created_at,
        status: (d.status as 'active' | 'closed') || 'active'
      };
    });
  },

  getEvaluation: async (id: string): Promise<Evaluation | null> => {
    const evals = await db.getEvaluations();
    return evals.find(e => e.id === id) || null;
  },

  saveEvaluation: async (evaluation: Evaluation) => {
    const upsertData = {
      title: evaluation.title,
      description: evaluation.description,
      study_text: evaluation.studyText,
      pdf_url: JSON.stringify(evaluation.materials || []),
      questions: evaluation.questions,
      shuffle_questions: evaluation.shuffleQuestions,
      shuffle_options: evaluation.shuffleOptions,
      limit_questions: evaluation.limitQuestions,
      status: evaluation.status || 'active'
    };

    if (evaluation.id.length > 20) {
      await supabase.from('evaluations').update(upsertData).eq('id', evaluation.id);
      await db.logAuditAction('ACTUALIZAR', 'Evaluación', `Actualizada evaluación: ${evaluation.title} (Estado: ${evaluation.status})`);
    } else {
      await supabase.from('evaluations').insert([upsertData]);
      await db.logAuditAction('CREAR', 'Evaluación', `Creada evaluación: ${evaluation.title}`);
    }
  },

  deleteEvaluation: async (id: string) => {
    await supabase.from('evaluations').delete().eq('id', id);
    await db.logAuditAction('ELIMINAR', 'Evaluación', `Eliminada evaluación ID: ${id}`);
  },

  // Settings
  getSettings: async () => {
    const { data, error } = await supabase
      .from('settings')
      .select('*')
      .eq('id', 'global')
      .single();
    
    if (error || !data) {
      return { isEnabled: true, companyName: 'Portal de Cumplimiento', companyLogo: '', companySignature: '' };
    }

    return {
      isEnabled: data.is_enabled,
      companyName: data.company_name,
      companyLogo: data.company_logo,
      companySignature: data.company_signature || ''
    };
  },

  saveSettings: async (settings: { isEnabled: boolean; companyName: string; companyLogo: string; companySignature?: string }) => {
    if (!isServer) {
      localStorage.setItem('appSettings', JSON.stringify(settings));
    }
    
    try {
      await supabase.from('settings').upsert({
        id: 'global',
        is_enabled: settings.isEnabled,
        company_name: settings.companyName,
        company_logo: settings.companyLogo,
        company_signature: settings.companySignature || '',
        updated_at: new Date().toISOString()
      });
    } catch (e) {
      console.warn("Could not save to DB, but localStorage is updated.", e);
    }
  },

  // Attempts
  getAttempts: async (userId?: string): Promise<Attempt[]> => {
    let query = supabase.from('attempts').select('*').order('created_at', { ascending: false });
    if (userId) query = query.eq('user_id', userId);
    
    const { data, error } = await query;
    if (error) return [];
    return data.map(d => ({
      id: d.id,
      userId: d.user_id,
      quizId: d.quiz_id || 'eval-1',
      score: d.score,
      date: d.created_at,
      responses: d.responses
    }));
  },

  saveAttempt: async (attempt: Attempt) => {
    await supabase.from('attempts').insert([{
      user_id: attempt.userId,
      score: attempt.score,
      responses: attempt.responses,
      quiz_id: attempt.quizId
    }]);
  },

  // Authorizations
  getAuthorizations: async (): Promise<Record<string, boolean>> => {
    const users = await db.getUsers();
    const auths: Record<string, boolean> = {};
    users.forEach(u => auths[u.id] = true);
    return auths;
  },

  setUserAuthorization: async (userId: string, isAuthorized: boolean) => {
    console.log(`Setting auth for ${userId} to ${isAuthorized}`);
  },

  isUserAuthorized: async (userId: string): Promise<boolean> => {
    return true; 
  },

  // Branches
  getBranches: async (): Promise<Branch[]> => {
    const { data, error } = await supabase
      .from('branches')
      .select('*')
      .order('name');
    
    if (error) {
      console.error('Error fetching branches:', error);
      return [];
    }
    return data.map(d => ({
      id: d.id,
      name: d.name,
      location: d.location,
      supervisorAuthorized: d.supervisor_authorized
    }));
  },

  saveBranch: async (branch: Branch) => {
    const upsertData = {
      name: branch.name,
      location: branch.location,
      supervisor_authorized: branch.supervisorAuthorized
    };

    let result;
    let actionType = 'CREAR';
    if (branch.id && branch.id.length > 20) {
      result = await supabase.from('branches').update(upsertData).eq('id', branch.id);
      actionType = 'ACTUALIZAR';
    } else {
      result = await supabase.from('branches').insert([upsertData]);
    }

    if (result.error) {
      console.error('Error saving branch:', result.error);
      throw result.error;
    } else {
      await db.logAuditAction(actionType, 'Sucursal', `${actionType === 'CREAR' ? 'Creada' : 'Actualizada'} sucursal: ${branch.name}`);
    }
  },

  deleteBranch: async (id: string) => {
    const { error } = await supabase.from('branches').delete().eq('id', id);
    if (error) {
      console.error('Error deleting branch:', error);
      throw error;
    } else {
      await db.logAuditAction('ELIMINAR', 'Sucursal', `Eliminada sucursal ID: ${id}`);
    }
  },

  // Quiz pass check
  hasPassedQuiz: async (userId: string, quizId: string): Promise<boolean> => {
    const { data, error } = await supabase
      .from('attempts')
      .select('id, score')
      .eq('user_id', userId)
      .eq('quiz_id', quizId)
      .gte('score', 70)
      .limit(1);
    
    if (error || !data) return false;
    return data.length > 0;
  },

  resetQuizForUser: async (userId: string, quizId: string) => {
    await supabase
      .from('attempts')
      .delete()
      .eq('user_id', userId)
      .eq('quiz_id', quizId);
  }
};
