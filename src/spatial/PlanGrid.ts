// Immutable footprints may span several cells. Queries inspect just one cell,
// then the caller applies the exact circle or segment distance calculation.
export class PlanGrid<T> {
  private rows = new Map<number, Map<number, T[]>>()
  private empty: T[] = []
  constructor(private size: number) {}
  insert(value: T, left: number, top: number, right: number, bottom: number) {
    for (let j = Math.floor(top / this.size); j <= Math.floor(bottom / this.size); j++) {
      let row = this.rows.get(j)
      if (!row) {
        row = new Map()
        this.rows.set(j, row)
      }
      for (let i = Math.floor(left / this.size); i <= Math.floor(right / this.size); i++) {
        let bucket = row.get(i)
        if (!bucket) {
          bucket = []
          row.set(i, bucket)
        }
        bucket.push(value)
      }
    }
  }
  at(x: number, z: number): readonly T[] {
    return this.rows.get(Math.floor(z / this.size))?.get(Math.floor(x / this.size)) ?? this.empty
  }
}
