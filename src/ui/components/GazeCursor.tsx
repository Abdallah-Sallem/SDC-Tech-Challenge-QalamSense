/**
 * GazeCursor.tsx
 * RÔLE : Affiche un curseur visuel qui suit le regard de l'enfant sur l'écran.
 * Basé sur les coordonnées de regard anonymisées envoyées par l'EyeTracker.
 *
 * FONCTIONNALITÉS :
 * - Animation fluide avec interpolation des positions
 * - Indicateur de qualité du signal (fiabilité de la détection)
 * - Cache/affichage automatique selon l'état de l'eye-tracking
 * - Design amélioré pour une meilleure visibilité
 *
 * AMÉLIORATIONS STABILITÉ (v2):
 * - Filtre de Kalman pour prédiction de mouvement
 * - Exponential smoothing pour réduction jitter
 * - Outlier rejection basée sur la vélocité
 * - Buffer de positions avec weighted average
 */

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { EventBus } from '../../core/event-bus/EventBus';
import type { GazeMetrics } from '../../shared/types';

interface GazeCursorProps {
  isActive: boolean;
  sessionId: string;
  targetElement?: React.RefObject<HTMLElement | null>;
}

// Types pour les événements de regard
interface GazePositionEvent {
  x: number;
  y: number;
  confidence: number;
  timestamp: number;
}

// ============================================
// CLASSE KALMAN FILTER 1D
// Filtre optimal pour le suivi de mouvement
// ============================================
class KalmanFilter1D {
  private q: number; // Process noise (incertitude du mouvement)
  private r: number; // Measurement noise (bruit des capteurs)
  private x: number; // Estimation de l'état
  private p: number; // Estimation de l'erreur
  private firstRun: boolean = true;

  constructor(processNoise = 0.1, measurementNoise = 1) {
    this.q = processNoise;
    this.r = measurementNoise;
    this.x = 0;
    this.p = 1;
  }

  update(measurement: number): number {
    if (this.firstRun) {
      this.x = measurement;
      this.firstRun = false;
      return measurement;
    }

    // Prediction
    const pPrediction = this.p + this.q;

    // Update
    const k = pPrediction / (pPrediction + this.r); // Kalman gain
    this.x = this.x + k * (measurement - this.x);
    this.p = (1 - k) * pPrediction;

    return this.x;
  }

  reset(): void {
    this.firstRun = true;
    this.x = 0;
    this.p = 1;
  }
}

// ============================================
// GESTIONNAIRE DE STABILITÉ DU CURSEUR
// Combine Kalman + Exponential Smoothing + Outlier Rejection
// ============================================
class CursorStabilizer {
  // Filtres de Kalman pour X et Y
  private kalmanX: KalmanFilter1D;
  private kalmanY: KalmanFilter1D;

  // Buffer pour smoothing exponentiel
  private positionBuffer: { x: number; y: number; timestamp: number }[] = [];
  private readonly BUFFER_SIZE = 8;

  // Paramètres de smoothing
  private readonly SMOOTHING_ALPHA = 0.3; // Plus haut = plus réactif (0.1 à 0.9)
  private readonly OUTLIER_THRESHOLD = 150; // pixels - vitesse max plausible

  // État pour exponential smoothing
  private smoothedX: number = 0;
  private smoothedY: number = 0;
  private smoothedInitialized: boolean = false;

  // Dernière position valide (pour détection d'outliers)
  private lastValidX: number = 0;
  private lastValidY: number = 0;
  private lastValidTimestamp: number = 0;

  constructor() {
    // Process noise plus faible = plus stable
    // Measurement noise plus faible = fait plus confiance aux mesures
    this.kalmanX = new KalmanFilter1D(0.5, 2);
    this.kalmanY = new KalmanFilter1D(0.5, 2);
  }

  /**
   * Traite une nouvelle position et retourne la position lissée
   * Applique: Kalman → Outlier Rejection → Exponential Smoothing
   */
  process(rawX: number, rawY: number, timestamp: number): { x: number; y: number } {
    // 1. Appliquer le filtre de Kalman pour prédire la position
    const kalmanX = this.kalmanX.update(rawX);
    const kalmanY = this.kalmanY.update(rawY);

    // 2. Vérifier si c'est un outlier (vitesse trop élevée)
    const isOutlier = this.isOutlier(kalmanX, kalmanY, timestamp);

    if (isOutlier) {
      // Utiliser la dernière position valide avec interpolation temporelle
      const timeDelta = timestamp - this.lastValidTimestamp;
      const interpolatedX = this.lastValidX;
      const interpolatedY = this.lastValidY;

      // Garder le buffer mais ne pas ajouter l'outlier
      return this.applyExponentialSmoothing(interpolatedX, interpolatedY, timestamp);
    }

    // 3. Appliquer l'exponential smoothing sur la position Kalman
    const smoothed = this.applyExponentialSmoothing(kalmanX, kalmanY, timestamp);

    // 4. Mettre à jour la dernière position valide
    this.lastValidX = smoothed.x;
    this.lastValidY = smoothed.y;
    this.lastValidTimestamp = timestamp;

    // 5. Ajouter au buffer pour référence future
    this.positionBuffer.push({ x: smoothed.x, y: smoothed.y, timestamp });
    if (this.positionBuffer.length > this.BUFFER_SIZE) {
      this.positionBuffer.shift();
    }

    return smoothed;
  }

  /**
   * Applique l'exponential smoothing avec pondération temporelle
   */
  private applyExponentialSmoothing(x: number, y: number, timestamp: number): { x: number; y: number } {
    if (!this.smoothedInitialized) {
      this.smoothedX = x;
      this.smoothedY = y;
      this.smoothedInitialized = true;
      return { x: this.smoothedX, y: this.smoothedY };
    }

    // Calculer un alpha dynamique basé sur le temps depuis la dernière mesure
    let dynamicAlpha = this.SMOOTHING_ALPHA;
    if (this.lastValidTimestamp > 0) {
      const timeDelta = timestamp - this.lastValidTimestamp;
      // Si delta temps important, être plus réactif
      if (timeDelta > 100) {
        dynamicAlpha = Math.min(0.8, this.SMOOTHING_ALPHA * 3);
      }
    }

    // Exponential smoothing: new = alpha * current + (1 - alpha) * previous
    this.smoothedX = dynamicAlpha * x + (1 - dynamicAlpha) * this.smoothedX;
    this.smoothedY = dynamicAlpha * y + (1 - dynamicAlpha) * this.smoothedY;

    return { x: this.smoothedX, y: this.smoothedY };
  }

  /**
   * Détecte les outliers basé sur la vélocité maximale plausible
   */
  private isOutlier(x: number, y: number, timestamp: number): boolean {
    if (this.lastValidTimestamp === 0) return false;

    const dx = x - this.lastValidX;
    const dy = y - this.lastValidY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    const timeDelta = timestamp - this.lastValidTimestamp;
    if (timeDelta <= 0) return false;

    // Calculer la vélocité en pixels par seconde
    const velocity = distance / (timeDelta / 1000);

    // Si la vélocité dépasse le seuil, c'est un outlier
    return velocity > this.OUTLIER_THRESHOLD;
  }

  /**
   * Reset tous les états
   */
  reset(): void {
    this.kalmanX.reset();
    this.kalmanY.reset();
    this.positionBuffer = [];
    this.smoothedX = 0;
    this.smoothedY = 0;
    this.smoothedInitialized = false;
    this.lastValidX = 0;
    this.lastValidY = 0;
    this.lastValidTimestamp = 0;
  }

  /**
   * Retourne la dernière position valide connue
   */
  getLastValidPosition(): { x: number; y: number } {
    return { x: this.lastValidX, y: this.lastValidY };
  }
}

export const GazeCursor: React.FC<GazeCursorProps> = ({
  isActive,
  sessionId,
  targetElement,
}) => {
  const cursorRef = useRef<HTMLDivElement>(null);
  const positionRef = useRef({ x: 0, y: 0 });
  const targetRef = useRef({ x: 0, y: 0 });
  const animationRef = useRef<number | null>(null);
  const lastPositionTime = useRef<number>(0);

  // ✅ NOUVEAU: Stabilité du curseur
  const stabilizerRef = useRef<CursorStabilizer>(new CursorStabilizer());

  const [position, setPosition] = useState({ x: -100, y: -100 });
  const [signalQuality, setSignalQuality] = useState<'good' | 'medium' | 'poor'>('poor');
  const [isVisible, setIsVisible] = useState(false);
  const [hasData, setHasData] = useState(false);

  // Configuration d'interpolation pour un mouvement fluide
  const LERP_FACTOR = 0.35; // ✅ Augmenté: 0.35 = plus réactif mais toujours stable

  /**
   * Interpolation linéaire pour un mouvement fluide du curseur
   */
  const lerp = useCallback((start: number, end: number, factor: number): number => {
    return start + (end - start) * factor;
  }, []);

  /**
   * Calcule la qualité du signal basée sur les métriques oculométriques
   */
  const calculateSignalQuality = useCallback((metrics: GazeMetrics): 'good' | 'medium' | 'poor' => {
    // Bonne qualité : fixation stable et saccades normales
    if (metrics.fixationDuration >= 150 && metrics.fixationDuration <= 500) {
      if (metrics.saccadeSpeed >= 30 && metrics.saccadeSpeed <= 800) {
        return 'good';
      }
    }

    // Qualité moyenne : légèrement hors des normes
    if (metrics.fixationDuration >= 100 && metrics.fixationDuration <= 600) {
      return 'medium';
    }

    return 'poor';
  }, []);

  /**
   * Animation frame pour interpolation fluide avec position stabilisée
   */
  useEffect(() => {
    if (!isActive) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
      return;
    }

    const animate = () => {
      // ✅ NOUVEAU: Interpolation fluide de la position stabilisée
      // Le targetRef contient la position après tous les filtres
      const newX = lerp(positionRef.current.x, targetRef.current.x, LERP_FACTOR);
      const newY = lerp(positionRef.current.y, targetRef.current.y, LERP_FACTOR);

      positionRef.current.x = newX;
      positionRef.current.y = newY;

      setPosition({ x: newX, y: newY });

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
    };
  }, [isActive, lerp]);

  /**
   * Abonnement aux événements de regard anonymisé
   */
  useEffect(() => {
    if (!isActive) {
      setIsVisible(false);
      setHasData(false);
      return;
    }

    // Initialiser la position au centre de l'écran
    targetRef.current = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

    // ✅ NOUVEAU: Reset le stabiliseur quand on réactive le tracking
    stabilizerRef.current.reset();

    // Écouter les métriques anonymisées
    const unsubMetrics = EventBus.on<GazeMetrics>('gaze:metrics', (event) => {
      const metrics = event.payload;

      // Calculer la qualité du signal
      const quality = calculateSignalQuality(metrics);
      setSignalQuality(quality);
      setIsVisible(true);
      setHasData(true);

      // Masquer le curseur après 3 secondes sans nouvelles données
      lastPositionTime.current = Date.now();
    });

    // Écouter les positions brutes (pour le curseur)
    const unsubPosition = EventBus.on<GazePositionEvent>('gaze:position', (event) => {
      const { x, y, confidence, timestamp } = event.payload;

      // Ignorer les positions avec confiance très faible
      if (confidence < 0.3) return;

      // ✅ NOUVEAU: Appliquer la stabilisation avant de mettre à jour
      const stabilized = stabilizerRef.current.process(x, y, timestamp);

      // Ajuster les coordonnées selon l'élément cible (si spécifié)
      let adjustedX = stabilized.x;
      let adjustedY = stabilized.y;

      if (targetElement?.current) {
        const rect = targetElement.current.getBoundingClientRect();
        adjustedX = stabilized.x;
        adjustedY = stabilized.y;
      }

      // Limiter aux dimensions de l'écran
      adjustedX = Math.max(0, Math.min(window.innerWidth, adjustedX));
      adjustedY = Math.max(0, Math.min(window.innerHeight, adjustedY));

      // ✅ NOUVEAU: Utiliser les coordonnées stabilisées comme target
      targetRef.current = { x: adjustedX, y: adjustedY };
      lastPositionTime.current = Date.now();
    });

    // Timeout pour masquer le curseur si pas de données récentes
    const timeoutCheck = setInterval(() => {
      if (Date.now() - lastPositionTime.current > 3000) {
        setIsVisible(false);
      }
    }, 1000);

    return () => {
      unsubMetrics();
      unsubPosition();
      clearInterval(timeoutCheck);
    };
  }, [isActive, targetElement, calculateSignalQuality]);

  // Styles basés sur la qualité du signal
  const getCursorStyles = (): React.CSSProperties => {
    const baseStyles: React.CSSProperties = {
      position: 'fixed',
      left: position.x,
      top: position.y,
      width: 32,
      height: 32,
      borderRadius: '50%',
      pointerEvents: 'none',
      transform: 'translate(-50%, -50%)',
      zIndex: 9999,
      transition: 'opacity 0.3s ease',
      opacity: isVisible && hasData ? 1 : 0,
    };

    switch (signalQuality) {
      case 'good':
        return {
          ...baseStyles,
          background: 'radial-gradient(circle, rgba(29, 158, 117, 0.9) 0%, rgba(29, 158, 117, 0.4) 60%, transparent 100%)',
          boxShadow: '0 0 30px rgba(29, 158, 117, 0.8), 0 0 60px rgba(29, 158, 117, 0.4)',
          border: '3px solid #1D9E75',
        };
      case 'medium':
        return {
          ...baseStyles,
          background: 'radial-gradient(circle, rgba(245, 158, 11, 0.9) 0%, rgba(245, 158, 11, 0.4) 60%, transparent 100%)',
          boxShadow: '0 0 25px rgba(245, 158, 11, 0.7), 0 0 50px rgba(245, 158, 11, 0.3)',
          border: '3px solid #F59E0B',
        };
      case 'poor':
        return {
          ...baseStyles,
          background: 'radial-gradient(circle, rgba(239, 68, 68, 0.7) 0%, rgba(239, 68, 68, 0.2) 60%, transparent 100%)',
          boxShadow: '0 0 20px rgba(239, 68, 68, 0.5)',
          border: '3px solid #EF4444',
        };
    }
  };

  // Ne pas rendre le curseur si inactif
  if (!isActive) return null;

  return (
    <>
      {/* Curseur principal - PLUS GRAND ET PLUS VISIBLE */}
      <div ref={cursorRef} style={getCursorStyles()}>
        {/* Point central */}
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 10,
          height: 10,
          borderRadius: '50%',
          background: '#fff',
          boxShadow: '0 0 10px rgba(0,0,0,0.3)',
        }} />
        {/* Croix pour mieux voir le centre */}
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 20,
          height: 2,
          background: 'rgba(255,255,255,0.5)',
        }} />
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 2,
          height: 20,
          background: 'rgba(255,255,255,0.5)',
        }} />
      </div>

      {/* Indicateur de qualité - PLUS VISIBLE */}
      <div style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 16px',
        background: 'rgba(0,0,0,0.75)',
        borderRadius: 24,
        fontSize: '0.8rem',
        color: '#fff',
        opacity: isVisible && hasData ? 1 : 0.5,
        transition: 'opacity 0.3s ease',
        pointerEvents: 'none',
        backdropFilter: 'blur(4px)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
      }}>
        <span style={{
          width: 12,
          height: 12,
          borderRadius: '50%',
          background: signalQuality === 'good' ? '#1D9E75' : signalQuality === 'medium' ? '#F59E0B' : '#EF4444',
          boxShadow: `0 0 10px ${signalQuality === 'good' ? '#1D9E75' : signalQuality === 'medium' ? '#F59E0B' : '#EF4444'}`,
        }} />
        <span style={{ fontWeight: 500 }}>
          {signalQuality === 'good' ? '✓ Suivi actif' : signalQuality === 'medium' ? '~ Suivi moyen' : '✗ Recherche...'}
        </span>
      </div>
    </>
  );
};

export default GazeCursor;