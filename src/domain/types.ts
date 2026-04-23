export type Level = 'beginner' | 'intermediate' | 'advanced'
export type Goal = 'strength' | 'hypertrophy' | 'fat-loss' | 'recomposition'
export type Mode = 'manual' | 'auto' | 'adaptive'
export type ProgramArchitecture =
  | 'system-choice'
  | 'full-body'
  | 'upper-lower'
  | 'push-pull-legs'
  | 'classic-split'
  | 'specialization'
export type Muscle =
  | 'chest'
  | 'back'
  | 'legs'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'core'
export type Equipment =
  | 'barbell'
  | 'dumbbells'
  | 'cables'
  | 'machines'
  | 'bench'
  | 'rack'
  | 'pull-up bar'
  | 'cardio'
export type Movement =
  | 'squat'
  | 'hinge'
  | 'horizontal push'
  | 'vertical push'
  | 'horizontal pull'
  | 'vertical pull'
  | 'isolation'
  | 'carry'

export type Exercise = {
  id: string
  name: string
  movement: Movement
  muscles: Muscle[]
  equipment: Equipment[]
  fatigueCost: number
  jointStress: number
  substitutionGroup: string
  skill: Level
}

export type UserProfile = {
  level: Level
  goal: Goal
  mode: Mode
  frequency: number
  sessionMinutes: number
  focusMuscles: Muscle[]
  preferredExercises: string[]
  injuries: string[]
  movementRestrictions: Movement[]
  architecture: ProgramArchitecture
}

export type Lifestyle = {
  sleepHours: number
  proteinGrams: number
  waterLiters: number
  alcoholUnits: number
  steps: number
  mealsReady: boolean
}

export type GymState = {
  hour: number
  crowd: number
  unavailable: Equipment[]
  feedback: string
}

export type BodySignal = {
  weakMuscles: Muscle[]
  asymmetries: string[]
  posture: string[]
  recommendations: string[]
  confidence: number
}

export type TrainingState = {
  fatigue: number
  recovery: number
  readiness: number
  jointTolerance: number
  progress: number
}

export type ProgramPhase = 'build' | 'recovery' | 'specialization' | 'maintenance' | 'return-after-break'

export type ProgramExercise = {
  exercise: Exercise
  sets: number
  reps: string
  load: number
  intensity: number
  note: string
}

export type TrainingDay = {
  name: string
  targetMuscles: Muscle[]
  exercises: ProgramExercise[]
  type: 'heavy' | 'light' | 'recovery'
}

export type EngineOutput = {
  lifestyle: {
    readiness: number
    intensityMultiplier: number
    volumeMultiplier: number
    type: TrainingDay['type']
    reasons: string[]
  }
  gym: {
    density: number
    densityLabel: string
    muscleUsage: Record<Muscle, number>
    actions: string[]
  }
  recovery: {
    action: 'train' | 'rest' | 'light session' | 'deload'
    cardio: 'none' | 'walking' | 'LISS' | 'HIIT'
    reasons: string[]
  }
  state: TrainingState
  schedule: string
  program: TrainingDay[]
  body: BodySignal
  architecture: {
    selected: ProgramArchitecture
    resolved: Exclude<ProgramArchitecture, 'system-choice'>
    reason: string
    fitScore: number
    switchRecommendation: string | null
    phase: ProgramPhase
  }
  priority: {
    top: 'safety' | 'recovery' | 'adherence' | 'optimization'
    reasons: string[]
  }
}

export type SetAdaptation = {
  title: string
  nextLoad: number
  nextReps: string
  reason: string
}
