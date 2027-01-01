import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Logo } from '@/components/Logo';
import { Button, Card, Input, Badge } from '@/components/ui';

const DEMO_ACCOUNTS = [
  { label: 'Job Seeker', email: 'demo@careerpilot.ai', role: 'Candidate' },
  { label: 'Recruiter', email: 'recruiter@careerpilot.ai', role: 'Hiring' },
  { label: 'Admin', email: 'admin@careerpilot.ai', role: 'Platform' },
];

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const redirectForRole = (role: string) => {
    const from = (location.state as { from?: string } | null)?.from;
    if (from) return from;
    if (role === 'admin') return '/admin';
    if (role === 'recruiter') return '/recruiter';
    return '/dashboard';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      toast('success', `Welcome back, ${user.name}!`);
      navigate(redirectForRole(user.role), { replace: true });
    } catch (err) {
      toast('error', 'Sign in failed', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Password123!');
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-navy-950">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-[44%] flex-col justify-between bg-navy-900 p-12 text-white">
        <Link to="/">
          <Logo light />
        </Link>
        <div>
          <Badge variant="info" className="mb-4 bg-brand-500/20 text-brand-300 border-brand-500/30">
            <Sparkles className="h-3.5 w-3.5 mr-1" />
            CareerPilot AI Platform
          </Badge>
          <h1 className="text-4xl font-extrabold leading-tight">
            Smarter hiring meets data-driven career growth.
          </h1>
          <p className="mt-4 text-slate-300 leading-relaxed">
            Analyze resumes against real job descriptions, track every application stage, and shortlist candidates effortlessly.
          </p>
        </div>
        <p className="text-xs text-slate-500">
          Local-first MERN + TypeScript architecture · Portfolio Edition
        </p>
      </div>

      {/* Form */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Link to="/">
              <Logo />
            </Link>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Sign in to your account</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            New here?{' '}
            <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400">
              Create a free account
            </Link>
          </p>

          <Card className="mt-6 p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Email address
                </label>
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <Input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                />
              </div>
              <Button type="submit" loading={loading} className="w-full" size="lg">
                Sign In
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Quick-fill demo account (Password123!)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => fillDemo(acc.email)}
                    className="rounded-xl border border-slate-200 px-2 py-2 text-center hover:border-brand-500 hover:bg-brand-50 dark:border-slate-700 dark:hover:bg-brand-950/30 transition-colors"
                  >
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {acc.label}
                    </p>
                    <p className="text-[10px] text-slate-400">{acc.role}</p>
                  </button>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
