export const DEFAULT_BRAND_COLOR = '#1f7a4d'

// Picks black or white text for the best contrast on a hex background.
export function contrastTextColor(hex: string): string {
  const value = hex.replace('#', '')
  const [r, g, b] = [0, 2, 4].map((i) => {
    const channel = parseInt(value.slice(i, i + 2), 16) / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return luminance > 0.179 ? '#000000' : '#ffffff'
}

// Overrides the theme's --primary variables with the academy color.
export function applyBrandColor(hex: string | null): void {
  const root = document.documentElement.style
  if (!hex) {
    root.removeProperty('--primary')
    root.removeProperty('--primary-foreground')
    root.removeProperty('--ring')
    return
  }
  root.setProperty('--primary', hex)
  root.setProperty('--primary-foreground', contrastTextColor(hex))
  root.setProperty('--ring', hex)
}
