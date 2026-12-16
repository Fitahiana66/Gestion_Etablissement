import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from './AuthContext.jsx';

const EMPTY_META = {
  classes: [],
  formations: [],
  departments: [],
  staffRoles: [],
  academicYears: [],
  currentAcademicYear: '2026-2027',
};

const MetaContext = createContext(null);

export function MetaProvider({ children }) {
  const { user } = useAuth();
  const [meta, setMeta] = useState(EMPTY_META);
  const [loading, setLoading] = useState(false);

  const refreshMeta = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await api.get('/meta');
      setMeta({ ...EMPTY_META, ...data });
    } catch {
      /* les pages affichent leurs propres erreurs */
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) refreshMeta();
    else setMeta(EMPTY_META);
  }, [user, refreshMeta]);

  const value = useMemo(
    () => ({ meta, loading, refreshMeta }),
    [meta, loading, refreshMeta]
  );

  return <MetaContext.Provider value={value}>{children}</MetaContext.Provider>;
}

export function useMeta() {
  const ctx = useContext(MetaContext);
  if (!ctx) throw new Error('useMeta doit être utilisé dans MetaProvider.');
  return ctx;
}
