import { useState } from 'react';
import { SignIn, SignUp } from '@clerk/react';
import { dark } from '@clerk/themes';
import { Dumbbell } from 'lucide-react';
import { cn } from '../../lib/utils';

export function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');

  const clerkAppearance = {
    baseTheme: isDark ? dark : undefined,
    variables: {
      colorPrimary: isDark ? '#669df1' : '#1868db',
      colorBackground: isDark ? '#1f1f21' : '#ffffff',
      colorInputBackground: isDark ? '#1f1f21' : '#ffffff',
      colorInputText: isDark ? '#cecfd2' : '#292a2e',
      fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      borderRadius: '0.5rem',
    },
    elements: {
      rootBox: 'w-full',
      card: 'border border-border shadow-none bg-background w-full rounded-lg',
      formButtonPrimary: 'text-sm font-medium rounded-md',
      formFieldInput: 'text-sm rounded-md border-input',
      formFieldLabel: 'text-xs font-medium text-muted-foreground',
      footerActionLink: 'text-sm font-medium',
      headerTitle: 'text-lg font-semibold',
      headerSubtitle: 'text-sm text-muted-foreground',
      socialButtonsBlockButton: 'text-sm border-border rounded-md',
    },
  };

  return (
    <div className="min-h-[100dvh] max-w-md mx-auto flex flex-col justify-between px-4 py-8 bg-background text-foreground font-sans">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-primary">
          <Dumbbell className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          <span className="text-sm font-semibold text-foreground">Gym Log</span>
        </div>
        <h1 className="text-2xl leading-7 font-semibold text-foreground">
          Accedi al tuo diario di allenamento
        </h1>
        <p className="text-sm leading-5 text-muted-foreground">
          I tuoi allenamenti e le tue schede restano disponibili anche offline e si sincronizzano automaticamente quando sei connesso.
        </p>
      </header>

      <main className="my-auto py-6 space-y-4">
        <div role="tablist" aria-label="Modalità di accesso" className="flex gap-2 border-b border-border">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => setMode('login')}
            className={cn(
              'relative flex-1 py-2.5 text-sm font-medium rounded-md transition-colors duration-100 cursor-pointer',
              mode === 'login'
                ? 'text-selected-foreground'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            )}
          >
            Accedi
            {mode === 'login' && (
              <span aria-hidden="true" className="absolute inset-x-4 bottom-0 h-0.5 bg-primary" />
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            onClick={() => setMode('signup')}
            className={cn(
              'relative flex-1 py-2.5 text-sm font-medium rounded-md transition-colors duration-100 cursor-pointer',
              mode === 'signup'
                ? 'text-selected-foreground'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            )}
          >
            Registrati
            {mode === 'signup' && (
              <span aria-hidden="true" className="absolute inset-x-4 bottom-0 h-0.5 bg-primary" />
            )}
          </button>
        </div>

        <div className="flex justify-center w-full">
          {mode === 'login' ? (
            <SignIn routing="hash" appearance={clerkAppearance} />
          ) : (
            <SignUp routing="hash" appearance={clerkAppearance} />
          )}
        </div>
      </main>

      <footer className="text-center text-xs text-subtlest">
        Dati salvati localmente sul dispositivo e sincronizzati su cloud.
      </footer>
    </div>
  );
}
