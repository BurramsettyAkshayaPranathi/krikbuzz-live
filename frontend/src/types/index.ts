export type Role = 'FAN' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface BallDto {
  id: string;
  matchId: string;
  seq: number;
  innings: number;
  over: number;
  ballInOver: number;
  legalBall: boolean;
  extraType: string;
  runsOffBat: number;
  extrasRuns: number;
  totalBallRuns: number;
  wicket: boolean;
  wicketType: string | null;
  dismissedBatter: string | null;
  batterName: string;
  nonStrikerName: string;
  bowlerName: string;
  battingTeam: string;
  bowlingTeam: string;
  scoreRuns: number;
  scoreWickets: number;
  legalBallsTotal: number;
  oversDisplay: string;
  runRate: number;
  eventLabel: string;
  description: string;
  inningsCompleted: boolean;
  matchCompleted: boolean;
  commentary: string | null;
  commentarySource: string | null;
  createdAt: string;
}

export interface InningsDto {
  inningsNumber: number;
  battingTeam: string;
  battingShort: string;
  bowlingTeam: string;
  bowlingShort: string;
  totalRuns: number;
  wickets: number;
  legalBalls: number;
  oversDisplay: string;
  runRate: number;
  extrasTotal: number;
  extrasWide: number;
  extrasNoBall: number;
  extrasBye: number;
  extrasLegBye: number;
  strikerName: string;
  nonStrikerName: string;
  bowlerName: string;
  completed: boolean;
}

export interface BatterStatDto {
  innings: number;
  teamName: string;
  playerName: string;
  battingOrder: number;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  out: boolean;
  dismissalText: string | null;
}

export interface BowlerStatDto {
  innings: number;
  teamName: string;
  playerName: string;
  oversDisplay: string;
  legalBalls: number;
  runsConceded: number;
  wickets: number;
  economy: number;
}

export interface OverRunDto {
  innings: number;
  over: number;
  runs: number;
  wickets: number;
  cumulativeRunRate: number;
}

export interface InningsSummaryDto {
  innings: number;
  summary: string;
  highlights: string[];
  source: string;
  createdAt: string;
}

export interface MatchSummaryDto {
  id: string;
  title: string;
  seriesName: string;
  format: string;
  venue: string;
  teamA: string;
  teamAShort: string;
  teamB: string;
  teamBShort: string;
  totalOvers: number;
  status: string;
  tossSummary: string;
  currentInnings: number;
  targetRuns: number | null;
  lastSeq: number;
  resultSummary: string | null;
  matchCycle: number;
  activeClients: number;
  innings: InningsDto[];
  updatedAt: string;
}

export interface MatchDetailDto {
  match: MatchSummaryDto;
  battingCard: BatterStatDto[];
  bowlingCard: BowlerStatDto[];
  overProgression: OverRunDto[];
  summaries: InningsSummaryDto[];
  recentBalls: BallDto[];
}

export type PredictionBucket = '0-5' | '6-10' | '11+';

export interface PredictionDto {
  id: string;
  matchId: string;
  innings: number;
  over: number;
  bucket: PredictionBucket;
  actualRuns: number | null;
  actualBucket: string | null;
  pointsAwarded: number | null;
  scored: boolean;
  scoredAt: string | null;
  createdAt: string;
}

export interface LeaderboardEntryDto {
  rank: number;
  userId: string;
  name: string;
  totalPoints: number;
  totalPredictions: number;
  exactHits: number;
  adjacentHits: number;
}

export interface LeaderboardResponse {
  matchId: string;
  leaderboard: LeaderboardEntryDto[];
  myPredictions: PredictionDto[];
}

export interface ChatMessageDto {
  id: string;
  matchId: string;
  userId: string;
  username: string;
  text: string;
  moderationStatus: string;
  createdAt: string;
}

export interface AskResponse {
  answer: string;
  grounded: boolean;
  refused: boolean;
  source: string;
  factsUsed: string[];
}

export interface SportScoreStatusDto {
  providerName: string;
  attributionUrl: string;
  enabled: boolean;
  available: boolean;
  bbbStatus: string;
  message: string;
  lastSyncedAt: string | null;
  cachedMatches: number;
  cachedCompetitions: number;
}

export interface FeedTeamDto {
  name: string;
  shortName: string;
  logoUrl: string | null;
}

export interface FeedScoreDto {
  inning: string;
  runs: number;
  wickets: number;
  oversDisplay: string;
  superOver: boolean;
}

export interface FeedMatchDto {
  id: string;
  providerMatchId: string | null;
  slug: string | null;
  dataSource: 'REAL' | 'DEMO';
  title: string;
  competition: string;
  competitionLogo: string | null;
  competitionSlug: string | null;
  popularCompetition: boolean;
  country: string | null;
  format: string;
  venue: string;
  dateTimeGmt: string | null;
  statusCategory: 'LIVE' | 'UPCOMING' | 'COMPLETED';
  statusText: string;
  resultText: string | null;
  winner: string | null;
  tossSummary: string | null;
  bbbEnabled: boolean;
  bbbStatus: string;
  teams: FeedTeamDto[];
  scores: FeedScoreDto[];
  updatedAt: string;
}

export interface CompetitionDto {
  slug: string;
  name: string;
  logoUrl: string | null;
  country: string | null;
  popular: boolean;
  matchCount: number;
  liveCount: number;
}

export interface FeedMatchesResponse {
  featured: FeedMatchDto | null;
  demoMatch: FeedMatchDto | null;
  live: FeedMatchDto[];
  upcoming: FeedMatchDto[];
  completed: FeedMatchDto[];
  competitions: CompetitionDto[];
  provider: SportScoreStatusDto;
}

export interface FeedBattingRowDto {
  name: string;
  dismissalText: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  out: boolean;
}

export interface FeedBowlingRowDto {
  name: string;
  oversDisplay: string;
  maidens: number;
  runs: number;
  wickets: number;
  economy: number;
}

export interface FeedScorecardInningDto {
  inningNumber: number;
  inning: string;
  totalRuns: number;
  totalBalls: number;
  extras: number;
  batting: FeedBattingRowDto[];
  bowling: FeedBowlingRowDto[];
}

export interface FeedMatchDetailResponse {
  match: FeedMatchDto | null;
  scorecard: FeedScorecardInningDto[];
  bbbNotice: string;
  scorecardAvailable: boolean;
  provider: SportScoreStatusDto;
}

export interface CompetitionListResponse {
  competitions: CompetitionDto[];
  provider: SportScoreStatusDto;
}

export interface AdminOverview {
  usersCount: number;
  matchesCount: number;
  ballsCount: number;
  predictionsCount: number;
  chatMessagesCount: number;
  activeWebSocketClients: number;
  simulatorEnabled: boolean;
  simulatorPaused: boolean;
  simulatorIntervalMs: number;
  geminiConfigured: boolean;
  redisEnabled: boolean;
  sportScore?: SportScoreStatusDto;
}
