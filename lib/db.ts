'use client';

// Types
export interface User {
  id: string;
  username: string;
  password?: string;
  fullName: string;
  role: 'admin' | 'user';
}

export interface Option {
  id: string;
  text: string;
  weight: number; // 1: Correct, 0.5: Partial, 0: Incorrect
}

export interface Question {
  id: string;
  text: string;
  options: Option[];
}

export interface Evaluation {
  id: string;
  title: string;
  description: string;
  studyText: string;
  pdfUrl?: string;
  questions: Question[];
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  limitQuestions: number; // 0 means show all
  createdAt: string;
}

export interface Attempt {
  id: string;
  userId: string;
  quizId: string; // Linked to Evaluation ID
  score: number;
  date: string;
  responses: { questionId: string; optionId: string }[];
}

// Mock DB Utility
const STORAGE_KEYS = {
  USERS: 'compliance_users',
  EVALUATIONS: 'compliance_evaluations', // Replaces raw questions
  ATTEMPTS: 'compliance_attempts',
  SESSION: 'compliance_session',
  SETTINGS: 'compliance_settings',
  AUTHORIZATIONS: 'compliance_authorizations',
  QUESTIONS: 'compliance_questions'
};

const isServer = typeof window === 'undefined';

const get = <T>(key: string, defaultValue: T): T => {
  if (isServer) return defaultValue;
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : defaultValue;
};

const save = <T>(key: string, data: T) => {
  if (isServer) return;
  localStorage.setItem(key, JSON.stringify(data));
};

// INITIAL DATA
const initialUsers: User[] = [
  { id: '1', username: 'admin', password: '123', fullName: 'Administrador Central', role: 'admin' },
  { id: '2', username: 'juan', password: '123', fullName: 'Juan Perez', role: 'user' }
];

const initialEvaluation: Evaluation = {
  id: 'eval-1',
  title: 'Módulo General de Cumplimiento',
  description: 'Conceptos fundamentales de prevención de lavado de activos en Uruguay.',
  studyText: `## Introducción al Cumplimiento Normativo\n\nEn este módulo aprenderás las bases de la normativa uruguaya sobre prevención de lavado de activos.\n\n### Puntos Clave:\n* **SIAF:** Sistema de información y análisis financiero.\n* **Debida Diligencia:** Procedimiento obligatorio para conocer al cliente.\n* **Reporte de Operación Sospechosa (ROS):** Obligación legal ante sospechas.\n\nRecuerda revisar el PDF adjunto si necesitas mayor detalle sobre umbrales y límites del BCU.`,
  pdfUrl: 'https://www.bcu.gub.uy/Servicios-Financieros-I/Paginas/Normativa.aspx',
  shuffleQuestions: true,
  shuffleOptions: true,
  limitQuestions: 2,
  createdAt: new Date().toISOString(),
  questions: [
    {
      id: 'q1',
      text: '¿Cuál es el límite permitido para transacciones sin declaración de origen de fondos en Uruguay?',
      options: [
        { id: 'o1', text: 'USD 3,000', weight: 0 },
        { id: 'o2', text: 'USD 5,000', weight: 0.5 },
        { id: 'o3', text: 'Según política interna y umbrales del BCU', weight: 1 }
      ]
    },
    {
      id: 'q2',
      text: '¿Qué documento es obligatorio para Personas Políticamente Expuestas (PEP)?',
      options: [
        { id: 'o4', text: 'Cédula de identidad solamente', weight: 0 },
        { id: 'o5', text: 'Declaración jurada de bienes y origen de fondos', weight: 1 },
        { id: 'o6', text: 'Pasaporte extranjero', weight: 0.5 }
      ]
    },
    {
      id: 'q3',
      text: 'En caso de una operación sospechosa, ¿cuál es el procedimiento correcto?',
      options: [
        { id: 'o7', text: 'Ignorar si el monto es bajo', weight: 0 },
        { id: 'o8', text: 'Reportar inmediatamente al Oficial de Cumplimiento', weight: 1 },
        { id: 'o9', text: 'Preguntar al cliente si está lavando dinero', weight: 0 }
      ]
    }
  ]
};

export const db = {
  // Auth
  login: (username: string, password: string): User | null => {
    const users = get<User[]>(STORAGE_KEYS.USERS, initialUsers);
    const user = users.find(u => u.username === username && u.password === password);
    if (user) {
      save(STORAGE_KEYS.SESSION, user);
      return user;
    }
    return null;
  },
  getCurrentUser: (): User | null => get<User | null>(STORAGE_KEYS.SESSION, null),
  logout: () => save(STORAGE_KEYS.SESSION, null),

  // Users
  getUsers: () => get<User[]>(STORAGE_KEYS.USERS, initialUsers),
  saveUser: (user: User) => {
    const users = db.getUsers();
    const index = users.findIndex(u => u.id === user.id);
    if (index > -1) users[index] = user;
    else users.push(user);
    save(STORAGE_KEYS.USERS, users);
  },
  deleteUser: (id: string) => {
    const users = db.getUsers().filter(u => u.id !== id);
    save(STORAGE_KEYS.USERS, users);
  },

  // Questions (Global Bank)
  getQuestions: () => get<Question[]>(STORAGE_KEYS.QUESTIONS, initialEvaluation.questions),
  saveQuestion: (question: Question) => {
    const questions = db.getQuestions();
    const index = questions.findIndex(q => q.id === question.id);
    if (index > -1) questions[index] = question;
    else questions.push(question);
    save(STORAGE_KEYS.QUESTIONS, questions);
  },
  deleteQuestion: (id: string) => {
    const questions = db.getQuestions().filter(q => q.id !== id);
    save(STORAGE_KEYS.QUESTIONS, questions);
  },

  // Evaluations (Replaces raw Questions)
  getEvaluations: () => get<Evaluation[]>(STORAGE_KEYS.EVALUATIONS, [initialEvaluation]),
  getEvaluation: (id: string) => {
    return db.getEvaluations().find(e => e.id === id) || null;
  },
  saveEvaluation: (evalItem: Evaluation) => {
    const evals = db.getEvaluations();
    const index = evals.findIndex(e => e.id === evalItem.id);
    if (index > -1) evals[index] = evalItem;
    else evals.push(evalItem);
    save(STORAGE_KEYS.EVALUATIONS, evals);
  },
  deleteEvaluation: (id: string) => {
    const evals = db.getEvaluations().filter(e => e.id !== id);
    save(STORAGE_KEYS.EVALUATIONS, evals);
  },

  // Attempts
  getAttempts: (userId?: string) => {
    const all = get<Attempt[]>(STORAGE_KEYS.ATTEMPTS, []);
    return userId ? all.filter(a => a.userId === userId) : all;
  },
  saveAttempt: (attempt: Attempt) => {
    const all = db.getAttempts();
    all.push(attempt);
    save(STORAGE_KEYS.ATTEMPTS, all);
  },

  // Settings & System Control
  getSettings: () => get<{ isEnabled: boolean; companyName: string; companyLogo: string }>(STORAGE_KEYS.SETTINGS, { 
    isEnabled: true, 
    companyName: 'Casa de Cambio Uruguaya',
    companyLogo: '' 
  }),
  saveSettings: (settings: { isEnabled: boolean; companyName: string; companyLogo: string }) => save(STORAGE_KEYS.SETTINGS, settings),

  getAuthorizations: () => get<Record<string, boolean>>(STORAGE_KEYS.AUTHORIZATIONS, {}),
  isUserAuthorized: (userId: string) => {
    const auths = db.getAuthorizations();
    const settings = db.getSettings();
    return settings.isEnabled && auths[userId] === true;
  },
  setUserAuthorization: (userId: string, isAuthorized: boolean) => {
    const auths = db.getAuthorizations();
    auths[userId] = isAuthorized;
    save(STORAGE_KEYS.AUTHORIZATIONS, auths);
  }
};
