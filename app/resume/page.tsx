'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import type { AnalysisResult, BulletResult } from '@/app/api/resume/analyze/route'

type Status = 'idle' | 'loading' | 'done' | 'error'

export default function ResumePage() {
  const [file, setFile] = useState<File | null>(null)
  const [jdText, setJdText] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [error, setError] = useState('')

  async function handleAnalyze() {
    if (!file || !jdText.trim()) return
    setStatus('loading')
    setError('')

    const formData = new FormData()
    formData.append('resume', file)
    formData.append('jd_text', jdText)

    const res = await fetch('/api/resume/analyze', { method: 'POST', body: formData })
    const data = await res.json()

    if (!res.ok) {
      setError(data.error ?? 'Something went wrong')
      setStatus('error')
      return
    }

    setResult(data)
    setStatus('done')
  }

  const sortedBullets = result
    ? [...result.bullet_results].sort((a, b) => a.relevance_score - b.relevance_score)
    : []

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-semibold mb-1">Resume Optimizer</h1>
      <p className="text-muted-foreground text-sm mb-8">
        Bullet-level analysis against a specific JD. Get rewrites that keep your structure intact.
      </p>

      <div className="grid gap-6 mb-8">
        {/* Upload */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">1. Upload your resume</CardTitle>
          </CardHeader>
          <CardContent>
            <input
              type="file"
              accept=".pdf,.docx,.doc"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="text-sm"
            />
            {file && (
              <p className="text-xs text-muted-foreground mt-2">{file.name}</p>
            )}
          </CardContent>
        </Card>

        {/* JD */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">2. Paste the job description</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Paste the full job description here..."
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              rows={8}
              className="text-sm font-mono resize-none"
            />
          </CardContent>
        </Card>

        <Button
          onClick={handleAnalyze}
          disabled={!file || !jdText.trim() || status === 'loading'}
          className="w-fit"
        >
          {status === 'loading' ? 'Analyzing...' : 'Analyze Bullets'}
        </Button>

        {status === 'error' && (
          <p className="text-sm text-red-600">{error}</p>
        )}
      </div>

      {/* Results */}
      {status === 'done' && result && (
        <div className="space-y-6">
          {/* Summary row */}
          <div className="flex gap-4 items-center flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Fit score</span>
              <FitScore score={result.fit_score} />
            </div>
            {result.top_missing_keywords?.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm text-muted-foreground">Missing keywords:</span>
                {result.top_missing_keywords.map((kw) => (
                  <Badge key={kw} variant="outline" className="text-xs">
                    {kw}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Bullet table — sorted lowest relevance first (most urgent fixes) */}
          <div>
            <p className="text-sm text-muted-foreground mb-3">
              Showing {sortedBullets.length} bullets — weakest match first.
            </p>
            <div className="space-y-4">
              {sortedBullets.map((b, i) => (
                <BulletCard key={i} bullet={b} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function FitScore({ score }: { score: number }) {
  const color =
    score >= 70 ? 'text-green-600' : score >= 45 ? 'text-yellow-600' : 'text-red-600'
  return <span className={`text-lg font-semibold ${color}`}>{score}/100</span>
}

function BulletCard({ bullet }: { bullet: BulletResult }) {
  const [copied, setCopied] = useState(false)

  function copy() {
    navigator.clipboard.writeText(bullet.rewrite)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const relevanceColor =
    bullet.relevance_score >= 7
      ? 'bg-green-100 text-green-700'
      : bullet.relevance_score >= 4
      ? 'bg-yellow-100 text-yellow-700'
      : 'bg-red-100 text-red-700'

  return (
    <Card className="border">
      <CardContent className="pt-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${relevanceColor}`}>
            Relevance {bullet.relevance_score}/10
          </span>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Original</Label>
            <p className="text-sm leading-relaxed text-muted-foreground bg-muted/40 rounded-md p-3">
              {bullet.original}
            </p>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Suggested rewrite</Label>
            <p className="text-sm leading-relaxed bg-green-50 dark:bg-green-950/20 rounded-md p-3 border border-green-200 dark:border-green-900">
              {bullet.rewrite}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground italic">{bullet.reason}</p>
          <Button variant="outline" size="sm" onClick={copy} className="shrink-0 text-xs h-7">
            {copied ? 'Copied' : 'Copy rewrite'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
