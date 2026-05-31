"use client"

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

const AnalysisPage = () => {
  const [analysis, setAnalysis] = useState<any | null>(null)
  const router = useRouter()

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('analysisResult')
      if (raw) {
        setAnalysis(JSON.parse(raw))
        // optionally clear storage
        // sessionStorage.removeItem('analysisResult')
      } else {
        // no result, go back to home
        router.replace('/')
      }
    } catch (err) {
      router.replace('/')
    }
  }, [router])

  if (!analysis) return null

  // support being passed either the analysis object directly or a wrapper { analysis }
  const payload = analysis.analysis ? analysis.analysis : analysis
  const verifiedSkills: string[] = payload?.verifiedSkills ?? []
  const requiredSkills: string[] = payload?.requiredSkills ?? []
  const missingRequirements: string[] = payload?.missingRequirements ?? []
  const roadmap: any[] = payload?.roadmap ?? []
  const fitScore = typeof payload?.fitScore === 'number' ? payload.fitScore : null

  const getFitScoreTone = (score: number | null) => {
    if (score === null) {
      return { ringColor: '#cbd5e1', text: 'text-slate-400' }
    }

    if (score >= 85) {
      return { ringColor: '#34d399', text: 'text-emerald-700' }
    }

    if (score >= 60) {
      return { ringColor: '#fbbf24', text: 'text-amber-700' }
    }

    return { ringColor: '#fb7185', text: 'text-rose-700' }
  }

  const fitScoreTone = getFitScoreTone(fitScore)
  const fillPercentage = fitScore === null ? 0 : Math.max(0, Math.min(100, fitScore))

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto w-full max-w-7xl px-6 py-14">
        <div className="mb-10 flex items-start justify-between gap-6">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Analysis Complete</h1>
            <p className="mt-2 text-sm text-slate-500">Target Role requires focused upskilling based on your current resume.</p>
          </div>

          <button
            type="button"
            onClick={() => router.push('/')}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            New Analysis
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
          <aside className="space-y-6">
            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <div className="text-center text-xs font-medium uppercase tracking-wide text-slate-500">Fit Score</div>
              <div className="mx-auto mt-4 flex h-36 w-36 items-center justify-center rounded-full bg-slate-100 p-3">
                <div
                  className="flex h-full w-full items-center justify-center rounded-full"
                  style={{
                    background: fitScore === null
                      ? '#f1f5f9'
                      : `conic-gradient(from 180deg, ${fitScoreTone.ringColor} 0 ${fillPercentage}%, #e2e8f0 ${fillPercentage}% 100%)`,
                  }}
                >
                  <div className="flex h-[78%] w-[78%] items-center justify-center rounded-full bg-white text-4xl font-bold text-slate-900">
                    <span className={fitScoreTone.text}>{payload?.fitScore ?? '--'}%</span>
                  </div>
                </div>
              </div>
              <p className="mt-4 text-center text-sm text-slate-500">
                You have {verifiedSkills.length} out of {requiredSkills.length} required skills.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <h4 className="text-lg font-semibold text-slate-900">Skill Alignment</h4>

              <div className="mt-4">
                <div className="text-xs font-semibold uppercase tracking-wide text-emerald-600">Verified Skills</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {verifiedSkills.length > 0 ? (
                    verifiedSkills.map((s: string) => (
                      <span key={s} className="rounded-full bg-emerald-50 px-3 py-1 text-sm text-emerald-700 ring-1 ring-emerald-100">
                        {s}
                      </span>
                    ))
                  ) : (
                    <p className="text-sm text-slate-400">No verified skills found.</p>
                  )}
                </div>
              </div>

              <div className="mt-5">
                <div className="text-xs font-semibold uppercase tracking-wide text-rose-600">Missing Requirements</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {missingRequirements.length > 0 ? (
                    missingRequirements.map((s: string) => (
                      <span key={s} className="rounded-full bg-rose-50 px-3 py-1 text-sm text-rose-700 ring-1 ring-rose-100">
                        {s}
                      </span>
                    ))
                  ) : (
                    <p className="text-sm text-slate-400">No missing requirements detected.</p>
                  )}
                </div>
              </div>
            </div>
          </aside>

          <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-semibold text-slate-900">Your Custom Roadmap</h3>
                <p className="mt-1 text-sm text-slate-500">Generated based on your specific missing requirements.</p>
              </div>

              <div className="rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700">
                {roadmap.length} Week Path
              </div>
            </div>

            <div className="mt-6">
              {roadmap.length > 0 ? (
                <div className="relative">
                  {/* center line for large screens */}
                  <div className="hidden lg:block absolute left-1/2 top-0 h-full w-px bg-slate-200 -translate-x-1/2" />

                  <div className="space-y-8">
                    {roadmap.map((r: any, i: number) => (
                      <div key={r.title} className="relative lg:flex lg:items-start">
                        {/* card */}
                        <div className={`lg:w-1/2 ${i % 2 === 0 ? 'lg:pr-8 lg:ml-auto' : 'lg:pl-8 lg:mr-auto'}`}>
                          <div className="rounded-xl border border-slate-100 bg-slate-50 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                            <div className="text-xs font-semibold uppercase tracking-wide text-indigo-600">Week {r.week}</div>
                            <div className="mt-2 text-lg font-semibold text-slate-900">{r.title}</div>
                            <p className="mt-2 text-sm leading-6 text-slate-600">{r.description}</p>
                            <a href={r.resourcesUrl} className="mt-3 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-700">
                              View Study Resources →
                            </a>
                          </div>
                        </div>

                        {/* center marker */}
                        <div className="absolute left-1/2 top-6 -translate-x-1/2 lg:static lg:flex-none">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-slate-200">
                            <div className="h-3 w-3 rounded-full bg-indigo-600" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-400">
                  No roadmap was generated yet.
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}

export default AnalysisPage
