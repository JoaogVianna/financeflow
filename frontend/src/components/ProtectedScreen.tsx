import { Redirect } from 'expo-router';
import { type ReactNode } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Busy, Screen } from './ui';

export function ProtectedScreen({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth();
  if (!ready) return <Screen><Busy /></Screen>;
  if (!user) return <Redirect href="/login" />;
  return <>{children}</>;
}
