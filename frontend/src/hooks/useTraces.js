import { useState, useEffect } from 'react';
import { api } from '@/lib/api';

export function useTraces(projectId, filters = {}) {
    const [traces, setTraces] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let mounted = true;

        async function loadData() {
            if (!projectId) return;
            try {
                setLoading(true);
                setError(null);
                // default 50 for page size, but we are just calling listTraces
                const data = await api.listTraces(projectId, filters);

                if (mounted) {
                    setTraces(data || []);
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
    }, [projectId, filters.modelName, filters.hours, filters.page]);

    return { traces, loading, error };
}
