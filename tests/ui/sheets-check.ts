// What is drawn over the 3D view in the compact layout (R85), checked the way the design asks: by
// hit-testing points in the clear area (the centred rectangle half the viewport each way) and by
// finding every element that paints something (text, a background, a border, a shadow, a control or
// an image) and where its box lies, not by trusting the stylesheet's intent. Over the clear area only
// the crosshair may paint; outside it, only the slim bar, the Stations control, the notice slot and,
// on a touch device, the stick. Also: the stick is the topmost element at its centre, and every
// control drawn over the view is at least 44 × 44 CSS px.
import { existsSync } from 'node:fs';
import type { Page } from '@playwright/test';

const PRESET_CHROMIUM = '/opt/pw-browsers/chromium';

/** WebGL2 in software for Chromium, as tests/e2e/touch.spec.ts; WebKit renders it as it is. */
export const CHROMIUM_3D_LAUNCH = {
  ...(existsSync(PRESET_CHROMIUM) ? { executablePath: PRESET_CHROMIUM } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
};

export interface Viewport {
  readonly width: number;
  readonly height: number;
}

/** Compact viewports for each project: its own in both orientations, and the corners of P16's ranges. */
export function compactViewports(own: Viewport | null, touch: boolean): Viewport[] {
  const out: Viewport[] = [];
  if (touch && own !== null) {
    const long = Math.max(own.width, own.height);
    const short = Math.min(own.width, own.height);
    out.push({ width: short, height: long }, { width: long, height: short });
  } else {
    // A narrow desktop window, and a short one.
    out.push({ width: 700, height: 820 }, { width: 960, height: 460 });
  }
  out.push({ width: 360, height: 560 }, { width: 799, height: 1200 }, { width: 640, height: 280 }, { width: 1000, height: 499 });
  return out;
}

/** Waits two frames, so the layout and the 3D view have caught up with a change. */
export function frames(page: Page): Promise<unknown> {
  return page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

/**
 * What is wrong with what is drawn over the view now, as lines of text; [] when nothing is. With
 * `touch`, the stick must be drawn, uncovered and topmost at its centre, outside the clear area,
 * unless `stickAway`: the view puts the stick away while game time is held (a tutorial prompt
 * waiting, R16), as it does while a panel is open.
 */
export function overViewProblems(page: Page, touch: boolean, stickAway = false): Promise<string[]> {
  return page.evaluate(({ touch, stickAway }) => {
    const problems: string[] = [];
    const W = window.innerWidth;
    const H = window.innerHeight;
    const clear = { left: W / 4, top: H / 4, right: (3 * W) / 4, bottom: (3 * H) / 4 };
    const canvas = document.querySelector('canvas');
    const cross = document.querySelector('.crosshair');
    if (canvas === null || cross === null) return ['no 3D view'];
    const describe = (el: Element) => {
      const text = (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
      return `${el.tagName.toLowerCase()}${el.className === '' ? '' : `.${String(el.className).split(' ').join('.')}`}${text === '' ? '' : ` "${text}"`}`;
    };
    // 1. Hit-testing: every point of the clear area reaches the view.
    const step = 12;
    const hits = new Set<string>();
    for (let y = clear.top + 1; y < clear.bottom; y += step) {
      for (let x = clear.left + 1; x < clear.right; x += step) {
        const el = document.elementFromPoint(x, y);
        if (el !== canvas) hits.add(el === null ? 'nothing' : describe(el));
      }
    }
    for (const h of hits) problems.push(`clear area hit ${h}`);
    // 2. Painting: what draws anything, and where.
    const painted = (el: Element) => {
      const s = getComputedStyle(el);
      if (s.visibility !== 'visible' || Number(s.opacity) === 0) return false;
      if (['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'IMG', 'svg', 'CANVAS', 'VIDEO'].includes(el.tagName)) return true;
      if (s.backgroundImage !== 'none') return true;
      const bg = s.backgroundColor;
      if (bg !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(bg)) return true;
      for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
        if (parseFloat(s.getPropertyValue(`border-${side.toLowerCase()}-width`)) > 0 && s.getPropertyValue(`border-${side.toLowerCase()}-style`) !== 'none') return true;
      }
      if (s.boxShadow !== 'none') return true;
      if (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) return true;
      for (const n of el.childNodes) if (n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== '') return true;
      return false;
    };
    const allowedOutside = (el: Element) => el.closest('.slim-bar, .stations-control, .notice-slot, .stick, .crosshair') !== null;
    for (const el of document.body.querySelectorAll('*')) {
      if (el === canvas || el === cross || el.contains(canvas)) continue;
      const r = el.getBoundingClientRect();
      // Nothing drawn, or a 1 px box kept for screen readers only.
      if (r.width <= 1 || r.height <= 1) continue;
      const onScreen = r.right > 0 && r.bottom > 0 && r.left < W && r.top < H;
      if (!onScreen || !painted(el)) continue;
      const overClear = Math.min(r.right, clear.right) - Math.max(r.left, clear.left) > 0.5 && Math.min(r.bottom, clear.bottom) - Math.max(r.top, clear.top) > 0.5;
      if (overClear) problems.push(`over the clear area: ${describe(el)} at ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)}`);
      else if (!allowedOutside(el)) problems.push(`over the view: ${describe(el)}`);
      // Every control drawn over the view is a full touch target.
      if ((el.tagName === 'BUTTON' || el.matches('.stick')) && (r.width < 44 || r.height < 44)) problems.push(`small target: ${describe(el)} ${r.width.toFixed(1)}×${r.height.toFixed(1)}`);
    }
    // 3. The parts R85 names are there, and the stick is uncovered.
    const shown = (sel: string) => {
      const el = document.querySelector(sel);
      return el !== null && el.getClientRects().length > 0;
    };
    if (!shown('.slim-bar')) problems.push('no slim bar');
    if (!shown('.stations-control')) problems.push('no Stations control');
    if (!shown('.notice-summary') && !shown('.notice-slot .walk-prompt')) problems.push('nothing in the notice slot');
    const stick = document.querySelector('.stick');
    if (touch) {
      if (stick === null || stick.getClientRects().length === 0) {
        if (!stickAway) problems.push('no stick');
      } else {
        const r = stick.getBoundingClientRect();
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (top === null || top.closest('.stick') !== stick) problems.push(`stick centre covered by ${top === null ? 'nothing' : describe(top)}`);
        if (r.right > W + 0.5 || r.bottom > H + 0.5) problems.push('stick off screen');
      }
    } else if (stick !== null && stick.getClientRects().length > 0) problems.push('a stick without touch');
    return problems;
  }, { touch, stickAway });
}
