const admin = require('firebase-admin')
const { defineSecret } = require('firebase-functions/params')
const { onRequest } = require('firebase-functions/v2/https')

admin.initializeApp()

const openAiApiKey = defineSecret('OPENAI_API_KEY')

const allowedMuscles = ['chest', 'back', 'legs', 'shoulders', 'biceps', 'triceps', 'core']

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

function stringArray(value) {
  return Array.isArray(value) ? value.filter((item) => typeof item === 'string').slice(0, 8) : []
}

function normalizeAnalysis(value) {
  const record = value && typeof value === 'object' ? value : {}
  const confidence = typeof record.confidence === 'number' ? clamp(record.confidence, 0, 1) : 0

  return {
    weakMuscles: stringArray(record.weakMuscles).filter((item) => allowedMuscles.includes(item)),
    asymmetries: stringArray(record.asymmetries),
    postureIndicators: stringArray(record.postureIndicators),
    focusRecommendations: stringArray(record.focusRecommendations),
    confidence,
  }
}

function extractJson(text) {
  try {
    return JSON.parse(text)
  } catch {
    const match = text.match(/\{[\s\S]*\}/)
    if (!match) throw new Error('AI response did not include JSON')
    return JSON.parse(match[0])
  }
}

async function verifyBearer(req) {
  const header = req.get('authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length) : ''

  if (!token) throw new Error('Missing Firebase ID token')

  return admin.auth().verifyIdToken(token)
}

exports.analyzeBody = onRequest(
  {
    cors: true,
    secrets: [openAiApiKey],
    timeoutSeconds: 90,
    memory: '512MiB',
  },
  async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.status(204).send('')
      return
    }

    if (req.method !== 'POST') {
      res.status(405).json({ error: 'POST required' })
      return
    }

    try {
      const user = await verifyBearer(req)
      const images = req.body && req.body.images
      const front = images && images.front
      const side = images && images.side
      const back = images && images.back

      if (![front, side, back].every((item) => typeof item === 'string' && item.startsWith('data:image/'))) {
        res.status(400).json({ error: 'front, side and back images are required as data URLs' })
        return
      }

      const response = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${openAiApiKey.value()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4.1-mini',
          input: [
            {
              role: 'user',
              content: [
                {
                  type: 'input_text',
                  text:
                    'Analyze these physique photos for training programming. Return only JSON with weakMuscles, asymmetries, postureIndicators, focusRecommendations, confidence. weakMuscles must use only: chest, back, legs, shoulders, biceps, triceps, core. Do not diagnose medical conditions.',
                },
                { type: 'input_image', image_url: front },
                { type: 'input_image', image_url: side },
                { type: 'input_image', image_url: back },
              ],
            },
          ],
        }),
      })

      if (!response.ok) {
        const detail = await response.text()
        throw new Error(`OpenAI request failed: ${detail.slice(0, 240)}`)
      }

      const payload = await response.json()
      const text =
        payload.output_text ||
        payload.output?.flatMap((item) => item.content || [])
          .map((item) => item.text)
          .filter(Boolean)
          .join('\n') ||
        ''
      const analysis = normalizeAnalysis(extractJson(text))
      const status = {
        frontPhotoReady: true,
        sidePhotoReady: true,
        backPhotoReady: true,
        frontPhotoName: 'front-photo',
        sidePhotoName: 'side-photo',
        backPhotoName: 'back-photo',
        ...analysis,
        analysisStatus: analysis.confidence >= 0.35 ? 'complete' : 'failed',
        analysisUpdatedAtIso: new Date().toISOString(),
        note:
          analysis.confidence >= 0.55
            ? 'AI body analysis saved.'
            : 'AI body analysis returned low confidence. Signals are advisory only.',
      }

      await admin.firestore().doc(`users/${user.uid}/body/status`).set(status, { merge: true })

      res.json(analysis)
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Body analysis failed',
      })
    }
  },
)
