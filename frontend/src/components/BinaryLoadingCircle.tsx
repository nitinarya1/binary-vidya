'use client';

import React from 'react';
import styles from './BinaryLoadingCircle.module.css';

interface SimpleLoadingCircleProps {
  fullscreen?: boolean;
  size?: number;
  text?: string;
  showText?: boolean;
}

export default function BinaryLoadingCircle({
  fullscreen = false,
  size = 42,
  text = 'Loading...',
  showText = true,
}: SimpleLoadingCircleProps) {
  const spinnerStyle = size ? { width: `${size}px`, height: `${size}px` } : undefined;

  return (
    <div
      className={fullscreen ? styles.fullscreenOverlay : styles.inlineWrapper}
      aria-label="Loading"
      role="status"
    >
      <div className={styles.spinnerContainer}>
        <div className={styles.simpleSpinner} style={spinnerStyle} />
        {showText && <p className={styles.loadingText}>{text}</p>}
      </div>
    </div>
  );
}
