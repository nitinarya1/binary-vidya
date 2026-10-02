import React from 'react';

export default function Custom500() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'system-ui, sans-serif',
        textAlign: 'center',
        padding: '20px',
      }}
    >
      <div>
        <h1 style={{ fontSize: '32px', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>500</h1>
        <p style={{ fontSize: '15px', color: '#64748b' }}>An internal server error occurred. Please try again shortly.</p>
      </div>
    </div>
  );
}
