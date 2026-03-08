'use client';

import { useState, useEffect } from 'react';
import {
    LineChart, Line, XAxis, YAxis, Tooltip,
    ResponsiveContainer, CartesianGrid, ReferenceLine
} from 'recharts';
import { Filter, Radio } from 'lucide-react';
import { api } from '@/lib/api';
import { useData } from '@/hooks/useData';
import { useTraces } from '@/hooks/useTraces';

// Keep some mock data for charts not yet backed by API
import { driftData, segmentFilters } from '@/lib/mockData';

export default function MonitoringPage() {
    const [projects, setProjects] = useState([]);
    const [activeProjectId, setActiveProjectId] = useState(null);

    // Fetch projects on mount
    useEffect(() => {
        const fetchProjects = async () => {
            try {
                const projs = await api.listProjects();
                setProjects(projs);
                if (projs.length > 0) {
                    setActiveProjectId(projs[0].id);
                }
            } catch (err) {
                console.error('Failed to load projects:', err);
                if (err.message === 'Unauthorized') {
                    window.location.href = '/login';
                }
            }
        };
        fetchProjects();
    }, []);

    const [activeSegment, setActiveSegment] = useState('all');
    const [liveIndicator, setLiveIndicator] = useState(true);

    const { kpis, alerts, loading: kpisLoading } = useData(activeProjectId);
    const { traces, loading: tracesLoading } = useTraces(activeProjectId, { hours: 24, page: 1 });

    const getStatusForQuality = (quality) => {
        if (!quality) return 'info';
        if (quality >= 0.9) return 'pass';
        if (quality >= 0.7) return 'warning';
        return 'critical';
    };

    return (
        <div>
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                        <h1 style={{ margin: 0 }}>Production Monitoring</h1>
                        {projects.length > 0 && (
                            <select
                                value={activeProjectId || ''}
                                onChange={e => setActiveProjectId(e.target.value)}
                                className="badge outline"
                                style={{ background: 'transparent', cursor: 'pointer', outline: 'none' }}
                            >
                                {projects.map(p => <option key={p.id} value={p.id} style={{ background: '#111118' }}>{p.name}</option>)}
                            </select>
                        )}
                    </div>
                    <p>Continuous evaluation of live traffic with drift detection and alerting</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                        display: 'flex', alignItems: 'center', gap: '8px',
                        padding: '6px 14px', borderRadius: '20px',
                        background: liveIndicator ? 'var(--color-success-bg)' : 'var(--bg-glass)',
                        border: '1px solid',
                        borderColor: liveIndicator ? 'var(--color-success)' : 'var(--border-secondary)',
                        fontSize: '0.8rem', fontWeight: 600,
                        color: liveIndicator ? 'var(--color-success)' : 'var(--text-tertiary)',
                        cursor: 'pointer'
                    }}
                        onClick={() => setLiveIndicator(!liveIndicator)}
                    >
                        <Radio size={12} style={{ animation: liveIndicator ? 'pulse 1.5s ease-in-out infinite' : 'none' }} />
                        {liveIndicator ? 'LIVE' : 'PAUSED'}
                    </div>
                </div>
            </div>

            {/* Live KPIs */}
            <div className="kpi-grid" style={{ marginBottom: 'var(--space-xl)' }}>
                {kpisLoading && !kpis.length ? (
                    <div className="text-secondary">Loading KPIs...</div>
                ) : (
                    kpis.slice(0, 4).map((kpi, i) => (
                        <div key={kpi.label} className={`kpi-card fade-in-up stagger-${i + 1}`}>
                            <div className="kpi-label">{kpi.label}</div>
                            <div className="kpi-value">{kpi.value}{kpi.unit && <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-tertiary)', marginLeft: '2px' }}>{kpi.unit}</span>}</div>
                        </div>
                    ))
                )}
            </div>

            {/* Segment Filters */}
            <div className="card section-mb">
                <div className="card-header">
                    <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Filter size={14} /> Segment Filters
                    </div>
                </div>
                <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
                    <div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', marginBottom: '6px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Model Version</div>
                        <div style={{ display: 'flex', gap: '6px' }}>
                            {segmentFilters.modelVersions.map(v => (
                                <button key={v} className="model-chip" style={{ padding: '4px 12px', fontSize: '0.75rem' }}>{v}</button>
                            ))}
                        </div>
                    </div>
                    <div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', marginBottom: '6px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Prompt Template</div>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            {segmentFilters.promptTemplates.map(t => (
                                <button key={t} className="model-chip" style={{ padding: '4px 12px', fontSize: '0.75rem' }}>{t}</button>
                            ))}
                        </div>
                    </div>
                    <div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', marginBottom: '6px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>User Cohort</div>
                        <div style={{ display: 'flex', gap: '6px' }}>
                            {segmentFilters.userCohorts.map(c => (
                                <button key={c} className="model-chip" style={{ padding: '4px 12px', fontSize: '0.75rem' }}>{c}</button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* SPC Drift Detection Chart */}
            <div className="card section-mb">
                <div className="card-header">
                    <div className="card-title">Statistical Process Control — Quality Score Drift (Mock data)</div>
                    <span className="badge warning">2 Breaches Detected</span>
                </div>
                <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={driftData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#5a5a6e' }} />
                        <YAxis domain={[75, 100]} tick={{ fontSize: 11, fill: '#5a5a6e' }} />
                        <Tooltip
                            contentStyle={{
                                background: '#111118',
                                border: '1px solid rgba(255,255,255,0.1)',
                                borderRadius: '10px',
                                color: '#f0f0f5',
                                fontSize: '0.8rem'
                            }}
                        />
                        <ReferenceLine y={96} stroke="var(--color-warning)" strokeDasharray="5 5" label={{ value: 'UCL 96', position: 'right', fill: '#f59e0b', fontSize: 11 }} />
                        <ReferenceLine y={92} stroke="var(--color-info)" strokeDasharray="5 5" label={{ value: 'Baseline 92', position: 'right', fill: '#3b82f6', fontSize: 11 }} />
                        <ReferenceLine y={85} stroke="var(--color-danger)" strokeDasharray="5 5" label={{ value: 'LCL 85', position: 'right', fill: '#ef4444', fontSize: 11 }} />
                        <Line
                            type="monotone"
                            dataKey="value"
                            stroke="#6366f1"
                            strokeWidth={2}
                            dot={(props) => {
                                const { cx, cy, payload } = props;
                                if (payload.breach) {
                                    return <circle cx={cx} cy={cy} r={5} fill="#ef4444" stroke="#ef4444" strokeWidth={2} />;
                                }
                                return <circle cx={cx} cy={cy} r={3} fill="#6366f1" stroke="#6366f1" />;
                            }}
                            activeDot={{ r: 5 }}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>

            {/* Production Logs Table */}
            <div className="card">
                <div className="card-header">
                    <div className="card-title">Recent Production Requests</div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Last 50 requests</span>
                </div>
                <div style={{ overflowX: 'auto' }}>
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Request ID</th>
                                <th>Timestamp</th>
                                <th>Model</th>
                                <th>Quality (Score)</th>
                                <th>Latency</th>
                                <th>Total Tokens</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {tracesLoading && !traces.length ? (
                                <tr><td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }} className="text-secondary">Loading traces...</td></tr>
                            ) : traces.length === 0 ? (
                                <tr><td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }} className="text-secondary">No recent traces found. Send traffic using the SDK to see live data.</td></tr>
                            ) : (
                                traces.map(trace => {
                                    const quality = trace.quality_score || trace.scores?.mean || null;
                                    const status = getStatusForQuality(quality);

                                    return (
                                        <tr key={trace.id || trace._id}>
                                            <td><code style={{ color: 'var(--accent-tertiary)', fontSize: '0.8rem' }}>{(trace.id || trace._id).substring(0, 8)}</code></td>
                                            <td style={{ fontSize: '0.8rem' }}>{new Date(trace.created_at).toLocaleString()}</td>
                                            <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{trace.model_name}</td>
                                            <td>
                                                {quality !== null ? (
                                                    <span style={{
                                                        fontWeight: 700,
                                                        color: quality >= 0.9 ? 'var(--color-success)' : quality >= 0.7 ? 'var(--color-warning)' : 'var(--color-danger)'
                                                    }}>
                                                        {(quality * 100).toFixed(1)}%
                                                    </span>
                                                ) : <span className="text-secondary">-</span>}
                                            </td>
                                            <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{trace.latency_ms ? `${(trace.latency_ms / 1000).toFixed(2)}s` : '-'}</td>
                                            <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{trace.total_tokens || '-'}</td>
                                            <td><span className={`badge ${status === 'pass' ? 'success' : status === 'warning' ? 'warning' : 'critical'}`}>{status}</span></td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
