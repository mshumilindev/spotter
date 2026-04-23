import { useState } from 'react'
import { defaultBodyStatus } from '../domain/defaults'
import type { BodyStatus } from '../domain/models'
import { requestBodyAnalysis } from '../features/body/bodyAnalysisClient'
import { useBodyStatusQuery, useSaveBodyStatusMutation } from '../features/body/bodyQueries'
import { useAuth } from '../firebase/useAuth'
import { PageSkeleton, Panel } from '../components/ui'
import { BodyMap } from '../components/SystemVisuals'

type PhotoKey = 'front' | 'side' | 'back'

const photoLabels: Record<PhotoKey, string> = {
  front: 'Front',
  side: 'Side',
  back: 'Back',
}

const photoReady = (status: BodyStatus, key: PhotoKey) =>
  key === 'front' ? status.frontPhotoReady : key === 'side' ? status.sidePhotoReady : status.backPhotoReady

const photoName = (status: BodyStatus, key: PhotoKey) =>
  key === 'front' ? status.frontPhotoName : key === 'side' ? status.sidePhotoName : status.backPhotoName

export function BodyPage() {
  const body = useBodyStatusQuery()
  const saveBody = useSaveBodyStatusMutation()
  const { user } = useAuth()
  const [draft, setDraft] = useState<BodyStatus | null>(null)
  const [files, setFiles] = useState<Partial<Record<PhotoKey, File>>>({})
  const [status, setStatus] = useState<'idle' | 'saving' | 'analyzing' | 'error'>('idle')

  if (body.isLoading && !draft) return <PageSkeleton />

  const current = draft ?? body.data ?? defaultBodyStatus
  const hasSelectedFiles = Boolean(files.front && files.side && files.back)
  const readyForAnalysis = current.frontPhotoReady && current.sidePhotoReady && current.backPhotoReady && hasSelectedFiles

  const updatePhoto = (key: PhotoKey, file: File | null) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setDraft((value) => ({
        ...(value ?? body.data ?? defaultBodyStatus),
        analysisStatus: 'failed',
        note: 'Select an image file.',
      }))
      setStatus('error')
      return
    }
    if (file.size > 4 * 1024 * 1024) {
      setDraft((value) => ({
        ...(value ?? body.data ?? defaultBodyStatus),
        analysisStatus: 'failed',
        note: 'Use an image under 4 MB.',
      }))
      setStatus('error')
      return
    }
    setFiles((value) => ({ ...value, [key]: file }))
    setStatus('idle')
    setDraft((value) => {
      const base = value ?? body.data ?? defaultBodyStatus
      const next: BodyStatus = {
        ...base,
        analysisStatus: 'ready',
        note: 'Photos are ready for AI analysis.',
      }

      if (key === 'front') return { ...next, frontPhotoReady: true, frontPhotoName: file.name }
      if (key === 'side') return { ...next, sidePhotoReady: true, sidePhotoName: file.name }
      return { ...next, backPhotoReady: true, backPhotoName: file.name }
    })
  }

  const saveStatus = (next: BodyStatus) => {
    setStatus('saving')
    saveBody.mutateAsync(next).then(() => setStatus('idle')).catch(() => setStatus('error'))
  }

  const runAnalysis = async () => {
    const front = files.front
    const side = files.side
    const back = files.back

    if (!front || !side || !back) {
      saveStatus({
        ...current,
        analysisStatus: 'failed',
        note: 'Select front, side, and back photos before running AI analysis.',
      })
      return
    }

    setStatus('analyzing')
    try {
      const idToken = await user?.getIdToken()

      if (!idToken) {
        throw new Error('Sign in again before running body analysis.')
      }

      const analysis = await requestBodyAnalysis({ front, side, back }, idToken)
      const next: BodyStatus = {
        ...current,
        ...analysis,
        analysisStatus: 'complete',
        analysisUpdatedAtIso: new Date().toISOString(),
        note:
          analysis.confidence >= 0.55
            ? 'AI analysis saved. Spotter will use these signals as deterministic inputs.'
            : 'AI analysis saved with low confidence. Spotter will treat these signals as advisory.',
      }
      setDraft(next)
      await saveBody.mutateAsync(next)
      setStatus('idle')
    } catch (error) {
      const next: BodyStatus = {
        ...current,
        analysisStatus: 'failed',
        note: error instanceof Error ? error.message : 'Body analysis failed.',
      }
      setDraft(next)
      await saveBody.mutateAsync(next)
      setStatus('error')
    }
  }

  return (
    <div className="workspace single">
      <section className="action-hero">
        <div>
          <span>Body signals</span>
          <h2>{current.analysisStatus === 'complete' ? 'Analysis ready' : 'Add body photos'}</h2>
          <p>{current.note}</p>
        </div>
        <button
          className="primary-action hero-link"
          type="button"
          disabled={!readyForAnalysis || status === 'analyzing' || status === 'saving'}
          onClick={runAnalysis}
        >
          {status === 'analyzing' ? 'Analyzing...' : 'Run AI analysis'}
        </button>
      </section>

      <Panel title="Photos">
        <div className="photo-grid">
          {(['front', 'side', 'back'] as const).map((key) => (
            <label className={photoReady(current, key) ? 'photo-slot active' : 'photo-slot'} key={key}>
              <span className="photo-slot-axis">{photoLabels[key]}</span>
              <strong>{photoName(current, key) || 'No file selected'}</strong>
              <small>{photoReady(current, key) ? 'Ready for analysis' : 'Select photo'}</small>
              <input
                type="file"
                accept="image/*"
                onChange={(event) => updatePhoto(key, event.target.files?.[0] ?? null)}
              />
            </label>
          ))}
        </div>
        <div className="button-row">
          <button className="primary-action secondary" type="button" disabled={status === 'saving'} onClick={() => saveStatus(current)}>
            Save photo status
          </button>
        </div>
        {status === 'error' ? <p className="error-text">{current.note}</p> : null}
      </Panel>

      <Panel title="Analysis">
        {current.analysisStatus === 'complete' ? (
          <div className="body-analysis-grid">
            <BodyMap weakMuscles={current.weakMuscles} confidence={current.confidence} />
            <div className="body-impact-console">
              <span>Program impact</span>
              <h3>{current.weakMuscles.length ? 'Focus distribution changed' : 'Balanced signal'}</h3>
              <ul>
                {(current.focusRecommendations.length ? current.focusRecommendations : ['Keep a balanced plan.']).map((item) => (
                  <li key={item}>{item}</li>
                ))}
                {current.weakMuscles.map((muscle) => (
                  <li key={muscle}>Increase monitored volume for {muscle} when recovery allows.</li>
                ))}
                {current.asymmetries.map((item) => (
                  <li key={item}>Use conservative progression around asymmetry: {item}.</li>
                ))}
              </ul>
            </div>
            <div className="decision-grid body-metrics">
              <div className="metric green"><span>Weak groups</span><strong>{current.weakMuscles.join(', ') || 'none'}</strong></div>
              <div className="metric blue"><span>Asymmetry</span><strong>{current.asymmetries.join(', ') || 'none'}</strong></div>
              <div className="metric amber"><span>Posture</span><strong>{current.postureIndicators.join(', ') || 'clear'}</strong></div>
              <div className="metric blue"><span>Confidence</span><strong>{Math.round(current.confidence * 100)}%</strong></div>
            </div>
          </div>
        ) : (
          <div className="body-analysis-grid">
            <BodyMap weakMuscles={[]} confidence={0} />
            <div className="body-impact-console">
              <span>Waiting for signal</span>
              <h3>Body map will drive program emphasis</h3>
              <ul>
                <li>Upload front, side, and back photos in the same session.</li>
                <li>Spotter validates confidence before using weak-group signals.</li>
                <li>Low confidence keeps training decisions conservative.</li>
              </ul>
            </div>
          </div>
        )}
      </Panel>
    </div>
  )
}
