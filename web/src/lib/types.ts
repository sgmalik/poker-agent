// API Types - mirroring Pydantic schemas

// Hand evaluation types
export interface EvaluateRequest {
  hero_hand: string;
  board?: string;
}

export interface EvaluateResponse {
  hand_class: string;
  rank: number;
  description: string;
}

export interface EquityRequest {
  hero_hand: string;
  villain_hand: string;
  board?: string;
  iterations?: number;
}

export interface EquityResponse {
  hero_equity: number;
  villain_equity: number;
  hero_wins: number;
  villain_wins: number;
  ties: number;
  iterations: number;
}

export interface AnalyzeRequest {
  hero_hand: string;
  board: string;
  pot_size?: number;
  bet_to_call?: number;
  effective_stack?: number;
  villain_range?: string;
}

export interface AnalyzeResponse {
  hand_strength: {
    hand_class: string;
    rank: number;
    description: string;
  };
  outs: Record<string, { outs: number; cards: string[]; description: string }>;
  out_count: number;
  equity: number;
  pot_odds?: {
    percentage: number;
    ratio: string;
    required_equity: number;
  };
  implied_odds?: {
    percentage: number;
    ratio: string;
    estimated_future_winnings: number;
  };
  spr?: number;
  spr_category?: string;
  ev?: {
    call: number;
    fold: number;
    note: string;
  };
  recommendation: {
    action: string;
    confidence: string;
    reasoning: string[];
  };
}

// Range types
export interface PositionActions {
  position: string;
  actions: string[];
}

export interface PositionsResponse {
  positions: PositionActions[];
}

export interface RangeResponse {
  position: string;
  action: string;
  hands: string[];
  notation: string;
  total_combos: number;
  percentage: number;
}

export interface RangeMatrixResponse {
  position: string;
  action: string;
  matrix: boolean[][];
  labels: string[];
  total_combos: number;
  percentage: number;
}

// Quiz types
export interface QuizStartRequest {
  topic?: string;
  difficulty?: string;
  limit?: number;
  shuffle?: boolean;
}

export interface QuizStartResponse {
  session_id: string;
  total_questions: number;
  topic?: string;
  difficulty?: string;
}

export interface QuizQuestionResponse {
  session_id: string;
  question_id: string;
  question_number: number;
  total_questions: number;
  question: string;
  options: string[];
  topic: string;
  difficulty: string;
}

export interface QuizAnswerRequest {
  answer: string;
}

export interface QuizAnswerResponse {
  is_correct: boolean;
  correct_answer: string;
  explanation: string;
  time_taken: number;
  has_next: boolean;
}

export interface TopicStats {
  topic: string;
  total: number;
  correct: number;
  percentage: number;
}

export interface QuizResultsResponse {
  session_id: string;
  score: number;
  total: number;
  percentage: number;
  time_total: number;
  by_topic: Record<string, TopicStats>;
  by_difficulty: Record<string, TopicStats>;
  incorrect_questions: Array<{
    question_id: string;
    question: string;
    user_answer: string;
    correct_answer: string;
    explanation: string;
    topic: string;
    difficulty: string;
  }>;
}

export interface QuizStatsResponse {
  total_attempts: number;
  correct: number;
  percentage: number;
  by_topic: Record<string, TopicStats>;
  by_difficulty: Record<string, TopicStats>;
  recent_sessions: Array<Record<string, unknown>>;
  study_leaks: Array<Record<string, unknown>>;
}

// Session types
export interface SessionCreate {
  date: string;
  stake_level: string;
  buy_in: number;
  cash_out: number;
  duration_minutes: number;
  hands_played?: number;
  location?: string;
  game_type?: string;
  notes?: string;
}

export interface SessionResponse {
  id: number;
  date: string;
  stake_level: string;
  buy_in: number;
  cash_out: number;
  profit_loss: number;
  duration_minutes: number;
  hands_played?: number;
  location?: string;
  game_type: string;
  notes?: string;
  hourly_rate?: number;
  created_at: string;
}

export interface SessionListResponse {
  sessions: SessionResponse[];
  total: number;
}

export interface SessionStatsResponse {
  total_sessions: number;
  total_profit: number;
  total_hours: number;
  hourly_rate: number;
  win_rate: number;
  biggest_win: number;
  biggest_loss: number;
  by_stake: Array<{
    stake_level: string;
    sessions: number;
    profit: number;
    hours: number;
    hourly_rate: number;
  }>;
  by_location: Array<{
    location: string;
    sessions: number;
    profit: number;
  }>;
}

export interface BankrollDataPoint {
  date: string;
  cumulative_profit: number;
  session_profit: number;
}

export interface BankrollResponse {
  data_points: BankrollDataPoint[];
  starting_bankroll: number;
  current_bankroll: number;
}

// Hand history types
export interface HandHistoryCreate {
  hero_hand: string;
  board?: string;
  position?: string;
  action_summary?: string;
  result?: string;
  stake_level?: string;
  pot_size?: number;
  tags?: string[];
  notes?: string;
  hand_text?: string;
}

export interface HandHistoryResponse {
  id: number;
  hero_hand: string;
  board?: string;
  position?: string;
  action_summary?: string;
  result?: string;
  stake_level?: string;
  pot_size?: number;
  tags: string[];
  notes?: string;
  hand_text?: string;
  street: string;
  created_at: string;
}

export interface HandHistoryListResponse {
  hands: HandHistoryResponse[];
  total: number;
}

export interface HandHistoryStatsResponse {
  total_hands: number;
  wins: number;
  losses: number;
  splits: number;
  win_rate: number;
  by_position: Array<{
    position: string;
    total: number;
    wins: number;
    losses: number;
    win_rate: number;
  }>;
  by_tag: Array<{
    tag: string;
    count: number;
  }>;
  common_tags: string[];
}

// Static data types
export interface RangeData {
  position: string;
  action: string;
  hands: string[];
  notation: string;
  total_combos: number;
  percentage: number;
  matrix: boolean[][];
}

export interface RangesDataResponse {
  ranges: RangeData[];
  version: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  answer: string;
  explanation: string;
  topic: string;
  difficulty: string;
}

export interface QuizBankResponse {
  questions: QuizQuestion[];
  topics: string[];
  difficulties: string[];
  version: string;
}

// Chat types
export interface ChatMessage {
  type: 'user' | 'assistant' | 'error' | 'thinking';
  content: string;
  timestamp: Date;
  tool_calls?: string[];
  token_usage?: {
    input_tokens: number;
    output_tokens: number;
    total_tokens: number;
    estimated_cost: number;
  };
}
