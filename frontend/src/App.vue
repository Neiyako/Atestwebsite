<template>
  <div>
    <nav class="navbar">
      <router-link to="/" class="brand">🛍️ 校园二手集市</router-link>
      <div class="links">
        <router-link to="/">首页</router-link>
        <span v-if="username">
          <router-link to="/publish">发布商品</router-link>
          <span class="user">👤 {{ username }}</span>
          <button @click="logout">退出</button>
        </span>
        <span v-else>
          <router-link to="/login">登录</router-link>
          <router-link to="/register">注册</router-link>
        </span>
      </div>
    </nav>
    <main class="content">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, watchEffect } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const username = ref('');

const updateStatus = () => {
  username.value = localStorage.getItem('username') || '';
};

onMounted(updateStatus);
watchEffect(updateStatus);

const logout = () => {
  localStorage.clear();
  updateStatus();
  router.push('/login');
};
</script>

<style scoped>
.navbar { display: flex; justify-content: space-between; padding: 1rem 2rem; background: #fff; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
.brand { font-size: 1.2rem; font-weight: bold; color: #42b983; }
.links a, .links span { margin-left: 1rem; }
.user { font-weight: bold; color: #666; }
button { margin-left: 0.5rem; padding: 0.2rem 0.5rem; cursor: pointer; }
.content { max-width: 1000px; margin: 2rem auto; padding: 0 1rem; }
</style>
