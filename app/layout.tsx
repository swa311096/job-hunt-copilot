import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import Link from 'next/link'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Job Hunt Copilot',
  description: 'Your proactive job search command center',
}

const navItems = [
  { href: '/', label: 'Dashboard' },
  { href: '/resume', label: 'Resume Optimizer' },
  { href: '/applications', label: 'Applications' },
  { href: '/prep', label: 'Interview Prep' },
]

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex">
        {/* Sidebar */}
        <aside className="w-52 shrink-0 border-r flex flex-col px-4 py-6 gap-1">
          <div className="mb-5 px-2">
            <span className="font-semibold text-sm tracking-tight">Job Hunt Copilot</span>
          </div>
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="px-2 py-1.5 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </aside>

        {/* Page content */}
        <main className="flex-1 p-8 overflow-y-auto">{children}</main>
      </body>
    </html>
  )
}
