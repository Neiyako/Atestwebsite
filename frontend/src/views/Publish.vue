<template>
  <div class="form-box">
    <h2>发布闲置商品</h2>
    <input v-model="form.title" placeholder="商品标题" />
    <textarea v-model="form.description" placeholder="商品描述..."></textarea>
    <input v-model="form.price" type="number" placeholder="价格" />
    
    <select v-model="form.category_id">
      <option value="" disabled>选择分类</option>
      <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
    </select>

    <input type="file" @change="onFileChange" multiple accept="image/*" />
    <button @click="submit">确认发布</button>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import api from '../api';

const router = useRouter();
const categories = ref([]);
const files = ref([]);
const form = ref({ title: '', description: '', price: '', category_id: '' });

onMounted(async () => {
  const res = await api.get('/api/products/categories');
  categories.value = res.data;
});

const onFileChange = (e) => {
  files.value = e.target.files;
};

const submit = async () => {
  const formData = new FormData();
  Object.keys(form.value).forEach(k => formData.append(k, form.value[k]));
  for (let file of files.value) {
    formData.append('images', file);
  }

  try {
    await api.post('/api/products', formData);
    alert('发布成功');
    router.push('/');
  } catch (err) {
    alert(err.response?.data?.message || '发布失败');
  }
};
</script>

<style scoped>
.form-box { max-width: 500px; margin: 2rem auto; padding: 2rem; background: #fff; border-radius: 8px; display: flex; flex-direction: column; gap: 1rem; }
input, textarea, select, button { padding: 0.6rem; }
button { background: #42b983; color: #fff; border: none; cursor: pointer; }
</style>
