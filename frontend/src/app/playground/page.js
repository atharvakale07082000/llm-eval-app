'use client';

import { useState } from 'react';
import {
    Zap, Send, Shield, Activity, Clock,
    ChevronRight, Database, Code, Key
} from 'lucide-react';
import { api } from '@/lib/api';

export default function Playground() {
    const [prompt, setPrompt] = useState('');
    const [reference, setReference] = useState('');
    const [apiKey, setApiKey] = useState('');
    const [provider, setProvider] = useState('openai');
    const [modelName, setModelName] = useState('gpt-4o');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);

    const modelOptions = {
        openai: ['gpt-4o', 'gpt-4-turbo', 'gpt-3.5-turbo'],
        anthropic: ['claude-3-5-sonnet-20240620', 'claude-3-opus-20240229'],
        google: ['gemini-1.5-pro', 'gemini-1.5-flash']
    };

    const handleTest = async () => {
        if (!prompt || !apiKey) {
            setError('Prompt and API Key are required.');
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const data = await api.testPlayground({
                prompt,
                modelName,
                provider,
                apiKey,
                reference: reference || null
            });
            setResult(data);
        } catch (err) {
            setError(err.message || 'Failed to test prompt');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fade-in-up">
            <div className="page-header">
                <h1>Multi-API Playground</h1>
                <p className="text-secondary">Test and evaluate prompts across different models in real-time.</p>
            </div>

            <div className="grid-2" style={{ gridTemplateColumns: '1fr 1fr', alignItems: 'start' }}>
                {/* Input Configuration */}
                <div className="card glass" style={{ padding: '2rem' }}>
                    <div className="section-mb">
                        <label className="kpi-label" style={{ marginBottom: '0.5rem', display: 'block' }}>Provider & Model</label>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <select
                                className="badge outline"
                                value={provider}
                                onChange={(e) => {
                                    setProvider(e.target.value);
                                    setModelName(modelOptions[e.target.value][0]);
                                }}
                                style={{ background: '#111118', flex: 1, padding: '0.5rem' }}
                            >
                                <option value="openai">OpenAI</option>
                                <option value="anthropic">Anthropic</option>
                                <option value="google">Google</option>
                            </select>
                            <select
                                className="badge outline"
                                value={modelName}
                                onChange={(e) => setModelName(e.target.value)}
                                style={{ background: '#111118', flex: 2, padding: '0.5rem' }}
                            >
                                {modelOptions[provider].map(m => <option key={m} value={m}>{m}</option>)}
                            </select>
                        </div>
                    </div>

                    <div className="section-mb">
                        <label className="kpi-label" style={{ marginBottom: '0.5rem', display: 'block' }}>
                            <Key size={14} style={{ marginRight: '4px' }} /> API Key (Temporary)
                        </label>
                        <input
                            type="password"
                            className="badge outline"
                            placeholder={`Enter your ${provider.toUpperCase()} API Key`}
                            value={apiKey}
                            onChange={(e) => setApiKey(e.target.value)}
                            style={{ width: '100%', background: 'rgba(255,255,255,0.05)', padding: '0.75rem', color: 'white' }}
                        />
                        <p className="text-tertiary" style={{ fontSize: '0.7rem', marginTop: '0.5rem' }}>
                            Your key is only used for this request and never stored.
                        </p>
                    </div>

                    <div className="section-mb">
                        <label className="kpi-label" style={{ marginBottom: '0.5rem', display: 'block' }}>Prompt</label>
                        <textarea
                            className="badge outline"
                            placeholder="What would you like to ask the model?"
                            rows={6}
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            style={{ width: '100%', background: 'rgba(255,255,255,0.05)', padding: '0.75rem', color: 'white', resize: 'vertical' }}
                        />
                    </div>

                    <div className="section-mb">
                        <label className="kpi-label" style={{ marginBottom: '0.5rem', display: 'block' }}>
                            Reference / Expected Output (Optional)
                        </label>
                        <textarea
                            className="badge outline"
                            placeholder="Ground truth to compare against..."
                            rows={3}
                            value={reference}
                            onChange={(e) => setReference(e.target.value)}
                            style={{ width: '100%', background: 'rgba(255,255,255,0.05)', padding: '0.75rem', color: 'white', borderStyle: 'dashed' }}
                        />
                    </div>

                    <button
                        className="btn-primary"
                        style={{ width: '100%', padding: '1rem', justifyContent: 'center' }}
                        onClick={handleTest}
                        disabled={loading}
                    >
                        {loading ? 'Executing...' : <><Send size={18} /> Run Model & Eval</>}
                    </button>

                    {error && (
                        <div className="badge critical" style={{ width: '100%', marginTop: '1rem', padding: '0.75rem', borderRadius: '0.5rem', border: 'none' }}>
                            {error}
                        </div>
                    )}
                </div>

                {/* Results Panel */}
                <div className="card" style={{ minHeight: '500px', display: 'flex', flexDirection: 'column' }}>
                    <div className="card-header">
                        <div className="card-title">Live Response & Evaluation</div>
                        {result && <span className="badge info">{modelName}</span>}
                    </div>

                    {!result && !loading && (
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: 0.3 }}>
                            <Zap size={48} />
                            <p style={{ marginTop: '1rem' }}>Run a test to see live evaluations here.</p>
                        </div>
                    )}

                    {loading && (
                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <div className="loading-spinner" />
                        </div>
                    )}

                    {result && (
                        <div style={{ padding: '1.5rem' }}>
                            {/* Scores Header */}
                            <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                                <div className="kpi-card" style={{ padding: '1rem', minWidth: '120px', flex: 1 }}>
                                    <div className="kpi-label">Latency</div>
                                    <div className="kpi-value" style={{ fontSize: '1.2rem' }}>{Math.round(result.latency_ms)}ms</div>
                                </div>
                                {Object.entries(result.scores).map(([name, score]) => (
                                    <div key={name} className="kpi-card" style={{ padding: '1rem', minWidth: '120px', flex: 1 }}>
                                        <div className="kpi-label">{name.replace('_', ' ').toUpperCase()}</div>
                                        <div className="kpi-value" style={{ fontSize: '1.2rem', color: score > 0.8 ? 'var(--success-color)' : 'var(--warning-color)' }}>
                                            {(score * 100).toFixed(1)}%
                                        </div>
                                    </div>
                                ))}
                                {result.cost_usd !== null && (
                                    <div className="kpi-card" style={{ padding: '1rem', minWidth: '120px', flex: 1 }}>
                                        <div className="kpi-label">Est. Cost</div>
                                        <div className="kpi-value" style={{ fontSize: '1.2rem' }}>${result.cost_usd.toFixed(4)}</div>
                                    </div>
                                )}
                            </div>

                            {/* Model Output */}
                            <div className="card-header" style={{ padding: '0 0 1rem 0' }}>
                                <div className="card-title" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Model Output</div>
                            </div>
                            <div className="glass" style={{ padding: '1rem', borderRadius: '0.5rem', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', fontSize: '0.95rem', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                                {result.model_output}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
