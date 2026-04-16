import { useState, useEffect, FC } from 'react';
import { Login }           from './ui/pages/Login';
import { Home }            from './ui/pages/Home';
import { Reader }          from './ui/pages/Reader';
import { Profile }         from './ui/pages/Profile';
import { Settings }        from './ui/pages/Settings';
import { TeacherView }     from './ui/components/dashboard/TeacherView';
import { ParentDashboard } from './ui/components/dashboard/ParentDashboard';
import { authManager }     from './auth/AuthManager';
import type { StudentProfile, TeacherText, UserRole, ParentProfile } from './shared/types';

type Page =
  | 'login' | 'home' | 'text-select'
  | 'reader' | 'profile' | 'settings'
  | 'teacher' | 'parent-dashboard';

const STORAGE_TEXTS    = 'qs_teacher_texts';
const STORAGE_PROFILES = 'qs_student_profiles';
const STORAGE_STUDENTS = 'qs_created_students';

// ─── Helpers storage ─────────────────────────────────────────────────────────

function loadFromStorage<T>(key: string): T[] {
  try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : []; }
  catch { return []; }
}

function saveToStorage<T>(key: string, data: T[]): void {
  try { localStorage.setItem(key, JSON.stringify(data)); } catch { /**/ }
}

// ✅ Récupère les métadonnées (âge, langue) saisies par le prof pour un élève
function getStudentMeta(childId: string): { age: number; language: string } | null {
  try {
    const raw = localStorage.getItem(STORAGE_STUDENTS);
    if (!raw) return null;
    const list: { id: string; age: number; language: string }[] = JSON.parse(raw);
    return list.find(s => s.id === childId) ?? null;
  } catch { return null; }
}

// ─── App ──────────────────────────────────────────────────────────────────────

export const App: FC = () => {
  const [page,          setPage]         = useState<Page>('login');
  const [role,          setRole]         = useState<UserRole | null>(null);
  const [profiles,      setProfiles]     = useState<StudentProfile[]>(() => loadFromStorage(STORAGE_PROFILES));
  const [parent,        setParent]       = useState<ParentProfile | null>(null);
  const [activeProfile, setActive]       = useState<StudentProfile | null>(null);
  const [activeText,    setText]         = useState<TeacherText | null>(null);
  const [teacherTexts,  setTeacherTexts] = useState<TeacherText[]>(() => loadFromStorage(STORAGE_TEXTS));

  useEffect(() => { saveToStorage(STORAGE_TEXTS,    teacherTexts); }, [teacherTexts]);
  useEffect(() => { saveToStorage(STORAGE_PROFILES, profiles);     }, [profiles]);

  // ── Déconnexion ───────────────────────────────────────────────
  const handleLogout = () => {
    authManager.logout();
    setRole(null); setActive(null); setText(null); setParent(null);
    setPage('login');
  };

  // ── Connexion réussie ─────────────────────────────────────────
  const handleLoginSuccess = (userRole: UserRole, userId: string) => {
    setRole(userRole);

    if (userRole === 'teacher') {
      setPage('teacher');
      return;
    }

    if (userRole === 'parent') {
      setParent({
        id:          userId,
        name:        authManager.getCurrentName(),
        childrenIds: authManager.getAccount(userId)?.linkedIds ?? [],
        createdAt:   new Date(),
      });
      setPage('parent-dashboard');
      return;
    }

    if (userRole === 'student') {
      const existing = profiles.find(p => p.id === userId);
      if (existing) {
        setActive(existing);
      } else {
        // ✅ Récupérer âge + langue depuis les données du prof
        const meta = getStudentMeta(userId);
        const p: StudentProfile = {
          id:                   userId,
          name:                 authManager.getCurrentName(),
          age:                  meta?.age      ?? 10,
          language:             (meta?.language ?? 'fr') as any,
          neurodivergenceTypes: ['unknown'],
          adaptationThreshold:  0.6,
          preferredFont:        'inherit',
          createdAt:            new Date(),
          updatedAt:            new Date(),
        };
        setProfiles(prev => [...prev, p]);
        setActive(p);
      }
      setPage('text-select');
    }
  };

  // ── Assigner un texte à des élèves ────────────────────────────
  const handleAssignText = (textId: string, studentIds: string[]) => {
    setTeacherTexts(prev => prev.map(t =>
      t.id === textId ? { ...t, assignedStudentIds: studentIds } : t
    ));
  };

  const handleDeleteText = (textId: string) => {
    setTeacherTexts(prev => prev.filter(t => t.id !== textId));
    setText(prev => (prev?.id === textId ? null : prev));
  };

  // ── Parent lie un enfant par son ID ──────────────────────────
  const handleLinkChild = (childId: string) => {
    const account = authManager.getAccount(childId);
    if (!account) return;

    // ✅ Récupérer âge + langue depuis les données saisies par le prof
    const meta = getStudentMeta(childId);

    if (!profiles.find(p => p.id === childId)) {
      const childProfile: StudentProfile = {
        id:                   childId,
        name:                 account.displayName,
        age:                  meta?.age      ?? 10,       // ✅ âge réel
        language:             (meta?.language ?? 'fr') as any, // ✅ langue réelle
        neurodivergenceTypes: ['unknown'],
        adaptationThreshold:  0.6,
        preferredFont:        'inherit',
        parentId:             parent?.id,
        createdAt:            new Date(),
        updatedAt:            new Date(),
      };
      setProfiles(prev => [...prev, childProfile]);
    } else {
      // Profil existant — mettre à jour parentId + corriger âge/langue si nécessaire
      setProfiles(prev => prev.map(p =>
        p.id === childId
          ? {
              ...p,
              parentId: parent?.id,
              age:      meta?.age      ?? p.age,
              language: (meta?.language ?? p.language) as any,
            }
          : p
      ));
    }

    if (parent) {
      setParent({ ...parent, childrenIds: [...parent.childrenIds, childId] });
    }
  };

  // ── LOGIN ─────────────────────────────────────────────────────
  if (page === 'login') return <Login onSuccess={handleLoginSuccess} />;

  // ── ENSEIGNANT ────────────────────────────────────────────────
  if (page === 'teacher') return (
    <div>
      <TopBar name={authManager.getCurrentName()} role="teacher" onLogout={handleLogout} />
      <TeacherView
        texts={teacherTexts}
        onTextUploaded={(data) => {
          const full: TeacherText = {
            ...data,
            id:         crypto.randomUUID(),
            uploadedAt: new Date(),
          };
          setTeacherTexts(prev => [...prev, full]);
        }}
        onAssignText={handleAssignText}
        onDeleteText={handleDeleteText}
        onBack={() => setPage('home')}
      />
    </div>
  );

  // ── ÉLÈVE : sélection texte ───────────────────────────────────
  if (page === 'text-select' && activeProfile) {
    const myTexts = teacherTexts.filter(t =>
      (t.assignedStudentIds ?? []).includes(activeProfile.id)
    );
    return (
      <div style={{ fontFamily: 'inherit' }}>
        <TopBar name={authManager.getCurrentName()} role="student" onLogout={handleLogout} />
        <TextSelectScreen
          studentName={activeProfile.name}
          texts={myTexts}
          onSelectText={(t) => { setText(t); setPage('reader'); }}
        />
      </div>
    );
  }

  // ── LECTEUR ───────────────────────────────────────────────────
  // Retourne à 'text-select' pour l'élève (sans vider activeProfile!)
  if (page === 'reader' && activeProfile && activeText) return (
    <Reader
      profile={activeProfile}
      text={activeText}
      onExit={() => {
        // Correction : retour à l'accueil complet
        setText(null);
        setActive(null);
        setPage('home');
      }}
    />
  );

  // ── PARENT DASHBOARD ──────────────────────────────────────────
  if (page === 'parent-dashboard') return (
    <div style={{ fontFamily: 'inherit' }}>
      <TopBar name={authManager.getCurrentName()} role="parent" onLogout={handleLogout} />
      <ParentDashboard
        children={parent ? profiles.filter(p => p.parentId === parent.id) : []}
        onLinkChild={handleLinkChild}
        onDeleteData={() => alert('Suppression à implémenter')}
        onBack={() => setPage('home')}
      />
    </div>
  );

  // ── SETTINGS ──────────────────────────────────────────────────
  if (page === 'settings' && activeProfile) return (
    <div style={{ fontFamily: 'inherit' }}>
      <TopBar name={authManager.getCurrentName()} role={role ?? 'student'} onLogout={handleLogout} />
      <Settings
        profile={activeProfile}
        onUpdate={(u) => setActive(p => p ? { ...p, ...u } : p)}
        onRevokeConsent={() => setPage('home')}
        onBack={() => setPage('home')}
      />
    </div>
  );

  return <Login onSuccess={handleLoginSuccess} />;
};

// ── TextSelectScreen ──────────────────────────────────────────────────────────

const TextSelectScreen: FC<{
  studentName: string;
  texts:       TeacherText[];
  onSelectText:(t: TeacherText) => void;
}> = ({ studentName, texts, onSelectText }) => (
  <div style={{
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #F0F9F7 0%, #FAFAF8 100%)',
    padding: '2rem 1rem',
    fontFamily: 'inherit',
  }}>
    <div style={{
      maxWidth: 520,
      margin: '0 auto',
    }}>

      {/* En-tête */}
      <div style={{
        textAlign: 'center',
        marginBottom: '2.5rem',
        animation: 'slideUp 0.6s ease-out',
      }}>
        <div style={{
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
        }}>
          ق
        </div>
        <h1 style={{
          fontSize: '2rem',
          fontWeight: 700,
          color: '#085041',
          margin: 0,
          marginBottom: '0.75rem',
        }}>
          Bonjour, {studentName}! 👋
        </h1>
        <p style={{
          color: '#78716F',
          fontSize: '1rem',
          margin: 0,
          fontWeight: 400,
        }}>
          Quel texte veux-tu lire aujourd'hui ?
        </p>
      </div>

      {texts.length > 0 ? (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          marginBottom: '2rem',
        }}>
          {texts.map((t, idx) => (
            <button
              key={t.id}
              onClick={() => onSelectText(t)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1.25rem',
                padding: '1.25rem 1.5rem',
                border: '1px solid #E8E8E6',
                borderRadius: 16,
                background: '#FFFFFF',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                boxShadow: '0 2px 4px rgba(0, 0, 0, 0.04)',
                animation: `slideUp 0.5s ease-out ${idx * 0.1}s forwards`,
                opacity: 0,
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.borderColor = '#1D9E75';
                (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 12px 24px rgba(29, 158, 117, 0.15)';
                (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-3px)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.borderColor = '#E8E8E6';
                (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 2px 4px rgba(0, 0, 0, 0.04)';
                (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(0)';
              }}
            >
              {/* Icon */}
              <div style={{
                fontSize: 40,
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                📚
              </div>

              {/* Contenu */}
              <div style={{ flex: 1 }}>
                <div style={{
                  fontWeight: 700,
                  fontSize: '1.05rem',
                  color: '#085041',
                  marginBottom: '0.4rem',
                }}>
                  {t.title}
                </div>
                <div style={{
                  fontSize: '0.85rem',
                  color: '#A8A29E',
                  display: 'flex',
                  gap: '1rem',
                  flexWrap: 'wrap',
                  marginTop: '0.4rem',
                }}>
                  <span>
                    {t.language === 'ar' ? '🇸🇦 Arabe' : '🇫🇷 Français'}
                  </span>
                  {t.difficulty && <span>📊 {t.difficulty}</span>}
                  <span>🎂 {t.targetAge}+ ans</span>
                </div>
              </div>

              {/* Flèche */}
              <div style={{
                fontSize: '1.5rem',
                color: '#1D9E75',
                fontWeight: 700,
                transition: 'all 0.3s',
              }}>
                →
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div style={{
          textAlign: 'center',
          padding: '3rem 1.5rem',
          background: '#FFFFFF',
          borderRadius: 16,
          border: '1px solid #E8E8E6',
          animation: 'slideUp 0.6s ease-out',
        }}>
          <div style={{ fontSize: 48, marginBottom: '1rem' }}>📭</div>
          <div style={{
            fontWeight: 600,
            color: '#085041',
            marginBottom: '0.5rem',
            fontSize: '1.05rem',
          }}
          >
            Pas encore de texte disponible
          </div>
          <div style={{
            fontSize: '0.85rem',
            color: '#A8A29E',
            marginTop: '0.5rem',
          }}>
            Ton enseignant n'a pas encore assigné de texte.
          </div>
        </div>
      )}
    </div>
  </div>
);

// ── TopBar ────────────────────────────────────────────────────────────────────

const roleLabels: Record<UserRole, string> = {
  student: 'Élève',
  parent:  'Parent',
  teacher: 'Enseignant',
  admin:   'Administrateur',
};

const TopBar: FC<{ name: string; role: UserRole; onLogout: () => void }> = ({
  name, role, onLogout,
}) => (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0.875rem 1.5rem',
    background: 'linear-gradient(135deg, #FFFFFF 0%, #F9FFFE 100%)',
    borderBottom: '1px solid #E8E8E6',
    position: 'sticky',
    top: 0,
    zIndex: 100,
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
    backdropFilter: 'blur(4px)',
  }}>
    {/* Logo + Branding */}
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem',
    }}>
      <div style={{
        width: 36,
        height: 36,
        borderRadius: 10,
        background: 'linear-gradient(135deg, #1D9E75 0%, #0F8860 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 16,
        fontWeight: 700,
        color: '#FFFFFF',
        boxShadow: '0 2px 8px rgba(29, 158, 117, 0.2)',
      }}>
        ق
      </div>
      <div>
        <div style={{
          fontSize: '0.95rem',
          fontWeight: 700,
          color: '#085041',
          letterSpacing: '-0.3px',
        }}>
          Qalam-Sense
        </div>
        <div style={{
          fontSize: '0.65rem',
          color: '#78716F',
          fontWeight: 500,
        }}>
          Lecture adaptée
        </div>
      </div>
    </div>

    {/* User Info + Actions */}
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '1.25rem',
    }}>
      <div style={{
        textAlign: 'right',
        paddingRight: '0.75rem',
        borderRight: '1px solid #E8E8E6',
      }}>
        <div style={{
          fontSize: '0.9rem',
          fontWeight: 600,
          color: '#085041',
        }}>
          {name}
        </div>
        <div style={{
          fontSize: '0.75rem',
          color: '#A8A29E',
          marginTop: '0.125rem',
          fontWeight: 500,
        }}>
          {roleLabels[role]}
        </div>
      </div>

      {/* Bouton déconnexion */}
      <button
        onClick={onLogout}
        style={{
          padding: '0.5rem 1rem',
          border: 'none',
          borderRadius: 10,
          background: '#F8F7F4',
          cursor: 'pointer',
          fontSize: '0.85rem',
          color: '#78716F',
          fontWeight: 600,
          transition: 'all 0.2s',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLButtonElement).style.background = '#FCEBEB';
          (e.currentTarget as HTMLButtonElement).style.color = '#A32D2D';
          (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-1px)';
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLButtonElement).style.background = '#F8F7F4';
          (e.currentTarget as HTMLButtonElement).style.color = '#78716F';
          (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(0)';
        }}
      >
        🚪 Déconnexion
      </button>
    </div>
  </div>
);