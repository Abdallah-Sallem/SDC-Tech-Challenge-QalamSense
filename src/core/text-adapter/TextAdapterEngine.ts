/**
 * TextAdapterEngine.ts
 * RÔLE : ORCHESTRATEUR CENTRAL du module d'adaptation.
 * C'est le chef d'orchestre : écoute les signaux de difficulté,
 * consulte les règles, pilote les sous-modules (CSS, police, contraste...)
 * et envoie les paramètres finaux à l'interface.
 * Il ne touche JAMAIS directement l'UI — tout passe par CSSTokenEmitter.
 */

 import { EventBus } from '../event-bus/EventBus';
 import { AdaptationEngine } from './AdaptationRules';
 import { CSSTokenEmitter } from './CSSTokenEmitter';
 import { BilingualHandler } from './BilingualHandler';
 import { ProfileMatcher } from './ProfileMatcher';
 import { TransitionEngine } from './TransitionEngine';
 import type { DifficultySignal, StudentProfile, AdaptationParams, StudentClassification } from '../../shared/types';
 import { logger } from '../../shared/logger';
 
 export class TextAdapterEngine {
   private profile: StudentProfile;
   private emitter: CSSTokenEmitter;
   private bilingual: BilingualHandler;
   private matcher: ProfileMatcher;
   private transitions: TransitionEngine;
   private sessionId = '';
   private isActive = false;
   private lastAdaptation: AdaptationParams | null = null;
 
   // Désabonnements — à appeler dans stop()
   private unsubDifficulty: (() => void) | null = null;
   private unsubReset: (() => void) | null = null;
   private unsubProfile: (() => void) | null = null;
 
   constructor(profile: StudentProfile, sessionId: string) {
     this.sessionId = sessionId;
     this.profile = profile;
     this.emitter = new CSSTokenEmitter();
     this.bilingual = new BilingualHandler();
     this.matcher = new ProfileMatcher(profile);
     this.transitions = new TransitionEngine(this.emitter);
   }
 
   /** Démarre l'écoute des événements et active les adaptations */
   start(): void {
     // Écouter les difficultés détectées par le moteur IA
     this.unsubDifficulty = EventBus.on<DifficultySignal>(
       'difficulty:detected',
       (event) => this.handleDifficulty(event.payload)
     );
 
     // Écouter les demandes de réinitialisation
     this.unsubReset = EventBus.on('adaptation:reset', () => this.reset());
 
     // Écouter les changements de profil
     this.unsubProfile = EventBus.on<StudentProfile>('profile:updated', (event) => {
         this.profile = event.payload;
     });
 
     this.isActive = true;
     logger.info('TextAdapterEngine', 'Démarré', { sessionId: this.sessionId });
   }
 
   /**
    * Traite un signal de difficulté :
    * 1. Consulte les règles pour calculer les paramètres d'adaptation
    * 2. Applique les adaptations via CSS tokens
    * 3. Met à jour la direction de lecture si langue changée
    */
   private handleDifficulty(signal: DifficultySignal): void {
     if (!this.isActive) return;
 
     // Le ProfileMatcher personnalise l'intensité selon le profil de l'élève
     const intensity = this.matcher.getIntensity(signal);
 
     // AdaptationEngine calcule les paramètres CSS exacts
     const classification = signal.type === 'none'
       ? 'unknown'
       : (signal.type as StudentClassification);
     const level = intensity >= 0.7 ? 'strong' : intensity >= 0.4 ? 'moderate' : 'light';
     const params = AdaptationEngine.computeAdaptations(classification, level, this.profile);
 
     // Éviter de ré-appliquer la même adaptation
     if (this.isSameAdaptation(params)) return;
 
     // Appliquer la direction de lecture (RTL/LTR) selon la langue détectée
     this.bilingual.update(signal.language);
 
     // TransitionEngine orchestre l'ordre des changements (police → espacement → couleur)
     this.transitions.apply(params);
 
     // Mémoriser et émettre sur le bus pour que l'UI soit informée
     this.lastAdaptation = params;
     EventBus.emit('adaptation:apply', params, this.sessionId);
 
     logger.info('TextAdapterEngine', 'Adaptation appliquée', {
       type: signal.type,
       level: signal.level.toFixed(2),
     });
   }
 
   /** Remet les paramètres à leur valeur par défaut */
   reset(): void {
     this.transitions.reset();
     this.lastAdaptation = null;
     logger.info('TextAdapterEngine', 'Paramètres réinitialisés');
   }
 
   /** Vérifie si l'adaptation demandée est identique à la précédente */
   private isSameAdaptation(params: AdaptationParams): boolean {
     if (!this.lastAdaptation) return false;
     return (
       this.lastAdaptation.fontFamily === params.fontFamily &&
       this.lastAdaptation.lineHeight === params.lineHeight &&
       this.lastAdaptation.letterSpacing === params.letterSpacing
     );
   }
 
   /** Arrête le moteur et se désabonne du bus */
   stop(): void {
     this.unsubDifficulty?.();
     this.unsubReset?.();
     this.unsubProfile?.();
     this.reset();
     this.isActive = false;
     logger.info('TextAdapterEngine', 'Arrêté');
   }
 }