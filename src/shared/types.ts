/**
 * types.ts — VERSION MISE À JOUR
 * Ajout de 'language:changed' et 'bias:detected' dans QalamEventType
 * Ajout de StudentClassification et ClassificationOutput
 */

export type UserRole = 'student' | 'parent' | 'teacher' | 'admin';

export interface ParentProfile {
  id:          string;
  name:        string;
  childrenIds: string[];
  createdAt:   Date;
}

export type NeurodivergenceType =
  | 'dyslexia' | 'dyscalculia' | 'adhd' | 'autism' | 'none' | 'unknown';

export type ReadingLanguage  = 'ar' | 'fr' | 'mixed';
export type ReadingDirection = 'rtl' | 'ltr' | 'inherit';

export interface StudentProfile {
  id:                   string;
  name:                 string;
  age:                  number;
  language:             ReadingLanguage;
  neurodivergenceTypes: NeurodivergenceType[];
  adaptationThreshold:  number;
  preferredFont:        FontFamily;
  parentId?:            string;
  createdAt:            Date;
  updatedAt:            Date;
  // ─── Classification du profil (ajouté pour adaptation automatique) ───
  classification?:      StudentClassification;
  classificationConfidence?: number;
}

export interface RawGazeData {
  x: number; y: number; timestamp: number;
}

export interface GazeMetrics {
  saccadeSpeed:     number;
  fixationDuration: number;
  regressionCount:  number;
  blinkRate:         number;
  lineSkipRate:     number;
  timestamp:        number;
}

export type DifficultyType =
  | 'dyslexia-visual' | 'fatigue' | 'attention' | 'line-tracking' | 'mixed' | 'none';

export interface DifficultySignal {
  type:       DifficultyType;
  level:      number;
  confidence: number;
  language:   ReadingLanguage;
  timestamp:  number;
}

export type FontFamily = 'OpenDyslexic' | 'AtkinsonHyperlegible' | 'Amiri' | 'inherit' | 'system';
export type ContrastLevel = 'normal' | 'high' | 'maximum';

export interface AdaptationParams {
  fontFamily:         FontFamily;
  fontSize:           string;
  lineHeight:         number;
  letterSpacing:      string;
  wordSpacing:        string;
  backgroundColor:    string;
  textColor:          string;
  contrastLevel:      ContrastLevel;
  direction:          ReadingDirection;
  transitionDuration: number;
}

// ✅ Ajout de 'language:changed' et 'bias:detected' et événements curseur
export type QalamEventType =
  | 'gaze:metrics'
  | 'difficulty:detected'
  | 'adaptation:apply'
  | 'adaptation:reset'
  | 'profile:loaded'
  | 'profile:updated'
  | 'session:start'
  | 'session:end'
  | 'consent:granted'
  | 'consent:revoked'
  | 'language:changed'    // ✅ émis par BilingualHandler
  | 'bias:detected'       // ✅ émis par DifficultyDetector
  | 'session:classified'   // ✅ émis par SessionClassifier
  | 'camera:started'       // ✅ émis quand la caméra démarre
  | 'gaze:position';      // ✅ émis pour le curseur de regard

export interface QalamEvent<T = unknown> {
  type:      QalamEventType;
  payload:   T;
  timestamp: number;
  sessionId: string;
}

export interface ReadingSession {
  id:                     string;
  studentId:              string;
  textId:                 string;
  startedAt:              Date;
  endedAt?:               Date;
  adaptationsApplied:     AdaptationParams[];
  averageDifficultyLevel: number;
  wordsRead:              number;
  language:               ReadingLanguage;
  // ─── Classification de session (ajouté) ───────────────────────────────────
  classification?:        ClassificationOutput;
}

export type DifficultyLevel = 'facile' | 'moyen' | 'difficile';

export interface TeacherText {
  id:                 string;
  teacherId:          string;
  title:              string;
  content:            string;
  language:           ReadingLanguage;
  targetAge:          number;
  difficulty?:        DifficultyLevel;
  uploadedAt:         Date;
  assignedStudentIds: string[];
}

// ─── Classification des profils élève (SessionClassifier) ──────────────────
// 5 Types scientifiques basés sur la littérature (Eye-Mind Hypothesis, études dyslexie/TDAH)
// + 'unknown' pour la première session

export type StudentClassification =
  | 'unknown'             // Première session - pas encore de classification
  | 'dyslexia-visual'     // Difficulté de décodage visuel (fixation >400ms, régressions)
  | 'fatigue'             // Fatigue cognitive (clignements <12 ou >25/min)
  | 'attention'           // Problème d'attention/TDAH (saccades erratiques)
  | 'line-tracking'       // Perte de place dans le texte (sauts de ligne)
  | 'mixed';              // Comorbidité (40-60% des cas cliniques)

export interface ClassificationOutput {
  classification: StudentClassification;
  confidence: number;           // [0-1] certitude de la classification
  difficultyScores: {
    dyslexia: number;           // [0-1]
    fatigue: number;
    attention: number;
    lineTracking: number;
  };
  recommendedTier: 'light' | 'moderate' | 'strong';
  sessionCount: number;         // Nombre de sessions utilisées
  needsMoreData: boolean;       // true si plus de données nécessaires
}