'use client';

import { Loader2, Rocket } from 'lucide-react';

export default function Loading() {
    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '60vh',
            width: '100%',
            gap: '1.5rem',
            animation: 'fadeIn 0.5s ease-out'
        }}>
            <div style={{
                width: '64px',
                height: '64px',
                background: 'rgba(var(--accent-rgb), 0.1)',
                borderRadius: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative'
            }}>
                <Rocket size={32} className="accent-color" />
                <div style={{
                    position: 'absolute',
                    inset: '-4px',
                    border: '2px solid var(--accent-color)',
                    borderRadius: '1.5rem',
                    borderTopColor: 'transparent',
                    borderLeftColor: 'transparent',
                    animation: 'spin 1s linear infinite'
                }} />
            </div>
            <div style={{ textAlign: 'center' }}>
                <h3 style={{ margin: '0 0 0.5rem 0', color: 'var(--text-main)' }}>Loading Intelligence...</h3>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Preparing your LLM performance data</p>
            </div>

            <style jsx>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
        </div>
    );
}
