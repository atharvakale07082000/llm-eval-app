'use client';

import { useEffect } from 'react';
import { AlertCircle, RotateCcw, Home } from 'lucide-react';
import Link from 'next/link';

export default function Error({ error, reset }) {
    useEffect(() => {
        console.error('App Error:', error);
    }, [error]);

    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '70vh',
            padding: '2rem',
            textAlign: 'center'
        }}>
            <div style={{
                width: '80px',
                height: '80px',
                background: 'rgba(239, 68, 68, 0.1)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '2rem'
            }}>
                <AlertCircle size={40} color="#ef4444" />
            </div>

            <h1 style={{ fontSize: '2rem', marginBottom: '1rem', color: 'var(--text-main)' }}>Something went wrong</h1>
            <p style={{
                maxWidth: '500px',
                color: 'var(--text-secondary)',
                marginBottom: '2.5rem',
                lineHeight: 1.6
            }}>
                An unexpected error occurred while processing your request. Our engineering team has been notified.
            </p>

            <div style={{ display: 'flex', gap: '1rem' }}>
                <button
                    onClick={() => reset()}
                    className="btn-primary"
                    style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                    <RotateCcw size={18} /> Try Again
                </button>
                <Link href="/" className="badge outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.5rem', height: 'auto' }}>
                    <Home size={18} /> Go Home
                </Link>
            </div>

            <div style={{
                marginTop: '3rem',
                padding: '1rem',
                background: 'rgba(255,255,255,0.03)',
                borderRadius: '0.5rem',
                fontSize: '0.75rem',
                fontFamily: 'var(--font-mono)',
                color: 'var(--text-tertiary)',
                maxWidth: '80vw',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
            }}>
                Error Code: {error.digest || 'UNKNOWN_RUNTIME_ERROR'}
            </div>
        </div>
    );
}
