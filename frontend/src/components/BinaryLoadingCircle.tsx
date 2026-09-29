'use client';

import React from 'react';
import styles from './BinaryLoadingCircle.module.css';

interface BinaryLoadingCircleProps {
  fullscreen?: boolean;
  size?: number;
}

export default function BinaryLoadingCircle({
  fullscreen = true,
  size,
}: BinaryLoadingCircleProps) {
  const containerStyle = size ? { width: `${size}px`, height: `${size}px` } : undefined;

  return (
    <div
      className={fullscreen ? styles.fullscreenOverlay : styles.inlineWrapper}
      aria-label="Loading"
      role="status"
    >
      <div className={styles.spinnerContainer} style={containerStyle}>
        {/* Ambient background glow orb */}
        <div className={styles.ambientGlow} />

        <svg
          viewBox="0 0 200 200"
          className={styles.svgRoot}
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Outer Circular Path for Binary Digits */}
            <path
              id="binaryOuterPath"
              d="M 100, 100 m -74, 0 a 74,74 0 1,1 148,0 a 74,74 0 1,1 -148,0"
              fill="none"
            />
            {/* Inner Circular Path for Counter-Orbit Binary Digits */}
            <path
              id="binaryInnerPath"
              d="M 100, 100 m -46, 0 a 46,46 0 1,0 92,0 a 46,46 0 1,0 -92,0"
              fill="none"
            />

            {/* Glowing Gradients */}
            <linearGradient id="binaryNeonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2563eb" />
              <stop offset="45%" stopColor="#06b6d4" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>

            <linearGradient id="coreNeonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1d4ed8" />
              <stop offset="100%" stopColor="#0ea5e9" />
            </linearGradient>

            <filter id="binaryBlueGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Outer Dashed Glowing Circuit Ring */}
          <circle
            cx="100"
            cy="100"
            r="88"
            className={styles.outerCircuitRing}
          />

          {/* Outer Rotating Binary Number Track (Clockwise) */}
          <g className={styles.spinClockwise}>
            <circle
              cx="100"
              cy="100"
              r="74"
              className={styles.trackRingOuter}
            />
            <text className={styles.binaryDigitsOuter}>
              <textPath href="#binaryOuterPath" startOffset="0%">
                1 0 1 1 0 1 0 0 1 0 1 1 0 1 0 0 1 1 0 1 0 1 1 0
              </textPath>
            </text>
          </g>

          {/* Inner Counter-Rotating Binary Track (Counter-Clockwise) */}
          <g className={styles.spinCounterClockwise}>
            <circle
              cx="100"
              cy="100"
              r="46"
              className={styles.trackRingInner}
            />
            <text className={styles.binaryDigitsInner}>
              <textPath href="#binaryInnerPath" startOffset="0%">
                0 1 0 0 1 1 0 1 1 0 1 0 0 1 0 1
              </textPath>
            </text>
          </g>

          {/* Concentric Neon Arc Accents */}
          <circle
            cx="100"
            cy="100"
            r="60"
            className={styles.pulsingArc}
          />

          {/* Central Pulsing Binary Core */}
          <circle
            cx="100"
            cy="100"
            r="20"
            className={styles.coreGlowPulse}
          />
          <circle
            cx="100"
            cy="100"
            r="12"
            className={styles.coreSolid}
          />
          <circle
            cx="100"
            cy="100"
            r="5"
            className={styles.coreCenterDot}
          />
        </svg>
      </div>
    </div>
  );
}
