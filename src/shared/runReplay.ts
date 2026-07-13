import { GAME_RULESET_VERSION, MAX_RUN_TICKS, MAX_RUN_TRACE_EVENTS, RUN_TICK_MS, RUN_TRACE_VERSION } from './constants';
import { RunEngine } from './RunEngine';
import type { ReplayedRunResult, RunInputEvent, RunSession, RunTrace } from './types';

export function validateTrace(session: RunSession, trace: RunTrace) {
  if (trace.version !== RUN_TRACE_VERSION || session.rulesetVersion !== GAME_RULESET_VERSION) return 'Unsupported run ruleset';
  if (!Number.isInteger(trace.ticks) || trace.ticks < 1 || trace.ticks > MAX_RUN_TICKS) return 'Invalid run length';
  if (trace.events.length > MAX_RUN_TRACE_EVENTS) return 'Too many input events';
  let previousTick = -1;
  for (const event of trace.events) {
    if (!event || typeof event !== 'object' || !Number.isInteger(event.tick) || event.tick < previousTick || event.tick >= trace.ticks) return 'Invalid input timing';
    if (!isValidEvent(event)) return 'Invalid input event';
    previousTick = event.tick;
  }
  return null;
}

export function replayRun(session: RunSession, trace: RunTrace): { result: ReplayedRunResult } | { error: string } {
  const validationError = validateTrace(session, trace);
  if (validationError) return { error: validationError };
  const engine = new RunEngine({
    seed: session.seed,
    mode: session.mode,
    baseHp: session.simulation.baseHp,
    equippedPaddle: session.simulation.equippedPaddle,
    equippedBall: session.simulation.equippedBall,
    equippedCourt: session.simulation.equippedCourt,
    equippedFamiliar: session.simulation.equippedFamiliar,
    upgrades: session.simulation.upgrades,
    expedition: session.expedition,
  });
  let slowActive = false;
  let eventIndex = 0;

  for (let tick = 0; tick < trace.ticks; tick += 1) {
    while (trace.events[eventIndex]?.tick === tick) {
      const event = trace.events[eventIndex];
      if (!event) break;
      const error = applyEvent(engine, event, (active) => { slowActive = active; });
      if (error) return { error };
      eventIndex += 1;
    }
    engine.update(RUN_TICK_MS / 1000, slowActive);
    if (engine.isTerminal()) {
      if (trace.events.slice(eventIndex).some((event) => event.tick > tick)) return { error: 'Trace contains input after run end' };
      break;
    }
  }

  if (!engine.isTerminal()) return { error: 'Run did not reach a terminal state' };
  return { result: engine.result() };
}

function isValidEvent(event: unknown) {
  if (!isRecord(event)) return false;
  const value = event;
  if (value.type === 'target') return typeof value.targetY === 'number' && Number.isFinite(value.targetY) && value.targetY >= 0 && value.targetY <= 500;
  if (value.type === 'slow') return typeof value.active === 'boolean';
  if (value.type === 'familiar') return true;
  if (value.type === 'retire') return true;
  return value.type === 'perk' && typeof value.perkId === 'string' && value.perkId.length > 0 && value.perkId.length < 64;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object';
}

function applyEvent(engine: RunEngine, event: RunInputEvent, setSlow: (active: boolean) => void) {
  if (event.type === 'target') {
    engine.setPaddleTarget(event.targetY);
    return null;
  }
  if (event.type === 'slow') {
    setSlow(event.active);
    return null;
  }
  if (event.type === 'familiar') {
    if (!engine.activateFamiliar()) return 'Invalid familiar activation';
    return null;
  }
  if (event.type === 'retire') {
    return engine.retireRun() ? null : 'Invalid retire';
  }
  return engine.choosePerk(event.perkId) ? null : 'Invalid perk choice';
}
