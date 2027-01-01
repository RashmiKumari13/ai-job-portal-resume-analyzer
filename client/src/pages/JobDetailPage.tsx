import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Briefcase,
  DollarSign,
  Bookmark,
  BookmarkCheck,
  Sparkles,
  CheckCircle2,
  XCircle,
  Send,
} from 'lucide-react';
import type { JobDTO, JobMatchDTO, ResumeDTO, ResumeAnalysisDTO } from '@careerpilot/shared';
import { apiRequest } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import {
  Card,
  Button,
  Badge,
  Modal,
  Select,
  Textarea,
  ScoreRing,
  PageLoader,
} from '@/components/ui';
import { formatSalary, formatDate, prettyStatus } from '@/utils/format';

export const JobDetailPage: React.FC = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [job, setJob] = useState<JobDTO | null>(null);
  const [match, setMatch] = useState<Omit<JobMatchDTO, 'job'> | null>(null);
  const [resumes, setResumes] = useState<ResumeDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [applyOpen, setApplyOpen] = useState(false);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await apiRequest<{
          job: JobDTO;
          matchDetails: Omit<JobMatchDTO, 'job'> | null;
        }>(`/jobs/${id}`);
        setJob(data.job);
        setMatch(data.matchDetails);

        if (user?.role === 'job_seeker') {
          const resData = await apiRequest<{ items: ResumeDTO[] }>('/resumes');
          setResumes(resData.items);
          const primary = resData.items.find((r) => r.isPrimary) || resData.items[0];
          if (primary) setSelectedResumeId(primary._id);
        }
      } catch (err) {
        toast('error', 'Failed to load job', (err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, user, toast]);

  if (loading) return <PageLoader />;
  if (!job) {
    return (
      <Card className="p-10 text-center">
        <p className="text-sm text-slate-500">Job listing not found.</p>
        <Link to="/jobs" className="mt-4 inline-block">
          <Button variant="outline">Back to Jobs</Button>
        </Link>
      </Card>
    );
  }

  const toggleSave = async () => {
    if (!user) return navigate('/login');
    if (job.isSaved) {
      await apiRequest(`/saved-jobs/${job._id}`, { method: 'DELETE' });
      setJob({ ...job, isSaved: false });
      toast('info', 'Removed from saved jobs');
    } else {
      await apiRequest(`/saved-jobs/${job._id}`, { method: 'POST' });
      setJob({ ...job, isSaved: true });
      toast('success', 'Saved job');
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/applications', {
        method: 'POST',
        body: JSON.stringify({
          jobId: job._id,
          resumeId: selectedResumeId || null,
          coverLetter,
        }),
      });
      setJob({ ...job, hasApplied: true, applicantsCount: job.applicantsCount + 1 });
      setApplyOpen(false);
      toast('success', 'Application submitted!', `You applied to ${job.company}.`);
    } catch (err) {
      toast('error', 'Application failed', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const runTargetedAnalysis = async () => {
    if (!user) return navigate('/login');
    if (!selectedResumeId) {
      toast('info', 'Upload a resume first to run targeted ATS analysis');
      return navigate('/resumes');
    }
    setAnalyzing(true);
    try {
      const data = await apiRequest<{ analysis: ResumeAnalysisDTO }>(
        `/resumes/analyze/${selectedResumeId}`,
        {
          method: 'POST',
          body: JSON.stringify({ jobId: job._id }),
        },
      );
      toast('success', `ATS Analysis Ready: ${data.analysis.overallScore}/100`);
      navigate(`/analyzer/${data.analysis._id}`);
    } catch (err) {
      toast('error', 'Analysis failed', (err as Error).message);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        to="/jobs"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-600 dark:text-slate-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Jobs
      </Link>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Detail */}
        <div className="lg:col-span-8 space-y-6">
          <Card className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <Badge variant="info" className="mb-2">
                  {job.company}
                </Badge>
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  {job.title}
                </h1>
                <div className="mt-3 flex flex-wrap gap-3 text-sm text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" />
                    {job.location}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Briefcase className="h-4 w-4" />
                    {prettyStatus(job.workMode)} · {prettyStatus(job.employmentType)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <DollarSign className="h-4 w-4" />
                    {formatSalary(job.salaryMin, job.salaryMax, job.currency)}
                  </span>
                </div>
              </div>
              <Badge variant={job.status === 'active' ? 'success' : 'warning'}>
                {prettyStatus(job.status)}
              </Badge>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              {user?.role === 'job_seeker' && (
                <>
                  <Button
                    disabled={job.hasApplied || job.status !== 'active'}
                    onClick={() => setApplyOpen(true)}
                  >
                    <Send className="h-4 w-4" />
                    {job.hasApplied ? 'Already Applied' : 'Apply Now'}
                  </Button>
                  <Button variant="outline" loading={analyzing} onClick={runTargetedAnalysis}>
                    <Sparkles className="h-4 w-4" />
                    Analyze My Resume vs Job
                  </Button>
                </>
              )}
              {!user && (
                <Link to="/login">
                  <Button>Sign in to Apply</Button>
                </Link>
              )}
              {user && (
                <Button variant="outline" onClick={toggleSave}>
                  {job.isSaved ? (
                    <>
                      <BookmarkCheck className="h-4 w-4 text-brand-600" />
                      Saved
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-4 w-4" />
                      Save Job
                    </>
                  )}
                </Button>
              )}
            </div>

            <div className="mt-8 space-y-6">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white mb-2">
                  About the Role
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {job.description}
                </p>
              </div>

              {job.requirements.length > 0 && (
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white mb-2">
                    Requirements
                  </h2>
                  <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
                    {job.requirements.map((req, idx) => (
                      <li key={idx}>{req}</li>
                    ))}
                  </ul>
                </div>
              )}

              {job.responsibilities.length > 0 && (
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white mb-2">
                    Responsibilities
                  </h2>
                  <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
                    {job.responsibilities.map((res, idx) => (
                      <li key={idx}>{res}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">
                  Key Skills
                </h2>
                <div className="flex flex-wrap gap-2">
                  {job.skills.map((s) => (
                    <Badge key={s} variant="neutral">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Match Sidebar */}
        <div className="lg:col-span-4 space-y-6">
          {match && (
            <Card className="p-6">
              <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
                Your Compatibility Score
              </h2>
              <div className="flex flex-col items-center text-center">
                <ScoreRing score={match.matchScore} size={132} strokeWidth={12} label="Match" />
                <div className="mt-4 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                  {match.reasons.map((r, i) => (
                    <p key={i}>• {r}</p>
                  ))}
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <div>
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2 flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Matched Skills ({match.matchedSkills.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {match.matchedSkills.map((s) => (
                      <Badge key={s} variant="success">
                        {s}
                      </Badge>
                    ))}
                    {match.matchedSkills.length === 0 && (
                      <span className="text-xs text-slate-400">No overlapping skills yet</span>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-2 flex items-center gap-1">
                    <XCircle className="h-3.5 w-3.5" />
                    Missing Skills ({match.missingSkills.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {match.missingSkills.map((s) => (
                      <Badge key={s} variant="warning">
                        {s}
                      </Badge>
                    ))}
                    {match.missingSkills.length === 0 && (
                      <span className="text-xs text-emerald-600">You cover every listed skill!</span>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          )}

          <Card className="p-6 text-sm space-y-3">
            <h3 className="font-bold text-slate-900 dark:text-white">Role Summary</h3>
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Experience</span>
              <span className="font-medium text-slate-900 dark:text-white">
                {prettyStatus(job.experienceLevel)}
              </span>
            </div>
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Applicants</span>
              <span className="font-medium text-slate-900 dark:text-white">
                {job.applicantsCount}
              </span>
            </div>
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Posted</span>
              <span className="font-medium text-slate-900 dark:text-white">
                {formatDate(job.createdAt)}
              </span>
            </div>
          </Card>
        </div>
      </div>

      {/* Apply Modal */}
      <Modal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        title={`Apply for ${job.title}`}
        subtitle={job.company}
      >
        <form onSubmit={handleApply} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Select Resume
            </label>
            {resumes.length > 0 ? (
              <Select
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
              >
                {resumes.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.fileName} {r.isPrimary ? '(Primary)' : ''}
                  </option>
                ))}
              </Select>
            ) : (
              <p className="text-xs text-amber-600">
                No resume uploaded yet — you can apply with your profile skills, or{' '}
                <Link to="/resumes" className="underline">
                  upload a resume first
                </Link>
                .
              </p>
            )}
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Cover Letter / Short Note
            </label>
            <Textarea
              rows={5}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Briefly share why you're excited about this role and highlight relevant impact..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setApplyOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Submit Application
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
