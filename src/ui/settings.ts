// The settings panel: 2D desk mode, reduced motion, field of view and render quality (R9, R11).
// Each change goes to `onChange` as the one setting changed, so the shell can apply it on top of
// the stored record without overwriting what another tab changed.

import { FOV_MAX, FOV_MIN, QUALITIES, type Quality, type SettingKey, type Settings } from '../app/settings-store.ts';

export const QUALITY_LABELS: { readonly [Q in Quality]: string } = {
  auto: 'Automatic',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export interface SettingsPanelOptions {
  readonly settings: Settings;
  /** The device asks for reduced motion, so it is on whatever the player picks. */
  readonly devicePrefersReducedMotion: boolean;
  /** Storage works, so changes are remembered on this device. */
  readonly remembered: boolean;
  /** What the 3D view draws now, in words, or null with no 3D view (R10). */
  readonly renderQuality?: string | null;
  readonly onChange: <K extends SettingKey>(key: K, value: Settings[K]) => void;
}

export interface SettingsPanel {
  readonly element: HTMLElement;
}

let nextId = 1;

export function createSettingsPanel(doc: Document, options: SettingsPanelOptions): SettingsPanel {
  const settings = options.settings;
  const change = options.onChange;
  const element = doc.createElement('form');
  element.className = 'settings';
  element.setAttribute('aria-label', 'Settings');
  element.addEventListener('submit', (e) => e.preventDefault());
  const uid = (name: string) => `setting-${name}-${nextId++}`;

  const hint = (text: string) => {
    const p = doc.createElement('p');
    p.className = 'hint';
    p.textContent = text;
    p.id = uid('hint');
    return p;
  };

  const checkbox = (key: 'desk2d' | 'reducedMotion', labelText: string, hintText: string, locked: boolean) => {
    const row = doc.createElement('div');
    row.className = 'field';
    const label = doc.createElement('label');
    label.className = 'check';
    const input = doc.createElement('input');
    input.type = 'checkbox';
    input.name = key;
    input.checked = locked || settings[key];
    input.disabled = locked;
    const note = hint(hintText);
    input.setAttribute('aria-describedby', note.id);
    input.addEventListener('change', () => change(key, input.checked));
    label.append(input, doc.createTextNode(` ${labelText}`));
    row.append(label, note);
    return row;
  };

  const fovRow = doc.createElement('div');
  fovRow.className = 'field';
  const fov = doc.createElement('input');
  fov.type = 'range';
  fov.id = uid('fov');
  fov.name = 'fov';
  fov.min = String(FOV_MIN);
  fov.max = String(FOV_MAX);
  fov.step = '1';
  fov.value = String(settings.fov);
  const fovLabel = doc.createElement('label');
  fovLabel.htmlFor = fov.id;
  fovLabel.textContent = 'Field of view ';
  const fovValue = doc.createElement('output');
  fovValue.htmlFor.add(fov.id);
  fovValue.textContent = `${settings.fov}°`;
  fovLabel.append(fovValue);
  fov.addEventListener('input', () => {
    const value = Number(fov.value);
    fovValue.textContent = `${value}°`;
    change('fov', value);
  });
  fovRow.append(fovLabel, fov);

  const qualityRow = doc.createElement('div');
  qualityRow.className = 'field';
  const quality = doc.createElement('select');
  quality.id = uid('quality');
  quality.name = 'quality';
  for (const q of QUALITIES) {
    const option = doc.createElement('option');
    option.value = q;
    option.textContent = QUALITY_LABELS[q];
    option.selected = q === settings.quality;
    quality.append(option);
  }
  const qualityLabel = doc.createElement('label');
  qualityLabel.htmlFor = quality.id;
  qualityLabel.textContent = 'Render quality';
  const now = options.renderQuality ?? null;
  const qualityNote = hint(`Automatic lowers detail to keep the 3D view smooth.${now === null ? '' : ` Now drawing at ${now}.`}`);
  quality.setAttribute('aria-describedby', qualityNote.id);
  quality.addEventListener('change', () => change('quality', quality.value as Quality));
  qualityRow.append(qualityLabel, quality, qualityNote);

  element.append(
    checkbox('desk2d', '2D desk mode', 'Work at a flat desk instead of walking the 3D garage.', false),
    checkbox(
      'reducedMotion',
      'Reduced motion',
      options.devicePrefersReducedMotion
        ? 'On, because your device asks for less motion.'
        : 'Cuts instead of camera glides, with no head bob or camera shake.',
      options.devicePrefersReducedMotion,
    ),
    fovRow,
    qualityRow,
    hint(options.remembered ? 'Settings are kept on this device.' : 'This browser is not keeping data, so settings last until you close the page.'),
  );
  return { element };
}
