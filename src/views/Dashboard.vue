<script setup>
import { ref, onMounted, computed } from 'vue'
import api from '../api/index.js'

const loading = ref(true)
const statistics = ref(null)

// 饼图颜色
const pieColors = [
  '#FF6B35', '#00D4FF', '#00E676', '#FFD600', '#FF5252',
  '#AA66FF', '#FF80AB', '#64FFDA', '#B388FF', '#FFAB40'
]

// 计算饼图数据
const pieData = computed(() => {
  if (!statistics.value || !statistics.value.typeDistribution) return []
  const dist = statistics.value.typeDistribution
  const total = Object.values(dist).reduce((a, b) => a + b, 0)
  if (total === 0) return []

  let currentAngle = -90
  return Object.entries(dist).map(([name, count], index) => {
    const percentage = count / total
    const angle = percentage * 360
    const startAngle = currentAngle
    const endAngle = currentAngle + angle
    currentAngle = endAngle

    const startRad = (startAngle * Math.PI) / 180
    const endRad = (endAngle * Math.PI) / 180
    const r = 80

    const x1 = 100 + r * Math.cos(startRad)
    const y1 = 100 + r * Math.sin(startRad)
    const x2 = 100 + r * Math.cos(endRad)
    const y2 = 100 + r * Math.sin(endRad)

    const largeArc = angle > 180 ? 1 : 0

    const path = angle >= 360
      ? `M 100 100 m -${r} 0 a ${r} ${r} 0 1 1 ${r * 2} 0 a ${r} ${r} 0 1 1 -${r * 2} 0`
      : `M 100 100 L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`

    return {
      name,
      count,
      percentage: Math.round(percentage * 100),
      color: pieColors[index % pieColors.length],
      path
    }
  })
})

// 计算折线图数据
const lineChartData = computed(() => {
  if (!statistics.value || !statistics.value.dailyTrend) return { points: '', maxReports: 0 }
  const trend = statistics.value.dailyTrend
  const maxReports = Math.max(...trend.map(d => d.reports), 1)

  const width = 600
  const height = 200
  const padding = { top: 20, right: 20, bottom: 30, left: 40 }
  const chartW = width - padding.left - padding.right
  const chartH = height - padding.top - padding.bottom

  const points = trend.map((d, i) => {
    const x = padding.left + (i / (trend.length - 1 || 1)) * chartW
    const y = padding.top + chartH - (d.reports / maxReports) * chartH
    return { x, y, date: d.date, reports: d.reports, users: d.users }
  })

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')

  // 渐变填充区域
  const areaPath = linePath +
    ` L ${points[points.length - 1].x} ${padding.top + chartH}` +
    ` L ${points[0].x} ${padding.top + chartH} Z`

  // X轴标签
  const xLabels = trend.filter((_, i) => i % 5 === 0 || i === trend.length - 1)
    .map((d, idx) => {
      const origIdx = trend.indexOf(d)
      const x = padding.left + (origIdx / (trend.length - 1 || 1)) * chartW
      return { x, label: d.date }
    })

  // Y轴标签
  const yLabels = [0, Math.round(maxReports / 2), maxReports].map(v => ({
    y: padding.top + chartH - (v / maxReports) * chartH,
    label: v
  }))

  return { points, linePath, areaPath, xLabels, yLabels, maxReports, width, height, padding }
})

// 维度平均分数据
const dimensionLabels = {
  alertness: '机会警觉',
  pattern: '模式识别',
  intuition: '直觉决策',
  risk: '风险智慧',
  insight: '商业洞察'
}

onMounted(async () => {
  try {
    const res = await api.get('/statistics')
    if (res.code === 0) {
      statistics.value = res.data
    }
  } catch (e) {
    console.error('Failed to load statistics:', e)
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div v-if="loading" class="loading">
    <div class="spinner"></div>
    <span>加载中...</span>
  </div>

  <div v-else>
    <!-- 统计卡片 -->
    <div class="stat-grid">
      <div class="stat-card accent-orange">
        <div class="stat-icon">&#128101;</div>
        <div class="stat-value">{{ statistics?.totalUsers || 0 }}<span class="stat-unit">人</span></div>
        <div class="stat-label">总用户数</div>
      </div>
      <div class="stat-card accent-blue">
        <div class="stat-icon">&#128202;</div>
        <div class="stat-value">{{ statistics?.totalReports || 0 }}<span class="stat-unit">次</span></div>
        <div class="stat-label">总测评次数</div>
      </div>
      <div class="stat-card accent-green">
        <div class="stat-icon">&#128200;</div>
        <div class="stat-value">{{ statistics?.todayNewUsers || 0 }}<span class="stat-unit">人</span></div>
        <div class="stat-label">今日新增用户</div>
      </div>
      <div class="stat-card accent-yellow">
        <div class="stat-icon">&#11088;</div>
        <div class="stat-value">{{ statistics?.averageScore || 0 }}<span class="stat-unit">分</span></div>
        <div class="stat-label">平均测评得分</div>
      </div>
    </div>

    <!-- 图表区域 -->
    <div class="chart-grid">
      <!-- 类型分布饼图 -->
      <div class="card">
        <div class="card-title">类型分布</div>
        <div v-if="pieData.length === 0" class="empty-state" style="padding: 30px;">
          <div class="empty-text">暂无数据</div>
        </div>
        <div v-else>
          <svg viewBox="0 0 200 200" width="200" height="200" style="display: block; margin: 0 auto;">
            <path
              v-for="(slice, i) in pieData"
              :key="i"
              :d="slice.path"
              :fill="slice.color"
              stroke="var(--bg-card)"
              stroke-width="2"
              style="transition: opacity 0.2s;"
              :style="{ opacity: hoveredSlice === i ? 0.8 : 1 }"
              @mouseenter="hoveredSlice = i"
              @mouseleave="hoveredSlice = null"
            />
            <circle cx="100" cy="100" r="50" fill="var(--bg-card)" />
            <text x="100" y="96" text-anchor="middle" fill="var(--color-text)" font-size="18" font-weight="700">
              {{ statistics?.totalReports || 0 }}
            </text>
            <text x="100" y="114" text-anchor="middle" fill="var(--color-text-muted)" font-size="10">
              总测评数
            </text>
          </svg>
          <div style="margin-top: 16px; display: flex; flex-wrap: wrap; gap: 8px; justify-content: center;">
            <div
              v-for="(slice, i) in pieData"
              :key="i"
              style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--color-text-secondary);"
            >
              <span :style="{ width: '8px', height: '8px', borderRadius: '50%', background: slice.color, display: 'inline-block' }"></span>
              {{ slice.name }} {{ slice.percentage }}%
            </div>
          </div>
        </div>
      </div>

      <!-- 每日新增趋势折线图 -->
      <div class="card">
        <div class="card-title">每日新增趋势（近30天）</div>
        <div v-if="!lineChartData.linePath" class="empty-state" style="padding: 30px;">
          <div class="empty-text">暂无数据</div>
        </div>
        <svg v-else :viewBox="`0 0 ${lineChartData.width} ${lineChartData.height}`" style="width: 100%; height: auto;">
          <defs>
            <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#FF6B35" stop-opacity="0.3" />
              <stop offset="100%" stop-color="#FF6B35" stop-opacity="0" />
            </linearGradient>
          </defs>

          <!-- 网格线 -->
          <line
            v-for="label in lineChartData.yLabels"
            :key="'grid-' + label.label"
            :x1="lineChartData.padding.left"
            :y1="label.y"
            :x2="lineChartData.width - lineChartData.padding.right"
            :y2="label.y"
            stroke="var(--color-border)"
            stroke-dasharray="4,4"
          />

          <!-- Y轴标签 -->
          <text
            v-for="label in lineChartData.yLabels"
            :key="'y-' + label.label"
            :x="lineChartData.padding.left - 8"
            :y="label.y + 4"
            text-anchor="end"
            fill="var(--color-text-muted)"
            font-size="11"
          >{{ label.label }}</text>

          <!-- X轴标签 -->
          <text
            v-for="label in lineChartData.xLabels"
            :key="'x-' + label.label"
            :x="label.x"
            :y="lineChartData.height - 5"
            text-anchor="middle"
            fill="var(--color-text-muted)"
            font-size="10"
          >{{ label.label }}</text>

          <!-- 面积填充 -->
          <path :d="lineChartData.areaPath" fill="url(#areaGradient)" />

          <!-- 折线 -->
          <path :d="lineChartData.linePath" fill="none" stroke="#FF6B35" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />

          <!-- 数据点 -->
          <circle
            v-for="(p, i) in lineChartData.points"
            :key="'point-' + i"
            :cx="p.x"
            :cy="p.y"
            r="3"
            fill="#FF6B35"
            stroke="var(--bg-card)"
            stroke-width="2"
            style="cursor: pointer;"
          />

          <!-- Tooltip (hover) -->
          <g v-if="hoveredPoint !== null && lineChartData.points[hoveredPoint]" :transform="`translate(${lineChartData.points[hoveredPoint].x}, ${lineChartData.points[hoveredPoint].y})`">
            <rect x="-40" y="-50" width="80" height="36" rx="6" fill="var(--bg-card)" stroke="var(--color-border)" />
            <text x="0" y="-32" text-anchor="middle" fill="var(--color-text)" font-size="11" font-weight="600">{{ lineChartData.points[hoveredPoint].reports }} 次</text>
            <text x="0" y="-20" text-anchor="middle" fill="var(--color-text-muted)" font-size="10">{{ lineChartData.points[hoveredPoint].date }}</text>
          </g>

          <!-- 交互区域（透明） -->
          <rect
            v-for="(p, i) in lineChartData.points"
            :key="'hit-' + i"
            :x="p.x - 5"
            :y="lineChartData.padding.top"
            :width="10"
            :height="lineChartData.height - lineChartData.padding.top - lineChartData.padding.bottom"
            fill="transparent"
            style="cursor: pointer;"
            @mouseenter="hoveredPoint = i"
            @mouseleave="hoveredPoint = null"
          />
        </svg>
      </div>
    </div>

    <!-- 维度平均分 -->
    <div class="card" v-if="statistics?.dimensionAverages">
      <div class="card-title">五维平均得分</div>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px;">
        <div v-for="(label, key) in dimensionLabels" :key="key" style="text-align: center;">
          <div style="font-size: 13px; color: var(--color-text-muted); margin-bottom: 8px;">{{ label }}</div>
          <div style="font-size: 28px; font-weight: 800; color: var(--color-primary);">
            {{ statistics.dimensionAverages[key] }}
          </div>
          <div style="margin-top: 8px; height: 4px; background: var(--color-border); border-radius: 2px; overflow: hidden;">
            <div
              :style="{
                width: (statistics.dimensionAverages[key] / 20 * 100) + '%',
                height: '100%',
                background: 'var(--color-primary)',
                borderRadius: '2px',
                transition: 'width 0.6s ease'
              }"
            ></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
