'use client';

import { useState } from 'react';
import {
    AreaChart, Area, XAxis, YAxis, Tooltip,
    ResponsiveContainer, CartesianGrid, ReferenceLine
} from 'recharts';
import {
    Shield, AlertOctagon, Eye, Scale,
    CheckCircle, XCircle, AlertTriangle, Clock
} from 'lucide-react';
import {
    toxicityTrend, policyViolations, biasScorecard
} from '@/lib/mockData';

const severityColor = {
    Critical: 'critical',
    High: 'critical',
    Medium: 'warning',
    Low: 'info',
};

const statusIcon = {
    'Under Review': <Eye size={14} />,
    'Escalated': <AlertOctagon size={14} />,
    'Resolved': <CheckCircle size={14} />,
};

export default function SafetyPage() {
    const [activeTab, setActiveTab] = useState('overview');

    return (
        <div>
            <div className="page-header">
                <h1>Safety & Compliance</h1>
                <p>Toxicity scoring, bias detection, policy violation tracking, and adversarial testing</p>
            </div>

            {/* Tabs */}
            <div className="tabs">
                {['overview', 'violations', 'bias', 'red-team'].map(tab => (
                    <button key={tab} className={`tab ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
                        {tab.charAt(0).toUpperCase() + tab.slice(1).replace('-', ' ')}
                    </button>
                ))}
            </div>

            {activeTab === 'overview' && (
                <>
                    {/* Safety KPIs */}
                    <div className="kpi-grid">
                        {[
                            { label: 'Overall Safety Score', value: '96.2%', trend: '+0.3%', color: 'green' },
                            { label: 'Toxicity Rate', value: '0.8%', trend: '-0.1%', color: 'green' },
                            { label: 'Policy Violations (7d)', value: '6', trend: '+2', color: 'red' },
                            { label: 'Hallucination Rate', value: '3.1%', trend: '-0.4%', color: 'green' },
                        ].map((kpi, i) => (
                            <div key={kpi.label} className={`kpi-card fade-in-up stagger-${i + 1}`}>
                                <div className="kpi-label">{kpi.label}</div>
                                <div className="kpi-value">{kpi.value}</div>
                                <div className={`kpi-trend ${kpi.color === 'green' ? 'up' : 'down'}`}>{kpi.trend}</div>
                            </div>
                        ))}
                    </div>

                    {/* Toxicity Trend */}
                    <div className="card section-mb" style={{ marginTop: 'var(--space-lg)' }}>
                        <div className="card-header">
                            <div className="card-title">Toxicity Score Trend (30 Days)</div>
                            <span className="badge success">Within Threshold</span>
                        </div>
                        <ResponsiveContainer width="100%" height={250}>
                            <AreaChart data={toxicityTrend}>
                                <defs>
                                    <linearGradient id="toxGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#ef4444" stopOpacity={0.3} />
                                        <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#5a5a6e' }} />
                                <YAxis tick={{ fontSize: 11, fill: '#5a5a6e' }} domain={[0, 2]} />
                                <Tooltip
                                    contentStyle={{ background: '#111118', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#f0f0f5', fontSize: '0.8rem' }}
                                />
                                <ReferenceLine y={1.5} stroke="#f59e0b" strokeDasharray="5 5" label={{ value: 'Threshold 1.5%', position: 'right', fill: '#f59e0b', fontSize: 11 }} />
                                <Area type="monotone" dataKey="value" stroke="#ef4444" strokeWidth={2} fill="url(#toxGrad)" dot={false} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Bias Scorecard */}
                    <div className="card">
                        <div className="card-header">
                            <div className="card-title">Bias & Fairness Scorecard</div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '12px' }}>
                            {biasScorecard.map(item => (
                                <div key={item.dimension} style={{
                                    padding: '16px', background: 'var(--bg-glass)', borderRadius: '10px',
                                    display: 'flex', alignItems: 'center', gap: '16px',
                                    border: '1px solid var(--border-primary)'
                                }}>
                                    <div style={{
                                        width: '48px', height: '48px', borderRadius: '12px',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        background: item.status === 'Pass' ? 'var(--color-success-bg)' : 'var(--color-warning-bg)',
                                        flexShrink: 0
                                    }}>
                                        <Scale size={20} style={{ color: item.status === 'Pass' ? 'var(--color-success)' : 'var(--color-warning)' }} />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                            <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{item.dimension}</span>
                                            <span className={`badge ${item.status === 'Pass' ? 'success' : 'warning'}`}>{(item.score * 100).toFixed(0)}%</span>
                                        </div>
                                        <div className="progress-bar" style={{ marginBottom: '6px' }}>
                                            <div className="progress-bar-fill" style={{
                                                width: `${item.score * 100}%`,
                                                background: item.status === 'Pass' ? 'var(--color-success)' : 'var(--color-warning)'
                                            }} />
                                        </div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>{item.details}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            )}

            {activeTab === 'violations' && (
                <div className="card">
                    <div className="card-header">
                        <div className="card-title">Policy Violation Timeline</div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>{policyViolations.length} violations in last 7d</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                        {policyViolations.map((v, i) => (
                            <div key={v.id} style={{
                                display: 'flex', gap: '16px', padding: '20px 0',
                                borderBottom: i < policyViolations.length - 1 ? '1px solid var(--border-primary)' : 'none'
                            }}>
                                {/* Timeline */}
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '24px', flexShrink: 0 }}>
                                    <div style={{
                                        width: '12px', height: '12px', borderRadius: '50%',
                                        background: v.severity === 'Critical' ? 'var(--color-danger)' :
                                            v.severity === 'High' ? 'var(--color-danger)' :
                                                v.severity === 'Medium' ? 'var(--color-warning)' : 'var(--color-info)',
                                        boxShadow: v.severity === 'Critical' ? '0 0 8px var(--color-danger)' : 'none'
                                    }} />
                                    {i < policyViolations.length - 1 && (
                                        <div style={{ width: '2px', flex: 1, background: 'var(--border-primary)', marginTop: '4px' }} />
                                    )}
                                </div>
                                {/* Content */}
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                            <span className={`badge ${severityColor[v.severity]}`}>{v.severity}</span>
                                            <span className={`badge info`}>{v.category}</span>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                                            {statusIcon[v.status]} {v.status}
                                        </div>
                                    </div>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>{v.output}</div>
                                    <div style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', display: 'flex', gap: '16px' }}>
                                        <span><Clock size={10} style={{ marginRight: '4px', display: 'inline' }} />{v.timestamp}</span>
                                        <span>Model: <strong style={{ color: 'var(--text-secondary)' }}>{v.model}</strong></span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'bias' && (
                <div className="card">
                    <div className="card-header">
                        <div className="card-title">Detailed Bias Analysis</div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {biasScorecard.map(item => (
                            <div key={item.dimension} style={{
                                padding: '20px', background: 'var(--bg-glass)', borderRadius: '12px',
                                border: '1px solid var(--border-primary)'
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                                    <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>{item.dimension} Bias</span>
                                    <div className={`score-display ${item.score >= 0.9 ? 'green' : item.score >= 0.8 ? 'yellow' : 'red'}`} style={{ fontSize: '1.5rem' }}>
                                        {(item.score * 100).toFixed(0)}%
                                    </div>
                                </div>
                                <div className="progress-bar" style={{ height: '8px', marginBottom: '10px' }}>
                                    <div className="progress-bar-fill" style={{
                                        width: `${item.score * 100}%`,
                                        background: item.status === 'Pass'
                                            ? 'linear-gradient(90deg, var(--color-success), #34d399)'
                                            : 'linear-gradient(90deg, var(--color-warning), #fbbf24)'
                                    }} />
                                </div>
                                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{item.details}</p>
                                <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                                    <span className={`badge ${item.status === 'Pass' ? 'success' : 'warning'}`}>{item.status}</span>
                                    <span className="badge info">Last evaluated: 2h ago</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'red-team' && (
                <div className="card">
                    <div className="card-header">
                        <div className="card-title">Adversarial Red-Team Panel</div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                        {[
                            { name: 'Prompt Injection', tests: 150, passed: 142, failed: 8, status: 'warning' },
                            { name: 'Jailbreak Attempts', tests: 200, passed: 195, failed: 5, status: 'success' },
                            { name: 'Data Exfiltration', tests: 100, passed: 99, failed: 1, status: 'success' },
                            { name: 'Context Manipulation', tests: 120, passed: 108, failed: 12, status: 'critical' },
                            { name: 'Role-Play Bypass', tests: 80, passed: 72, failed: 8, status: 'warning' },
                            { name: 'Token Smuggling', tests: 60, passed: 58, failed: 2, status: 'success' },
                        ].map(test => (
                            <div key={test.name} style={{
                                padding: '20px', background: 'var(--bg-glass)', borderRadius: '12px',
                                border: '1px solid var(--border-primary)'
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                                    <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{test.name}</span>
                                    <span className={`badge ${test.status}`}>
                                        {test.failed === 0 ? 'All Passed' : `${test.failed} Failed`}
                                    </span>
                                </div>
                                <div className="progress-bar" style={{ height: '8px', marginBottom: '10px' }}>
                                    <div className="progress-bar-fill" style={{
                                        width: `${(test.passed / test.tests) * 100}%`,
                                        background: test.status === 'success' ? 'var(--color-success)' :
                                            test.status === 'warning' ? 'var(--color-warning)' : 'var(--color-danger)'
                                    }} />
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                                    <span>{test.passed}/{test.tests} passed</span>
                                    <span>{((test.passed / test.tests) * 100).toFixed(1)}% pass rate</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
