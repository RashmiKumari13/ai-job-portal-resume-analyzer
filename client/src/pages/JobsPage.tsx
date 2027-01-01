import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  DollarSign,
  SlidersHorizontal,
} from 'lucide-react';
import type { JobDTO, PaginatedResponse } from '@careerpilot/shared';
import { apiRequest } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import {
  Card,
  Input,
  Select,
  Button,
  Badge,
  EmptyState,
  PageLoader,
} from '@/components/ui';
import { formatSalary, getScoreBadgeVariant, timeAgo, prettyStatus } from '@/utils/format';

export const JobsPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const [jobs, setJobs] = useState<JobDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [workMode, setWorkMode] = useState('all');
  const [experienceLevel, setExperienceLevel] = useState('all');
  const [sort, setSort] = useState('newest');

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (location.trim()) params.set('location', location.trim());
      if (workMode !== 'all') params.set('workMode', workMode);
      if (experienceLevel !== 'all') params.set('experienceLevel', experienceLevel);
      params.set('sort', sort);
      params.set('page', String(page));
      params.set('limit', '9');

      const data = await apiRequest<PaginatedResponse<JobDTO>>(`/jobs?${params.toString()}`);
      setJobs(data.items);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err) {
      toast('error', 'Failed to load jobs', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [search, location, workMode, experienceLevel, sort, page, toast]);

  useEffect(() => {
    const t = setTimeout(fetchJobs, 220);
    return () => clearTimeout(t);
  }, [fetchJobs]);

  const toggleSave = async (job: JobDTO) => {
    if (!user) {
      toast('info', 'Please sign in to bookmark jobs');
      return;
    }
    try {
      if (job.isSaved) {
        await apiRequest(`/saved-jobs/${job._id}`, { method: 'DELETE' });
        setJobs((prev) => prev.map((j) => (j._id === job._id ? { ...j, isSaved: false } : j)));
        toast('info', 'Removed from saved jobs');
      } else {
        await apiRequest(`/saved-jobs/${job._id}`, { method: 'POST' });
        setJobs((prev) => prev.map((j) => (j._id === job._id ? { ...j, isSaved: true } : j)));
        toast('success', 'Job saved to bookmarks');
      }
    } catch (err) {
      toast('error', 'Action failed', (err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Explore Open Roles
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {total} active job{total === 1 ? '' : 's'} available
            {user?.role === 'job_seeker' && ' · Ranked with your resume match score'}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Title, skill (e.g. React), or company"
              className="pl-9"
            />
          </div>
          <div className="relative md:col-span-2">
            <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              value={location}
              onChange={(e) => {
                setLocation(e.target.value);
                setPage(1);
              }}
              placeholder="Location"
              className="pl-9"
            />
          </div>
          <div className="md:col-span-2">
            <Select
              value={workMode}
              onChange={(e) => {
                setWorkMode(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Work Modes</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="onsite">Onsite</option>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Select
              value={experienceLevel}
              onChange={(e) => {
                setExperienceLevel(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Levels</option>
              <option value="entry">Entry</option>
              <option value="mid">Mid</option>
              <option value="senior">Senior</option>
              <option value="lead">Lead</option>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Newest First</option>
              {user?.role === 'job_seeker' && <option value="match">Best Match</option>}
              <option value="salary">Highest Salary</option>
              <option value="popular">Most Popular</option>
            </Select>
          </div>
        </div>
      </Card>

      {/* Results */}
      {loading ? (
        <PageLoader />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={<SlidersHorizontal className="h-6 w-6" />}
          title="No matching jobs found"
          description="Try broadening your search keywords or resetting the location and work mode filters."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setSearch('');
                setLocation('');
                setWorkMode('all');
                setExperienceLevel('all');
              }}
            >
              Clear Filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {jobs.map((job) => (
            <Card
              key={job._id}
              className="flex flex-col p-5 hover:border-brand-300 hover:shadow-elevated transition-all dark:hover:border-brand-700"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-brand-600 dark:text-brand-400">
                    {job.company}
                  </p>
                  <Link to={`/jobs/${job._id}`}>
                    <h3 className="mt-1 text-base font-bold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400 line-clamp-1">
                      {job.title}
                    </h3>
                  </Link>
                </div>
                <button
                  onClick={() => toggleSave(job)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-navy-800"
                  title={job.isSaved ? 'Unsave job' : 'Save job'}
                >
                  {job.isSaved ? (
                    <BookmarkCheck className="h-4 w-4 text-brand-600" />
                  ) : (
                    <Bookmark className="h-4 w-4" />
                  )}
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {job.location}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Briefcase className="h-3.5 w-3.5" />
                  {prettyStatus(job.workMode)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <DollarSign className="h-3.5 w-3.5" />
                  {formatSalary(job.salaryMin, job.salaryMax, job.currency)}
                </span>
              </div>

              <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 line-clamp-2 flex-1">
                {job.description}
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {job.skills.slice(0, 4).map((s) => (
                  <Badge key={s} variant="neutral">
                    {s}
                  </Badge>
                ))}
                {job.skills.length > 4 && (
                  <Badge variant="neutral">+{job.skills.length - 4}</Badge>
                )}
              </div>

              <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {job.matchScore !== undefined && (
                    <Badge variant={getScoreBadgeVariant(job.matchScore)}>
                      {job.matchScore}% Match
                    </Badge>
                  )}
                  {job.hasApplied && <Badge variant="success">Applied</Badge>}
                </div>
                <span className="text-[11px] text-slate-400">{timeAgo(job.createdAt)}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </Button>
          <span className="text-xs font-medium text-slate-500 px-3">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
};
