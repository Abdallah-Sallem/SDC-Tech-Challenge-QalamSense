/**
 * useGazeCursor.ts
 * RÔLE : Hook React qui gère le curseur de regard.
 * Écoute les événements de regard et met à jour la position du curseur.
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import { EventBus } from '../../core/event-bus/EventBus';
import type { GazeMetrics } from '../../shared/types';

interface GazePosition {
  x: number;
  y: number;
  timestamp: number;
}

interface SignalQuality {
  level: 'good' | 'medium' | 'poor';
  confidence: number;
}

export function useGazeCursor(isTrackingActive: boolean, sessionId: string) {
  const [position, setPosition] = useState<GazePosition>({ x: -100, y: -100, timestamp: 0 });
  const [signalQuality, setSignalQuality] = useState<SignalQuality>({ level: 'poor', confidence: 0 });
  const [isVisible, setIsVisible] = useState(false);

  // Buffer pour lisser les positions
  const positionBufferRef = useRef<{ x: number; y: number; timestamp: number }[]>([]);
  const BUFFER_SIZE = 5;

  /**
   * Calcule la qualité du signal basée sur les métriques oculométriques
   */
  const calculateQuality = useCallback((metrics: GazeMetrics): SignalQuality => {
    let confidence = 0.5;

    // Facteur de fixation
    if (metrics.fixationDuration >= 150 && metrics.fixationDuration <= 400) {
      confidence += 0.2;
    } else if (metrics.fixationDuration >= 100 && metrics.fixationDuration <= 500) {
      confidence += 0.1;
    }

    // Facteur de saccade
    if (metrics.saccadeSpeed >= 30 && metrics.saccadeSpeed <= 700) {
      confidence += 0.15;
    }

    // Facteur de clignements
    if (metrics.blinkRate >= 12 && metrics.blinkRate <= 25) {
      confidence += 0.1;
    }

    // Facteur de régressions
    if (metrics.regressionCount <= 3) {
      confidence += 0.05;
    }

    confidence = Math.min(1, Math.max(0, confidence));

    let level: 'good' | 'medium' | 'poor';
    if (confidence >= 0.7) {
      level = 'good';
    } else if (confidence >= 0.4) {
      level = 'medium';
    } else {
      level = 'poor';
    }

    return { level, confidence };
  }, []);

  /**
   * Lisse la position avec une moyenne mobile
   */
  const smoothPosition = useCallback((newPosition: GazePosition): GazePosition => {
    positionBufferRef.current.push(newPosition);
    if (positionBufferRef.current.length > BUFFER_SIZE) {
      positionBufferRef.current.shift();
    }

    const buffer = positionBufferRef.current;
    const avgX = buffer.reduce((sum, p) => sum + p.x, 0) / buffer.length;
    const avgY = buffer.reduce((sum, p) => sum + p.y, 0) / buffer.length;

    return { x: avgX, y: avgY, timestamp: newPosition.timestamp };
  }, []);

  /**
   * Gestionnaire d'événement pour les métriques de regard
   */
  const handleMetrics = useCallback((metrics: GazeMetrics) => {
    const quality = calculateQuality(metrics);
    setSignalQuality(quality);
    setIsVisible(true);
  }, [calculateQuality]);

  /**
   * Gestionnaire d'événement pour les positions de regard
   */
  const handlePosition = useCallback((x: number, y: number) => {
    const newPosition = { x, y, timestamp: Date.now() };
    const smoothedPosition = smoothPosition(newPosition);
    setPosition(smoothedPosition);
  }, [smoothPosition]);

  useEffect(() => {
    if (!isTrackingActive) {
      setIsVisible(false);
      setPosition({ x: -100, y: -100, timestamp: 0 });
      return;
    }

    // Abonnement aux métriques anonymisées
    const unsubMetrics = EventBus.on<GazeMetrics>('gaze:metrics', (event) => {
      handleMetrics(event.payload);
    });

    // Abonnement aux positions brutes (émises par EyeTracker après anonymisation partielle)
    const unsubPosition = EventBus.on<{ x: number; y: number }>('gaze:position', (event) => {
      handlePosition(event.payload.x, event.payload.y);
    });

    return () => {
      unsubMetrics();
      unsubPosition();
      positionBufferRef.current = [];
    };
  }, [isTrackingActive, handleMetrics, handlePosition]);

  /**
   * Affiche/masque le curseur
   */
  const show = useCallback(() => setIsVisible(true), []);
  const hide = useCallback(() => setIsVisible(false), []);

  return {
    position,
    signalQuality,
    isVisible,
    show,
    hide,
  };
}

export default useGazeCursor;
