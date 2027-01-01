import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Upload,
  FileText,
  Sparkles,
  Trash2,
  Star,
  Download,
  CheckCircle2,
} from 'lucide-react';
import type { ResumeDTO, JobDTO, ResumeAnalysisDTO } from '@careerpilot/shared';
import { apiRequest, downloadWithAuth } from '@/services/api';
import { useToast } from '@/contexts/ToastContext';
import {
  Card,
  Button,
  Badge,
  Select,
  Modal,
  EmptyState,
  PageLoader,
} from '@/components/ui';
import { formatFileSize, formatDate, getScoreBadgeVariant } from '@/utils/format';

export const ResumesPage: React.FC = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [resumes, setResumes] = useState<ResumeDTO[]>([]);
  const [jobs, setJobs] = useState<JobDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const [analyzeTarget, setAnalyzeTarget] = useState<ResumeDTO | null>(null);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [analyzing, setAnalyzing] = useState(false);

  const loadData = async () => {
    try {
      const [rData, jData] = await Promise.all([
        apiRequest<{ items: ResumeDTO[] }>('/resumes'),
        apiRequest<{ items: JobDTO[] }>('/jobs?limit=50'),
      ]);
      setResumes(rData.items);
      setJobs(jData.items);
    } catch (err) {
      toast('error', 'Failed to load resumes', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const uploadFile = async (file: File) => {
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.pdf') && !lower.endsWith('.docx')) {
      toast('error', 'Unsupported file format', 'Please upload a PDF (.pdf) or Word (.docx) file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast('error', 'File too large', 'Maximum allowed resume size is 5 MB.');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('resume', file);
      const data = await apiRequest<{ resume: ResumeDTO; analysis: ResumeAnalysisDTO }>(
        '/resumes/upload',
        {
          method: 'POST',
          body: formData,
        },
      );
      toast(
        'success',
        'Resume uploaded & analyzed!',
        `ATS readiness score: ${data.analysis.overallScore}/100`,
      );
      await loadData();
    } catch (err) {
      toast('error', 'Upload failed', (err as Error).message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const setPrimary = async (id: string) => {
    await apiRequest(`/resumes/${id}/primary`, { method: 'PATCH' });
    setResumes((prev) => prev.map((r) => ({ ...r, isPrimary: r._id === id })));
    toast('success', 'Primary resume updated');
  };

  const deleteResume = async (id: string) => {
    if (!confirm('Delete this resume and its ATS reports?')) return;
    await apiRequest(`/resumes/${id}`, { method: 'DELETE' });
    toast('info', 'Resume deleted');
    loadData();
  };

  const runAnalysis = async () => {
    if (!analyzeTarget) return;
    setAnalyzing(true);
    try {
      const data = await apiRequest<{ analysis: ResumeAnalysisDTO }>(
        `/resumes/analyze/${analyzeTarget._id}`,
        {
          method: 'POST',
          body: JSON.stringify({ jobId: selectedJobId || null }),
        },
      );
      setAnalyzeTarget(null);
      toast('success', `ATS Report Ready (${data.analysis.overallScore}/100)`);
      navigate(`/analyzer/${data.analysis._id}`);
    } catch (err) {
      toast('error', 'Analysis failed', (err as Error).message);
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          My Resumes
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Upload PDF or DOCX resumes to automatically parse skills, detect sections, and run ATS scoring.
        </p>
      </div>

      {/* Upload Dropzone */}
      <Card
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const file = e.dataTransfer.files?.[0];
          if (file) uploadFile(file);
        }}
        className={`border-2 border-dashed p-10 text-center transition-colors ${
          dragOver
            ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/30'
            : 'border-slate-300 dark:border-slate-700'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) uploadFile(file);
          }}
        />
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
          <Upload className="h-6 w-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Drop your resume here, or click to browse
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Supports text-based PDF (.pdf) and Word (.docx) files up to 5 MB
        </p>
        <Button
          className="mt-5"
          loading={uploading}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="h-4 w-4" />
          Choose Resume File
        </Button>
      </Card>

      {/* Resume List */}
      {resumes.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="No resumes uploaded yet"
          description="Upload your first PDF or DOCX resume to unlock instant ATS scoring and smart job matching."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {resumes.map((r) => (
            <Card key={r._id} className="p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="rounded-xl bg-navy-900 p-2.5 text-white dark:bg-brand-600 shrink-0">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {r.fileName}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatFileSize(r.fileSize)} · Uploaded {formatDate(r.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {r.isPrimary && (
                      <Badge variant="info" className="gap-1">
                        <Star className="h-3 w-3" />
                        Primary
                      </Badge>
                    )}
                    {r.latestScore !== null && r.latestScore !== undefined && (
                      <Badge variant={getScoreBadgeVariant(r.latestScore)}>
                        ATS {r.latestScore}
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Parsed preview */}
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center dark:bg-navy-800/70">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Skills</p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {r.parsedData.skills.length}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Sections</p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {r.parsedData.sections.length}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Words</p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {r.parsedData.wordCount}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {r.parsedData.skills.slice(0, 7).map((s) => (
                    <Badge key={s} variant="neutral">
                      {s}
                    </Badge>
                  ))}
                  {r.parsedData.skills.length > 7 && (
                    <Badge variant="neutral">+{r.parsedData.skills.length - 7} more</Badge>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={() => {
                      setAnalyzeTarget(r);
                      setSelectedJobId('');
                    }}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Analyze ATS
                  </Button>
                  {!r.isPrimary && (
                    <Button size="sm" variant="outline" onClick={() => setPrimary(r._id)}>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Set Primary
                    </Button>
                  )}
                </div>
                <div className="flex gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    title="Download"
                    onClick={() => downloadWithAuth(`/resumes/${r._id}/download`, r.fileName)}
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    title="Delete"
                    className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    onClick={() => deleteResume(r._id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Analyze Modal */}
      <Modal
        open={Boolean(analyzeTarget)}
        onClose={() => setAnalyzeTarget(null)}
        title="Run ATS Resume Analysis"
        subtitle={analyzeTarget?.fileName}
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Target Job (optional)
            </label>
            <Select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
            >
              <option value="">General ATS Readiness Scan (no specific job)</option>
              {jobs.map((j) => (
                <option key={j._id} value={j._id}>
                  {j.title} — {j.company}
                </option>
              ))}
            </Select>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Select a specific role to compare missing skills and exact job description keywords.
            </p>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setAnalyzeTarget(null)}>
              Cancel
            </Button>
            <Button loading={analyzing} onClick={runAnalysis}>
              <Sparkles className="h-4 w-4" />
              Generate Report
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
