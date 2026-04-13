/**
 * SessionClassifier.ts
 * RÔLE : Classification du profil élève APRÈS chaque session de lecture.
 *
 * LOGIQUE :
 * - Session 1 (première lecture) → Classification initiale
 * - Sessions suivantes → Profil affiné avec ProfileLearner
 *
 * Cette classification détermine les adaptations automatiques pour les
 * prochaines sessions selon le cahier des charges Qalam-Sense.
 *
 * Méthodologie : Règles expertes basées sur la littérature scientifique
 * (Eye-Mind Hypothesis, études sur la dyslexie et TDAH)
 */

import type {
  GazeMetrics,
  DifficultySignal,
  StudentProfile,
  ClassificationResult,
  DifficultyType
} from '../../shared/types';
import { logger } from '../../shared/logger';

// ─── Seuils de classification ──────────────────────────────────────────────────

/** Seuil pour classification Dyslexie visuelle */
const DYSLEXIA_THRESHOLD = 0.45;

/** Seuil pour classification Fatigue cognitive */
const FATIGUE_THRESHOLD = 0.40;

/** Seuil pour classification TDAH/Attention */
const ATTENTION_THRESHOLD = 0.40;

/** Nombre minimum de signaux pour valider la classification */
const MIN_SIGNALS_FOR_CLASSIFICATION = 10;

// ─── Types internes ───────────────────────────────────────────────────────────

interface SessionMetrics {
  avgDifficulty: number;
  maxDifficulty: number;
  totalSignals: number;
  saccadeAvg: number;
  fixationAvg: number;
  blinkAvg: number;
  regressionAvg: number;
}

// ─── Classification des types de difficultés (ALIGNÉS AVEC AdaptationRules.ts) ────

export type StudentClassification =
  | 'dyslexia-visual'      // Difficulté de décodage visuel (fixation >400ms, régressions)
  | 'cognitive-fatigue'    // Fatigue cognitive (clignements anormaux)
  | 'attention-difficulty' // Problème d'attention/TDAH (saccades erratiques)
  | 'mixed-difficulty';    // Combinaison de plusieurs types ci-dessus

// ─── Résultats de classification ────────────────────────────────────────────

export interface ClassificationOutput {
  classification: StudentClassification;
  confidence: number;           // [0-1] certitude de la classification
  difficultyScores: {
    dyslexia: number;           // [0-1]
    fatigue: number;
    attention: number;
    lineTracking: number;        // AJOUTÉ pour aligner avec AdaptationRules
  };
  recommendedTier: 'light' | 'moderate' | 'strong';
  sessionCount: number;         // Nombre de sessions utilisées
  needsMoreData: boolean;     // true si plus de données nécessaires
}

export class SessionClassifier {
  private sessionMetrics: SessionMetrics[] = [];
  private classificationHistory: ClassificationOutput[] = [];

  /**
   * Accumule les métriques d'une session complète.
   * À appeler à la fin de chaque session de lecture.
   */
  accumulateSessionMetrics(
    signals: DifficultySignal[],
    metrics: GazeMetrics[]
  ): void {
    if (signals.length === 0) return;

    const avgDifficulty = signals.reduce((s, r) => s + r.level, 0) / signals.length;
    const maxDifficulty = Math.max(...signals.map((s) => s.level));

    const saccadeAvg = metrics.length > 0
      ? metrics.reduce((s, m) => s + m.saccadeSpeed, 0) / metrics.length
      : 0;
    const fixationAvg = metrics.length > 0
      ? metrics.reduce((s, m) => s + m.fixationDuration, 0) / metrics.length
      : 0;
    const blinkAvg = metrics.length > 0
      ? metrics.reduce((s, m) => s + m.blinkRate, 0) / metrics.length
      : 0;
    const regressionAvg = metrics.length > 0
      ? metrics.reduce((s, m) => s + m.regressionCount, 0) / metrics.length
      : 0;

    this.sessionMetrics.push({
      avgDifficulty,
      maxDifficulty,
      totalSignals: signals.length,
      saccadeAvg,
      fixationAvg,
      blinkAvg,
      regressionAvg,
    });

    logger.info('SessionClassifier', 'Métriques de session accumulées', {
      avgDifficulty: avgDifficulty.toFixed(2),
      totalSignals: signals.length,
    });
  }

  /**
   * Classification principale — analyse toutes les sessions accumulées
   * et retourne le profil classifié de l'élève.
   *
   * Phase 1 (cahier des charges) : Règles expertes basées sur la littérature
   * Phase 2 (futur) : Remplacer par modèle ONNX entraîné
   */
  classify(): ClassificationOutput {
    if (this.sessionMetrics.length === 0) {
      return this.defaultClassification();
    }

    // Calcul des scores par type de difficulté
    const scores = this.computeDifficultyScores();

    // Détermination du type dominant
    const classification = this.determineClassification(scores);

    // Calcul de la confiance (basé sur la cohérence des signaux)
    const confidence = this.computeConfidence(scores);

    // Détermination du niveau d'adaptation recommandé
    const recommendedTier = this.determineTier(scores, classification);

    const result: ClassificationOutput = {
      classification,
      confidence,
      difficultyScores: scores,
      recommendedTier,
      sessionCount: this.sessionMetrics.length,
      needsMoreData: this.sessionMetrics.length < 3,
    };

    this.classificationHistory.push(result);
    logger.info('SessionClassifier', 'Classification effectuée', {
      classification,
      confidence: confidence.toFixed(2),
      recommendedTier,
    });

    return result;
  }

  /**
   * Calcule les scores de difficulté pour chaque catégorie
   * Basé sur les métriques oculaires collectées
   */
  private computeDifficultyScores(): { dyslexia: number; fatigue: number; attention: number; lineTracking: number } {
    if (this.sessionMetrics.length === 0) {
      return { dyslexia: 0, fatigue: 0, attention: 0, lineTracking: 0 };
    }

    // Moyennes pondérées des sessions récentes
    const recentSessions = this.sessionMetrics.slice(-3);

    let totalWeight = 0;
    let weightedSum = { dyslexia: 0, fatigue: 0, attention: 0, lineTracking: 0 };

    recentSessions.forEach((session, index) => {
      const weight = index + 1; // Sessions plus récentes = poids plus fort
      totalWeight += weight;

      // Score dyslexie : fixation longue + régressions fréquentes
      const dyslexiaScore = Math.min(1,
        (session.fixationAvg > 400 ? (session.fixationAvg - 400) / 400 : 0) * 0.6 +
        (session.regressionAvg > 3 ? (session.regressionAvg - 3) / 10 : 0) * 0.4
      );

      // Score fatigue : clignements anormaux
      const fatigueScore = Math.min(1,
        session.blinkAvg < 12 ? (12 - session.blinkAvg) / 12 :
        session.blinkAvg > 25 ? (session.blinkAvg - 25) / 25 : 0
      );

      // Score attention : saccades rapides + sauts de ligne
      const attentionScore = Math.min(1,
        (session.saccadeAvg > 700 || session.saccadeAvg < 30 ? 0.4 : 0) +
        (session.avgDifficulty > 0.6 ? 0.3 : 0) +
        (session.maxDifficulty > 0.8 ? 0.3 : 0)
      );

      // Score line-tracking : sauts de ligne fréquents
      // (sera calculé si lineSkipRate est disponible dans metrics)
      const lineTrackingScore = session.maxDifficulty > 0.7 ? 0.3 : 0;

      weightedSum.dyslexia += dyslexiaScore * weight;
      weightedSum.fatigue += fatigueScore * weight;
      weightedSum.attention += attentionScore * weight;
      weightedSum.lineTracking += lineTrackingScore * weight;
    });

    return {
      dyslexia: Math.min(1, weightedSum.dyslexia / totalWeight),
      fatigue: Math.min(1, weightedSum.fatigue / totalWeight),
      attention: Math.min(1, weightedSum.attention / totalWeight),
      lineTracking: Math.min(1, weightedSum.lineTracking / totalWeight),
    };
  }

  /**
   * Détermine la classification finale selon les scores (ALIGNÉ avec AdaptationRules.ts)
   */
  private determineClassification(
    scores: { dyslexia: number; fatigue: number; attention: number; lineTracking: number }
  ): StudentClassification {
    // Comptage des catégories au-dessus du seuil
    const aboveThreshold = {
      dyslexia: scores.dyslexia >= DYSLEXIA_THRESHOLD,
      fatigue: scores.fatigue >= FATIGUE_THRESHOLD,
      attention: scores.attention >= ATTENTION_THRESHOLD,
      lineTracking: scores.lineTracking >= 0.35,
    };

    const count = Object.values(aboveThreshold).filter(Boolean).length;

    // Combinaison de types → mixed-difficulty
    if (count >= 2) {
      return 'mixed-difficulty';
    }

    // Type dominant unique (aligné avec AdaptationRules)
    if (aboveThreshold.dyslexia) return 'dyslexia-visual';
    if (aboveThreshold.fatigue) return 'cognitive-fatigue';
    if (aboveThreshold.attention) return 'attention-difficulty';
    if (aboveThreshold.lineTracking) return 'mixed-difficulty';

    // Retourne le type dominant même si sous seuil (pour adaptation préventive)
    const maxScore = Math.max(scores.dyslexia, scores.fatigue, scores.attention, scores.lineTracking);
    if (maxScore > 0.25) {
      if (maxScore === scores.dyslexia) return 'dyslexia-visual';
      if (maxScore === scores.fatigue) return 'cognitive-fatigue';
      if (maxScore === scores.attention) return 'attention-difficulty';
      return 'mixed-difficulty';
    }

    return 'mixed-difficulty'; // Default (adaptation légère)
  }

  /**
   * Calcule la confiance de la classification
   * Basée sur la cohérence entre sessions et le nombre de signaux
   */
  private computeConfidence(
    scores: { dyslexia: number; fatigue: number; attention: number; lineTracking: number }
  ): number {
    // Plus il y a de sessions, plus la confiance peut être haute
    const sessionBonus = Math.min(0.3, this.sessionMetrics.length * 0.1);

    // Cohérence des scores (faible variance = haute confiance)
    const scoreValues = Object.values(scores);
    const avg = scoreValues.reduce((a, b) => a + b, 0) / 4;
    const variance = scoreValues.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0) / 4;
    const consistencyBonus = Math.max(0, 0.4 - variance);

    // Bonus si au moins un score est clairement dominant
    const maxScore = Math.max(...scoreValues);
    const dominanceBonus = maxScore > 0.6 ? 0.2 : 0;

    return Math.min(0.95, Math.max(0.3, 0.4 + sessionBonus + consistencyBonus + dominanceBonus));
  }

  /**
   * Détermine le niveau d'adaptation recommandé (ALIGNÉ avec AdaptationRules)
   */
  private determineTier(
    scores: { dyslexia: number; fatigue: number; attention: number; lineTracking: number },
    classification: StudentClassification
  ): 'light' | 'moderate' | 'strong' {
    const maxScore = Math.max(scores.dyslexia, scores.fatigue, scores.attention, scores.lineTracking);

    if (maxScore >= 0.7 || classification === 'mixed-difficulty') return 'strong';
    if (maxScore >= 0.45) return 'moderate';
    return 'light';
  }

  /**
   * Classification par défaut pour première session ou données insuffisantes
   */
  private defaultClassification(): ClassificationOutput {
    return {
      classification: 'mixed-difficulty',
      confidence: 0.5,
      difficultyScores: { dyslexia: 0, fatigue: 0, attention: 0, lineTracking: 0 },
      recommendedTier: 'light',
      sessionCount: 0,
      needsMoreData: true,
    };
  }

  /**
   * Réinitialise l'historique (pour nouveau profil élève)
   */
  reset(): void {
    this.sessionMetrics = [];
    this.classificationHistory = [];
    logger.info('SessionClassifier', 'Historique réinitialisé');
  }

  /**
   * Retourne la dernière classification
   */
  getLastClassification(): ClassificationOutput | null {
    return this.classificationHistory[this.classificationHistory.length - 1] ?? null;
  }

  /**
   * Met à jour la classification avec ProfileLearner (affinage progressif)
   */
  refineWithProfileLearner(newThreshold: number): void {
    // Logique d'affinage inspirée de ProfileLearner.ts
    // Pour une intégration future avec le module ProfileLearner existant
    logger.info('SessionClassifier', 'Seuil affiné', { newThreshold });
  }
}