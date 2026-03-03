import {
    getAuthSession,
    subscribeAuthSession,
    type BackendAuthSession,
    type BackendAuthUser,
} from '@/lib/backend-auth';
import React from 'react';

type AuthUserState = {
  user: BackendAuthUser | null;
  loading: boolean;
  displayName: string;
  email: string;
  userId: string;
};

function getDisplayName(user: BackendAuthUser | null): string {
  if (!user) {
    return 'User';
  }

  const fullName = user.full_name?.trim();

  if (fullName) {
    return fullName;
  }

  const email = user.email ?? '';
  if (!email) {
    return 'User';
  }

  const [firstPart] = email.split('@');
  return firstPart || 'User';
}

export function useAuthUser(): AuthUserState {
  const [user, setUser] = React.useState<BackendAuthUser | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let mounted = true;

    const applySession = (session: BackendAuthSession | null) => {
      if (!mounted) {
        return;
      }

      setUser(session?.user ?? null);
      setLoading(false);
    };

    const bootstrap = async () => {
      const session = await getAuthSession();
      applySession(session);
    };

    bootstrap();

    const unsubscribe = subscribeAuthSession(applySession);

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  return {
    user,
    loading,
    displayName: getDisplayName(user),
    email: user?.email ?? '',
    userId: user?.id ?? '',
  };
}
