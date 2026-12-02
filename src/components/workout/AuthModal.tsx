import { useState } from 'react';
import { User as UserIcon, Sun, Moon, Monitor, LogOut, Settings } from 'lucide-react';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerBody,
} from '../ui/drawer';
import { Button } from '../ui/button';
import { Lozenge } from '../ui/badge';
import { Alert } from '../ui/alert';
import { Card } from '../ui/card';
import { UserProfile } from '../../types/workout';
import { useClerk } from '@clerk/react';

interface AuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserProfile | null;
  isFirebaseConfigured: boolean;
  onLogout: () => Promise<unknown>;
}

type ThemePref = 'system' | 'light' | 'dark';

function getInitialTheme(): ThemePref {
  try {
    const saved = localStorage.getItem('gym-log-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return 'system';
}

export function AuthModal({
  open,
  onOpenChange,
  user,
  isFirebaseConfigured,
  onLogout,
}: AuthModalProps) {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [themePref, setThemePref] = useState<ThemePref>(getInitialTheme);
  const { openUserProfile } = useClerk();

  const applyTheme = (pref: ThemePref) => {
    setThemePref(pref);
    try {
      if (pref === 'system') {
        localStorage.removeItem('gym-log-theme');
        const prefersDark = matchMedia('(prefers-color-scheme: dark)').matches;
        document.documentElement.classList.toggle('dark', prefersDark);
      } else {
        localStorage.setItem('gym-log-theme', pref);
        document.documentElement.classList.toggle('dark', pref === 'dark');
      }
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    setErrorMsg(null);
    setLoggingOut(true);
    try {
      await onLogout();
      onOpenChange(false);
    } catch {
      setErrorMsg('Impossibile completare la disconnessione. Riprova tra qualche istante.');
    } finally {
      setLoggingOut(false);
    }
  };

  const handleOpenProfile = () => {
    onOpenChange(false);
    openUserProfile();
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Account e impostazioni</DrawerTitle>
        </DrawerHeader>

        <DrawerBody className="space-y-5 pb-6">
          {/* User Status Card */}
          <Card className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground border border-border">
                  <UserIcon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-foreground truncate">
                    {user?.displayName || 'Atleta'}
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    {user?.email || 'Account attivo'}
                  </div>
                </div>
              </div>

              <Lozenge variant={isFirebaseConfigured ? 'success' : 'neutral'}>
                {isFirebaseConfigured ? 'Cloud attivo' : 'Solo locale'}
              </Lozenge>
            </div>
          </Card>

          {/* Theme Preference */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-muted-foreground">
              Aspetto interfaccia
            </span>
            <div className="grid grid-cols-3 gap-2">
              <Button
                type="button"
                variant="default"
                size="sm"
                aria-pressed={themePref === 'system'}
                onClick={() => applyTheme('system')}
              >
                <Monitor className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Sistema</span>
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                aria-pressed={themePref === 'light'}
                onClick={() => applyTheme('light')}
              >
                <Sun className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Chiaro</span>
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                aria-pressed={themePref === 'dark'}
                onClick={() => applyTheme('dark')}
              >
                <Moon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Scuro</span>
              </Button>
            </div>
          </div>

          {errorMsg && (
            <Alert variant="danger" title="Disconnessione non riuscita">
              {errorMsg}
            </Alert>
          )}

          {/* Action Buttons */}
          <div className="space-y-2 pt-2 border-t border-border">
            <Button
              variant="default"
              onClick={handleOpenProfile}
              className="w-full justify-center"
            >
              <Settings className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Gestisci profilo</span>
            </Button>

            <Button
              variant="danger"
              onClick={handleLogout}
              disabled={loggingOut}
              className="w-full justify-center"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>{loggingOut ? 'Disconnessione in corso...' : 'Esci dall’account'}</span>
            </Button>
          </div>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
