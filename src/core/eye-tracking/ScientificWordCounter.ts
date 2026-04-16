/**
 * ScientificWordCounter.ts
 * RÔLE : Compteur de mots basé sur des métriques scientifiques oculométriques.
 *
 * MÉTHODOLOGIE :
 * - Utilise la durée de fixation moyenne pour estimer les mots lus
 * - Applique un modèle de lecture (E-Z Reader ou SWIFT simplifié)
 * - Calcule la confiance basée sur la cohérence des données
 *
 * BASÉ SUR LA LITTÉRATURE :
 * - Rayner, K. (1998). Eye movements in reading and information processing
 * - Reichle, E. D. et al. (1998). E-Z Reader model
 * - Normal fixation duration: 150-400ms
 * - Words Per Minute (WPM) typical range: 200-300 for children
 */

import type { GazeMetrics } from '../../shared/types';

export interface WordCountResult {
  estimatedWordsRead: number;
  averageFixationDuration: number;
  readingSpeed: number; // WPM estimate
  confidence: number; // 0-1 confidence in the estimate
  regressionRate: number;
  wordRecognitionAccuracy: number;
}

export interface WordCountMetrics {
  totalFixations: number;
  averageFixationDuration: number;
  regressions: number;
  saccadeSpeed: number;
  blinkRate: number;
  lineSkips: number;
}

const MIN_FIXATION_MS = 100;  // Minimum pour considérer une fixation
const MAX_FIXATION_MS = 600; // Maximum (au-delà = probablement autre chose)
const FIXATION_TO_WORD_RATIO = 0.85; // Ratio de fixations qui aboutissent à un mot

export class ScientificWordCounter {
  private metrics: WordCountMetrics[] = [];
  private sessionStartTime: number = 0;
  private totalWords: number = 0;

  constructor(totalWords: number = 0) {
    this.totalWords = totalWords;
    this.sessionStartTime = Date.now();
  }

  /**
   * Ajoute les métriques d'une fixation
   */
  addMetrics(metrics: GazeMetrics): void {
    this.metrics.push({
      totalFixations: 1,
      averageFixationDuration: metrics.fixationDuration,
      regressions: metrics.regressionCount,
      saccadeSpeed: metrics.saccadeSpeed,
      blinkRate: metrics.blinkRate,
      lineSkips: Math.floor(metrics.lineSkipRate * 10), // Estimation
    });
  }

  /**
   * Calcule le nombre estimé de mots lus
   * Basé sur le modèle E-Z Reader simplifié
   */
  calculate(): WordCountResult {
    if (this.metrics.length === 0) {
      return {
        estimatedWordsRead: 0,
        averageFixationDuration: 0,
        readingSpeed: 0,
        confidence: 0,
        regressionRate: 0,
        wordRecognitionAccuracy: 0,
      };
    }

    // Durée totale de fixation
    const totalFixationDuration = this.metrics.reduce(
      (sum, m) => sum + m.averageFixationDuration,
      0
    );

    // Durée moyenne de fixation (filtre les valeurs aberrantes)
    const validFixations = this.metrics.filter(
      m => m.averageFixationDuration >= MIN_FIXATION_MS &&
           m.averageFixationDuration <= MAX_FIXATION_MS
    );

    const averageFixationDuration = validFixations.length > 0
      ? validFixations.reduce((sum, m) => sum + m.averageFixationDuration, 0) / validFixations.length
      : 0;

    // Durée de la session en minutes
    const sessionDurationMinutes = (Date.now() - this.sessionStartTime) / 60000;

    // Estimation du nombre de mots basés sur les fixations
    // Chaque fixation = 1 mot en moyenne (modèle simplifié)
    const estimatedWordsRead = Math.floor(
      this.metrics.length * FIXATION_TO_WORD_RATIO
    );

    // Vitesse de lecture (WPM)
    const readingSpeed = sessionDurationMinutes > 0
      ? Math.round(estimatedWordsRead / sessionDurationMinutes)
      : 0;

    // Taux de régressions
    const totalRegressions = this.metrics.reduce((sum, m) => sum + m.regressions, 0);
    const regressionRate = this.metrics.length > 0
      ? totalRegressions / this.metrics.length
      : 0;

    // Confiance basée sur la cohérence des données
    const confidence = this.calculateConfidence(validFixations, averageFixationDuration);

    // Précision de reconnaissance des mots (basée sur régressions et fixations)
    const wordRecognitionAccuracy = this.calculateWordRecognitionAccuracy(
      regressionRate,
      averageFixationDuration
    );

    return {
      estimatedWordsRead: Math.min(estimatedWordsRead, this.totalWords || estimatedWordsRead),
      averageFixationDuration,
      readingSpeed,
      confidence,
      regressionRate,
      wordRecognitionAccuracy,
    };
  }

  /**
   * Calcule la confiance dans l'estimation
   * Basée sur le nombre de fixations et leur cohérence
   */
  private calculateConfidence(
    validFixations: WordCountMetrics[],
    averageFixationDuration: number
  ): number {
    // Plus il y a de fixations, plus la confiance peut être haute
    const fixationBonus = Math.min(0.4, validFixations.length * 0.05);

    // Cohérence des durées de fixation
    let variance = 0;
    if (validFixations.length > 1) {
      const durations = validFixations.map(m => m.averageFixationDuration);
      const mean = durations.reduce((a, b) => a + b, 0) / durations.length;
      variance = durations.reduce((sum, d) => sum + Math.pow(d - mean, 2), 0) / durations.length;
    }

    // Faible variance = haute confiance
    const consistencyBonus = Math.max(0, 0.4 - (variance / 10000));

    // Durée de fixation normale = bonus
    const normalFixationBonus =
      averageFixationDuration >= 150 && averageFixationDuration <= 400 ? 0.2 : 0;

    return Math.min(0.95, Math.max(0.3, 0.3 + fixationBonus + consistencyBonus + normalFixationBonus));
  }

  /**
   * Calcule la précision de reconnaissance des mots
   * Basée sur les régressions et la durée de fixation
   */
  private calculateWordRecognitionAccuracy(
    regressionRate: number,
    averageFixationDuration: number
  ): number {
    let accuracy = 0.8; // Base

    // Régressions réduisent l'accuracy
    if (regressionRate > 0.3) {
      accuracy -= 0.3;
    } else if (regressionRate > 0.1) {
      accuracy -= 0.1;
    }

    // Fixations trop longues ou courtes
    if (averageFixationDuration > 500 || averageFixationDuration < 150) {
      accuracy -= 0.15;
    }

    return Math.max(0, Math.min(1, accuracy));
  }

  /**
   * Réinitialise le compteur
   */
  reset(): void {
    this.metrics = [];
    this.sessionStartTime = Date.now();
  }

  /**
   * Retourne les métriques brutes pour debugging
   */
  getMetrics(): WordCountMetrics[] {
    return [...this.metrics];
  }
}

/**
 * Hook-style helper pour calculer les mots en temps réel
 */
export function calculateReadingMetrics(
  metrics: GazeMetrics[],
  sessionDurationMs: number
): {
  estimatedWords: number;
  wpm: number;
  quality: 'excellent' | 'good' | 'fair' | 'poor';
} {
  if (metrics.length === 0) {
    return { estimatedWords: 0, wpm: 0, quality: 'poor' };
  }

  const counter = new ScientificWordCounter();
  metrics.forEach(m => counter.addMetrics(m));
  const result = counter.calculate();

  const sessionMinutes = sessionDurationMs / 60000;
  const wpm = sessionMinutes > 0
    ? Math.round(result.estimatedWordsRead / sessionMinutes)
    : 0;

  let quality: 'excellent' | 'good' | 'fair' | 'poor';
  if (result.confidence >= 0.7 && wpm >= 150 && wpm <= 400) {
    quality = 'excellent';
  } else if (result.confidence >= 0.5 && wpm >= 100 && wpm <= 500) {
    quality = 'good';
  } else if (result.confidence >= 0.3) {
    quality = 'fair';
  } else {
    quality = 'poor';
  }

  return {
    estimatedWords: result.estimatedWordsRead,
    wpm,
    quality,
  };
}
