'use client';

import Link from 'next/link';
import {
  Calculator,
  Grid3X3,
  HelpCircle,
  History,
  LineChart,
  MessageSquare,
} from 'lucide-react';

const features = [
  {
    name: 'Hand Evaluator',
    description: 'Evaluate hand strength and calculate equity',
    href: '/hands',
    icon: Calculator,
    color: 'bg-blue-600',
  },
  {
    name: 'GTO Ranges',
    description: 'View preflop ranges by position and action',
    href: '/ranges',
    icon: Grid3X3,
    color: 'bg-green-600',
  },
  {
    name: 'Quiz System',
    description: 'Test your poker knowledge',
    href: '/quiz',
    icon: HelpCircle,
    color: 'bg-purple-600',
  },
  {
    name: 'Session Tracker',
    description: 'Track your sessions and bankroll',
    href: '/sessions',
    icon: LineChart,
    color: 'bg-yellow-600',
  },
  {
    name: 'Hand History',
    description: 'Review and analyze past hands',
    href: '/history',
    icon: History,
    color: 'bg-red-600',
  },
  {
    name: 'AI Coach',
    description: 'Chat with your AI poker coach',
    href: '/coach',
    icon: MessageSquare,
    color: 'bg-indigo-600',
  },
];

export default function Home() {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-white mb-2">Poker Coach</h1>
        <p className="text-gray-300">Your AI-powered poker training companion</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {features.map((feature) => (
          <Link
            key={feature.name}
            href={feature.href}
            className="block p-4 bg-gray-800/50 rounded-lg hover:bg-gray-700/50 transition-colors touch-target"
          >
            <div className={`${feature.color} w-12 h-12 rounded-lg flex items-center justify-center mb-3`}>
              <feature.icon className="w-6 h-6 text-white" />
            </div>
            <h2 className="font-semibold text-white mb-1">{feature.name}</h2>
            <p className="text-sm text-gray-400">{feature.description}</p>
          </Link>
        ))}
      </div>

      <div className="bg-gray-800/30 rounded-lg p-4">
        <h3 className="font-semibold text-white mb-2">Quick Tip</h3>
        <p className="text-sm text-gray-300">
          Add this app to your home screen for offline access to GTO ranges and quizzes.
        </p>
      </div>
    </div>
  );
}
