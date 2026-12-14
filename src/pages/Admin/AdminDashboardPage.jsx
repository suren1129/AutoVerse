import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  ArrowRight,
  Bike,
  Building2,
  CarFront,
  CheckCircle2,
  FileEdit,
  PlusCircle,
  RefreshCw,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { fetchAdminDashboard } from '@/services/api/adminApi';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

function StatCard({ label, value, sublabel, icon: Icon, toneClass = 'text-[var(--av-accent-blue-bright)]' }) {
  return (
    <div className="av-surface-panel p-5 flex items-start justify-between gap-4">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
          {label}
        </p>
        <p className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[var(--av-text-primary)]">
          {value}
        </p>
        {sublabel && (
          <p className="mt-1 text-xs text-[var(--av-text-secondary)]">{sublabel}</p>
        )}
      </div>
      <span
        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--av-radius-sm)] bg-[var(--av-bg-elevated)] border border-[var(--av-border-default)] ${toneClass}`}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
    </div>
  );
}

export function AdminDashboardPage() {
  useDocumentTitle('Admin Overview', { noindex: true });

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminDashboard();
      setData(res);
    } catch (err) {
      setError(err?.message || 'Unable to load dashboard analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="av-surface-panel p-5 h-28 animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 av-surface-panel h-80 animate-pulse" />
          <div className="lg:col-span-5 av-surface-panel h-80 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="av-surface-panel p-8 text-center max-w-lg mx-auto" role="alert">
        <AlertCircle className="h-8 w-8 mx-auto text-[var(--av-status-danger)] mb-3" aria-hidden="true" />
        <h1 className="font-display text-xl font-semibold text-white">
          Unable to load dashboard
        </h1>
        <p className="mt-2 text-sm text-[var(--av-text-secondary)]">{error}</p>
        <div className="mt-5 flex justify-center">
          <Button onClick={loadDashboard} variant="secondary" size="sm">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      </div>
    );
  }

  const stats = data?.stats || {};

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--av-accent-ice)] mb-1.5">
            Live Catalog &amp; User Telemetry
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-white">
            Administration Overview
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button onClick={loadDashboard} variant="secondary" size="sm">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </Button>
          <Button to="/admin/vehicles/new" variant="primary" size="sm">
            <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Vehicle</span>
          </Button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Registered Users"
          value={stats.totalUsers ?? 0}
          sublabel="Supabase Auth accounts"
          icon={Users}
        />
        <StatCard
          label="Total Vehicles"
          value={stats.totalVehicles ?? 0}
          sublabel={`${stats.totalCars ?? 0} Cars · ${stats.totalBikes ?? 0} Motorcycles`}
          icon={CarFront}
        />
        <StatCard
          label="Published vs Draft"
          value={stats.publishedVehicles ?? 0}
          sublabel={`${stats.draftVehicles ?? 0} Draft · ${stats.archivedVehicles ?? 0} Archived`}
          icon={CheckCircle2}
          toneClass="text-emerald-400"
        />
        <StatCard
          label="Manufacturers"
          value={stats.totalManufacturers ?? 0}
          sublabel="Active OEM catalog brands"
          icon={Building2}
          toneClass="text-[var(--av-accent-violet-bright)]"
        />
      </div>

      {/* Secondary Type Split */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="av-surface-panel p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CarFront className="h-4 w-4 text-[var(--av-accent-blue-bright)]" aria-hidden="true" />
            <span className="text-xs text-[var(--av-text-secondary)]">Four-Wheelers (Cars)</span>
          </div>
          <span className="font-mono text-sm font-semibold text-white">{stats.totalCars ?? 0}</span>
        </div>
        <div className="av-surface-panel p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Bike className="h-4 w-4 text-[var(--av-accent-violet-bright)]" aria-hidden="true" />
            <span className="text-xs text-[var(--av-text-secondary)]">Two-Wheelers (Bikes)</span>
          </div>
          <span className="font-mono text-sm font-semibold text-white">{stats.totalBikes ?? 0}</span>
        </div>
        <div className="av-surface-panel p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileEdit className="h-4 w-4 text-amber-300" aria-hidden="true" />
            <span className="text-xs text-[var(--av-text-secondary)]">Pending Drafts</span>
          </div>
          <span className="font-mono text-sm font-semibold text-white">{stats.draftVehicles ?? 0}</span>
        </div>
      </div>

      {/* Visualization + Recent Users */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 av-surface-panel p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Catalog Distribution by Category
              </h2>
              <p className="text-xs text-[var(--av-text-secondary)]">
                Live breakdown of seeded &amp; CMS-managed vehicles
              </p>
            </div>
            <Link
              to="/admin/vehicles"
              className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--av-accent-ice)] hover:underline"
            >
              <span>Manage Catalog</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>

          {data?.categoryBreakdown?.length > 0 ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.categoryBreakdown} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis
                    dataKey="category"
                    tick={{ fill: '#9ca3af', fontSize: 11 }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#9ca3af', fontSize: 11 }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0e1118',
                      borderColor: 'rgba(255,255,255,0.12)',
                      borderRadius: '8px',
                      color: '#f5f7fa',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="cars" name="Cars" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="bikes" name="Motorcycles" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-[var(--av-text-secondary)] py-12 text-center">
              No vehicles found in catalog.
            </p>
          )}
        </div>

        {/* Recent Registrations */}
        <div className="lg:col-span-5 av-surface-panel p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-white">
              Recent Registrations
            </h2>
            <Link
              to="/admin/users"
              className="font-mono text-[11px] text-[var(--av-accent-ice)] hover:underline"
            >
              View All
            </Link>
          </div>

          {data?.recentUsers?.length > 0 ? (
            <div className="divide-y divide-[var(--av-border-subtle)] flex-1">
              {data.recentUsers.map((u) => (
                <div key={u.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{u.fullName}</p>
                    <p className="text-xs text-[var(--av-text-secondary)] truncate">{u.email}</p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <Badge tone={u.emailConfirmed ? 'success' : 'neutral'}>
                      {u.emailConfirmed ? 'Verified' : 'Pending'}
                    </Badge>
                    <p className="font-mono text-[10px] text-[var(--av-text-muted)]">
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN') : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--av-text-secondary)] py-12 text-center">
              No registered users found yet.
            </p>
          )}
        </div>
      </div>

      {/* Recent Admin Audit Activity */}
      <div className="av-surface-panel p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Recent Administrative Activity
            </h2>
            <p className="text-xs text-[var(--av-text-secondary)]">
              Server-recorded vehicle, manufacturer, user, and email campaign actions
            </p>
          </div>
          <Link
            to="/admin/activity"
            className="font-mono text-[11px] text-[var(--av-accent-ice)] hover:underline"
          >
            Full Audit Log →
          </Link>
        </div>

        {data?.recentActivity?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--av-border-subtle)] font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
                  <th className="pb-3 pr-4">Action</th>
                  <th className="pb-3 pr-4">Target</th>
                  <th className="pb-3 pr-4">Actor</th>
                  <th className="pb-3">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--av-border-subtle)]">
                {data.recentActivity.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 font-mono text-[11px] text-[var(--av-accent-ice)]">
                      {log.action}
                    </td>
                    <td className="py-3 pr-4 text-white">
                      {log.entity_label || log.entity_type}
                    </td>
                    <td className="py-3 pr-4 text-[var(--av-text-secondary)]">
                      {log.actor_email || 'system'}
                    </td>
                    <td className="py-3 font-mono text-[11px] text-[var(--av-text-muted)]">
                      {new Date(log.created_at).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-[var(--av-text-secondary)] py-6">
            No administrative actions recorded yet. Audit events appear automatically as you create, publish, or update records.
          </p>
        )}
      </div>
    </div>
  );
}

export default AdminDashboardPage;
