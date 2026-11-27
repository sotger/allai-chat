import { PROVIDER_CONFIGS } from '@shared/providers';

/**
 * Native menus cannot draw text, and the sidebar's identity for a service is a
 * coloured square with its initials. The renderer does have a canvas, so the
 * badges are drawn here once at startup and handed to the main process, which
 * puts them in front of the service names in the relay and clip menus.
 */
const SIZE = 32; // drawn at 2x, shown at 16 logical px
const RADIUS = 8;

function drawBadge(icon: string, color: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(0, 0, SIZE, SIZE, RADIUS);
  } else {
    ctx.rect(0, 0, SIZE, SIZE);
  }
  ctx.fillStyle = color;
  ctx.fill();

  // Two letters ("Ge", "Gl") need a smaller type size to fit the square.
  ctx.fillStyle = '#06121b';
  ctx.font = `700 ${icon.length > 1 ? 15 : 19}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(icon, SIZE / 2, SIZE / 2 + 0.5);

  return canvas.toDataURL('image/png');
}

/**
 * Called once after the UI boots. Failures are ignored on purpose: menus fall
 * back to plain labels when the icons have not arrived.
 */
export function publishMenuIcons(): void {
  const icons: Record<string, string> = {};
  for (const provider of Object.values(PROVIDER_CONFIGS)) {
    const url = drawBadge(provider.icon, provider.color);
    if (url) icons[provider.id] = url;
  }
  if (Object.keys(icons).length > 0) {
    void window.allai.setMenuIcons(icons).catch(() => undefined);
  }
}
