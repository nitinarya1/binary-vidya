import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Binary Vidya',
    short_name: 'Binary Vidya',
    description: 'Live weekend coding classes, a 2-month internship with mentor code reviews, and certificates you can verify online.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ea580c',
    icons: [
      { src: '/icons/bv-logo-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/bv-logo-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
