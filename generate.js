const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🚀 开始全量生成【校园二手交易平台】全栈工程...\n');

// 辅助函数：安全写入文件并自动创建父级目录
function writeFile(filePath, content) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(filePath, content.trim() + '\n', 'utf8');
  console.log(`  └─ 生成文件: ${filePath}`);
}

// ==========================================
// 1. 根目录配置文件
// ==========================================

// 1.1 root package.json
writeFile('package.json', JSON.stringify({
  "name": "second-hand-market-root",
  "version": "1.0.0",
  "scripts": {
    "setup": "node generate.js"
  }
}, null, 2));

// 1.2 .gitignore
writeFile('.gitignore', `
node_modules/
dist/
.DS_Store
.env
backend/uploads/*
!backend/uploads/.gitkeep
`);

// 1.3 docs/init.sql
writeFile('docs/init.sql', `
CREATE DATABASE IF NOT EXISTS second_hand_market DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE second_hand_market;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  wechat VARCHAR(50) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL,
  images JSON DEFAULT NULL,
  category_id INT NOT NULL,
  seller_id INT NOT NULL,
  status TINYINT DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id),
  FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO categories (id, name) VALUES 
(1, '数码电子'), (2, '图书教材'), (3, '服饰鞋帽'), (4, '生活用品');
`);

// 1.4 docker-compose.yml
writeFile('docker-compose.yml', `
version: '3.8'

services:
  db:
    image: mysql:8.0
    container_name: market_db
    restart: always
    environment:
      MYSQL_ROOT_PASSWORD: rootpassword
      MYSQL_DATABASE: second_hand_market
    volumes:
      - mysql_data:/var/lib/mysql
      - ./docs/init.sql:/docker-entrypoint-initdb.d/init.sql:ro
    networks:
      - market-net

  backend:
    build: ./backend
    container_name: market_backend
    restart: always
    environment:
      DB_HOST: db
      DB_USER: root
      DB_PASSWORD: rootpassword
      DB_NAME: second_hand_market
      JWT_SECRET: super_market_secret_key_2026
    volumes:
      - ./backend/uploads:/app/uploads
    depends_on:
      - db
    networks:
      - market-net

  frontend:
    build: ./frontend
    container_name: market_frontend
    restart: always
    ports:
      - "80:80"
    depends_on:
      - backend
    networks:
      - market-net

volumes:
  mysql_data:

networks:
  market-net:
    driver: bridge
`);

// ==========================================
// 2. 后端代码 (backend/)
// ==========================================

writeFile('backend/package.json', JSON.stringify({
  "name": "market-backend",
  "version": "1.0.0",
  "scripts": {
    "start": "node index.js"
  },
  "dependencies": {
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2",
    "jsonwebtoken": "^9.0.2",
    "multer": "^1.4.5-lts.1",
    "mysql2": "^3.9.7"
  }
}, null, 2));

writeFile('backend/.env', `
PORT=3000
DB_HOST=db
DB_USER=root
DB_PASSWORD=rootpassword
DB_NAME=second_hand_market
JWT_SECRET=super_market_secret_key_2026
`);

writeFile('backend/config/db.js', `
const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'rootpassword',
  database: process.env.DB_NAME || 'second_hand_market',
  waitForConnections: true,
  connectionLimit: 10
});

module.exports = pool;
`);

writeFile('backend/middleware/auth.js', `
const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ message: '请先登录' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'super_market_secret_key_2026');
    req.user = decoded;
    next();
  } catch (err) {
    res.status(403).json({ message: '登录已失效，请重新登录' });
  }
};
`);

writeFile('backend/middleware/upload.js', `
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + ext);
  }
});

module.exports = multer({ storage });
`);

writeFile('backend/routes/auth.js', `
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

router.post('/register', async (req, res) => {
  const { username, password, phone, wechat } = req.body;
  if (!username || !password || !phone) return res.status(400).json({ message: '缺少必填字段' });

  try {
    const [exist] = await db.execute('SELECT id FROM users WHERE username = ?', [username]);
    if (exist.length > 0) return res.status(400).json({ message: '用户名已存在' });

    const hashed = await bcrypt.hash(password, 10);
    await db.execute(
      'INSERT INTO users (username, password, phone, wechat) VALUES (?, ?, ?, ?)',
      [username, hashed, phone, wechat || '']
    );
    res.status(201).json({ message: '注册成功' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const [rows] = await db.execute('SELECT * FROM users WHERE username = ?', [username]);
    if (rows.length === 0) return res.status(400).json({ message: '账号或密码错误' });

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: '账号或密码错误' });

    const token = jwt.sign(
      { id: user.id, username: user.username },
      process.env.JWT_SECRET || 'super_market_secret_key_2026',
      { expiresIn: '7d' }
    );
    res.json({ token, username: user.username });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
`);

writeFile('backend/routes/products.js', `
const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/categories', async (req, res) => {
  const [rows] = await db.execute('SELECT * FROM categories');
  res.json(rows);
});

router.get('/', async (req, res) => {
  const { keyword, category_id } = req.query;
  let sql = \`
    SELECT p.*, c.name as category_name, u.username as seller_name, u.phone as seller_phone, u.wechat as seller_wechat 
    FROM products p 
    JOIN categories c ON p.category_id = c.id 
    JOIN users u ON p.seller_id = u.id 
    WHERE p.status = 1
  \`;
  const params = [];

  if (category_id) { sql += ' AND p.category_id = ?'; params.push(category_id); }
  if (keyword) { sql += ' AND (p.title LIKE ? OR p.description LIKE ?)'; params.push(\`%\${keyword}%\`, \`%\${keyword}%\`); }
  sql += ' ORDER BY p.created_at DESC';

  const [rows] = await db.execute(sql, params);
  res.json(rows);
});

router.post('/', auth, upload.array('images', 3), async (req, res) => {
  const { title, description, price, category_id } = req.body;
  const imagePaths = req.files ? req.files.map(f => \`/uploads/\${f.filename}\`) : [];

  try {
    await db.execute(
      'INSERT INTO products (title, description, price, images, category_id, seller_id) VALUES (?, ?, ?, ?, ?, ?)',
      [title, description, price, JSON.stringify(imagePaths), category_id, req.user.id]
    );
    res.status(201).json({ message: '发布成功' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
`);

writeFile('backend/index.js', `
const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(\`Server running on port \${PORT}\`));
`);

writeFile('backend/Dockerfile', `
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
`);

// 保持 uploads 目录存在
writeFile('backend/uploads/.gitkeep', '');

// ==========================================
// 3. 前端代码 (frontend/)
// ==========================================

writeFile('frontend/package.json', JSON.stringify({
  "name": "market-frontend",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build"
  },
  "dependencies": {
    "axios": "^1.7.2",
    "vue": "^3.4.29",
    "vue-router": "^4.3.3"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.0.5",
    "vite": "^5.3.1"
  }
}, null, 2));

writeFile('frontend/vite.config.js', `
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000'
    }
  }
});
`);

writeFile('frontend/index.html', `
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>校园二手交易平台</title>
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { font-family: sans-serif; background: #f5f5f5; color: #333; }
      a { text-decoration: none; color: inherit; }
    </style>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
`);

writeFile('frontend/src/api.js', `
import axios from 'axios';

const api = axios.create({ baseURL: '' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = \`Bearer \${token}\`;
  return config;
});

export default api;
`);

writeFile('frontend/src/router.js', `
import { createRouter, createWebHistory } from 'vue-router';
import Home from './views/Home.vue';
import Login from './views/Login.vue';
import Register from './views/Register.vue';
import Publish from './views/Publish.vue';

const routes = [
  { path: '/', component: Home },
  { path: '/login', component: Login },
  { path: '/register', component: Register },
  { path: '/publish', component: Publish }
];

export default createRouter({
  history: createWebHistory(),
  routes
});
`);

writeFile('frontend/src/main.js', `
import { createApp } from 'vue';
import App from './App.vue';
import router from './router.js';

createApp(App).use(router).mount('#app');
`);

writeFile('frontend/src/App.vue', `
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
`);

writeFile('frontend/src/views/Home.vue', `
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
`);

writeFile('frontend/src/views/Login.vue', `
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
`);

writeFile('frontend/src/views/Register.vue', `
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
`);

writeFile('frontend/src/views/Publish.vue', `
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
`);

writeFile('frontend/nginx.conf', `
server {
    listen 80;
    server_name localhost;

    location / {
        root /usr/share/nginx/html;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://backend:3000/api/;
    }

    location /uploads/ {
        proxy_pass http://backend:3000/uploads/;
    }
}
`);

writeFile('frontend/Dockerfile', `
FROM node:18-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
`);

// ==========================================
// 4. 自动依赖安装
// ==========================================

console.log('\n📦 正在自动安装后端依赖 (npm install in /backend)...');
try {
  execSync('npm install', { cwd: path.join(__dirname, 'backend'), stdio: 'inherit' });
} catch (e) {
  console.warn('⚠️ 后端 npm install 失败，可稍后手动运行');
}

console.log('\n📦 正在自动安装前端依赖 (npm install in /frontend)...');
try {
  execSync('npm install', { cwd: path.join(__dirname, 'frontend'), stdio: 'inherit' });
} catch (e) {
  console.warn('⚠️ 前端 npm install 失败，可稍后手动运行');
}

console.log('\n🎉 项目模板与代码全量生成完毕！');
console.log('👉 运行方式一 (Docker 容器化启动):');
console.log('    docker-compose up -d --build\n');
console.log('👉 运行方式二 (本地开发启动):');
console.log('    后端: cd backend && npm start');
console.log('    前端: cd frontend && npm run dev\n');