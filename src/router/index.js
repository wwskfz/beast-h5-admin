import { createRouter, createWebHistory } from 'vue-router'
import Dashboard from '../views/Dashboard.vue'
import UserList from '../views/UserList.vue'
import ReportList from '../views/ReportList.vue'
import ReportDetail from '../views/ReportDetail.vue'

const routes = [
  { path: '/', redirect: '/dashboard' },
  { path: '/dashboard', name: 'Dashboard', component: Dashboard },
  { path: '/users', name: 'UserList', component: UserList },
  { path: '/reports', name: 'ReportList', component: ReportList },
  { path: '/reports/:id', name: 'ReportDetail', component: ReportDetail }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
