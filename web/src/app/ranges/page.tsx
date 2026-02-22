'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card } from '@/components/Card';
import { Select } from '@/components/Input';
import { Loading } from '@/components/Loading';
import { RangeMatrix } from '@/components/RangeMatrix';
import { BackNav } from '@/components/BackNav';
import { rangesApi } from '@/lib/api';
import { getCachedRange, getAllCachedRanges } from '@/lib/db';
import { useOffline } from '@/hooks/useOffline';
import type { PositionsResponse, RangeMatrixResponse } from '@/lib/types';

export default function RangesPage() {
  const { isOnline } = useOffline();
  const [positions, setPositions] = useState<PositionsResponse | null>(null);
  const [selectedPosition, setSelectedPosition] = useState('');
  const [selectedAction, setSelectedAction] = useState('');
  const [rangeData, setRangeData] = useState<RangeMatrixResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Load positions on mount
  useEffect(() => {
    async function loadPositions() {
      setLoading(true);
      try {
        if (isOnline) {
          const data = await rangesApi.getPositions();
          setPositions(data);
          if (data.positions.length > 0) {
            setSelectedPosition(data.positions[0].position);
            if (data.positions[0].actions.length > 0) {
              setSelectedAction(data.positions[0].actions[0]);
            }
          }
        } else {
          // Load from cache
          const cached = await getAllCachedRanges();
          if (cached.length > 0) {
            const uniquePositions = [...new Set(cached.map((r) => r.position))];
            const positionsData: PositionsResponse = {
              positions: uniquePositions.map((pos) => ({
                position: pos,
                actions: cached.filter((r) => r.position === pos).map((r) => r.action),
              })),
            };
            setPositions(positionsData);
            if (positionsData.positions.length > 0) {
              setSelectedPosition(positionsData.positions[0].position);
              if (positionsData.positions[0].actions.length > 0) {
                setSelectedAction(positionsData.positions[0].actions[0]);
              }
            }
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load positions');
      } finally {
        setLoading(false);
      }
    }
    loadPositions();
  }, [isOnline]);

  // Load range when position/action changes
  useEffect(() => {
    if (!selectedPosition || !selectedAction) return;

    async function loadRange() {
      setLoading(true);
      try {
        if (isOnline) {
          const data = await rangesApi.getMatrix(selectedPosition, selectedAction);
          setRangeData(data);
        } else {
          // Load from cache
          const cached = await getCachedRange(selectedPosition, selectedAction);
          if (cached) {
            setRangeData({
              position: cached.position,
              action: cached.action,
              matrix: cached.matrix,
              labels: ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'],
              total_combos: cached.total_combos,
              percentage: cached.percentage,
            });
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load range');
      } finally {
        setLoading(false);
      }
    }
    loadRange();
  }, [selectedPosition, selectedAction, isOnline]);

  // Get actions for selected position
  const availableActions = useMemo(
    () => positions?.positions.find((p) => p.position === selectedPosition)?.actions || [],
    [positions, selectedPosition]
  );

  // Update action when position changes
  useEffect(() => {
    if (availableActions.length > 0 && !availableActions.includes(selectedAction)) {
      setSelectedAction(availableActions[0]);
    }
  }, [availableActions, selectedAction]);

  if (loading && !positions) {
    return <Loading message="Loading ranges..." />;
  }

  return (
    <div className="space-y-6">
      <BackNav />
      <h1 className="text-2xl font-bold text-white">GTO Ranges</h1>

      {error && (
        <div className="p-3 bg-red-900/50 rounded-lg text-red-300">{error}</div>
      )}

      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <Select
            label="Position"
            value={selectedPosition}
            onChange={(e) => setSelectedPosition(e.target.value)}
            options={
              positions?.positions.map((p) => ({
                value: p.position,
                label: p.position,
              })) || []
            }
          />
          <Select
            label="Action"
            value={selectedAction}
            onChange={(e) => setSelectedAction(e.target.value)}
            options={availableActions.map((a) => ({
              value: a,
              label: a.replace(/_/g, ' '),
            }))}
          />
        </div>

        {loading ? (
          <Loading message="Loading range..." />
        ) : rangeData ? (
          <div className="space-y-4">
            {/* Stats */}
            <div className="flex gap-4 text-sm text-gray-400">
              <span>Combos: {rangeData.total_combos}</span>
              <span>({rangeData.percentage.toFixed(1)}% of hands)</span>
            </div>

            {/* Matrix */}
            <div className="overflow-x-auto">
              <RangeMatrix matrix={rangeData.matrix} labels={rangeData.labels} />
            </div>

            {/* Legend */}
            <div className="flex gap-4 text-sm text-gray-400">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-green-600 rounded" />
                <span>In range</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-gray-800 rounded" />
                <span>Not in range</span>
              </div>
            </div>
            <p className="text-xs text-gray-500">
              Diagonal = pairs, above diagonal = suited, below diagonal = offsuit
            </p>
          </div>
        ) : (
          <p className="text-gray-400">Select a position and action to view the range.</p>
        )}
      </Card>
    </div>
  );
}
