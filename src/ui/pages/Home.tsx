/**
 * Home.tsx
 * RÔLE : Page d'accueil — sélection du profil selon le rôle connecté.
 */

import { useState, FC } from 'react';
import { ConsentDialog }  from '../components/ConsentDialog';
import { ConsentManager } from '../../security/ConsentManager';
import type {
  StudentProfile,
  TeacherText,
  UserRole,
} from '../../shared/types';

interface HomeProps {
  role:            UserRole;
  profiles:        StudentProfile[];
  availableTexts:  TeacherText[];
  onSelectProfile: (profile: StudentProfile, text?: TeacherText) => void;
  onCreateProfile: () => void;
  onBack:          () => void;
}

export const Home: FC<HomeProps> = ({
  role,
  profiles,
  availableTexts,
  onSelectProfile,
  onCreateProfile,
  onBack,
}) => {
  const [pendingProfile, setPendingProfile] = useState<StudentProfile | null>(null);
  const [selectedText,   setSelectedText]   = useState<TeacherText | null>(null);
  const consentMgr = new ConsentManager();

  const handleSelect = (profile: StudentProfile, text?: TeacherText) => {
    if (!consentMgr.isValid(profile.id)) {
      setPendingProfile(profile);
      setSelectedText(text ?? null);
    } else {
      onSelectProfile(profile, text);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #F0F9F7 0%, #FAFAF8 100%)',
      fontFamily: 'inherit',
      paddingTop: '2rem',
      paddingBottom: '2rem',
    }}>
      <div style={{
        maxWidth: 520,
        margin: '0 auto',
        paddingLeft: '1rem',
        paddingRight: '1rem',
      }}>

        {/* Bouton retour */}
        <button
          onClick={onBack}
          style={{
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            color: '#78716F',
            fontSize: '0.95rem',
            fontWeight: 500,
            marginBottom: '2rem',
            padding: '0.5rem 0',
            transition: 'all 0.2s',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.color = '#1D9E75';
            (e.currentTarget as HTMLButtonElement).style.transform = 'translateX(-4px)';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.color = '#78716F';
            (e.currentTarget as HTMLButtonElement).style.transform = 'translateX(0)';
          }}
        >
          ← Retour
        </button>

        {/* En-tête avec animation */}
        <div style={{
          textAlign: 'center',
          marginBottom: '2.5rem',
          animation: 'slideUp 0.6s ease-out',
        }}>
          {/* Logo avec gradient */}
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 18,
              background: 'linear-gradient(135deg, #1D9E75 0%, #0F8860 100%)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 32,
              marginBottom: '1rem',
              boxShadow: '0 10px 25px rgba(29, 158, 117, 0.2)',
              animation: 'pulse 3s ease-in-out infinite',
            }}
          >
            ق
          </div>
          
          <h1 style={{
            fontSize: '2rem',
            fontWeight: 700,
            color: '#085041',
            margin: 0,
            marginBottom: '0.5rem',
            letterSpacing: '-0.5px',
          }}>
            Qalam-Sense
          </h1>
          
          <p style={{
            color: '#78716F',
            fontSize: '1rem',
            margin: 0,
            fontWeight: 400,
          }}>
            {role === 'parent'
              ? '👨‍👧‍👦 Profil de votre enfant'
              : '👋 Qui lit aujourd\'hui ?'}
          </p>
        </div>

        {/* Liste profils avec animations */}
        {profiles.length > 0 ? (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            marginBottom: '1.75rem',
          }}>
            {profiles.map((p, idx) => (
              <div
                key={p.id}
                style={{
                  animation: `slideUp 0.5s ease-out ${idx * 0.1}s forwards`,
                  opacity: 0,
                }}
              >

                {/* Carte profil */}
                <button
                  onClick={() => handleSelect(p)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    padding: '1rem 1.25rem',
                    border: '1px solid #E8E8E6',
                    borderRadius: 14,
                    background: '#FFFFFF',
                    cursor: 'pointer',
                    textAlign: 'left',
                    width: '100%',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = '#1D9E75';
                    (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 10px 25px rgba(29, 158, 117, 0.15)';
                    (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = '#E8E8E6';
                    (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.05)';
                    (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(0)';
                  }}
                >
                  {/* Avatar */}
                  <div style={{
                    width: 48,
                    height: 48,
                    borderRadius: 12,
                    background: 'linear-gradient(135deg, #E1F5EE 0%, #D4F1E8 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    color: '#085041',
                    fontSize: '1.25rem',
                    flexShrink: 0,
                    boxShadow: '0 2px 8px rgba(29, 158, 117, 0.1)',
                  }}>
                    {p.name.charAt(0).toUpperCase()}
                  </div>

                  {/* Info profil */}
                  <div style={{ flex: 1 }}>
                    <div style={{
                      fontWeight: 600,
                      fontSize: '1rem',
                      color: '#085041',
                      marginBottom: '0.25rem',
                    }}>
                      {p.name}
                    </div>
                    <div style={{
                      fontSize: '0.8rem',
                      color: '#A8A29E',
                      display: 'flex',
                      gap: '0.5rem',
                    }}>
                      <span>🎂 {p.age} ans</span>
                      <span>•</span>
                      <span>
                        {p.language === 'ar' ? '🇸🇦 Arabe' :
                         p.language === 'fr' ? '🇫🇷 Français' : '🌐 Bilingue'}
                      </span>
                    </div>
                  </div>

                  {/* Icône */}
                  <div style={{
                    fontSize: '1.5rem',
                    opacity: 0.6,
                    transition: 'all 0.3s',
                  }}>
                    →
                  </div>
                </button>

                {/* Textes disponibles (élève uniquement) */}
                {role === 'student' && availableTexts.length > 0 && (
                  <div style={{
                    paddingLeft: '4.5rem',
                    paddingTop: '0.5rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}>
                    {availableTexts.map((text) => (
                      <button
                        key={text.id}
                        onClick={() => handleSelect(p, text)}
                        style={{
                          display: 'block',
                          width: '100%',
                          padding: '0.65rem 0.875rem',
                          border: '1px solid #E1F5EE',
                          borderRadius: 10,
                          background: '#F8FFFC',
                          cursor: 'pointer',
                          textAlign: 'left',
                          fontSize: '0.85rem',
                          color: '#085041',
                          fontWeight: 500,
                          transition: 'all 0.2s',
                          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.02)',
                        }}
                        onMouseEnter={(e) => {
                          (e.currentTarget as HTMLButtonElement).style.backgroundColor = '#E1F5EE';
                          (e.currentTarget as HTMLButtonElement).style.borderColor = '#1D9E75';
                        }}
                        onMouseLeave={(e) => {
                          (e.currentTarget as HTMLButtonElement).style.backgroundColor = '#F8FFFC';
                          (e.currentTarget as HTMLButtonElement).style.borderColor = '#E1F5EE';
                        }}
                      >
                        📖 {text.title}
                      </button>
                    ))}
                  </div>
                )}

              </div>
            ))}
          </div>
        ) : (
          <div style={{
            textAlign: 'center',
            padding: '2.5rem 1rem',
            background: '#FFFFFF',
            borderRadius: 14,
            border: '1px solid #E8E8E6',
            marginBottom: '1.75rem',
            animation: 'slideUp 0.6s ease-out',
          }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>🎯</div>
            <p style={{
              color: '#78716F',
              fontSize: '0.95rem',
              fontWeight: 500,
              margin: 0,
            }}>
              Aucun profil — créez-en un pour commencer
            </p>
          </div>
        )}

        {/* Bouton créer profil */}
        {(role === 'student' || role === 'parent') && (
          <button
            onClick={onCreateProfile}
            style={{
              width: '100%',
              padding: '0.9rem 1.25rem',
              border: '2px dashed #D3D1C7',
              borderRadius: 14,
              background: 'transparent',
              cursor: 'pointer',
              color: '#78716F',
              fontSize: '0.95rem',
              fontWeight: 600,
              transition: 'all 0.3s',
              animation: 'slideUp 0.7s ease-out',
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = '#1D9E75';
              (e.currentTarget as HTMLButtonElement).style.color = '#1D9E75';
              (e.currentTarget as HTMLButtonElement).style.background = '#F0F9F7';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = '#D3D1C7';
              (e.currentTarget as HTMLButtonElement).style.color = '#78716F';
              (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
            }}
          >
            + Créer un nouveau profil
          </button>
        )}

      </div>

      {/* Dialogue consentement */}
      {pendingProfile && (
        <ConsentDialog
          studentId={pendingProfile.id}
          studentName={pendingProfile.name}
          onAccepted={() => {
            const text = selectedText ?? undefined;
            setPendingProfile(null);
            setSelectedText(null);
            onSelectProfile(pendingProfile, text);
          }}
          onDeclined={() => {
            setPendingProfile(null);
            setSelectedText(null);
          }}
          language={pendingProfile.language === 'ar' ? 'ar' : 'fr'}
        />
      )}
    </div>
  );
};