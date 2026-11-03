'use client';

import React from 'react';
import { CrmProvider } from '../../context/CrmContext';

export default function SalesLayout({ children }: { children: React.ReactNode }) {
  return (
    <CrmProvider>
      {/* Sales screens use hard-coded light colors, so they stay light in dark mode. */}
      <div className="force-light">{children}</div>
    </CrmProvider>
  );
}
