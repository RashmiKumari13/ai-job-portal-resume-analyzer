import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { SeekerDashboardPage } from '@/pages/SeekerDashboardPage';
import { JobsPage } from '@/pages/JobsPage';
import { JobDetailPage } from '@/pages/JobDetailPage';
import { ResumesPage } from '@/pages/ResumesPage';
import { AnalyzerPage } from '@/pages/AnalyzerPage';
import { MatchesPage } from '@/pages/MatchesPage';
import { ApplicationsPage } from '@/pages/ApplicationsPage';
import { SavedJobsPage } from '@/pages/SavedJobsPage';
import { RecruiterDashboardPage } from '@/pages/RecruiterDashboardPage';
import { RecruiterJobsPage } from '@/pages/RecruiterJobsPage';
import { RecruiterApplicantsPage } from '@/pages/RecruiterApplicantsPage';
import { AdminDashboardPage } from '@/pages/AdminDashboardPage';
import { AdminUsersPage } from '@/pages/AdminUsersPage';
import { AdminJobsPage } from '@/pages/AdminJobsPage';
import { ProfilePage } from '@/pages/ProfilePage';

export const App: React.FC = () => (
  <Routes>
    {/* Public */}
    <Route path="/" element={<LandingPage />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />

    {/* Shared App Shell */}
    <Route element={<AppLayout />}>
      {/* Job board accessible within app shell (public read supported by API) */}
      <Route path="/jobs" element={<JobsPage />} />
      <Route path="/jobs/:id" element={<JobDetailPage />} />

      {/* Job Seeker */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute roles={['job_seeker']}>
            <SeekerDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/resumes"
        element={
          <ProtectedRoute roles={['job_seeker']}>
            <ResumesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/analyzer"
        element={
          <ProtectedRoute roles={['job_seeker']}>
            <AnalyzerPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/analyzer/:analysisId"
        element={
          <ProtectedRoute roles={['job_seeker']}>
            <AnalyzerPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/matches"
        element={
          <ProtectedRoute roles={['job_seeker']}>
            <MatchesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/applications"
        element={
          <ProtectedRoute roles={['job_seeker']}>
            <ApplicationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/saved"
        element={
          <ProtectedRoute roles={['job_seeker']}>
            <SavedJobsPage />
          </ProtectedRoute>
        }
      />

      {/* Recruiter */}
      <Route
        path="/recruiter"
        element={
          <ProtectedRoute roles={['recruiter', 'admin']}>
            <RecruiterDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/recruiter/jobs"
        element={
          <ProtectedRoute roles={['recruiter', 'admin']}>
            <RecruiterJobsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/recruiter/applicants"
        element={
          <ProtectedRoute roles={['recruiter', 'admin']}>
            <RecruiterApplicantsPage />
          </ProtectedRoute>
        }
      />

      {/* Admin */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute roles={['admin']}>
            <AdminDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute roles={['admin']}>
            <AdminUsersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/jobs"
        element={
          <ProtectedRoute roles={['admin']}>
            <AdminJobsPage />
          </ProtectedRoute>
        }
      />

      {/* Profile (all authenticated users) */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />
    </Route>

    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default App;
