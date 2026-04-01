import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const modules = [
  {
    href: '/resume',
    title: 'Resume Optimizer',
    description: 'Bullet-level analysis and rewrites tailored to a specific JD. No formatting destruction.',
    status: 'Live',
  },
  {
    href: '/applications',
    title: 'Application Tracker',
    description: 'Connect Gmail + Outlook. Auto-track every application, interview invite, and rejection.',
    status: 'Coming soon',
  },
  {
    href: '/prep',
    title: 'Interview Prep',
    description: 'STAR story bank, PM case practice, and AI-powered mock Q&A with feedback.',
    status: 'Coming soon',
  },
]

export default function Dashboard() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold mb-1">Dashboard</h1>
      <p className="text-muted-foreground text-sm mb-8">Your proactive job search command center.</p>

      <div className="grid gap-4">
        {modules.map((m) => (
          <Link key={m.href} href={m.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{m.title}</CardTitle>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      m.status === 'Live'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {m.status}
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{m.description}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
