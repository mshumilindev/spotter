import type { BodyStatus } from '../../domain/models'

type BodyAnalysisResponse = Pick<
  BodyStatus,
  'weakMuscles' | 'asymmetries' | 'postureIndicators' | 'focusRecommendations' | 'confidence'
>

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string')

function parseAnalysisResponse(value: unknown): BodyAnalysisResponse {
  if (!value || typeof value !== 'object') {
    throw new Error('Invalid body analysis response')
  }

  const record = value as Record<string, unknown>

  return {
    weakMuscles: isStringArray(record.weakMuscles)
      ? record.weakMuscles.filter((item): item is BodyAnalysisResponse['weakMuscles'][number] =>
          ['chest', 'back', 'legs', 'shoulders', 'biceps', 'triceps', 'core'].includes(item),
        )
      : [],
    asymmetries: isStringArray(record.asymmetries) ? record.asymmetries : [],
    postureIndicators: isStringArray(record.postureIndicators) ? record.postureIndicators : [],
    focusRecommendations: isStringArray(record.focusRecommendations) ? record.focusRecommendations : [],
    confidence: typeof record.confidence === 'number' ? Math.min(Math.max(record.confidence, 0), 1) : 0,
  }
}

const toDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not read image file'))
    reader.readAsDataURL(file)
  })

export async function requestBodyAnalysis(files: {
  front: File
  side: File
  back: File
}, idToken: string): Promise<BodyAnalysisResponse> {
  const endpoint = import.meta.env.VITE_BODY_ANALYSIS_ENDPOINT as string | undefined

  if (!endpoint) {
    throw new Error('Body analysis endpoint is not configured')
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      images: {
        front: await toDataUrl(files.front),
        side: await toDataUrl(files.side),
        back: await toDataUrl(files.back),
      },
    }),
  })

  if (!response.ok) {
    throw new Error('Body analysis request failed')
  }

  return parseAnalysisResponse(await response.json())
}
