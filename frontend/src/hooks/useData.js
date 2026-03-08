'use client';

import { useState, useEffect, useRef } from 'react';
import { api } from '@/lib/api';

export function useData(projectId) {
    const [kpis, setKpis] = useState([]);
    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const wsRef = useRef(null);

    const fetchData = async () => {
        if (!projectId) return;
        try {
            setLoading(true);
            const [kpiData, alertsData] = await Promise.all([
                api.getKPIs(projectId, 24),
                api.listAlerts(false),
            ]);
            setKpis(kpiData);
            setAlerts(alertsData);
            setError(null);
        } catch (err) {
            console.error('Error fetching data:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();

        // Setup WebSocket
        const token = api.getToken();
        if (token && projectId) {
            // Decode JWT to get org_id (simplified for client sid)
            try {
                const payload = JSON.parse(atob(token.split('.')[1]));
                const orgId = payload.org;

                const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
                const host = process.env.NEXT_PUBLIC_API_URL
                    ? process.env.NEXT_PUBLIC_API_URL.replace(/^https?:\/\//, '')
                    : 'localhost:8000';

                const wsUrl = `${protocol}//${host}/ws/${orgId}?token=${token}`;

                const ws = new WebSocket(wsUrl);
                wsRef.current = ws;

                ws.onmessage = (event) => {
                    const message = JSON.parse(event.data);
                    if (message.type === 'NEW_TRACE' && message.project_id === projectId) {
                        // Refresh KPIs when new data arrives
                        api.getKPIs(projectId, 24).then(setKpis).catch(console.error);
                    }
                };

                ws.onerror = (err) => console.error('WebSocket error:', err);
            } catch (e) {
                console.error('Failed to setup WebSocket:', e);
            }
        }

        return () => {
            if (wsRef.current) {
                wsRef.current.close();
            }
        };
    }, [projectId]);

    return { kpis, alerts, loading, error, refetch: fetchData };
}
