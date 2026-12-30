/**
 * Toast queue.
 *
 * A module-level store rather than React state, so `toast.show()` works from
 * anywhere — event handlers, API clients, code outside the component tree —
 * without threading a context through. The viewport subscribes with
 * `useSyncExternalStore`.
 */
import type { ReactNode } from 'react';

export type ToastVariant = 'default' | 'info' | 'success' | 'warning' | 'destructive';
export type ToastPlacement = 'top' | 'bottom';

/** Handle given to action callbacks so they can dismiss their own toast. */
export interface ToastHandle {
  id: string;
  hide: () => void;
}

export interface ToastOptions {
  variant?: ToastVariant;
  placement?: ToastPlacement;
  /** Title line. */
  label?: string;
  description?: string;
  /** Overrides the variant's default status icon. Pass `null` for no icon. */
  icon?: ReactNode;
  /** Renders a trailing action button when set. */
  actionLabel?: string;
  onActionPress?: (handle: ToastHandle) => void;
  /** Show a close button. Defaults to true when there is no action. */
  closable?: boolean;
  /** Milliseconds before auto-dismiss. `0` keeps it up until dismissed. */
  duration?: number;
  /** Fully custom rendering. Receives the same handle as action callbacks. */
  component?: (handle: ToastHandle) => ReactNode;
}

export interface ToastItem extends ToastOptions {
  id: string;
}

const DEFAULT_DURATION = 4000;
const MICRO_EXIT_HANDOFF_MS = 220;
const TOAST_EXIT_HANDOFF_MS = 260;

let counter = 0;

interface ToastTimer {
  remaining: number;
  startedAt?: number;
  timeout?: ReturnType<typeof setTimeout>;
}

export interface ToastStoreOptions {
  /** Delay before promoting a queued toast after a floating Micro hides. */
  microExitHandoffMs?: number;
  /** Delay before showing a floating Micro after the last toast hides. */
  toastExitHandoffMs?: number;
}

export class ToastStore {
  private items: ToastItem[] = [];
  private queued: ToastItem[] = [];
  private snapshot: readonly ToastItem[] = this.items;
  private listeners = new Set<() => void>();
  private microListeners = new Set<() => void>();
  private micros = new Map<string, boolean>();
  private microBlocked = false;
  private timers = new Map<string, ToastTimer>();
  private timersPaused = false;
  private promoteTimer?: ReturnType<typeof setTimeout>;
  private unblockTimer?: ReturnType<typeof setTimeout>;
  private readonly microExitHandoffMs: number;
  private readonly toastExitHandoffMs: number;

  constructor(options: ToastStoreOptions = {}) {
    this.microExitHandoffMs = options.microExitHandoffMs ?? MICRO_EXIT_HANDOFF_MS;
    this.toastExitHandoffMs = options.toastExitHandoffMs ?? TOAST_EXIT_HANDOFF_MS;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  subscribeMicro = (listener: () => void) => {
    this.microListeners.add(listener);
    return () => {
      this.microListeners.delete(listener);
    };
  };

  getSnapshot = (): readonly ToastItem[] => this.snapshot;

  isMicroBlocked = (): boolean => this.microBlocked;

  getQueuedCount = (): number => this.queued.length;

  /**
   * Register or update a visible floating Micro pill.
   *
   * Expanded Micro pills hold incoming toasts in the queue until collapsed or
   * unmounted. Collapsed Micro pills yield briefly so incoming toasts can show
   * without ever overlapping the same top edge.
   */
  setMicroState = (id: string, expanded: boolean) => {
    const prev = this.micros.get(id);
    if (prev === expanded) return;
    this.micros.set(id, expanded);

    if (prev === true && !expanded && this.queued.length > 0 && !this.hasExpandedMicro()) {
      this.yieldMicroAndSchedulePromote();
    }
  };

  unregisterMicro = (id: string) => {
    if (!this.micros.delete(id)) return;
    if (this.queued.length === 0 || this.hasExpandedMicro()) return;

    if (this.micros.size === 0) {
      this.flushQueued();
    } else {
      this.yieldMicroAndSchedulePromote();
    }
  };

  show = (options: ToastOptions | string): string => {
    const resolved: ToastOptions =
      typeof options === 'string' ? { label: options } : options;
    const id = `toast-${++counter}`;
    const item: ToastItem = { placement: 'top', ...resolved, id };

    // A toast is already visible: stay in the active toast turn and keep Micro queued.
    if (this.items.length > 0) {
      this.clearUnblockTimer();
      this.setMicroBlocked(true);
      this.activateToast(item);
      return id;
    }

    // If a toast is waiting in the handoff queue, append behind it.
    if (this.queued.length > 0 || this.promoteTimer !== undefined) {
      this.queued = [...this.queued, item];
      if (!this.hasExpandedMicro()) {
        this.yieldMicroAndSchedulePromote();
      }
      return id;
    }

    // Wait behind an active expanded Micro pill so it never hides mid-interaction.
    if (this.hasExpandedMicro()) {
      this.queued = [...this.queued, item];
      return id;
    }

    // Wait for a visible collapsed Micro pill to finish exiting before showing toast.
    if (this.micros.size > 0 && !this.microBlocked) {
      this.queued = [...this.queued, item];
      this.yieldMicroAndSchedulePromote();
      return id;
    }

    this.clearUnblockTimer();
    this.setMicroBlocked(true);
    this.activateToast(item);
    return id;
  };

  hide = (id: string) => {
    this.clearTimer(id);
    const inItems = this.items.some((item) => item.id === id);
    const inQueued = this.queued.some((item) => item.id === id);
    if (!inItems && !inQueued) return;

    if (inQueued) {
      this.queued = this.queued.filter((item) => item.id !== id);
    }
    if (inItems) {
      this.items = this.items.filter((item) => item.id !== id);
      this.emit();
    }

    if (this.items.length === 0 && this.queued.length === 0) {
      this.clearPromoteTimer();
      if (inItems) {
        this.scheduleUnblockMicro();
      } else {
        this.setMicroBlocked(false);
      }
    }
  };

  hideAll = () => {
    this.timers.forEach((timer) => {
      if (timer.timeout !== undefined) clearTimeout(timer.timeout);
    });
    this.timers.clear();
    this.clearPromoteTimer();
    this.clearUnblockTimer();
    this.queued = [];
    const hadItems = this.items.length > 0;
    this.items = [];
    if (hadItems) this.emit();
    this.setMicroBlocked(false);
  };

  /** Pause auto-dismiss countdowns while their viewport is not visible. */
  pauseTimers = () => {
    if (this.timersPaused) return;
    this.timersPaused = true;
    const now = Date.now();

    this.timers.forEach((timer) => {
      if (timer.timeout === undefined || timer.startedAt === undefined) return;
      clearTimeout(timer.timeout);
      timer.remaining = Math.max(0, timer.remaining - (now - timer.startedAt));
      delete timer.timeout;
      delete timer.startedAt;
    });
  };

  /** Resume each auto-dismiss countdown from its remaining visible time. */
  resumeTimers = () => {
    if (!this.timersPaused) return;
    this.timersPaused = false;
    this.timers.forEach((timer, id) => this.startTimer(id, timer));
  };

  private activateToast(item: ToastItem) {
    this.items = [...this.items, item];
    this.emit();
    const duration = item.duration ?? DEFAULT_DURATION;
    if (duration > 0) {
      const timer = { remaining: duration };
      this.timers.set(item.id, timer);
      if (!this.timersPaused) this.startTimer(item.id, timer);
    }
  }

  private flushQueued() {
    this.clearPromoteTimer();
    if (this.queued.length === 0) return;
    const pending = this.queued;
    this.queued = [];
    this.clearUnblockTimer();
    this.setMicroBlocked(true);
    pending.forEach((item) => this.activateToast(item));
  }

  private yieldMicroAndSchedulePromote() {
    this.clearUnblockTimer();
    this.setMicroBlocked(true);
    if (this.promoteTimer !== undefined) return;
    if (this.microExitHandoffMs <= 0) {
      this.flushQueued();
      return;
    }
    this.promoteTimer = setTimeout(() => {
      this.promoteTimer = undefined;
      this.flushQueued();
    }, this.microExitHandoffMs);
  }

  private scheduleUnblockMicro() {
    if (!this.microBlocked || this.unblockTimer !== undefined) return;
    if (this.toastExitHandoffMs <= 0) {
      this.setMicroBlocked(false);
      return;
    }
    this.unblockTimer = setTimeout(() => {
      this.unblockTimer = undefined;
      if (this.items.length === 0 && this.queued.length === 0) {
        this.setMicroBlocked(false);
      }
    }, this.toastExitHandoffMs);
  }

  private hasExpandedMicro(): boolean {
    for (const expanded of this.micros.values()) {
      if (expanded) return true;
    }
    return false;
  }

  private setMicroBlocked(next: boolean) {
    if (this.microBlocked === next) return;
    this.microBlocked = next;
    this.microListeners.forEach((listener) => listener());
  }

  private clearTimer(id: string) {
    const timer = this.timers.get(id);
    if (timer) {
      if (timer.timeout !== undefined) clearTimeout(timer.timeout);
      this.timers.delete(id);
    }
  }

  private clearPromoteTimer() {
    if (this.promoteTimer !== undefined) {
      clearTimeout(this.promoteTimer);
      this.promoteTimer = undefined;
    }
  }

  private clearUnblockTimer() {
    if (this.unblockTimer !== undefined) {
      clearTimeout(this.unblockTimer);
      this.unblockTimer = undefined;
    }
  }

  private startTimer(id: string, timer: ToastTimer) {
    timer.startedAt = Date.now();
    timer.timeout = setTimeout(() => this.hide(id), timer.remaining);
  }

  private emit() {
    this.snapshot = this.items;
    this.listeners.forEach((listener) => listener());
  }
}

export const toastStore = new ToastStore();

/**
 * Imperative toast API. Also returned from `useToast()`.
 *
 * ```ts
 * toast.show('Saved');
 * toast.show({ variant: 'success', label: 'Deployed', actionLabel: 'View' });
 * ```
 */
export const toast = {
  show: toastStore.show,
  hide: toastStore.hide,
  hideAll: toastStore.hideAll,
};
