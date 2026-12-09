<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { Chart, registerables } from 'chart.js'
import 'chartjs-adapter-date-fns'
import { pl } from 'date-fns/locale'
import { findIcon } from '@/seriesIcons.js'

Chart.register(...registerables)

const props = defineProps({
  series: { type: Array, required: true },
  measurements: { type: Array, required: true },
  hiddenIds: { type: Array, default: () => [] },
  // Timestamp (ISO string) selected in the table, or null.
  selectedTimestamp: { type: String, default: null },
})

// Each series gets its own point shape, so series differ not only by color.
// Known icons have a fixed shape, other series get the next unused one.
const OTHER_POINT_STYLES = ['star', 'crossRot', 'rectRounded', 'cross', 'dash', 'line']

function pointStyles(seriesList) {
  let next = 0
  return seriesList.map((s) => {
    const icon = findIcon(s.icon)
    if (icon) return icon.pointStyle
    return OTHER_POINT_STYLES[next++ % OTHER_POINT_STYLES.length]
  })
}

// Narrow screens (phones) get smaller fonts, fewer ticks, no Y axis titles
// and the legend below the chart, so all axes fit in 360 px.
const narrowQuery = window.matchMedia('(max-width: 599px)')

const canvas = ref(null)
let chart = null

function buildDatasets() {
  const narrow = narrowQuery.matches
  const styles = pointStyles(props.series)
  return props.series.map((s, i) => ({
    label: `${s.name} (${s.unit})`,
    seriesId: s.id,
    data: props.measurements
      .filter((m) => m.seriesId === s.id)
      .map((m) => ({ x: Date.parse(m.timestamp), y: m.value })),
    borderColor: s.color,
    backgroundColor: s.color,
    pointStyle: styles[i],
    pointRadius: narrow ? 2.5 : 4,
    pointHoverRadius: narrow ? 6 : 8,
    borderWidth: narrow ? 1.5 : 2,
    yAxisID: `y-${s.unit}`,
    hidden: props.hiddenIds.includes(s.id),
  }))
}

// One Y axis per unit, alternating left and right. With display: 'auto'
// an axis is shown only while at least one of its series is visible.
function buildScales() {
  const narrow = narrowQuery.matches
  const ticks = { font: { size: narrow ? 10 : 12 } }
  const units = [...new Set(props.series.map((s) => s.unit))]
  const scales = {
    x: {
      type: 'time',
      adapters: { date: { locale: pl } },
      time: {
        tooltipFormat: 'd MMM yyyy, HH:mm',
        displayFormats: { minute: 'HH:mm', hour: 'HH:mm', day: 'd MMM' },
      },
      ticks: { ...ticks, maxTicksLimit: narrow ? 4 : 12, maxRotation: narrow ? 0 : 50 },
      title: { display: !narrow, text: 'Czas' },
    },
  }
  units.forEach((unit, i) => {
    scales[`y-${unit}`] = {
      type: 'linear',
      display: 'auto',
      position: i % 2 === 0 ? 'left' : 'right',
      ticks: { ...ticks, maxTicksLimit: narrow ? 5 : 8 },
      title: { display: !narrow, text: unit },
      // Grid lines from the first axis only, to keep the chart readable.
      grid: { drawOnChartArea: i === 0 },
    }
  })
  return scales
}

function buildLegend() {
  const narrow = narrowQuery.matches
  return {
    position: narrow ? 'bottom' : 'top',
    labels: {
      usePointStyle: true,
      boxWidth: narrow ? 8 : 12,
      boxHeight: narrow ? 8 : 12,
      font: { size: narrow ? 11 : 12 },
    },
    // Series are shown and hidden with the checkboxes in the filters,
    // so the legend is not clickable (one source of truth).
    onClick: () => {},
  }
}

const ariaLabel = computed(() => {
  const visible = props.series.filter((s) => !props.hiddenIds.includes(s.id))
  if (visible.length === 0) return 'Wykres wyników: brak widocznych serii.'
  const names = visible.map((s) => `${s.name} (${s.unit})`).join(', ')
  return `Wykres liniowy wyników w czasie dla serii: ${names}. Te same dane są w tabeli poniżej.`
})

// Highlights the points of the selected timestamp and shows their tooltip.
function showSelected() {
  const time = props.selectedTimestamp ? Date.parse(props.selectedTimestamp) : null
  const elements = []
  if (time !== null) {
    chart.data.datasets.forEach((dataset, datasetIndex) => {
      if (dataset.hidden) return
      const index = dataset.data.findIndex((point) => point.x === time)
      if (index !== -1) elements.push({ datasetIndex, index })
    })
  }
  chart.setActiveElements(elements)
  // The tooltip needs a position; use the first highlighted point.
  const first = elements[0]
  const position = first ? chart.getDatasetMeta(first.datasetIndex).data[first.index] : { x: 0, y: 0 }
  chart.tooltip.setActiveElements(elements, { x: position.x, y: position.y })
  chart.update()
}

function refresh() {
  chart.data.datasets = buildDatasets()
  chart.options.scales = buildScales()
  chart.options.plugins.legend = buildLegend()
  chart.update()
  // Point positions are known only after the update above.
  showSelected()
}

onMounted(() => {
  chart = new Chart(canvas.value, {
    type: 'line',
    data: { datasets: buildDatasets() },
    options: {
      locale: 'pl-PL',
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: 'x', intersect: false },
      scales: buildScales(),
      plugins: { legend: buildLegend() },
    },
  })
  showSelected()
  narrowQuery.addEventListener('change', refresh)
  window.addEventListener('beforeprint', resizeForPrint)
  window.addEventListener('afterprint', resizeForScreen)
})

// Print: the canvas keeps its screen size unless resized, so fit it to the
// paper width (A4 portrait with margins is about 680 CSS px) and back.
function resizeForPrint() {
  chart.resize(680, 360)
}

function resizeForScreen() {
  chart.resize()
}

watch(() => [props.series, props.measurements, props.hiddenIds], refresh)
watch(() => props.selectedTimestamp, showSelected)

onUnmounted(() => {
  narrowQuery.removeEventListener('change', refresh)
  window.removeEventListener('beforeprint', resizeForPrint)
  window.removeEventListener('afterprint', resizeForScreen)
  chart.destroy()
  chart = null
})
</script>

<template>
  <div class="chart-box">
    <canvas ref="canvas" role="img" :aria-label="ariaLabel"></canvas>
  </div>
</template>

<style scoped>
.chart-box {
  position: relative;
  height: 420px;
}

@media print {
  .chart-box {
    height: auto;
    break-inside: avoid;
  }

  canvas {
    max-width: 100%;
    height: auto !important;
  }
}

/* Same breakpoint as narrowQuery in the script. */
@media (max-width: 599px) {
  .chart-box {
    height: 320px;
  }
}
</style>
