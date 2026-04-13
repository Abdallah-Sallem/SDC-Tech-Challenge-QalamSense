# Qalam Sense Baya — Project Guidelines

## Code Quality & Errors

- **Syntax errors**: Fix automatically and propose corrected version directly—don't just explain the error
- **Import cleanup**: Auto-correct unused imports and respect TypeScript strict mode
- **Linting**: Follow ESLint and Prettier configurations without asking
- **Code review**: Suggest optimizations, warn about duplication, and propose best practices proactively

## Architecture: Business Logic ≠ UI

**Critical rule**: Never mix business logic and React components in the same file.

### File Organization

| File Type | Purpose | Examples |
|-----------|---------|----------|
| **`.ts` (Logic)** | Pure business logic, no React imports | `LocalDB.ts`, `ProfileRepository.ts`, `Encryptor.ts`, `SessionRepository.ts` |
| **`.tsx` (UI)** | React components only | `TeacherView.tsx`, `ParentDashboard.tsx`, `AdaptiveReader.tsx` |

### Anti-pattern Example

❌ **WRONG**: Putting JSX in `LocalDB.ts`
```tsx
// LocalDB.ts — NEVER do this!
export class LocalDB {
  render() {
    return <div style={{ ... }}> ... </div>  // ❌ JSX in business logic
  }
}
```

✅ **RIGHT**: Separate concerns
```ts
// LocalDB.ts — pure TypeScript
export class LocalDB {
  async open(): Promise<void> { ... }
}
```

```tsx
// TeacherView.tsx — uses LocalDB
const db = new LocalDB(encryptor);
await db.open();
```

## React Patterns: Expensive Resources

### useEffect for Initialization

When a resource (DB, encryption, API client) is expensive or should initialize once, use `useEffect` with empty dependency array:

```tsx
const [db, setDb] = useState<LocalDB | null>(null);
const [dbReady, setDbReady] = useState(false);

useEffect(() => {
  let mounted = true;
  
  const initDb = async () => {
    try {
      const encryptor = new Encryptor();
      await encryptor.deriveKey(PASSWORD, SALT);
      const localDb = new LocalDB(encryptor);
      await localDb.open();
      if (!mounted) return;
      setDb(localDb);
      setDbReady(true);
    } catch (err) {
      console.error('Init error:', err);
    }
  };
  
  initDb();
  return () => { mounted = false; };  // Cleanup flag
}, []);  // Empty array = runs once
```

### Use State for Expensive Resources

- Never create a new instance inside render or event handlers
- Store in state and guard with `disabled` or `!dbReady` checks

```tsx
<button
  onClick={() => loadStudentDetail(s.id)}
  disabled={!dbReady}  // ← Prevent clicks before DB is ready
  style={{ opacity: dbReady ? 1 : 0.5 }}
>
  📊 Dashboard
</button>
```

## TypeScript Strict Mode

- Always use strict typing: no `any`, explicit return types on functions
- Use `Omit<>`, `Partial<>` for type transformations
- Import types explicitly: `import type { StudentProfile } from '../shared/types'`

Example:
```tsx
// ✅ Good
async create(data: Omit<StudentProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<StudentProfile> {
  ...
}

// ❌ Avoid
async create(data: any): any {
  ...
}
```

## Data Protection & Encryption

- All student/profile data flows through encrypted storage (`LocalDB`)
- Use `DataMinimizer` to strip PII before logging
- Never log raw user data or session tokens
- Respect FIXED_SALT consistency for deterministic decryption

## When to Propose Corrections

Before asking "should I do this?", propose the fix directly:

1. **Syntax error** → Show corrected code immediately
2. **Type violation** → Suggest typed version
3. **Best practice** → Implement optimization with explanation
4. **Duplication** → Extract helper with reasoning

Example prompt response:
> "Your `loadStudentDetail` function recreates the DB on every call. Here's the fix using `useEffect` for single initialization..."
> *[corrected code]*
> "This ensures the DB opens once and is reused."

## Project Structure Reference

See [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md) for detailed system design, [docs/API.md](../docs/API.md) for data models, and [docs/PRIVACY.md](../docs/PRIVACY.md) for security requirements.

Key modules:
- **`src/storage/`** — Data persistence (LocalDB, repositories)
- **`src/security/`** — Encryption, access control, audit
- **`src/core/`** — AI engine, eye-tracking, adaptation logic
- **`src/ui/`** — React components (pages, dashboard, components)
