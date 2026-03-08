'use client';

import { useState, useEffect } from 'react';
import {
    RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
    ResponsiveContainer, Tooltip, Legend
} from 'recharts';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { api } from '@/lib/api';
import { useComparisons } from '@/hooks/useComparisons';

// Keep some mock data for the UI if no real data exists
import {
    models as mockModels, radarData as mockRadarData, comparisonMetrics as mockComparisonMetrics,
    winLossData, headToHeadSamples
} from '@/lib/mockData';

const COLORS = ['#6366f1', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6'];

export default function ComparisonPage() {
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

    const { evalRuns, loading, error } = useComparisons(activeProjectId);

    const [selectedModels, setSelectedModels] = useState([]);
    const [expandedSample, setExpandedSample] = useState(0);

    // Generate dynamic models from evalRuns
    const hasRealData = evalRuns && evalRuns.length > 0;

    // Map eval runs to 'models' structure
    let displayModels = [];
    let displayRadarData = [];
    let displayMetrics = [];

    if (hasRealData) {
        displayModels = evalRuns.map((r, i) => ({
            id: r.id || r._id,
            name: r.name || r.model_name,
            provider: r.dataset_id ? 'Custom Eval' : r.model_name,
            color: COLORS[i % COLORS.length]
        }));

        // Build radar data from results_summary
        const allMetrics = new Set();
        evalRuns.forEach(r => {
            if (r.results_summary) {
                Object.keys(r.results_summary).forEach(k => allMetrics.add(k));
            }
        });

        displayRadarData = Array.from(allMetrics).map(metric => {
            const dataPoint = { metric };
            evalRuns.forEach(r => {
                const val = r.results_summary?.[metric]?.mean || 0;
                // scale to 0-100 for radar if it's 0-1
                dataPoint[r.id || r._id] = val <= 1 ? val * 100 : val;
            });
            return dataPoint;
        });

        // Detailed Metrics
        displayMetrics = Array.from(allMetrics).map(metric => {
            const row = { metric };
            evalRuns.forEach(r => {
                const val = r.results_summary?.[metric]?.mean || 0;
                row[r.id || r._id] = val.toFixed(4);
            });
            return row;
        });
    } else {
        displayModels = mockModels;
        displayRadarData = mockRadarData;
        displayMetrics = mockComparisonMetrics;
    }

    // Auto-select first 3 models when data changes
    useEffect(() => {
        if (displayModels.length > 0 && selectedModels.length === 0) {
            setSelectedModels(displayModels.slice(0, 3).map(m => m.id));
        }
    }, [displayModels, selectedModels.length]);

    const toggleModel = (id) => {
        setSelectedModels(prev =>
            prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
        );
    };

    const activeModels = displayModels.filter(m => selectedModels.includes(m.id));

    return (
        <div>
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                        <h1 style={{ margin: 0 }}>Model Comparison Engine</h1>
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
                    <p>Side-by-side evaluation of models and prompt versions</p>
                </div>
            </div>

            {loading && !evalRuns.length ? (
                <div style={{ padding: '2rem', textAlign: 'center' }} className="text-secondary">Loading evaluation data...</div>
            ) : error ? (
                <div style={{ padding: '1rem', background: 'rgba(255,0,0,0.1)', color: '#ff5252', borderRadius: '0.5rem', marginBottom: '2rem' }}>
                    Error: {error}
                </div>
            ) : (
                <>
                    {/* Model Selector */}
                    <div className="card section-mb">
                        <div className="card-header">
                            <div className="card-title">Select Runs to Compare {!hasRealData && '(Mock Data)'}</div>
                            <span style={{ color: 'var(--text-tertiary)', fontSize: '0.8rem' }}>{selectedModels.length} selected</span>
                        </div>
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                            {displayModels.map(model => (
                                <button
                                    key={model.id}
                                    className={`model-chip ${selectedModels.includes(model.id) ? 'selected' : ''}`}
                                    onClick={() => toggleModel(model.id)}
                                >
                                    <span className="dot" style={{ background: model.color }} />
                                    {model.name}
                                    <span style={{ color: 'var(--text-tertiary)', fontSize: '0.7rem' }}>{model.provider}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Radar Chart + Win/Loss */}
                    <div className="grid-2 section-mb">
                        {/* Radar Chart */}
                        <div className="card">
                            <div className="card-header">
                                <div className="card-title">Multi-Dimensional Profile</div>
                            </div>
                            <ResponsiveContainer width="100%" height={350}>
                                <RadarChart data={displayRadarData}>
                                    <PolarGrid stroke="rgba(255,255,255,0.06)" />
                                    <PolarAngleAxis dataKey="metric" tick={{ fontSize: 12, fill: '#8b8b9e' }} />
                                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10, fill: '#5a5a6e' }} />
                                    {activeModels.map(model => (
                                        <Radar
                                            key={model.id}
                                            name={model.name}
                                            dataKey={model.id}
                                            stroke={model.color}
                                            fill={model.color}
                                            fillOpacity={0.1}
                                            strokeWidth={2}
                                        />
                                    ))}
                                    <Legend />
                                    <Tooltip
                                        contentStyle={{
                                            background: '#111118',
                                            border: '1px solid rgba(255,255,255,0.1)',
                                            borderRadius: '10px',
                                            color: '#f0f0f5',
                                            fontSize: '0.8rem'
                                        }}
                                    />
                                </RadarChart>
                            </ResponsiveContainer>
                        </div>

                        {/* Win/Loss/Tie */}
                        <div className="card">
                            <div className="card-header">
                                <div className="card-title">{hasRealData ? 'Sample Distribution' : 'Win / Loss / Tie Summary'}</div>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {hasRealData ? (
                                    activeModels.map(model => {
                                        const run = evalRuns.find(r => (r.id || r._id) === model.id);
                                        return (
                                            <div key={model.id} style={{ padding: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
                                                <div style={{ fontWeight: 600, color: model.color }}>{model.name}</div>
                                                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                                                    Status: {run?.status} | Samples: {run?.completed_samples || 0}
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : (
                                    winLossData.map(row => {
                                        const total = row.wins + row.losses + row.ties;
                                        return (
                                            <div key={row.matchup}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                                                    <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{row.matchup}</span>
                                                    <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>CI: {row.confidence}</span>
                                                </div>
                                                <div style={{ display: 'flex', height: '24px', borderRadius: '6px', overflow: 'hidden', gap: '2px' }}>
                                                    <div style={{ width: `${(row.wins / total) * 100}%`, background: 'var(--color-success)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 700, color: 'white', borderRadius: '4px 0 0 4px' }}>
                                                        W {row.wins}
                                                    </div>
                                                    <div style={{ width: `${(row.ties / total) * 100}%`, background: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 700, color: 'white' }}>
                                                        T {row.ties}
                                                    </div>
                                                    <div style={{ width: `${(row.losses / total) * 100}%`, background: 'var(--color-danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 700, color: 'white', borderRadius: '0 4px 4px 0' }}>
                                                        L {row.losses}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Metrics Table */}
                    <div className="card section-mb">
                        <div className="card-header">
                            <div className="card-title">Detailed Metrics Comparison</div>
                        </div>
                        <div style={{ overflowX: 'auto' }}>
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Metric</th>
                                        {activeModels.map(m => (
                                            <th key={m.id}>
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                                    <span className="dot" style={{ background: m.color, width: '8px', height: '8px', borderRadius: '50%', display: 'inline-block' }} />
                                                    {m.name}
                                                </span>
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {displayMetrics.map(row => {
                                        const values = activeModels.map(m => parseFloat(row[m.id]) || 0);
                                        const maxVal = Math.max(...values);
                                        const isLowerBetter = row.metric === 'Perplexity' || row.metric === 'Latency';
                                        const bestVal = isLowerBetter ? Math.min(...values) : maxVal;

                                        return (
                                            <tr key={row.metric}>
                                                <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{row.metric}</td>
                                                {activeModels.map(m => {
                                                    const val = parseFloat(row[m.id]) || 0;
                                                    const isBest = val === bestVal && activeModels.length > 1;
                                                    return (
                                                        <td key={m.id}>
                                                            <span style={{
                                                                fontWeight: isBest ? 700 : 400,
                                                                color: isBest ? 'var(--color-success)' : 'var(--text-secondary)',
                                                                fontFamily: 'var(--font-mono)',
                                                                fontSize: '0.85rem'
                                                            }}>
                                                                {row[m.id]}
                                                                {isBest && ' ★'}
                                                            </span>
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Head-to-Head Output Viewer - Keeping mock data for now since we don't fetch results yet */}
                    {!hasRealData && (
                        <div className="card">
                            <div className="card-header">
                                <div className="card-title">Head-to-Head Output Viewer (Mock)</div>
                            </div>
                            {headToHeadSamples.map((sample, i) => (
                                <div key={i} style={{ marginBottom: '16px' }}>
                                    <div
                                        style={{
                                            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                            padding: '12px 16px', background: 'var(--bg-glass)', borderRadius: '10px',
                                            cursor: 'pointer', marginBottom: expandedSample === i ? '12px' : '0'
                                        }}
                                        onClick={() => setExpandedSample(expandedSample === i ? -1 : i)}
                                    >
                                        <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                                            <span style={{ color: 'var(--accent-tertiary)', marginRight: '8px' }}>Prompt:</span>
                                            {sample.prompt}
                                        </span>
                                        {expandedSample === i ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                    </div>
                                    {expandedSample === i && (
                                        <div className="grid-2" style={{ gap: '12px' }}>
                                            {Object.entries(sample.responses).map(([modelId, response]) => {
                                                const model = mockModels.find(m => m.id === modelId);
                                                if (!model || !activeModels.find(m => m.id === modelId && !hasRealData)) return null;
                                                return (
                                                    <div key={modelId} style={{
                                                        padding: '16px', background: 'var(--bg-tertiary)',
                                                        borderRadius: '10px', border: '1px solid var(--border-primary)'
                                                    }}>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                                                            <span style={{ fontWeight: 700, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                <span className="dot" style={{ background: model?.color, width: '8px', height: '8px', borderRadius: '50%', display: 'inline-block' }} />
                                                                {model?.name}
                                                            </span>
                                                            <span className="badge success" style={{ fontSize: '0.7rem' }}>Score: {sample.scores[modelId]}</span>
                                                        </div>
                                                        <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>{response}</p>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
