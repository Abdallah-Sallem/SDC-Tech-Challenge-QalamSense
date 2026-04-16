/**
 * Settings.tsx
 * RÔLE : Page de paramètres utilisateur.
 * Permet à l'élève/parent de configurer manuellement les adaptations
 * et de gérer les consentements (droit au retrait RGPD).
 */

 import React, { useState } from 'react';
 import type { StudentProfile } from '../../shared/types';
 
 interface SettingsProps {
   profile: StudentProfile;
   onUpdate: (updates: Partial<StudentProfile>) => void;
   onRevokeConsent: () => void;
   onBack: () => void;
 }
 
 export const Settings: React.FC<SettingsProps> = ({
   profile, onUpdate, onRevokeConsent, onBack,
 }) => {
   const [threshold, setThreshold]  = useState(profile.adaptationThreshold);
   const [font,      setFont]       = useState(profile.preferredFont);
   const [saved,     setSaved]      = useState(false);
 
   const handleSave = () => {
     onUpdate({ adaptationThreshold: threshold, preferredFont: font });
     setSaved(true);
     setTimeout(() => setSaved(false), 2000);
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
           onClick={onBack}
           style={{
             marginBottom: '1.5rem',
             background: 'none',
             border: 'none',
             cursor: 'pointer',
             color: '#1D9E75',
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
             ⚙️ Paramètres
           </h1>
           <p style={{
             color: '#78716F',
             fontSize: '0.95rem',
             margin: 0,
             fontWeight: 400,
           }}>
             Personnalise ton expérience de lecture — {profile.name}
           </p>
         </div>

         {/* Card principale */}
         <div style={{
           background: '#FFFFFF',
           borderRadius: 16,
           border: '1px solid #E8E8E6',
           padding: '1.75rem',
           boxShadow: '0 4px 12px rgba(0, 0, 0, 0.06)',
           marginBottom: '1.5rem',
         }}>

           {/* Sensibilité d'adaptation */}
           <div style={{ marginBottom: '1.75rem' }}>
             <label style={{
               display: 'block',
               fontWeight: 600,
               fontSize: '0.85rem',
               marginBottom: '0.75rem',
               color: '#085041',
               textTransform: 'uppercase',
               letterSpacing: '0.5px',
             }}>
               📊 Sensibilité d'adaptation
             </label>
             <p style={{
               fontSize: '0.85rem',
               color: '#A8A29E',
               marginBottom: '1rem',
               lineHeight: 1.5,
               margin: '0 0 1rem 0',
             }}>
               Plus basse = adaptations plus fréquentes
             </p>
             <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
               <input
                 type="range"
                 min={0.1}
                 max={0.9}
                 step={0.05}
                 value={threshold}
                 onChange={(e) => setThreshold(Number(e.target.value))}
                 style={{
                   flex: 1,
                   accentColor: '#1D9E75',
                   height: 6,
                 }}
               />
               <div style={{
                 minWidth: 50,
                 textAlign: 'center',
                 fontSize: '1.25rem',
                 fontWeight: 700,
                 color: '#1D9E75',
               }}>
                 {Math.round(threshold * 100)}%
               </div>
             </div>
           </div>

           {/* Police préférée */}
           <div style={{ marginBottom: '1.75rem' }}>
             <label style={{
               display: 'block',
               fontWeight: 600,
               fontSize: '0.85rem',
               marginBottom: '0.75rem',
               color: '#085041',
               textTransform: 'uppercase',
               letterSpacing: '0.5px',
             }}>
               🔤 Police préférée
             </label>
             <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
               {(['inherit', 'AtkinsonHyperlegible', 'OpenDyslexic'] as const).map((f) => (
                 <label
                   key={f}
                   style={{
                     display: 'flex',
                     alignItems: 'center',
                     gap: '0.75rem',
                     cursor: 'pointer',
                     padding: '0.65rem 1rem',
                     borderRadius: 10,
                     border: `2px solid ${font === f ? '#1D9E75' : '#E8E8E6'}`,
                     background: font === f ? '#E1F5EE' : 'transparent',
                     transition: 'all 0.2s',
                   }}
                 >
                   <input
                     type="radio"
                     name="font"
                     value={f}
                     checked={font === f}
                     onChange={() => setFont(f)}
                     style={{
                       accentColor: '#1D9E75',
                       width: 18,
                       height: 18,
                     }}
                   />
                   <span style={{
                     fontSize: '0.95rem',
                     fontFamily: f === 'inherit' ? 'inherit' : f,
                     fontWeight: font === f ? 600 : 500,
                     color: font === f ? '#085041' : '#78716F',
                   }}>
                     {f === 'inherit' ? '🔤 Police système' : f}
                   </span>
                 </label>
               ))}
             </div>
           </div>

           {/* Bouton sauvegarder */}
           <button
             onClick={handleSave}
             style={{
               width: '100%',
               padding: '0.95rem 1.5rem',
               background: 'linear-gradient(135deg, #1D9E75 0%, #0F8860 100%)',
               color: '#FFF',
               border: 'none',
               borderRadius: 12,
               fontWeight: 600,
               cursor: 'pointer',
               fontSize: '0.95rem',
               transition: 'all 0.3s',
               boxShadow: '0 6px 16px rgba(29, 158, 117, 0.2)',
               transform: 'translateY(0)',
             }}
             onMouseEnter={(e) => {
               (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-2px)';
               (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 10px 24px rgba(29, 158, 117, 0.3)';
             }}
             onMouseLeave={(e) => {
               (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(0)';
               (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 6px 16px rgba(29, 158, 117, 0.2)';
             }}
           >
             {saved ? '✅ Sauvegardé' : '💾 Sauvegarder'}
           </button>
         </div>

         {/* Zone RGPD */}
         <div style={{
           background: '#FFFFFF',
           borderRadius: 16,
           border: '1px solid #E8E8E6',
           padding: '1.75rem',
           boxShadow: '0 4px 12px rgba(0, 0, 0, 0.06)',
         }}>
           <h2 style={{
             fontSize: '0.95rem',
             fontWeight: 700,
             marginBottom: '1rem',
             color: '#085041',
             margin: 0,
             display: 'flex',
             alignItems: 'center',
             gap: '0.6rem',
           }}>
             🔒 Confidentialité & Droits RGPD
           </h2>
           <p style={{
             fontSize: '0.85rem',
             color: '#A8A29E',
             marginBottom: '1.25rem',
             lineHeight: 1.5,
             margin: '0 0 1.25rem 0',
           }}>
             Tu peux retirer ton consentement à tout moment. Cela supprimera tes données après 30 jours.
           </p>
           <button
             onClick={onRevokeConsent}
             style={{
               width: '100%',
               padding: '0.85rem 1rem',
               border: '2px solid #F09595',
               borderRadius: 12,
               background: 'transparent',
               cursor: 'pointer',
               fontSize: '0.9rem',
               color: '#C75555',
               fontWeight: 600,
               transition: 'all 0.2s',
             }}
             onMouseEnter={(e) => {
               (e.currentTarget as HTMLButtonElement).style.background = '#FCEBEB';
               (e.currentTarget as HTMLButtonElement).style.borderColor = '#F09595';
             }}
             onMouseLeave={(e) => {
               (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
               (e.currentTarget as HTMLButtonElement).style.borderColor = '#F09595';
             }}
           >
             ⚠️ Retirer mon consentement
           </button>
         </div>
       </div>
     </div>
   );
 };