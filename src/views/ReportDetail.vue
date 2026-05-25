<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '../api/index.js'

const route = useRoute()
const router = useRouter()
const loading = ref(true)
const report = ref(null)

// 雷达图计算
const dimensionLabels = {
  alertness: '机会警觉',
  pattern: '模式识别',
  intuition: '直觉决策',
  risk: '风险智慧',
  insight: '商业洞察'
}

const radarPoints = computed(() => {
  if (!report.value) return ''
  const dims = report.value.scores.dimensions
  const keys = ['alertness', 'pattern', 'intuition', 'risk', 'insight']
  const values = keys.map(k => dims[k])
  const maxVal = 20
  const cx = 150, cy = 150, r = 110

  return keys.map((key, i) => {
    const angle = ((i * 72) - 90) * Math.PI / 180
    const val = Math.min(values[i] / maxVal, 1)
    const x = cx + r * val * Math.cos(angle)
    const y = cy + r * val * Math.sin(angle)
    return `${x},${y}`
  }).join(' ')
})

const radarLabels = computed(() => {
  const keys = ['alertness', 'pattern', 'intuition', 'risk', 'insight']
  const cx = 150, cy = 150, r = 130
  return keys.map((key, i) => {
    const angle = ((i * 72) - 90) * Math.PI / 180
    const x = cx + r * Math.cos(angle)
    const y = cy + r * Math.sin(angle)
    return { x, y, label: dimensionLabels[key], key }
  })
})

const radarGrid = computed(() => {
  const levels = [0.2, 0.4, 0.6, 0.8, 1.0]
  const cx = 150, cy = 150, r = 110
  const keys = ['alertness', 'pattern', 'intuition', 'risk', 'insight']

  return levels.map(level => {
    const points = keys.map((_, i) => {
      const angle = ((i * 72) - 90) * Math.PI / 180
      const x = cx + r * level * Math.cos(angle)
      const y = cy + r * level * Math.sin(angle)
      return `${x},${y}`
    }).join(' ')
    return points
  })
})

const radarAxes = computed(() => {
  const cx = 150, cy = 150, r = 110
  const keys = ['alertness', 'pattern', 'intuition', 'risk', 'insight']
  return keys.map((_, i) => {
    const angle = ((i * 72) - 90) * Math.PI / 180
    const x = cx + r * Math.cos(angle)
    const y = cy + r * Math.sin(angle)
    return { x1: cx, y1: cy, x2: x, y2: y }
  })
})

function formatDate(ts) {
  if (!ts) return '-'
  const d = new Date(ts)
  return d.toLocaleString('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  })
}

function getScoreColor(score) {
  if (score >= 16) return 'var(--color-success)'
  if (score >= 12) return 'var(--color-primary)'
  if (score >= 8) return 'var(--color-warning)'
  return 'var(--color-danger)'
}

onMounted(async () => {
  try {
    const res = await api.get(`/reports/${route.params.id}`)
    if (res.code === 0) {
      report.value = res.data
    }
  } catch (e) {
    console.error('Failed to load report:', e)
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div>
    <div class="back-link" @click="router.push('/reports')">
      &#8592; 返回报告列表
    </div>

    <div v-if="loading" class="loading">
      <div class="spinner"></div>
      <span>加载中...</span>
    </div>

    <div v-else-if="!report" class="empty-state">
      <div class="empty-icon">&#128533;</div>
      <div class="empty-text">报告不存在</div>
    </div>

    <template v-else>
      <!-- 基本信息 -->
      <div class="card" style="margin-bottom: 20px;">
        <div class="card-title">基本信息</div>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">野兽类型</span>
            <span class="detail-value" style="font-size: 24px;">
              {{ report.type.beast }} {{ report.type.main }}
              <span v-if="report.type.subLabel" style="color: var(--color-text-secondary); font-size: 16px;">
                - {{ report.type.subLabel }}
              </span>
            </span>
          </div>
          <div class="detail-item">
            <span class="detail-label">综合得分</span>
            <span class="detail-value" style="font-size: 36px; color: var(--color-primary);">
              {{ report.scores.total }}
              <span style="font-size: 16px; color: var(--color-text-muted);">/ 100</span>
            </span>
          </div>
          <div class="detail-item">
            <span class="detail-label">测评版本</span>
            <span class="detail-value">
              <span class="badge" :class="report.version === 'full' ? 'badge-orange' : 'badge-blue'">
                {{ report.version === 'full' ? '完整版' : '快速版' }}
              </span>
            </span>
          </div>
          <div class="detail-item">
            <span class="detail-label">生成时间</span>
            <span class="detail-value" style="font-size: 14px;">{{ formatDate(report.generatedAt) }}</span>
          </div>
          <div class="detail-item" v-if="report.user">
            <span class="detail-label">用户ID</span>
            <span class="detail-value" style="font-family: monospace; font-size: 13px; color: var(--color-secondary);">
              {{ report.user.id }}
            </span>
          </div>
          <div class="detail-item" v-if="report.type.description">
            <span class="detail-label">类型描述</span>
            <span class="detail-value" style="font-size: 14px; color: var(--color-text-secondary);">
              {{ report.type.description }}
            </span>
          </div>
        </div>
      </div>

      <!-- 五维雷达图 -->
      <div class="card" style="margin-bottom: 20px;">
        <div class="card-title">五维得分分析</div>
        <div class="radar-chart-container">
          <svg viewBox="0 0 300 300" width="300" height="300">
            <!-- 网格 -->
            <polygon
              v-for="(grid, i) in radarGrid"
              :key="'grid-' + i"
              :points="grid"
              fill="none"
              stroke="var(--color-border)"
              stroke-width="1"
            />

            <!-- 轴线 -->
            <line
              v-for="(axis, i) in radarAxes"
              :key="'axis-' + i"
              :x1="axis.x1" :y1="axis.y1"
              :x2="axis.x2" :y2="axis.y2"
              stroke="var(--color-border)"
              stroke-width="1"
            />

            <!-- 数据区域 -->
            <polygon
              :points="radarPoints"
              fill="rgba(255, 107, 53, 0.2)"
              stroke="#FF6B35"
              stroke-width="2.5"
              stroke-linejoin="round"
            />

            <!-- 数据点 -->
            <polygon
              :points="radarPoints"
              fill="none"
              stroke="#FF6B35"
              stroke-width="2.5"
              stroke-linejoin="round"
            />

            <!-- 标签和分数 -->
            <g v-for="label in radarLabels" :key="label.key">
              <text
                :x="label.x"
                :y="label.y - 8"
                text-anchor="middle"
                fill="var(--color-text)"
                font-size="12"
                font-weight="600"
              >{{ label.label }}</text>
              <text
                :x="label.x"
                :y="label.y + 8"
                text-anchor="middle"
                :fill="getScoreColor(report.scores.dimensions[label.key])"
                font-size="14"
                font-weight="800"
              >{{ report.scores.dimensions[label.key] }}</text>
            </g>
          </svg>
        </div>

        <!-- 维度详细得分 -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin-top: 20px;">
          <div
            v-for="(label, key) in dimensionLabels"
            :key="key"
            style="background: rgba(255,255,255,0.03); border-radius: 8px; padding: 12px; text-align: center;"
          >
            <div style="font-size: 12px; color: var(--color-text-muted); margin-bottom: 4px;">{{ label }}</div>
            <div style="font-size: 24px; font-weight: 800;" :style="{ color: getScoreColor(report.scores.dimensions[key]) }">
              {{ report.scores.dimensions[key] }}
              <span style="font-size: 12px; color: var(--color-text-muted);">/ 20</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 附加得分 -->
      <div class="card" style="margin-bottom: 20px;">
        <div class="card-title">附加维度</div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
          <div style="background: rgba(0, 212, 255, 0.06); border: 1px solid rgba(0, 212, 255, 0.15); border-radius: 8px; padding: 16px; text-align: center;">
            <div style="font-size: 13px; color: var(--color-text-muted); margin-bottom: 4px;">AI 协同能力</div>
            <div style="font-size: 28px; font-weight: 800; color: var(--color-secondary);">
              {{ report.scores.aiCollaboration }}
              <span style="font-size: 12px; color: var(--color-text-muted);">/ 10</span>
            </div>
          </div>
          <div style="background: rgba(0, 230, 118, 0.06); border: 1px solid rgba(0, 230, 118, 0.15); border-radius: 8px; padding: 16px; text-align: center;">
            <div style="font-size: 13px; color: var(--color-text-muted); margin-bottom: 4px;">行为结果力</div>
            <div style="font-size: 28px; font-weight: 800; color: var(--color-success);">
              {{ report.scores.behavior }}
              <span style="font-size: 12px; color: var(--color-text-muted);">/ 10</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 成长建议 -->
      <div class="card" v-if="report.advice">
        <div class="card-title">成长建议</div>

        <div class="advice-card" v-if="report.advice.weeklyChallenge">
          <h4>&#128293; 本周挑战</h4>
          <p><strong>行动：</strong>{{ report.advice.weeklyChallenge.action }}</p>
          <p><strong>原因：</strong>{{ report.advice.weeklyChallenge.reason }}</p>
          <p><strong>避坑：</strong>{{ report.advice.weeklyChallenge.pitfall }}</p>
        </div>

        <div class="advice-card" v-if="report.advice.longBoard" style="background: rgba(0, 212, 255, 0.06); border-color: rgba(0, 212, 255, 0.15);">
          <h4 style="color: var(--color-secondary);">&#127942; 你的长板</h4>
          <p><strong>行动：</strong>{{ report.advice.longBoard.action }}</p>
          <p><strong>优势：</strong>{{ report.advice.longBoard.advantage }}</p>
          <p><strong>用法：</strong>{{ report.advice.longBoard.usage }}</p>
        </div>

        <div class="advice-card" v-if="report.advice.monthlyGoal" style="background: rgba(0, 230, 118, 0.06); border-color: rgba(0, 230, 118, 0.15);">
          <h4 style="color: var(--color-success);">&#128640; 月度目标</h4>
          <p><strong>目标：</strong>{{ report.advice.monthlyGoal.goal }}</p>
          <ul>
            <li v-for="(step, i) in report.advice.monthlyGoal.steps" :key="i">{{ step }}</li>
          </ul>
        </div>
      </div>
    </template>
  </div>
</template>
