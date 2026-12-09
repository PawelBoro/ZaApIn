// Icons a series can have. Each icon is drawn on the chart as a different
// point shape, so series never differ by color alone.
export const SERIES_ICONS = [
  { value: 'thermometer', label: 'Termometr', pointStyle: 'circle', shape: 'koło' },
  { value: 'droplet', label: 'Kropla', pointStyle: 'triangle', shape: 'trójkąt' },
  { value: 'gauge', label: 'Manometr', pointStyle: 'rect', shape: 'kwadrat' },
  { value: 'wind', label: 'Wiatr', pointStyle: 'rectRot', shape: 'romb' },
]

export function findIcon(value) {
  return SERIES_ICONS.find((icon) => icon.value === value) ?? null
}
