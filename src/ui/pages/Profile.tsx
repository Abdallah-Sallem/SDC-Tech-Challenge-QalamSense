/**
 * Profile.tsx
 * RÔLE : Création et édition du profil élève.
 * Collecte uniquement les informations nécessaires (minimisation données).
 * Champ nom : prénom uniquement — jamais nom de famille.
 */

 import React, { useState } from 'react';
 import type { StudentProfile, NeurodivergenceType, ReadingLanguage } from '../../shared/types';
 
 interface ProfilePageProps {
   existing?: StudentProfile;
   onSave: (data: Omit<StudentProfile, 'id' | 'createdAt' | 'updatedAt'>) => void;
   onCancel: () => void;
 }
 
 const NEURODIVERGENCE_OPTIONS: { value: NeurodivergenceType; label: string }[] = [
   { value: 'dyslexia',    label: 'Dyslexie' },
   { value: 'adhd',        label: 'TDAH' },
   { value: 'autism',      label: 'Trouble du spectre autistique' },
   { value: 'dyscalculia', label: 'Dyscalculie' },
   { value: 'unknown',     label: 'Non diagnostiqué / inconnu' },
 ];
 
 export const Profile: React.FC<ProfilePageProps> = ({ existing, onSave, onCancel }) => {
   const [name,    setName]    = useState(existing?.name ?? '');
   const [age,     setAge]     = useState(existing?.age ?? 8);
   const [lang,    setLang]    = useState<ReadingLanguage>(existing?.language ?? 'fr');
   const [types,   setTypes]   = useState<NeurodivergenceType[]>(existing?.neurodivergenceTypes ?? ['unknown']);
 
   const toggleType = (type: NeurodivergenceType) => {
     setTypes((prev) =>
       prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
     );
   };
 
   const handleSubmit = () => {
     if (!name.trim()) return;
     onSave({
       name:                    name.trim(),
       age,
       language:                lang,
       neurodivergenceTypes:    types.length > 0 ? types : ['unknown'],
       adaptationThreshold:     0.4,
       preferredFont:           'inherit',
     });
   };
 
  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #F0F9F7 0%, #FAFAF8 100%)',
      padding: '2rem 1rem',
      fontFamily: 'inherit',
    }}>
      <div style={{
        maxWidth: 520,
        margin: '0 auto',
        animation: 'slideUp 0.6s ease-out',
      }}>

        {/* Bouton retour */}
        <button
          onClick={onCancel}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: '#1D9E75',
            marginBottom: '1.5rem',
            fontSize: '0.95rem',
            fontWeight: 600,
            transition: 'all 0.2s',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform = 'translateX(-4px)';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform = 'translateX(0)';
          }}
        >
          ← Retour
        </button>

        {/* En-tête */}
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{
            fontSize: '2rem',
            fontWeight: 700,
            color: '#085041',
            margin: 0,
            marginBottom: '0.5rem',
          }}>
            {existing ? '✏️ Modifier le profil' : '➕ Nouveau profil'}
          </h1>
          <p style={{
            color: '#78716F',
            fontSize: '0.95rem',
            margin: 0,
            fontWeight: 400,
          }}>
            Crée un profil personnalisé pour une meilleure expérience
          </p>
        </div>

        {/* Card principale */}
        <div style={{
          background: '#FFFFFF',
          borderRadius: 16,
          border: '1px solid #E8E8E6',
          padding: '1.75rem',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.06)',
        }}>

          {/* Prénom */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{
              display: 'block',
              fontSize: '0.85rem',
              fontWeight: 600,
              marginBottom: '0.6rem',
              color: '#085041',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }}>
              Prénom
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex : Yasmine"
              style={{
                width: '100%',
                padding: '0.85rem 1rem',
                border: '2px solid #E8E8E6',
                borderRadius: 10,
                fontSize: '0.95rem',
                fontFamily: 'inherit',
                transition: 'all 0.2s',
                boxSizing: 'border-box',
              }}
              onFocus={(e) => {
                (e.currentTarget as HTMLInputElement).style.borderColor = '#1D9E75';
                (e.currentTarget as HTMLInputElement).style.boxShadow = '0 0 0 3px #E1F5EE';
              }}
              onBlur={(e) => {
                (e.currentTarget as HTMLInputElement).style.borderColor = '#E8E8E6';
                (e.currentTarget as HTMLInputElement).style.boxShadow = 'none';
              }}
            />
            <p style={{
              fontSize: '0.75rem',
              color: '#A8A29E',
              marginTop: '0.4rem',
              margin: '0.4rem 0 0 0',
              fontWeight: 400,
            }}>
              🔒 Prénom seulement — pas de nom de famille
            </p>
          </div>

          {/* Âge */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{
              display: 'block',
              fontSize: '0.85rem',
              fontWeight: 600,
              marginBottom: '0.6rem',
              color: '#085041',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }}>
              Âge
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <input
                type="range"
                min={5}
                max={18}
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                style={{
                  flex: 1,
                  accentColor: '#1D9E75',
                  height: 6,
                }}
              />
              <div style={{
                fontSize: '1.25rem',
                fontWeight: 700,
                color: '#1D9E75',
                minWidth: 50,
                textAlign: 'center',
              }}>
                {age} ans
              </div>
            </div>
          </div>

          {/* Langue principale */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{
              display: 'block',
              fontSize: '0.85rem',
              fontWeight: 600,
              marginBottom: '0.6rem',
              color: '#085041',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }}>
              Langue de lecture
            </label>
            <div style={{ display: 'flex', gap: 10, flexDirection: 'column' }}>
              {(['fr', 'ar', 'mixed'] as ReadingLanguage[]).map((l) => (
                <label
                  key={l}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    cursor: 'pointer',
                    padding: '0.65rem 1rem',
                    borderRadius: 10,
                    border: `2px solid ${lang === l ? '#1D9E75' : '#E8E8E6'}`,
                    background: lang === l ? '#E1F5EE' : 'transparent',
                    transition: 'all 0.2s',
                  }}
                >
                  <input
                    type="radio"
                    name="lang"
                    value={l}
                    checked={lang === l}
                    onChange={() => setLang(l)}
                    style={{
                      accentColor: '#1D9E75',
                      width: 18,
                      height: 18,
                    }}
                  />
                  <span style={{
                    fontSize: '0.95rem',
                    fontWeight: lang === l ? 600 : 500,
                    color: lang === l ? '#085041' : '#78716F',
                  }}>
                    {l === 'fr' ? '🇫🇷 Français' : l === 'ar' ? '🇸🇦 Arabe (عربي)' : '🌍 Bilingue (AR/FR)'}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Profil neurologique */}
          <div style={{ marginBottom: '2rem' }}>
            <label style={{
              display: 'block',
              fontSize: '0.85rem',
              fontWeight: 600,
              marginBottom: '0.6rem',
              color: '#085041',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }}>
              Profil de neurodivergenté (optionnel)
            </label>
            <p style={{
              fontSize: '0.85rem',
              color: '#A8A29E',
              marginBottom: '0.75rem',
              margin: '0 0 0.75rem 0',
            }}>
              Aide à personnaliser les adaptations
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {NEURODIVERGENCE_OPTIONS.map(({ value, label }) => (
                <label
                  key={value}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    cursor: 'pointer',
                    padding: '0.65rem 0.875rem',
                    borderRadius: 10,
                    border: `2px solid ${types.includes(value) ? '#1D9E75' : '#E8E8E6'}`,
                    background: types.includes(value) ? '#E1F5EE' : 'transparent',
                    transition: 'all 0.2s',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={types.includes(value)}
                    onChange={() => toggleType(value)}
                    style={{
                      accentColor: '#1D9E75',
                      width: 18,
                      height: 18,
                    }}
                  />
                  <span style={{
                    fontSize: '0.85rem',
                    fontWeight: types.includes(value) ? 600 : 500,
                    color: types.includes(value) ? '#085041' : '#78716F',
                  }}>
                    {label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Bouton principal */}
          <button
            onClick={handleSubmit}
            disabled={!name.trim()}
            style={{
              width: '100%',
              padding: '0.95rem 1.5rem',
              background: name.trim()
                ? 'linear-gradient(135deg, #1D9E75 0%, #0F8860 100%)'
                : '#D3D1C7',
              color: '#FFF',
              border: 'none',
              borderRadius: 12,
              fontWeight: 600,
              cursor: name.trim() ? 'pointer' : 'not-allowed',
              fontSize: '0.95rem',
              transition: 'all 0.3s',
              boxShadow: name.trim() ? '0 6px 16px rgba(29, 158, 117, 0.2)' : 'none',
              transform: 'translateY(0)',
            }}
            onMouseEnter={(e) => {
              if (name.trim()) {
                (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-2px)';
                (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 10px 24px rgba(29, 158, 117, 0.3)';
              }
            }}
            onMouseLeave={(e) => {
              if (name.trim()) {
                (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(0)';
                (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 6px 16px rgba(29, 158, 117, 0.2)';
              }
            }}
          >
            {existing ? '💾 Mettre à jour' : '✨ Créer le profil'}
          </button>
        </div>
      </div>
    </div>
  );
 };