/** Kleiner typisierter Eventbus. `clear()` beendet alle Abos beim Levelwechsel (kein Listener-Leck). */
export class Bus<M extends object> {
  private map = new Map<keyof M, Set<(p: never) => void>>();
  on<K extends keyof M>(k: K, f: (p: M[K]) => void): () => void {
    let s = this.map.get(k);
    if (!s) this.map.set(k, (s = new Set()));
    s.add(f as (p: never) => void);
    return () => {
      s.delete(f as (p: never) => void);
    };
  }
  emit<K extends keyof M>(k: K, p: M[K]): void {
    this.map.get(k)?.forEach((f) => (f as (p: M[K]) => void)(p));
  }
  clear(): void {
    this.map.clear();
  }
  get size(): number {
    let n = 0;
    this.map.forEach((s) => (n += s.size));
    return n;
  }
}
