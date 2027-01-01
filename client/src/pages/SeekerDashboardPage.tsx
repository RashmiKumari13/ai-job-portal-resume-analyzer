import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Sparkles,
  ClipboardList,
  Target,
  ArrowRight,
  Upload,
  MapPin,
  Briefcase,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type {
  ResumeDTO,
  ResumeAnalysisDTO,
  ApplicationDTO,
  JobMatchDTO,
} from '@careerpilot/shared';
import { apiRequest } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import {
  Card,
  StatCard,
  Button,
  Badge,
  ScoreRing,
  ProgressBar,
  PageLoader,
} from '@/components/ui';
import {
  formatSalary,
  getScoreBadgeVariant,
  getStatusVariant,
  prettyStatus,
} from '@/utils/format';

export const SeekerDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [resumes, setResumes] = useState<ResumeDTO[]>([]);
  const [analyses, setAnalyses] = useState<ResumeAnalysisDTO[]>([]);
  const [applications, setApplications] = useState<ApplicationDTO[]>([]);
  const [matches, setMatches] = useState<JobMatchDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest<{ items: ResumeDTO[] }>('/resumes'),
      apiRequest<{ items: ResumeAnalysisDTO[] }>('/resumes/analyses/my'),
      apiRequest<{ items: ApplicationDTO[] }>('/applications/my'),
      apiRequest<{ items: JobMatchDTO[] }>('/matches?limit=4'),
    ])
      .then(([r, a, app, m]) => {
        setResumes(r.items);
        setAnalyses(a.items);
        setApplications(app.items);
        setMatches(m.items);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  const latestAnalysis = analyses[0];
  const avgScore =
    analyses.length > 0
      ? Math.round(analyses.reduce((s, a) => s + a.overallScore, 0) / analyses.length)
      : 0;
  const activeApps = applications.filter((a) => !['rejected', 'withdrawn'].includes(a.status)).length;
  const interviews = applications.filter((a) => a.status === 'interview').length;

  const statusData = [
    { name: 'Applied', count: applications.filter((a) => a.status === 'applied').length },
    { name: 'Review', count: applications.filter((a) => a.status === 'under_review').length },
    { name: 'Shortlisted', count: applications.filter((a) => a.status === 'shortlisted').length },
    { name: 'Interview', count: interviews },
    { name: 'Offered', count: applications.filter((a) => a.status === 'offered').length },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Good to see you, {user?.name.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track your ATS readiness, top job matches, and active applications.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/resumes">
            <Button variant="outline">
              <Upload className="h-4 w-4" />
              Upload Resume
            </Button>
          </Link>
          <Link to="/jobs">
            <Button>
              <Briefcase className="h-4 w-4" />
              Browse Jobs
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Latest ATS Score"
          value={latestAnalysis ? `${latestAnalysis.overallScore}/100` : '—'}
          hint={analyses.length > 0 ? `Avg ${avgScore} across ${analyses.length} scans` : 'Upload a resume to scan'}
          icon={<Sparkles className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Resumes Uploaded"
          value={resumes.length}
          hint={resumes[0] ? `Primary: ${resumes[0].fileName.slice(0, 18)}…` : 'PDF & DOCX supported'}
          icon={<FileText className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          label="Active Applications"
          value={activeApps}
          hint={`${interviews} interview invite${interviews === 1 ? '' : 's'}`}
          icon={<ClipboardList className="h-5 w-5" />}
          accent="emerald"
        />
        <StatCard
          label="Top Match Score"
          value={matches[0] ? `${matches[0].matchScore}%` : '—'}
          hint={matches[0] ? matches[0].job.company : 'Add skills to match'}
          icon={<Target className="h-5 w-5" />}
          accent="amber"
        />
      </div>

      {/* Charts + Latest Score */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                ATS Readiness Snapshot
              </h2>
              <Link
                to="/analyzer"
                className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
              >
                Full Report
              </Link>
            </div>
            {latestAnalysis ? (
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <ScoreRing
                  score={latestAnalysis.overallScore}
                  size={128}
                  strokeWidth={12}
                  label="Overall"
                />
                <div className="flex-1 w-full space-y-2.5">
                  {[
                    { label: 'Skills', val: latestAnalysis.breakdown.skillsScore },
                    { label: 'Keywords', val: latestAnalysis.breakdown.keywordScore },
                    { label: 'Sections', val: latestAnalysis.breakdown.sectionScore },
                    { label: 'Formatting', val: latestAnalysis.breakdown.formattingScore },
                    { label: 'Impact', val: latestAnalysis.breakdown.impactScore },
                  ].map((item) => (
                    <div key={item.label}>
                      <div className="flex justify-between text-xs font-medium mb-1">
                        <span className="text-slate-600 dark:text-slate-400">{item.label}</span>
                        <span className="text-slate-900 dark:text-white">{item.val}%</span>
                      </div>
                      <ProgressBar value={item.val} />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-10 text-center">
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                  No ATS analysis yet. Upload a PDF or DOCX resume to generate your first score.
                </p>
                <Link to="/resumes">
                  <Button size="sm">Upload Resume</Button>
                </Link>
              </div>
            )}
          </div>
          {latestAnalysis && (
            <p className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
              {latestAnalysis.aiSummary}
            </p>
          )}
        </Card>

        <Card className="p-6 lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Application Pipeline
            </h2>
            <Link
              to="/applications"
              className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              Manage All
            </Link>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 25px rgba(15,23,42,0.08)',
                  }}
                />
                <Bar dataKey="count" fill="#2563EB" radius={[8, 8, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Bottom Split: Recommended Jobs + Recent Applications */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Top Smart Job Matches
            </h2>
            <Link
              to="/matches"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {matches.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">No active matches yet.</p>
            ) : (
              matches.map((m) => (
                <Link
                  key={m.job._id}
                  to={`/jobs/${m.job._id}`}
                  className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/80 p-3.5 transition-all hover:border-brand-400 hover:bg-brand-50/20 dark:border-slate-800 dark:hover:border-brand-700"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {m.job.title}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{m.job.company}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {m.job.location}
                      </span>
                      <span>·</span>
                      <span>{formatSalary(m.job.salaryMin, m.job.salaryMax, m.job.currency)}</span>
                    </p>
                  </div>
                  <Badge variant={getScoreBadgeVariant(m.matchScore)}>
                    {m.matchScore}% match
                  </Badge>
                </Link>
              ))
            )}
          </div>
        </Card>

        <Card className="p-6 lg:col-span-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Recent Applications
            </h2>
            <Link
              to="/applications"
              className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              Tracker
            </Link>
          </div>
          <div className="space-y-3">
            {applications.slice(0, 4).map((app) => {
              const job = typeof app.jobId === 'object' ? app.jobId : null;
              return (
                <div
                  key={app._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3 dark:border-slate-800"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {job?.title || 'Role'}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {job?.company || 'Company'}
                    </p>
                  </div>
                  <Badge variant={getStatusVariant(app.status)}>
                    {prettyStatus(app.status)}
                  </Badge>
                </div>
              );
            })}
            {applications.length === 0 && (
              <p className="text-sm text-slate-500 py-6 text-center">
                You haven’t applied to any jobs yet.
              </p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
