'use client';

import React from 'react';
import { CrmProvider } from '../../context/CrmContext';

export default function SalesLayout({ children }: { children: React.ReactNode }) {
  return (
    <CrmProvider>
      {/* Staff screens stay light: .force-light pins the light values of the theme tokens. */}
      <div className="force-light">{children}</div>
    </CrmProvider>
  );
}
