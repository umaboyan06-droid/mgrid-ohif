import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

// A small wrapper around useContext.
// It gives a clearer error message if a developer uses auth state outside the provider.
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }

  return context;
}
