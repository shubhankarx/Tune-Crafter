import React, { useEffect, useRef } from 'react';
import { FiCheck, FiDroplet } from 'react-icons/fi';

import { eras } from '../eras';

const palettes = ['Match era', 'Light', 'Dark'] as const;
const backgrounds = ['Backdrop', 'Plain'] as const;
type Palette = typeof palettes[number];
type Background = typeof backgrounds[number];
export interface AppearanceChoice { era: string; palette: Palette; background: Background }
const storageKey = 'tune-crafter.appearance';

export function readAppearance(): AppearanceChoice {
  const requested = new URLSearchParams(window.location.search).get('era');
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey) || '{}'); } catch { /* Use the default room. */ }
  const pick = [requested, saved?.era, '1970s'].find(year => eras.some(era => year === era.year))!;
  return { era: pick, palette: palettes.includes(saved?.palette) ? saved.palette : 'Match era',
    background: backgrounds.includes(saved?.background) ? saved.background : saved?.background === 'Solid' ? 'Plain' : 'Backdrop' };
}

export function rememberAppearance(choice: AppearanceChoice) {
  try { localStorage.setItem(storageKey, JSON.stringify(choice)); } catch { /* Session-only when storage is unavailable. */ }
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
  return <details className="appearance" ref={menu}>
    <summary aria-label="Appearance"><FiDroplet aria-hidden="true" /><span>Appearance</span></summary>
    <div className="appearance-panel">
      <fieldset><legend>Color theme</legend><div className="appearance-options">
        {palettes.map(palette => <button key={palette} aria-pressed={choice.palette === palette}
          onClick={() => onChange({ ...choice, palette })}><i className={'swatch ' + palette.replace(' ', '-')}>{choice.palette === palette && <FiCheck />}</i>{palette}</button>)}
      </div></fieldset>
      <fieldset><legend>Background</legend><div className="appearance-options">
        {backgrounds.map(background => <button key={background} aria-pressed={choice.background === background}
          onClick={() => onChange({ ...choice, background })}><i className={'swatch ' + background}>{choice.background === background && <FiCheck />}</i>{background}</button>)}
      </div></fieldset>
    </div>
  </details>;
}
