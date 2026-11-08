import React from 'react';

// The page chrome follows the site theme. The certificate itself uses fixed print colours
// in certificate.module.css, so it stays a white document in dark mode too.
export default function CertificateLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
