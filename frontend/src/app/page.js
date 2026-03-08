'use client';

import { useState, useEffect } from 'react';
import {
  LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid
} from 'recharts';
import {
  Activity, AlertTriangle, Brain, Clock,
  DollarSign, Gauge, TrendingUp, TrendingDown, Minus, Zap, Plus, Folder
} from 'lucide-react';
import { useData } from '@/hooks/useData';
import { api } from '@/lib/api';
// Keeping mock trend data for charts until we build the timeseries API endpoint
import {
  qualityTrendData, hallucinationTrendData,
  latencyTrendData, costTrendData, modelHealthData as mockModelHealth
} from '@/lib/mockData';

const iconMap = {
  'Quality Score': Brain,
  'Hallucination Rate': AlertTriangle,
  'Toxicity Flag Rate': AlertTriangle,
  'Avg Latency': Clock,
  'Avg Cost': DollarSign,
  'Requests': Zap,
  'Total Tokens': Activity,
};

const trendCharts = [
  { title: 'Quality Score Trend (Mock)', data: qualityTrendData, color: '#6366f1', unit: '%' },
  { title: 'Hallucination Rate (Mock)', data: hallucinationTrendData, color: '#ef4444', unit: '%' },
  { title: 'Avg Latency (Mock)', data: latencyTrendData, color: '#3b82f6', unit: 'ms' },
  { title: 'Avg Cost (Mock)', data: costTrendData, color: '#f59e0b', unit: '$' },
];

function getHealthClass(metric, value) {
  if (metric === 'quality') return value >= 90 ? 'excellent' : value >= 80 ? 'good' : value >= 70 ? 'moderate' : 'poor';
  if (metric === 'hallucination') return value <= 3 ? 'excellent' : value <= 5 ? 'good' : value <= 8 ? 'moderate' : 'poor';
  if (metric === 'toxicity') return value <= 0.5 ? 'excellent' : value <= 1 ? 'good' : value <= 2 ? 'moderate' : 'poor';
  if (metric === 'latency') return value <= 1 ? 'excellent' : value <= 1.5 ? 'good' : value <= 2 ? 'moderate' : 'poor';
  if (metric === 'cost') return value <= 0.01 ? 'excellent' : value <= 0.03 ? 'good' : value <= 0.04 ? 'moderate' : 'poor';
  return 'good';
}

export default function CommandCenter() {
  const [timeRange, setTimeRange] = useState('24h');
  const ranges = ['1h', '24h', '7d', '30d'];

  const [projects, setProjects] = useState([]);
  const [activeProjectId, setActiveProjectId] = useState(null);
  const [newProjectName, setNewProjectName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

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
      }
    };
    if (api.getToken()) {
      fetchProjects();
    } else {
      window.location.href = '/login';
    }
  }, []);

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!newProjectName) return;
    setIsCreating(true);
    try {
      const proj = await api.createProject(newProjectName);
      setProjects([proj, ...projects]);
      setActiveProjectId(proj.id);
      setNewProjectName('');
    } catch (err) {
      alert(err.message || 'Failed to create project');
    } finally {
      setIsCreating(false);
    }
  };

  const { kpis, alerts, loading, error } = useData(activeProjectId);

  if (projects.length === 0) {
    return (
      <div style={{ padding: '3rem', maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
        <div className="card glass" style={{ padding: '3rem' }}>
          <Folder size={48} className="accent-color" style={{ margin: '0 auto 1.5rem' }} />
          <h2 style={{ marginBottom: '1rem' }}>Welcome to LLM Eval Platform</h2>
          <p className="text-secondary" style={{ marginBottom: '2rem' }}>
            To get started, create your first project. Projects group your evaluation runs, datasets, and monitoring traces.
          </p>
          <form onSubmit={handleCreateProject} style={{ display: 'flex', gap: '1rem' }}>
            <input
              type="text"
              placeholder="Project Name (e.g., Customer Support Bot)"
              value={newProjectName}
              onChange={e => setNewProjectName(e.target.value)}
              style={{ flex: 1, padding: '0.75rem', borderRadius: '0.5rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}
              disabled={isCreating}
            />
            <button type="submit" className="btn-primary" disabled={isCreating}>
              {isCreating ? 'Creating...' : <><Plus size={18} /> Create Project</>}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
            <h1 style={{ margin: 0 }}>Command Center</h1>
            <select
              value={activeProjectId || ''}
              onChange={e => setActiveProjectId(e.target.value)}
              className="badge outline"
              style={{ background: 'transparent', cursor: 'pointer', outline: 'none' }}
            >
              {projects.map(p => <option key={p.id} value={p.id} style={{ background: '#111118' }}>{p.name}</option>)}
            </select>
          </div>
          <p>Real-time health overview of <strong>{projects.find(p => p.id === activeProjectId)?.name}</strong></p>
        </div>
        <div className="time-range-selector">
          {ranges.map(r => (
            <button key={r} className={`time-range-btn ${timeRange === r ? 'active' : ''}`} onClick={() => setTimeRange(r)}>{r}</button>
          ))}
        </div>
      </div>

      {loading && !kpis.length ? (
        <div style={{ textAlign: 'center', padding: '3rem' }} className="text-secondary">Loading real-time data...</div>
      ) : error ? (
        <div style={{ padding: '1rem', background: 'rgba(255,0,0,0.1)', color: '#ff5252', borderRadius: '0.5rem', marginBottom: '2rem' }}>
          Error: {error}
        </div>
      ) : (
        <>
          {/* KPI Cards (Real Data) */}
          <div className="kpi-grid">
            {kpis.map((kpi, i) => {
              const Icon = iconMap[kpi.label] || Gauge;
              return (
                <div key={kpi.label} className={`kpi-card fade-in-up stagger-${i + 1}`}>
                  <div className={`kpi-icon var(--accent-rgb)`}><Icon size={18} /></div>
                  <div className="kpi-label">{kpi.label}</div>
                  <div className="kpi-value">{kpi.value}{kpi.unit && <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-tertiary)', marginLeft: '2px' }}>{kpi.unit}</span>}</div>
                  <div className={`kpi-trend ${kpi.direction === 'up' ? 'up' : 'down'}`}>
                    {kpi.direction === 'up' ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                    {kpi.trend}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Trend Charts (Mock for now) */}
          <div className="grid-2 section-mb">
            {trendCharts.map(chart => (
              <div key={chart.title} className="card">
                <div className="card-header">
                  <div className="card-title">{chart.title}</div>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={chart.data}>
                    <defs>
                      <linearGradient id={`grad-${chart.color.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={chart.color} stopOpacity={0.3} />
                        <stop offset="100%" stopColor={chart.color} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#5a5a6e' }} stroke="rgba(255,255,255,0.1)" />
                    <YAxis tick={{ fontSize: 11, fill: '#5a5a6e' }} stroke="rgba(255,255,255,0.1)" />
                    <Tooltip
                      contentStyle={{
                        background: '#111118',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '10px',
                        color: '#f0f0f5',
                        fontSize: '0.8rem'
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke={chart.color}
                      strokeWidth={2}
                      fill={`url(#grad-${chart.color.slice(1)})`}
                      dot={false}
                      activeDot={{ r: 4, fill: chart.color }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ))}
          </div>

          {/* Alerts + Heatmap */}
          <div className="grid-2">
            {/* Alert Tray (Real Data) */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">Active Alerts</div>
                <span className="badge critical">{alerts.filter(a => a.severity === 'critical').length} Critical</span>
              </div>
              <div>
                {alerts.length === 0 ? (
                  <div style={{ padding: '2rem', textAlign: 'center' }} className="text-secondary">
                    No active alerts. Everything looking good.
                  </div>
                ) : (
                  alerts.map(alert => (
                    <div key={alert.id} className="alert-item">
                      <div className={`alert-dot ${alert.severity}`} />
                      <div>
                        <div className="alert-title">{alert.title}</div>
                        <div className="alert-meta">{alert.metric_name && `Metric: ${alert.metric_name} | `} {new Date(alert.created_at).toLocaleString()}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Model Health Heatmap (Mock - needs aggregated API endpoint) */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">Model Health Matrix (Mock Data)</div>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Model</th>
                      <th>Quality</th>
                      <th>Halluc</th>
                      <th>Toxicity</th>
                      <th>Latency</th>
                      <th>Cost</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mockModelHealth.map(m => (
                      <tr key={m.model}>
                        <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{m.model}</td>
                        <td><span className={`badge ${getHealthClass('quality', m.quality) === 'excellent' ? 'success' : getHealthClass('quality', m.quality) === 'good' ? 'success' : 'warning'}`}>{m.quality}%</span></td>
                        <td><span className={`badge ${getHealthClass('hallucination', m.hallucination) === 'excellent' ? 'success' : getHealthClass('hallucination', m.hallucination) === 'good' ? 'success' : 'warning'}`}>{m.hallucination}%</span></td>
                        <td><span className={`badge ${getHealthClass('toxicity', m.toxicity) === 'excellent' ? 'success' : 'warning'}`}>{m.toxicity}%</span></td>
                        <td>{m.latency}s</td>
                        <td>${m.cost}</td>
                        <td><span className={`badge ${m.status === 'Healthy' ? 'success' : m.status === 'Warning' ? 'warning' : 'info'}`}>{m.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
