import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Users,
  CheckCircle2,
  Calendar,
  XCircle,
  Download,
  Mail,
} from 'lucide-react';
import type {
  ApplicationDTO,
  ApplicationStatus,
  JobDTO,
  PublicUser,
  ResumeDTO,
} from '@careerpilot/shared';
import { apiRequest, downloadWithAuth } from '@/services/api';
import { useToast } from '@/contexts/ToastContext';
import {
  Card,
  Button,
  Badge,
  Select,
  Input,
  Textarea,
  Modal,
  Avatar,
  EmptyState,
  PageLoader,
} from '@/components/ui';
import {
  formatDate,
  getScoreBadgeVariant,
  getStatusVariant,
  prettyStatus,
} from '@/utils/format';

export const RecruiterApplicantsPage: React.FC = () => {
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [jobs, setJobs] = useState<JobDTO[]>([]);
  const [applicants, setApplicants] = useState<ApplicationDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [jobFilter, setJobFilter] = useState(searchParams.get('jobId') || 'all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [interviewTarget, setInterviewTarget] = useState<ApplicationDTO | null>(null);
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewNote, setInterviewNote] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (jobFilter !== 'all') qs.set('jobId', jobFilter);
      if (statusFilter !== 'all') qs.set('status', statusFilter);

      const [jData, aData] = await Promise.all([
        apiRequest<{ items: JobDTO[] }>('/recruiter/jobs'),
        apiRequest<{ items: ApplicationDTO[] }>(`/recruiter/applicants?${qs.toString()}`),
      ]);
      setJobs(jData.items);
      setApplicants(aData.items);
    } catch (err) {
      toast('error', 'Failed to load applicants', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [jobFilter, statusFilter]);

  const updateStatus = async (
    id: string,
    status: ApplicationStatus,
    extra?: { interviewDate?: string; interviewNote?: string; note?: string },
  ) => {
    setSaving(true);
    try {
      const data = await apiRequest<{ application: ApplicationDTO }>(
        `/recruiter/applications/${id}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status, ...extra }),
        },
      );
      setApplicants((prev) =>
        prev.map((a) => (a._id === id ? data.application : a)),
      );
      toast('success', `Candidate marked as ${prettyStatus(status)}`);
    } catch (err) {
      toast('error', 'Update failed', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const scheduleInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interviewTarget) return;
    await updateStatus(interviewTarget._id, 'interview', {
      interviewDate,
      interviewNote,
      note: 'Interview scheduled',
    });
    setInterviewTarget(null);
    setInterviewDate('');
    setInterviewNote('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Applicant Review
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Candidates are ranked by resume match score. Shortlist, invite to interview, or update statuses.
        </p>
      </div>

      {/* Filters */}
      <Card className="p-4 flex flex-col sm:flex-row gap-3">
        <div className="sm:w-72">
          <Select
            value={jobFilter}
            onChange={(e) => {
              setJobFilter(e.target.value);
              setSearchParams(e.target.value === 'all' ? {} : { jobId: e.target.value });
            }}
          >
            <option value="all">All Jobs</option>
            {jobs.map((j) => (
              <option key={j._id} value={j._id}>
                {j.title}
              </option>
            ))}
          </Select>
        </div>
        <div className="sm:w-56">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="applied">Applied</option>
            <option value="under_review">Under Review</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="interview">Interview</option>
            <option value="offered">Offered</option>
            <option value="rejected">Rejected</option>
          </Select>
        </div>
      </Card>

      {loading ? (
        <PageLoader />
      ) : applicants.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No applicants found"
          description="Try changing your filters or share your open roles to attract more candidates."
        />
      ) : (
        <div className="space-y-4">
          {applicants.map((app) => {
            const candidate = (typeof app.applicantId === 'object'
              ? app.applicantId
              : null) as PublicUser | null;
            const job = (typeof app.jobId === 'object' ? app.jobId : null) as JobDTO | null;
            const resume = (app.resumeId && typeof app.resumeId === 'object'
              ? app.resumeId
              : null) as ResumeDTO | null;

            return (
              <Card key={app._id} className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0">
                    <Avatar name={candidate?.name || 'Candidate'} size="lg" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          {candidate?.name || 'Candidate'}
                        </h3>
                        <Badge variant={getScoreBadgeVariant(app.matchScore)}>
                          {app.matchScore}% Match
                        </Badge>
                        <Badge variant={getStatusVariant(app.status)}>
                          {prettyStatus(app.status)}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {candidate?.headline || 'Applicant'} · Applied for{' '}
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {job?.title}
                        </span>{' '}
                        on {formatDate(app.createdAt)}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        {candidate?.email && (
                          <span className="inline-flex items-center gap-1">
                            <Mail className="h-3.5 w-3.5" />
                            {candidate.email}
                          </span>
                        )}
                        {candidate?.experienceYears !== undefined && (
                          <span>{candidate.experienceYears} yrs exp</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex flex-wrap gap-2 shrink-0">
                    {resume && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          downloadWithAuth(`/resumes/${resume._id}/download`, resume.fileName)
                        }
                      >
                        <Download className="h-3.5 w-3.5" />
                        Resume
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={saving || app.status === 'shortlisted'}
                      onClick={() => updateStatus(app._id, 'shortlisted')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      Shortlist
                    </Button>
                    <Button
                      size="sm"
                      disabled={saving}
                      onClick={() => {
                        setInterviewTarget(app);
                        setInterviewDate('');
                        setInterviewNote('');
                      }}
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      Invite
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      disabled={saving || app.status === 'rejected'}
                      onClick={() => updateStatus(app._id, 'rejected')}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </Button>
                  </div>
                </div>

                {candidate?.skills && candidate.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {candidate.skills.slice(0, 10).map((s) => (
                      <Badge key={s} variant="neutral">
                        {s}
                      </Badge>
                    ))}
                  </div>
                )}

                {app.coverLetter && (
                  <p className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600 dark:bg-navy-800 dark:text-slate-300">
                    <span className="font-semibold text-slate-800 dark:text-white">
                      Cover Note:{' '}
                    </span>
                    {app.coverLetter}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Interview Invite Modal */}
      <Modal
        open={Boolean(interviewTarget)}
        onClose={() => setInterviewTarget(null)}
        title="Schedule Interview Invitation"
        subtitle={
          interviewTarget && typeof interviewTarget.applicantId === 'object'
            ? interviewTarget.applicantId.name
            : undefined
        }
      >
        <form onSubmit={scheduleInterview} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Interview Date</label>
            <Input
              type="date"
              required
              value={interviewDate}
              onChange={(e) => setInterviewDate(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              Details / Meeting Link
            </label>
            <Textarea
              rows={3}
              required
              value={interviewNote}
              onChange={(e) => setInterviewNote(e.target.value)}
              placeholder="45-min technical interview via video call..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setInterviewTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Send Invitation
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
