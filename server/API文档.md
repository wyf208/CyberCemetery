# 彼念 - 后端 API 文档

**版本**: v2.0.0
**日期**: 2026-03-11
**作者**: Jerry (资深全栈开发工程师)

---

## 1. 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| 运行时 | Node.js | v18+ |
| 框架 | Express.js | v4.18+ |
| 数据库 | MongoDB | v6+ |
| ODM | Mongoose | v8+ |
| 认证 | JWT | jsonwebtoken v9+ |
| 验证 | express-validator | v7+ |

---

## 2. 项目结构

```
server/
├── config/
│   └── database.js         # MongoDB 连接配置
├── middleware/
│   ├── auth.js             # JWT 认证中间件
│   └── errorHandler.js     # 全局错误处理
├── models/
│   └── index.js            # 9 个 Mongoose 模型定义
├── services/
│   └── reminderService.js  # 纪念日提醒（node-cron 调度）
├── scripts/
│   ├── seed.js             # 数据库种子脚本
│   └── migrate.js          # 数据迁移脚本
├── utils/
│   └── validators.js       # 输入验证规则
├── .env.example            # 环境变量示例
├── package.json            # 依赖配置
└── server.js               # 主入口文件
```

---

## 3. 环境变量配置

复制 `.env.example` 为 `.env`，配置以下变量：

```bash
# 服务器配置
PORT=3000
NODE_ENV=development

# MongoDB 配置
MONGODB_URI=mongodb://localhost:27017/pet_memorial

# JWT 配置
JWT_SECRET=your-super-secret-key
JWT_EXPIRES_IN=7d
```

---

## 4. API 接口列表

### 4.1 认证接口

#### POST /api/auth/register - 用户注册

**请求体:**
```json
{
  "username": "用户名",
  "email": "user@example.com",
  "password": "密码(至少6位)"
}
```

**响应:**
```json
{
  "success": true,
  "message": "注册成功",
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "...",
    "username": "...",
    "email": "...",
    "avatar": null
  }
}
```

#### POST /api/auth/login - 用户登录

**请求体:**
```json
{
  "email": "user@example.com",
  "password": "密码"
}
```

**响应:** 同注册接口

#### GET /api/auth/me - 获取当前用户信息

**请求头:**
```
Authorization: Bearer {token}
```

#### PUT /api/auth/profile - 更新用户信息

**请求头:** `Authorization: Bearer {token}`

**请求体:**
```json
{
  "username": "新用户名",
  "avatar": "base64...",
  "reminderSettings": { ... }
}
```

#### PUT /api/auth/password - 修改密码

**请求体:**
```json
{
  "currentPassword": "当前密码",
  "newPassword": "新密码"
}
```

---

### 4.2 宠物接口

#### GET /api/pets/public - 获取公开宠物列表

**查询参数:**
- `type` - 类型筛选 (狗狗/猫咪/兔子/仓鼠/鸟类/其他)
- `search` - 名称搜索
- `page` - 页码 (默认1)
- `limit` - 每页数量 (默认12)

**响应:**
```json
{
  "success": true,
  "pets": [...],
  "pagination": {
    "page": 1,
    "limit": 12,
    "total": 100,
    "pages": 9
  }
}
```

#### GET /api/pets/my - 获取当前用户的宠物

**请求头:** `Authorization: Bearer {token}`

#### GET /api/pets/:id - 获取宠物详情

#### POST /api/pets - 创建宠物

**请求头:** `Authorization: Bearer {token}`

**请求体:**
```json
{
  "name": "宠物名",
  "type": "狗狗",
  "breed": "品种",
  "birthday": "2020-01-01",
  "passedDate": "2023-01-01",
  "story": "故事...",
  "personality": "性格...",
  "isPublic": true,
  "photos": ["base64..."],
  "video": "base64..."
}
```

#### PUT /api/pets/:id - 更新宠物

#### DELETE /api/pets/:id - 删除宠物

#### POST /api/pets/:id/flower - 献花

**响应:**
```json
{
  "success": true,
  "flowers": 123
}
```

#### POST /api/pets/:id/candle - 点烛

---

### 4.3 评论接口

#### POST /api/comments - 添加评论

**请求头:** `Authorization: Bearer {token}`

**请求体:**
```json
{
  "petId": "宠物ID",
  "content": "评论内容"
}
```

#### GET /api/comments/:petId - 获取宠物评论

---

### 4.4 时间线接口

#### GET /api/pets/:id/timeline - 获取时间线事件

#### POST /api/pets/:id/timeline - 添加时间线事件

**请求体:**
```json
{
  "date": "2020-03-15",
  "title": "事件标题",
  "description": "描述",
  "photos": ["base64..."],
  "eventType": "birth|adopt|first|daily|birthday|travel|sick|recovery|holiday|passing"
}
```

#### PUT /api/pets/:petId/timeline/:eventId - 更新事件

#### DELETE /api/pets/:petId/timeline/:eventId - 删除事件

---

### 4.5 提醒接口

#### GET /api/reminders - 获取提醒列表

**查询参数:**
- `isRead` - 是否已读 (true/false)
- `page` - 页码
- `limit` - 每页数量

**响应:**
```json
{
  "success": true,
  "reminders": [...],
  "unreadCount": 5,
  "pagination": { ... }
}
```

#### PUT /api/reminders/:id/read - 标记提醒为已读

#### PUT /api/reminders/read-all - 标记所有为已读

---

### 4.6 统计接口

#### GET /api/stats - 获取平台统计

**响应:**
```json
{
  "success": true,
  "stats": {
    "petCount": 100,
    "userCount": 50,
    "tributeCount": 500
  }
}
```

---

## 5. 数据模型

### 5.1 User (用户)

```javascript
{
  username: String,           // 用户名
  email: String,              // 邮箱
  password: String,           // 密码(bcrypt哈希)
  avatar: String,             // 头像(base64或URL)
  reminderSettings: {         // 提醒设置
    birthday: { enabled: Boolean, advanceDays: Number },
    memorial: { enabled: Boolean, advanceDays: Number },
    adoption: { enabled: Boolean, advanceDays: Number },
    specialAnniversary: { enabled: Boolean, advanceDays: Number },
    emailNotification: { enabled: Boolean, email: String }
  },
  createdAt: Date,
  updatedAt: Date
}
```

### 5.2 Pet (宠物)

```javascript
{
  ownerId: ObjectId,          // 主人ID
  name: String,               // 名字
  type: String,               // 类型
  breed: String,              // 品种
  birthday: Date,             // 生日
  passedDate: Date,           // 离去日期
  story: String,              // 故事
  personality: String,        // 性格
  isPublic: Boolean,          // 是否公开
  photos: [String],           // 照片数组
  video: String,              // 视频
  flowers: Number,            // 献花数
  candles: Number,            // 点烛数
  timelineEvents: [{          // 时间线事件
    date: Date,
    title: String,
    description: String,
    photos: [String],
    eventType: String
  }],
  createdAt: Date,
  updatedAt: Date
}
```

### 5.3 Comment (评论)

```javascript
{
  petId: ObjectId,            // 宠物ID
  userId: ObjectId,           // 用户ID
  content: String,            // 内容
  createdAt: Date,
  updatedAt: Date
}
```

### 5.4 Reminder (提醒)

```javascript
{
  userId: ObjectId,           // 用户ID
  petId: ObjectId,            // 宠物ID
  petName: String,            // 宠物名
  type: String,               // 类型
  triggerDate: Date,          // 触发日期
  relatedDate: Date,          // 关联日期
  title: String,              // 标题
  content: String,            // 内容
  year: Number,               // 周年数
  isRead: Boolean,            // 是否已读
  isPushSent: Boolean,        // 是否已推送
  isEmailSent: Boolean,       // 是否已发邮件
  createdAt: Date
}
```

---

## 6. 使用说明

### 6.1 启动服务器

```bash
cd server

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 配置 MongoDB 连接

# 启动开发服务器
npm run dev

# 或启动生产服务器
npm start
```

### 6.2 数据迁移

```bash
# 从 JSON 文件迁移数据到 MongoDB
node scripts/migrate.js

# 强制模式（跳过确认）
node scripts/migrate.js --force
```

### 6.3 数据库索引

系统会自动创建以下索引：
- `users.email` - 唯一索引
- `users.username` - 唯一索引
- `pets.ownerId` - 普通索引
- `pets.isPublic` - 普通索引
- `comments.petId` - 普通索引
- `reminders.userId` - 复合索引
- `reminders.triggerDate` - 复合索引

---

## 7. 安全说明

1. **密码安全**: 使用 bcrypt 进行密码哈希，成本因子为 10
2. **JWT 安全**: Token 有效期默认 7 天，使用强密钥签名
3. **输入验证**: 所有输入都经过 express-validator 验证
4. **CORS**: 默认允许所有跨域请求，生产环境应配置白名单
5. **数据权限**: 私密宠物只能被主人访问

---

**文档结束**
