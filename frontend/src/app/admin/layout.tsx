import React from 'react';

// These screens use hard-coded light colors, so they stay light when the system is in dark mode.
export default function ForceLightLayout({ children }: { children: React.ReactNode }) {
  return <div className="force-light">{children}</div>;
}
