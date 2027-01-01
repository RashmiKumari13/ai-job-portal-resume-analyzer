import React, { useEffect, useState } from 'react';
import { Users, Briefcase, ClipboardList, Sparkles } from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import type { AdminAnalyticsDTO } from '@careerpilot/shared';
import { apiRequest } from '@/services/api';
import { Card, StatCard, PageLoader } from '@/components/ui';
import { prettyStatus } from '@/utils/format';

const COLORS = ['#2563EB', '#10B981', '#0F172A', '#F59E0B', '#8B5CF6'];

export const AdminDashboardPage: React.FC = () => {
  const [data, setData] = useState<AdminAnalyticsDTO | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ analytics: AdminAnalyticsDTO }>('/admin/analytics')
      .then((res) => setData(res.analytics))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Platform Analytics
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Real-time health, growth, and ATS engagement across CareerPilot AI.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Users"
          value={data.totalUsers}
          hint={`${data.totalJobSeekers} seekers · ${data.totalRecruiters} recruiters`}
          icon={<Users className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Job Listings"
          value={data.totalJobs}
          hint={`${data.activeJobs} active · ${data.pendingJobs} pending`}
          icon={<Briefcase className="h-5 w-5" />}
          accent="emerald"
        />
        <StatCard
          label="Applications"
          value={data.totalApplications}
          hint={`${data.totalResumes} resumes uploaded`}
          icon={<ClipboardList className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          label="Avg ATS Score"
          value={`${data.averageAtsScore}/100`}
          hint={`${data.totalAnalyses} total scans run`}
          icon={<Sparkles className="h-5 w-5" />}
          accent="amber"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-7">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            7-Day Platform Activity
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.recentActivity} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip contentStyle={{ borderRadius: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="applications"
                  stroke="#2563EB"
                  fill="#3B82F6"
                  fillOpacity={0.2}
                />
                <Area
                  type="monotone"
                  dataKey="jobs"
                  stroke="#10B981"
                  fill="#10B981"
                  fillOpacity={0.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            Users by Role
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.usersByRole.map((r) => ({
                    name: prettyStatus(r.role),
                    value: r.count,
                  }))}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={4}
                >
                  {data.usersByRole.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            Jobs by Status
          </h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.jobsByStatus.map((j) => ({
                  name: prettyStatus(j.status),
                  Count: j.count,
                }))}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip contentStyle={{ borderRadius: '12px' }} />
                <Bar dataKey="Count" fill="#10B981" radius={[8, 8, 0, 0]} maxBarSize={52} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            Applications by Stage
          </h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.applicationsByStatus.map((a) => ({
                  name: prettyStatus(a.status),
                  Count: a.count,
                }))}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip contentStyle={{ borderRadius: '12px' }} />
                <Bar dataKey="Count" fill="#2563EB" radius={[8, 8, 0, 0]} maxBarSize={52} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
};
