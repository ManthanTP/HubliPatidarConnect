const rawPath = import.meta.env.VITE_STAFF_PATH?.trim() || '/hpc-staff';
const normalizedWithLeadingSlash = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;

export const STAFF_BASE_PATH = normalizedWithLeadingSlash.replace(/\/+$/, '') || '/hpc-staff';

export const STAFF_ROUTE_SEGMENT = STAFF_BASE_PATH.replace(/^\/+/, '');
