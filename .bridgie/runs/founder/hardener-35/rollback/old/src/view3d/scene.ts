// The 3D view (R4, R5, R7, R8): the garage rendered in first person on a full-screen canvas behind
// the DOM panels. It runs only while the browser has WebGL2 and 2D desk mode is off; without WebGL2
// `createView3d` returns null and the game stays on the 2D desk. It owns the walking pose and its
// own animation frames, which advance in real time and never touch game time (R10): the shell
// starts and stops it with the pause rules. Picking a station (clicking it, the list, a number key,
// or E on the station in view) moves the player there and opens its work panel, closing any other.
// A lost WebGL context that comes back within 3 s gets a new renderer and a garage built afresh,
// with the player where they stood; one that does not tells the shell to go to the 2D desk (R9).
// The quality governor lowers resolution, shadows and effects to hold the frame rate (R10); walking
// bobs the eye and money going wrong shakes it, neither with reduced motion (R11). While a station
// is staffed, the staff board hangs on the wall; clicking or tapping it opens the board panel (R55).

import { ACESFilmicToneMapping, Fog, Mesh, NoToneMapping, PerspectiveCamera, PointLight, Raycaster, Vector2, WebGLRenderer, type Object3D } from 'three';
import type { Quality } from '../app/settings-store.ts';
import { createOverlay, type Overlay } from '../ui/overlay.ts';
import { STATIONS } from '../ui/stations.ts';
import { WALK_SPEED, eye, look, walk, type Pose } from './camera.ts';
import { watchContext, webgl2Context } from './context.ts';
import { buildGarage, type Garage } from './garage.ts';
import { KeyboardMouse } from './input/keyboard-mouse.ts';
import { TOUCH_LOOK_SENSITIVITY, TouchControls } from './input/touch.ts';
import { WallBoard, type WallLine } from './board.ts';
import { CameraMotion, NO_OFFSET, type ViewOffset } from './motion.ts';
import { QualityGovernor, pixelRatio, type RenderQuality } from './quality.ts';
import { StaffDesks, type StaffSeat } from './staff.ts';
import { GARAGE, PLACEMENTS, SPAWN, placement, stationInView, type StationId } from './stations.ts';
import { Travel } from './travel.ts';

/** The panels the view opens and closes: the desk's station panels. */
export interface PanelHost {
  /** Opens that station's panel and closes the others; false if the station has no panel yet. */
  openStation(id: StationId): boolean;
  closePanels(): void;
  hasPanel(id: StationId): boolean;
  /** The open panel's name, or null. */
  openPanel(): string | null;
  /** Opens the staff board panel and closes the others; false while it is not offered (R55). */
  openBoard(): boolean;
}

export interface View3dOptions {
  readonly panels: PanelHost;
  readonly fov: number;
  /** The render quality setting; automatic lets the governor choose (R10). */
  readonly quality: Quality;
  /** Cuts instead of glides, and no head bob or shake (R11). */
  readonly reducedMotion: () => boolean;
  /** Esc ended pointer lock before the page saw the key: pause as Esc would. */
  readonly onEscape: () => void;
  /** A touch device: the stick, drag-to-look and tap-to-open, beside the keys and mouse (R6). */
  readonly touch: boolean;
  /** The WebGL context was lost and not restored within 3 s: the view is no use any more (R9). */
  readonly onContextGaveUp: () => void;
}

export interface View3d {
  readonly canvas: HTMLCanvasElement;
  readonly overlay: HTMLElement;
  /** Draws and takes input only while running: in play and not paused. */
  setRunning(running: boolean): void;
  setFov(fov: number): void;
  setQuality(quality: Quality): void;
  /** What the view draws now: the fixed setting's rung, or the one the governor chose. */
  readonly renderQuality: RenderQuality;
  /** Shakes the view, 1 for a full shake; nothing with reduced motion (R11). */
  shake(strength: number): void;
  /** Moves the player to a station and opens its panel (R7). */
  pick(id: StationId): void;
  /** Puts a desk in the garage for each member of staff, beside the station they work (R47). */
  setStaff(seats: readonly StaffSeat[]): void;
  /** Draws the staff board on the wall, or takes it down with no lines (R55). */
  setBoard(lines: readonly WallLine[]): void;
  /** Draws the current view now, running or not. */
  draw(): void;
  /** Stops drawing and taking input for good, and takes the canvas and overlay off the page. */
  dispose(): void;
}

const nameOf = (id: StationId) => STATIONS.find((s) => s.id === id)?.name ?? id;

/** The longest frame walking counts, so a stalled tab does not leap the player across the room. */
const MAX_FRAME_MS = 100;
/** The scene's distance haze, one of the effects the governor turns off first. */
const FOG = { color: 0x0b0d10, near: 4, far: 14 } as const;
/** The ceiling light's shadow map, per cube face. */
const SHADOW_MAP_SIZE = 512;

/** Lets every mesh cast and take shadows; whether any are drawn is the quality rung's call. */
function prepareShadows(garage: Garage): void {
  garage.scene.traverse((o) => {
    if (o instanceof Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    } else if (o instanceof PointLight) {
      o.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
      o.shadow.bias = -0.002;
    }
  });
}

export function createView3d(doc: Document, options: View3dOptions): View3d | null {
  const canvas = doc.createElement('canvas');
  canvas.className = 'view3d';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'The garage, seen in first person');
  const context = webgl2Context(canvas);
  if (context === null) return null;
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, context, antialias: true });
  } catch {
    return null;
  }
  const win = doc.defaultView;
  let garage: Garage = buildGarage(doc);
  let staffDesks = new StaffDesks(doc, garage.scene);
  let seats: readonly StaffSeat[] = [];
  let wallBoard = new WallBoard(doc, garage.scene);
  let boardLines: readonly WallLine[] = [];
  prepareShadows(garage);
  const governor = new QualityGovernor(options.quality);
  const motion = new CameraMotion();
  // The view starts stopped, until the game runs it.
  motion.setRunning(false);
  const fog = new Fog(FOG.color, FOG.near, FOG.far);
  const camera = new PerspectiveCamera(options.fov, 1, 0.05, 30);
  camera.rotation.order = 'YXZ';
  // Shaders are compiled now, while the title screen is up, not in the first frames of play.
  const overlay: Overlay = createOverlay(doc);
  const panels = options.panels;

  let pose: Pose = SPAWN;
  let travel: Travel | null = null;
  let running = false;
  let handle: number | null = null;
  let last: number | null = null;
  let width = 0;
  let height = 0;
  // The garage holds still, so a frame is drawn only when the view changed: the pose, the size or
  // the field of view. A player standing still costs no drawing at all.
  let drawn: Pose | null = null;
  let drawnOffset: ViewOffset | null = null;
  let dirty = true;
  // The last frame drew, so the time to this one is what drawing costs: the governor's sample.
  let drewLast = false;
  // While the context is lost nothing can be drawn; walking and panels carry on.
  let lost = false;

  const resize = () => {
    const w = Math.max(1, win?.innerWidth ?? 1);
    const h = Math.max(1, win?.innerHeight ?? 1);
    if (w === width && h === height) return;
    dirty = true;
    width = w;
    height = h;
    renderer.setPixelRatio(pixelRatio(win?.devicePixelRatio ?? 1, governor.quality));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

  /** Puts the current rung on the renderer and the scene; materials rebuild for the change. */
  const applyQuality = () => {
    const q = governor.quality;
    renderer.shadowMap.enabled = q.shadows;
    // Nothing in the garage moves, so the light's shadow map (six passes, one per cube face) is drawn
    // once per change of rung or garage, not every frame.
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.toneMapping = q.effects ? ACESFilmicToneMapping : NoToneMapping;
    garage.scene.fog = q.effects ? fog : null;
    garage.scene.traverse((o) => {
      if (o instanceof PointLight) o.castShadow = q.shadows;
      if (o instanceof Mesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.needsUpdate = true;
    });
    // The pixel ratio may have changed: size the canvas again on the next draw.
    width = 0;
    height = 0;
    dirty = true;
  };
  applyQuality();

  const pick = (id: StationId) => {
    travel = new Travel(pose, placement(id).stand, options.reducedMotion());
    input.releasePointer();
    input.clear();
    touch?.clear();
    if (!panels.openStation(id)) panels.closePanels();
  };

  const raycaster = new Raycaster();
  let stationObjects = [...garage.stations.values()];
  const stationOf = (object: Object3D | null): StationId | null => {
    for (let o = object; o !== null; o = o.parent) {
      const id = o.userData.station as StationId | undefined;
      if (id !== undefined) return id;
    }
    return null;
  };

  /** The station or the staff board drawn nearest at these client coordinates, or null. */
  const stationAt = (x: number, y: number): StationId | 'board' | null => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const ndc = new Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const targets = wallBoard.visible ? [...stationObjects, wallBoard.object] : stationObjects;
    const hit = raycaster.intersectObjects(targets, true)[0];
    if (hit === undefined) return null;
    return hit.object.userData.board === true ? 'board' : stationOf(hit.object);
  };

  const openBoard = () => {
    input.releasePointer();
    input.clear();
    touch?.clear();
    if (!panels.openBoard()) panels.closePanels();
  };

  const input: KeyboardMouse = new KeyboardMouse(doc, canvas, {
    active: () => running,
    panelOpen: () => panels.openPanel() !== null,
    look: (dx, dy) => {
      if (travel === null) pose = look(pose, dx, dy);
    },
    interact: () => {
      const id = stationInView(pose, PLACEMENTS);
      if (id !== null) pick(id);
    },
    pick,
    clickAt: (x, y) => {
      const id = stationAt(x, y);
      if (id === null) return false;
      if (id === 'board') openBoard();
      else pick(id);
      return true;
    },
    beforeCapture: () => panels.closePanels(),
    unexpectedUnlock: () => options.onEscape(),
    lockChanged: () => undefined,
  });

  // A tap on a station goes there and opens it; a tap away from any station closes an open panel.
  const touch = options.touch
    ? new TouchControls(doc, canvas, {
        active: () => running,
        panelOpen: () => panels.openPanel() !== null,
        look: (dx, dy) => {
          if (travel === null) pose = look(pose, dx, dy, TOUCH_LOOK_SENSITIVITY);
        },
        tap: (x, y) => {
          const id = stationAt(x, y);
          if (id === 'board') openBoard();
          else if (id !== null) pick(id);
          else panels.closePanels();
        },
      })
    : null;
  if (touch !== null) overlay.element.append(touch.element);

  const draw = () => {
    if (lost) return;
    resize();
    // Reduced motion may have come on since the motion last moved on: never draw an offset then.
    const e = eye(pose, options.reducedMotion() ? NO_OFFSET : motion.offset);
    camera.position.set(e.x, e.y, e.z);
    camera.rotation.set(e.pitch, e.yaw, e.roll);
    renderer.render(garage.scene, camera);
    drawn = pose;
    drawnOffset = motion.offset;
    dirty = false;
  };
  renderer.compile(garage.scene, camera);
  draw();

  // Every GPU resource went with the lost context, so a restored one gets everything new: the
  // renderer, and the garage's geometry, materials and textures. The pose is kept.
  const rebuild = () => {
    // Lost again before this ran: the browser reports that loss next, and it gets its own 3 s.
    const restored = webgl2Context(canvas);
    if (restored === null) return;
    renderer.dispose();
    try {
      renderer = new WebGLRenderer({ canvas, context: restored, antialias: true });
    } catch {
      // A context back but unusable: the 2D desk, as if it had never come back.
      options.onContextGaveUp();
      return;
    }
    garage = buildGarage(doc);
    staffDesks = new StaffDesks(doc, garage.scene);
    staffDesks.sync(seats);
    wallBoard = new WallBoard(doc, garage.scene);
    wallBoard.sync(boardLines);
    prepareShadows(garage);
    stationObjects = [...garage.stations.values()];
    applyQuality();
    lost = false;
    renderer.compile(garage.scene, camera);
    draw();
  };
  const contextWatch = watchContext(canvas, {
    onLost: () => {
      lost = true;
    },
    onRestored: rebuild,
    onGaveUp: () => options.onContextGaveUp(),
  });

  const frame = (now: number) => {
    handle = null;
    if (!running) return;
    const gap = last === null ? null : now - last;
    const ms = gap === null ? 0 : Math.min(MAX_FRAME_MS, gap);
    last = now;
    if (gap !== null && drewLast && governor.sample(gap)) applyQuality();
    resize();
    const before = pose;
    if (travel !== null) {
      travel.advance(ms);
      pose = travel.pose;
      if (travel.done) travel = null;
    } else {
      // Keys first, where a touch device has a keyboard too; otherwise the stick at its speed.
      const keys = input.move;
      const stick = touch?.walking;
      const byKeys = keys.forward !== 0 || keys.strafe !== 0 || stick === undefined;
      pose = byKeys ? walk(pose, keys, ms, GARAGE) : walk(pose, stick.move, ms, GARAGE, WALK_SPEED * stick.speed);
    }
    // Bob follows the distance walked, not glides to a station.
    const walked = travel === null && pose !== before ? Math.hypot(pose.x - before.x, pose.z - before.z) : 0;
    motion.update(ms, walked, options.reducedMotion());
    touch?.sync();
    const open = panels.openPanel();
    const inView = open === null ? stationInView(pose, PLACEMENTS) : null;
    overlay.update({ locked: input.locked, inView: inView === null ? null : nameOf(inView), hasWork: inView !== null && panels.hasPanel(inView), panel: open, touch: touch !== null });
    drewLast = dirty || pose !== drawn || motion.offset !== drawnOffset;
    if (drewLast) draw();
    handle = win?.requestAnimationFrame(frame) ?? null;
  };

  const view: View3d = {
    canvas,
    overlay: overlay.element,
    setRunning(value) {
      if (value === running) return;
      running = value;
      motion.setRunning(running);
      if (running) {
        last = null;
        drewLast = false;
        handle = win?.requestAnimationFrame(frame) ?? null;
      } else {
        if (handle !== null) win?.cancelAnimationFrame(handle);
        handle = null;
        input.releasePointer();
        input.clear();
        touch?.sync();
      }
    },
    setFov(fov) {
      if (camera.fov === fov) return;
      camera.fov = fov;
      camera.updateProjectionMatrix();
      dirty = true;
    },
    setQuality(quality) {
      if (governor.setSetting(quality)) applyQuality();
    },
    get renderQuality() {
      return governor.quality;
    },
    shake(strength) {
      motion.shake(strength, options.reducedMotion());
    },
    pick,
    setStaff(next) {
      seats = next;
      if (!staffDesks.sync(seats)) return;
      // New meshes take the current rung's shadows and effects, and the still frame is drawn again.
      prepareShadows(garage);
      applyQuality();
    },
    setBoard(lines) {
      boardLines = lines;
      // The still frame is drawn again with the new board.
      if (wallBoard.sync(lines)) dirty = true;
    },
    draw,
    dispose() {
      view.setRunning(false);
      contextWatch.dispose();
      input.dispose();
      touch?.dispose();
      renderer.dispose();
      canvas.remove();
      overlay.element.remove();
    },
  };
  return view;
}
