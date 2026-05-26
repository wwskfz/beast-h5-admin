import { createRouter, createWebHistory } from 'vue-router'
import Dashboard from '../views/Dashboard.vue'
import UserList from '../views/UserList.vue'
import ReportList from '../views/ReportList.vue'
import ReportDetail from '../views/ReportDetail.vue'
import AnalyticsDashboard from '../views/AnalyticsDashboard.vue'
import Login from '../views/Login.vue'

const routes = [
  { path: '/login', name: 'Login', component: Login, meta: { public: true } },
  { path: '/', redirect: '/dashboard' },
  { path: '/dashboard', name: 'Dashboard', component: Dashboard },
  { path: '/users', name: 'UserList', component: UserList },
  { path: '/reports', name: 'ReportList', component: ReportList },
  { path: '/reports/:id', name: 'ReportDetail', component: ReportDetail },
  { path: '/analytics', name: 'Analytics', component: AnalyticsDashboard }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫 - 检查登录状态
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('admin_token')
  
  // 如果是公开页面（登录页），直接放行
  if (to.meta.public) {
    // 如果已登录，跳转到首页
    if (token) {
      next('/dashboard')
    } else {
      next()
    }
    return
  }
  
  // 需要登录的页面
  if (!token) {
    next('/login')
  } else {
    next()
  }
})

export default router
