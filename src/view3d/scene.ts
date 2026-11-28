// The 3D view (R4, R5, R7, R8): the garage rendered in first person on a full-screen canvas behind
// the DOM panels. It runs only while the browser has WebGL2 and 2D desk mode is off; without WebGL2
// `createView3d` returns null and the game stays on the 2D desk. It owns the walking pose and its
// own animation frames, which advance in real time and never touch game time (R10): the shell
// starts and stops it with the pause rules. Picking a station (clicking it, the list, a number key,
// or E on the station in view) moves the player there and opens its work panel, closing any other.
// A lost WebGL context that comes back within 3 s gets a new renderer and a garage built afresh,
// with the player where they stood; one that does not tells the shell to go to the 2D desk (R9).

import { PerspectiveCamera, Raycaster, Vector2, WebGLRenderer, type Object3D } from 'three';
import { createOverlay, type Overlay } from '../ui/overlay.ts';
import { STATIONS } from '../ui/stations.ts';
import { EYE_HEIGHT, WALK_SPEED, look, walk, type Pose } from './camera.ts';
import { watchContext, webgl2Context } from './context.ts';
import { buildGarage, type Garage } from './garage.ts';
import { KeyboardMouse } from './input/keyboard-mouse.ts';
import { TOUCH_LOOK_SENSITIVITY, TouchControls } from './input/touch.ts';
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
}

export interface View3dOptions {
  readonly panels: PanelHost;
  readonly fov: number;
  /** Cuts instead of glides (R11). */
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
  /** Moves the player to a station and opens its panel (R7). */
  pick(id: StationId): void;
  /** Draws the current view now, running or not. */
  draw(): void;
  /** Stops drawing and taking input for good, and takes the canvas and overlay off the page. */
  dispose(): void;
}

const nameOf = (id: StationId) => STATIONS.find((s) => s.id === id)?.name ?? id;

/** The longest frame walking counts, so a stalled tab does not leap the player across the room. */
const MAX_FRAME_MS = 100;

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
  let dirty = true;
  // While the context is lost nothing can be drawn; walking and panels carry on.
  let lost = false;

  const resize = () => {
    const w = Math.max(1, win?.innerWidth ?? 1);
    const h = Math.max(1, win?.innerHeight ?? 1);
    if (w === width && h === height) return;
    dirty = true;
    width = w;
    height = h;
    renderer.setPixelRatio(Math.min(win?.devicePixelRatio ?? 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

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

  /** The station drawn at these client coordinates, or null. */
  const stationAt = (x: number, y: number): StationId | null => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const ndc = new Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(stationObjects, true)[0];
    return hit === undefined ? null : stationOf(hit.object);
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
      pick(id);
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
          if (id !== null) pick(id);
          else panels.closePanels();
        },
      })
    : null;
  if (touch !== null) overlay.element.append(touch.element);

  const draw = () => {
    if (lost) return;
    resize();
    camera.position.set(pose.x, EYE_HEIGHT, pose.z);
    camera.rotation.set(pose.pitch, pose.yaw, 0);
    renderer.render(garage.scene, camera);
    drawn = pose;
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
    stationObjects = [...garage.stations.values()];
    width = 0;
    height = 0;
    lost = false;
    dirty = true;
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
    const ms = last === null ? 0 : Math.min(MAX_FRAME_MS, now - last);
    last = now;
    resize();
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
    touch?.sync();
    const open = panels.openPanel();
    const inView = open === null ? stationInView(pose, PLACEMENTS) : null;
    overlay.update({ locked: input.locked, inView: inView === null ? null : nameOf(inView), hasWork: inView !== null && panels.hasPanel(inView), panel: open, touch: touch !== null });
    if (dirty || pose !== drawn) draw();
    handle = win?.requestAnimationFrame(frame) ?? null;
  };

  const view: View3d = {
    canvas,
    overlay: overlay.element,
    setRunning(value) {
      if (value === running) return;
      running = value;
      if (running) {
        last = null;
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
    pick,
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
