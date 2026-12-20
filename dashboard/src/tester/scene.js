/**
 * The milk tea cup, built in code: a clear tapered glass, brown-sugar milk tea
 * with syrup streaks, tapioca pearls against the wall, a sealing film, a straw
 * and a paper sleeve. No model file is needed.
 *
 * mount(host) renders into `host`, wires its `.stir` and `.rotate` buttons and
 * the window event from ./events, adds `ready` after the first frame and
 * returns a function that tears everything down.
 */
import {
  CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide,
  DynamicDrawUsage, Group, HemisphereLight, InstancedMesh, LatheGeometry, MathUtils, Matrix4,
  Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, Scene, SphereGeometry, SRGBColorSpace,
  TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { PREDICTED } from './events'

const TURN = Math.PI * 2
const clamp = MathUtils.clamp

// Glass profile: radius grows linearly from the base to the rim.
const HEIGHT = 2.9
const BASE = 0.78
const RIM = 1.0
const FILL = 2.42
const radiusAt = y => BASE + (RIM - BASE) * (y / HEIGHT)

const COLORS = {
  tea: '#2b1a12',
  sugar: '#6a3212',
  pearl: '#26120a',
  foam: '#ead6b6',
  sleeve: '#f6ead8',
  disc: '#e9a764',
}

const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function canvas(width, height) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  return [c, c.getContext('2d')]
}

function texture(c, renderer) {
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  return t
}

/** Milk tea from dark syrup at the base to pale tea at the top, with brown-sugar streaks. */
function teaTexture(renderer) {
  const [c, g] = canvas(1024, 1024)
  const fill = g.createLinearGradient(0, 0, 0, 1024)
  fill.addColorStop(0, '#e9d1ad')
  fill.addColorStop(0.32, '#d7b083')
  fill.addColorStop(0.62, '#b77a47')
  fill.addColorStop(0.8, '#7d3f19')
  fill.addColorStop(1, '#4e230c')
  g.fillStyle = fill
  g.fillRect(0, 0, 1024, 1024)
  g.filter = 'blur(11px)'
  let seed = 7
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 16; i++) {
    const x = (i / 16) * 1024 + rand() * 40
    const w = 14 + rand() * 30
    const end = 520 + rand() * 360
    g.strokeStyle = `rgba(110, 50, 16, ${0.22 + rand() * 0.18})`
    g.lineWidth = w
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(x, 40 + rand() * 120)
    for (let y = 120; y < end; y += 60) g.lineTo(x + Math.sin(y / 70 + i) * (18 + w * 0.6), y)
    g.stroke()
  }
  g.filter = 'none'
  return texture(c, renderer)
}

/** The paper sleeve, printed with the wordmark at the front (u = 0.5). */
async function sleeveTexture(renderer) {
  const family = "'Bricolage Grotesque Variable', 'Onest Variable', sans-serif"
  try {
    await document.fonts.load(`700 150px ${family}`)
  } catch {
    // The fallback face is fine.
  }
  const [c, g] = canvas(2048, 512)
  g.fillStyle = COLORS.sleeve
  g.fillRect(0, 0, 2048, 512)
  g.fillStyle = 'rgba(43, 26, 18, 0.05)'
  for (let i = 0; i < 2600; i++) g.fillRect(Math.random() * 2048, Math.random() * 512, 2, 2)
  g.strokeStyle = COLORS.tea
  g.lineWidth = 6
  for (const y of [34, 478]) {
    g.beginPath()
    g.moveTo(0, y)
    g.lineTo(2048, y)
    g.stroke()
  }
  g.textAlign = 'center'
  g.fillStyle = COLORS.tea
  g.font = `700 172px ${family}`
  g.fillText('milktea', 1024, 268)
  g.font = `600 46px ${family}`
  g.fillStyle = '#b5541f'
  g.fillText('SENTIMENT BENCHMARK', 1024, 352)
  // Three pearls as a small mark on either side of the name.
  for (const cx of [610, 1438]) {
    g.fillStyle = COLORS.tea
    for (const [dx, dy] of [[-22, 12], [22, 12], [0, -24]]) {
      g.beginPath()
      g.arc(cx + dx, 226 + dy, 17, 0, TURN)
      g.fill()
    }
  }
  return texture(c, renderer)
}

function shadowTexture(renderer) {
  const [c, g] = canvas(256, 256)
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128)
  r.addColorStop(0, 'rgba(43, 26, 18, 0.42)')
  r.addColorStop(0.55, 'rgba(43, 26, 18, 0.14)')
  r.addColorStop(1, 'rgba(43, 26, 18, 0)')
  g.fillStyle = r
  g.fillRect(0, 0, 256, 256)
  return texture(c, renderer)
}

/** A thin glass shell. A fresnel term brightens and thickens it at grazing angles. */
function glassMaterial() {
  const material = new MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.04,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.16,
    side: DoubleSide,
    depthWrite: false,
    envMapIntensity: 1.4,
  })
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float rim = pow(1.0 - clamp(abs(normal.z), 0.0, 1.0), 2.2);
      float band = 1.0 - smoothstep(0.02, 0.09, abs(normal.x + 0.72));
      outgoingLight = mix(outgoingLight, vec3(1.25, 1.22, 1.12), clamp(0.55 * rim + 0.6 * band, 0.0, 1.0));
      diffuseColor.a = min(0.9, diffuseColor.a + 0.55 * rim + 0.25 * band);
      #include <opaque_fragment>
      `,
    )
  }
  return material
}

function lathe(points, segments = 96) {
  return new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), segments)
}

function buildCup(renderer, sleeveMap) {
  const disposables = []
  const keep = x => (disposables.push(x), x)
  const cup = new Group()

  // Liquid: a solid of revolution just inside the glass, capped with foam.
  const tea = keep(teaTexture(renderer))
  const liquidPoints = [[0, 0.07]]
  for (let i = 0; i <= 24; i++) {
    const y = 0.07 + (FILL - 0.07) * (i / 24)
    liquidPoints.push([radiusAt(y) - 0.08, y])
  }
  liquidPoints.push([0, FILL])
  const liquid = new Mesh(
    keep(lathe(liquidPoints)),
    keep(new MeshStandardMaterial({ map: tea, roughness: 0.32, metalness: 0 })),
  )
  liquid.renderOrder = 1
  cup.add(liquid)

  const foam = new Mesh(
    keep(new CircleGeometry(radiusAt(FILL) - 0.08, 64)),
    keep(new MeshStandardMaterial({ color: COLORS.foam, roughness: 0.6 })),
  )
  foam.rotation.x = -Math.PI / 2
  foam.position.y = FILL + 0.001
  cup.add(foam)

  // Pearls against the wall, three loose rows, two draw calls at most.
  const pearls = []
  let seed = 11
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (const [row, y0] of [[0, 0.2], [1, 0.42], [2, 0.64]]) {
    const ring = radiusAt(y0) - 0.13
    const count = Math.floor((TURN * ring) / 0.25)
    for (let i = 0; i < count; i++) {
      pearls.push({
        a0: (i / count) * TURN + (row % 2) * (Math.PI / count) + (rand() - 0.5) * 0.12,
        y0: y0 + (rand() - 0.5) * 0.05,
        r: 0.105 + rand() * 0.02,
        phase: rand() * TURN,
        ring,
      })
    }
  }
  const pearlMesh = new InstancedMesh(
    keep(new SphereGeometry(1, 24, 16)),
    keep(
      new MeshPhysicalMaterial({
        color: COLORS.pearl,
        roughness: 0.22,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
        sheen: 0.4,
        sheenColor: new Color('#7a3a17'),
      }),
    ),
    pearls.length,
  )
  pearlMesh.instanceMatrix.setUsage(DynamicDrawUsage)
  pearlMesh.frustumCulled = false
  pearlMesh.renderOrder = 1
  cup.add(pearlMesh)

  // Glass wall with a rolled lip and a thick base.
  const glassPoints = [[0, 0], [BASE - 0.06, 0], [BASE, 0.05]]
  for (let i = 1; i <= 20; i++) {
    const y = 0.05 + (HEIGHT - 0.05) * (i / 20)
    glassPoints.push([radiusAt(y), y])
  }
  const glass = new Mesh(keep(lathe(glassPoints)), keep(glassMaterial()))
  glass.renderOrder = 3
  cup.add(glass)

  const lip = new Mesh(
    keep(new TorusGeometry(RIM + 0.005, 0.032, 12, 96)),
    keep(new MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.15, clearcoat: 1, transparent: true, opacity: 0.75 })),
  )
  lip.rotation.x = Math.PI / 2
  lip.position.y = HEIGHT
  lip.renderOrder = 3
  cup.add(lip)

  // Sealing film, slightly milky.
  const film = new Mesh(
    keep(new CircleGeometry(RIM, 64)),
    keep(
      new MeshPhysicalMaterial({
        color: '#fffaf2',
        roughness: 0.25,
        clearcoat: 0.6,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
    ),
  )
  film.rotation.x = -Math.PI / 2
  film.position.y = HEIGHT - 0.01
  film.renderOrder = 4
  cup.add(film)

  // Paper sleeve around the middle, printed at the front.
  const lowY = 1.0
  const highY = 1.95
  const sleeve = new Mesh(
    keep(new CylinderGeometry(radiusAt(highY) + 0.014, radiusAt(lowY) + 0.014, highY - lowY, 128, 1, true, Math.PI, TURN)),
    keep(new MeshStandardMaterial({ map: sleeveMap, roughness: 0.78 })),
  )
  sleeve.position.y = (lowY + highY) / 2
  sleeve.renderOrder = 4
  cup.add(sleeve)

  // Wide boba straw through the film.
  const straw = new Mesh(
    keep(new CylinderGeometry(0.09, 0.09, 4.3, 32)),
    keep(new MeshPhysicalMaterial({ color: COLORS.tea, roughness: 0.3, clearcoat: 0.8 })),
  )
  straw.position.set(0.24, 2.25, -0.08)
  straw.rotation.z = MathUtils.degToRad(-13)
  straw.rotation.x = MathUtils.degToRad(-4)
  straw.renderOrder = 2
  cup.add(straw)

  return { cup, liquid, pearls, pearlMesh, disposables }
}

export async function mount(host) {
  const probe = document.createElement('canvas')
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('WebGL tidak tersedia')

  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.setClearColor(0x000000, 0)

  // The canvas is decoration for assistive tech; the Putar 360° button carries
  // the keyboard controls, as in the original viewer.
  const canvasEl = renderer.domElement
  canvasEl.setAttribute('aria-hidden', 'true')

  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const env = pmrem.fromScene(room, 0.04).texture
  scene.environment = env
  scene.environmentIntensity = 0.85

  scene.add(new HemisphereLight('#fff6ea', '#c98a52', 1.1))
  const key = new DirectionalLight('#fff1de', 2.2)
  key.position.set(-3.5, 6, 5)
  scene.add(key)
  const rim = new DirectionalLight('#ffd9b0', 1.4)
  rim.position.set(4, 3, -4)
  scene.add(rim)

  const sleeveMap = await sleeveTexture(renderer)
  const { cup, liquid, pearls, pearlMesh, disposables } = buildCup(renderer, sleeveMap)
  disposables.push(sleeveMap)

  // The cup leans a little, like it was just set down.
  const holder = new Group()
  holder.rotation.z = MathUtils.degToRad(-7)
  holder.add(cup)
  cup.position.y = -HEIGHT / 2
  scene.add(holder)

  const shadow = new Mesh(
    new PlaneGeometry(3.4, 3.4),
    new MeshBasicMaterial({ map: shadowTexture(renderer), transparent: true, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = -HEIGHT / 2 - 0.02
  scene.add(shadow)
  disposables.push(shadow.geometry, shadow.material, shadow.material.map)

  const camera = new PerspectiveCamera(28, 1, 0.1, 60)
  const target = new Vector3(0, 0.35, 0)

  function fit() {
    const { width, height } = host.getBoundingClientRect()
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    // Keep the whole cup and straw in frame whichever side is tighter.
    const tall = 5.0 / 2 / Math.tan(MathUtils.degToRad(camera.fov / 2))
    const wide = 3.0 / 2 / Math.tan(MathUtils.degToRad(camera.fov / 2)) / camera.aspect
    const distance = Math.max(tall, wide)
    camera.position.set(0, 1.55, distance)
    camera.lookAt(target)
    camera.updateProjectionMatrix()
    draw()
  }

  // Motion state ------------------------------------------------------------
  // Yaw at which the printed sleeve faces the camera.
  const FRONT = -0.3
  let yaw = FRONT
  let yawVelocity = 0
  let swirl = 0
  let swirlVelocity = 0
  let stir = 0
  let hop = 0
  let hopVelocity = 0
  let spin = null // { from, to, start, duration }
  let time = 0
  let last = performance.now()
  let frame = 0
  let visible = true
  let dragging = null

  const matrix = new Matrix4()
  const position = new Vector3()
  const quaternion = new Quaternion()
  const scale = new Vector3()

  function placePearls() {
    for (let i = 0; i < pearls.length; i++) {
      const p = pearls[i]
      const wobble = (0.05 + 0.12 * stir) * Math.sin(time * 1.6 + p.phase)
      const a = p.a0 + swirl * (1.15 - p.y0 * 0.5) + wobble
      const y = p.y0 + (0.015 + 0.1 * stir) * Math.sin(time * 2.1 + p.phase * 1.7) + 0.12 * stir * (0.6 + 0.4 * Math.sin(p.phase))
      const ring = radiusAt(y) - 0.13
      position.set(Math.sin(a) * ring, y, Math.cos(a) * ring)
      scale.setScalar(p.r)
      matrix.compose(position, quaternion, scale)
      pearlMesh.setMatrixAt(i, matrix)
    }
    pearlMesh.instanceMatrix.needsUpdate = true
  }

  const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

  function step(now) {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const still = reduceMotion()
    time += dt

    if (spin) {
      const t = clamp((now - spin.start) / spin.duration, 0, 1)
      yaw = spin.from + (spin.to - spin.from) * easeInOut(t)
      if (t === 1) spin = null
    } else if (!dragging) {
      yaw += yawVelocity * dt
      yawVelocity *= Math.exp(-3.2 * dt)
      // Idle: a slow sway back toward the printed front.
      if (!still && Math.abs(yawVelocity) < 0.05) {
        const rest = nearestFront() + Math.sin(time * 0.45) * 0.22
        yaw += (rest - yaw) * (1 - Math.exp(-0.6 * dt))
      }
    }

    swirlVelocity *= Math.exp(-1.4 * dt)
    swirl += swirlVelocity * dt
    stir *= Math.exp(-1.2 * dt)

    // Hop: a damped spring back to rest.
    hopVelocity += (-60 * hop - 9 * hopVelocity) * dt
    hop += hopVelocity * dt

    cup.rotation.y = yaw
    liquid.rotation.y = swirl * 0.5
    holder.position.y = (still ? 0 : Math.sin(time * 1.1) * 0.04) + hop
    holder.rotation.z = MathUtils.degToRad(-7) + (still ? 0 : Math.sin(time * 0.8) * 0.012)
    shadow.material.opacity = 1 - clamp(hop * 2.5, 0, 0.5)
    placePearls()
    draw()

    frame = visible ? requestAnimationFrame(step) : 0
  }

  function draw() {
    renderer.render(scene, camera)
  }

  // Under reduced motion nothing loops: every change draws once, directly.
  function wake() {
    if (reduceMotion()) return draw()
    if (!frame && visible) {
      last = performance.now()
      frame = requestAnimationFrame(step)
    }
  }

  function stirCup(strength = 1) {
    if (reduceMotion()) {
      swirl += 0.6 * strength
      placePearls()
      draw()
      return
    }
    swirlVelocity += 5.5 * strength
    stir = Math.min(1, stir + 0.8 * strength)
    wake()
  }

  const nearestFront = () => FRONT + Math.round((yaw - FRONT) / TURN) * TURN

  function setYaw(next) {
    spin = null
    yawVelocity = 0
    yaw = next
    cup.rotation.y = yaw
    draw()
  }

  // One full turn back to the front. Under reduced motion it alternates
  // between the front and a side view instead of sweeping.
  function spinCup() {
    const front = nearestFront()
    if (reduceMotion()) return setYaw(Math.abs(front - yaw) < 0.01 ? front + Math.PI / 2 : front)
    spin = { from: yaw, to: front + TURN, start: performance.now(), duration: 1300 }
    yawVelocity = 0
    wake()
  }

  // Input -------------------------------------------------------------------
  function onPointerDown(event) {
    if (dragging || !event.isPrimary || event.button > 0) return
    dragging = { id: event.pointerId, x: event.clientX, y: event.clientY, x0: event.clientX, t: performance.now(), moved: false }
    canvasEl.setPointerCapture(event.pointerId)
  }

  function onPointerMove(event) {
    if (!dragging || event.pointerId !== dragging.id) return
    if (!dragging.moved && Math.hypot(event.clientX - dragging.x0, event.clientY - dragging.y) > 5) {
      dragging.moved = true
      spin = null
    }
    if (!dragging.moved) return
    const now = performance.now()
    const dx = event.clientX - dragging.x
    const delta = (dx / Math.max(200, canvasEl.clientWidth)) * Math.PI * 1.6
    yaw += delta
    yawVelocity = delta / Math.max(0.008, (now - dragging.t) / 1000)
    // Turning the cup moves the tea a little, like a real one.
    swirlVelocity -= delta * 1.4
    dragging.x = event.clientX
    dragging.t = now
    if (reduceMotion()) {
      cup.rotation.y = yaw
      draw()
    }
  }

  function onPointerUp(event) {
    if (!dragging || event.pointerId !== dragging.id) return
    const tapped = event.type === 'pointerup' && !dragging.moved
    if (performance.now() - dragging.t > 80) yawVelocity = 0
    yawVelocity = clamp(yawVelocity, -9, 9)
    dragging = null
    // A tap without dragging turns the cup once, like the button.
    if (tapped) spinCup()
    else wake()
  }

  // On the Putar 360° button: arrows turn 20°, Home returns to the front.
  // Keyboard turns are immediate: no easing on repeated key presses.
  function onKeyDown(event) {
    if (event.altKey || event.metaKey || event.ctrlKey) return
    if (event.key === 'Home') {
      event.preventDefault()
      return setYaw(nearestFront())
    }
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!direction) return
    event.preventDefault()
    setYaw(yaw + direction * MathUtils.degToRad(20))
  }

  function onPredicted(event) {
    if (!event.detail) return
    stirCup(0.75)
    if (!reduceMotion()) {
      hopVelocity += 2.6
      wake()
    }
  }

  const stirButton = host.querySelector('.stir')
  const rotateButton = host.querySelector('.rotate')
  const onStir = () => stirCup(1)

  canvasEl.addEventListener('pointerdown', onPointerDown)
  canvasEl.addEventListener('pointermove', onPointerMove)
  canvasEl.addEventListener('pointerup', onPointerUp)
  canvasEl.addEventListener('pointercancel', onPointerUp)
  canvasEl.addEventListener('lostpointercapture', onPointerUp)
  rotateButton?.addEventListener('keydown', onKeyDown)
  stirButton?.addEventListener('click', onStir)
  rotateButton?.addEventListener('click', spinCup)
  window.addEventListener(PREDICTED, onPredicted)

  // Draw only while the cup is on screen and the tab is visible.
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && !document.hidden
    if (visible) wake()
  })
  const onVisibility = () => {
    visible = !document.hidden
    if (visible) wake()
  }
  document.addEventListener('visibilitychange', onVisibility)

  host.insertBefore(canvasEl, host.querySelector('.cup__tags'))
  const ro = new ResizeObserver(fit)
  ro.observe(host)
  fit()
  placePearls()
  draw()
  io.observe(host)
  host.classList.add('ready')
  wake()

  return () => {
    cancelAnimationFrame(frame)
    frame = 0
    visible = false
    io.disconnect()
    ro.disconnect()
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener(PREDICTED, onPredicted)
    stirButton?.removeEventListener('click', onStir)
    rotateButton?.removeEventListener('click', spinCup)
    rotateButton?.removeEventListener('keydown', onKeyDown)
    host.classList.remove('ready')
    disposables.forEach(d => d.dispose())
    env.dispose()
    pmrem.dispose()
    room.dispose?.()
    renderer.dispose()
    canvasEl.remove()
  }
}
