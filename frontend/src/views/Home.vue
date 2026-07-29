<template>
  <div>
    <div class="filter-bar">
      <input v-model="keyword" placeholder="搜索商品..." @keyup.enter="loadProducts" />
      <button @click="loadProducts">搜索</button>
    </div>

    <div class="grid">
      <div v-for="p in products" :key="p.id" class="card">
        <img :src="getImage(p.images)" class="cover" />
        <div class="info">
          <h3>{{ p.title }}</h3>
          <p class="price">￥{{ p.price }}</p>
          <p class="desc">{{ p.description }}</p>
          <div class="contact">
            <p>卖家: {{ p.seller_name }}</p>
            <p>电话: {{ p.seller_phone }}</p>
            <p v-if="p.seller_wechat">微信: {{ p.seller_wechat }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import api from '../api';

const products = ref([]);
const keyword = ref('');

const loadProducts = async () => {
  const res = await api.get('/api/products', { params: { keyword: keyword.value } });
  products.value = res.data;
};

const getImage = (jsonStr) => {
  try {
    const arr = JSON.parse(jsonStr);
    return arr.length ? arr[0] : 'https://via.placeholder.com/200';
  } catch {
    return 'https://via.placeholder.com/200';
  }
};

onMounted(loadProducts);
</script>

<style scoped>
.filter-bar { margin-bottom: 1.5rem; display: flex; gap: 0.5rem; }
.filter-bar input { flex: 1; padding: 0.5rem; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 1.5rem; }
.card { background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.06); }
.cover { width: 100%; height: 180px; object-fit: cover; }
.info { padding: 1rem; }
.price { color: #e4393c; font-size: 1.2rem; font-weight: bold; margin: 0.3rem 0; }
.desc { color: #666; font-size: 0.9rem; margin-bottom: 0.5rem; }
.contact { background: #f9f9f9; padding: 0.5rem; border-radius: 4px; font-size: 0.8rem; }
</style>
