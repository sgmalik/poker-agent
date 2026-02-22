'use client';

import { useState } from 'react';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input, TextArea } from '@/components/Input';
import { BackNav } from '@/components/BackNav';
import { handsApi } from '@/lib/api';
import type { EvaluateResponse, EquityResponse, AnalyzeResponse } from '@/lib/types';

type Tab = 'evaluate' | 'equity' | 'analyze';

export default function HandsPage() {
  const [activeTab, setActiveTab] = useState<Tab>('evaluate');

  return (
    <div className="space-y-6">
      <BackNav />
      <h1 className="text-2xl font-bold text-white">Hand Evaluator</h1>

      {/* Tab navigation */}
      <div className="flex gap-2">
        {(['evaluate', 'equity', 'analyze'] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors touch-target ${
              activeTab === tab
                ? 'bg-green-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {activeTab === 'evaluate' && <EvaluateForm />}
      {activeTab === 'equity' && <EquityForm />}
      {activeTab === 'analyze' && <AnalyzeForm />}
    </div>
  );
}

function EvaluateForm() {
  const [heroHand, setHeroHand] = useState('');
  const [board, setBoard] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<EvaluateResponse | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await handsApi.evaluate({ hero_hand: heroHand, board });
      setResult(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to evaluate hand');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title="Evaluate Hand Strength">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Your Hand"
          placeholder="e.g., As Kh"
          value={heroHand}
          onChange={(e) => setHeroHand(e.target.value)}
          required
        />
        <Input
          label="Board"
          placeholder="e.g., Qh Jh 2c (optional)"
          value={board}
          onChange={(e) => setBoard(e.target.value)}
        />
        <Button type="submit" loading={loading}>
          Evaluate
        </Button>
      </form>

      {error && (
        <div className="mt-4 p-3 bg-red-900/50 rounded-lg text-red-300">{error}</div>
      )}

      {result && (
        <div className="mt-4 p-4 bg-gray-700/50 rounded-lg space-y-2">
          <div className="flex justify-between">
            <span className="text-gray-400">Hand Class:</span>
            <span className="text-white font-semibold">{result.hand_class}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Rank:</span>
            <span className="text-white">{result.rank}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Description:</span>
            <span className="text-white">{result.description}</span>
          </div>
        </div>
      )}
    </Card>
  );
}

function EquityForm() {
  const [heroHand, setHeroHand] = useState('');
  const [villainHand, setVillainHand] = useState('');
  const [board, setBoard] = useState('');
  const [iterations, setIterations] = useState(10000);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<EquityResponse | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await handsApi.equity({
        hero_hand: heroHand,
        villain_hand: villainHand,
        board,
        iterations,
      });
      setResult(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to calculate equity');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title="Equity Calculator">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Your Hand"
          placeholder="e.g., As Kh"
          value={heroHand}
          onChange={(e) => setHeroHand(e.target.value)}
          required
        />
        <Input
          label="Villain Hand"
          placeholder="e.g., Qc Qd"
          value={villainHand}
          onChange={(e) => setVillainHand(e.target.value)}
          required
        />
        <Input
          label="Board"
          placeholder="e.g., Qh Jh 2c (optional)"
          value={board}
          onChange={(e) => setBoard(e.target.value)}
        />
        <Input
          label="Iterations"
          type="number"
          min={100}
          max={100000}
          value={iterations}
          onChange={(e) => setIterations(Number(e.target.value))}
        />
        <Button type="submit" loading={loading}>
          Calculate Equity
        </Button>
      </form>

      {error && (
        <div className="mt-4 p-3 bg-red-900/50 rounded-lg text-red-300">{error}</div>
      )}

      {result && (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-green-900/30 rounded-lg text-center">
              <div className="text-3xl font-bold text-green-400">
                {result.hero_equity.toFixed(1)}%
              </div>
              <div className="text-sm text-gray-400">Your Equity</div>
            </div>
            <div className="p-4 bg-red-900/30 rounded-lg text-center">
              <div className="text-3xl font-bold text-red-400">
                {result.villain_equity.toFixed(1)}%
              </div>
              <div className="text-sm text-gray-400">Villain Equity</div>
            </div>
          </div>
          <div className="p-3 bg-gray-700/50 rounded-lg text-sm text-gray-300">
            Wins: {result.hero_wins} | Losses: {result.villain_wins} | Ties: {result.ties}
            <br />
            Based on {result.iterations.toLocaleString()} simulations
          </div>
        </div>
      )}
    </Card>
  );
}

function AnalyzeForm() {
  const [heroHand, setHeroHand] = useState('');
  const [board, setBoard] = useState('');
  const [potSize, setPotSize] = useState('');
  const [betToCall, setBetToCall] = useState('');
  const [effectiveStack, setEffectiveStack] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await handsApi.analyze({
        hero_hand: heroHand,
        board,
        pot_size: potSize ? Number(potSize) : undefined,
        bet_to_call: betToCall ? Number(betToCall) : undefined,
        effective_stack: effectiveStack ? Number(effectiveStack) : undefined,
      });
      setResult(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze spot');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title="Spot Analyzer">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Your Hand"
            placeholder="e.g., As Kh"
            value={heroHand}
            onChange={(e) => setHeroHand(e.target.value)}
            required
          />
          <Input
            label="Board"
            placeholder="e.g., Qh Jh 2c"
            value={board}
            onChange={(e) => setBoard(e.target.value)}
            required
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Pot Size"
            type="number"
            placeholder="e.g., 100"
            value={potSize}
            onChange={(e) => setPotSize(e.target.value)}
          />
          <Input
            label="Bet to Call"
            type="number"
            placeholder="e.g., 50"
            value={betToCall}
            onChange={(e) => setBetToCall(e.target.value)}
          />
          <Input
            label="Effective Stack"
            type="number"
            placeholder="e.g., 500"
            value={effectiveStack}
            onChange={(e) => setEffectiveStack(e.target.value)}
          />
        </div>
        <Button type="submit" loading={loading}>
          Analyze Spot
        </Button>
      </form>

      {error && (
        <div className="mt-4 p-3 bg-red-900/50 rounded-lg text-red-300">{error}</div>
      )}

      {result && (
        <div className="mt-4 space-y-4">
          {/* Recommendation */}
          <div
            className={`p-4 rounded-lg ${
              result.recommendation.action === 'CALL'
                ? 'bg-green-900/30'
                : result.recommendation.action === 'FOLD'
                ? 'bg-red-900/30'
                : 'bg-yellow-900/30'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl font-bold">{result.recommendation.action}</span>
              <span className="text-sm text-gray-400">
                {result.recommendation.confidence} confidence
              </span>
            </div>
            <ul className="text-sm text-gray-300 list-disc list-inside">
              {result.recommendation.reasoning.map((reason, i) => (
                <li key={i}>{reason}</li>
              ))}
            </ul>
          </div>

          {/* Hand strength */}
          <div className="p-3 bg-gray-700/50 rounded-lg">
            <div className="font-medium text-white mb-1">Hand Strength</div>
            <div className="text-gray-300">{result.hand_strength.description}</div>
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-gray-700/50 rounded-lg text-center">
              <div className="text-xl font-bold text-white">{result.out_count}</div>
              <div className="text-xs text-gray-400">Outs</div>
            </div>
            <div className="p-3 bg-gray-700/50 rounded-lg text-center">
              <div className="text-xl font-bold text-white">{result.equity.toFixed(1)}%</div>
              <div className="text-xs text-gray-400">Equity</div>
            </div>
            {result.pot_odds && (
              <div className="p-3 bg-gray-700/50 rounded-lg text-center">
                <div className="text-xl font-bold text-white">{result.pot_odds.ratio}</div>
                <div className="text-xs text-gray-400">Pot Odds</div>
              </div>
            )}
            {result.spr !== undefined && (
              <div className="p-3 bg-gray-700/50 rounded-lg text-center">
                <div className="text-xl font-bold text-white">{result.spr.toFixed(1)}</div>
                <div className="text-xs text-gray-400">SPR</div>
              </div>
            )}
          </div>

          {/* EV Analysis */}
          {result.ev && (
            <div className="p-3 bg-gray-700/50 rounded-lg">
              <div className="font-medium text-white mb-1">Expected Value</div>
              <div className="flex gap-4 text-sm">
                <span className="text-green-400">Call EV: ${result.ev.call.toFixed(2)}</span>
                <span className="text-gray-400">Fold EV: ${result.ev.fold.toFixed(2)}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
