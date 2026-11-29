import React from 'react';
import {
  Bell,
  Compass,
  History,
  LayoutDashboard,
  MessageSquare,
  PlusCircle,
  Ticket,
  UserCircle,
  Users,
} from 'lucide-react';
import { DashboardShell, type SidebarLink } from '../../components/DashboardShell.tsx';
import { useApp } from '../../context/AppContext.tsx';

export const CUSTOMER_LINKS: SidebarLink[] = [
  { label: 'Overview', to: '/customer/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { label: 'Discover Organisations', to: '/customer/discover', icon: <Compass className="w-4 h-4" /> },
  { label: 'Book Digital Token', to: '/customer/book', icon: <PlusCircle className="w-4 h-4" /> },
  { label: 'Active Tokens', to: '/customer/tokens', icon: <Ticket className="w-4 h-4" /> },
  { label: 'Booking History', to: '/customer/history', icon: <History className="w-4 h-4" /> },
  { label: 'Notifications', to: '/customer/notifications', icon: <Bell className="w-4 h-4" /> },
  { label: 'Family & Caregiver', to: '/customer/family', icon: <Users className="w-4 h-4" /> },
  { label: 'Feedback & Ratings', to: '/customer/feedback', icon: <MessageSquare className="w-4 h-4" /> },
  { label: 'Profile & Settings', to: '/customer/profile', icon: <UserCircle className="w-4 h-4" /> },
];

export const CustomerLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useApp();
  return (
    <DashboardShell
      portalTitle="Customer Portal"
      portalSubtitle={user?.fullName || 'Digital Queue Member'}
      links={CUSTOMER_LINKS}
    >
      {children}
    </DashboardShell>
  );
};
