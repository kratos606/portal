import type Ammo from 'ammojs3'
import init from 'ammojs3/dist/ammo.wasm.js'
import binary from 'ammojs3/dist/ammo.wasm.wasm?url'
import { Vector3 } from 'three'

export type Bullet = typeof Ammo
let pending: Promise<Bullet> | undefined
export function loadPhysics() {
  return (pending ??= fetch(binary)
    .then((res) => res.arrayBuffer())
    .then((wasmBinary) => init.call({}, { wasmBinary }))
    .catch((err) => {
      pending = undefined
      throw err
    }))
}

const SCENERY = 1,
  PLAYER = 2,
  CUBE = 4
export const PLAYER_H = 0.9,
  PLAYER_R = 0.35,
  CUBE_H = 0.49
const zero = new Vector3()

export class Body {
  readonly pos = new Vector3()
  readonly vel = new Vector3()
  readonly incoming = new Vector3()
  grounded = false
  cooldown = 0
  private mask: number
  private inWorld = false

  constructor(
    private sim: Physics,
    readonly rb: Ammo.btRigidBody,
    readonly kind: number,
  ) {
    this.mask = kind === PLAYER ? SCENERY | CUBE : kind === CUBE ? SCENERY | PLAYER : PLAYER | CUBE
    this.enable(true)
    this.sync()
  }
  get player() {
    return this.kind === PLAYER
  }
  get half() {
    return this.player ? PLAYER_H : CUBE_H
  }
  get radius() {
    return this.player ? PLAYER_R : CUBE_H
  }

  enable(on: boolean) {
    if (this.inWorld === on) return
    if (on) this.sim.world.addRigidBody(this.rb, this.kind, this.mask)
    else this.sim.world.removeRigidBody(this.rb)
    this.inWorld = on
  }

  held(yes: boolean) {
    this.enable(false)
    this.magnet(false)
    this.mask = yes ? SCENERY : SCENERY | PLAYER
    this.enable(true)
    this.rb.activate(true)
  }

  magnet(active: boolean) {
    const free = active ? 0 : 1
    this.rb.setLinearFactor(this.sim.vector(free, free, free))
    this.rb.activate(true)
  }

  sync() {
    const p = this.rb.getWorldTransform().getOrigin()
    const v = this.rb.getLinearVelocity()
    this.pos.set(p.x(), p.y(), p.z())
    this.vel.set(v.x(), v.y(), v.z())
  }

  velocity(v: Vector3) {
    this.vel.copy(v)
    this.rb.setLinearVelocity(this.sim.vector(v.x, v.y, v.z))
    this.rb.activate(true)
  }

  warp(p: Vector3, v = zero) {
    const tr = this.sim.transform
    tr.setIdentity()
    tr.setOrigin(this.sim.vector(p.x, p.y, p.z))
    this.rb.setCenterOfMassTransform(tr)
    this.rb.getMotionState().setWorldTransform(tr)
    this.pos.copy(p)
    this.grounded = false
    this.velocity(v)
  }
}

export class Physics {
  private readonly resources: object[] = []
  private readonly bodies: Body[] = []
  private readonly dynamic: Body[] = []
  private readonly dispatcher: Ammo.btCollisionDispatcher
  private readonly tmp: Ammo.btVector3
  readonly world: Ammo.btDiscreteDynamicsWorld
  readonly transform: Ammo.btTransform

  constructor(private A: Bullet) {
    const config = this.own(new A.btDefaultCollisionConfiguration())
    this.dispatcher = this.own(new A.btCollisionDispatcher(config))
    const broadphase = this.own(new A.btDbvtBroadphase())
    const solver = this.own(new A.btSequentialImpulseConstraintSolver())
    this.world = this.own(new A.btDiscreteDynamicsWorld(this.dispatcher, broadphase, solver, config))
    this.tmp = this.own(new A.btVector3(0, 0, 0))
    this.transform = this.own(new A.btTransform())
    this.world.setGravity(this.vector(0, -18, 0))
  }

  private own<T extends object>(resource: T) {
    this.resources.push(resource)
    return resource
  }

  vector(x: number, y: number, z: number) {
    this.tmp.setValue(x, y, z)
    return this.tmp
  }

  private add(shape: Ammo.btCollisionShape, position: Vector3, mass: number, group: number) {
    this.own(shape)
    this.transform.setIdentity()
    this.transform.setOrigin(this.vector(position.x, position.y, position.z))
    const motion = this.own(new this.A.btDefaultMotionState(this.transform))
    const inertia = this.vector(0, 0, 0)
    if (mass) shape.calculateLocalInertia(mass, inertia)
    const info = new this.A.btRigidBodyConstructionInfo(mass, motion, shape, inertia)
    const rb = this.own(new this.A.btRigidBody(info))
    this.A.destroy(info)
    rb.setUserIndex(this.bodies.length)
    rb.setFriction(group === PLAYER ? 0 : 0.94)
    rb.setRestitution(0)
    if (mass) {
      rb.setAngularFactor(this.vector(0, 0, 0))
      rb.setActivationState(4)
      rb.setDamping(group === PLAYER ? 0 : 0.12, 0.95)
      rb.setCcdMotionThreshold(0.24)
      rb.setCcdSweptSphereRadius(group === PLAYER ? 0.29 : 0.43)
    }
    const body = new Body(this, rb, group)
    this.bodies.push(body)
    if (mass) this.dynamic.push(body)
    return body
  }

  player(position: Vector3) {
    return this.add(new this.A.btCapsuleShape(PLAYER_R, (PLAYER_H - PLAYER_R) * 2), position, 68, PLAYER)
  }

  cube(position: Vector3) {
    return this.add(new this.A.btBoxShape(this.vector(CUBE_H, CUBE_H, CUBE_H)), position, 14, CUBE)
  }

  solid(center: Vector3, size: Vector3) {
    return this.add(new this.A.btBoxShape(this.vector(size.x / 2, size.y / 2, size.z / 2)), center, 0, SCENERY)
  }

  step(dt: number) {
    for (const b of this.dynamic) {
      b.grounded = false
      b.incoming.copy(b.vel)
      b.cooldown -= dt
    }
    this.world.stepSimulation(dt, 0)
    for (const b of this.dynamic) b.sync()
    // Preserve any upward contact even when another manifold touches a wall.
    for (let i = 0; i < this.dispatcher.getNumManifolds(); i++) {
      const manifold = this.dispatcher.getManifoldByIndexInternal(i)
      for (let j = 0; j < manifold.getNumContacts(); j++) {
        const pt = manifold.getContactPoint(j)
        if (pt.getDistance() > 0.04) continue
        const ny = pt.get_m_normalWorldOnB().y()
        if (ny > 0.6) this.bodies[manifold.getBody0().getUserIndex()].grounded = true
        if (ny < -0.6) this.bodies[manifold.getBody1().getUserIndex()].grounded = true
      }
    }
  }

  dispose() {
    for (const b of this.bodies) b.enable(false)
    // Emscripten objects own native memory. Release in reverse dependency order.
    for (let i = this.resources.length - 1; i >= 0; i--) this.A.destroy(this.resources[i])
    this.resources.length = 0
  }
}
