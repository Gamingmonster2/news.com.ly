export interface Channel {
  id: string
  name: string
  handle: string
  channelId?: string
  category: string
  city?: string | null
  cities?: string[]
}

export interface Video {
  id: string
  title: string
  published: string
  thumb: string
  url: string
  live: boolean
  sourceId: string
  channelId: string
  channelName: string
  category: string
  city?: string | null
  cities?: string[]
  /** Date (YYYY-MM-DD) when this video first entered the repository archive. */
  firstSeen?: string
  /** Most recent daily fetch that saw this video in its source feed. */
  lastSeen?: string
}

export interface VideoData {
  generatedAt: string
  locale?: string
  archivedVideos?: number
  lastAddedAt?: string | null
  videos: Video[]
  channels: Channel[]
  errors?: string[]
}
