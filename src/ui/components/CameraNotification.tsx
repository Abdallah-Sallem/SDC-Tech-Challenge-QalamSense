/**
 * CameraNotification.tsx
 * RÔLE : Affiche une notification quand la caméra commence à fonctionner.
 * Notification non-intrusive avec animation d'entrée/sortie.
 */

import React, { useEffect, useState } from 'react';

interface CameraNotificationProps {
  isActive: boolean;
  hasPermission: boolean | null;
  onDismiss?: () => void;
  duration?: number; // Durée d'affichage en ms
}

export const CameraNotification: React.FC<CameraNotificationProps> = ({
  isActive,
  hasPermission,
  onDismiss,
  duration = 4000,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (isActive && hasPermission === true) {
      setIsVisible(true);
      setIsAnimating(true);

      // Animation d'entrée
      const entranceTimer = setTimeout(() => {
        setIsAnimating(false);
      }, 500);

      // Auto-dismiss après la durée spécifiée
      const dismissTimer = setTimeout(() => {
        handleDismiss();
      }, duration);

      return () => {
        clearTimeout(entranceTimer);
        clearTimeout(dismissTimer);
      };
    }
  }, [isActive, hasPermission, duration]);

  const handleDismiss = () => {
    setIsAnimating(true);
    setTimeout(() => {
      setIsVisible(false);
      setIsAnimating(false);
      onDismiss?.();
    }, 300);
  };

  if (!isVisible || hasPermission === null || hasPermission === false) {
    return null;
  }

  return (
    <div
      style={{
        position: 'fixed',
        top: 80,
        left: '50%',
        transform: `translateX(-50%) translateY(${isAnimating ? '-20px' : '0'})`,
        opacity: isAnimating ? 0 : 1,
        transition: 'all 0.3s ease-out',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '12px 20px',
        background: 'linear-gradient(135deg, #1D9E75 0%, #158C64 100%)',
        borderRadius: 12,
        boxShadow: '0 8px 32px rgba(29, 158, 117, 0.4)',
        color: '#fff',
        fontSize: '0.9rem',
        fontWeight: 500,
        maxWidth: 400,
      }}
    >
      {/* Icône caméra */}
      <div style={{
        width: 36,
        height: 36,
        borderRadius: '50%',
        background: 'rgba(255, 255, 255, 0.2)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M23 7l-7 5 7 5V7z" />
          <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
        </svg>
      </div>

      {/* Contenu */}
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600, marginBottom: 2 }}>
          Caméra active
        </div>
        <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>
          Le suivi de lecture est en cours
        </div>
      </div>

      {/* Indicateur de live */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
      }}>
        <div style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: '#ff4757',
          animation: 'pulse 1.5s infinite',
        }} />
        <span style={{ fontSize: '0.75rem', opacity: 0.9 }}>LIVE</span>
      </div>

      {/* Bouton fermer */}
      <button
        onClick={handleDismiss}
        style={{
          background: 'rgba(255, 255, 255, 0.2)',
          border: 'none',
          borderRadius: '50%',
          width: 24,
          height: 24,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          color: '#fff',
          fontSize: 14,
          transition: 'background 0.2s',
        }}
        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)'}
        onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)'}
      >
        ✕
      </button>

      {/* Animation CSS inline */}
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.2); }
        }
      `}</style>
    </div>
  );
};

export default CameraNotification;
