'use client';

import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Select } from '@/components/Input';
import { Loading } from '@/components/Loading';
import { BackNav } from '@/components/BackNav';
import { quizApi } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type {
  QuizStartResponse,
  QuizQuestionResponse,
  QuizAnswerResponse,
  QuizResultsResponse,
} from '@/lib/types';
import { CheckCircle, XCircle, Trophy } from 'lucide-react';

type QuizState = 'setup' | 'question' | 'feedback' | 'results';

export default function QuizPage() {
  const [quizState, setQuizState] = useState<QuizState>('setup');
  const [topics, setTopics] = useState<string[]>([]);
  const [difficulties, setDifficulties] = useState<string[]>([]);
  const [selectedTopic, setSelectedTopic] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('');
  const [questionLimit, setQuestionLimit] = useState(10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<QuizQuestionResponse | null>(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [answerFeedback, setAnswerFeedback] = useState<QuizAnswerResponse | null>(null);
  const [results, setResults] = useState<QuizResultsResponse | null>(null);

  const { setActiveQuizSessionId } = useAppStore();

  // Refs to track latest values for cleanup
  const sessionIdRef = useRef<string | null>(null);
  const quizStateRef = useRef<QuizState>('setup');

  // Keep refs in sync with state
  useEffect(() => {
    sessionIdRef.current = sessionId;
  }, [sessionId]);

  useEffect(() => {
    quizStateRef.current = quizState;
  }, [quizState]);

  // Load topics and difficulties
  useEffect(() => {
    async function loadOptions() {
      try {
        const [topicsData, difficultiesData] = await Promise.all([
          quizApi.getTopics(),
          quizApi.getDifficulties(),
        ]);
        setTopics(topicsData.topics);
        setDifficulties(difficultiesData.difficulties);
      } catch (err) {
        setError('Failed to load quiz options');
      }
    }
    loadOptions();
  }, []);

  // Save partial quiz when navigating away (cleanup on unmount)
  useEffect(() => {
    return () => {
      // Use refs to get latest values during cleanup
      const currentSessionId = sessionIdRef.current;
      const currentQuizState = quizStateRef.current;

      // If there's an active quiz session that hasn't completed, save it
      if (currentSessionId && currentQuizState !== 'results' && currentQuizState !== 'setup') {
        // Fire and forget - can't await in cleanup
        quizApi.cancel(currentSessionId, true).catch(() => {
          // Ignore errors on cleanup
        });
      }
    };
  }, []); // Empty deps - only run cleanup on unmount

  const startQuiz = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await quizApi.start({
        topic: selectedTopic || undefined,
        difficulty: selectedDifficulty || undefined,
        limit: questionLimit,
        shuffle: true,
      });
      setSessionId(response.session_id);
      setActiveQuizSessionId(response.session_id);
      await loadQuestion(response.session_id);
      setQuizState('question');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start quiz');
    } finally {
      setLoading(false);
    }
  };

  const loadQuestion = async (sid: string) => {
    try {
      const question = await quizApi.getQuestion(sid);
      setCurrentQuestion(question);
      setUserAnswer('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load question');
    }
  };

  const submitAnswer = async () => {
    if (!sessionId || !userAnswer.trim()) return;

    setLoading(true);
    try {
      const feedback = await quizApi.submitAnswer(sessionId, { answer: userAnswer });
      setAnswerFeedback(feedback);
      setQuizState('feedback');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit answer');
    } finally {
      setLoading(false);
    }
  };

  const nextQuestion = async () => {
    if (!sessionId) return;

    if (answerFeedback?.has_next) {
      await loadQuestion(sessionId);
      setAnswerFeedback(null);
      setQuizState('question');
    } else {
      // Quiz complete
      setLoading(true);
      try {
        const quizResults = await quizApi.getResults(sessionId);
        setResults(quizResults);
        setQuizState('results');
        setActiveQuizSessionId(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load results');
      } finally {
        setLoading(false);
      }
    }
  };

  const restartQuiz = () => {
    setQuizState('setup');
    setSessionId(null);
    setCurrentQuestion(null);
    setUserAnswer('');
    setAnswerFeedback(null);
    setResults(null);
    setError('');
  };

  if (quizState === 'setup') {
    return (
      <div className="space-y-6">
        <BackNav />
        <h1 className="text-2xl font-bold text-white">Quiz System</h1>

        {error && (
          <div className="p-3 bg-red-900/50 rounded-lg text-red-300">{error}</div>
        )}

        <Card title="Start a New Quiz">
          <div className="space-y-4">
            <Select
              label="Topic (optional)"
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
              options={[
                { value: '', label: 'All Topics' },
                ...topics.map((t) => ({ value: t, label: t })),
              ]}
            />
            <Select
              label="Difficulty (optional)"
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              options={[
                { value: '', label: 'All Difficulties' },
                ...difficulties.map((d) => ({ value: d, label: d })),
              ]}
            />
            <Select
              label="Number of Questions"
              value={String(questionLimit)}
              onChange={(e) => setQuestionLimit(Number(e.target.value))}
              options={[
                { value: '5', label: '5 questions' },
                { value: '10', label: '10 questions' },
                { value: '20', label: '20 questions' },
                { value: '50', label: '50 questions' },
              ]}
            />
            <Button onClick={startQuiz} loading={loading} className="w-full">
              Start Quiz
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (quizState === 'question' && currentQuestion) {
    const optionLabels = ['A', 'B', 'C', 'D'];

    return (
      <div className="space-y-6">
        <BackNav />
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-white">Quiz</h1>
          <span className="text-gray-400">
            Question {currentQuestion.question_number} of {currentQuestion.total_questions}
          </span>
        </div>

        {/* Progress bar */}
        <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-green-600 transition-all"
            style={{
              width: `${(currentQuestion.question_number / currentQuestion.total_questions) * 100}%`,
            }}
          />
        </div>

        <Card>
          <div className="space-y-4">
            <div className="flex gap-2 text-sm">
              <span className="px-2 py-1 bg-gray-700 rounded">{currentQuestion.topic}</span>
              <span className="px-2 py-1 bg-gray-700 rounded">{currentQuestion.difficulty}</span>
            </div>

            <p className="text-lg text-white">{currentQuestion.question}</p>

            {/* Multiple choice options */}
            <div className="space-y-2">
              {currentQuestion.options.map((option, idx) => (
                <button
                  key={idx}
                  onClick={() => setUserAnswer(option)}
                  className={`w-full text-left px-4 py-3 rounded-lg border transition-colors ${
                    userAnswer === option
                      ? 'bg-green-600 border-green-500 text-white'
                      : 'bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600'
                  }`}
                >
                  <span className="font-semibold mr-2">{optionLabels[idx]}.</span>
                  {option}
                </button>
              ))}
            </div>

            <Button
              onClick={submitAnswer}
              loading={loading}
              disabled={!userAnswer}
              className="w-full"
            >
              Submit Answer
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (quizState === 'feedback' && answerFeedback) {
    return (
      <div className="space-y-6">
        <BackNav />
        <h1 className="text-2xl font-bold text-white">Answer Feedback</h1>

        <Card>
          <div className="space-y-4">
            <div
              className={`flex items-center gap-2 text-xl font-semibold ${
                answerFeedback.is_correct ? 'text-green-400' : 'text-red-400'
              }`}
            >
              {answerFeedback.is_correct ? (
                <>
                  <CheckCircle className="w-6 h-6" />
                  Correct!
                </>
              ) : (
                <>
                  <XCircle className="w-6 h-6" />
                  Incorrect
                </>
              )}
            </div>

            {!answerFeedback.is_correct && (
              <div className="p-3 bg-gray-700/50 rounded-lg">
                <div className="text-sm text-gray-400 mb-1">Correct Answer:</div>
                <div className="text-white">{answerFeedback.correct_answer}</div>
              </div>
            )}

            <div className="p-3 bg-gray-700/50 rounded-lg">
              <div className="text-sm text-gray-400 mb-1">Explanation:</div>
              <div className="text-white">{answerFeedback.explanation}</div>
            </div>

            <div className="text-sm text-gray-400">
              Time taken: {answerFeedback.time_taken} seconds
            </div>

            <Button onClick={nextQuestion} className="w-full">
              {answerFeedback.has_next ? 'Next Question' : 'View Results'}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (quizState === 'results' && results) {
    return (
      <div className="space-y-6">
        <BackNav />
        <h1 className="text-2xl font-bold text-white">Quiz Complete!</h1>

        <Card>
          <div className="text-center space-y-4">
            <Trophy className="w-16 h-16 mx-auto text-yellow-500" />
            <div className="text-4xl font-bold text-white">
              {results.score} / {results.total}
            </div>
            <div className="text-2xl text-gray-300">{results.percentage.toFixed(0)}%</div>
            <div className="text-sm text-gray-400">
              Total time: {Math.floor(results.time_total / 60)}m {results.time_total % 60}s
            </div>
          </div>
        </Card>

        {/* Stats by topic */}
        {Object.keys(results.by_topic).length > 0 && (
          <Card title="Performance by Topic">
            <div className="space-y-2">
              {Object.entries(results.by_topic).map(([topic, stats]) => (
                <div key={topic} className="flex justify-between items-center">
                  <span className="text-gray-300">{topic}</span>
                  <span
                    className={`font-medium ${
                      stats.percentage >= 70 ? 'text-green-400' : 'text-red-400'
                    }`}
                  >
                    {stats.correct}/{stats.total} ({stats.percentage.toFixed(0)}%)
                  </span>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Incorrect questions */}
        {results.incorrect_questions.length > 0 && (
          <Card title="Review Missed Questions">
            <div className="space-y-4">
              {results.incorrect_questions.map((q, i) => (
                <div key={i} className="p-3 bg-gray-700/50 rounded-lg space-y-2">
                  <p className="text-white">{q.question}</p>
                  <div className="text-sm">
                    <span className="text-red-400">Your answer: {q.user_answer}</span>
                  </div>
                  <div className="text-sm">
                    <span className="text-green-400">Correct: {q.correct_answer}</span>
                  </div>
                  <p className="text-sm text-gray-400">{q.explanation}</p>
                </div>
              ))}
            </div>
          </Card>
        )}

        <Button onClick={restartQuiz} className="w-full">
          Start New Quiz
        </Button>
      </div>
    );
  }

  return <Loading message="Loading..." />;
}
