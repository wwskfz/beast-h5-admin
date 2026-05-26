<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const sidebarOpen = ref(false)

const navItems = [
  { path: '/dashboard', icon: '&#9632;', label: '仪表盘' },
  { path: '/users', icon: '&#9679;', label: '用户管理' },
  { path: '/reports', icon: '&#9733;', label: '报告管理' },
  { path: '/analytics', icon: '&#9733;', label: '数据统计' }
]

const currentPage = computed(() => {
  const item = navItems.find(n => route.path.startsWith(n.path))
  return item ? item.label : '管理后台'
})

const username = computed(() => {
  const user = localStorage.getItem('admin_user')
  return user ? JSON.parse(user).username : '管理员'
})

function toggleSidebar() {
  sidebarOpen.value = !sidebarOpen.value
}

function closeSidebar() {
  sidebarOpen.value = false
}

function logout() {
  localStorage.removeItem('admin_token')
  localStorage.removeItem('admin_user')
  router.push('/login')
}
</script>

<template>
  <aside class="sidebar" :class="{ open: sidebarOpen }">
    <div class="sidebar-logo">
      <span class="logo-icon">🦁</span>
      <div>
        <div class="logo-text">BEAST</div>
        <div class="logo-sub">商业嗅觉测评管理</div>
      </div>
    </div>
    <nav class="sidebar-nav">
      <router-link
        v-for="item in navItems"
        :key="item.path"
        :to="item.path"
        class="nav-item"
        :class="{ active: route.path.startsWith(item.path) }"
        @click="closeSidebar"
      >
        <span class="nav-icon" v-html="item.icon"></span>
        <span>{{ item.label }}</span>
      </router-link>
    </nav>
  </aside>

  <div class="sidebar-overlay" :class="{ open: sidebarOpen }" @click="closeSidebar"></div>

  <main class="main-content">
    <header class="page-header">
      <div style="display: flex; align-items: center; gap: 12px;">
        <button class="mobile-menu-btn" @click="toggleSidebar">&#9776;</button>
        <h1>{{ currentPage }}</h1>
      </div>
      <div class="header-right">
        <span style="font-size: 13px; color: var(--color-text-muted);">
          {{ new Date().toLocaleDateString('zh-CN') }}
        </span>
        <span style="font-size: 13px; color: var(--color-text-muted); margin-left: 16px;">
          {{ username }}
        </span>
        <button 
          @click="logout" 
          style="margin-left: 16px; padding: 6px 12px; font-size: 13px; background: #f5f5f5; border: 1px solid #ddd; border-radius: 4px; cursor: pointer;"
        >
          退出
        </button>
      </div>
    </header>
    <div class="page-body">
      <router-view />
    </div>
  </main>
</template>
