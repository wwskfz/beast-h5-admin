<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import api from '../api/index.js'

const router = useRouter()
const loading = ref(true)
const reports = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const filterType = ref('')
const filterVersion = ref('')

async function loadReports() {
  loading.value = true
  try {
    const params = {
      page: page.value,
      pageSize: pageSize.value
    }
    if (filterType.value) params.type = filterType.value
    if (filterVersion.value) params.version = filterVersion.value

    const res = await api.get('/reports', { params })
    if (res.code === 0) {
      reports.value = res.data.list
      total.value = res.data.total
    }
  } catch (e) {
    console.error('Failed to load reports:', e)
  } finally {
    loading.value = false
  }
}

function handleFilter() {
  page.value = 1
  loadReports()
}

function viewDetail(id) {
  router.push(`/reports/${id}`)
}

function changePage(newPage) {
  if (newPage < 1 || newPage > totalPages.value) return
  page.value = newPage
  loadReports()
}

const totalPages = ref(1)
watch(() => total.value, (val) => {
  totalPages.value = Math.ceil(val / pageSize.value)
})

function formatDate(ts) {
  if (!ts) return '-'
  const d = new Date(ts)
  return d.toLocaleString('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit'
  })
}

function getVersionBadge(version) {
  return version === 'full' ? '完整版' : '快速版'
}

function getVersionClass(version) {
  return version === 'full' ? 'badge-orange' : 'badge-blue'
}

onMounted(loadReports)
</script>

<template>
  <div>
    <div class="filter-bar">
      <div class="search-box">
        <span class="search-icon">&#9776;</span>
        <select v-model="filterType" class="filter-select" @change="handleFilter">
          <option value="">全部类型</option>
          <option value="六边形战士">六边形战士</option>
          <option value="全能型">全能型</option>
          <option value="多面手">多面手</option>
          <option value="双核型">双核型</option>
          <option value="单项突出型">单项突出型</option>
          <option value="潜力股">潜力股</option>
          <option value="成长者">成长者</option>
          <option value="觉醒新手">觉醒新手</option>
        </select>
      </div>
      <div class="search-box">
        <span class="search-icon">&#128196;</span>
        <select v-model="filterVersion" class="filter-select" @change="handleFilter">
          <option value="">全部版本</option>
          <option value="quick">快速版</option>
          <option value="full">完整版</option>
        </select>
      </div>
    </div>

    <div v-if="loading" class="loading">
      <div class="spinner"></div>
      <span>加载中...</span>
    </div>

    <div v-else-if="reports.length === 0" class="empty-state">
      <div class="empty-icon">&#128202;</div>
      <div class="empty-text">暂无报告数据</div>
      <div class="empty-hint">用户完成测评后将在此显示报告</div>
    </div>

    <div v-else class="card" style="padding: 0;">
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>报告ID</th>
              <th>用户</th>
              <th>野兽类型</th>
              <th>综合得分</th>
              <th>版本</th>
              <th>生成时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="report in reports" :key="report.id">
              <td>
                <span style="font-family: monospace; font-size: 12px; color: var(--color-text-secondary);">
                  {{ report.id.substring(0, 20) }}...
                </span>
              </td>
              <td>
                <span style="font-size: 13px;">
                  {{ report.userName ? report.userName.substring(0, 16) + '...' : '-' }}
                </span>
              </td>
              <td>
                <span class="badge badge-orange">
                  {{ report.type.beast }} {{ report.type.main }}
                  <span v-if="report.type.subLabel">- {{ report.type.subLabel }}</span>
                </span>
              </td>
              <td>
                <span style="font-size: 18px; font-weight: 700; color: var(--color-primary);">
                  {{ report.scores.total }}
                </span>
                <span style="font-size: 12px; color: var(--color-text-muted);">/100</span>
              </td>
              <td>
                <span class="badge" :class="getVersionClass(report.version)">
                  {{ getVersionBadge(report.version) }}
                </span>
              </td>
              <td>{{ formatDate(report.generatedAt) }}</td>
              <td>
                <button class="btn btn-ghost btn-sm" @click="viewDetail(report.id)">查看详情</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pagination" style="padding: 16px 20px;">
        <div class="pagination-info">
          共 {{ total }} 条记录，第 {{ page }} / {{ totalPages }} 页
        </div>
        <div class="pagination-buttons">
          <button class="page-btn" :disabled="page <= 1" @click="changePage(page - 1)">&lt;</button>
          <button
            v-for="p in totalPages"
            :key="p"
            class="page-btn"
            :class="{ active: p === page }"
            @click="changePage(p)"
          >{{ p }}</button>
          <button class="page-btn" :disabled="page >= totalPages" @click="changePage(page + 1)">&gt;</button>
        </div>
      </div>
    </div>
  </div>
</template>
