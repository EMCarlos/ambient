/** Snapshot-based undo/redo stack. */
export class History<T> {
  private past: T[] = []
  private future: T[] = []
  /** What could be redone before the last change. */
  private forgotten: T[] = []
  constructor(private readonly limit = 50) {}

  /** Record the state *before* a change. */
  push(snapshot: T) {
    this.past.push(snapshot)
    if (this.past.length > this.limit) this.past.shift()
    this.forgotten = this.future
    this.future = []
  }
  /** Takes back the last `push`, as if it had never happened. */
  cancel(): T | undefined {
    this.future = this.forgotten
    return this.past.pop()
  }
  undo(current: T | ((prev: T) => T)): T | undefined { return this.move(this.past, this.future, current) }
  redo(current: T | ((next: T) => T)): T | undefined { return this.move(this.future, this.past, current) }
  private move(from: T[], to: T[], current: T | ((entry: T) => T)): T | undefined {
    const entry = from.pop()
    if (entry !== undefined) to.push(current instanceof Function ? current(entry) : current)
    return entry
  }
  get canUndo() { return this.past.length > 0 }
  get canRedo() { return this.future.length > 0 }
  clear() { this.past = []; this.future = []; this.forgotten = [] }
}
