import React from 'react';
import { useLocation } from 'react-router-dom';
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
import { CustomerJourneyStepper } from '../../components/CustomerJourneyStepper.tsx';
import { DashboardShell, type SidebarLink } from '../../components/DashboardShell.tsx';
import { useApp } from '../../context/AppContext.tsx';

export const CUSTOMER_LINKS: SidebarLink[] = [
  { label: 'Welcome / Dashboard', to: '/customer/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { label: 'Find Organisation', to: '/customer/discover', icon: <Compass className="w-4 h-4" /> },
  { label: 'Select Service & Book', to: '/customer/book', icon: <PlusCircle className="w-4 h-4" /> },
  { label: 'Tokens & QR Pass', to: '/customer/tokens', icon: <Ticket className="w-4 h-4" /> },
  { label: 'Notifications & Alerts', to: '/customer/notifications', icon: <Bell className="w-4 h-4" /> },
  { label: 'Booking History', to: '/customer/history', icon: <History className="w-4 h-4" /> },
  { label: 'Family & Caregiver', to: '/customer/family', icon: <Users className="w-4 h-4" /> },
  { label: 'Feedback & Ratings', to: '/customer/feedback', icon: <MessageSquare className="w-4 h-4" /> },
  { label: 'Profile & Settings', to: '/customer/profile', icon: <UserCircle className="w-4 h-4" /> },
];

function resolveStepFromPath(pathname: string, search: string): number {
  if (pathname.startsWith('/customer/discover')) return 2;
  if (pathname.startsWith('/customer/book')) {
    const params = new URLSearchParams(search);
    return params.get('stage') === 'join' ? 4 : 3;
  }
  if (pathname.startsWith('/customer/tokens')) return 5;
  if (pathname.startsWith('/customer/track')) return 6;
  if (pathname.startsWith('/customer/notifications')) return 7;
  return 1;
}

export const CustomerLayout: React.FC<{ children: React.ReactNode; activeStep?: number }> = ({
  children,
  activeStep,
}) => {
  const { user } = useApp();
  const location = useLocation();
  const resolvedStep = activeStep ?? resolveStepFromPath(location.pathname, location.search);

  return (
    <DashboardShell
      portalTitle="Customer Portal"
      portalSubtitle={user?.fullName || 'Digital Queue Member'}
      links={CUSTOMER_LINKS}
    >
      <CustomerJourneyStepper activeStep={resolvedStep} />
      {children}
    </DashboardShell>
  );
};
