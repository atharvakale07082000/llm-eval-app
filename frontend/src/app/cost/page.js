'use client';

import { useState, useEffect } from 'react';
import {
    BarChart, Bar, LineChart, Line, ScatterChart, Scatter,
    XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
    Legend, Cell, ZAxis
} from 'recharts';
import { DollarSign, TrendingUp, Clock, Target, Zap } from 'lucide-react';
import { api } from '@/lib/api';
import { useCost } from '@/hooks/useCost';

// Keep some mock data for charts not yet backed by API
import {
    costTrendMonthly, latencyPercentiles,
    costQualityFrontier, slaCompliance
} from '@/lib/mockData';

const formatTokens = (n) => {
    if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
    if (n >= 1e3) return `${(n / 1e3).toFixed(0)}K`;
    return n;
};

const CustomScatterTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        return (
            <div style={{
                background: '#111118', border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '10px', padding: '10px 14px', fontSize: '0.8rem', color: '#f0f0f5'
            }}>
                <div style={{ fontWeight: 700, marginBottom: '4px' }}>{data.model}</div>
                <div>Quality: <strong>{data.quality}%</strong></div>
                <div>Cost/1K tokens: <strong>${data.costPer1k}</strong></div>
            </div>
        );
    }
    return null;
};

const COLORS = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6', '#3b82f6'];

export default function CostPage() {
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

    const { costMetrics, loading } = useCost(activeProjectId);

    const totalCost = costMetrics?.total_cost || 0;
    const totalTokens = costMetrics?.total_tokens || 0;
    const p50 = costMetrics?.latency_p50 || 0;
    const modelUsage = costMetrics?.model_usage || {};

    const dynamicTokenUsageData = Object.entries(modelUsage).map(([model, metrics], i) => ({
        model,
        input: metrics.tokens || 0,
        output: 0, // Simplified since backend aggregates total
        cost: metrics.cost || 0,
        color: COLORS[i % COLORS.length]
    })).sort((a, b) => b.input - a.input);

    return (
        <div>
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                        <h1 style={{ margin: 0 }}>Cost & Latency Intelligence</h1>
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
                    <p>Operational metrics to optimize model selection, infrastructure spend, and SLA compliance</p>
                </div>
            </div>

            {/* KPIs */}
            <div className="kpi-grid">
                {[
                    { label: 'Spend (24h)', value: `$${totalCost.toFixed(4)}`, trend: 'Live', direction: 'up', icon: DollarSign },
                    { label: 'Tokens (24h)', value: formatTokens(totalTokens), trend: 'Live', direction: 'up', icon: Zap },
                    { label: 'Avg Latency (P50)', value: p50 ? `${(p50 / 1000).toFixed(2)}s` : '0ms', trend: 'Live', direction: 'up', icon: Clock },
                    { label: 'SLA Compliance', value: '96.8%', trend: '-0.2%', direction: 'down', icon: Target },
                ].map((kpi, i) => {
                    const Icon = kpi.icon;
                    return (
                        <div key={kpi.label} className={`kpi-card fade-in-up stagger-${i + 1}`}>
                            <div className="kpi-label">{kpi.label}</div>
                            <div className="kpi-value" style={{ fontSize: '1.5rem' }}>
                                {loading ? '...' : kpi.value}
                            </div>
                            <div className={`kpi-trend ${kpi.direction === 'up' ? 'up' : 'down'}`} style={{ fontSize: '0.75rem' }}>
                                {loading ? '...' : kpi.trend}
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="grid-2 section-mb" style={{ marginTop: 'var(--space-lg)' }}>
                {/* Token Usage by Model */}
                <div className="card">
                    <div className="card-header">
                        <div className="card-title">Token Usage by Model (24 Hours) {dynamicTokenUsageData.length === 0 && '(No Data)'}</div>
                    </div>
                    <ResponsiveContainer width="100%" height={300}>
                        {dynamicTokenUsageData.length > 0 ? (
                            <BarChart data={dynamicTokenUsageData} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                <XAxis type="number" tickFormatter={formatTokens} tick={{ fontSize: 11, fill: '#5a5a6e' }} />
                                <YAxis type="category" dataKey="model" width={120} tick={{ fontSize: 11, fill: '#8b8b9e' }} />
                                <Tooltip
                                    formatter={(val) => formatTokens(val)}
                                    contentStyle={{ background: '#111118', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#f0f0f5', fontSize: '0.8rem' }}
                                />
                                <Legend />
                                <Bar dataKey="input" name="Total Tokens" radius={[0, 4, 4, 0]}>
                                    {dynamicTokenUsageData.map((entry, i) => (
                                        <Cell key={i} fill={entry.color} />
                                    ))}
                                </Bar>
                            </BarChart>
                        ) : (
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)' }}>
                                No tokens used in the last 24h
                            </div>
                        )}
                    </ResponsiveContainer>
                </div>

                {/* Monthly Cost Trend */}
                <div className="card">
                    <div className="card-header">
                        <div className="card-title">Monthly Cost Trend & Forecast (Mock)</div>
                    </div>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={costTrendMonthly}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#5a5a6e' }} />
                            <YAxis tickFormatter={v => `$${v}`} tick={{ fontSize: 11, fill: '#5a5a6e' }} />
                            <Tooltip
                                formatter={v => `$${v}`}
                                contentStyle={{ background: '#111118', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#f0f0f5', fontSize: '0.8rem' }}
                            />
                            <Bar dataKey="cost" radius={[6, 6, 0, 0]}>
                                {costTrendMonthly.map((entry, i) => (
                                    <Cell
                                        key={i}
                                        fill={entry.month.includes('proj') ? '#6366f1' : '#8b5cf6'}
                                        fillOpacity={entry.month.includes('proj') ? 0.5 : 1}
                                        stroke={entry.month.includes('proj') ? '#6366f1' : 'none'}
                                        strokeWidth={entry.month.includes('proj') ? 2 : 0}
                                        strokeDasharray={entry.month.includes('proj') ? '5 3' : '0'}
                                    />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="grid-2 section-mb">
                {/* Latency Percentiles */}
                <div className="card">
                    <div className="card-header">
                        <div className="card-title">Latency Percentiles (Mock)</div>
                    </div>
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={latencyPercentiles}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#5a5a6e' }} interval={3} />
                            <YAxis tickFormatter={v => `${v}s`} tick={{ fontSize: 11, fill: '#5a5a6e' }} />
                            <Tooltip
                                formatter={v => `${v}s`}
                                contentStyle={{ background: '#111118', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#f0f0f5', fontSize: '0.8rem' }}
                            />
                            <Legend />
                            <Line type="monotone" dataKey="p50" name="P50" stroke="#10b981" strokeWidth={2} dot={false} />
                            <Line type="monotone" dataKey="p75" name="P75" stroke="#3b82f6" strokeWidth={2} dot={false} />
                            <Line type="monotone" dataKey="p95" name="P95" stroke="#f59e0b" strokeWidth={2} dot={false} />
                            <Line type="monotone" dataKey="p99" name="P99" stroke="#ef4444" strokeWidth={2} dot={false} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {/* Cost-Quality Frontier */}
                <div className="card">
                    <div className="card-header">
                        <div className="card-title">Cost-Quality Frontier (Mock)</div>
                    </div>
                    <ResponsiveContainer width="100%" height={300}>
                        <ScatterChart>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis type="number" dataKey="costPer1k" name="Cost/1K" tickFormatter={v => `$${v}`} tick={{ fontSize: 11, fill: '#5a5a6e' }} label={{ value: 'Cost per 1K Tokens ($)', position: 'insideBottom', offset: -5, style: { fontSize: '0.7rem', fill: '#5a5a6e' } }} />
                            <YAxis type="number" dataKey="quality" name="Quality" domain={[70, 100]} tick={{ fontSize: 11, fill: '#5a5a6e' }} label={{ value: 'Quality Score (%)', angle: -90, position: 'insideLeft', style: { fontSize: '0.7rem', fill: '#5a5a6e' } }} />
                            <ZAxis type="number" dataKey="size" range={[200, 600]} />
                            <Tooltip content={<CustomScatterTooltip />} />
                            <Scatter data={costQualityFrontier} fill="#6366f1">
                                {costQualityFrontier.map((entry, i) => (
                                    <Cell key={i} fill={['#6366f1', '#8b5cf6', '#ec4899', '#14b8a6', '#f59e0b', '#3b82f6', '#ef4444'][i % 7]} />
                                ))}
                            </Scatter>
                        </ScatterChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* SLA Compliance Table */}
            <div className="card">
                <div className="card-header">
                    <div className="card-title">SLA Compliance Tracker (Mock)</div>
                </div>
                <div style={{ overflowX: 'auto' }}>
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Endpoint</th>
                                <th>Target</th>
                                <th>Actual (P95)</th>
                                <th>Compliance</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {slaCompliance.map(row => (
                                <tr key={row.endpoint}>
                                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--accent-tertiary)' }}>{row.endpoint}</td>
                                    <td style={{ fontWeight: 600 }}>{row.target}</td>
                                    <td style={{ fontFamily: 'var(--font-mono)' }}>{row.actual}</td>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <div className="progress-bar" style={{ width: '80px' }}>
                                                <div className="progress-bar-fill" style={{
                                                    width: `${row.compliance}%`,
                                                    background: row.compliance >= 99 ? 'var(--color-success)' :
                                                        row.compliance >= 95 ? 'var(--color-warning)' : 'var(--color-danger)'
                                                }} />
                                            </div>
                                            <span style={{
                                                fontWeight: 700, fontSize: '0.85rem',
                                                color: row.compliance >= 99 ? 'var(--color-success)' :
                                                    row.compliance >= 95 ? 'var(--color-warning)' : 'var(--color-danger)'
                                            }}>{row.compliance}%</span>
                                        </div>
                                    </td>
                                    <td><span className={`badge ${row.status === 'pass' ? 'success' : row.status === 'warning' ? 'warning' : 'critical'}`}>{row.status === 'pass' ? 'Compliant' : row.status === 'warning' ? 'At Risk' : 'Breached'}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
