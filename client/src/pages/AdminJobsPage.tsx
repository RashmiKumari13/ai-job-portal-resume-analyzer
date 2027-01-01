import React, { useEffect, useState } from 'react';
import { CheckCircle2, PauseCircle, XCircle, Trash2 } from 'lucide-react';
import type { JobDTO, JobStatus } from '@careerpilot/shared';
import { apiRequest } from '@/services/api';
import { useToast } from '@/contexts/ToastContext';
import { Card, Badge, Button, Select, PageLoader } from '@/components/ui';
import { formatDate, getStatusVariant, prettyStatus } from '@/utils/format';

export const AdminJobsPage: React.FC = () => {
  const { toast } = useToast();
  const [jobs, setJobs] = useState<JobDTO[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const qs = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
      const data = await apiRequest<{ items: JobDTO[] }>(`/admin/jobs${qs}`);
      setJobs(data.items);
    } catch (err) {
      toast('error', 'Failed to load jobs', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const moderate = async (id: string, status: JobStatus) => {
    try {
      await apiRequest(`/admin/jobs/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setJobs((prev) => prev.map((j) => (j._id === id ? { ...j, status } : j)));
      toast('success', `Job marked as ${prettyStatus(status)}`);
    } catch (err) {
      toast('error', 'Moderation failed', (err as Error).message);
    }
  };

  const remove = async (id: string) => {
    if (!confirm('Permanently delete this job listing?')) return;
    await apiRequest(`/jobs/${id}`, { method: 'DELETE' });
    setJobs((prev) => prev.filter((j) => j._id !== id));
    toast('info', 'Job deleted');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Job Moderation
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Approve pending job listings, pause flagged posts, or remove spam.
          </p>
        </div>
        <div className="sm:w-52">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="pending">Pending Review</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="rejected">Rejected</option>
            <option value="closed">Closed</option>
          </Select>
        </div>
      </div>

      {loading ? (
        <PageLoader />
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <Card
              key={job._id}
              className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={getStatusVariant(job.status)}>{prettyStatus(job.status)}</Badge>
                  <span className="text-xs font-medium text-slate-500">
                    {job.company} · {job.location}
                  </span>
                  <span className="text-xs text-slate-400">Posted {formatDate(job.createdAt)}</span>
                </div>
                <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                  {job.title}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {job.applicantsCount} applicants · {job.skills.slice(0, 5).join(', ')}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                {job.status !== 'active' && (
                  <Button size="sm" onClick={() => moderate(job._id, 'active')}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve
                  </Button>
                )}
                {job.status === 'active' && (
                  <Button size="sm" variant="outline" onClick={() => moderate(job._id, 'paused')}>
                    <PauseCircle className="h-3.5 w-3.5" />
                    Pause
                  </Button>
                )}
                {job.status !== 'rejected' && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-rose-600"
                    onClick={() => moderate(job._id, 'rejected')}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </Button>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  className="text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  onClick={() => remove(job._id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
