import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import type { PublicUser } from '@careerpilot/shared';
import { apiRequest } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import {
  Card,
  Input,
  Select,
  Badge,
  Button,
  Avatar,
  PageLoader,
} from '@/components/ui';
import { formatDate, prettyStatus } from '@/utils/format';

export const AdminUsersPage: React.FC = () => {
  const { user: me } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (role !== 'all') qs.set('role', role);
      const data = await apiRequest<{ items: PublicUser[] }>(`/admin/users?${qs.toString()}`);
      setUsers(data.items);
    } catch (err) {
      toast('error', 'Failed to load users', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [search, role]);

  const toggleActive = async (target: PublicUser) => {
    try {
      const data = await apiRequest<{ user: PublicUser }>(`/admin/users/${target._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !target.isActive }),
      });
      setUsers((prev) => prev.map((u) => (u._id === target._id ? data.user : u)));
      toast('success', `${target.name} ${data.user.isActive ? 'activated' : 'deactivated'}`);
    } catch (err) {
      toast('error', 'Update failed', (err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          User Management
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Inspect accounts across all roles and manage access permissions.
        </p>
      </div>

      <Card className="p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or location…"
            className="pl-9"
          />
        </div>
        <div className="sm:w-48">
          <Select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="all">All Roles</option>
            <option value="job_seeker">Job Seekers</option>
            <option value="recruiter">Recruiters</option>
            <option value="admin">Admins</option>
          </Select>
        </div>
      </Card>

      {loading ? (
        <PageLoader />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-navy-800/50">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Location</th>
                <th className="px-5 py-3">Joined</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-slate-50/60 dark:hover:bg-navy-800/30">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar name={u.name} size="sm" />
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{u.name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge variant={u.role === 'admin' ? 'navy' : u.role === 'recruiter' ? 'info' : 'neutral'}>
                      {prettyStatus(u.role)}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">{u.location || '—'}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">{formatDate(u.createdAt)}</td>
                  <td className="px-5 py-3.5">
                    <Badge variant={u.isActive ? 'success' : 'danger'}>
                      {u.isActive ? 'Active' : 'Suspended'}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {u._id !== me?._id && (
                      <Button
                        size="sm"
                        variant={u.isActive ? 'outline' : 'primary'}
                        onClick={() => toggleActive(u)}
                      >
                        {u.isActive ? 'Suspend' : 'Activate'}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
};
