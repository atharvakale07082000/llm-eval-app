import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';

export function useDatasets(projectId) {
    const [datasets, setDatasets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const loadData = useCallback(async () => {
        if (!projectId) return;
        try {
            setLoading(true);
            setError(null);
            const data = await api.listDatasets(projectId);
            setDatasets(data || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [projectId]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    return { datasets, loading, error, refetch: loadData };
}
