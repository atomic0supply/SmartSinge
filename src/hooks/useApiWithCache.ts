import { useState, useEffect } from 'react';

interface CacheItem<T> {
  data: T;
  timestamp: number;
}

export function useApiWithCache<T>(key: string, fetcher: () => Promise<T>, fallbackData: T, refreshIntervalMs: number = 300000) {
  const [data, setData] = useState<T>(() => {
    try {
      const cached = localStorage.getItem(key);
      if (cached) {
        const parsed: CacheItem<T> = JSON.parse(cached);
        return parsed.data;
      }
    } catch (e) {
      console.warn('Error reading cache:', e);
    }
    return fallbackData;
  });

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        const result = await fetcher();
        if (isMounted) {
          setData(result);
          localStorage.setItem(key, JSON.stringify({ data: result, timestamp: Date.now() }));
        }
      } catch (err) {
        console.error(`Error fetching ${key}, using cached/fallback data`, err);
      }
    };

    // Evaluate cache freshness
    const cached = localStorage.getItem(key);
    let shouldFetch = true;
    if (cached) {
      try {
        const parsed: CacheItem<T> = JSON.parse(cached);
        if (Date.now() - parsed.timestamp < refreshIntervalMs) {
          shouldFetch = false;
        }
      } catch (e) {
        // ignore JSON parse error
      }
    }

    if (shouldFetch) {
      loadData();
    }

    // Set polling interval
    const interval = setInterval(loadData, refreshIntervalMs);
    
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [key, fetcher, refreshIntervalMs]);

  return data;
}
