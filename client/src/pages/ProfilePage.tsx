import React, { useState } from 'react';
import { Save, Shield } from 'lucide-react';
import type { PublicUser } from '@careerpilot/shared';
import { apiRequest } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Card, Button, Input, Textarea, Avatar, Badge } from '@/components/ui';
import { prettyStatus } from '@/utils/format';

export const ProfilePage: React.FC = () => {
  const { user, updateUserState } = useAuth();
  const { toast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [headline, setHeadline] = useState(user?.headline || '');
  const [location, setLocation] = useState(user?.location || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [skills, setSkills] = useState((user?.skills || []).join(', '));
  const [experienceYears, setExperienceYears] = useState(String(user?.experienceYears || 0));
  const [linkedin, setLinkedin] = useState(user?.links?.linkedin || '');
  const [github, setGithub] = useState(user?.links?.github || '');
  const [portfolio, setPortfolio] = useState(user?.links?.portfolio || '');
  const [companyName, setCompanyName] = useState(user?.company?.name || '');
  const [companyIndustry, setCompanyIndustry] = useState(user?.company?.industry || '');
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  if (!user) return null;

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        name,
        headline,
        location,
        phone,
        bio,
        skills: skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        experienceYears: Number(experienceYears) || 0,
        links: { linkedin, github, portfolio },
      };
      if (user.role === 'recruiter' || user.role === 'admin') {
        payload.company = {
          ...user.company,
          name: companyName,
          industry: companyIndustry,
        };
      }
      const data = await apiRequest<{ user: PublicUser }>('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      updateUserState(data.user);
      toast('success', 'Profile saved successfully');
    } catch (err) {
      toast('error', 'Failed to update profile', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handlePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingPw(true);
    try {
      await apiRequest('/auth/password', {
        method: 'PATCH',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      toast('success', 'Password updated');
    } catch (err) {
      toast('error', 'Password update failed', (err as Error).message);
    } finally {
      setChangingPw(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-4">
        <Avatar name={user.name} size="lg" />
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{user.name}</h1>
            <Badge variant="info">{prettyStatus(user.role)}</Badge>
          </div>
          <p className="text-sm text-slate-500">{user.email}</p>
        </div>
      </div>

      <Card className="p-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
          Profile Details
        </h2>
        <form onSubmit={saveProfile} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">Full Name</label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Headline</label>
              <Input
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Full-Stack Software Engineer"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">Location</label>
              <Input value={location} onChange={(e) => setLocation(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Phone</label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Years of Experience</label>
              <Input
                type="number"
                min={0}
                max={60}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Bio</label>
            <Textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Skills (comma-separated)</label>
            <Input
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="React, TypeScript, Node.js, MongoDB"
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">LinkedIn URL</label>
              <Input value={linkedin} onChange={(e) => setLinkedin(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">GitHub URL</label>
              <Input value={github} onChange={(e) => setGithub(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Portfolio URL</label>
              <Input value={portfolio} onChange={(e) => setPortfolio(e.target.value)} />
            </div>
          </div>

          {(user.role === 'recruiter' || user.role === 'admin') && (
            <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="mb-1 block text-xs font-semibold">Company Name</label>
                <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Industry</label>
                <Input value={companyIndustry} onChange={(e) => setCompanyIndustry(e.target.value)} />
              </div>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" />
              Save Profile
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <Shield className="h-4 w-4 text-brand-600" />
          Change Password
        </h2>
        <form onSubmit={handlePassword} className="grid sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="mb-1 block text-xs font-semibold">Current Password</label>
            <Input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">New Password (8+ chars)</label>
            <Input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <Button type="submit" variant="outline" loading={changingPw}>
            Update Password
          </Button>
        </form>
      </Card>
    </div>
  );
};
