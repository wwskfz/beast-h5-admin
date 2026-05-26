<template>
  <div class="analytics-dashboard">
    <div class="dashboard-header">
      <h1>数据统计</h1>
      
      <!-- 日期筛选器 -->
      <div class="date-filter">
        <div class="date-inputs">
          <div class="date-field">
            <label>开始日期</label>
            <input 
              type="date" 
              v-model="dateRange.start" 
              :max="dateRange.end"
              @change="loadStats"
            />
          </div>
          <span class="date-separator">至</span>
          <div class="date-field">
            <label>结束日期</label>
            <input 
              type="date" 
              v-model="dateRange.end"
              :min="dateRange.start"
              :max="today"
              @change="loadStats"
            />
          </div>
        </div>
        
        <!-- 快捷选择 -->
        <div class="quick-select">
          <button 
            v-for="option in quickOptions" 
            :key="option.label"
            :class="{ active: isQuickActive(option.days) }"
            @click="selectQuickRange(option.days)"
          >
            {{ option.label }}
          </button>
        </div>
      </div>
    </div>
    
    <div v-if="loading" class="loading">
      <div class="spinner"></div>
      <span>加载中...</span>
    </div>
    
    <div v-else>
      <!-- 概览卡片 -->
      <div class="summary-cards">
        <div class="summary-card">
          <div class="card-title">总访问量 (PV)</div>
          <div class="card-value">{{ formatNumber(stats.summary?.pv || 0) }}</div>
        </div>
        <div class="summary-card">
          <div class="card-title">独立访客 (UV)</div>
          <div class="card-value">{{ formatNumber(stats.summary?.uv || 0) }}</div>
        </div>
        <div class="summary-card">
          <div class="card-title">测评开始</div>
          <div class="card-value">{{ formatNumber(stats.summary?.starts || 0) }}</div>
        </div>
        <div class="summary-card">
          <div class="card-title">测评完成</div>
          <div class="card-value">{{ formatNumber(stats.summary?.completes || 0) }}</div>
        </div>
      </div>

      <!-- 趋势图表 -->
      <div class="chart-card">
        <h3>每日趋势</h3>
        <div v-if="stats.trend?.length" class="trend-chart">
          <div v-for="(day, index) in stats.trend" :key="index" class="trend-bar">
            <div class="bar-stack">
              <div class="bar-pv" :style="{ height: (day.pv / maxValue * 100) + '%' }"></div>
            </div>
            <div class="label">{{ day.date }}</div>
            <div class="values">
              <span class="pv">{{ day.pv }}</span>
            </div>
          </div>
        </div>
        <div v-else class="no-data">暂无数据</div>
      </div>

      <!-- 转化漏斗 -->
      <div class="chart-card">
        <h3>转化漏斗</h3>
        <div v-if="funnelStages.length" class="funnel-chart">
          <div class="funnel-stage" v-for="stage in funnelStages" :key="stage.name">
            <div class="stage-name">{{ stage.name }}</div>
            <div class="stage-bar-wrapper">
              <div class="stage-bar" :style="{ width: stage.width + '%' }">
                {{ formatNumber(stage.count) }}
              </div>
            </div>
            <div class="stage-rate" v-if="stage.rate !== null">{{ stage.rate }}%</div>
          </div>
        </div>
        <div v-else class="no-data">暂无数据</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'

const API_BASE_URL = '/api'

const loading = ref(true)
const stats = ref({
  summary: { pv: 0, uv: 0, starts: 0, completes: 0 },
  trend: [],
  funnel: { pageView: 0, testStart: 0, testComplete: 0, share: 0 }
})

// 日期范围
const today = new Date().toISOString().split('T')[0]
const dateRange = ref({
  start: getDateDaysAgo(6),
  end: today
})

// 快捷选项
const quickOptions = [
  { label: '近7天', days: 7 },
  { label: '近30天', days: 30 },
  { label: '本月', days: 'month' }
]

// 获取N天前的日期
function getDateDaysAgo(days) {
  const date = new Date()
  date.setDate(date.getDate() - days + 1)
  return date.toISOString().split('T')[0]
}

// 获取本月第一天
function getMonthStart() {
  const date = new Date()
  date.setDate(1)
  return date.toISOString().split('T')[0]
}

// 检查快捷选项是否激活
function isQuickActive(days) {
  if (days === 'month') {
    return dateRange.value.start === getMonthStart() && dateRange.value.end === today
  }
  return dateRange.value.start === getDateDaysAgo(days - 1) && dateRange.value.end === today
}

// 选择快捷日期范围
function selectQuickRange(days) {
  if (days === 'month') {
    dateRange.value.start = getMonthStart()
  } else {
    dateRange.value.start = getDateDaysAgo(days - 1)
  }
  dateRange.value.end = today
  loadStats()
}

// 格式化数字
function formatNumber(num) {
  return num.toLocaleString('zh-CN')
}

// 计算最大值
const maxValue = computed(() => {
  if (!stats.value.trend?.length) return 1
  return Math.max(...stats.value.trend.map(d => d.pv), 1)
})

// 计算漏斗数据
const funnelStages = computed(() => {
  const funnel = stats.value.funnel
  if (!funnel || !funnel.pageView) return []
  
  const max = Math.max(funnel.pageView, 1)
  return [
    { 
      name: '页面访问', 
      count: funnel.pageView, 
      width: 100,
      rate: null
    },
    { 
      name: '开始测评', 
      count: funnel.testStart, 
      width: (funnel.testStart / max * 100),
      rate: Math.round(funnel.testStart / max * 100)
    },
    { 
      name: '完成测评', 
      count: funnel.testComplete, 
      width: (funnel.testComplete / max * 100),
      rate: Math.round(funnel.testComplete / Math.max(funnel.testStart, 1) * 100)
    },
    { 
      name: '分享传播', 
      count: funnel.share, 
      width: (funnel.share / max * 100),
      rate: Math.round(funnel.share / Math.max(funnel.testComplete, 1) * 100)
    }
  ]
})

// 加载统计数据
async function loadStats() {
  loading.value = true
  try {
    const response = await fetch(
      `${API_BASE_URL}/admin/analytics/stats?startDate=${dateRange.value.start}&endDate=${dateRange.value.end}`,
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    )
    
    const result = await response.json()
    
    if (result.code === 0) {
      stats.value = result.data
    } else {
      console.error('加载统计数据失败:', result.message)
    }
  } catch (error) {
    console.error('加载统计数据失败:', error)
  } finally {
    loading.value = false
  }
}

onMounted(loadStats)
</script>

<style scoped>
.analytics-dashboard {
  padding: 24px;
  max-width: 1400px;
  margin: 0 auto;
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
  flex-wrap: wrap;
  gap: 16px;
}

.dashboard-header h1 {
  font-size: 24px;
  font-weight: 600;
  color: #1D2129;
  margin: 0;
}

.date-filter {
  display: flex;
  flex-direction: column;
  gap: 12px;
  align-items: flex-end;
}

.date-inputs {
  display: flex;
  align-items: center;
  gap: 12px;
}

.date-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.date-field label {
  font-size: 12px;
  color: #86909C;
}

.date-field input {
  height: 36px;
  padding: 0 12px;
  border: 1px solid #E5E6EB;
  border-radius: 6px;
  font-size: 14px;
  color: #1D2129;
}

.date-field input:focus {
  outline: none;
  border-color: #165DFF;
}

.date-separator {
  color: #86909C;
  font-size: 14px;
  margin-top: 20px;
}

.quick-select {
  display: flex;
  gap: 8px;
}

.quick-select button {
  padding: 6px 16px;
  border: 1px solid #E5E6EB;
  border-radius: 6px;
  background: #fff;
  color: #4E5969;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.quick-select button:hover {
  border-color: #165DFF;
  color: #165DFF;
}

.quick-select button.active {
  background: #165DFF;
  border-color: #165DFF;
  color: #fff;
}

.loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px;
  color: #86909C;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #E5E6EB;
  border-top-color: #165DFF;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 12px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.summary-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.summary-card {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 1px 2px rgba(0,0,0,0.05);
  border: 1px solid #E5E6EB;
}

.card-title {
  font-size: 14px;
  color: #86909C;
  margin-bottom: 8px;
}

.card-value {
  font-size: 28px;
  font-weight: 600;
  color: #165DFF;
}

.chart-card {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 1px 2px rgba(0,0,0,0.05);
  border: 1px solid #E5E6EB;
}

.chart-card h3 {
  font-size: 16px;
  font-weight: 600;
  color: #1D2129;
  margin: 0 0 20px 0;
}

.no-data {
  text-align: center;
  padding: 60px;
  color: #86909C;
}

.trend-chart {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  height: 200px;
  padding: 20px 0;
  overflow-x: auto;
}

.trend-bar {
  flex: 1;
  min-width: 60px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.bar-stack {
  width: 100%;
  height: 150px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.bar-pv {
  width: 24px;
  background: #165DFF;
  border-radius: 4px 4px 0 0;
  min-height: 4px;
  transition: height 0.3s ease;
}

.trend-bar .label {
  font-size: 12px;
  color: #86909C;
}

.trend-bar .values {
  font-size: 11px;
  color: #165DFF;
  font-weight: 500;
}

.funnel-chart {
  padding: 20px;
}

.funnel-stage {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}

.stage-name {
  width: 80px;
  font-size: 14px;
  color: #1D2129;
  font-weight: 500;
}

.stage-bar-wrapper {
  flex: 1;
  height: 36px;
  background: #F2F3F5;
  border-radius: 6px;
  overflow: hidden;
}

.stage-bar {
  height: 100%;
  background: linear-gradient(90deg, #165DFF, #4080FF);
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: 12px;
  color: #fff;
  font-size: 14px;
  font-weight: 500;
  transition: width 0.5s ease;
  min-width: 60px;
}

.stage-rate {
  width: 60px;
  font-size: 14px;
  color: #165DFF;
  font-weight: 600;
  text-align: right;
}

@media (max-width: 768px) {
  .summary-cards {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .dashboard-header {
    flex-direction: column;
  }
  
  .date-filter {
    align-items: flex-start;
    width: 100%;
  }
  
  .date-inputs {
    flex-wrap: wrap;
  }
}
</style>
