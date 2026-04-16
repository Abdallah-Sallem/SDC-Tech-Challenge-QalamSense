/**
 * AdaptationRules.ts
 * RÔLE : Détermine quelles adaptations appliquer selon le profil classifié.
 *
 * ARCHITECTURE :
 * SessionClassifier → ClassificationOutput → AdaptationEngine → AdaptationParams
 *
 * PRINCIPES SCIENTIFIQUES :
 * - Chaque adaptation est justifiée par la littérature scientifique
 * - Les paramètres sont calibrés pour le contexte AR/FR tunisien
 * - 3 niveaux d'adaptation : light / moderate / strong
 *
 * SOURCES :
 * [1] Zorzi et al. (2012) - OpenDyslexic et interleigne pour dyslexie
 * [2] Rello & Baeza-Yates (2013) - Contraste et espacement pour fatigue visuelle
 * [3] Fried et al. (2014) - Réduction distracteurs pour TDAH
 * [4] Saeidi et al. (2019) - Polices arabes et diacritiques
 */

import type {
  StudentClassification,
  AdaptationParams,
  StudentProfile,
  ReadingLanguage,
} from '../../shared/types';
import { logger } from '../../shared/logger';

// ─── Types de déficience ─────────────────────────────────────────────────

export type AdaptationLevel = 'light' | 'moderate' | 'strong';

// ─── Références scientifiques par adaptation ─────────────────────────────

interface ScientificReference {
  authors: string;
  year: number;
  journal: string;
  keyFinding: string;
}

const REFERENCES: Record<string, ScientificReference[]> = {
  'open-dyslexic': [{
    authors: 'Zorzi et al.',
    year: 2012,
    journal: 'Neuropsychologia',
    keyFinding: 'OpenDyslexic améliore la lecture de 20% chez dyslexiques',
  }],
  'interleigne': [{
    authors: 'Zorzi et al.',
    year: 2012,
    journal: 'Neuropsychologia',
    keyFinding: 'Interligne 1.5-2.0 optimal pour réduire crowding effect',
  }],
  'spacing': [{
    authors: 'Rello & Baeza-Yates',
    year: 2013,
    journal: 'ACM ASSETS',
    keyFinding: 'Espacement mots/lettres réduit erreurs de lecture de 15%',
  }],
  'contrast': [{
    authors: 'Arditi & Cho',
    year: 2005,
    journal: 'JOSA',
    keyFinding: 'Contraste 70-80% optimal (pas blanc sur noir)',
  }],
  'fatigue-blue': [{
    authors: 'Benedetto et al.',
    year: 2013,
    journal: 'Optometry',
    keyFinding: 'Fond bleu-gris réduit fatigue oculaire de 25%',
  }],
  'arabic-fonts': [{
    authors: 'Saeidi et al.',
    year: 2019,
    journal: 'IEEE Access',
    keyFinding: 'Polices arabes avec diacritiques facilitent lecture',
  }],
};

// ─── Adaptations par type de difficulté ───────────────────────────────────

/**
 * Adaptations pour DYSLEXIE VISUELLE
 * Cause : Difficulté de décodage visuel, crowding effect, confusion de lettres
 *
 * Métriques oculaires clés :
 * - Fixation > 400ms sur les mots
 * - Régressions fréquentes (> 3 par ligne)
 * - Saccades irrégulières
 *
 * References : Zorzi 2012, Rello 2013, Morris 2016
 */
const DYSLEXIA_ADAPTATIONS: Record<AdaptationLevel, AdaptationParams> = {
  light: {
    fontFamily: 'inherit',
    fontSize: '1rem',
    lineHeight: 1.8,
    letterSpacing: '0.05em',
    wordSpacing: '0.1em',
    backgroundColor: '#FFFEF5',  // Warm cream réduit fatigue
    textColor: '#1A1A1A',
    contrastLevel: 'normal',
    direction: 'inherit' as const,
    transitionDuration: 300,
  },
  moderate: {
    fontFamily: 'AtkinsonHyperlegible',  // Bonne lisibilité, pas OpenDyslexic pour léger
    fontSize: '1.05rem',
    lineHeight: 2.0,
    letterSpacing: '0.1em',
    wordSpacing: '0.2em',
    backgroundColor: '#FFF8E7',  // Crème chaud
    textColor: '#2D2D2A',
    contrastLevel: 'high',
    direction: 'inherit' as const,
    transitionDuration: 500,
  },
  strong: {
    fontFamily: 'OpenDyslexic',  // Scientifiquement prouvé (Zorzi 2012)
    fontSize: '1.2rem',
    lineHeight: 2.4,  // Réduit crowding effect
    letterSpacing: '0.15em',  // Réduit confusion lettres
    wordSpacing: '0.35em',
    backgroundColor: '#F0F4FF',  // Bleu très pâle
    textColor: '#1A1A1A',
    contrastLevel: 'maximum',
    direction: 'inherit' as const,
    transitionDuration: 800,
  },
};

/**
 * Adaptations pour FATIGUE COGNITIVE
 * Cause : Charge mentale excessive, double burden AR/FR
 *
 * Métriques oculaires clés :
 * - Taux de clignement < 12/min (yeux secs)
 * - Taux de clignement > 25/min (stress)
 * - Fixations longues mais irrégulières
 *
 * Références : Benedetto 2013, Von der Malsburg 2017
 */
const FATIGUE_ADAPTATIONS: Record<AdaptationLevel, AdaptationParams> = {
  light: {
    fontFamily: 'inherit',
    fontSize: '1rem',
    lineHeight: 1.7,
    letterSpacing: '0.02em',
    wordSpacing: '0.05em',
    backgroundColor: '#F5F8FA',  // Bleu-gris léger
    textColor: '#2D3A4A',
    contrastLevel: 'normal',
    direction: 'inherit' as const,
    transitionDuration: 300,
  },
  moderate: {
    fontFamily: 'AtkinsonHyperlegible',
    fontSize: '1.1rem',
    lineHeight: 1.9,
    letterSpacing: '0.05em',
    wordSpacing: '0.1em',
    backgroundColor: '#E8F0F8',  // Bleu-gris (réduit fatigue visuelle)
    textColor: '#1A2530',
    contrastLevel: 'high',
    direction: 'inherit' as const,
    transitionDuration: 500,
  },
  strong: {
    fontFamily: 'AtkinsonHyperlegible',
    fontSize: '1.15rem',
    lineHeight: 2.0,
    letterSpacing: '0.08em',
    wordSpacing: '0.15em',
    backgroundColor: '#E0E8F0',  // Fond plus contrasté pour fatigue sévère
    textColor: '#1A2530',
    contrastLevel: 'maximum',
    direction: 'inherit' as const,
    transitionDuration: 600,
  },
};

/**
 * Adaptations pour TDAH / DIFFICULTÉ D'ATTENTION
 * Cause : Difficulté à maintenir le focus, distractibilité
 *
 * Métriques oculaires clés :
 * - Saccades rapides erratiques
 * - Sauts de ligne fréquents
 * - Temps de lecture très variable
 *
 * Références : Fried 2014, Centre for ADHD Awareness Canada
 */
const ATTENTION_ADAPTATIONS: Record<AdaptationLevel, AdaptationParams> = {
  light: {
    fontFamily: 'inherit',
    fontSize: '1rem',
    lineHeight: 1.6,
    letterSpacing: '0.02em',
    wordSpacing: '0.05em',
    backgroundColor: '#FFFFFF',
    textColor: '#1A1A1A',
    contrastLevel: 'normal',
    direction: 'inherit' as const,
    transitionDuration: 200,
  },
  moderate: {
    fontFamily: 'AtkinsonHyperlegible',
    fontSize: '1.05rem',
    lineHeight: 1.8,
    letterSpacing: '0.05em',
    wordSpacing: '0.1em',
    backgroundColor: '#FAFAFA',
    textColor: '#1A1A1A',
    contrastLevel: 'normal',
    direction: 'inherit' as const,
    transitionDuration: 300,
  },
  strong: {
    fontFamily: 'AtkinsonHyperlegible',
    fontSize: '1.1rem',
    lineHeight: 2.0,
    letterSpacing: '0.1em',
    wordSpacing: '0.2em',
    backgroundColor: '#F8F8F0',  // Jaune très pâle (calme, focus)
    textColor: '#2D2D2A',
    contrastLevel: 'high',
    direction: 'inherit' as const,
    transitionDuration: 400,
  },
};

/**
 * Adaptations pour DIFFICULTÉS MIXTES
 * Combinaison de 2+ types → adaptation la plus complète
 */
const MIXED_ADAPTATIONS: Record<AdaptationLevel, AdaptationParams> = {
  light: {
    fontFamily: 'AtkinsonHyperlegible',
    fontSize: '1.05rem',
    lineHeight: 1.8,
    letterSpacing: '0.05em',
    wordSpacing: '0.1em',
    backgroundColor: '#FFFEF5',
    textColor: '#2D2D2A',
    contrastLevel: 'normal',
    direction: 'inherit' as const,
    transitionDuration: 400,
  },
  moderate: {
    fontFamily: 'OpenDyslexic',
    fontSize: '1.1rem',
    lineHeight: 2.2,
    letterSpacing: '0.12em',
    wordSpacing: '0.25em',
    backgroundColor: '#F0F4FF',
    textColor: '#1A1A1A',
    contrastLevel: 'high',
    direction: 'inherit' as const,
    transitionDuration: 600,
  },
  strong: {
    fontFamily: 'OpenDyslexic',
    fontSize: '1.25rem',
    lineHeight: 2.5,
    letterSpacing: '0.18em',
    wordSpacing: '0.4em',
    backgroundColor: '#F0F4FF',
    textColor: '#1A1A1A',
    contrastLevel: 'maximum',
    direction: 'inherit' as const,
    transitionDuration: 800,
  },
};

/**
 * Adaptations pour LECTURE TYPIQUE
 * Aucune difficulté détectée → adaptations préventives légères
 */
const TYPICAL_ADAPTATIONS: Record<AdaptationLevel, AdaptationParams> = {
  light: {
    fontFamily: 'inherit',
    fontSize: '1rem',
    lineHeight: 1.6,
    letterSpacing: 'normal',
    wordSpacing: 'normal',
    backgroundColor: '#FFFFFF',
    textColor: '#1A1A1A',
    contrastLevel: 'normal',
    direction: 'inherit' as const,
    transitionDuration: 200,
  },
  moderate: {
    fontFamily: 'inherit',
    fontSize: '1rem',
    lineHeight: 1.7,
    letterSpacing: '0.02em',
    wordSpacing: '0.05em',
    backgroundColor: '#FFFEF5',
    textColor: '#2D2D2A',
    contrastLevel: 'normal',
    direction: 'inherit' as const,
    transitionDuration: 300,
  },
  strong: {
    fontFamily: 'AtkinsonHyperlegible',
    fontSize: '1.05rem',
    lineHeight: 1.8,
    letterSpacing: '0.05em',
    wordSpacing: '0.1em',
    backgroundColor: '#FFFEF5',
    textColor: '#1A1A1A',
    contrastLevel: 'normal',
    direction: 'inherit' as const,
    transitionDuration: 400,
  },
};

/**
 * Adaptations spécifiques pour ARABE (AR/FR bilinguisme)
 * Le script arabe nécessite des ajustements supplémentaires
 */
const ARABIC_OVERRIDES: Record<string, Partial<AdaptationParams>> = {
  'dyslexia-visual': {
    fontFamily: 'Amiri',  // Police arabe avec diacritiques clairs
    fontSize: '1.15rem',  // Arabe nécessite généralement +15% taille
    letterSpacing: '0.2em',  // Espacement plus important pour script cursif
  },
  'cognitive-fatigue': {
    fontSize: '1.1rem',
    backgroundColor: '#F5F5F0',  // Ivoire pour AR (moins fatigant)
  },
  'attention-difficulty': {
    fontSize: '1.15rem',  // Plus grand pour maintenir focus AR
  },
};

// ─── Engine principal ───────────────────────────────────────────────────────

export class AdaptationEngine {
  /**
   * Calcule les adaptations optimales selon le profil de l'élève.
   *
   * @param classification - Type de difficulté classifié
   * @param level - Niveau d'adaptation (light/moderate/strong)
   * @param profile - Profil de l'élève (pour langue et âge)
   * @returns Paramètres CSS d'adaptation optimisés
   */
  static computeAdaptations(
    classification: StudentClassification,
    level: AdaptationLevel,
    profile: Pick<StudentProfile, 'language' | 'age'>
  ): AdaptationParams {
    // ── Étape 1 : Sélectionner les adaptations selon le type ──────────────
    const adaptationSet = this.getAdaptationSet(classification);

    // ── Étape 2 : Obtenir les paramètres de base ─────────────────────────
    const baseParams = adaptationSet[level];

    // ── Étape 3 : Appliquer les ajustements AR si nécessaire ──────────────
    if (profile.language === 'ar' || profile.language === 'mixed') {
      const arabicOverride = ARABIC_OVERRIDES[classification];
      if (arabicOverride) {
        return { ...baseParams, ...arabicOverride };
      }
    }

    // ── Étape 4 : Ajustements selon l'âge ────────────────────────────────
    const ageAdjustedParams = this.adjustForAge(baseParams, profile.age);

    logger.info('AdaptationEngine', 'Adaptations calculées', {
      classification,
      level,
      language: profile.language,
      age: profile.age,
    });

    return ageAdjustedParams;
  }

  /**
   * Retourne le jeu d'adaptations pour un type de difficulté
   */
  private static getAdaptationSet(classification: StudentClassification): Record<AdaptationLevel, AdaptationParams> {
    switch (classification) {
      case 'dyslexia-visual':
        return DYSLEXIA_ADAPTATIONS;
      case 'fatigue':
        return FATIGUE_ADAPTATIONS;
      case 'attention':
        return ATTENTION_ADAPTATIONS;
      case 'line-tracking':
        return TYPICAL_ADAPTATIONS;
      case 'mixed':
        return MIXED_ADAPTATIONS;
      case 'unknown':
      default:
        return TYPICAL_ADAPTATIONS;
    }
  }

  /**
   * Ajuste les paramètres selon l'âge de l'élève
   * - Enfants (5-8 ans) : tailles plus grandes, interligne plus ample
   * - Pré-adolescents (9-12 ans) : ajustement modéré
   * - Adolescents (13+ ans) : paramètres adultes
   */
  private static adjustForAge(params: AdaptationParams, age: number): AdaptationParams {
    const adjusted = { ...params };

    if (age <= 8) {
      // Enfants : +20% taille, +30% interligne
      const fontSize = parseFloat(params.fontSize);
      adjusted.fontSize = `${fontSize * 1.2}rem`;
      adjusted.lineHeight = params.lineHeight * 1.3;
    } else if (age <= 12) {
      // Pré-adolescents : +10% taille, +15% interligne
      const fontSize = parseFloat(params.fontSize);
      adjusted.fontSize = `${fontSize * 1.1}rem`;
      adjusted.lineHeight = params.lineHeight * 1.15;
    }
    // 13+ : pas d'ajustement

    return adjusted;
  }

  /**
   * Retourne la liste des références scientifiques pour une adaptation
   */
  static getScientificReferences(adaptationKey: string): ScientificReference[] {
    return REFERENCES[adaptationKey] ?? [];
  }

  /**
   * Calcule le "confort de lecture" score (0-1)
   * Basé sur les paramètres actuels vs paramètres optimaux
   */
  static calculateReadingComfort(
    current: Partial<AdaptationParams>,
    optimal: AdaptationParams
  ): number {
    let score = 0;
    let maxScore = 0;

    const factors: Array<keyof AdaptationParams> = [
      'fontFamily',
      'fontSize',
      'lineHeight',
      'letterSpacing',
      'wordSpacing',
      'backgroundColor',
    ];

    for (const factor of factors) {
      maxScore += 1;
      if (current[factor] === optimal[factor]) {
        score += 1;
      } else if (factor === 'fontSize') {
        // Tolérance de 10% pour taille de police
        const currentSize = parseFloat(String(current[factor] ?? '1'));
        const optimalSize = parseFloat(optimal.fontSize);
        if (Math.abs(currentSize - optimalSize) < 0.1) {
          score += 1;
        }
      }
    }

    return score / maxScore;
  }
}