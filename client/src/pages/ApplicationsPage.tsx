import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Calendar, MapPin, Undo2 } from 'lucide-react';
import type { ApplicationDTO } from '@careerpilot/shared';
import { apiRequest } from '@/services/api';
import { useToast } from '@/contexts/ToastContext';
import { Card, Badge, Button, EmptyState, PageLoader } from '@/components/ui';
import {
  formatDate,
  getStatusVariant,
  getScoreBadgeVariant,
  prettyStatus,
} from '@/utils/format';
import { cn } from '@/utils/cn';

const STATUS_TABS = ['all', 'applied', 'under_review', 'shortlisted', 'interview', 'offered', 'rejected', 'withdrawn'];

export const ApplicationsPage: React.FC = () => {
  const { toast } = useToast();
  const [applications, setApplications] = useState<ApplicationDTO[]>([]);
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const data = await apiRequest<{ items: ApplicationDTO[] }>('/applications/my');
      setApplications(data.items);
    } catch (err) {
      toast('error', 'Failed to load applications', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const withdraw = async (id: string) => {
    if (!confirm('Withdraw this application?')) return;
    try {
      await apiRequest(`/applications/${id}/withdraw`, { method: 'PATCH' });
      toast('info', 'Application withdrawn');
      load();
    } catch (err) {
      toast('error', 'Could not withdraw', (err as Error).message);
    }
  };

  const filtered =
    activeTab === 'all' ? applications : applications.filter((a) => a.status === activeTab);

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Application Tracker
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track every application stage, status update, and interview invitation.
          </p>
        </div>
        <Link to="/jobs">
          <Button>Find More Jobs</Button>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => {
          const count =
            tab === 'all'
              ? applications.length
              : applications.filter((a) => a.status === tab).length;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                activeTab === tab
                  ? 'bg-navy-900 text-white dark:bg-brand-600'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 dark:bg-navy-900 dark:text-slate-300 dark:border-slate-800',
              )}
            >
              {prettyStatus(tab)} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title="No applications in this stage"
          description="Apply to roles from the job board to start tracking your hiring journey here."
          action={
            <Link to="/jobs">
              <Button>Browse Jobs</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => {
            const job = typeof app.jobId === 'object' ? app.jobId : null;
            return (
              <Card key={app._id} className="p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={getStatusVariant(app.status)}>
                        {prettyStatus(app.status)}
                      </Badge>
                      <Badge variant={getScoreBadgeVariant(app.matchScore)}>
                        {app.matchScore}% Match
                      </Badge>
                      <span className="text-xs text-slate-400">
                        Applied {formatDate(app.createdAt)}
                      </span>
                    </div>
                    <Link to={job ? `/jobs/${job._id}` : '#'}>
                      <h3 className="mt-2 text-lg font-bold text-slate-900 hover:text-brand-600 dark:text-white">
                        {job?.title || 'Job Listing'}
                      </h3>
                    </Link>
                    <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {job?.company}
                      </span>
                      {job?.location && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {job.location}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  {!['withdrawn', 'rejected', 'offered'].includes(app.status) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => withdraw(app._id)}
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                      Withdraw
                    </Button>
                  )}
                </div>

                {/* Interview Invitation Highlight */}
                {app.status === 'interview' && (
                  <div className="mt-4 rounded-xl border border-brand-200 bg-brand-50/70 p-4 dark:border-brand-800/60 dark:bg-brand-950/30">
                    <div className="flex items-center gap-2 text-sm font-bold text-brand-700 dark:text-brand-300">
                      <Calendar className="h-4 w-4" />
                      Interview Invitation
                      {app.interviewDate && ` · ${formatDate(app.interviewDate)}`}
                    </div>
                    {app.interviewNote && (
                      <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                        {app.interviewNote}
                      </p>
                    )}
                  </div>
                )}

                {/* Status timeline */}
                {app.statusHistory && app.statusHistory.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      Status Timeline
                    </p>
                    <div className="flex flex-wrap gap-3">
                      {app.statusHistory.map((h, i) => (
                        <div key={i} className="text-xs text-slate-600 dark:text-slate-400">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {prettyStatus(h.status)}
                          </span>{' '}
                          <span className="text-slate-400">({formatDate(h.timestamp)})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
