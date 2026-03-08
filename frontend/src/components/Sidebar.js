'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    LayoutDashboard, GitCompare, Activity, Shield,
    Database, BookOpen, DollarSign, Zap
} from 'lucide-react';

const navItems = [
    { href: '/', label: 'Command Center', icon: LayoutDashboard },
    { href: '/playground', label: 'Multi-API Playground', icon: Zap },
    { section: 'Evaluation' },
    { href: '/comparison', label: 'Model Comparison', icon: GitCompare },
    { href: '/monitoring', label: 'Production Monitoring', icon: Activity },
    { href: '/safety', label: 'Safety & Compliance', icon: Shield },
    { href: '/rag', label: 'RAG Evaluation', icon: BookOpen },
    { section: 'Management' },
    { href: '/datasets', label: 'Datasets', icon: Database },
    { href: '/cost', label: 'Cost & Latency', icon: DollarSign },
];

export default function Sidebar() {
    const pathname = usePathname();
    const [env, setEnv] = useState('production');

    return (
        <aside className="sidebar">
            <div className="sidebar-header">
                <div className="sidebar-logo">
                    <Zap />
                </div>
                <div>
                    <div className="sidebar-title">LLM Eval</div>
                    <div className="sidebar-subtitle">Intelligence Platform</div>
                </div>
            </div>

            <nav className="sidebar-nav">
                {navItems.map((item, i) => {
                    if (item.section) {
                        return <div key={i} className="nav-section-label">{item.section}</div>;
                    }
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`nav-item ${isActive ? 'active' : ''}`}
                        >
                            <Icon />
                            <span>{item.label}</span>
                        </Link>
                    );
                })}
            </nav>

            <div className="env-switcher">
                <div className="env-switcher-label">Environment</div>
                <div className="env-buttons">
                    {['development', 'staging', 'production'].map(e => (
                        <button
                            key={e}
                            className={`env-btn ${env === e ? 'active' : ''}`}
                            onClick={() => setEnv(e)}
                        >
                            {e.slice(0, 3).toUpperCase()}
                        </button>
                    ))}
                </div>
            </div>
        </aside>
    );
}
