<template>
  <div class="form-box">
    <h2>用户登录</h2>
    <input v-model="form.username" placeholder="用户名" />
    <input v-model="form.password" type="password" placeholder="密码" />
    <button @click="submit">登录</button>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import api from '../api';

const router = useRouter();
const form = ref({ username: '', password: '' });

const submit = async () => {
  try {
    const res = await api.post('/api/auth/login', form.value);
    localStorage.setItem('token', res.data.token);
    localStorage.setItem('username', res.data.username);
    router.push('/');
  } catch (err) {
    alert(err.response?.data?.message || '登录失败');
  }
};
</script>

<style scoped>
.form-box { max-width: 320px; margin: 3rem auto; padding: 2rem; background: #fff; border-radius: 8px; display: flex; flex-direction: column; gap: 1rem; }
input, button { padding: 0.6rem; }
button { background: #42b983; color: #fff; border: none; cursor: pointer; }
</style>
