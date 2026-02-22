'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input, TextArea, Select } from '@/components/Input';
import { Loading } from '@/components/Loading';
import { BackNav } from '@/components/BackNav';
import { historyApi } from '@/lib/api';
import type { HandHistoryResponse, HandHistoryStatsResponse } from '@/lib/types';
import { Modal } from '@/components/Modal';
import { Plus, Filter, ChevronDown, ChevronUp } from 'lucide-react';

type View = 'list' | 'stats' | 'create';

export default function HistoryPage() {
  const [view, setView] = useState<View>('list');
  const [histories, setHistories] = useState<HandHistoryResponse[]>([]);
  const [stats, setStats] = useState<HandHistoryStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    result: '',
    position: '',
    tags: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [historiesData, statsData] = await Promise.all([
        historyApi.list({
          result: filters.result || undefined,
          position: filters.position || undefined,
          tags: filters.tags || undefined,
          limit: 50,
        }),
        historyApi.getStats(),
      ]);
      setHistories(historiesData.hands);
      setStats(statsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load history');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading && histories.length === 0) {
    return <Loading message="Loading hand histories..." />;
  }

  return (
    <div className="space-y-6">
      <BackNav />
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">Hand History</h1>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter className="w-4 h-4 mr-1" />
            {showFilters ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </Button>
          <Button onClick={() => setView(view === 'create' ? 'list' : 'create')}>
            {view === 'create' ? 'Cancel' : <><Plus className="w-4 h-4 mr-1" /> New</>}
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-900/50 rounded-lg text-red-300">{error}</div>
      )}

      {/* Filters */}
      {showFilters && view !== 'create' && (
        <Card>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              label="Result"
              value={filters.result}
              onChange={(e) => setFilters({ ...filters, result: e.target.value })}
              options={[
                { value: '', label: 'All Results' },
                { value: 'won', label: 'Won' },
                { value: 'lost', label: 'Lost' },
                { value: 'split', label: 'Split' },
              ]}
            />
            <Select
              label="Position"
              value={filters.position}
              onChange={(e) => setFilters({ ...filters, position: e.target.value })}
              options={[
                { value: '', label: 'All Positions' },
                { value: 'BTN', label: 'BTN' },
                { value: 'CO', label: 'CO' },
                { value: 'MP', label: 'MP' },
                { value: 'UTG', label: 'UTG' },
                { value: 'SB', label: 'SB' },
                { value: 'BB', label: 'BB' },
              ]}
            />
            <Input
              label="Tags"
              placeholder="e.g., bluff, river"
              value={filters.tags}
              onChange={(e) => setFilters({ ...filters, tags: e.target.value })}
            />
          </div>
        </Card>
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
            Hands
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
        <CreateHandForm
          onSuccess={() => {
            loadData();
            setView('list');
          }}
        />
      )}

      {view === 'list' && <HandList histories={histories} onRefresh={loadData} />}

      {view === 'stats' && stats && <HistoryStats stats={stats} />}
    </div>
  );
}

function CreateHandForm({ onSuccess }: { onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    hero_hand: '',
    board: '',
    position: '',
    action_summary: '',
    result: '',
    stake_level: '',
    pot_size: '',
    tags: '',
    notes: '',
    hand_text: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await historyApi.create({
        hero_hand: formData.hero_hand,
        board: formData.board || undefined,
        position: formData.position || undefined,
        action_summary: formData.action_summary || undefined,
        result: formData.result || undefined,
        stake_level: formData.stake_level || undefined,
        pot_size: formData.pot_size ? Number(formData.pot_size) : undefined,
        tags: formData.tags ? formData.tags.split(',').map((t) => t.trim()) : undefined,
        notes: formData.notes || undefined,
        hand_text: formData.hand_text || undefined,
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save hand');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title="Log New Hand">
      {error && (
        <div className="mb-4 p-3 bg-red-900/50 rounded-lg text-red-300">{error}</div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Your Hand"
            placeholder="e.g., As Kh"
            value={formData.hero_hand}
            onChange={(e) => setFormData({ ...formData, hero_hand: e.target.value })}
            required
          />
          <Input
            label="Board"
            placeholder="e.g., Qh Jh 2c 5d 9s"
            value={formData.board}
            onChange={(e) => setFormData({ ...formData, board: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Select
            label="Position"
            value={formData.position}
            onChange={(e) => setFormData({ ...formData, position: e.target.value })}
            options={[
              { value: '', label: 'Select...' },
              { value: 'BTN', label: 'Button' },
              { value: 'CO', label: 'Cutoff' },
              { value: 'MP', label: 'Middle Position' },
              { value: 'UTG', label: 'Under the Gun' },
              { value: 'SB', label: 'Small Blind' },
              { value: 'BB', label: 'Big Blind' },
            ]}
          />
          <Select
            label="Result"
            value={formData.result}
            onChange={(e) => setFormData({ ...formData, result: e.target.value })}
            options={[
              { value: '', label: 'Select...' },
              { value: 'won', label: 'Won' },
              { value: 'lost', label: 'Lost' },
              { value: 'split', label: 'Split' },
            ]}
          />
          <Input
            label="Pot Size"
            type="number"
            placeholder="e.g., 250"
            value={formData.pot_size}
            onChange={(e) => setFormData({ ...formData, pot_size: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Stake Level"
            placeholder="e.g., 1/2"
            value={formData.stake_level}
            onChange={(e) => setFormData({ ...formData, stake_level: e.target.value })}
          />
          <Input
            label="Tags"
            placeholder="e.g., bluff, river, hero call"
            value={formData.tags}
            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
          />
        </div>
        <Input
          label="Action Summary"
          placeholder="e.g., 3bet pot, called flop cbet, raised turn"
          value={formData.action_summary}
          onChange={(e) => setFormData({ ...formData, action_summary: e.target.value })}
        />
        <TextArea
          label="Notes"
          placeholder="What happened? What were you thinking?"
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          rows={3}
        />
        <TextArea
          label="Full Hand History (optional)"
          placeholder="Paste the full hand history here..."
          value={formData.hand_text}
          onChange={(e) => setFormData({ ...formData, hand_text: e.target.value })}
          rows={4}
        />
        <Button type="submit" loading={loading} className="w-full">
          Save Hand
        </Button>
      </form>
    </Card>
  );
}

function HandDetailModal({
  hand,
  onClose,
  onDelete,
}: {
  hand: HandHistoryResponse;
  onClose: () => void;
  onDelete: () => void;
}) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this hand?')) return;
    setDeleting(true);
    try {
      await historyApi.delete(hand.id);
      onDelete();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete hand');
    } finally {
      setDeleting(false);
    }
  };

  const resultColor =
    hand.result === 'won'
      ? 'text-green-400'
      : hand.result === 'lost'
      ? 'text-red-400'
      : 'text-yellow-400';

  return (
    <Modal title="Hand Details" onClose={onClose}>
      {/* Hero section */}
      <div className="p-6 text-center border-b border-gray-700">
        <div className="text-3xl font-mono font-bold text-white mb-2">
          {hand.hero_hand}
        </div>
        {hand.board && (
          <div className="text-xl font-mono text-gray-400">
            {hand.board}
          </div>
        )}
        {hand.result && (
          <div className={`text-2xl font-bold mt-3 ${resultColor}`}>
            {hand.result.charAt(0).toUpperCase() + hand.result.slice(1)}
            {hand.pot_size && ` - $${hand.pot_size}`}
          </div>
        )}
      </div>

      {/* Details */}
      <div className="p-4 space-y-3">
        {hand.position && <DetailRow label="Position" value={hand.position} />}
        {hand.street && <DetailRow label="Street" value={hand.street} />}
        {hand.stake_level && <DetailRow label="Stake" value={hand.stake_level} />}
        {hand.pot_size && <DetailRow label="Pot Size" value={`$${hand.pot_size}`} />}

        {hand.tags.length > 0 && (
          <div className="flex justify-between items-start">
            <span className="text-gray-400">Tags:</span>
            <div className="flex flex-wrap gap-1 justify-end">
              {hand.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 bg-blue-900/50 text-blue-300 rounded text-sm"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {hand.action_summary && (
          <div className="pt-2 border-t border-gray-700">
            <div className="text-sm text-gray-400 mb-1">Action</div>
            <div className="text-white">{hand.action_summary}</div>
          </div>
        )}

        {hand.notes && (
          <div className="pt-2 border-t border-gray-700">
            <div className="text-sm text-gray-400 mb-1">Notes</div>
            <div className="text-white">{hand.notes}</div>
          </div>
        )}

        {hand.hand_text && (
          <div className="pt-2 border-t border-gray-700">
            <div className="text-sm text-gray-400 mb-1">Full Hand History</div>
            <pre className="p-3 bg-gray-900 rounded text-xs text-gray-300 overflow-x-auto whitespace-pre-wrap">
              {hand.hand_text}
            </pre>
          </div>
        )}

        <div className="pt-2 text-xs text-gray-500">
          Recorded: {new Date(hand.created_at).toLocaleString()}
        </div>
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

function HandList({
  histories,
  onRefresh,
}: {
  histories: HandHistoryResponse[];
  onRefresh: () => void;
}) {
  const [selectedHand, setSelectedHand] = useState<HandHistoryResponse | null>(null);

  if (histories.length === 0) {
    return (
      <Card>
        <p className="text-center text-gray-400 py-8">
          No hands recorded yet. Click &quot;New&quot; to log your first hand.
        </p>
      </Card>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {histories.map((hand) => (
          <Card
            key={hand.id}
            className="cursor-pointer hover:border-gray-600 transition-colors"
            onClick={() => setSelectedHand(hand)}
          >
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono font-bold text-white">{hand.hero_hand}</span>
                  {hand.board && (
                    <span className="text-sm text-gray-400 font-mono">| {hand.board}</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 text-sm">
                  {hand.position && (
                    <span className="px-2 py-0.5 bg-gray-700 rounded">{hand.position}</span>
                  )}
                  {hand.street && (
                    <span className="px-2 py-0.5 bg-gray-700 rounded">{hand.street}</span>
                  )}
                  {hand.tags.slice(0, 3).map((tag) => (
                    <span key={tag} className="px-2 py-0.5 bg-blue-900/50 text-blue-300 rounded">
                      {tag}
                    </span>
                  ))}
                  {hand.tags.length > 3 && (
                    <span className="px-2 py-0.5 bg-gray-700 text-gray-400 rounded">
                      +{hand.tags.length - 3}
                    </span>
                  )}
                </div>
              </div>
              <div className="text-right">
                {hand.result && (
                  <span
                    className={`font-medium ${
                      hand.result === 'won'
                        ? 'text-green-400'
                        : hand.result === 'lost'
                        ? 'text-red-400'
                        : 'text-yellow-400'
                    }`}
                  >
                    {hand.result.charAt(0).toUpperCase() + hand.result.slice(1)}
                  </span>
                )}
                {hand.pot_size && (
                  <div className="text-sm text-gray-400">${hand.pot_size}</div>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {selectedHand && (
        <HandDetailModal
          hand={selectedHand}
          onClose={() => setSelectedHand(null)}
          onDelete={() => {
            setSelectedHand(null);
            onRefresh();
          }}
        />
      )}
    </>
  );
}

function HistoryStats({ stats }: { stats: HandHistoryStatsResponse }) {
  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <div className="text-2xl font-bold text-white">{stats.total_hands}</div>
          <div className="text-xs text-gray-400">Total Hands</div>
        </Card>
        <Card>
          <div className="text-2xl font-bold text-green-400">{stats.wins}</div>
          <div className="text-xs text-gray-400">Wins</div>
        </Card>
        <Card>
          <div className="text-2xl font-bold text-red-400">{stats.losses}</div>
          <div className="text-xs text-gray-400">Losses</div>
        </Card>
        <Card>
          <div className="text-2xl font-bold text-white">
            {stats.win_rate.toFixed(0)}%
          </div>
          <div className="text-xs text-gray-400">Win Rate</div>
        </Card>
      </div>

      {/* By position */}
      {stats.by_position.length > 0 && (
        <Card title="Performance by Position">
          <div className="space-y-2">
            {stats.by_position.map((pos) => (
              <div key={pos.position} className="flex justify-between items-center">
                <span className="text-gray-300">{pos.position}</span>
                <div>
                  <span
                    className={`font-medium ${
                      pos.win_rate >= 50 ? 'text-green-400' : 'text-red-400'
                    }`}
                  >
                    {pos.win_rate.toFixed(0)}%
                  </span>
                  <span className="text-sm text-gray-400 ml-2">
                    ({pos.wins}/{pos.total})
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Common tags */}
      {stats.common_tags.length > 0 && (
        <Card title="Common Tags">
          <div className="flex flex-wrap gap-2">
            {stats.common_tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 bg-blue-900/50 text-blue-300 rounded-full text-sm"
              >
                {tag}
              </span>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
