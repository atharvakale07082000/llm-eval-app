import { useState, useEffect } from 'react';
import { api } from '@/lib/api';

export function useComparisons(projectId) {
    const [evalRuns, setEvalRuns] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let mounted = true;

        async function loadData() {
            if (!projectId) return;
            try {
                setLoading(true);
                setError(null);
                const runs = await api.listEvalRuns(projectId);

                if (mounted) {
                    setEvalRuns(runs);
                }
            } catch (err) {
                if (mounted) setError(err.message);
            } finally {
                if (mounted) setLoading(false);
            }
        }

        loadData();

        return () => {
            mounted = false;
        };
    }, [projectId]);

    return { evalRuns, loading, error };
}
