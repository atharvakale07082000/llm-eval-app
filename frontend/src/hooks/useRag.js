import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';

export function useRag(projectId) {
    const [ragData, setRagData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const loadData = useCallback(async () => {
        if (!projectId) return;
        try {
            setLoading(true);
            setError(null);
            // For now, we fetch all eval runs and assume some RAG data could be parsed from them.
            // In a full implementation, we'd have a specific RAG metrics endpoint.
            const data = await api.listEvalRuns(projectId);
            setRagData(data || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [projectId]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    return { ragData, loading, error, refetch: loadData };
}
