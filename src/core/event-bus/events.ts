/**
 * events.ts
 * RÔLE : Catalogue de tous les événements du système.
 * Fonctions helper pour créer des événements typés et cohérents.
 */

import type {
  GazeMetrics,
  DifficultySignal,
  AdaptationParams,
  StudentProfile,
  ReadingSession,
  ClassificationOutput,
} from '../../shared/types';

// ─── Factories d'événements ──────────────────────────────────────────────────
// Chaque fonction crée un payload prêt à être émis sur le bus

export const Events = {
  gazeMetrics: (metrics: GazeMetrics) => ({
    type: 'gaze:metrics' as const,
    payload: metrics,
  }),

  difficultyDetected: (signal: DifficultySignal) => ({
    type: 'difficulty:detected' as const,
    payload: signal,
  }),

  adaptationApply: (params: AdaptationParams) => ({
    type: 'adaptation:apply' as const,
    payload: params,
  }),

  adaptationReset: () => ({
    type: 'adaptation:reset' as const,
    payload: null,
  }),

  profileLoaded: (profile: StudentProfile) => ({
    type: 'profile:loaded' as const,
    payload: profile,
  }),

  sessionStart: (session: Pick<ReadingSession, 'id' | 'studentId' | 'textId'>) => ({
    type: 'session:start' as const,
    payload: session,
  }),

  sessionEnd: (sessionId: string) => ({
    type: 'session:end' as const,
    payload: { sessionId },
  }),

  // ✅ Nouvel événement : session classifiée (pour mettre à jour les dashboards)
  sessionClassified: (data: { sessionId: string; studentId: string; classification: ClassificationOutput }) => ({
    type: 'session:classified' as const,
    payload: data,
  }),

  // ✅ Nouvel événement : profil mis à jour (pour notifier les dashboards)
  profileUpdated: (profile: StudentProfile) => ({
    type: 'profile:updated' as const,
    payload: profile,
  }),

  consentGranted: (studentId: string) => ({
    type: 'consent:granted' as const,
    payload: { studentId },
  }),
};
