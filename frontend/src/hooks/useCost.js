import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';

export function useCost(projectId) {
    const [costMetrics, setCostMetrics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const loadData = useCallback(async () => {
        if (!projectId) return;
        try {
            setLoading(true);
            setError(null);
            const data = await api.getCostMetrics(projectId);
            setCostMetrics(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [projectId]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    return { costMetrics, loading, error, refetch: loadData };
}
