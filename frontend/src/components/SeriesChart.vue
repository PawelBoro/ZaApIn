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

const canvas = ref(null)
let chart = null

function buildDatasets() {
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
    pointRadius: 4,
    pointHoverRadius: 8,
    borderWidth: 2,
    yAxisID: `y-${s.unit}`,
    hidden: props.hiddenIds.includes(s.id),
  }))
}

// One Y axis per unit, alternating left and right. With display: 'auto'
// an axis is shown only while at least one of its series is visible.
function buildScales() {
  const units = [...new Set(props.series.map((s) => s.unit))]
  const scales = {
    x: {
      type: 'time',
      adapters: { date: { locale: pl } },
      time: {
        tooltipFormat: 'd MMM yyyy, HH:mm',
        displayFormats: { minute: 'HH:mm', hour: 'HH:mm', day: 'd MMM' },
      },
      title: { display: true, text: 'Czas' },
    },
  }
  units.forEach((unit, i) => {
    scales[`y-${unit}`] = {
      type: 'linear',
      display: 'auto',
      position: i % 2 === 0 ? 'left' : 'right',
      title: { display: true, text: unit },
      // Grid lines from the first axis only, to keep the chart readable.
      grid: { drawOnChartArea: i === 0 },
    }
  })
  return scales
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
      plugins: {
        legend: {
          labels: { usePointStyle: true },
          // Series are shown and hidden with the checkboxes in the filters,
          // so the legend is not clickable (one source of truth).
          onClick: () => {},
        },
      },
    },
  })
  showSelected()
})

watch(() => [props.series, props.measurements, props.hiddenIds], refresh)
watch(() => props.selectedTimestamp, showSelected)

onUnmounted(() => {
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

@media (max-width: 480px) {
  .chart-box {
    height: 320px;
  }
}
</style>
