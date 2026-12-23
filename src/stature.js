import {Vector3, MathUtils} from 'three'

const {clamp, damp, lerp} = MathUtils
const gravity = 9.9

// How far the animal has risen onto its hind legs. It unfolds like a
// spring, but it comes down as a weight: tipping over takes .45 s, and the
// ribs give way over the palms on landing.
export function stature() {
  const from = new Vector3(), to = new Vector3()
  const state = {tall: 0, fall: 0, jolt: 0, reset, update}
  let pace = 0, beam = 3, pass = 0

  // Free height above the feet. The beam of a doorway counts a step before
  // the head gets there; there is no time to duck underneath it.
  function headroom(space, p, yaw, ahead) {
    from.set(p.x-Math.sin(yaw)*ahead, p.y+1.18, p.z-Math.cos(yaw)*ahead)
    return 1.18 + 1.9*space.ray(from, to.copy(from).setY(from.y+1.9))
  }

  function reset() {
    state.tall = state.fall = state.jolt = pace = pass = 0
  }

  function update(dt, wanted, space, p, yaw, speed) {
    state.jolt = damp(state.jolt, 0, 8.5, dt)
    if (!wanted && !state.tall) return
    if (space) {
      const far = .62 + .55*speed
      const room = Math.min(headroom(space, p, yaw, 0), headroom(space, p, yaw, .62), headroom(space, p, yaw, far))
      // A beam is thin. Stay down until the shoulders are out from under it.
      if (room <= beam || pass <= 0) {
        beam = room
        pass = far + .5
      } else pass -= Math.max(speed, .5)*dt
      wanted = Math.min(wanted, clamp((beam-1.6)/(lerp(2.75, 2.34, clamp(speed/4, 0, 1))-1.6), 0, 1))
    }
    if (wanted < state.tall) {
      pace = Math.min(pace, 0) - gravity*dt
      state.tall = Math.max(wanted, state.tall + pace*dt)
      state.fall = 1
      if (state.tall === wanted) {
        if (wanted < .1) state.jolt = clamp(-pace/4, 0, 1)
        pace = 0
      }
    } else {
      pace += (17*(wanted-state.tall) - 7.6*pace)*dt
      state.tall = Math.min(1, state.tall + pace*dt)
      if (state.tall > wanted-.0005 && pace < .001) {state.tall = wanted; pace = 0}
      state.fall = damp(state.fall, 0, 6, dt)
    }
  }
  return state
}
