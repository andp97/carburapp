'use client';

import React from 'react';
import { FUEL_BORDERS, FUEL_COLORS, FUEL_LABELS, FUEL_ON_COLORS, FUEL_TYPES, type FuelType } from '@/lib/types';

interface FuelTypePickerProps {
  value: FuelType;
  onChange: (value: FuelType) => void;
}

export function FuelTypePicker({ value, onChange }: FuelTypePickerProps) {
  return (
    <div
      role="group"
      aria-label="Tipo carburante"
      style={{
        display: 'flex',
        gap: '6px',
        background: 'var(--surface-lo)',
        borderRadius: 'var(--radius-md)',
        padding: '4px',
        marginTop: '8px',
        overflowX: 'auto',
      }}
    >
      {FUEL_TYPES.map((ft) => {
        const active = ft === value;
        const color = FUEL_COLORS[ft];
        const border = FUEL_BORDERS[ft];
        return (
          <button
            key={ft}
            type="button"
            aria-pressed={active}
            data-testid={`fuel-type-${ft}`}
            onClick={() => onChange(ft)}
            style={{
              flex: '1 0 auto',
              minWidth: ft === 'elettrico' ? '72px' : '56px',
              padding: '8px 6px',
              borderRadius: '10px',
              fontSize: '12px',
              fontWeight: 700,
              background: active ? color : 'transparent',
              color: active ? FUEL_ON_COLORS[ft] : 'var(--text-ter)',
              border: active && border !== 'transparent' ? `1px solid ${border}` : '1px solid transparent',
              cursor: 'pointer',
              transition: 'all 0.2s cubic-bezier(.2,.8,.25,1)',
              textAlign: 'center',
              whiteSpace: 'nowrap',
              fontFamily: 'var(--font-ui)',
            }}
          >
            {FUEL_LABELS[ft]}
          </button>
        );
      })}
    </div>
  );
}
