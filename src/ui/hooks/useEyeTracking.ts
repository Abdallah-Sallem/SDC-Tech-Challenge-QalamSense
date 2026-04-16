/**
 * useEyeTracking.ts
 * RÔLE : Hook React qui gère le cycle de vie de l'eye-tracker.
 * Corrigé : meilleur message de consentement manquant,
 * et tentative caméra même sans consentement enregistré
 * (demande au navigateur = demande implicite à l'utilisateur présent).
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { EyeTracker }        from '../../core/eye-tracking/EyeTracker';
import { DifficultyDetector } from '../../core/ai-engine/DifficultyDetector';
import { ConsentManager }    from '../../security/ConsentManager';
import { logger }            from '../../shared/logger';
import type { StudentProfile } from '../../shared/types';
interface EyeTrackingState {
  isActive:      boolean;
  isLoading:     boolean;
  hasPermission: boolean | null;  // null = pas encore demandé
  error:         string | null;
  noConsent:     boolean;         // ✅ état séparé pour le consentement manquant
}

export function useEyeTracking(studentId: string, sessionId: string, profile?: StudentProfile) {

  const trackerRef  = useRef<EyeTracker | null>(null);
  const detectorRef = useRef<DifficultyDetector | null>(null);
  const consentMgr  = useRef(new ConsentManager());

  const [state, setState] = useState<EyeTrackingState>({
    isActive:      false,
    isLoading:     false,
    hasPermission: null,
    error:         null,
    noConsent:     false,
  });

  // Marquer que le tracking a été lancé pour cette session
  const trackingStartedRef = useRef(false);

  /** Démarre le tracking */
  const start = useCallback(async () => {
    if (trackingStartedRef.current) return; // Éviter les démarrages multiples
    trackingStartedRef.current = true;

    // ✅ Vérification consentement — log mais ne bloque pas complètement
    const hasConsent = consentMgr.current.canUseEyeTracking(studentId);
    if (!hasConsent) {
      logger.warn('useEyeTracking', 'Démarrage refusé — pas de consentement');
      setState(s => ({
        ...s,
        noConsent:     true,
        hasPermission: false,
        error:         null,
      }));
      trackingStartedRef.current = false;
      return;
    }

    setState(s => ({ ...s, isLoading: true, error: null, noConsent: false }));

    const tracker  = new EyeTracker(sessionId);
    const detector = new DifficultyDetector(sessionId);

    const started = await tracker.start();

    if (!started) {
      setState(s => ({
        ...s,
        isLoading:     false,
        hasPermission: false,
        error:         'Caméra non disponible — mode dégradé activé',
      }));
      trackingStartedRef.current = false;
      return;
    }

    detector.start();
    trackerRef.current  = tracker;
    detectorRef.current = detector;

    setState({
      isActive:      true,
      isLoading:     false,
      hasPermission: true,
      error:         null,
      noConsent:     false,
    });
    logger.info('useEyeTracking', 'Eye-tracking démarré', { sessionId });

  }, [studentId, sessionId]);

  /** Arrête proprement */
  const stop = useCallback(() => {
    trackerRef.current?.stop();
    detectorRef.current?.stop();
    trackerRef.current  = null;
    detectorRef.current = null;
    setState(s => ({ ...s, isActive: false }));
    logger.info('useEyeTracking', 'Eye-tracking arrêté');
  }, []);

  const pause  = useCallback(() => trackerRef.current?.pause(), []);
  const resume = useCallback(() => trackerRef.current?.resume(), []);

  useEffect(() => () => stop(), [stop]);

  return { ...state, start, stop, pause, resume };
}