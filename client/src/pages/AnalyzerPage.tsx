import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Sparkles,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileText,
  ArrowRight,
  Cpu,
} from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  Tooltip,
} from 'recharts';
import type { ResumeAnalysisDTO, ResumeDTO, JobDTO } from '@careerpilot/shared';
import { apiRequest } from '@/services/api';
import { useToast } from '@/contexts/ToastContext';
import {
  Card,
  Button,
  Badge,
  ScoreRing,
  ProgressBar,
  Select,
  Textarea,
  EmptyState,
  PageLoader,
} from '@/components/ui';
import { formatDate, getScoreBadgeVariant, prettyStatus } from '@/utils/format';

export const AnalyzerPage: React.FC = () => {
  const { analysisId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [analyses, setAnalyses] = useState<ResumeAnalysisDTO[]>([]);
  const [selected, setSelected] = useState<ResumeAnalysisDTO | null>(null);
  const [resumes, setResumes] = useState<ResumeDTO[]>([]);
  const [jobs, setJobs] = useState<JobDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [resumeId, setResumeId] = useState('');
  const [jobId, setJobId] = useState('');
  const [customJD, setCustomJD] = useState('');
  const [running, setRunning] = useState(false);

  const loadAll = async () => {
    try {
      const [aData, rData, jData] = await Promise.all([
        apiRequest<{ items: ResumeAnalysisDTO[] }>('/resumes/analyses/my'),
        apiRequest<{ items: ResumeDTO[] }>('/resumes'),
        apiRequest<{ items: JobDTO[] }>('/jobs?limit=50'),
      ]);
      setAnalyses(aData.items);
      setResumes(rData.items);
      setJobs(jData.items);

      if (rData.items[0] && !resumeId) setResumeId(rData.items[0]._id);

      if (analysisId) {
        const match = aData.items.find((x) => x._id === analysisId);
        if (match) setSelected(match);
        else {
          const single = await apiRequest<{ analysis: ResumeAnalysisDTO }>(
            `/resumes/analyses/${analysisId}`,
          );
          setSelected(single.analysis);
        }
      } else if (aData.items.length > 0) {
        setSelected(aData.items[0]);
      }
    } catch (err) {
      toast('error', 'Failed to load analyses', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [analysisId]);

  const handleRunNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resumeId) {
      toast('info', 'Upload a resume first');
      return navigate('/resumes');
    }
    setRunning(true);
    try {
      const payload: Record<string, string | null> = {};
      if (jobId === 'custom') {
        payload.customJobDescription = customJD;
      } else if (jobId) {
        payload.jobId = jobId;
      }
      const data = await apiRequest<{ analysis: ResumeAnalysisDTO }>(
        `/resumes/analyze/${resumeId}`,
        { method: 'POST', body: JSON.stringify(payload) },
      );
      setAnalyses((prev) => [data.analysis, ...prev]);
      setSelected(data.analysis);
      toast('success', `ATS Scan Complete: ${data.analysis.overallScore}/100`);
      navigate(`/analyzer/${data.analysis._id}`, { replace: true });
    } catch (err) {
      toast('error', 'Analysis failed', (err as Error).message);
    } finally {
      setRunning(false);
    }
  };

  if (loading) return <PageLoader />;

  const radarData = selected
    ? [
        { metric: 'Skills', score: selected.breakdown.skillsScore },
        { metric: 'Keywords', score: selected.breakdown.keywordScore },
        { metric: 'Sections', score: selected.breakdown.sectionScore },
        { metric: 'Formatting', score: selected.breakdown.formattingScore },
        { metric: 'Impact', score: selected.breakdown.impactScore },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          AI Resume ATS Analyzer
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Deterministic scoring across skills, keywords, sections, formatting, and quantified impact — with optional Gemini enhancement.
        </p>
      </div>

      {/* Quick Scanner Form */}
      <Card className="p-5">
        <form onSubmit={handleRunNew} className="space-y-4">
          <div className="grid gap-3 md:grid-cols-12 items-end">
            <div className="md:col-span-4">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Resume
              </label>
              <Select value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
                {resumes.length === 0 && <option value="">No resumes uploaded</option>}
                {resumes.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.fileName}
                  </option>
                ))}
              </Select>
            </div>
            <div className="md:col-span-5">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Compare Against
              </label>
              <Select value={jobId} onChange={(e) => setJobId(e.target.value)}>
                <option value="">General ATS Readiness</option>
                <option value="custom">Paste Custom Job Description…</option>
                {jobs.map((j) => (
                  <option key={j._id} value={j._id}>
                    {j.title} — {j.company}
                  </option>
                ))}
              </Select>
            </div>
            <div className="md:col-span-3">
              <Button type="submit" loading={running} className="w-full">
                <Sparkles className="h-4 w-4" />
                Run New Scan
              </Button>
            </div>
          </div>

          {jobId === 'custom' && (
            <Textarea
              rows={4}
              required
              value={customJD}
              onChange={(e) => setCustomJD(e.target.value)}
              placeholder="Paste the target job description here (requirements, skills, responsibilities)..."
            />
          )}
        </form>
      </Card>

      {!selected ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="No ATS reports yet"
          description="Upload a PDF or DOCX resume to generate your first compatibility report."
          action={
            <Link to="/resumes">
              <Button>
                Upload Resume <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Main Report */}
          <div className="lg:col-span-8 space-y-6">
            <Card className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={selected.aiEnhanced ? 'info' : 'neutral'} className="gap-1">
                      <Cpu className="h-3 w-3" />
                      {selected.aiEnhanced ? 'Deterministic + Gemini AI' : 'Deterministic ATS Engine'}
                    </Badge>
                    <span className="text-xs text-slate-400">{formatDate(selected.createdAt)}</span>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    {selected.resumeFileName || 'Resume Report'}
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {selected.jobTitle
                      ? `Targeted for: ${selected.jobTitle}${selected.jobCompany ? ` · ${selected.jobCompany}` : ''}`
                      : 'General ATS Readiness Audit'}
                  </p>
                </div>
                <ScoreRing
                  score={selected.overallScore}
                  size={120}
                  strokeWidth={11}
                  label="ATS Score"
                />
              </div>

              {selected.aiSummary && (
                <div className="mb-6 rounded-xl bg-brand-50/70 border border-brand-200/60 p-4 text-sm text-slate-700 dark:bg-brand-950/30 dark:border-brand-800/60 dark:text-slate-200 leading-relaxed">
                  {selected.aiSummary}
                </div>
              )}

              {/* Breakdown Grid + Radar */}
              <div className="grid gap-6 md:grid-cols-2 items-center">
                <div className="space-y-3.5">
                  {[
                    { label: 'Skills Match', val: selected.breakdown.skillsScore },
                    { label: 'Keyword Alignment', val: selected.breakdown.keywordScore },
                    { label: 'Section Completeness', val: selected.breakdown.sectionScore },
                    { label: 'Formatting & Contact', val: selected.breakdown.formattingScore },
                    { label: 'Impact & Action Verbs', val: selected.breakdown.impactScore },
                  ].map((item) => (
                    <div key={item.label}>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                        <span className="text-slate-900 dark:text-white">{item.val}/100</span>
                      </div>
                      <ProgressBar value={item.val} />
                    </div>
                  ))}
                </div>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="#cbd5e1" />
                      <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Radar
                        name="Score"
                        dataKey="score"
                        stroke="#2563EB"
                        fill="#3B82F6"
                        fillOpacity={0.35}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </Card>

            {/* Skills & Keywords */}
            <div className="grid gap-6 md:grid-cols-2">
              <Card className="p-5 space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Matched Skills ({selected.matchedSkills.length})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {selected.matchedSkills.map((s) => (
                    <Badge key={s} variant="success">
                      {s}
                    </Badge>
                  ))}
                  {selected.matchedSkills.length === 0 && (
                    <span className="text-xs text-slate-400">None detected</span>
                  )}
                </div>

                {selected.missingSkills.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-2.5">
                      <XCircle className="h-4 w-4 text-rose-500" />
                      Missing Skills ({selected.missingSkills.length})
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {selected.missingSkills.map((s) => (
                        <Badge key={s} variant="danger">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </Card>

              <Card className="p-5 space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Keyword Coverage
                </h3>
                <div>
                  <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 mb-2">
                    Found ({selected.matchedKeywords.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.matchedKeywords.map((k) => (
                      <Badge key={k} variant="neutral">
                        {k}
                      </Badge>
                    ))}
                  </div>
                </div>
                {selected.missingKeywords.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-medium text-amber-600 dark:text-amber-400 mb-2">
                      Consider Adding ({selected.missingKeywords.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {selected.missingKeywords.map((k) => (
                        <Badge key={k} variant="warning">
                          {k}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            </div>

            {/* Sections & Actionable Suggestions */}
            <Card className="p-6 space-y-5">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3">
                  Section Detection
                </h3>
                <div className="flex flex-wrap gap-2">
                  {selected.detectedSections.map((s) => (
                    <Badge key={s} variant="success" className="gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      {prettyStatus(s)}
                    </Badge>
                  ))}
                  {selected.missingSections.map((s) => (
                    <Badge key={s} variant="danger" className="gap-1">
                      <XCircle className="h-3 w-3" />
                      Missing: {prettyStatus(s)}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3">
                  Prioritized Improvement Suggestions
                </h3>
                <div className="space-y-3">
                  {selected.suggestions.map((sug, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800"
                    >
                      <AlertTriangle
                        className={`h-4 w-4 shrink-0 mt-0.5 ${
                          sug.priority === 'high'
                            ? 'text-rose-500'
                            : sug.priority === 'medium'
                              ? 'text-amber-500'
                              : 'text-brand-500'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">
                            {sug.title}
                          </p>
                          <Badge
                            variant={
                              sug.priority === 'high'
                                ? 'danger'
                                : sug.priority === 'medium'
                                  ? 'warning'
                                  : 'info'
                            }
                          >
                            {sug.priority}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                          {sug.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>

          {/* Scan History Sidebar */}
          <div className="lg:col-span-4">
            <Card className="p-5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                Recent Scans ({analyses.length})
              </h3>
              <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
                {analyses.map((a) => (
                  <button
                    key={a._id}
                    onClick={() => {
                      setSelected(a);
                      navigate(`/analyzer/${a._id}`, { replace: true });
                    }}
                    className={`w-full rounded-xl border p-3 text-left transition-all ${
                      selected._id === a._id
                        ? 'border-brand-600 bg-brand-50/50 dark:bg-brand-950/30'
                        : 'border-slate-200 hover:border-slate-300 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                        {a.jobTitle || 'General Readiness'}
                      </p>
                      <Badge variant={getScoreBadgeVariant(a.overallScore)}>
                        {a.overallScore}
                      </Badge>
                    </div>
                    <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {a.resumeFileName}
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-400">{formatDate(a.createdAt)}</p>
                  </button>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};
