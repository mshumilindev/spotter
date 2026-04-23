import type {
  BodyStatus,
  DailyInsights,
  GymPatterns,
  GymSetup,
  HabitLog,
  ProfileCore,
  ProfilePreferences,
  ProgramMeta,
  PreferenceMemory,
} from './models'

export const getDateKey = (date = new Date()) => date.toISOString().slice(0, 10)

export const defaultProfileCore: ProfileCore = {
  level: 'intermediate',
  goal: 'hypertrophy',
  frequency: 4,
  sessionMinutes: 60,
}

export const defaultProfilePreferences: ProfilePreferences = {
  mode: 'adaptive',
  architecture: 'system-choice',
  focusMuscles: ['back', 'shoulders'],
  preferredExercises: ['lat-pulldown', 'lateral-raise'],
  injuries: [],
  movementRestrictions: [],
}

export const defaultGymSetup: GymSetup = {
  trainingHour: 17,
  crowd: 68,
  unavailable: ['rack'],
  feedback: 'Upper body stations fill quickly after work.',
}

export const defaultGymPatterns: GymPatterns = {
  updatedAtIso: null,
  notes: '',
  avoidedEquipment: [],
  crowdedMuscles: [],
}

export const defaultHabitLog = (dateKey = getDateKey()): HabitLog => ({
  dateKey,
  sleepHours: 7,
  proteinGrams: 145,
  waterLiters: 2.6,
  alcoholUnits: 0,
  steps: 7200,
  mealsReady: true,
})

export const defaultProgramMeta: ProgramMeta = {
  lastGeneratedAtIso: null,
  version: 0,
  inputHash: null,
}

export const defaultBodyStatus: BodyStatus = {
  frontPhotoReady: false,
  sidePhotoReady: false,
  backPhotoReady: false,
  frontPhotoName: '',
  sidePhotoName: '',
  backPhotoName: '',
  weakMuscles: [],
  asymmetries: [],
  postureIndicators: [],
  focusRecommendations: [],
  confidence: 0,
  analysisStatus: 'not-ready',
  analysisUpdatedAtIso: null,
  note: 'Add front, side, and back photos to run body analysis.',
}

export const defaultDailyInsights = (dateKey = getDateKey()): DailyInsights => ({
  dateKey,
  recoveryScore: 0,
  cardioSuggestion: 'none',
  compliance: 'No saved data yet.',
  trend: 'Log a session to build a trend.',
  action: 'Complete onboarding, habits, and generate a program.',
  computedAtIso: new Date().toISOString(),
})

export const defaultPreferenceMemory: PreferenceMemory = {
  updatedAtIso: null,
  avoidedExercises: [],
  preferredSubstitutions: {},
  lighterLoadBias: 0,
  overrideCount: 0,
  crowdedAvoidanceCount: 0,
  hardSessionCount: 0,
  easySessionCount: 0,
}
