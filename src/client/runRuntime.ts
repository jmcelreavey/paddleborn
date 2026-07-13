import { RUN_TICK_MS, RUN_TRACE_VERSION, MAX_RUN_TICKS } from '../shared/constants';
import { RunEngine, type RunConfig } from '../shared/RunEngine';
import type { RunInputEvent, RunMode, RunTrace } from '../shared/types';

export class ClientRunRuntime {
  readonly engine: RunEngine;
  readonly mode: RunMode;
  readonly runId: string;
  private readonly events: RunInputEvent[] = [];
  private accumulatorMs = 0;
  private tick = 0;
  private slowActive = false;
  private pendingTargetY = 250;
  private appliedTargetY: number | null = null;

  constructor(runId: string, mode: RunMode, config: RunConfig) {
    this.runId = runId;
    this.mode = mode;
    this.engine = new RunEngine(config);
  }

  advance(deltaMs: number) {
    if (this.engine.isTerminal() || this.engine.snapshot().waitingDraft) return;
    this.accumulatorMs += Math.min(deltaMs, 100);
    while (this.accumulatorMs >= RUN_TICK_MS) {
      if (this.tick >= MAX_RUN_TICKS - 1) {
        this.engine.forceTimeout();
        this.accumulatorMs = 0;
        return;
      }
      this.applyPendingTarget();
      this.engine.update(RUN_TICK_MS / 1000, this.slowActive);
      this.accumulatorMs -= RUN_TICK_MS;
      this.tick += 1;
      if (this.engine.isTerminal() || this.engine.snapshot().waitingDraft) {
        this.accumulatorMs = 0;
        return;
      }
    }
  }

  setPaddleTarget(targetY: number) {
    this.pendingTargetY = Math.round(Math.max(0, Math.min(500, targetY)));
  }

  movePaddleBy(distance: number) {
    this.setPaddleTarget(this.pendingTargetY + distance);
  }

  setSlow(active: boolean) {
    if (this.slowActive === active) return;
    this.slowActive = active;
    this.record({ tick: this.tick, type: 'slow', active });
  }

  activateFamiliar() {
    if (!this.engine.activateFamiliar()) return false;
    this.record({ tick: this.tick, type: 'familiar' });
    return true;
  }

  choosePerk(perkId: string) {
    if (!this.engine.choosePerk(perkId)) return false;
    this.record({ tick: this.tick, type: 'perk', perkId });
    return true;
  }

  retireRun() {
    if (!this.engine.retireRun()) return false;
    this.record({ tick: this.tick, type: 'retire' });
    return true;
  }

  trace(): RunTrace {
    return { version: RUN_TRACE_VERSION, ticks: this.tick, events: [...this.events] };
  }

  private record(event: RunInputEvent) {
    const previous = this.events[this.events.length - 1];
    if (event.type === 'target' && previous?.type === 'target' && previous.tick === event.tick) {
      this.events[this.events.length - 1] = event;
      return;
    }
    this.events.push(event);
  }

  private applyPendingTarget() {
    if (this.tick % 4 !== 0 || this.appliedTargetY === this.pendingTargetY) return;
    this.appliedTargetY = this.pendingTargetY;
    this.engine.setPaddleTarget(this.pendingTargetY);
    this.record({ tick: this.tick, type: 'target', targetY: this.pendingTargetY });
  }
}
