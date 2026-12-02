'use client';
// Scannable CODE128 barcode rendered to SVG via JsBarcode.
import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

export function BarcodeSvg({
  value,
  height = 40,
  width = 1.4,
  displayValue = false,
  className
}: {
  value: string;
  height?: number;
  width?: number;
  displayValue?: boolean;
  className?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (!ref.current || !value) return;
    try {
      JsBarcode(ref.current, value, {
        format: 'CODE128',
        height,
        width,
        displayValue,
        margin: 0,
        background: 'transparent',
        lineColor: '#1e293b',
        fontSize: 11,
        font: 'monospace'
      });
    } catch (e) {
      console.warn('Barcode render failed', e);
    }
  }, [value, height, width, displayValue]);
  return <svg ref={ref} className={className} role="img" aria-label={`Barcode ${value}`} />;
}

