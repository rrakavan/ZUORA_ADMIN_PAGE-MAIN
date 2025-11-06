import { useEffect } from 'react';
import { useStyle } from '@/contexts/StyleContext';

/**
 * Converts hex color to HSL format (for CSS variables)
 */
function hexToHsl(hex: string): string | null {
  // Remove # if present
  hex = hex.replace('#', '');
  
  // Parse RGB
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h: number, s: number, l: number;

  l = (max + min) / 2;

  if (max === min) {
    h = s = 0; // achromatic
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
      default: h = 0;
    }
  }

  h = Math.round(h * 360);
  s = Math.round(s * 100);
  l = Math.round(l * 100);

  return `${h} ${s}% ${l}%`;
}

/**
 * Component that applies dynamic styles based on style context
 * Converts extracted style data to CSS custom properties
 */
export function StyleApplier() {
  const { styleMode, styleConfig } = useStyle();

  useEffect(() => {
    const root = document.documentElement;

    // Add/remove style mode class
    if (styleMode === 'new') {
      root.classList.add('style-new');
      root.classList.remove('style-default');
    } else {
      root.classList.add('style-default');
      root.classList.remove('style-new');
    }

    if (styleMode === 'new' && styleConfig?.newStyleData) {
      const { colors, typography, spacing, components } = styleConfig.newStyleData;

      // Apply colors (convert hex to HSL format)
      if (colors) {
        if (colors.primary) {
          const hsl = hexToHsl(colors.primary) || colors.primary;
          root.style.setProperty('--primary', hsl);
        }
        if (colors.secondary) {
          const hsl = hexToHsl(colors.secondary) || colors.secondary;
          root.style.setProperty('--secondary', hsl);
        }
        if (colors.accent) {
          const hsl = hexToHsl(colors.accent) || colors.accent;
          root.style.setProperty('--accent', hsl);
        }
        if (colors.background) {
          const hsl = hexToHsl(colors.background) || colors.background;
          root.style.setProperty('--background', hsl);
        }
        if (colors.foreground) {
          const hsl = hexToHsl(colors.foreground) || colors.foreground;
          root.style.setProperty('--foreground', hsl);
        }
        if (colors.muted) {
          const hsl = hexToHsl(colors.muted) || colors.muted;
          root.style.setProperty('--muted', hsl);
        }
        if (colors.card) {
          const hsl = hexToHsl(colors.card) || colors.card;
          root.style.setProperty('--card', hsl);
        }
        if (colors.border) {
          const hsl = hexToHsl(colors.border) || colors.border;
          root.style.setProperty('--border', hsl);
        }
      }

      // Apply typography
      if (typography) {
        if (typography.fontFamily && typography.fontFamily !== 'inherit') {
          root.style.setProperty('--font-sans', typography.fontFamily);
        }
      }

      // Apply component styles (border radius, etc.)
      if (components) {
        if (components.button?.borderRadius) {
          root.style.setProperty('--radius', components.button.borderRadius);
        }
        if (components.card?.borderRadius) {
          root.style.setProperty('--card-radius', components.card.borderRadius);
        }
        if (components.input?.borderRadius) {
          root.style.setProperty('--input-radius', components.input.borderRadius);
        }
        if (components.card?.shadow) {
          root.style.setProperty('--card-shadow', components.card.shadow);
        }
      }

      // Apply spacing if available
      if (spacing) {
        // Store spacing values for potential use in Tailwind config or component styles
        Object.entries(spacing).forEach(([key, value]) => {
          if (value && value !== 'inherit') {
            root.style.setProperty(`--spacing-${key}`, value);
          }
        });
      }
    } else {
      // Reset to default - clear custom properties to use CSS defaults
      // Remove any custom style variables
      const customProps = [
        '--primary', '--secondary', '--accent', '--background', '--foreground',
        '--muted', '--card', '--border', '--font-sans', '--radius', '--card-radius',
        '--input-radius', '--card-shadow'
      ];
      customProps.forEach(prop => {
        root.style.removeProperty(prop);
      });
      
      // Also clear spacing variables
      for (let i = 0; i < root.style.length; i++) {
        const prop = root.style[i];
        if (prop && prop.startsWith('--spacing-')) {
          root.style.removeProperty(prop);
        }
      }
    }
  }, [styleMode, styleConfig]);

  return null; // This component doesn't render anything
}

