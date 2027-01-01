import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  FileText,
  Sparkles,
  Target,
  ClipboardList,
  Bookmark,
  Users,
  ShieldCheck,
  Bell,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  UserCircle,
  CheckCheck,
  Building2,
} from 'lucide-react';
import type { NotificationDTO } from '@careerpilot/shared';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { apiRequest } from '@/services/api';
import { cn } from '@/utils/cn';
import { timeAgo, prettyStatus } from '@/utils/format';
import { Logo } from '@/components/Logo';
import { Avatar } from '@/components/ui';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

export const AppLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = async () => {
    try {
      const data = await apiRequest<{ items: NotificationDTO[]; unreadCount: number }>(
        '/notifications',
      );
      setNotifications(data.items);
      setUnreadCount(data.unreadCount);
    } catch {
      // Ignore silent polling errors
    }
  };

  useEffect(() => {
    if (user) {
      loadNotifications();
    }
  }, [user]);

  const markAllRead = async () => {
    await apiRequest('/notifications/read-all', { method: 'PATCH' });
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const navItems: NavItem[] =
    user?.role === 'admin'
      ? [
          { to: '/admin', label: 'Analytics', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
          { to: '/admin/users', label: 'Users', icon: <Users className="h-4 w-4" /> },
          { to: '/admin/jobs', label: 'Job Moderation', icon: <ShieldCheck className="h-4 w-4" /> },
          { to: '/jobs', label: 'Browse Jobs', icon: <Briefcase className="h-4 w-4" /> },
        ]
      : user?.role === 'recruiter'
        ? [
            { to: '/recruiter', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
            { to: '/recruiter/jobs', label: 'My Job Posts', icon: <Building2 className="h-4 w-4" /> },
            { to: '/recruiter/applicants', label: 'Applicants', icon: <Users className="h-4 w-4" /> },
            { to: '/jobs', label: 'Job Board', icon: <Briefcase className="h-4 w-4" /> },
          ]
        : [
            { to: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
            { to: '/jobs', label: 'Find Jobs', icon: <Briefcase className="h-4 w-4" /> },
            { to: '/matches', label: 'Smart Matches', icon: <Target className="h-4 w-4" /> },
            { to: '/resumes', label: 'My Resumes', icon: <FileText className="h-4 w-4" /> },
            { to: '/analyzer', label: 'ATS Analyzer', icon: <Sparkles className="h-4 w-4" /> },
            { to: '/applications', label: 'Applications', icon: <ClipboardList className="h-4 w-4" /> },
            { to: '/saved', label: 'Saved Jobs', icon: <Bookmark className="h-4 w-4" /> },
          ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-navy-950">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-navy-950/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-navy-900 text-slate-300 transition-transform duration-200 lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
          <Link to="/" onClick={() => setSidebarOpen(false)}>
            <Logo light />
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-5">
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {user?.role === 'admin'
              ? 'Administration'
              : user?.role === 'recruiter'
                ? 'Recruiter Hub'
                : 'Workspace'}
          </p>
          <nav className="space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white',
                  )
                }
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <p className="px-3 mt-7 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Account
          </p>
          <nav className="space-y-1">
            <NavLink
              to="/profile"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white',
                )
              }
            >
              <UserCircle className="h-4 w-4" />
              <span>Profile & Settings</span>
            </NavLink>
          </nav>
        </div>

        {/* User Footer */}
        {user && (
          <div className="border-t border-white/10 p-3.5">
            <div className="flex items-center gap-3 rounded-xl bg-white/5 p-2.5">
              <Avatar name={user.name} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                <p className="truncate text-xs text-slate-400">{prettyStatus(user.role)}</p>
              </div>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-navy-900/90 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Welcome back,
              </p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {user?.name || 'Guest'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              title="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-navy-800"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            {/* Notifications */}
            {user && (
              <div className="relative">
                <button
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    if (!notifOpen) loadNotifications();
                  }}
                  title="Notifications"
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-navy-800"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setNotifOpen(false)}
                    />
                    <div className="absolute right-0 z-40 mt-2 w-80 sm:w-96 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-elevated dark:border-slate-700 dark:bg-navy-900">
                      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          Notifications
                        </span>
                        {unreadCount > 0 && (
                          <button
                            onClick={markAllRead}
                            className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
                          >
                            <CheckCheck className="h-3.5 w-3.5" />
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                        {notifications.length === 0 ? (
                          <p className="py-8 text-center text-xs text-slate-500">
                            You’re all caught up!
                          </p>
                        ) : (
                          notifications.map((n) => (
                            <button
                              key={n._id}
                              onClick={() => {
                                setNotifOpen(false);
                                if (n.link) navigate(n.link);
                              }}
                              className={cn(
                                'w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-navy-800',
                                !n.read && 'bg-brand-50/40 dark:bg-brand-950/20',
                              )}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                                  {n.title}
                                </p>
                                <span className="text-[10px] text-slate-400 shrink-0">
                                  {timeAgo(n.createdAt)}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                                {n.message}
                              </p>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
