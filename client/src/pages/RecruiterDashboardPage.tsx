import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Users, Star, Calendar, Plus } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { RecruiterStatsDTO } from '@careerpilot/shared';
import { apiRequest } from '@/services/api';
import { Card, StatCard, Button, PageLoader } from '@/components/ui';
import { prettyStatus } from '@/utils/format';

export const RecruiterDashboardPage: React.FC = () => {
  const [stats, setStats] = useState<RecruiterStatsDTO | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ stats: RecruiterStatsDTO }>('/recruiter/stats')
      .then((d) => setStats(d.stats))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !stats) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Recruiter Overview
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track open job listings, candidate flow, and interview pipelines.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/recruiter/applicants">
            <Button variant="outline">Review Applicants</Button>
          </Link>
          <Link to="/recruiter/jobs">
            <Button>
              <Plus className="h-4 w-4" />
              Post New Job
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Jobs"
          value={stats.activeJobs}
          hint={`${stats.totalJobs} total posted`}
          icon={<Briefcase className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Total Applicants"
          value={stats.totalApplicants}
          hint="Across all your roles"
          icon={<Users className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          label="Shortlisted"
          value={stats.shortlisted}
          hint={`${stats.offered} offer${stats.offered === 1 ? '' : 's'} extended`}
          icon={<Star className="h-5 w-5" />}
          accent="emerald"
        />
        <StatCard
          label="Interviews"
          value={stats.interviews}
          hint="Scheduled / invited"
          icon={<Calendar className="h-5 w-5" />}
          accent="amber"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            Applicants by Job
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stats.jobsBreakdown.map((j) => ({
                  name: j.title.length > 18 ? `${j.title.slice(0, 18)}…` : j.title,
                  Applicants: j.applicants,
                  Shortlisted: j.shortlisted,
                }))}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip contentStyle={{ borderRadius: '12px' }} />
                <Bar dataKey="Applicants" fill="#2563EB" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Shortlisted" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            Pipeline Breakdown
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stats.statusBreakdown.map((s) => ({
                  name: prettyStatus(s.status),
                  Count: s.count,
                }))}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip contentStyle={{ borderRadius: '12px' }} />
                <Bar dataKey="Count" fill="#0F172A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
};
