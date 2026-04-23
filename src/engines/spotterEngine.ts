import { allEquipment, muscles } from '../domain/constants'
import { exerciseLibrary } from '../domain/exercises'
import type {
  BodySignal,
  EngineOutput,
  Exercise,
  Goal,
  Level,
  Muscle,
  ProgramArchitecture,
  ProgramExercise,
  SetAdaptation,
  TrainingDay,
  TrainingState,
  UserProfile,
} from '../domain/types'
import type {
  BodyStatus,
  DailyInsights,
  EngineInput,
  GymSetup,
  HabitLog,
  PreferenceMemory,
  ProgramInputs,
  SavedProgram,
  WorkoutSession,
} from '../domain/models'
import { defaultPreferenceMemory } from '../domain/defaults'

type ProgramGenerationState = {
  profile: UserProfile
  lifestyle: {
    sleepHours: number
    proteinGrams: number
    waterLiters: number
    alcoholUnits: number
    steps: number
    mealsReady: boolean
  }
  gym: {
    hour: number
    crowd: number
    unavailable: string[]
    feedback: string
  }
  preferenceMemory?: PreferenceMemory
}

type ResolvedArchitecture = Exclude<ProgramArchitecture, 'system-choice'>

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max)

const levelRank = (level: Level) =>
  level === 'beginner' ? 1 : level === 'intermediate' ? 2 : 3

const average = (values: number[], fallback = 0) =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : fallback

export function buildHistorySignals(recentSessions: WorkoutSession[] = []) {
  const completed = recentSessions.filter((session) => session.status === 'completed')
  const recent = completed.slice(0, 6)
  const totalSets = recent.reduce((sum, session) => sum + session.summary.totalSets, 0)
  const totalVolume = recent.reduce((sum, session) => sum + (session.summary.totalVolume ?? 0), 0)
  const averageRpe = average(
    recent
      .map((session) => session.summary.averageRpe)
      .filter((value): value is number => typeof value === 'number'),
    7,
  )
  const adherence = average(recent.map((session) => session.summary.adherence ?? 0), recent.length ? 0 : 1)
  const failureCount = recent.reduce((sum, session) => sum + (session.summary.failureCount ?? 0), 0)
  const hardFeedbackCount = recent.filter((session) => session.summary.feedback === 'too-hard').length
  const easyFeedbackCount = recent.filter((session) => session.summary.feedback === 'too-easy').length
  const missedSignal = recentSessions.length === 0 ? 0 : Math.max(0, 3 - recent.length)
  const plateau =
    recent.length >= 4 &&
    recent.slice(0, 2).reduce((sum, session) => sum + (session.summary.totalVolume ?? 0), 0) <=
      recent.slice(2, 4).reduce((sum, session) => sum + (session.summary.totalVolume ?? 0), 0) * 1.02
  const keyExerciseProgress = new Map<string, number>()
  const completedDates = new Set(completed.map((session) => session.startedAtIso.slice(0, 10)))
  let streakDays = 0
  const cursor = new Date()

  for (let index = 0; index < 14; index += 1) {
    const dateKey = cursor.toISOString().slice(0, 10)
    if (!completedDates.has(dateKey)) break
    streakDays += 1
    cursor.setDate(cursor.getDate() - 1)
  }

  recent.forEach((session) => {
    session.summary.exerciseSummaries?.forEach((exercise) => {
      keyExerciseProgress.set(exercise.exerciseId, Math.max(keyExerciseProgress.get(exercise.exerciseId) ?? 0, exercise.volume))
    })
  })

  return {
    completedCount: completed.length,
    totalSets,
    totalVolume,
    averageRpe,
    adherence,
    failureCount,
    hardFeedbackCount,
    easyFeedbackCount,
    missedSignal,
    plateau,
    streakDays,
    keyExerciseProgress,
  }
}

export function lifestyleEngine(lifestyle: ProgramGenerationState['lifestyle']) {
  const sleepScore = clamp(lifestyle.sleepHours / 8, 0.45, 1.15)
  const proteinScore = clamp(lifestyle.proteinGrams / 150, 0.55, 1.1)
  const waterScore = clamp(lifestyle.waterLiters / 3, 0.6, 1.08)
  const alcoholPenalty = clamp(lifestyle.alcoholUnits * 0.06, 0, 0.35)
  const mealPenalty = lifestyle.mealsReady ? 0 : 0.07
  const activityBonus = lifestyle.steps > 9000 ? 0.04 : lifestyle.steps < 3500 ? -0.04 : 0
  const readiness = clamp(
    (sleepScore * 0.38 + proteinScore * 0.24 + waterScore * 0.2 + 0.18 + activityBonus) *
      100 -
      alcoholPenalty * 100 -
      mealPenalty * 100,
    35,
    100,
  )
  const intensityMultiplier = clamp(readiness / 88, 0.68, 1.08)
  const volumeMultiplier = clamp(readiness / 82, 0.62, 1.12)
  const type: TrainingDay['type'] = readiness < 58 ? 'recovery' : readiness < 76 ? 'light' : 'heavy'
  const reasons = [
    lifestyle.sleepHours < 6.5 ? 'low sleep lowers intensity' : 'sleep supports training load',
    lifestyle.proteinGrams < 120 ? 'low protein reduces growth allocation' : 'protein target is usable',
    lifestyle.waterLiters < 2.2 ? 'hydration limits performance' : 'hydration is acceptable',
    lifestyle.alcoholUnits > 0 ? 'alcohol reduces recovery score' : 'no alcohol penalty',
    lifestyle.mealsReady ? 'meal timing supports session scheduling' : 'missing meals reduce readiness',
  ]

  return { readiness, intensityMultiplier, volumeMultiplier, type, reasons }
}

export function gymIntelligenceEngine(gym: ProgramGenerationState['gym']) {
  const peak = gym.hour >= 17 && gym.hour <= 20
  const lunch = gym.hour >= 11 && gym.hour <= 13
  const density = clamp(gym.crowd + (peak ? 12 : lunch ? 5 : -4), 0, 100)
  const usage = Object.fromEntries(
    muscles.map((muscle) => {
      const upperBias = ['chest', 'back', 'shoulders', 'biceps', 'triceps'].includes(muscle)
      const legBias = muscle === 'legs'
      const base = upperBias && peak ? 72 : legBias && peak ? 38 : upperBias && lunch ? 56 : 42
      const feedbackBias = gym.feedback.toLowerCase().includes(muscle) ? 8 : 0
      const focusNoise = muscle === 'chest' && peak ? 10 : muscle === 'back' ? 4 : 0

      return [muscle, clamp(base + density * 0.22 + focusNoise + feedbackBias, 12, 96)]
    }),
  ) as Record<Muscle, number>

  const actions = [
    density > 72 ? 'change exercise order away from high-traffic stations' : 'normal exercise order is available',
    usage.chest > 76 ? 'avoid early chest work; upper body is crowded' : 'chest stations are acceptable',
    gym.unavailable.length ? 'substitute unavailable equipment' : 'equipment map is open',
    density > 84 ? 'consider moving workout time or training day' : 'current time remains trainable',
  ]

  return {
    density,
    densityLabel: density > 75 ? 'busy' : density > 48 ? 'moderate' : 'open',
    muscleUsage: usage,
    actions,
  }
}

export function buildTrainingState(
  lifestyle: ReturnType<typeof lifestyleEngine>,
  gym: ReturnType<typeof gymIntelligenceEngine>,
  history = buildHistorySignals(),
): TrainingState {
  const historyFatigue = history.averageRpe > 8.7 ? 10 : history.averageRpe > 8 ? 5 : 0
  const failureFatigue = clamp(history.failureCount * 3, 0, 15)
  const feedbackFatigue = clamp(history.hardFeedbackCount * 4 - history.easyFeedbackCount * 2, -6, 12)
  const adherencePenalty = history.adherence < 0.72 ? 8 : history.adherence < 0.88 ? 4 : 0
  const fatigue = clamp(
    100 - lifestyle.readiness + gym.density * 0.22 + historyFatigue + failureFatigue + feedbackFatigue + history.missedSignal * 4,
    18,
    96,
  )
  const recovery = clamp(lifestyle.readiness - gym.density * 0.08 - failureFatigue - adherencePenalty, 24, 98)
  const jointTolerance = clamp(lifestyle.readiness - fatigue * 0.18, 25, 100)
  const progress = clamp(
    62 +
      lifestyle.volumeMultiplier * 14 -
      fatigue * 0.12 +
      (history.totalVolume > 0 ? 5 : 0) -
      (history.plateau ? 12 : 0) -
      adherencePenalty,
    24,
    96,
  )

  return { readiness: lifestyle.readiness, fatigue, recovery, jointTolerance, progress }
}

export function recoveryEngine(
  state: TrainingState,
  lifestyle: ReturnType<typeof lifestyleEngine>,
  goal: Goal,
  history = buildHistorySignals(),
) {
  const reasons: string[] = []
  let action: 'train' | 'rest' | 'light session' | 'deload' = 'train'

  if (state.fatigue > 82 || state.recovery < 46 || history.failureCount >= 4) {
    action = 'rest'
    reasons.push('fatigue is too high for productive loading')
  } else if (state.fatigue > 70 || lifestyle.type === 'recovery' || history.adherence < 0.72) {
    action = 'light session'
    reasons.push('readiness calls for reduced training stress')
  } else if ((state.progress < 38 && state.fatigue > 62) || history.plateau) {
    action = 'deload'
    reasons.push(history.plateau ? 'recent volume trend has plateaued' : 'progress is stalling while fatigue is elevated')
  } else {
    reasons.push('training stress is within tolerance')
  }

  let cardio: 'none' | 'walking' | 'LISS' | 'HIIT' = 'none'
  if (state.fatigue > 72 || state.recovery < 55) cardio = 'walking'
  else if (goal === 'fat-loss') cardio = 'LISS'
  else if (goal === 'recomposition' && state.readiness > 82) cardio = 'HIIT'

  if (state.fatigue > 72 && cardio === 'HIIT') cardio = 'walking'

  return { action, cardio, reasons }
}

function decisionPriority(
  state: TrainingState,
  history: ReturnType<typeof buildHistorySignals>,
): EngineOutput['priority'] {
  if (state.jointTolerance < 42 || history.failureCount >= 4) {
    return { top: 'safety', reasons: ['joint tolerance and failed sets override optimization'] }
  }
  if (state.recovery < 55 || state.fatigue > 72) {
    return { top: 'recovery', reasons: ['recovery controls today before progression'] }
  }
  if (history.adherence < 0.72) {
    return { top: 'adherence', reasons: ['missed or incomplete sessions lower expected load'] }
  }

  return { top: 'optimization', reasons: ['signals allow progression and gym-load optimization'] }
}

function resolveArchitecture(
  profile: UserProfile,
  gym: ReturnType<typeof gymIntelligenceEngine>,
  history: ReturnType<typeof buildHistorySignals>,
  body: BodySignal,
): EngineOutput['architecture'] {
  const chosen = profile.architecture ?? 'system-choice'
  let resolved: ResolvedArchitecture =
    profile.frequency <= 3 ? 'full-body' : profile.frequency === 4 ? 'upper-lower' : 'push-pull-legs'
  let reason = 'system matched split to frequency and recovery capacity'

  if (chosen !== 'system-choice') {
    resolved = chosen
    reason = 'user selected this architecture'
  }

  if (chosen === 'system-choice' && history.adherence < 0.72 && profile.frequency >= 4) {
    resolved = 'upper-lower'
    reason = 'adherence is low, so system recommends fewer distinct day types'
  }

  if (chosen === 'system-choice' && history.plateau && profile.focusMuscles.length) {
    resolved = 'specialization'
    reason = 'plateau and focus muscles call for a specialization block'
  }

  if (chosen === 'system-choice' && body.confidence >= 0.65 && body.weakMuscles.length) {
    resolved = 'specialization'
    reason = 'body analysis found weak groups with usable confidence'
  }

  if (chosen === 'system-choice' && gym.density > 82) {
    resolved = profile.frequency <= 3 ? 'full-body' : 'upper-lower'
    reason = 'high gym density favors flexible days with fewer station conflicts'
  }

  const recoveryFit = resolved === 'full-body' || resolved === 'upper-lower' ? 100 - Math.max(0, gym.density - 65) : 82
  const adherenceFit = history.adherence * 100
  const bodyFit = body.confidence >= 0.65 && body.weakMuscles.length && resolved === 'specialization' ? 92 : 74
  const progressFit = history.plateau ? (resolved === 'specialization' ? 86 : 48) : 82
  const fitScore = clamp(recoveryFit * 0.28 + adherenceFit * 0.26 + bodyFit * 0.2 + progressFit * 0.26, 0, 100)
  const phase =
    history.missedSignal >= 2
      ? 'return-after-break'
      : fitScore < 55 || history.failureCount >= 4
        ? 'recovery'
        : body.confidence >= 0.65 && body.weakMuscles.length
          ? 'specialization'
          : history.completedCount >= 8 && !history.plateau
            ? 'maintenance'
            : 'build'
  const switchRecommendation =
    chosen !== 'system-choice' && fitScore < 58
      ? `Consider system choice or ${resolved === 'classic-split' ? 'upper-lower' : 'full-body'} for better recovery fit.`
      : chosen === 'system-choice' && reason !== 'system matched split to frequency and recovery capacity'
        ? reason
        : null

  return { selected: chosen, resolved, reason, fitScore, switchRecommendation, phase }
}

function splitForArchitecture(architecture: ResolvedArchitecture, frequency: number) {
  const splits: Record<ResolvedArchitecture, string[]> = {
    'full-body': ['Full Body A', 'Full Body B', 'Full Body C', 'Full Body D'],
    'upper-lower': ['Upper A', 'Lower A', 'Upper B', 'Lower B', 'Recovery Pump'],
    'push-pull-legs': ['Push', 'Pull', 'Legs', 'Push B', 'Pull B', 'Legs B'],
    'classic-split': ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms'],
    specialization: ['Priority', 'Lower', 'Upper Support', 'Priority B', 'Recovery Pump'],
  }

  return splits[architecture].slice(0, frequency)
}

function canUseExercise(exercise: Exercise, profile: UserProfile, available: string[]) {
  const hasEquipment = exercise.equipment.every((item) => available.includes(item))
  const hasSkill = levelRank(profile.level) >= levelRank(exercise.skill)
  const blockedByMovement = profile.movementRestrictions.includes(exercise.movement)
  const blockedByShoulder =
    profile.injuries.includes('shoulder') &&
    exercise.jointStress > 6 &&
    exercise.muscles.includes('shoulders')
  const blockedByKnee =
    profile.injuries.includes('knee') && exercise.jointStress > 6 && exercise.movement === 'squat'

  return hasEquipment && hasSkill && !blockedByMovement && !blockedByShoulder && !blockedByKnee
}

function selectExercise(
  target: Muscle,
  profile: UserProfile,
  available: string[],
  body: BodySignal,
  gym: ReturnType<typeof gymIntelligenceEngine>,
  usedGroups: Set<string>,
  memory: PreferenceMemory = defaultPreferenceMemory,
) {
  const candidates = exerciseLibrary
    .filter((exercise) => exercise.muscles.includes(target))
    .filter((exercise) => canUseExercise(exercise, profile, available))
    .sort((a, b) => scoreExercise(a, profile, body, gym, usedGroups, memory) - scoreExercise(b, profile, body, gym, usedGroups, memory))

  const fallback = exerciseLibrary.find((exercise) => exercise.id === 'plank') ?? exerciseLibrary[0]

  if (!fallback) {
    throw new Error('Exercise library is empty.')
  }

  return candidates[0] ?? fallback
}

function scoreExercise(
  exercise: Exercise,
  profile: UserProfile,
  body: BodySignal,
  gym: ReturnType<typeof gymIntelligenceEngine>,
  usedGroups: Set<string>,
  memory: PreferenceMemory = defaultPreferenceMemory,
) {
  const weakBoost = body.weakMuscles.some((muscle) => exercise.muscles.includes(muscle)) ? -3 : 0
  const preferredBoost = profile.preferredExercises.includes(exercise.id) ? -5 : 0
  const manualBoost = profile.mode === 'manual' && profile.preferredExercises.includes(exercise.id) ? -7 : 0
  const crowd =
    exercise.muscles.reduce((sum, muscle) => sum + gym.muscleUsage[muscle], 0) / exercise.muscles.length
  const repeated = usedGroups.has(exercise.substitutionGroup) ? 8 : 0
  const avoidedPenalty = memory.avoidedExercises.includes(exercise.id) ? 12 : 0
  const substitutionBoost = Object.values(memory.preferredSubstitutions).includes(exercise.id) ? -4 : 0

  return (
    exercise.fatigueCost +
    exercise.jointStress +
    crowd / 18 +
    repeated +
    avoidedPenalty +
    weakBoost +
    preferredBoost +
    manualBoost +
    substitutionBoost
  )
}

export function generateProgram(
  state: ProgramGenerationState,
  lifestyle: ReturnType<typeof lifestyleEngine>,
  gym: ReturnType<typeof gymIntelligenceEngine>,
  body: BodySignal,
  recovery: ReturnType<typeof recoveryEngine>,
  history = buildHistorySignals(),
  architecture = resolveArchitecture(state.profile, gym, history, body),
) {
  const { profile } = state
  const memory = state.preferenceMemory ?? defaultPreferenceMemory
  const available = allEquipment.filter((item) => !state.gym.unavailable.includes(item))
  const split = splitForArchitecture(architecture.resolved, profile.frequency)
  const weeklyTargets = [
    ...new Set<Muscle>([...profile.focusMuscles, ...body.weakMuscles, 'legs', 'back', 'chest']),
  ]
  const maxExercises = profile.sessionMinutes >= 70 ? 6 : profile.sessionMinutes >= 50 ? 5 : 4
  const baseSets = profile.level === 'advanced' ? 4 : profile.level === 'intermediate' ? 3 : 2
  const adaptiveMode = profile.mode === 'adaptive'
  const progressionMultiplier =
    adaptiveMode && history.completedCount >= 3 && history.adherence > 0.9 && !history.plateau ? 1.08 : 1
  const plateauMultiplier = adaptiveMode && history.plateau ? 0.86 : 1
  const feedbackMultiplier = history.hardFeedbackCount >= 2 ? 0.86 : history.easyFeedbackCount >= 2 ? 1.04 : 1
  const memoryLoadBias = 1 - (state.preferenceMemory?.lighterLoadBias ?? 0)
  const setMultiplier =
    profile.mode === 'manual'
      ? 0.96
      : recovery.action === 'deload'
        ? 0.62
        : recovery.action === 'light session'
          ? 0.72
          : progressionMultiplier * plateauMultiplier * feedbackMultiplier

  return split.slice(0, profile.frequency).map((name, dayIndex) => {
    const usedGroups = new Set<string>()
    const targetMuscles = weeklyTargets
      .slice(dayIndex)
      .concat(weeklyTargets.slice(0, dayIndex))
      .slice(0, maxExercises)
    const exercises = targetMuscles.map((target, index) => {
      const exercise = selectExercise(target, profile, available, body, gym, usedGroups, memory)
      usedGroups.add(exercise.substitutionGroup)
      const previousBest = history.keyExerciseProgress.get(exercise.id) ?? 0
      const historyLoadBias = adaptiveMode && previousBest > 0 && recovery.action === 'train' ? 1.03 : 1
      const load = Math.round(
        (40 + index * 8 + levelRank(profile.level) * 12) * lifestyle.intensityMultiplier * historyLoadBias * memoryLoadBias,
      )
      const sets = clamp(Math.round(baseSets * lifestyle.volumeMultiplier * setMultiplier), 1, 5)
      const reps =
        recovery.action === 'deload'
          ? '8-10'
          : profile.goal === 'strength'
            ? '3-6'
            : profile.goal === 'fat-loss'
              ? '10-15'
              : '6-12'
      const note =
        gym.muscleUsage[target] > 74
          ? 'substituted toward lower-crowd equipment'
          : body.weakMuscles.includes(target)
            ? 'body analysis priority'
            : adaptiveMode && history.plateau
              ? 'plateau rebalance slot'
            : profile.mode === 'manual'
              ? 'manual program validated'
              : profile.mode === 'auto'
                ? 'auto-generated base slot'
              : 'standard slot'

      return { exercise, sets, reps, load, intensity: lifestyle.intensityMultiplier, note }
    })

    return { name, targetMuscles, exercises, type: lifestyle.type }
  })
}

export function adaptationForSet(
  exercise: ProgramExercise,
  actualReps: number,
  targetRpe: number,
  state: TrainingState,
): SetAdaptation {
  if (state.jointTolerance < 42 || targetRpe >= 10) {
    return {
      title: 'Stop or substitute',
      nextLoad: Math.max(0, exercise.load - 10),
      nextReps: 'technical reps only',
      reason: 'joint tolerance or RPE breached the stop rule',
    }
  }
  if (actualReps < Number(exercise.reps.split('-')[0]) || targetRpe > 8.5 || state.fatigue > 74) {
    return {
      title: 'Reduce load',
      nextLoad: Math.round(exercise.load * 0.94),
      nextReps: exercise.reps,
      reason: 'performance dropped below the slot target',
    }
  }
  if (actualReps > Number(exercise.reps.split('-').at(-1)) && targetRpe < 7.5 && state.readiness > 78) {
    return {
      title: 'Progress load',
      nextLoad: Math.round(exercise.load * 1.025),
      nextReps: exercise.reps,
      reason: 'reps exceeded target with recoverable effort',
    }
  }

  return {
    title: 'Hold prescription',
    nextLoad: exercise.load,
    nextReps: exercise.reps,
    reason: 'set landed inside the expected performance band',
  }
}

export function hashProgramInputs(input: ProgramInputs) {
  return JSON.stringify({
    core: input.profileCore,
    preferences: input.profilePreferences,
    gym: input.gymSetup,
    body: input.bodyStatus,
    history: (input.recentSessions ?? []).slice(0, 3).map((session) => ({
      id: session.id,
      status: session.status,
      totalVolume: session.summary.totalVolume,
      adherence: session.summary.adherence,
      failureCount: session.summary.failureCount,
    })),
  })
}

function profileFromInput(input: EngineInput): UserProfile {
  return {
    ...input.profileCore,
    ...input.profilePreferences,
  }
}

function lifestyleFromInput(habits: HabitLog) {
  return {
    sleepHours: habits.sleepHours,
    proteinGrams: habits.proteinGrams,
    waterLiters: habits.waterLiters,
    alcoholUnits: habits.alcoholUnits,
    steps: habits.steps,
    mealsReady: habits.mealsReady,
  }
}

function gymFromInput(gym: GymSetup) {
  return {
    hour: gym.trainingHour,
    crowd: gym.crowd,
    unavailable: gym.unavailable,
    feedback: gym.feedback,
  }
}

function bodyStatusSignal(bodyStatus: BodyStatus): BodySignal {
  const missing = [
    !bodyStatus.frontPhotoReady ? 'front photo missing' : '',
    !bodyStatus.sidePhotoReady ? 'side photo missing' : '',
    !bodyStatus.backPhotoReady ? 'back photo missing' : '',
  ].filter(Boolean)

  return {
    weakMuscles: bodyStatus.weakMuscles ?? [],
    asymmetries: bodyStatus.asymmetries ?? [],
    posture: bodyStatus.postureIndicators?.length ? bodyStatus.postureIndicators : missing.length ? missing : ['photo status recorded'],
    recommendations: bodyStatus.focusRecommendations?.length
      ? bodyStatus.focusRecommendations
      : ['Photo-based analysis is optional. Spotter can train without it.'],
    confidence: bodyStatus.confidence ?? 0,
  }
}

export function runDecisionEngine(input: EngineInput): EngineOutput {
  const profile = profileFromInput(input)
  const lifestyle = lifestyleEngine(lifestyleFromInput(input.habitsToday))
  const gym = gymIntelligenceEngine(gymFromInput(input.gymSetup))
  const history = buildHistorySignals(input.recentSessions)
  const body = bodyStatusSignal(input.bodyStatus)
  const trainingState = buildTrainingState(lifestyle, gym, history)
  const recovery = recoveryEngine(trainingState, lifestyle, profile.goal, history)
  const state: ProgramGenerationState = {
    profile,
    lifestyle: lifestyleFromInput(input.habitsToday),
    gym: gymFromInput(input.gymSetup),
    preferenceMemory: input.preferenceMemory,
  }
  const architecture = resolveArchitecture(profile, gym, history, body)
  const program = generateProgram(state, lifestyle, gym, body, recovery, history, architecture)
  const priority = decisionPriority(trainingState, history)
  const crowdedMuscles = muscles.filter((muscle) => gym.muscleUsage[muscle] > 76)
  const schedule =
    recovery.action === 'rest'
      ? 'Rest today. Resume when recovery improves.'
      : !input.habitsToday.mealsReady
        ? 'Train after a meal window.'
        : crowdedMuscles.length
          ? `Start away from ${crowdedMuscles.slice(0, 2).join(' and ')} at ${input.gymSetup.trainingHour}:00.`
          : `Train at ${input.gymSetup.trainingHour}:00.`

  return { lifestyle, gym, recovery, state: trainingState, schedule, program, body, architecture, priority }
}

export function buildSavedProgram(input: EngineInput, previousVersion: number): SavedProgram {
  const generatedAtIso = new Date().toISOString()
  const output = runDecisionEngine(input)

  return {
    id: 'current',
    version: previousVersion + 1,
    generatedAtIso,
    updatedAtIso: generatedAtIso,
    inputHash: hashProgramInputs(input),
    days: output.program,
    explanations: [
      output.schedule,
      `Priority: ${output.priority.top}`,
      `Architecture: ${output.architecture.resolved} because ${output.architecture.reason}`,
      `Phase: ${output.architecture.phase}`,
      ...output.lifestyle.reasons.slice(0, 2),
      ...output.recovery.reasons.slice(0, 1),
      ...output.gym.actions.slice(0, 1),
    ],
  }
}

export function resolveTrainingRuntime(input: EngineInput, currentProgram?: SavedProgram | null) {
  const decision = runDecisionEngine(input)
  const inputHash = hashProgramInputs(input)
  const programStale = Boolean(currentProgram?.version && currentProgram.inputHash !== inputHash)
  const warnings = [
    programStale ? 'Program inputs changed. Regenerate current program.' : '',
    decision.priority.top === 'safety' ? 'Safety priority is active. Stop or reduce risky loading.' : '',
    decision.recovery.action !== 'train' ? `Recovery changed today to ${decision.recovery.action}.` : '',
    decision.gym.density > 75 ? 'Gym density is high. Substitutions or exercise order changes may be needed.' : '',
    decision.body.confidence > 0 && decision.body.confidence < 0.55
      ? 'Body analysis confidence is low. Treat body signals as advisory only.'
      : '',
  ].filter(Boolean)

  return {
    inputHash,
    decision,
    currentProgram: currentProgram ?? null,
    programStale,
    warnings,
    programFitScore: decision.architecture.fitScore,
    phase: decision.architecture.phase,
    explanations: [
      decision.schedule,
      decision.architecture.reason,
      ...decision.lifestyle.reasons,
      ...decision.recovery.reasons,
      ...decision.priority.reasons,
    ],
    confidence: {
      body: decision.body.confidence,
      system: clamp((decision.state.readiness + decision.state.recovery + decision.state.jointTolerance) / 300, 0.2, 1),
    },
  }
}

export function buildDailyInsights(
  input: EngineInput,
  recentSessions: WorkoutSession[],
): DailyInsights {
  const output = runDecisionEngine(input)
  const history = buildHistorySignals(recentSessions)
  const completed = recentSessions.filter((session) => session.status === 'completed')
  const compliance = completed.length
    ? `${Math.round(history.adherence * 100)}% adherence · ${history.streakDays} day streak`
    : 'No completed sessions yet'
  const trend = history.plateau
    ? 'Volume plateau detected. Regenerate program or use a lighter week.'
    : history.totalVolume > 0
      ? `${Math.round(history.totalVolume).toLocaleString()} kg recent volume logged.`
      : 'Log more sessions for trends.'

  return {
    dateKey: input.habitsToday.dateKey,
    recoveryScore: Math.round(output.state.recovery),
    cardioSuggestion: output.recovery.cardio,
    compliance,
    trend,
    action: output.schedule,
    computedAtIso: new Date().toISOString(),
  }
}
