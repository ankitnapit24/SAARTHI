import React, { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { Eye, MessageSquare, Ear, Settings as SettingsIcon, Sun, Moon } from 'lucide-react';
import { useA11yStore } from '@/store/useA11yStore';
import { useDeviceStore } from '@/store/useDeviceStore';
import { APIClient } from '@/core/api/client';
import { StatusBadge } from '@/components/ui/StatusBadge';

export const Header: React.FC = () => {
  const { highContrast, toggleHighContrast, announce } = useA11yStore();
  const { backendOnline, setBackendOnline } = useDeviceStore();

  useEffect(() => {
    let isMounted = true;
    const checkBackend = async () => {
      try {
        const res = await APIClient.getHealth();
        if (isMounted) {
          setBackendOnline(res.success && res.data?.status === 'healthy');
        }
      } catch {
        if (isMounted) {
          setBackendOnline(false);
        }
      }
    };

    checkBackend();
    const interval = setInterval(checkBackend, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [setBackendOnline]);

  const handleContrastToggle = () => {
    toggleHighContrast();
    announce(
      !highContrast
        ? 'High contrast mode enabled'
        : 'High contrast mode disabled',
      'polite'
    );
  };

  const navItems = [
    { to: '/see', label: 'SEE', icon: Eye, description: 'Visual Assistance' },
    { to: '/express', label: 'EXPRESS', icon: MessageSquare, description: 'AAC Communication' },
    { to: '/speak', label: 'SPEAK', icon: Ear, description: 'Hearing Assistance' },
    { to: '/settings', label: 'Settings', icon: SettingsIcon, description: 'Preferences & Privacy' },
  ];

  return (
    <header className="bg-neutral-950 border-b-2 border-neutral-800 sticky top-0 z-40 px-4 py-3">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Brand & Status */}
        <div className="flex items-center justify-between w-full md:w-auto gap-4">
          <NavLink
            to="/"
            className="flex items-center gap-3 text-2xl font-black tracking-wider text-yellow-400 hover:text-yellow-300 focus-visible:ring-4 focus-visible:ring-yellow-400 rounded-lg p-1"
            aria-label="SAARTHI Home"
          >
            <span className="bg-yellow-400 text-black px-2.5 py-1 rounded-md text-xl font-extrabold">
              S
            </span>
            <span>SAARTHI</span>
          </NavLink>

          <div className="flex items-center gap-3">
            <StatusBadge
              status={backendOnline === true ? 'online' : backendOnline === false ? 'offline' : 'warning'}
              label={backendOnline === true ? 'Backend Connected' : backendOnline === false ? 'Backend Offline' : 'Connecting...'}
            />

            <button
              onClick={handleContrastToggle}
              className="p-3 bg-neutral-900 border-2 border-neutral-700 rounded-xl hover:bg-neutral-800 text-white min-h-[48px] min-w-[48px] flex items-center justify-center focus-visible:ring-4 focus-visible:ring-yellow-400"
              aria-label={highContrast ? 'Switch to Standard Contrast' : 'Switch to High Contrast'}
              title={highContrast ? 'Standard Contrast' : 'High Contrast'}
            >
              {highContrast ? (
                <Sun className="w-6 h-6 text-yellow-400" aria-hidden="true" />
              ) : (
                <Moon className="w-6 h-6 text-white" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Primary Module Navigation */}
        <nav
          className="flex items-center gap-2 overflow-x-auto w-full md:w-auto py-1"
          aria-label="Main Navigation"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-2 px-4 py-2.5 rounded-xl text-base font-bold transition-all min-h-[48px] border-2 focus-visible:ring-4 focus-visible:ring-yellow-400 ${
                  isActive
                    ? 'bg-yellow-400 text-black border-yellow-400 shadow-md'
                    : 'bg-neutral-900 text-white border-neutral-700 hover:bg-neutral-800'
                }`
              }
              aria-label={`${item.label}: ${item.description}`}
            >
              <item.icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
};
