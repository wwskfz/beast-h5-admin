<script setup>
import { ref, onMounted, watch } from 'vue'
import api from '../api/index.js'

const loading = ref(true)
const users = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const search = ref('')

async function loadUsers() {
  loading.value = true
  try {
    const res = await api.get('/users', {
      params: { page: page.value, pageSize: pageSize.value, search: search.value }
    })
    if (res.code === 0) {
      users.value = res.data.list
      total.value = res.data.total
    }
  } catch (e) {
    console.error('Failed to load users:', e)
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  loadUsers()
}

function changePage(newPage) {
  if (newPage < 1 || newPage > totalPages.value) return
  page.value = newPage
  loadUsers()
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

onMounted(loadUsers)
</script>

<template>
  <div>
    <div class="filter-bar">
      <div class="search-box">
        <span class="search-icon">&#128269;</span>
        <input
          v-model="search"
          placeholder="搜索用户ID、设备ID..."
          @keyup.enter="handleSearch"
        />
        <button class="btn btn-primary btn-sm" @click="handleSearch">搜索</button>
      </div>
    </div>

    <div v-if="loading" class="loading">
      <div class="spinner"></div>
      <span>加载中...</span>
    </div>

    <div v-else-if="users.length === 0" class="empty-state">
      <div class="empty-icon">&#128100;</div>
      <div class="empty-text">暂无用户数据</div>
      <div class="empty-hint">用户完成测评后将在此显示</div>
    </div>

    <div v-else class="card" style="padding: 0;">
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>用户ID</th>
              <th>设备ID</th>
              <th>OpenID</th>
              <th>注册时间</th>
              <th>最后活跃</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in users" :key="user.id">
              <td>
                <span style="font-family: monospace; font-size: 13px; color: var(--color-secondary);">
                  {{ user.id }}
                </span>
              </td>
              <td>
                <span style="font-family: monospace; font-size: 12px;">
                  {{ user.deviceId ? user.deviceId.substring(0, 16) + '...' : '-' }}
                </span>
              </td>
              <td>
                <span v-if="user.openId" class="badge badge-green">微信</span>
                <span v-else class="badge badge-blue">设备</span>
              </td>
              <td>{{ formatDate(user.createdAt) }}</td>
              <td>{{ formatDate(user.lastActiveAt) }}</td>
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
