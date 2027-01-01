import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, MapPin, Trash2, ArrowRight } from 'lucide-react';
import type { JobDTO } from '@careerpilot/shared';
import { apiRequest } from '@/services/api';
import { useToast } from '@/contexts/ToastContext';
import { Card, Button, Badge, EmptyState, PageLoader } from '@/components/ui';
import { formatSalary } from '@/utils/format';

export const SavedJobsPage: React.FC = () => {
  const { toast } = useToast();
  const [jobs, setJobs] = useState<JobDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ items: JobDTO[] }>('/saved-jobs')
      .then((d) => setJobs(d.items))
      .catch((err) => toast('error', 'Failed to load saved jobs', (err as Error).message))
      .finally(() => setLoading(false));
  }, [toast]);

  const remove = async (id: string) => {
    await apiRequest(`/saved-jobs/${id}`, { method: 'DELETE' });
    setJobs((prev) => prev.filter((j) => j._id !== id));
    toast('info', 'Removed from saved jobs');
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Saved Jobs
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Keep track of favorite roles to review, analyze, and apply later.
        </p>
      </div>

      {jobs.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-6 w-6" />}
          title="No bookmarked jobs yet"
          description="Save roles while browsing the job board to compare them here."
          action={
            <Link to="/jobs">
              <Button>Browse Jobs</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {jobs.map((job) => (
            <Card key={job._id} className="p-5 flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-brand-600 dark:text-brand-400">
                  {job.company}
                </p>
                <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                  {job.title}
                </h3>
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5" />
                  {job.location} · {formatSalary(job.salaryMin, job.salaryMax, job.currency)}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {job.skills.slice(0, 4).map((s) => (
                    <Badge key={s}>{s}</Badge>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                <Link to={`/jobs/${job._id}`}>
                  <Button size="sm">
                    View Role <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
                <Button
                  size="icon"
                  variant="ghost"
                  className="text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  onClick={() => remove(job._id)}
                  title="Remove bookmark"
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
