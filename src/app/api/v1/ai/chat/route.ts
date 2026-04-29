import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { rateLimit, jsonResponse, errorResponse } from '@/lib/api'
import { runLlmStep, streamLlmResponse, executePipeline } from '@/lib/ai'

const rateLimiter = rateLimit({ max: 50, windowMs: 60000 })

// Chat endpoint with streaming
export async function POST(req: NextRequest) {
  const rateLimitResult = await rateLimiter(req)
  if (!rateLimitResult.success) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const { messages, stream = false } = await req.json()

    if (!messages || !Array.isArray(messages)) {
      return errorResponse('Invalid messages format', 400)
    }

    if (stream) {
      // Streaming response
      const encoder = new TextEncoder()
      const stream = new ReadableStream({
        async start(controller) {
          try {
            await streamLlmResponse(messages, (chunk) => {
              controller.enqueue(encoder.encode(chunk))
            })
            controller.close()
          } catch (error) {
            controller.error(error)
          }
        },
      })

      return new Response(stream, {
        headers: { 'Content-Type': 'text/plain' },
      })
    }

    // Non-streaming response
    const response = await runLlmStep(messages)

    return jsonResponse({ response })
  } catch (error) {
    console.error('AI chat error:', error)
    return errorResponse('Failed to process request', 500)
  }
}
