import { NextResponse } from 'next/server'
// @ts-ignore
import pdf from 'pdf-parse'

export const runtime = 'nodejs'

type AnalyzeResult = {
  fitScore: number
  verifiedSkills: string[]
  requiredSkills: string[]
  missingRequirements: string[]
  roadmap: Array<{
    week: number
    title: string
    description: string
    resourcesUrl: string
  }>
}

async function extractResumeText(file: File) {
  if (file.type.startsWith('text/')) {
    return file.text()
  }

  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    try {
      const arrayBuffer = await file.arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)
      const data = await pdf(buffer)
      return data.text || ''
    } catch (e: any) {
      console.error('Error parsing PDF resume:', e)
      throw new Error(`Failed to parse PDF resume: ${e.message}`)
    }
  }

  return file.text()
}

async function callGemini(args: {
  resumeText: string
  jobDescription: string
  file?: File | null
}): Promise<{ analysis: AnalyzeResult; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set')
  }

  const modelToUse = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
  const resumeText = args.file ? await extractResumeText(args.file) : args.resumeText

  const prompt = [
    'You are a career coach and curriculum designer.',
    'Return only valid JSON matching the requested schema.',
    'Rules: fitScore 0-100; keep arrays concise; roadmap must have at most 4 items; each title and description must be short; no extra keys or prose.',
    '',
    'Resume text:',
    resumeText || '[No resume text provided]',
    '',
    'Job description:',
    args.jobDescription,
  ].join('\n')

  const requestBody = {
    contents: [
      {
        parts: [
          {
            text: prompt,
          },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'object',
        properties: {
          fitScore: { type: 'integer' },
          verifiedSkills: {
            type: 'array',
            items: { type: 'string' },
          },
          requiredSkills: {
            type: 'array',
            items: { type: 'string' },
          },
          missingRequirements: {
            type: 'array',
            items: { type: 'string' },
          },
          roadmap: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                week: { type: 'integer' },
                title: { type: 'string' },
                description: { type: 'string' },
                resourcesUrl: { type: 'string' },
              },
              required: ['week', 'title', 'description', 'resourcesUrl'],
            },
          },
        },
        required: ['fitScore', 'verifiedSkills', 'requiredSkills', 'missingRequirements', 'roadmap'],
      },
    },
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${modelToUse}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    }
  )

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`Gemini API error (${response.status}): ${text}`)
  }

  const data = await response.json()
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || ''
  if (!text) {
    throw new Error('Gemini returned an empty response')
  }

  return { analysis: JSON.parse(text) as AnalyzeResult, model: modelToUse }
}

async function callGroq(args: {
  resumeText: string
  jobDescription: string
  file?: File | null
}): Promise<{ analysis: AnalyzeResult; model: string }> {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not set')
  }
  const configuredModel = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile'
  const prompt = [
    'You are a career coach and curriculum designer.',
    'Return only valid JSON.',
    'Schema: { fitScore:number, verifiedSkills:string[], requiredSkills:string[], missingRequirements:string[], roadmap:[{ week:number, title:string, description:string, resourcesUrl:string }] }',
    'Rules: fitScore 0-100; keep arrays concise; roadmap must have at most 4 items; each title and description must be short; no extra keys or prose.',
    '',
    'Resume text:',
    args.resumeText || '[Uploaded file provided below]',
    '',
    'Job description:',
    args.jobDescription,
  ].join('\n')

  const resumeText = args.file ? await extractResumeText(args.file) : args.resumeText
  const messages = [
    {
      role: 'system',
      content: 'Return only short valid JSON matching the requested schema.',
    },
    {
      role: 'user',
      content: [prompt, '', 'Resume text:', resumeText || '[No resume text provided]', '', 'Job description:', args.jobDescription].join('\n'),
    },
  ]

  const preferredModels = [configuredModel, 'llama-3.3-70b-versatile', 'llama-3.1-70b-versatile', 'llama-3.1-8b-instant']
  const tried = new Set<string>()

  while (true) {
    const modelToTry = preferredModels.find(model => !tried.has(model)) || preferredModels[0]
    tried.add(modelToTry)

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: modelToTry,
        messages,
        temperature: 0.2,
        response_format: {
          type: 'json_object',
        },
        max_tokens: 8192,
      }),
    })

    if (response.ok) {
      const data = await response.json()
      const text = data?.choices?.[0]?.message?.content || ''
      if (!text) {
        throw new Error('Groq returned an empty response')
      }
      return { analysis: JSON.parse(text) as AnalyzeResult, model: modelToTry }
    }

    const text = await response.text()
    if ((response.status === 429 || response.status === 503) && tried.size < preferredModels.length) {
      continue
    }

    throw new Error(`Groq API error (${response.status}): ${text}`)
  }
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData()
    const resumeText = String(formData.get('resumeText') || '')
    const jobDescription = String(formData.get('jobDescription') || '')
    const fileValue = formData.get('file')
    const file = fileValue instanceof File ? fileValue : null

    if (!file && !resumeText.trim()) {
      return NextResponse.json({ error: 'Upload a resume file or paste resume text.' }, { status: 400 })
    }

    if (!jobDescription.trim()) {
      return NextResponse.json({ error: 'Add a job description to analyze against.' }, { status: 400 })
    }

    const geminiKey = process.env.GEMINI_API_KEY
    const groqKey = process.env.GROQ_API_KEY

    let analysis: any
    let model = ''
    let provider = ''

    if (geminiKey) {
      try {
        const result = await callGemini({ resumeText, jobDescription, file })
        analysis = result.analysis
        model = result.model
        provider = 'gemini'
      } catch (geminiErr: any) {
        console.error('Gemini call failed, checking for Groq fallback...', geminiErr)
        if (groqKey) {
          const result = await callGroq({ resumeText, jobDescription, file })
          analysis = result.analysis
          model = result.model
          provider = 'groq'
        } else {
          throw geminiErr
        }
      }
    } else if (groqKey) {
      const result = await callGroq({ resumeText, jobDescription, file })
      analysis = result.analysis
      model = result.model
      provider = 'groq'
    } else {
      return NextResponse.json({ error: 'Neither GEMINI_API_KEY nor GROQ_API_KEY is configured in .env.local.' }, { status: 500 })
    }

    // Validate analysis shape
    const isValidArray = (v: any) => Array.isArray(v)
    const validRoadmap = isValidArray(analysis?.roadmap) && analysis.roadmap.every((r: any) => r && typeof r.week === 'number' && typeof r.title === 'string')
    const validSkills = isValidArray(analysis?.verifiedSkills) && isValidArray(analysis?.requiredSkills) && isValidArray(analysis?.missingRequirements)
    const validFit = typeof analysis?.fitScore === 'number' && analysis.fitScore >= 0 && analysis.fitScore <= 100

    if (!validFit || !validSkills || !validRoadmap) {
      return NextResponse.json({
        error: 'LLM returned malformed analysis. Expected {fitScore:number, verifiedSkills:[], requiredSkills:[], missingRequirements:[], roadmap:[]}.',
        raw: analysis,
      }, { status: 502 })
    }

    return NextResponse.json({ provider, model, analysis })
  } catch (err: any) {
    return NextResponse.json({ error: String(err?.message || err) }, { status: 500 })
  }
}
