let serverInstance: { publish: (topic: string, data: string) => number } | null = null

export function setWsServer(server: { publish: (topic: string, data: string) => number } | null) {
  serverInstance = server
}

export function broadcastBlogEvent(slug: string, event: string, payload: unknown) {
  if (!serverInstance) {
    console.warn("[WS Broadcast] Server instance not ready yet")
    return
  }
  const topic = `blog:${slug}`
  const message = JSON.stringify({ type: event, payload })
  const subscribers = serverInstance.publish(topic, message)
  console.log(`[WS Broadcast] Sent ${event} to topic "${topic}" (${subscribers} subscribers)`)
}

export function broadcastGameCommentEvent(slug: string, payload: unknown) {
  if (!serverInstance) return
  const topic = `game:${slug}`
  const message = JSON.stringify(payload)
  serverInstance.publish(topic, message)
}
