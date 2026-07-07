# 彼念 - 宠物纪念平台 (CyberCemetery)

> 让爱永恒，让思念有处安放
> "死亡不是终点，遗忘才是。"

彼念是一款温暖的宠物数字纪念 Web 应用，为离去的毛孩子建立一座永恒的赛博纪念碑。每一只宠物都值得被永远铭记。

![version](https://img.shields.io/badge/version-2.0.0-b8956a)
![node](https://img.shields.io/badge/node-%3E%3D18-339933)
![mongodb](https://img.shields.io/badge/mongodb-%3E%3D6-47A248)
![license](https://img.shields.io/badge/license-MIT-blue)

---

## ✨ 核心功能

### 🌈 纪念空间
- **宠物档案**：上传照片、记录故事、填写基本信息（名字、品种、生日、忌日）
- **时间线**：以时光轴形式记录宠物一生的重要时刻
- **纪念册导出**：将宠物档案导出为完整纪念册
- **隐私设置**：公开/私密切换，保护个人情感空间

### 💐 互动寄托
- **献花 🌸** + **点烛 🕯️** + **祈福 ✨** + **悼词 💌** + **献歌 🎵** 五种互动
- **情感标签**：思念、祝福、感恩、爱、平安
- **匿名留言**：保护隐私的寄语方式

### 🌈 彩虹桥信件
- 写一封信，寄给远在彩虹桥的 Ta
- 公共浏览，看到所有访客的寄语
- 私人管理，可删除自己寄出的信件

### 🧠 智能推荐
- 基于浏览足迹（Footprint）分析用户偏好
- 同品种 → 同类型 → 近期活跃 三级降级推荐
- 登录后个性化推送

### 👥 社区关注
- 关注其他用户（宠物主人）
- 关注特定的宠物纪念
- 按"全部/用户/狗狗/猫咪"分类查看关注列表

### 📅 纪念日提醒
- 生日、忌日、领养纪念日、百日祭 智能提醒
- 弹窗、列表多种查看方式
- 个性化推送偏好设置
- 后台定时任务（node-cron）自动生成

### 🔔 通知中心
- 提醒消息统一管理
- 未读/已读状态切换
- 全部已读快捷操作

### 📤 社交分享
- 4 种分享卡片样式：经典温馨 / 彩虹纪念 / 简约现代 / 花园纪念
- 8 种情感文案模板
- 一键生成图片分享给亲友

### 🎵 治愈氛围
- 背景音乐：Secret Garden《Papillon》+ Bandari《The First Snowflakes》
- 持久化播放（SPA 模式下音乐不中断）
- SPA 路由：无刷新页面切换
- 群像浮现动效 + 星点粒子 + 花瓣粒子等情感化细节

---

## 🏗️ 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | HTML5 + CSS3 + Vanilla JavaScript (ES6+) |
| 字体 | Noto Serif SC + Noto Sans SC (Google Fonts) |
| 后端 | Node.js 18+ + Express 4.18 |
| 数据库 | MongoDB 6+ + Mongoose 8 |
| 认证 | JWT (jsonwebtoken 9) |
| 文件上传 | Multer 1.4 |
| 调度任务 | node-cron |
| 密码加密 | bcryptjs |
| 数据校验 | express-validator |
| 部署 | 本地 Node.js / Docker / 任意支持静态文件 + Node 的平台 |

---

## 📂 项目结构

```
pet-memorial/
├── .gitignore                  # Git 忽略规则
├── README.md                   # 本文件
├── 使用说明.md                  # 快速启动指南
├── 启动网站.bat                # Windows 一键启动脚本
│
├── public/                      # 静态资源（前端）
│   ├── index.html              # 首页
│   ├── login.html              # 登录页
│   ├── register.html           # 注册页
│   ├── pet-create.html         # 创建纪念页
│   ├── pet-profile.html        # 宠物详情页
│   ├── memorial.html           # 纪念墓园
│   ├── profile.html            # 个人中心
│   ├── notifications.html      # 通知中心
│   ├── album_pro.html          # 纪念册导出
│   ├── data-service.js         # 数据服务（API 优先 + localStorage 降级）
│   ├── favicon.svg
│   │
│   ├── css/                    # 样式
│   │   ├── style.css           # 主样式
│   │   ├── album_pro.css       # 纪念册样式
│   │   ├── interactions.css    # 动效与交互组件
│   │   └── share-card.css      # 分享卡片样式
│   │
│   ├── js/                     # 前端模块
│   │   ├── app.js              # 通用脚本 + SVG 图标系统
│   │   ├── album_pro.js        # 纪念册逻辑
│   │   ├── avatar-selector.js  # 默认头像选择
│   │   ├── music-player.js     # 背景音乐播放器
│   │   ├── reminder-service.js # 纪念日提醒服务
│   │   ├── share-service.js    # 分享服务
│   │   └── spa-router.js       # SPA 路由
│   │
│   ├── images/                 # 静态图片（默认头像）
│   │   └── avatars/
│   │
│   ├── music/                  # 背景音乐
│   │   ├── Bandari - The First Snowflakes.mp3
│   │   └── Secret Garden - Papillon.flac
│   │
│   └── uploads/                # 用户上传（git 忽略）
│       ├── .gitkeep
│       ├── avatars/
│       └── pets/
│
└── server/                      # 后端服务
    ├── server.js               # Express 主入口
    ├── package.json
    ├── package-lock.json
    ├── .env.example            # 环境变量示例
    ├── config/
    │   └── database.js         # MongoDB 连接配置
    ├── middleware/
    │   ├── auth.js             # JWT 认证中间件
    │   └── errorHandler.js     # 全局错误处理
    ├── models/
    │   └── index.js            # 9 个数据模型
    ├── services/
    │   └── reminderService.js  # 提醒服务（node-cron 调度）
    ├── utils/
    │   └── validators.js       # 输入验证
    ├── scripts/
    │   ├── seed.js             # 数据库种子脚本
    │   └── migrate.js          # 数据迁移脚本
    ├── API文档.md              # 后端 API 文档
    └── 数据库搭建指南.md        # MongoDB 安装说明
```

---

## 🚀 快速开始

### 前置要求

- Node.js 18+ ([下载](https://nodejs.org/))
- MongoDB 6+ ([安装指南](server/数据库搭建指南.md))
- 现代浏览器（Chrome / Firefox / Safari / Edge）

### 1. 克隆仓库

```bash
git clone https://github.com/wyf208/CyberCemetery.git
cd CyberCemetery
```

### 2. 安装后端依赖

```bash
cd server
npm install
```

### 3. 配置环境变量

```bash
# 复制示例配置
cp .env.example .env

# 编辑 .env，至少修改 JWT_SECRET
# Linux/Mac:
openssl rand -hex 64
# Windows (PowerShell):
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

将生成的随机字符串粘贴到 `.env` 的 `JWT_SECRET`。

### 4. 启动 MongoDB

```bash
# 本地安装：参考 server/数据库搭建指南.md
# 或使用 Docker：
docker run -d -p 27017:27017 --name pet-memorial-mongo mongo:6
```

### 5. 初始化数据（可选）

```bash
# 导入测试用户和示例宠物
node scripts/seed.js
```

测试账号：
- 邮箱：`xiaoming@test.com` 密码：`Test1234`
- 邮箱：`xiaohong@test.com` 密码：`Test1234`

### 6. 启动服务

```bash
# 开发模式（自动重启）
npm run dev

# 生产模式
npm start
```

### 7. 访问应用

打开浏览器访问 **http://localhost:3000**

---

## 🪟 Windows 一键启动

双击项目根目录的 `启动网站.bat` 即可启动（需先启动 MongoDB）。

---

## 🔌 API 文档

完整 API 文档请参考 [server/API文档.md](server/API文档.md)。

简要概览：

| 模块 | 主要端点 |
|------|---------|
| 认证 | `POST /api/auth/register`、`POST /api/auth/login`、`GET /api/auth/me` |
| 宠物 | `GET /api/pets/public`、`POST /api/pets`、`PUT /api/pets/:id` |
| 互动 | `POST /api/pets/:id/interactions`（flower/candle/prayer/eulogy/song） |
| 评论 | `GET/POST /api/comments`、`DELETE /api/comments/:id` |
| 时间线 | `GET/POST/PUT/DELETE /api/pets/:id/timeline` |
| 提醒 | `GET /api/reminders`、`PUT /api/reminders/:id/read` |
| 关注 | `GET/POST/DELETE /api/users/me/following` |
| 足迹 | `GET/POST/DELETE /api/users/me/footprints` |
| 信件 | `POST /api/letters`、`GET /api/pets/:petId/letters` |
| 推荐 | `GET /api/pets/recommended` |
| 统计 | `GET /api/stats` |

---

## 🔐 安全说明

- **密码**：使用 bcrypt 哈希（cost=10）
- **JWT**：默认 7 天有效期，生产环境必须使用强随机密钥
- **权限**：所有需要登录的接口都有 `authenticate` 中间件保护
- **隐私**：私密宠物只有主人可访问
- **CORS**：默认允许所有跨域（开发），生产环境请配置白名单
- **⚠️ 不要将 `.env` 提交到版本控制**（已在 `.gitignore` 中）

---

## 🧪 开发约定

- 提交前请确保 `.env` 未被提交
- 提交信息建议使用 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/)
- 分支策略：`main` 为稳定分支，新功能在 `feature/*` 分支开发
- 数据库迁移：使用 `server/scripts/migrate.js`

---

## 📝 路线图

### 已完成 ✅
- 用户注册 / 登录 / JWT 认证
- 宠物档案 + 时间线
- 五种互动方式 + 评论
- 智能推荐（基于浏览足迹）
- 关注系统 + 浏览足迹
- 纪念日提醒（node-cron 调度）
- 彩虹桥信件
- 纪念册导出
- 社交分享卡片
- SPA 路由 + 持久化音乐
- 双模式数据层（API + localStorage 降级）

### 计划中 🚧
- WebSocket 实时通知
- PWA 离线访问
- 暗色模式
- 多语言（i18n）
- TypeScript 迁移
- 单元测试 + E2E 测试
- CI/CD 流水线
- Docker 一键部署

---

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

---

## 💝 设计理念

> 每一只毛孩子都曾是我们的家人
> 它们短暂的一生，留给我们无尽的温暖
> 愿这座赛彼念数字墓园
> 成为爱与思念永续安放的地方

---

<p align="center">
  🐾 Made with love for all the furry friends who crossed the rainbow bridge
</p>
