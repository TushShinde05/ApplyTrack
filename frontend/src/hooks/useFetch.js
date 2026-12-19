import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../utils/format';

/**
 * Runs an async loader on mount and whenever `deps` change.
 * Returns { data, loading, error, reload }. Ignores stale responses.
 */
export default function useFetch(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const counter = useRef(0);

  const run = useCallback(() => {
    const id = ++counter.current;
    setState((s) => ({ ...s, loading: true, error: '' }));
    loader()
      .then((data) => { if (id === counter.current) setState({ data, loading: false, error: '' }); })
      .catch((err) => { if (id === counter.current) setState({ data: null, loading: false, error: getErrorMessage(err) }); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => { run(); }, [run]);

  return { ...state, reload: run };
}
