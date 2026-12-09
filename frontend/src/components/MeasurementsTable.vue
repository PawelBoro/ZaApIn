<script setup>
import { computed } from 'vue'

const props = defineProps({
  // Only the series that should have a column (visible ones).
  series: { type: Array, required: true },
  measurements: { type: Array, required: true },
  // Timestamp (ISO string) of the selected row, or null.
  selectedTimestamp: { type: String, default: null },
})

const emit = defineEmits(['select'])

const timeFormat = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'medium', timeStyle: 'short' })
const numberFormat = new Intl.NumberFormat('pl-PL')

// One row per timestamp: { timestamp, values: { [seriesId]: value } }.
const rows = computed(() => {
  const byTimestamp = new Map()
  for (const m of props.measurements) {
    if (!byTimestamp.has(m.timestamp)) {
      byTimestamp.set(m.timestamp, { timestamp: m.timestamp, values: {} })
    }
    byTimestamp.get(m.timestamp).values[m.seriesId] = m.value
  }
  return [...byTimestamp.values()].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp))
})

function formatValue(value) {
  return value === undefined ? '' : numberFormat.format(value)
}
</script>

<template>
  <div class="table-box">
    <table>
      <caption>
        <span class="caption-text">
          Wyniki pomiarów ({{ rows.length }} znaczników czasu, czas lokalny)
        </span>
      </caption>
      <thead>
        <tr>
          <th scope="col">Czas</th>
          <th v-for="s in series" :key="s.id" scope="col">
            <span class="col-name">{{ s.name }}</span>
            <span v-if="s.unit" class="col-unit">({{ s.unit }})</span>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="row in rows"
          :key="row.timestamp"
          tabindex="0"
          :class="{ selected: row.timestamp === selectedTimestamp }"
          :aria-selected="row.timestamp === selectedTimestamp ? 'true' : 'false'"
          @click="emit('select', row.timestamp)"
          @keydown.enter="emit('select', row.timestamp)"
          @keydown.space.prevent="emit('select', row.timestamp)"
        >
          <th scope="row">
            <time :datetime="row.timestamp">{{ timeFormat.format(new Date(row.timestamp)) }}</time>
          </th>
          <td v-for="s in series" :key="s.id">{{ formatValue(row.values[s.id]) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.table-box {
  overflow-x: auto;
  max-height: 480px;
  overflow-y: auto;
  border: 1px solid #ccc;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}

caption {
  padding: 0.5rem;
  text-align: left;
  font-weight: bold;
}

/* The caption text stays in view (and wraps) while the table scrolls sideways. */
.caption-text {
  display: inline-block;
  position: sticky;
  left: 0.5rem;
  max-width: calc(100vw - 4rem);
}

th,
td {
  padding: 0.35rem 0.6rem;
  border-bottom: 1px solid #e0e0e0;
  white-space: nowrap;
}

thead th {
  position: sticky;
  top: 0;
  background: #f0f3f7;
  text-align: left;
  vertical-align: bottom;
}

/* Series header: name on the first line, unit on the second. */
.col-name,
.col-unit {
  display: block;
}

.col-unit {
  font-weight: normal;
}

tbody th {
  font-weight: normal;
  text-align: left;
}

td {
  text-align: right;
}

@media (max-width: 599px) {
  table {
    font-size: 0.8rem;
  }

  th,
  td {
    padding: 0.3rem 0.4rem;
  }

  /* Long series names wrap too, so the columns stay narrow. */
  thead th {
    white-space: normal;
    min-width: 5.5rem;
  }
}

/* Rows are clickable: they highlight their points on the chart. */
tbody tr {
  cursor: pointer;
}

tbody tr:hover {
  background: #f5f8fc;
}

tbody tr:focus-visible {
  outline: 2px solid #1e3a5f;
  outline-offset: -2px;
}

tbody tr.selected {
  background: #fff3c4;
  font-weight: bold;
}

/* Print: the whole table, without scrolling, and no row split across pages. */
@media print {
  .table-box {
    max-height: none;
    overflow: visible;
    border: none;
  }

  table {
    font-size: 9pt;
  }

  table {
    table-layout: fixed;
  }

  thead th {
    position: static;
    background: none;
  }

  th,
  td {
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .caption-text {
    position: static;
    max-width: none;
  }

  tr {
    break-inside: avoid;
  }

  tbody tr.selected {
    background: none;
    font-weight: normal;
  }

  th,
  td {
    border-bottom: 1px solid #000;
  }
}
</style>
