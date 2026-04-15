import {
  MdDashboard, MdDescription, MdChat, MdGroups, MdBarChart, MdSettings, MdVpnKey,
} from 'react-icons/md';

export const NAV_ITEMS = [
  { href: '/dashboard', label: 'Overview', icon: MdDashboard },
  { href: '/documents', label: 'Documents', icon: MdDescription },
  { href: '/chat', label: 'Chat', icon: MdChat },
  { href: '/team', label: 'Team', icon: MdGroups },
  { href: '/analytics', label: 'Analytics', icon: MdBarChart },
  { href: '/api-keys', label: 'API keys', icon: MdVpnKey },
  { href: '/settings', label: 'Settings', icon: MdSettings },
];

export const ADMIN_NAV_ITEMS = [
  { href: '/admin/workspaces', label: 'Workspaces' },
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/analytics', label: 'Platform analytics' },
  { href: '/admin/audit-logs', label: 'Audit logs' },
];
