'use client';

import { useState, useEffect } from 'react';
import {
    Database, Upload, Clock, Tag, FileText,
    MoreVertical, Search, Plus, Archive
} from 'lucide-react';
import { api } from '@/lib/api';
import { useDatasets } from '@/hooks/useDatasets';

// Keep some mock data for visual structure when real data is empty
import { datasets as mockDatasets } from '@/lib/mockData';

export default function DatasetsPage() {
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

    const { datasets: realDatasets, loading, refetch } = useDatasets(activeProjectId);

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedDataset, setSelectedDataset] = useState(null);
    const [isCreating, setIsCreating] = useState(false);

    const handleCreateDataset = async () => {
        if (!activeProjectId) return alert('Select a project first');
        const name = prompt('Enter a name for the new dataset:');
        if (!name) return;

        setIsCreating(true);
        try {
            await api.createDataset(activeProjectId, name, 'Created via Web UI');
            await refetch();
        } catch (err) {
            alert(err.message || 'Failed to create dataset');
        } finally {
            setIsCreating(false);
        }
    };

    const displayDatasets = realDatasets.length > 0 ? realDatasets.map(d => ({
        id: d.id || d._id,
        name: d.name,
        version: d.version || '1.0',
        records: d.record_count || 0,
        format: 'JSONL',
        quality: 100, // Placeholder
        lastUpdated: new Date(d.updated_at || d.created_at).toLocaleDateString(),
        labels: ['custom']
    })) : mockDatasets;

    const filteredDatasets = displayDatasets.filter(d =>
        d.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div>
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                        <h1 style={{ margin: 0 }}>Dataset Management</h1>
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
                    <p>Centralized dataset store with versioning, annotation, and production feedback integration</p>
                </div>
                <button
                    onClick={handleCreateDataset}
                    disabled={isCreating}
                    style={{
                        display: 'flex', alignItems: 'center', gap: '8px',
                        padding: '10px 20px', background: 'var(--accent-primary)',
                        color: 'white', border: 'none', borderRadius: 'var(--radius-md)',
                        fontSize: '0.85rem', fontWeight: 600, cursor: isCreating ? 'wait' : 'pointer',
                        fontFamily: 'var(--font-sans)',
                        boxShadow: 'var(--shadow-glow)',
                        transition: 'all var(--transition-fast)',
                        opacity: isCreating ? 0.7 : 1
                    }}>
                    <Plus size={16} /> {isCreating ? 'Creating...' : 'New Dataset'}
                </button>
            </div>

            {loading && !realDatasets.length ? (
                <div style={{ padding: '2rem', textAlign: 'center' }} className="text-secondary">Loading datasets...</div>
            ) : (
                <>
                    {/* Search Bar */}
                    <div style={{
                        display: 'flex', gap: '12px', marginBottom: 'var(--space-xl)', alignItems: 'center'
                    }}>
                        <div style={{
                            flex: 1, display: 'flex', alignItems: 'center', gap: '10px',
                            padding: '10px 16px', background: 'var(--bg-card)',
                            border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-md)'
                        }}>
                            <Search size={16} style={{ color: 'var(--text-tertiary)' }} />
                            <input
                                type="text"
                                placeholder="Search datasets..."
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                style={{
                                    background: 'transparent', border: 'none', outline: 'none',
                                    color: 'var(--text-primary)', fontSize: '0.85rem', width: '100%',
                                    fontFamily: 'var(--font-sans)'
                                }}
                            />
                        </div>
                    </div>

                    {/* Upload Zone */}
                    <div className="upload-zone section-mb" style={{ marginBottom: 'var(--space-xl)' }} onClick={() => alert('Drag and drop uploads will use api.addRecords() in the future.')}>
                        <Upload size={32} style={{ color: 'var(--text-tertiary)', marginBottom: '12px' }} />
                        <div style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '4px' }}>
                            Drop files here to upload
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>
                            Supports CSV, JSONL • Max 100K records • Fields: input, expected_output, context
                        </div>
                    </div>

                    {realDatasets.length === 0 && (
                        <div style={{ padding: '1rem', background: 'var(--bg-card)', borderRadius: '8px', marginBottom: '1rem', border: '1px solid var(--border-primary)', color: 'var(--text-secondary)' }}>
                            No real datasets found for this project. Showing mock layout below.
                        </div>
                    )}

                    {/* Dataset Cards */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 'var(--space-md)' }}>
                        {filteredDatasets.map(ds => (
                            <div key={ds.id} className="card" style={{ cursor: 'pointer' }} onClick={() => setSelectedDataset(ds)}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                        <div style={{
                                            width: '40px', height: '40px', borderRadius: '10px',
                                            background: 'var(--accent-primary-glow)',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                                        }}>
                                            <Database size={18} style={{ color: 'var(--accent-primary)' }} />
                                        </div>
                                        <div>
                                            <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '2px' }}>{ds.name}</div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                                                v{ds.version} • {ds.format}
                                            </div>
                                        </div>
                                    </div>
                                    <MoreVertical size={16} style={{ color: 'var(--text-tertiary)' }} />
                                </div>

                                {/* Stats */}
                                <div style={{ display: 'flex', gap: '24px', marginBottom: '14px' }}>
                                    <div>
                                        <div style={{ fontSize: '0.65rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '2px' }}>Records</div>
                                        <div style={{ fontWeight: 700, fontSize: '1rem' }}>{ds.records.toLocaleString()}</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '0.65rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '2px' }}>Quality</div>
                                        <div style={{
                                            fontWeight: 700, fontSize: '1rem',
                                            color: ds.quality >= 90 ? 'var(--color-success)' : ds.quality >= 80 ? 'var(--color-warning)' : 'var(--color-danger)'
                                        }}>{ds.quality}%</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '0.65rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '2px' }}>Updated</div>
                                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{ds.lastUpdated}</div>
                                    </div>
                                </div>

                                {/* Quality Bar */}
                                <div className="progress-bar" style={{ marginBottom: '12px' }}>
                                    <div className="progress-bar-fill" style={{
                                        width: `${ds.quality}%`,
                                        background: ds.quality >= 90
                                            ? 'linear-gradient(90deg, var(--color-success), #34d399)'
                                            : 'linear-gradient(90deg, var(--color-warning), #fbbf24)'
                                    }} />
                                </div>

                                {/* Tags */}
                                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                    {ds.labels.map(label => (
                                        <span key={label} style={{
                                            display: 'inline-flex', alignItems: 'center', gap: '4px',
                                            padding: '3px 10px', borderRadius: 'var(--radius-full)',
                                            background: 'var(--bg-tertiary)', fontSize: '0.7rem',
                                            color: 'var(--text-secondary)', fontWeight: 500
                                        }}>
                                            <Tag size={10} /> {label}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Selected Dataset Detail Modal */}
                    {selectedDataset && (
                        <div style={{
                            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                            background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            zIndex: 200
                        }}
                            onClick={() => setSelectedDataset(null)}
                        >
                            <div style={{
                                background: 'var(--bg-secondary)', borderRadius: 'var(--radius-xl)',
                                padding: 'var(--space-xl)', maxWidth: '700px', width: '90%',
                                border: '1px solid var(--border-secondary)',
                                maxHeight: '80vh', overflow: 'auto'
                            }}
                                onClick={e => e.stopPropagation()}
                            >
                                <h2 style={{ marginBottom: '8px' }}>{selectedDataset.name}</h2>
                                <p style={{ color: 'var(--text-tertiary)', fontSize: '0.85rem', marginBottom: '20px' }}>
                                    Version {selectedDataset.version} • {selectedDataset.records.toLocaleString()} records • {selectedDataset.format}
                                </p>

                                {/* Sample Data Preview */}
                                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>
                                    Sample Records Preview (Mock)
                                </div>
                                <div style={{ overflowX: 'auto' }}>
                                    <table className="data-table">
                                        <thead>
                                            <tr>
                                                <th>#</th>
                                                <th>Input</th>
                                                <th>Expected Output</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {[1, 2, 3].map(i => (
                                                <tr key={i}>
                                                    <td>{i}</td>
                                                    <td style={{ maxWidth: '250px' }}>Sample input text {i} for {selectedDataset.labels[0]} evaluation...</td>
                                                    <td style={{ maxWidth: '250px' }}>Expected output text {i} with ground truth response...</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <button style={{
                                    marginTop: '20px', padding: '10px 24px',
                                    background: 'var(--bg-tertiary)', color: 'var(--text-secondary)',
                                    border: '1px solid var(--border-secondary)', borderRadius: 'var(--radius-md)',
                                    cursor: 'pointer', fontSize: '0.85rem', fontFamily: 'var(--font-sans)'
                                }}
                                    onClick={() => setSelectedDataset(null)}
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
