import { useState, FC } from 'react';
import { authManager }  from '../../auth/AuthManager';
import type { UserRole } from '../../shared/types';

type LoginMode = 'pin' | 'password';
type RegRole   = 'parent' | 'teacher';

interface LoginProps {
  onSuccess: (role: UserRole, userId: string) => void;
}

export const Login: FC<LoginProps> = ({ onSuccess }) => {
  const [mode,     setMode]    = useState<LoginMode>('password');
  const [regRole,  setRegRole] = useState<RegRole>('parent');
  const [isReg,    setIsReg]   = useState(false);

  const [email,     setEmail]     = useState('');
  const [password,  setPassword]  = useState('');
  const [name,      setName]      = useState('');
  const [studentId, setStudentId] = useState('');
  const [pin,       setPin]       = useState('');

  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);

  const reset = () => {
    setError(''); setEmail(''); setPassword('');
    setName(''); setStudentId(''); setPin('');
  };

  // ── Connexion ────────────────────────────────────────────────────
  const handleLogin = async () => {
    setLoading(true); setError('');
    try {
      const result = mode === 'pin'
        ? await authManager.loginWithPIN(studentId, pin)
        : await authManager.loginWithPassword(email, password);

      if (result.success) {
        onSuccess(authManager.getCurrentRole()!, authManager.getCurrentUserId()!);
      } else {
        setError(result.error ?? 'Erreur de connexion');
      }
    } catch { setError('Une erreur est survenue'); }
    finally  { setLoading(false); }
  };

  // ── Inscription (parent / enseignant seulement) ──────────────────
  const handleRegister = async () => {
    setLoading(true); setError('');
    try {
      if (regRole === 'teacher') {
        await authManager.createTeacherAccount(email, password, name);
      } else {
        await authManager.createParentAccount(email, password, name);
      }
      const result = await authManager.loginWithPassword(email, password);
      if (result.success) {
        onSuccess(authManager.getCurrentRole()!, authManager.getCurrentUserId()!);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur création compte');
    } finally { setLoading(false); }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #F0F9F7 0%, #FAFAF8 100%)',
      padding: '2rem 1.5rem',
      fontFamily: 'inherit',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <div style={{
        maxWidth: 420,
        width: '100%',
        animation: 'slideUp 0.6s ease-out',
      }}>

        {/* En-tête avec logo moderne */}
        <div style={{
          textAlign: 'center',
          marginBottom: '2.5rem',
        }}>
          {/* Logo avec gradient et ombre */}
          <div style={{
            width: 80,
            height: 80,
            borderRadius: 20,
            background: 'linear-gradient(135deg, #1D9E75 0%, #0F8860 100%)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 40,
            margin: '0 auto 1rem',
            boxShadow: '0 12px 28px rgba(29, 158, 117, 0.2)',
            animation: 'pulse 3s ease-in-out infinite',
          }}>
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
            {isReg ? '✍️ Créer un compte' : '👋 Bienvenue'}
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

          {/* Toggle connexion / inscription — masqué pour élève */}
          {mode === 'password' && (
            <div style={{
              display: 'flex',
              background: '#F8F7F4',
              borderRadius: 12,
              padding: 4,
              marginBottom: '1.5rem',
              gap: 2,
            }}>
              {[false, true].map((reg) => (
                <button
                  key={String(reg)}
                  onClick={() => { setIsReg(reg); reset(); }}
                  style={{
                    flex: 1,
                    padding: '0.6rem',
                    border: 'none',
                    borderRadius: 10,
                    background: isReg === reg ? '#FFFFFF' : 'transparent',
                    color: isReg === reg ? '#085041' : '#A8A29E',
                    fontWeight: isReg === reg ? 600 : 500,
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    transition: 'all 0.2s',
                    boxShadow: isReg === reg ? '0 2px 4px rgba(0,0,0,0.05)' : 'none',
                  }}
                >
                  {reg ? 'Créer' : 'Connexion'}
                </button>
              ))}
            </div>
          )}

          {/* Toggle PIN / mot de passe */}
          <div style={{ display: 'flex', gap: 10, marginBottom: '1.5rem' }}>
            <button
              onClick={() => { setMode('password'); setIsReg(false); reset(); }}
              style={{
                flex: 1,
                padding: '0.65rem',
                border: `2px solid ${mode === 'password' ? '#1D9E75' : '#E8E8E6'}`,
                borderRadius: 10,
                background: mode === 'password' ? '#E1F5EE' : 'transparent',
                color: mode === 'password' ? '#085041' : '#78716F',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: mode === 'password' ? 600 : 500,
                transition: 'all 0.2s',
              }}
            >
              🔑 Parent/Enseignant
            </button>
            <button
              onClick={() => { setMode('pin'); setIsReg(false); reset(); }}
              style={{
                flex: 1,
                padding: '0.65rem',
                border: `2px solid ${mode === 'pin' ? '#1D9E75' : '#E8E8E6'}`,
                borderRadius: 10,
                background: mode === 'pin' ? '#E1F5EE' : 'transparent',
                color: mode === 'pin' ? '#085041' : '#78716F',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: mode === 'pin' ? 600 : 500,
                transition: 'all 0.2s',
              }}
            >
              🎓 Élève (PIN)
            </button>
          </div>

          {/* ── Formulaire élève PIN (connexion uniquement) ──────────── */}
          {mode === 'pin' && (
            <div style={{ animation: 'slideUp 0.3s ease-out' }}>
              <div style={{
                padding: '0.75rem 1rem',
                background: '#E1F5EE',
                borderRadius: 10,
                marginBottom: '1.5rem',
                fontSize: '0.85rem',
                color: '#0F8860',
                lineHeight: 1.6,
                fontWeight: 500,
              }}>
                👋 Ton identifiant et PIN t'ont été donnés par ton enseignant ou parent.
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Identifiant élève</label>
                <input
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="Ton identifiant"
                  style={inputStyle}
                />
              </div>

              <div style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
                <label style={{ ...labelStyle, display: 'block', marginBottom: '0.875rem' }}>
                  Code PIN (4 chiffres)
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••"
                  style={{
                    width: 140,
                    padding: '1rem',
                    border: '2px solid #D3D1C7',
                    borderRadius: 12,
                    fontSize: '2rem',
                    textAlign: 'center',
                    letterSpacing: '0.8rem',
                    outline: 'none',
                    transition: 'all 0.2s',
                    fontWeight: 600,
                  }}
                  onFocus={(e) => {
                    (e.currentTarget as HTMLInputElement).style.borderColor = '#1D9E75';
                    (e.currentTarget as HTMLInputElement).style.boxShadow = '0 0 0 3px #E1F5EE';
                  }}
                  onBlur={(e) => {
                    (e.currentTarget as HTMLInputElement).style.borderColor = '#D3D1C7';
                    (e.currentTarget as HTMLInputElement).style.boxShadow = 'none';
                  }}
                />
              </div>
            </div>
          )}

          {/* ── Formulaire parent / enseignant ──────────────────────── */}
          {mode === 'password' && (
            <div style={{ animation: 'slideUp 0.3s ease-out' }}>
              {isReg && (
                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={labelStyle}>Je suis</label>
                  <div style={{ display: 'flex', gap: 10 }}>
                    {(['parent', 'teacher'] as RegRole[]).map((r) => (
                      <button
                        key={r}
                        onClick={() => setRegRole(r)}
                        style={{
                          flex: 1,
                          padding: '0.65rem',
                          border: `2px solid ${regRole === r ? '#1D9E75' : '#E8E8E6'}`,
                          borderRadius: 10,
                          background: regRole === r ? '#E1F5EE' : 'transparent',
                          color: regRole === r ? '#085041' : '#78716F',
                          cursor: 'pointer',
                          fontSize: '0.85rem',
                          fontWeight: regRole === r ? 600 : 500,
                          transition: 'all 0.2s',
                        }}
                      >
                        {r === 'parent' ? '👨‍👩‍👧 Parent' : '🏫 Enseignant'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {isReg && (
                <div style={{ marginBottom: '1rem' }}>
                  <label style={labelStyle}>Votre prénom</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex : Fatima"
                    style={inputStyle}
                  />
                </div>
              )}

              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="exemple@email.com"
                  style={inputStyle}
                />
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={labelStyle}>
                  {isReg ? 'Mot de passe (6 caractères min.)' : 'Mot de passe'}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={inputStyle}
                />
              </div>
            </div>
          )}

          {/* Erreur avec style moderne */}
          {error && (
            <div
              style={{
                padding: '0.875rem 1rem',
                background: '#FCEBEB',
                border: '1px solid #F09595',
                color: '#A32D2D',
                borderRadius: 10,
                fontSize: '0.85rem',
                marginBottom: '1.25rem',
                lineHeight: 1.5,
                fontWeight: 500,
                animation: 'slideUp 0.3s ease-out',
              }}
            >
              ⚠️ {error}
            </div>
          )}

          {/* Bouton principal avec gradient */}
          <button
            onClick={isReg ? handleRegister : handleLogin}
            disabled={loading}
            style={{
              width: '100%',
              padding: '0.875rem 1.5rem',
              background: loading
                ? '#B4B2A9'
                : 'linear-gradient(135deg, #1D9E75 0%, #0F8860 100%)',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: 12,
              fontWeight: 600,
              fontSize: '0.95rem',
              cursor: loading ? 'wait' : 'pointer',
              transition: 'all 0.3s',
              boxShadow: loading ? 'none' : '0 6px 16px rgba(29, 158, 117, 0.2)',
              transform: 'translateY(0)',
            }}
            onMouseEnter={(e) => {
              if (!loading) {
                (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-2px)';
                (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 10px 24px rgba(29, 158, 117, 0.3)';
              }
            }}
            onMouseLeave={(e) => {
              if (!loading) {
                (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(0)';
                (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 6px 16px rgba(29, 158, 117, 0.2)';
              }
            }}
          >
            {loading ? '⏳ Chargement…' : isReg ? '✨ Créer mon compte' : '🚀 Se connecter'}
          </button>

          <p style={{
            textAlign: 'center',
            fontSize: '0.75rem',
            color: '#A8A29E',
            marginTop: '1.25rem',
            lineHeight: 1.5,
          }}>
            Vos données sont stockées uniquement sur cet appareil.<br />
            Aucune information personnelle n'est envoyée sur internet.
          </p>
        </div>
      </div>
    </div>
  );
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.85rem',
  fontWeight: 500, color: '#444441', marginBottom: 4,
};
const inputStyle: React.CSSProperties = {
  width: '100%', padding: '0.6rem 0.75rem',
  border: '1px solid #D3D1C7', borderRadius: 8,
  fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box',
};