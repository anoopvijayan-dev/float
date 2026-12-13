// What is drawn over the 3D view (R5, R6, R7, R8): a crosshair at the centre and one line, read out
// as a status, that says what the player can do from where they are: capture the pointer, walk, open
// the station in view, or, with a panel open, that keys are now that panel's shortcuts. On a touch
// device it names the stick, dragging and tapping instead. In the office (R56) a member of staff in
// view and in reach is named too, with how to see their queue, rules and recent decisions. The
// station panels themselves are the same DOM panels the 2D desk uses, shown over the view.

export interface OverlayState {
  /** The pointer is captured, so the mouse looks around. */
  readonly locked: boolean;
  /** The station whose screen is in view and in reach, or in the office the member of staff, by name. */
  readonly inView: string | null;
  /** What is in view is a member of staff, not a station (R56). */
  readonly person?: boolean;
  /** That station has a work panel to open yet. */
  readonly hasWork: boolean;
  /** The panel open over the view, by name. */
  readonly panel: string | null;
  /** A touch device: the stick, dragging and tapping, not keys and the mouse (R6). */
  readonly touch?: boolean;
}

export function promptText(s: OverlayState): string {
  if (s.touch === true) {
    if (s.panel !== null) return `${s.panel} is open. Close it, or tap the view, to walk again.`;
    if (s.inView !== null && s.person === true) return `${s.inView}: tap them to see their queue, rules and recent decisions.`;
    if (s.inView !== null) return s.hasWork ? `${s.inView}: tap it to open it.` : `${s.inView}: no work here yet.`;
    return 'Drag to look around and walk with the stick, or tap a station to go to it.';
  }
  if (s.panel !== null) return `${s.panel} is open: keys are its shortcuts. Close it, or click the view, to walk again.`;
  if (s.inView !== null && s.person === true) return `${s.inView}: press E or click to see their queue, rules and recent decisions.`;
  if (s.inView !== null) return s.hasWork ? `${s.inView}: press E or click to open it.` : `${s.inView}: no work here yet.`;
  if (s.locked) return 'Walk with WASD or the arrow keys and look with the mouse. Esc pauses.';
  return 'Click the view to look around. Walk with WASD or the arrow keys, or press 1 to 5 to go to a station.';
}

/** The walking prompt inside an overlay's element, or null. */
export function walkPromptOf(overlay: HTMLElement): HTMLElement | null {
  return overlay.querySelector('.walk-prompt');
}

export interface Overlay {
  readonly element: HTMLElement;
  update(state: OverlayState): void;
  /** Names the space the prompt speaks for: Garage, or Office once the company has moved (R56). */
  setPlace(name: string): void;
}

export function createOverlay(doc: Document): Overlay {
  const element = doc.createElement('div');
  element.className = 'overlay3d';
  const cross = doc.createElement('div');
  cross.className = 'crosshair';
  cross.setAttribute('aria-hidden', 'true');
  const prompt = doc.createElement('p');
  // The walking prompt. The shell moves it into the notice slot, which in the compact layout shows it
  // while nothing the game raised is waiting (R86); it keeps updating wherever it is.
  prompt.className = 'prompt walk-prompt';
  prompt.setAttribute('role', 'status');
  prompt.setAttribute('aria-label', 'Garage');
  element.append(cross, prompt);
  let shown = '';
  return {
    element,
    update(state) {
      const text = promptText(state);
      if (text === shown) return;
      shown = text;
      prompt.textContent = text;
      element.classList.toggle('locked', state.locked);
    },
    setPlace(name) {
      if (prompt.getAttribute('aria-label') !== name) prompt.setAttribute('aria-label', name);
    },
  };
}
