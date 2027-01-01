import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Users, MapPin, Briefcase } from 'lucide-react';
import type { JobDTO, WorkMode, EmploymentType, ExperienceLevel } from '@careerpilot/shared';
import { apiRequest } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import {
  Card,
  Button,
  Badge,
  Input,
  Select,
  Textarea,
  Modal,
  EmptyState,
  PageLoader,
} from '@/components/ui';
import { formatSalary, getStatusVariant, prettyStatus } from '@/utils/format';

interface JobFormState {
  title: string;
  company: string;
  location: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  salaryMin: string;
  salaryMax: string;
  description: string;
  requirements: string;
  responsibilities: string;
  skills: string;
  status: 'active' | 'paused' | 'closed';
}

const emptyForm = (defaultCompany = ''): JobFormState => ({
  title: '',
  company: defaultCompany,
  location: '',
  workMode: 'hybrid',
  employmentType: 'full-time',
  experienceLevel: 'mid',
  salaryMin: '',
  salaryMax: '',
  description: '',
  requirements: '',
  responsibilities: '',
  skills: '',
  status: 'active',
});

export const RecruiterJobsPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const [jobs, setJobs] = useState<JobDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<JobFormState>(emptyForm(user?.company?.name || ''));
  const [saving, setSaving] = useState(false);

  const loadJobs = async () => {
    try {
      const data = await apiRequest<{ items: JobDTO[] }>('/recruiter/jobs');
      setJobs(data.items);
    } catch (err) {
      toast('error', 'Failed to load job posts', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm(user?.company?.name || ''));
    setModalOpen(true);
  };

  const openEdit = (job: JobDTO) => {
    setEditingId(job._id);
    setForm({
      title: job.title,
      company: job.company,
      location: job.location,
      workMode: job.workMode,
      employmentType: job.employmentType,
      experienceLevel: job.experienceLevel,
      salaryMin: job.salaryMin ? String(job.salaryMin) : '',
      salaryMax: job.salaryMax ? String(job.salaryMax) : '',
      description: job.description,
      requirements: job.requirements.join('\n'),
      responsibilities: job.responsibilities.join('\n'),
      skills: job.skills.join(', '),
      status: (['active', 'paused', 'closed'].includes(job.status)
        ? job.status
        : 'active') as 'active' | 'paused' | 'closed',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        company: form.company,
        location: form.location,
        workMode: form.workMode,
        employmentType: form.employmentType,
        experienceLevel: form.experienceLevel,
        salaryMin: form.salaryMin ? Number(form.salaryMin) : undefined,
        salaryMax: form.salaryMax ? Number(form.salaryMax) : undefined,
        description: form.description,
        requirements: form.requirements
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
        responsibilities: form.responsibilities
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
        skills: form.skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        status: form.status,
      };

      if (editingId) {
        await apiRequest(`/jobs/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        toast('success', 'Job listing updated');
      } else {
        await apiRequest('/jobs', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast('success', 'Job listing published!');
      }
      setModalOpen(false);
      loadJobs();
    } catch (err) {
      toast('error', 'Failed to save job', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this job posting and its applications?')) return;
    await apiRequest(`/jobs/${id}`, { method: 'DELETE' });
    toast('info', 'Job deleted');
    loadJobs();
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Manage Job Posts
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Create, edit, pause, or close your open job listings.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Post New Job
        </Button>
      </div>

      {jobs.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-6 w-6" />}
          title="No jobs posted yet"
          description="Publish your first listing to start receiving matched candidates."
          action={<Button onClick={openCreate}>Create First Job</Button>}
        />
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
                  <span className="text-xs font-medium text-slate-500">{job.company}</span>
                </div>
                <h3 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white">
                  {job.title}
                </h3>
                <p className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {job.location} ({prettyStatus(job.workMode)})
                  </span>
                  <span>{formatSalary(job.salaryMin, job.salaryMax, job.currency)}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-brand-600 dark:text-brand-400">
                    <Users className="h-3.5 w-3.5" />
                    {job.applicantsCount} applicant{job.applicantsCount === 1 ? '' : 's'}
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <Link to={`/recruiter/applicants?jobId=${job._id}`}>
                  <Button variant="outline" size="sm">
                    View Applicants
                  </Button>
                </Link>
                <Button variant="outline" size="sm" onClick={() => openEdit(job)}>
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  onClick={() => handleDelete(job._id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Job Listing' : 'Create New Job Listing'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">Job Title *</label>
              <Input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Senior Full-Stack Engineer"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Company *</label>
              <Input
                required
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                placeholder="Northstar Cloud"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Location *</label>
              <Input
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Remote / Austin, TX"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Work Mode</label>
              <Select
                value={form.workMode}
                onChange={(e) => setForm({ ...form, workMode: e.target.value as WorkMode })}
              >
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">Onsite</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Level</label>
              <Select
                value={form.experienceLevel}
                onChange={(e) =>
                  setForm({ ...form, experienceLevel: e.target.value as ExperienceLevel })
                }
              >
                <option value="entry">Entry</option>
                <option value="mid">Mid</option>
                <option value="senior">Senior</option>
                <option value="lead">Lead</option>
              </Select>
            </div>
          </div>

          <div className="grid sm:grid-cols-4 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Type</label>
              <Select
                value={form.employmentType}
                onChange={(e) =>
                  setForm({ ...form, employmentType: e.target.value as EmploymentType })
                }
              >
                <option value="full-time">Full-time</option>
                <option value="part-time">Part-time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Min Salary ($)</label>
              <Input
                type="number"
                value={form.salaryMin}
                onChange={(e) => setForm({ ...form, salaryMin: e.target.value })}
                placeholder="100000"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Max Salary ($)</label>
              <Input
                type="number"
                value={form.salaryMax}
                onChange={(e) => setForm({ ...form, salaryMax: e.target.value })}
                placeholder="140000"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Status</label>
              <Select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as 'active' | 'paused' | 'closed' })
                }
              >
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="closed">Closed</option>
              </Select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Description *</label>
            <Textarea
              required
              rows={4}
              minLength={20}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the role, team, and technical challenges..."
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Skills (comma-separated)
            </label>
            <Input
              value={form.skills}
              onChange={(e) => setForm({ ...form, skills: e.target.value })}
              placeholder="React, TypeScript, Node.js, MongoDB, Docker"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Requirements (one per line)
              </label>
              <Textarea
                rows={3}
                value={form.requirements}
                onChange={(e) => setForm({ ...form, requirements: e.target.value })}
                placeholder="3+ years experience with React..."
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Responsibilities (one per line)
              </label>
              <Textarea
                rows={3}
                value={form.responsibilities}
                onChange={(e) => setForm({ ...form, responsibilities: e.target.value })}
                placeholder="Lead end-to-end feature delivery..."
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingId ? 'Save Changes' : 'Publish Job'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
