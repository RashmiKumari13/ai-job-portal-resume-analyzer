import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Target, MapPin, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';
import type { JobMatchDTO, ResumeDTO } from '@careerpilot/shared';
import { apiRequest } from '@/services/api';
import { useToast } from '@/contexts/ToastContext';
import {
  Card,
  Button,
  Badge,
  Select,
  ProgressBar,
  ScoreRing,
  EmptyState,
  PageLoader,
} from '@/components/ui';
import { formatSalary } from '@/utils/format';

export const MatchesPage: React.FC = () => {
  const { toast } = useToast();
  const [matches, setMatches] = useState<JobMatchDTO[]>([]);
  const [resumes, setResumes] = useState<ResumeDTO[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [loading, setLoading] = useState(true);

  const loadMatches = async (resumeId?: string) => {
    setLoading(true);
    try {
      const qs = resumeId ? `?resumeId=${resumeId}` : '';
      const [mData, rData] = await Promise.all([
        apiRequest<{ items: JobMatchDTO[] }>(`/matches${qs}`),
        apiRequest<{ items: ResumeDTO[] }>('/resumes'),
      ]);
      setMatches(mData.items);
      setResumes(rData.items);
      if (!selectedResumeId && rData.items[0]) {
        const primary = rData.items.find((r) => r.isPrimary) || rData.items[0];
        setSelectedResumeId(primary._id);
      }
    } catch (err) {
      toast('error', 'Failed to load matches', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMatches();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Smart Job Matching
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Jobs ranked by compatibility across your skills, resume content, experience, and location.
          </p>
        </div>
        {resumes.length > 0 && (
          <div className="w-full sm:w-72">
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Match Using Resume
            </label>
            <Select
              value={selectedResumeId}
              onChange={(e) => {
                setSelectedResumeId(e.target.value);
                loadMatches(e.target.value);
              }}
            >
              {resumes.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.fileName}
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      {loading ? (
        <PageLoader />
      ) : matches.length === 0 ? (
        <EmptyState
          icon={<Target className="h-6 w-6" />}
          title="No matches found"
          description="Upload a resume or add skills to your profile so we can calculate compatibility scores."
          action={
            <Link to="/resumes">
              <Button>Upload Resume</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {matches.map((m) => (
            <Card key={m.job._id} className="p-5 sm:p-6">
              <div className="flex flex-col md:flex-row md:items-center gap-6">
                <div className="flex items-center gap-4 md:w-32 shrink-0">
                  <ScoreRing score={m.matchScore} size={84} strokeWidth={8} label="Match" />
                </div>

                <div className="flex-1 min-w-0 space-y-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-brand-600 dark:text-brand-400">
                        {m.job.company}
                      </span>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5" />
                        {m.job.location}
                      </span>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs text-slate-500">
                        {formatSalary(m.job.salaryMin, m.job.salaryMax, m.job.currency)}
                      </span>
                    </div>
                    <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                      {m.job.title}
                    </h3>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3 text-xs">
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-500">Skills</span>
                        <span className="font-semibold">{m.skillsMatchScore}%</span>
                      </div>
                      <ProgressBar value={m.skillsMatchScore} />
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-500">Role Fit</span>
                        <span className="font-semibold">{m.keywordMatchScore}%</span>
                      </div>
                      <ProgressBar value={m.keywordMatchScore} />
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-500">Experience</span>
                        <span className="font-semibold">{m.experienceMatchScore}%</span>
                      </div>
                      <ProgressBar value={m.experienceMatchScore} />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {m.matchedSkills.slice(0, 6).map((s) => (
                      <Badge key={s} variant="success" className="gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        {s}
                      </Badge>
                    ))}
                    {m.missingSkills.slice(0, 4).map((s) => (
                      <Badge key={s} variant="warning" className="gap-1">
                        <XCircle className="h-3 w-3" />
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="flex md:flex-col gap-2 shrink-0">
                  <Link to={`/jobs/${m.job._id}`}>
                    <Button className="w-full">
                      {m.job.hasApplied ? 'View Status' : 'View & Apply'}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
