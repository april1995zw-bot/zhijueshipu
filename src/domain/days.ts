import { STRICT_POLICY } from './policy.ts'
import type { DayLog, DietPolicy, KetoState, Sensation } from './types.ts'

export function policyForDay(
  dayLogs: readonly DayLog[],
  date: string,
  active: DietPolicy,
  today: string,
): DietPolicy {
  const found = dayLogs.find((item) => item.date === date)
  if (found?.policySnapshot) return found.policySnapshot
  if (date === today) return active
  return STRICT_POLICY
}

function upsert(logs: readonly DayLog[], next: DayLog): readonly DayLog[] {
  return [...logs.filter((item) => item.date !== next.date), next].sort((a, b) => (a.date < b.date ? -1 : 1))
}

export function withPolicySnapshot(state: KetoState, date: string, today: string): KetoState {
  const existing = state.dayLogs.find((item) => item.date === date)
  if (existing?.policySnapshot) return state
  const policySnapshot = date === today ? state.policy : STRICT_POLICY
  return {
    ...state,
    dayLogs: upsert(state.dayLogs, { date, policySnapshot, sensation: existing?.sensation }),
  }
}

export function writeSensation(state: KetoState, date: string, today: string, sensation: Sensation): KetoState {
  const stamped = withPolicySnapshot(state, date, today)
  const existing = stamped.dayLogs.find((item) => item.date === date)
  return {
    ...stamped,
    dayLogs: upsert(stamped.dayLogs, { date, policySnapshot: existing?.policySnapshot, sensation }),
  }
}

export function activatePolicy(state: KetoState, policy: DietPolicy, today: string): KetoState {
  const existing = state.dayLogs.find((item) => item.date === today)
  return {
    ...state,
    policy,
    dayLogs: upsert(state.dayLogs, { date: today, policySnapshot: policy, sensation: existing?.sensation }),
  }
}
