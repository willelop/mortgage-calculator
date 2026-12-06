import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { COMPACT_QUERY } from './use-media-query';

/** "?" mark with a tooltip explaining the parameter.
 *  Desktop: hover/focus shows it (CSS, unchanged); click nudges if near edge.
 *  Touch and keyboard: tap/Enter toggles it, Escape or a tap outside closes it,
 *  and on phones CSS pins the open tooltip cleanly across the viewport. */
export function HelpTip({ text }: { text: string }): JSX.Element {
  const [open, setOpen] = useState(false);
  const [nudgeX, setNudgeX] = useState(0);
  const rootRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) {
      setNudgeX(0);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        // return focus to the toggle so keyboard users are not stranded
        rootRef.current?.querySelector<HTMLButtonElement>('.help-mark')?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !tipRef.current) return;
    if (typeof window !== 'undefined' && window.matchMedia?.(COMPACT_QUERY).matches) {
      setNudgeX(0);
      return;
    }
    const rect = tipRef.current.getBoundingClientRect();
    const pad = 8;
    if (rect.left < pad) setNudgeX(pad - rect.left);
    else if (rect.right > window.innerWidth - pad) setNudgeX(window.innerWidth - pad - rect.right);
  }, [open]);

  return (
    <span ref={rootRef} className={'help-tip' + (open ? ' open' : '')}>
      <button
        type="button"
        className="help-mark"
        aria-label={text}
        aria-expanded={open}
        onClick={(e) => {
          // stop the surrounding label/opt-item from toggling
          e.preventDefault();
          e.stopPropagation();
          setOpen((o) => !o);
        }}
      >
        ?
      </button>
      <span
        ref={tipRef}
        className="help-tooltip"
        role="tooltip"
        style={nudgeX !== 0 ? { marginLeft: nudgeX } : undefined}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(false);
        }}
      >
        {text}
      </span>
    </span>
  );
}
