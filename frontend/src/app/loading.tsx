import React from 'react';
import BinaryLoadingCircle from '../components/BinaryLoadingCircle';

export default function Loading() {
  return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
      <BinaryLoadingCircle fullscreen={false} size={40} text="Loading..." />
    </div>
  );
}
