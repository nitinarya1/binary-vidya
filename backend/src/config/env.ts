/**
 * Central environment access. Secrets have NO fallbacks: if a required
 * variable is missing the server refuses to start (see validateEnv).
 */
export const requireEnv = (name: string): string => {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

export const getJwtSecret = (): string => {
  const secret = requireEnv('JWT_SECRET');
  if (secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
  }
  return secret;
};

/** Called once at startup so misconfiguration fails fast. */
export const validateEnv = (): void => {
  [
    'MONGO_URI',
    'JWT_SECRET',
    'RAZORPAY_KEY_ID',
    'RAZORPAY_KEY_SECRET',
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
  ].forEach(requireEnv);
  getJwtSecret();
};

const ORIGIN_PATTERNS = [
  /^https:\/\/([a-z0-9-]+\.)?binaryvidya\.com$/i,
  /^https:\/\/([a-z0-9-]+\.)?binary-vidya\.pages\.dev$/i,
];

export const isAllowedOrigin = (origin?: string): boolean => {
  if (!origin) return true; // non-browser clients (curl, server-to-server)
  if (process.env.FRONTEND_URL && origin === process.env.FRONTEND_URL) return true;
  if (process.env.NODE_ENV !== 'production' && origin === 'http://localhost:3000') return true;
  return ORIGIN_PATTERNS.some((re) => re.test(origin));
};
