import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Target,
  FileSearch,
  ClipboardCheck,
  Building2,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Logo } from '@/components/Logo';
import { Button, Card, Badge, ScoreRing } from '@/components/ui';

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const dashboardHref =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'recruiter'
        ? '/recruiter'
        : '/dashboard';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-navy-950 dark:text-slate-100">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-navy-950/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo />
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-navy-800"
              title="Toggle theme"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <Link to="/jobs" className="hidden sm:inline-flex">
              <Button variant="ghost" size="sm">
                Browse Jobs
              </Button>
            </Link>
            {user ? (
              <Button onClick={() => navigate(dashboardHref)} size="sm">
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="outline" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-gradient-to-b from-brand-50/90 via-slate-50/40 to-transparent dark:from-brand-950/40 dark:via-navy-950/20" />
        <div className="relative mx-auto max-w-7xl px-4 pt-16 pb-20 sm:px-6 lg:px-8 lg:pt-24">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <Badge variant="info" className="mb-5 gap-1.5 px-3 py-1">
                <Sparkles className="h-3.5 w-3.5" />
                Deterministic ATS Engine · Zero Paid API Required
              </Badge>
              <h1 className="text-4xl font-extrabold tracking-tight text-navy-900 dark:text-white sm:text-5xl lg:text-6xl leading-[1.08]">
                Land your next role with{' '}
                <span className="bg-gradient-to-r from-brand-600 to-sky-500 bg-clip-text text-transparent">
                  AI-powered resume intelligence
                </span>
              </h1>
              <p className="mt-6 max-w-2xl text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
                CareerPilot AI connects job seekers, recruiters, and admins in one modern full-stack platform. Upload PDF or DOCX resumes for instant ATS scoring, missing keyword detection, smart job matching, and end-to-end application tracking.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to={user ? dashboardHref : '/register'}>
                  <Button size="lg" className="px-7">
                    {user ? 'Go to Workspace' : 'Analyze My Resume Free'}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/jobs">
                  <Button variant="outline" size="lg">
                    Explore Open Roles
                  </Button>
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  PDF & DOCX parsing
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Server-enforced RBAC
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Optional Gemini AI enhancer
                </span>
              </div>
            </div>

            {/* Hero Preview Card */}
            <div className="lg:col-span-5">
              <Card className="p-6 shadow-elevated border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Sample ATS Report
                    </p>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Senior Full-Stack Engineer
                    </h3>
                  </div>
                  <Badge variant="success">Strong Fit</Badge>
                </div>
                <div className="flex items-center gap-6">
                  <ScoreRing score={86} size={116} strokeWidth={11} label="ATS Score" />
                  <div className="flex-1 space-y-2.5 text-xs">
                    {[
                      { label: 'Skills Match', val: 91 },
                      { label: 'Keywords', val: 82 },
                      { label: 'Sections', val: 92 },
                      { label: 'Impact Metrics', val: 78 },
                    ].map((m) => (
                      <div key={m.label}>
                        <div className="flex justify-between font-medium mb-1">
                          <span className="text-slate-600 dark:text-slate-300">{m.label}</span>
                          <span className="text-slate-900 dark:text-white">{m.val}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-brand-600"
                            style={{ width: `${m.val}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-1.5">
                  {['React', 'TypeScript', 'Node.js', 'MongoDB', 'Docker'].map((s) => (
                    <Badge key={s} variant="info">
                      {s}
                    </Badge>
                  ))}
                  <Badge variant="warning">+ Kubernetes</Badge>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-bold tracking-tight text-navy-900 dark:text-white">
            Everything needed for modern hiring & job search
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            Three purpose-built workspaces powered by a clean MERN + TypeScript monorepo.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: <FileSearch className="h-5 w-5" />,
              title: 'Resume ATS Analyzer',
              desc: 'Upload PDF or DOCX files to extract skills, sections, quantified impact, and missing keywords with prioritized fixes.',
            },
            {
              icon: <Target className="h-5 w-5" />,
              title: 'Smart Job Matching',
              desc: 'Rank open jobs by compatibility percentage combining skill overlap, title relevance, experience fit, and location.',
            },
            {
              icon: <Building2 className="h-5 w-5" />,
              title: 'Recruiter Hub',
              desc: 'Publish listings, review applicants sorted by match score, shortlist candidates, and send interview invitations.',
            },
            {
              icon: <ShieldCheck className="h-5 w-5" />,
              title: 'Admin Analytics',
              desc: 'Monitor platform KPIs, manage user accounts, moderate job postings, and visualize activity with Recharts.',
            },
          ].map((f) => (
            <Card key={f.title} className="p-6 hover:shadow-elevated transition-shadow">
              <div className="mb-4 inline-flex rounded-xl bg-brand-50 p-3 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
                {f.icon}
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{f.title}</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {f.desc}
              </p>
            </Card>
          ))}
        </div>

        {/* Demo Accounts Banner */}
        <Card className="mt-14 bg-navy-900 text-white border-navy-800 p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 text-brand-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <ClipboardCheck className="h-4 w-4" />
              Instant Local Demo Ready
            </div>
            <h3 className="text-xl font-bold">Explore all three roles in seconds</h3>
            <p className="mt-1 text-sm text-slate-300">
              Try Job Seeker, Recruiter, and Admin workspaces pre-loaded with realistic jobs, resumes, ATS scores, and applications.
            </p>
          </div>
          <Link to="/login">
            <Button size="lg" className="bg-brand-500 hover:bg-brand-600 text-white shrink-0">
              Try Demo Accounts
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </Card>
      </section>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
        CareerPilot AI · Built with React, TypeScript, Tailwind CSS, Express.js & MongoDB
      </footer>
    </div>
  );
};
