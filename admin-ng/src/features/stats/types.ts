export type StatsPeriod = '7d' | '30d'

export interface StatsTrendPoint {
  date: string
  count: number
}

export interface StatsActivityTrendPoint {
  date?: string
  day?: string
  count?: number
  activeUsers?: number
}

export interface StatsRatingDistributionItem {
  _id: number | string
  count: number
}

export interface StatsEpisodeStatusItem {
  _id: string
  count: number
}

export interface StatsTopRatedEpisode {
  _id: string
  title: string
  averageRating: number
  ratingCount: number
  views: number
}

export interface StatsMostViewedEpisode {
  _id: string
  title: string
  views: number
}

// The backend emits `{ title, count }` for mostFollowed and
// topEpisodesByFollows. AdminAnalytics still reads `followCount` from the
// latter (pre-existing UI behaviour), so the response type mirrors the API.
export interface StatsMostFollowedEpisode {
  title: string
  count: number
}

export interface StatsTopByRatingEpisode {
  _id: string
  title: string
  averageRating: number
}

export interface StatsRetentionItem {
  day: string
  rate: number
}

export interface StatsOverview {
  totalEpisodes: number
  pendingEpisodes: number
  totalUsers: number
  totalFollows: number
  totalRatings: number
  pendingReports: number
  newUsers: number
  newEpisodes: number
  totalViews: number
  topRated: StatsTopRatedEpisode[]
  mostViewed: StatsMostViewedEpisode[]
  mostFollowed: StatsMostFollowedEpisode[]
  userTrend: StatsTrendPoint[]
  activeUsers: number
  activeUsers7d: number
  activeUsers30d: number
  ratingDistribution: StatsRatingDistributionItem[]
  dailyActiveUsers: StatsTrendPoint[]
  episodeStatusDist: StatsEpisodeStatusItem[]
  activityTrend: StatsActivityTrendPoint[]
  topEpisodesByViews: StatsMostViewedEpisode[]
  topEpisodesByFollows: StatsMostFollowedEpisode[]
  topEpisodesByRating: StatsTopByRatingEpisode[]
  retention: StatsRetentionItem[]
}

export interface RealtimeStats {
  onlineUsers: number
  todayVisits: number
  todayNewUsers: number
  todayNewEpisodes: number
}

export interface ActivityHeatmapItem {
  date: string
  count: number
}

export interface EpisodeLifecycleWeek {
  week: number
  views: number
}

export interface EpisodeLifecycleItem {
  episodeId: string
  title: string
  weeks: EpisodeLifecycleWeek[]
}
