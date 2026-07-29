<template>
  <div class="form-box">
    <h2>注册账号</h2>
    <input v-model="form.username" placeholder="用户名" />
    <input v-model="form.password" type="password" placeholder="密码" />
    <input v-model="form.phone" placeholder="手机号" />
    <input v-model="form.wechat" placeholder="微信号(选填)" />
    <button @click="submit">注册</button>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import api from '../api';

const router = useRouter();
const form = ref({ username: '', password: '', phone: '', wechat: '' });

const submit = async () => {
  try {
    await api.post('/api/auth/register', form.value);
    alert('注册成功');
    router.push('/login');
  } catch (err) {
    alert(err.response?.data?.message || '注册失败');
  }
};
</script>

<style scoped>
.form-box { max-width: 320px; margin: 3rem auto; padding: 2rem; background: #fff; border-radius: 8px; display: flex; flex-direction: column; gap: 1rem; }
input, button { padding: 0.6rem; }
button { background: #42b983; color: #fff; border: none; cursor: pointer; }
</style>
