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
}

export interface VideoData {
  generatedAt: string
  videos: Video[]
  channels: Channel[]
  errors?: string[]
}
