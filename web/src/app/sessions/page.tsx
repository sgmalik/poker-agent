'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input, Select } from '@/components/Input';
import { Loading } from '@/components/Loading';
import { BackNav } from '@/components/BackNav';
import { sessionsApi } from '@/lib/api';
import type { SessionResponse, SessionStatsResponse, BankrollResponse } from '@/lib/types';
import { Modal } from '@/components/Modal';
import { Plus, TrendingUp, TrendingDown, DollarSign, Clock } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

type View = 'list' | 'stats' | 'create';

export default function SessionsPage() {
  const [view, setView] = useState<View>('list');
  const [sessions, setSessions] = useState<SessionResponse[]>([]);
  const [stats, setStats] = useState<SessionStatsResponse | null>(null);
  const [bankroll, setBankroll] = useState<BankrollResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [sessionsData, statsData, bankrollData] = await Promise.all([
        sessionsApi.list({ limit: 50 }),
        sessionsApi.getStats(),
        sessionsApi.getBankroll(),
      ]);
      setSessions(sessionsData.sessions);
      setStats(statsData);
      setBankroll(bankrollData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sessions');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <Loading message="Loading sessions..." />;
  }

  return (
    <div className="space-y-6">
      <BackNav />
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">Session Tracker</h1>
        <Button onClick={() => setView(view === 'create' ? 'list' : 'create')}>
          {view === 'create' ? 'Cancel' : <><Plus className="w-4 h-4 mr-1" /> New</>}
        </Button>
      </div>

      {error && (
        <div className="p-3 bg-red-900/50 rounded-lg text-red-300">{error}</div>
      )}

      {/* Tab navigation */}
      {view !== 'create' && (
        <div className="flex gap-2">
          <button
            onClick={() => setView('list')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors touch-target ${
              view === 'list'
                ? 'bg-green-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            Sessions
          </button>
          <button
            onClick={() => setView('stats')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors touch-target ${
              view === 'stats'
                ? 'bg-green-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            Statistics
          </button>
        </div>
      )}

      {view === 'create' && (
        <CreateSessionForm
          onSuccess={() => {
            loadData();
            setView('list');
          }}
        />
      )}

      {view === 'list' && <SessionList sessions={sessions} onRefresh={loadData} />}

      {view === 'stats' && stats && bankroll && (
        <SessionStats stats={stats} bankroll={bankroll} />
      )}
    </div>
  );
}

function CreateSessionForm({ onSuccess }: { onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    stake_level: '1/2',
    buy_in: '',
    cash_out: '',
    duration_minutes: '',
    hands_played: '',
    location: '',
    game_type: 'NL Hold\'em',
    notes: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await sessionsApi.create({
        date: formData.date,
        stake_level: formData.stake_level,
        buy_in: Number(formData.buy_in),
        cash_out: Number(formData.cash_out),
        duration_minutes: Number(formData.duration_minutes),
        hands_played: formData.hands_played ? Number(formData.hands_played) : undefined,
        location: formData.location || undefined,
        game_type: formData.game_type,
        notes: formData.notes || undefined,
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create session');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title="Log New Session">
      {error && (
        <div className="mb-4 p-3 bg-red-900/50 rounded-lg text-red-300">{error}</div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Date"
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            required
          />
          <Input
            label="Stake Level"
            placeholder="e.g., 1/2, 2/5"
            value={formData.stake_level}
            onChange={(e) => setFormData({ ...formData, stake_level: e.target.value })}
            required
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Buy-in ($)"
            type="number"
            placeholder="e.g., 300"
            value={formData.buy_in}
            onChange={(e) => setFormData({ ...formData, buy_in: e.target.value })}
            required
          />
          <Input
            label="Cash-out ($)"
            type="number"
            placeholder="e.g., 450"
            value={formData.cash_out}
            onChange={(e) => setFormData({ ...formData, cash_out: e.target.value })}
            required
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Duration (minutes)"
            type="number"
            placeholder="e.g., 180"
            value={formData.duration_minutes}
            onChange={(e) => setFormData({ ...formData, duration_minutes: e.target.value })}
            required
          />
          <Input
            label="Hands Played"
            type="number"
            placeholder="e.g., 120 (optional)"
            value={formData.hands_played}
            onChange={(e) => setFormData({ ...formData, hands_played: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Location"
            placeholder="e.g., Bellagio (optional)"
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
          />
          <Select
            label="Game Type"
            value={formData.game_type}
            onChange={(e) => setFormData({ ...formData, game_type: e.target.value })}
            options={[
              { value: 'NL Hold\'em', label: 'NL Hold\'em' },
              { value: 'PLO', label: 'PLO' },
              { value: 'Mixed', label: 'Mixed' },
            ]}
          />
        </div>
        <Input
          label="Notes"
          placeholder="Optional notes about the session..."
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
        />
        <Button type="submit" loading={loading} className="w-full">
          Save Session
        </Button>
      </form>
    </Card>
  );
}

function SessionDetailModal({
  session,
  onClose,
  onDelete,
}: {
  session: SessionResponse;
  onClose: () => void;
  onDelete: () => void;
}) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this session?')) return;
    setDeleting(true);
    try {
      await sessionsApi.delete(session.id);
      onDelete();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete session');
    } finally {
      setDeleting(false);
    }
  };

  const formatDuration = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h}h ${m}m`;
  };

  const formatHourlyRate = (rate: number | undefined) => {
    if (rate === undefined) return 'N/A';
    const sign = rate >= 0 ? '+' : '';
    return `${sign}$${rate.toFixed(2)}/hr`;
  };

  return (
    <Modal title="Session Details" onClose={onClose}>
      {/* Profit/Loss Hero */}
      <div className="p-6 text-center border-b border-gray-700">
        <div
          className={`text-4xl font-bold ${
            session.profit_loss >= 0 ? 'text-green-400' : 'text-red-400'
          }`}
        >
          {session.profit_loss >= 0 ? '+' : ''}${session.profit_loss.toFixed(2)}
        </div>
      </div>

      {/* Details */}
      <div className="p-4 space-y-3">
        <DetailRow label="Date" value={new Date(session.date).toLocaleDateString()} />
        <DetailRow label="Stake" value={session.stake_level} />
        <DetailRow label="Game Type" value={session.game_type} />
        <DetailRow label="Buy-in" value={`$${session.buy_in.toFixed(2)}`} />
        <DetailRow label="Cash-out" value={`$${session.cash_out.toFixed(2)}`} />
        <DetailRow
          label="Profit/Loss"
          value={`${session.profit_loss >= 0 ? '+' : ''}$${session.profit_loss.toFixed(2)}`}
          valueClass={session.profit_loss >= 0 ? 'text-green-400' : 'text-red-400'}
        />
        <DetailRow label="Duration" value={formatDuration(session.duration_minutes)} />
        <DetailRow
          label="Hourly Rate"
          value={formatHourlyRate(session.hourly_rate)}
          valueClass={
            session.hourly_rate !== undefined
              ? session.hourly_rate >= 0
                ? 'text-green-400'
                : 'text-red-400'
              : ''
          }
        />
        {session.location && <DetailRow label="Location" value={session.location} />}
        {session.hands_played && (
          <DetailRow label="Hands Played" value={session.hands_played.toString()} />
        )}
        {session.notes && (
          <div className="pt-2 border-t border-gray-700">
            <div className="text-sm text-gray-400 mb-1">Notes</div>
            <div className="text-white">{session.notes}</div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="p-4 border-t border-gray-700 flex gap-3">
        <Button
          variant="danger"
          onClick={handleDelete}
          loading={deleting}
          className="flex-1"
        >
          Delete
        </Button>
        <Button variant="secondary" onClick={onClose} className="flex-1">
          Close
        </Button>
      </div>
    </Modal>
  );
}

function DetailRow({
  label,
  value,
  valueClass = '',
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-400">{label}:</span>
      <span className={`text-white font-medium ${valueClass}`}>{value}</span>
    </div>
  );
}

function SessionList({
  sessions,
  onRefresh,
}: {
  sessions: SessionResponse[];
  onRefresh: () => void;
}) {
  const [selectedSession, setSelectedSession] = useState<SessionResponse | null>(null);

  if (sessions.length === 0) {
    return (
      <Card>
        <p className="text-center text-gray-400 py-8">
          No sessions recorded yet. Click &quot;New&quot; to log your first session.
        </p>
      </Card>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {sessions.map((session) => (
          <Card
            key={session.id}
            className="cursor-pointer hover:border-gray-600 transition-colors"
            onClick={() => setSelectedSession(session)}
          >
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-white">{session.stake_level}</span>
                  <span className="text-sm text-gray-400">{session.game_type}</span>
                </div>
                <div className="text-sm text-gray-400">
                  {new Date(session.date).toLocaleDateString()} •{' '}
                  {Math.floor(session.duration_minutes / 60)}h {session.duration_minutes % 60}m
                  {session.location && ` • ${session.location}`}
                </div>
              </div>
              <div className="text-right">
                <div
                  className={`text-xl font-bold ${
                    session.profit_loss >= 0 ? 'text-green-400' : 'text-red-400'
                  }`}
                >
                  {session.profit_loss >= 0 ? '+' : ''}${session.profit_loss.toFixed(2)}
                </div>
                {session.hourly_rate !== undefined && (
                  <div className={`text-sm ${
                    session.hourly_rate >= 0 ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {session.hourly_rate >= 0 ? '+' : ''}${session.hourly_rate.toFixed(2)}/hr
                  </div>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {selectedSession && (
        <SessionDetailModal
          session={selectedSession}
          onClose={() => setSelectedSession(null)}
          onDelete={() => {
            setSelectedSession(null);
            onRefresh();
          }}
        />
      )}
    </>
  );
}

function SessionStats({
  stats,
  bankroll,
}: {
  stats: SessionStatsResponse;
  bankroll: BankrollResponse;
}) {
  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-lg ${
                stats.total_profit >= 0 ? 'bg-green-900/50' : 'bg-red-900/50'
              }`}
            >
              {stats.total_profit >= 0 ? (
                <TrendingUp className="w-6 h-6 text-green-400" />
              ) : (
                <TrendingDown className="w-6 h-6 text-red-400" />
              )}
            </div>
            <div>
              <div
                className={`text-xl font-bold ${
                  stats.total_profit >= 0 ? 'text-green-400' : 'text-red-400'
                }`}
              >
                {stats.total_profit >= 0 ? '+' : ''}${stats.total_profit.toFixed(2)}
              </div>
              <div className="text-xs text-gray-400">Total P/L</div>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-900/50">
              <DollarSign className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <div className={`text-xl font-bold ${
                stats.hourly_rate >= 0 ? 'text-green-400' : 'text-red-400'
              }`}>
                {stats.hourly_rate >= 0 ? '+' : ''}${stats.hourly_rate.toFixed(2)}/hr
              </div>
              <div className="text-xs text-gray-400">Hourly Rate</div>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-900/50">
              <Clock className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <div className="text-xl font-bold text-white">
                {stats.total_hours.toFixed(1)}h
              </div>
              <div className="text-xs text-gray-400">Total Hours</div>
            </div>
          </div>
        </Card>
        <Card>
          <div className="text-xl font-bold text-white">{stats.total_sessions}</div>
          <div className="text-xs text-gray-400">Sessions</div>
          <div className="text-sm text-green-400 mt-1">
            {stats.win_rate.toFixed(0)}% win rate
          </div>
        </Card>
      </div>

      {/* Bankroll chart */}
      {bankroll.data_points.length > 0 && (
        <Card title="Bankroll Progression">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={bankroll.data_points}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis
                  dataKey="date"
                  stroke="#9CA3AF"
                  tick={{ fill: '#9CA3AF' }}
                  tickFormatter={(value) =>
                    new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                  }
                />
                <YAxis
                  stroke="#9CA3AF"
                  tick={{ fill: '#9CA3AF' }}
                  tickFormatter={(value) => `$${value}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1F2937',
                    border: '1px solid #374151',
                    borderRadius: '0.5rem',
                  }}
                  labelStyle={{ color: '#9CA3AF' }}
                  formatter={(value: number) => [`$${value.toFixed(2)}`, 'Bankroll']}
                />
                <Line
                  type="monotone"
                  dataKey="cumulative_profit"
                  stroke="#10B981"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* By stake */}
      {stats.by_stake.length > 0 && (
        <Card title="Performance by Stake">
          <div className="space-y-2">
            {stats.by_stake.map((stake) => (
              <div key={stake.stake_level} className="flex justify-between items-center">
                <span className="text-gray-300">{stake.stake_level}</span>
                <div className="text-right">
                  <span
                    className={`font-medium ${
                      stake.profit >= 0 ? 'text-green-400' : 'text-red-400'
                    }`}
                  >
                    {stake.profit >= 0 ? '+' : ''}${stake.profit.toFixed(2)}
                  </span>
                  <span className="text-sm text-gray-400 ml-2">
                    ({stake.sessions} sessions, ${stake.hourly_rate.toFixed(2)}/hr)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
