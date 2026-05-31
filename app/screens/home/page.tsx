"use client"

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'

const HomePage = () => {
  const [resumeText, setResumeText] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [resumeFile, setResumeFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any | null>(null)

  const router = useRouter()

  async function handleAnalyze(e?: React.FormEvent) {
    if (e) e.preventDefault()
    setLoading(true)
    setResult(null)
    try {
      const formData = new FormData()
      formData.append('resumeText', resumeText)
      formData.append('jobDescription', jobDescription)
      if (resumeFile) {
        formData.append('file', resumeFile)
      }

      const res = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      })
      const data = await res.json()
      if (!res.ok) {
        setResult(data)
        return
      }

      const analysis = data.analysis || data
      // persist result temporarily and navigate to analysis page
      try {
        sessionStorage.setItem('analysisResult', JSON.stringify(analysis))
      } catch (_) {}
      router.push('/analysis')
    } catch (err) {
      setResult({ error: String(err) })
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="bg-gray-50 w-full min-h-screen flex items-start">
      <div className="mx-auto w-full max-w-7xl py-16 px-6">
        <div className="flex flex-col items-center gap-6">
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900">Discover Your Skill Gap</h1>
          <p className="max-w-3xl text-lg text-slate-600 text-center">
            Paste your current resume and the job you want. Our AI will analyze the differences and generate a personalized, week-by-week learning roadmap.
          </p>
        </div>

        <form onSubmit={handleAnalyze} className="mt-12 mx-auto grid w-full max-w-4xl grid-cols-1 gap-6">
          <div className="rounded-lg bg-white p-6 shadow-sm border">
            <h3 className="text-sm font-medium text-slate-700 mb-4">Your Current Profile</h3>
            <div className="rounded-md border-2 border-dashed border-slate-200 bg-white h-44 flex items-center justify-center">
              <div className="text-center">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">⬆️</div>
                <p className="mt-2 text-sm text-slate-500">Click to upload your resume</p>
                <p className="text-xs text-slate-400">Supports PDF, TXT (Max 5MB)</p>
                <div className="mt-3">
                  <input
                    type="file"
                    accept=".pdf,.txt"
                    onChange={e => setResumeFile(e.target.files?.[0] || null)}
                  />
                  {resumeFile && <p className="mt-2 text-xs text-slate-500">Selected: {resumeFile.name}</p>}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-white p-6 shadow-sm border">
            <h3 className="text-sm font-medium text-slate-700 mb-4">Target Job Description</h3>
            <textarea
              value={jobDescription}
              onChange={e => setJobDescription(e.target.value)}
              placeholder="Paste the requirements of the job you want..."
              className="w-full rounded-md border p-4 h-48 resize-none bg-gray-50"
            />
          </div>

          {result?.error && (
            <div className="rounded-lg border border-rose-100 bg-rose-50 p-4 text-rose-700">
              {result.error}
            </div>
          )}

          <div className="flex justify-center">
            <button
              type="submit"
              disabled={loading}
              className="rounded-full bg-indigo-600 px-8 py-3 text-lg font-semibold text-white shadow-lg disabled:opacity-60"
            >
              {loading ? 'Analyzing…' : 'Analyze Career Gap'}
            </button>
          </div>
        </form>
      </div>
    </main>
  )
}

export default HomePage