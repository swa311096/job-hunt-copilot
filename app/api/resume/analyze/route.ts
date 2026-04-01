import { NextRequest, NextResponse } from 'next/server'
import { anthropic, MODEL } from '@/lib/claude'
import { supabase } from '@/lib/supabase'
import { extractTextFromBuffer } from '@/lib/extract-text'

export interface BulletResult {
  original: string
  rewrite: string
  reason: string
  relevance_score: number // 0-10
}

export interface AnalysisResult {
  fit_score: number
  bullet_results: BulletResult[]
  top_missing_keywords: string[]
  analysis_id?: string
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get('resume') as File | null
    const jdText = formData.get('jd_text') as string | null
    const resumeId = formData.get('resume_id') as string | null

    if (!jdText?.trim()) {
      return NextResponse.json({ error: 'Job description is required' }, { status: 400 })
    }

    let bullets: string[] = []
    let rawText = ''

    if (file) {
      const buffer = Buffer.from(await file.arrayBuffer())
      const extracted = await extractTextFromBuffer(buffer, file.type)
      rawText = extracted.text
      bullets = extracted.bullets
    } else if (resumeId) {
      // Load from DB
      const { data: resume } = await supabase
        .from('resumes')
        .select('raw_text, bullets')
        .eq('id', resumeId)
        .single()
      if (!resume) return NextResponse.json({ error: 'Resume not found' }, { status: 404 })
      rawText = resume.raw_text ?? ''
      bullets = resume.bullets ?? []
    } else {
      return NextResponse.json({ error: 'Provide a resume file or resume_id' }, { status: 400 })
    }

    if (bullets.length === 0) {
      return NextResponse.json({ error: 'No bullet points found in resume' }, { status: 422 })
    }

    const numberedBullets = bullets.map((b, i) => `${i + 1}. ${b}`).join('\n')

    const prompt = `You are a resume bullet coach helping a candidate optimize their resume for a specific job.

IMPORTANT RULES:
- Do NOT reformat or restructure the resume
- Do NOT change the order of bullets
- Preserve all numbers, metrics, and company names exactly
- Return ONLY valid JSON, no markdown, no prose

JOB DESCRIPTION:
${jdText.trim().slice(0, 3000)}

RESUME BULLETS (numbered):
${numberedBullets}

Return a JSON object with this exact shape:
{
  "fit_score": <integer 0-100, overall match between resume and JD>,
  "top_missing_keywords": [<up to 5 important JD keywords not in resume>],
  "bullet_results": [
    {
      "original": "<exact original bullet text>",
      "rewrite": "<improved bullet, same structure, stronger impact words, JD-aligned>",
      "reason": "<one sentence: what changed and why it's stronger>",
      "relevance_score": <integer 0-10, how relevant this bullet is to the JD>
    }
  ]
}

bullet_results must have one entry per bullet in the same order.`

    const message = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 4096,
      messages: [{ role: 'user', content: prompt }],
    })

    const responseText = message.content[0].type === 'text' ? message.content[0].text : ''

    // Strip any markdown code fences if present
    const cleaned = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    const parsed: AnalysisResult = JSON.parse(cleaned)

    // Save to DB if we have a resume reference
    if (resumeId) {
      const { data: saved } = await supabase
        .from('resume_analyses')
        .insert({
          resume_id: resumeId,
          jd_text: jdText.trim(),
          fit_score: parsed.fit_score,
          bullet_results: parsed.bullet_results,
        })
        .select('id')
        .single()
      if (saved) parsed.analysis_id = saved.id
    } else if (rawText) {
      // Save the resume first, then the analysis
      const { data: savedResume } = await supabase
        .from('resumes')
        .insert({
          name: file?.name ?? 'Uploaded Resume',
          raw_text: rawText,
          bullets,
        })
        .select('id')
        .single()

      if (savedResume) {
        const { data: saved } = await supabase
          .from('resume_analyses')
          .insert({
            resume_id: savedResume.id,
            jd_text: jdText.trim(),
            fit_score: parsed.fit_score,
            bullet_results: parsed.bullet_results,
          })
          .select('id')
          .single()
        if (saved) parsed.analysis_id = saved.id
      }
    }

    return NextResponse.json(parsed)
  } catch (err) {
    console.error('Resume analysis error:', err)
    return NextResponse.json({ error: 'Analysis failed' }, { status: 500 })
  }
}
