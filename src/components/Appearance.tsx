import React, { useEffect, useRef } from 'react';
import { FiCheck, FiDroplet } from 'react-icons/fi';

const palettes = ['Orchid', 'Lagoon', 'Amber'] as const;
const backgrounds = ['Stage', 'Glow', 'Solid'] as const;
type Palette = typeof palettes[number];
type Background = typeof backgrounds[number];
export interface AppearanceChoice { palette: Palette; background: Background }
const storageKey = 'tune-crafter.appearance';

export function readAppearance(): AppearanceChoice {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    return { palette: palettes.includes(saved.palette) ? saved.palette : 'Orchid',
      background: backgrounds.includes(saved.background) ? saved.background : 'Stage' };
  } catch { return { palette: 'Orchid', background: 'Stage' }; }
}

export default function Appearance({ choice, onChange }: {
  choice: AppearanceChoice; onChange: (value: AppearanceChoice) => void;
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (menu.current?.open && !menu.current.contains(e.target as Node)) menu.current.open = false;
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menu.current?.open) {
        menu.current.open = false;
        menu.current.querySelector('summary')?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, []);
  function select(next: AppearanceChoice) {
    onChange(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* The selection still applies in this tab. */ }
  }
  return <details className="appearance" ref={menu}>
    <summary aria-label="Appearance"><FiDroplet aria-hidden="true" /><span>Appearance</span></summary>
    <div className="appearance-panel">
      <fieldset><legend>Color theme</legend><div className="appearance-options">
        {palettes.map(palette => <button key={palette} aria-pressed={choice.palette === palette}
          onClick={() => select({ ...choice, palette })}><i className={'swatch ' + palette}>{choice.palette === palette && <FiCheck />}</i>{palette}</button>)}
      </div></fieldset>
      <fieldset><legend>Background</legend><div className="appearance-options">
        {backgrounds.map(background => <button key={background} aria-pressed={choice.background === background}
          onClick={() => select({ ...choice, background })}><i className={'swatch ' + background}>{choice.background === background && <FiCheck />}</i>{background}</button>)}
      </div></fieldset>
    </div>
  </details>;
}
