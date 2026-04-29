import OpenAI from 'openai'
import { db } from '@/lib/db'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export interface ToolDefinition {
  name: string
  description: string
  parameters: Record<string, unknown>
}

export interface ToolExecution {
  tool: string
  input: Record<string, unknown>
  output?: unknown
  error?: string
  duration?: number
}

export interface PipelineStep {
  id: string
  type: 'llm' | 'tool'
  config: {
    model?: string
    messages?: Array<{ role: string; content: string }>
    tool?: string
    toolInput?: Record<string, unknown>
  }
}

export async function runLlmStep(
  messages: Array<{ role: string; content: string }>,
  model = 'gpt-4-turbo-preview'
): Promise<string> {
  const response = await openai.chat.completions.create({
    model,
    messages: messages as OpenAI.Chat.ChatCompletionMessageParam[],
    temperature: 0.7,
  })

  return response.choices[0]?.message?.content ?? ''
}

export async function runToolStep(
  toolName: string,
  toolInput: Record<string, unknown>
): Promise<unknown> {
  // Tool registry - in production, this would be a more sophisticated system
  const tools: Record<string, (input: Record<string, unknown>) => Promise<unknown>> = {
    get_weather: async ({ location }) => {
      // Mock weather API
      return { location, temperature: 72, condition: 'Sunny', humidity: 45 }
    },
    calculate: async ({ expression }) => {
      // Safe math evaluation
      const sanitized = expression.replace(/[^0-9+\-*/().]/g, '')
      return { result: Function(`"use strict"; return (${sanitized})`)() }
    },
    search_data: async ({ query, dataset }) => {
      // Mock data search
      return {
        query,
        dataset,
        results: [
          { id: 1, score: 0.95, data: `Result for "${query}" in ${dataset}` },
        ],
      }
    },
    send_notification: async ({ recipient, message }) => {
      // Mock notification
      console.log(`[Notification] To: ${recipient}, Message: ${message}`)
      return { sent: true, recipient, message }
    },
  }

  const tool = tools[toolName]
  if (!tool) {
    throw new Error(`Unknown tool: ${toolName}`)
  }

  return tool(toolInput)
}

export async function executePipeline(
  pipelineId: string,
  input: Record<string, unknown>,
  organizationId: string
): Promise<{ output: unknown; steps: ToolExecution[] }> {
  const pipeline = await db.aIPipeline.findUnique({
    where: { id: pipelineId, organizationId },
  })

  if (!pipeline) {
    throw new Error('Pipeline not found')
  }

  const steps = pipeline.steps as PipelineStep[]
  const executions: ToolExecution[] = []
  let context = input

  // Create run record
  const run = await db.pipelineRun.create({
    data: {
      pipelineId,
      status: 'RUNNING',
      input,
    },
  })

  try {
    for (const step of steps) {
      const start = Date.now()

      if (step.type === 'llm') {
        const messages = [
          ...(step.config.messages || []),
          { role: 'user', content: JSON.stringify(context) },
        ]
        const output = await runLlmStep(messages, step.config.model)
        executions.push({
          tool: 'llm',
          input: context,
          output,
          duration: Date.now() - start,
        })
        context = { result: output }
      } else if (step.type === 'tool') {
        const output = await runToolStep(step.config.tool!, step.config.toolInput!)
        executions.push({
          tool: step.config.tool!,
          input: step.config.toolInput!,
          output,
          duration: Date.now() - start,
        })
        context = output as Record<string, unknown>
      }
    }

    // Update run as completed
    await db.pipelineRun.update({
      where: { id: run.id },
      data: {
        status: 'COMPLETED',
        output: { result: context, steps: executions },
        completedAt: new Date(),
      },
    })

    return { output: context, steps: executions }
  } catch (error) {
    // Update run as failed
    await db.pipelineRun.update({
      where: { id: run.id },
      data: {
        status: 'FAILED',
        error: error instanceof Error ? error.message : 'Unknown error',
        completedAt: new Date(),
      },
    })

    throw error
  }
}

export async function streamLlmResponse(
  messages: Array<{ role: string; content: string }>,
  onChunk: (chunk: string) => void
): Promise<string> {
  const stream = await openai.chat.completions.create({
    model: 'gpt-4-turbo-preview',
    messages: messages as OpenAI.Chat.ChatCompletionMessageParam[],
    temperature: 0.7,
    stream: true,
  })

  let fullContent = ''

  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content || ''
    if (content) {
      fullContent += content
      onChunk(content)
    }
  }

  return fullContent
}

export { openai }
