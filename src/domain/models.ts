import type { Equipment, Goal, Level, Mode, Movement, ProgramArchitecture, ProgramExercise, TrainingDay } from './types'

export type ProfileCore = {
  level: Level
  goal: Goal
  frequency: number
  sessionMinutes: number
}

export type ProfilePreferences = {
  mode: Mode
  focusMuscles: Array<TrainingDay['targetMuscles'][number]>
  preferredExercises: string[]
  injuries: string[]
  movementRestrictions: Movement[]
  architecture: ProgramArchitecture
}

export type GymSetup = {
  trainingHour: number
  crowd: number
  unavailable: Equipment[]
  feedback: string
}

export type GymPatterns = {
  updatedAtIso: string | null
  notes: string
  avoidedEquipment: Equipment[]
  crowdedMuscles: Array<TrainingDay['targetMuscles'][number]>
}

export type HabitLog = {
  dateKey: string
  sleepHours: number
  proteinGrams: number
  waterLiters: number
  alcoholUnits: number
  steps: number
  mealsReady: boolean
}

export type SavedProgram = {
  id: string
  version: number
  generatedAtIso: string
  updatedAtIso: string
  inputHash: string
  days: TrainingDay[]
  explanations: string[]
}

export type ProgramMeta = {
  lastGeneratedAtIso: string | null
  version: number
  inputHash: string | null
}

export type BodyStatus = {
  frontPhotoReady: boolean
  sidePhotoReady: boolean
  backPhotoReady: boolean
  frontPhotoName: string
  sidePhotoName: string
  backPhotoName: string
  weakMuscles: Array<TrainingDay['targetMuscles'][number]>
  asymmetries: string[]
  postureIndicators: string[]
  focusRecommendations: string[]
  confidence: number
  analysisStatus: 'not-ready' | 'ready' | 'analyzing' | 'complete' | 'failed'
  analysisUpdatedAtIso: string | null
  note: string
}

export type WorkoutSession = {
  id: string
  programVersion: number
  dayName: string
  status: 'active' | 'completed'
  startedAtIso: string
  completedAtIso: string | null
  summary: {
    totalSets: number
    totalReps: number
    totalVolume: number
    averageRpe: number | null
    adherence: number
    failureCount: number
    feedback: 'too-hard' | 'ok' | 'too-easy' | null
    exerciseSummaries: Array<{
      exerciseId: string
      exerciseName: string
      sets: number
      reps: number
      volume: number
      averageRpe: number
    }>
  }
}

export type SetLog = {
  id: string
  exerciseId: string
  exerciseName: string
  setNumber: number
  targetReps: string
  prescribedLoad: number
  actualLoad: number
  actualReps: number
  rpe: number
  userOverride: boolean
  overrideReason: string
  substitutedFromExerciseId: string | null
  nextLoad: number
  nextReps: string
  createdAtIso: string
}

export type PreferenceMemory = {
  updatedAtIso: string | null
  avoidedExercises: string[]
  preferredSubstitutions: Record<string, string>
  lighterLoadBias: number
  overrideCount: number
  crowdedAvoidanceCount: number
  hardSessionCount: number
  easySessionCount: number
}

export type DailyInsights = {
  dateKey: string
  recoveryScore: number
  cardioSuggestion: 'none' | 'walking' | 'LISS' | 'HIIT'
  compliance: string
  trend: string
  action: string
  computedAtIso: string
}

export type ProgramInputs = {
  profileCore: ProfileCore
  profilePreferences: ProfilePreferences
  gymSetup: GymSetup
  habitsToday: HabitLog
  bodyStatus: BodyStatus
  recentSessions?: WorkoutSession[]
  preferenceMemory?: PreferenceMemory
}

export type EngineInput = ProgramInputs

export type ActiveSetTarget = ProgramExercise
