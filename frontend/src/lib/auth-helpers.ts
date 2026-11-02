export const ROOT_SUPER_ADMIN_EMAIL = 'aryar0779@gmail.com';

export const SUPER_ADMIN_EMAILS = [
  'aryar0779@gmail.com',
  'binaryvidyaadmin@gmail.com',
];

const DEFAULT_ADMIN_EMAILS = [
  'aryar0779@gmail.com',
  'binaryvidyaadmin@gmail.com',
];

export const isSuperAdminEmail = (email?: string | null): boolean => {
  if (!email) return false;
  const normalized = email.toLowerCase().trim();
  return SUPER_ADMIN_EMAILS.includes(normalized);
};

export const isRootSuperAdminEmail = (email?: string | null): boolean => {
  if (!email) return false;
  const normalized = email.toLowerCase().trim();
  return normalized === ROOT_SUPER_ADMIN_EMAIL.toLowerCase() || normalized === 'binaryvidyaadmin@gmail.com';
};

export const isDefaultAdminEmail = (email?: string | null): boolean => {
  if (!email) return false;
  const normalized = email.toLowerCase().trim();
  return DEFAULT_ADMIN_EMAILS.includes(normalized);
};


const PANEL_PERMISSIONS = ['manageCourses', 'manageTraining', 'manageCareers', 'manageTeam', 'viewAnalytics'];

/**
 * True for super admins and staff granted at least one admin-panel permission.
 * Sales/CRM agents (department only) are NOT admins: they use the CRM, not the admin panel.
 */
export const hasAdminPanelAccess = (user: any): boolean => {
  if (!user || user.teamStatus === 'suspended') return false;
  if (isSuperAdminEmail(user.email) || isDefaultAdminEmail(user.email)) return true;
  return PANEL_PERMISSIONS.some((p) => Boolean(user.permissions?.[p]));
};
