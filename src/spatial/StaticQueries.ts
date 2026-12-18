import {
  BoxGeometry,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Matrix4,
  Ray,
  Vector3,
} from 'three'
import { MeshBVH } from 'three-mesh-bvh'

// World-space proxies, independent of render detail and Rapier body handles.
// Box faces share corners. Roof panels also occlude the camera where there
// is no walkable collider. Dynamic objects stay out of the static tree.
const box = new BoxGeometry()
const position = box.attributes.position
const index = box.index!
const vertex = new Vector3()
export class StaticQueries {
  private positions: number[] = []
  private indices: number[] = []
  private owners: string[] = []
  private tree?: MeshBVH
  private ray = new Ray()
  private delta = new Vector3()

  addBox(name: string, transform: Matrix4) {
    const start = this.positions.length / 3
    for (let i = 0; i < position.count; i++) {
      vertex.fromBufferAttribute(position, i).applyMatrix4(transform)
      this.positions.push(vertex.x, vertex.y, vertex.z)
    }
    for (let i = 0; i < index.count; i += 3) {
      this.indices.push(start + index.getX(i), start + index.getX(i + 1), start + index.getX(i + 2))
      this.owners.push(name)
    }
    this.tree = undefined
  }

  addPanel(name: string, frame: Matrix4, points: [number, number, number][]) {
    const start = this.positions.length / 3
    for (const p of points) {
      vertex.set(...p).applyMatrix4(frame)
      this.positions.push(vertex.x, vertex.y, vertex.z)
    }
    for (let i = 2; i < points.length; i++) {
      this.indices.push(start, start + i - 1, start + i)
      this.owners.push(name)
    }
    this.tree = undefined
  }

  // Build once after region assembly. A later addition invalidates the index.
  build() {
    if (!this.tree && this.indices.length) {
      const geometry = new BufferGeometry()
      geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
      geometry.setIndex(this.indices)
      // Keep the source triangle order for identifying the hit structure.
      this.tree = new MeshBVH(geometry, { indirect: true })
    }
    return this.tree
  }

  pick(origin: Vector3, direction: Vector3, range: number) {
    if (range <= 0 || direction.lengthSq() === 0) return null
    this.ray.origin.copy(origin)
    this.ray.direction.copy(direction).normalize()
    const hit = this.build()?.raycastFirst(this.ray, DoubleSide, 0, range)
    if (!hit || hit.faceIndex == null) return null
    return { name: this.owners[hit.faceIndex], distance: hit.distance, point: hit.point }
  }

  occluded(start: Vector3, end: Vector3) {
    const range = this.delta.subVectors(end, start).length()
    return this.pick(start, this.delta, range - 0.002) !== null
  }
}
