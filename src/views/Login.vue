<template>
  <div class="login-page">
    <div class="login-box">
      <div class="login-header">
        <h1>BEAST管理后台</h1>
        <p>商业嗅觉测评系统</p>
      </div>
      
      <form class="login-form" @submit.prevent="handleLogin">
        <div class="form-item">
          <label>账号</label>
          <input 
            v-model="form.username" 
            type="text" 
            placeholder="请输入账号"
            @keyup.enter="handleLogin"
          />
        </div>
        
        <div class="form-item">
          <label>密码</label>
          <input 
            v-model="form.password" 
            type="password" 
            placeholder="请输入密码"
            @keyup.enter="handleLogin"
          />
        </div>
        
        <div v-if="errorMsg" class="error-msg">
          {{ errorMsg }}
        </div>
        
        <button 
          type="submit" 
          class="login-btn"
          :disabled="loading"
        >
          {{ loading ? '登录中...' : '登录' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

const form = reactive({
  username: '',
  password: ''
})

const loading = ref(false)
const errorMsg = ref('')

const handleLogin = async () => {
  if (!form.username || !form.password) {
    errorMsg.value = '请输入账号和密码'
    return
  }
  
  loading.value = true
  errorMsg.value = ''
  
  // 模拟登录验证
  await new Promise(resolve => setTimeout(resolve, 500))
  
  if (form.username === 'tojoy' && form.password === 'tojoy134679') {
    // 登录成功
    localStorage.setItem('admin_token', 'tojoy_' + Date.now())
    localStorage.setItem('admin_user', JSON.stringify({ username: form.username }))
    router.push('/dashboard')
  } else {
    errorMsg.value = '账号或密码错误'
  }
  
  loading.value = false
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #165DFF 0%, #4080FF 100%);
}

.login-box {
  width: 100%;
  max-width: 400px;
  background: #fff;
  border-radius: 12px;
  padding: 40px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.login-header {
  text-align: center;
  margin-bottom: 32px;
}

.login-header h1 {
  font-size: 24px;
  font-weight: 600;
  color: #1D2129;
  margin-bottom: 8px;
}

.login-header p {
  font-size: 14px;
  color: #86909C;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-item label {
  font-size: 14px;
  font-weight: 500;
  color: #1D2129;
}

.form-item input {
  height: 44px;
  padding: 0 16px;
  border: 1px solid #E5E6EB;
  border-radius: 8px;
  font-size: 14px;
  transition: all 0.2s;
}

.form-item input:focus {
  outline: none;
  border-color: #165DFF;
  box-shadow: 0 0 0 3px rgba(22, 93, 255, 0.1);
}

.form-item input::placeholder {
  color: #C9CDD4;
}

.error-msg {
  color: #F53F3F;
  font-size: 13px;
  text-align: center;
  padding: 8px;
  background: #FFF2F0;
  border-radius: 6px;
}

.login-btn {
  height: 48px;
  background: #165DFF;
  color: #fff;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  margin-top: 8px;
}

.login-btn:hover {
  background: #4080FF;
}

.login-btn:disabled {
  background: #C9CDD4;
  cursor: not-allowed;
}
</style>
