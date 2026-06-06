import type { NextRequest } from "next/server"
import { executeQuery } from "@/lib/database"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  // Server-Sent Events stream for real-time meter data

  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    start(controller) {
      const sendUpdate = async () => {
        try {
          const latestReadings = await executeQuery(`
            SELECT * FROM meter_readings
            WHERE ts >= NOW() - INTERVAL '1 minute'
            ORDER BY ts DESC
            LIMIT 10
          `)

          const message = {
            type: "meter_reading",
            data: latestReadings,
            timestamp: new Date().toISOString(),
          }

          controller.enqueue(encoder.encode(`data: ${JSON.stringify(message)}\n\n`))
        } catch (error) {
          console.error("Error fetching real-time data:", error)
        }
      }

      sendUpdate()
      const interval = setInterval(sendUpdate, 5000)

      return () => {
        clearInterval(interval)
      }
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  })
}
