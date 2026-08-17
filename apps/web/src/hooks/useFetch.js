import { useState, useEffect, useRef, useCallback } from 'react';

// useFetch is a reusable hook that handles the common lifecycle of an async call:
// loading, success, and error. It also ignores stale results if the component unmounts.
//
// fetchFunction is a function that returns a Promise. dependencies are passed to useEffect
// so the call re-runs when any dependency changes. refetch re-runs the same function and
// updates the same state, which is useful after a mutation (e.g. booking an appointment).
function useFetch(fetchFunction, dependencies = []) {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // useRef persists across renders without causing re-renders when changed.
  const isMounted = useRef(false);

  // useCallback memoizes execute so its identity is stable. It closes over the latest
  // fetchFunction because we read it from a ref, not from the dependencies array.
  const fetchRef = useRef(fetchFunction);
  fetchRef.current = fetchFunction;

  const execute = useCallback(async () => {
    isMounted.current = true;
    setIsLoading(true);
    setError(null);

    try {
      const result = await fetchRef.current();
      if (isMounted.current) {
        setData(result);
        setIsLoading(false);
      }
      return result;
    } catch (err) {
      if (isMounted.current) {
        setError(err.message || 'Something went wrong');
        setIsLoading(false);
      }
      throw err;
    }
  }, []);

  useEffect(() => {
    execute();

    // Cleanup function: mark the component as unmounted so we don't call setState on a ghost.
    return () => {
      isMounted.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies);

  return { data, isLoading, error, refetch: execute };
}

export default useFetch;
