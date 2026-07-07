/**
 * 彼念 - 数据服务 (v2.0 - 支持后端API + localStorage兼容模式)
 *
 * 使用方式:
 * - API模式: 自动检测后端可用性，优先使用API
 * - 本地模式: 后端不可用时降级到localStorage
 */

const DataService = {
  // 配置
  config: {
    apiBaseUrl: 'http://localhost:3000/api',
    useLocalStorage: false,  // 强制使用localStorage
    tokenKey: 'bn_token',
    userKey: 'bn_user'
  },

  // ========== 初始化 ==========

  init() {
    // 初始化localStorage数据结构（兼容模式）
    if (!localStorage.getItem('bn_initialized')) {
      localStorage.setItem('bn_users', JSON.stringify([]));
      localStorage.setItem('bn_pets', JSON.stringify([]));
      localStorage.setItem('bn_comments', JSON.stringify([]));
      localStorage.setItem('bn_initialized', 'true');
    }

    // 添加示例数据（仅localStorage模式）
    this.addSampleData();
  },

  // ========== Token 管理 ==========

  getToken() {
    return localStorage.getItem(this.config.tokenKey);
  },

  setToken(token) {
    localStorage.setItem(this.config.tokenKey, token);
  },

  removeToken() {
    localStorage.removeItem(this.config.tokenKey);
    localStorage.removeItem(this.config.userKey);
  },

  // 获取请求头
  getHeaders() {
    const headers = {
      'Content-Type': 'application/json'
    };
    const token = this.getToken();
    if (token && token !== 'null') {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  },

  // ========== API 请求封装 ==========

  async apiRequest(endpoint, options = {}) {
    const url = `${this.config.apiBaseUrl}${endpoint}`;

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          ...this.getHeaders(),
          ...options.headers
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error('API 请求失败:', error);
      throw error;
    }
  },

  // ========== 认证相关 ==========

  // 注册
  async register(username, email, password, avatar = null) {
    try {
      const data = await this.apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username, email, password, avatar })
      });

      if (data.token) {
        this.setToken(data.token);
        localStorage.setItem(this.config.userKey, JSON.stringify(data.user));
      }

      return data.user;
    } catch (error) {
      // 降级到localStorage模式
      if (this.config.useLocalStorage) {
        return this.localRegister(username, email, password, avatar);
      }
      throw error;
    }
  },

  // 登录
  async login(email, password) {
    try {
      const data = await this.apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });

      if (data.token) {
        this.setToken(data.token);
        localStorage.setItem(this.config.userKey, JSON.stringify(data.user));
      }

      return data.user;
    } catch (error) {
      // 降级到localStorage模式
      if (this.config.useLocalStorage) {
        return this.localLogin(email, password);
      }
      throw error;
    }
  },

  // 获取当前用户（仅从API，失败时不清除本地状态）
  async getCurrentUser() {
    const data = await this.apiRequest('/auth/me');
    return data.user;
  },

  // 更新用户信息
  async updateUserProfile(updates) {
    try {
      const data = await this.apiRequest('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(updates)
      });
      localStorage.setItem(this.config.userKey, JSON.stringify(data.user));
      return data.user;
    } catch (error) {
      throw error;
    }
  },

  // 修改密码
  async changePassword(currentPassword, newPassword) {
    return this.apiRequest('/auth/password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword })
    });
  },

  // 登出
  logout() {
    this.removeToken();
  },

  // ========== 宠物相关 ==========

  // 获取公开宠物（墓园）
  // 返回 { pets, pagination } 对象，支持分页
  async getPublicPets(filters = {}, page = 1) {
    try {
      const params = new URLSearchParams({ ...filters, page, limit: 12 });
      const data = await this.apiRequest(`/pets/public?${params}`);
      return { pets: data.pets, pagination: data.pagination };
    } catch (error) {
      // 降级到localStorage
      return { pets: this.localGetPublicPets(), pagination: null };
    }
  },

  // 获取用户宠物
  async getUserPets(userId) {
    try {
      const data = await this.apiRequest('/pets/my');
      return data.pets;
    } catch (error) {
      return this.localGetUserPets(userId);
    }
  },

  // 获取单个宠物
  async getPet(petId) {
    try {
      const data = await this.apiRequest(`/pets/${petId}`);
      return data.pet;
    } catch (error) {
      return this.localGetPet(petId);
    }
  },

  // 创建宠物
  async createPet(petData) {
    try {
      const data = await this.apiRequest('/pets', {
        method: 'POST',
        body: JSON.stringify(petData)
      });
      return data.pet;
    } catch (error) {
      return this.localCreatePet(petData);
    }
  },

  // 更新宠物
  async updatePet(petId, updates) {
    try {
      const data = await this.apiRequest(`/pets/${petId}`, {
        method: 'PUT',
        body: JSON.stringify(updates)
      });
      return data.pet;
    } catch (error) {
      return this.localUpdatePet(petId, updates);
    }
  },

  // 删除宠物
  async deletePet(petId) {
    try {
      await this.apiRequest(`/pets/${petId}`, { method: 'DELETE' });
      return true;
    } catch (error) {
      return this.localDeletePet(petId);
    }
  },

  // 献花
  async giveFlower(petId) {
    try {
      const data = await this.apiRequest(`/pets/${petId}/flower`, { method: 'POST' });
      return data.flowers;
    } catch (error) {
      return this.localGiveFlower(petId);
    }
  },

  // 点烛
  async lightCandle(petId) {
    try {
      const data = await this.apiRequest(`/pets/${petId}/candle`, { method: 'POST' });
      return data.candles;
    } catch (error) {
      return this.localLightCandle(petId);
    }
  },

  // ========== 评论相关 ==========

  // 添加评论
  async addComment(petId, userId, content) {
    try {
      const data = await this.apiRequest('/comments', {
        method: 'POST',
        body: JSON.stringify({ petId, content })
      });
      return data.comment;
    } catch (error) {
      return this.localAddComment(petId, userId, content);
    }
  },

  // 获取评论
  async getComments(petId) {
    try {
      const data = await this.apiRequest(`/comments/${petId}`);
      return data.comments;
    } catch (error) {
      return this.localGetComments(petId);
    }
  },

  // 删除评论
  async deleteComment(commentId) {
    try {
      const data = await this.apiRequest(`/comments/${commentId}`, { method: 'DELETE' });
      return data;
    } catch (error) {
      throw error;
    }
  },

  // ========== 时间线相关 ==========

  // 获取时间线事件
  async getTimelineEvents(petId) {
    try {
      const data = await this.apiRequest(`/pets/${petId}/timeline`);
      return data.events;
    } catch (error) {
      return this.localGetTimelineEvents(petId);
    }
  },

  // 添加时间线事件
  async addTimelineEvent(petId, eventData) {
    try {
      const data = await this.apiRequest(`/pets/${petId}/timeline`, {
        method: 'POST',
        body: JSON.stringify(eventData)
      });
      return data.event;
    } catch (error) {
      return this.localAddTimelineEvent(petId, eventData);
    }
  },

  // 更新时间线事件
  async updateTimelineEvent(petId, eventId, updates) {
    try {
      const data = await this.apiRequest(`/pets/${petId}/timeline/${eventId}`, {
        method: 'PUT',
        body: JSON.stringify(updates)
      });
      return data.event;
    } catch (error) {
      return this.localUpdateTimelineEvent(petId, eventId, updates);
    }
  },

  // 删除时间线事件
  async deleteTimelineEvent(petId, eventId) {
    try {
      await this.apiRequest(`/pets/${petId}/timeline/${eventId}`, { method: 'DELETE' });
      return true;
    } catch (error) {
      return this.localDeleteTimelineEvent(petId, eventId);
    }
  },

  // ========== 浏览足迹相关 ==========

  // 添加浏览足迹
  async addFootprint(petId, interactionType = 'view') {
    try {
      const data = await this.apiRequest('/footprints', {
        method: 'POST',
        body: JSON.stringify({ petId, interactionType })
      });
      return data.footprint;
    } catch (error) {
      // 降级到 localStorage
      return this.localAddFootprint(petId, interactionType);
    }
  },

  // 获取用户浏览足迹
  async getFootprints(page = 1, limit = 20) {
    try {
      const data = await this.apiRequest(`/footprints?page=${page}&limit=${limit}`);
      return data;
    } catch (error) {
      // 降级到 localStorage
      return this.localGetFootprints();
    }
  },

  // 更新足迹互动状态
  async updateFootprintInteraction(petId, interactionType) {
    try {
      const data = await this.apiRequest(`/footprints/${petId}/interaction`, {
        method: 'PUT',
        body: JSON.stringify({ interactionType })
      });
      return data.footprint;
    } catch (error) {
      // 降级到 localStorage
      return this.localUpdateFootprintInteraction(petId, interactionType);
    }
  },

  // 删除浏览足迹
  async deleteFootprint(petId) {
    try {
      await this.apiRequest(`/footprints/${petId}`, { method: 'DELETE' });
      return true;
    } catch (error) {
      // 降级到 localStorage
      return this.localDeleteFootprint(petId);
    }
  },

  // ========== 彩虹桥信件相关 ==========

  // 获取宠物信件列表
  async getLetters(petId) {
    try {
      const data = await this.apiRequest(`/pets/${petId}/letters`);
      return data.letters || [];
    } catch (error) {
      return this.localGetLetters(petId);
    }
  },

  // 添加信件
  async addLetter(petId, letterData) {
    try {
      const data = await this.apiRequest('/letters', {
        method: 'POST',
        body: JSON.stringify({ petId, ...letterData })
      });
      return data.letter;
    } catch (error) {
      return this.localAddLetter(petId, letterData);
    }
  },

  // 获取宠物信件
  async getLetters(petId, page = 1, limit = 20) {
    try {
      const data = await this.apiRequest(`/pets/${petId}/letters?page=${page}&limit=${limit}`);
      return data;
    } catch (error) {
      return { letters: this.localGetLetters(petId), pagination: { total: 0 } };
    }
  },

  // 获取用户发送的信件
  async getMyLetters(page = 1, limit = 20) {
    try {
      const data = await this.apiRequest(`/users/me/letters?page=${page}&limit=${limit}`);
      return data;
    } catch (error) {
      return { letters: [], pagination: { total: 0 } };
    }
  },

  // 删除信件
  async deleteLetter(letterId) {
    try {
      await this.apiRequest(`/letters/${letterId}`, { method: 'DELETE' });
      return true;
    } catch (error) {
      return false;
    }
  },

  // localStorage 模式信件操作
  localGetLetters(petId) {
    const letters = JSON.parse(localStorage.getItem('bn_letters') || '[]');
    return letters.filter(l => l.petId === petId).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  localAddLetter(petId, letterData) {
    const letters = JSON.parse(localStorage.getItem('bn_letters') || '[]');
    const newLetter = {
      id: this.generateId(),
      petId,
      ...letterData,
      createdAt: new Date().toISOString()
    };
    letters.push(newLetter);
    localStorage.setItem('bn_letters', JSON.stringify(letters));
    return newLetter;
  },

  localDeleteLetter(letterId) {
    let letters = JSON.parse(localStorage.getItem('bn_letters') || '[]');
    letters = letters.filter(l => l.id !== letterId);
    localStorage.setItem('bn_letters', JSON.stringify(letters));
    return true;
  },

  // ========== 关注相关 ==========

  // 获取当前用户的关注列表
  async getFollowing(filter = 'all') {
    try {
      const typeMap = { all: 'all', dog: 'pet', cat: 'pet', user: 'user' };
      const type = typeMap[filter] || 'all';
      const data = await this.apiRequest(`/users/me/following?type=${type}`);
      return data;
    } catch (error) {
      console.error('获取关注列表失败:', error);
      return { success: false, following: [], counts: { total: 0, dogs: 0, cats: 0, users: 0 } };
    }
  },

  // 关注用户或宠物
  async follow(targetType, targetId) {
    try {
      const data = await this.apiRequest('/users/me/following', {
        method: 'POST',
        body: JSON.stringify({ targetType, targetId })
      });
      return data;
    } catch (error) {
      console.error('关注失败:', error);
      throw error;
    }
  },

  // 取消关注
  async unfollow(followingId) {
    try {
      const data = await this.apiRequest(`/users/me/following/${followingId}`, {
        method: 'DELETE'
      });
      return data;
    } catch (error) {
      console.error('取消关注失败:', error);
      throw error;
    }
  },

  // 检查是否已关注
  async checkFollowing(targetType, targetId) {
    try {
      const data = await this.apiRequest(`/users/me/following/check?targetType=${targetType}&targetId=${targetId}`);
      return data;
    } catch (error) {
      return { success: true, isFollowing: false, followingId: null };
    }
  },

  // ========== 智能推荐相关 ==========

  // 获取推荐宠物
  async getRecommendedPets(limit = 6) {
    try {
      const data = await this.apiRequest(`/pets/recommended?limit=${limit}`);
      return data;
    } catch (error) {
      // 降级到随机推荐
      return this.localGetRecommendedPets(limit);
    }
  },

  // 本地降级：随机推荐
  localGetRecommendedPets(limit = 6) {
    const pets = this.getPets().filter(p => p.isPublic);
    const shuffled = [...pets].sort(() => 0.5 - Math.random());
    return {
      success: true,
      pets: shuffled.slice(0, limit).map(p => ({
        ...p,
        story: p.story?.substring(0, 100) + (p.story?.length > 100 ? '...' : '') || ''
      })),
      basedOn: { typePreferences: [], breedPreferences: [] }
    };
  },

  // ========== 提醒相关 ==========

  // 获取提醒列表
  async getReminders(filters = {}) {
    try {
      const params = new URLSearchParams(filters);
      const data = await this.apiRequest(`/reminders?${params}`);
      return data;
    } catch (error) {
      // localStorage模式返回空数据
      return { reminders: [], unreadCount: 0 };
    }
  },

  // 标记提醒为已读
  async markReminderRead(reminderId) {
    try {
      const data = await this.apiRequest(`/reminders/${reminderId}/read`, { method: 'PUT' });
      return data.reminder;
    } catch (error) {
      return null;
    }
  },

  // 标记所有提醒为已读
  async markAllRemindersRead() {
    try {
      await this.apiRequest('/reminders/read-all', { method: 'PUT' });
      return true;
    } catch (error) {
      return false;
    }
  },

  // ========== 统计相关 ==========

  // 获取统计数据
  async getStats() {
    try {
      const data = await this.apiRequest('/stats');
      return data.stats;
    } catch (error) {
      return this.localGetStats();
    }
  },

  // ========== 互动功能相关 ==========

  /**
   * 添加互动记录
   * @param {string} petId - 宠物ID
   * @param {Object} interactionData - 互动数据
   * @param {string} interactionData.type - 类型: flower|candle|prayer|eulogy|song
   * @param {string} interactionData.content - 内容（祈福/悼词/献歌时必填）
   * @param {string} interactionData.emotionTag - 情感标签: miss|bless|gratitude|love|peace
   * @param {boolean} interactionData.isAnonymous - 是否匿名
   */
  async addInteraction(petId, interactionData) {
    try {
      const data = await this.apiRequest(`/pets/${petId}/interactions`, {
        method: 'POST',
        body: JSON.stringify(interactionData)
      });
      return data;
    } catch (error) {
      console.error('添加互动失败:', error);
      throw error;
    }
  },

  /**
   * 获取宠物互动记录
   * @param {string} petId - 宠物ID
   * @param {Object} filters - 筛选条件
   * @param {string} filters.type - 互动类型筛选
   * @param {number} filters.page - 页码
   * @param {number} filters.limit - 每页数量
   */
  async getInteractions(petId, filters = {}) {
    try {
      const params = new URLSearchParams(filters);
      const data = await this.apiRequest(`/pets/${petId}/interactions?${params}`);
      return data;
    } catch (error) {
      console.error('获取互动记录失败:', error);
      return { interactions: [], pagination: { total: 0 } };
    }
  },

  /**
   * 获取互动统计数据
   * @param {string} petId - 宠物ID
   */
  async getInteractionStats(petId) {
    try {
      const data = await this.apiRequest(`/pets/${petId}/interactions/stats`);
      return data;
    } catch (error) {
      console.error('获取互动统计失败:', error);
      return {
        success: true,
        stats: { flower: 0, candle: 0, prayer: 0, eulogy: 0, song: 0 },
        total: 0,
        recentUsers: [],
        emotionStats: { miss: 0, bless: 0, gratitude: 0, love: 0, peace: 0 }
      };
    }
  },

  /**
   * 获取互动时间线（按日期分组）
   * @param {string} petId - 宠物ID
   * @param {number} limit - 返回记录数量
   */
  async getInteractionTimeline(petId, limit = 30) {
    try {
      const data = await this.apiRequest(`/pets/${petId}/interactions/timeline?limit=${limit}`);
      return data;
    } catch (error) {
      console.error('获取互动时间线失败:', error);
      return { timeline: [] };
    }
  },

  // ========== LocalStorage 兼容方法 ==========

  // 本地数据操作（作为降级方案）
  getUsers() {
    return JSON.parse(localStorage.getItem('bn_users') || '[]');
  },

  getPets() {
    return JSON.parse(localStorage.getItem('bn_pets') || '[]');
  },

  getComments() {
    return JSON.parse(localStorage.getItem('bn_comments') || '[]');
  },

  saveUsers(users) {
    localStorage.setItem('bn_users', JSON.stringify(users));
  },

  savePets(pets) {
    localStorage.setItem('bn_pets', JSON.stringify(pets));
  },

  saveComments(comments) {
    localStorage.setItem('bn_comments', JSON.stringify(comments));
  },

  generateId() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  },

  async hashPassword(password) {
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
      const char = password.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString(16);
  },

  async localRegister(username, email, password, avatar = null) {
    const users = this.getUsers();

    if (users.find(u => u.email === email)) {
      throw new Error('该邮箱已被注册');
    }

    if (users.find(u => u.username === username)) {
      throw new Error('该用户名已被使用');
    }

    const hashedPassword = await this.hashPassword(password);
    const newUser = {
      id: this.generateId(),
      username,
      email,
      password: hashedPassword,
      avatar: avatar, // 支持默认头像
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    this.saveUsers(users);

    localStorage.setItem(this.config.userKey, JSON.stringify({
      id: newUser.id,
      username: newUser.username,
      email: newUser.email
    }));

    return {
      id: newUser.id,
      username: newUser.username,
      email: newUser.email
    };
  },

  async localLogin(email, password) {
    const users = this.getUsers();
    const user = users.find(u => u.email === email);

    if (!user) {
      throw new Error('邮箱或密码错误');
    }

    const hashedPassword = await this.hashPassword(password);
    if (user.password !== hashedPassword) {
      throw new Error('邮箱或密码错误');
    }

    localStorage.setItem(this.config.userKey, JSON.stringify({
      id: user.id,
      username: user.username,
      email: user.email,
      avatar: user.avatar
    }));

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      avatar: user.avatar
    };
  },

  localGetPublicPets() {
    const pets = this.getPets();
    const users = this.getUsers();

    return pets
      .filter(p => p.isPublic)
      .map(p => {
        const owner = users.find(u => u.id === p.ownerId);
        return {
          ...p,
          ownerName: owner ? owner.username : '匿名用户',
          ownerAvatar: owner ? owner.avatar : null
        };
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  localGetUserPets(userId) {
    const pets = this.getPets();
    return pets.filter(p => p.ownerId === userId);
  },

  localGetPet(petId) {
    const pets = this.getPets();
    const pet = pets.find(p => p.id === petId);

    if (!pet) return null;

    const users = this.getUsers();
    const owner = users.find(u => u.id === pet.ownerId);

    const comments = this.getComments()
      .filter(c => c.petId === petId)
      .map(c => {
        const commenter = users.find(u => u.id === c.userId);
        return {
          ...c,
          username: commenter ? commenter.username : '匿名用户',
          avatar: commenter ? commenter.avatar : null
        };
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return {
      ...pet,
      ownerName: owner ? owner.username : '匿名用户',
      ownerAvatar: owner ? owner.avatar : null,
      comments
    };
  },

  localCreatePet(petData) {
    const pets = this.getPets();

    const newPet = {
      id: this.generateId(),
      ...petData,
      flowers: 0,
      candles: 0,
      createdAt: new Date().toISOString()
    };

    pets.push(newPet);
    this.savePets(pets);

    return newPet;
  },

  localUpdatePet(petId, updates) {
    const pets = this.getPets();
    const index = pets.findIndex(p => p.id === petId);

    if (index === -1) throw new Error('宠物不存在');

    pets[index] = { ...pets[index], ...updates, updatedAt: new Date().toISOString() };
    this.savePets(pets);

    return pets[index];
  },

  localDeletePet(petId) {
    let pets = this.getPets();
    pets = pets.filter(p => p.id !== petId);
    this.savePets(pets);

    let comments = this.getComments();
    comments = comments.filter(c => c.petId !== petId);
    this.saveComments(comments);

    return true;
  },

  localGiveFlower(petId) {
    const pet = this.localGetPet(petId);
    if (!pet) throw new Error('宠物不存在');

    const updatedPet = this.localUpdatePet(petId, {
      flowers: (pet.flowers || 0) + 1
    });

    return updatedPet.flowers;
  },

  localLightCandle(petId) {
    const pet = this.localGetPet(petId);
    if (!pet) throw new Error('宠物不存在');

    const updatedPet = this.localUpdatePet(petId, {
      candles: (pet.candles || 0) + 1
    });

    return updatedPet.candles;
  },

  localAddComment(petId, userId, content) {
    const comments = this.getComments();

    const newComment = {
      id: this.generateId(),
      petId,
      userId,
      content,
      createdAt: new Date().toISOString()
    };

    comments.push(newComment);
    this.saveComments(comments);

    const users = this.getUsers();
    const commenter = users.find(u => u.id === userId);

    return {
      ...newComment,
      username: commenter ? commenter.username : '匿名用户',
      avatar: commenter ? commenter.avatar : null
    };
  },

  localGetComments(petId) {
    const comments = this.getComments();
    const users = this.getUsers();

    return comments
      .filter(c => c.petId === petId)
      .map(c => {
        const commenter = users.find(u => u.id === c.userId);
        return {
          ...c,
          username: commenter ? commenter.username : '匿名用户',
          avatar: commenter ? commenter.avatar : null
        };
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  localGetStats() {
    const pets = this.getPets();
    const users = this.getUsers();

    return {
      petCount: pets.length,
      userCount: users.length,
      tributeCount: pets.reduce((sum, p) => sum + (p.flowers || 0) + (p.candles || 0), 0)
    };
  },

  localGetTimelineEvents(petId) {
    const pets = this.getPets();
    const pet = pets.find(p => p.id === petId);
    if (!pet || !pet.timelineEvents) return [];
    return pet.timelineEvents.sort((a, b) => new Date(a.date) - new Date(b.date));
  },

  localAddTimelineEvent(petId, eventData) {
    const pets = this.getPets();
    const petIndex = pets.findIndex(p => p.id === petId);

    if (petIndex === -1) throw new Error('宠物不存在');

    const newEvent = {
      id: this.generateId(),
      date: eventData.date,
      title: eventData.title,
      description: eventData.description || '',
      photos: eventData.photos || [],
      eventType: eventData.eventType || 'daily',
      createdAt: new Date().toISOString()
    };

    if (!pets[petIndex].timelineEvents) {
      pets[petIndex].timelineEvents = [];
    }

    pets[petIndex].timelineEvents.push(newEvent);
    this.savePets(pets);

    return newEvent;
  },

  localUpdateTimelineEvent(petId, eventId, updates) {
    const pets = this.getPets();
    const petIndex = pets.findIndex(p => p.id === petId);

    if (petIndex === -1) throw new Error('宠物不存在');
    if (!pets[petIndex].timelineEvents) throw new Error('事件不存在');

    const eventIndex = pets[petIndex].timelineEvents.findIndex(e => e.id === eventId);
    if (eventIndex === -1) throw new Error('事件不存在');

    pets[petIndex].timelineEvents[eventIndex] = {
      ...pets[petIndex].timelineEvents[eventIndex],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    this.savePets(pets);
    return pets[petIndex].timelineEvents[eventIndex];
  },

  localDeleteTimelineEvent(petId, eventId) {
    const pets = this.getPets();
    const petIndex = pets.findIndex(p => p.id === petId);

    if (petIndex === -1) throw new Error('宠物不存在');
    if (!pets[petIndex].timelineEvents) return false;

    pets[petIndex].timelineEvents = pets[petIndex].timelineEvents.filter(e => e.id !== eventId);
    this.savePets(pets);

    return true;
  },

  // 添加示例数据
  addSampleData() {
    const pets = this.getPets();
    if (pets.length > 0) return;

    const samplePets = [
      {
        id: this.generateId(),
        ownerId: 'sample-user-1',
        name: '毛毛',
        type: '狗狗',
        breed: '金毛寻回犬',
        birthday: '2015-03-15',
        passedDate: '2023-08-20',
        personality: '温顺粘人，特别喜欢和人拥抱',
        story: '毛毛是我们家的小太阳，每天早上都会叫我起床。它最喜欢在公园里追蝴蝶，每次看到我回家都会摇着尾巴迎接。虽然它已经离开了，但那些美好的回忆永远留在我们心中。',
        isPublic: true,
        photos: ['https://images.unsplash.com/photo-1552053831-71594a27632d?w=400&h=300&fit=crop'],
        flowers: 12,
        candles: 8,
        createdAt: new Date(Date.now() - 86400000 * 7).toISOString()
      },
      {
        id: this.generateId(),
        ownerId: 'sample-user-2',
        name: '橘子',
        type: '猫咪',
        breed: '橘猫',
        birthday: '2018-06-01',
        passedDate: '2024-01-15',
        personality: '傲娇但可爱，喜欢晒太阳',
        story: '橘子是一只特别有个性的猫咪。它总是装作不在乎我们，但每次我难过的时候，它都会悄悄跳到我腿上陪伴我。谢谢你，橘子，陪我度过了那么多时光。',
        isPublic: true,
        photos: ['https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=400&h=300&fit=crop'],
        flowers: 25,
        candles: 15,
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString()
      },
      {
        id: this.generateId(),
        ownerId: 'sample-user-3',
        name: '小白',
        type: '兔子',
        breed: '垂耳兔',
        birthday: '2020-01-10',
        passedDate: '2023-12-25',
        personality: '活泼好动，喜欢吃胡萝卜',
        story: '小白是我养的第一只兔子，它的耳朵软软的好可爱。虽然相处的时间不长，但它给我带来了很多快乐。希望你在兔星有吃不完的胡萝卜。',
        isPublic: true,
        photos: ['https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?w=400&h=300&fit=crop'],
        flowers: 8,
        candles: 5,
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
      }
    ];

    const sampleComments = [
      {
        id: this.generateId(),
        petId: samplePets[0].id,
        userId: 'visitor-1',
        content: '毛毛看起来很温暖，愿它在天堂快乐',
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString()
      },
      {
        id: this.generateId(),
        petId: samplePets[0].id,
        userId: 'visitor-2',
        content: '看着照片都能感受到它的温柔，节哀',
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString()
      },
      {
        id: this.generateId(),
        petId: samplePets[1].id,
        userId: 'visitor-3',
        content: '橘猫都是小天使，祝福橘子',
        createdAt: new Date(Date.now() - 86400000 * 1).toISOString()
      }
    ];

    samplePets.forEach(pet => {
      pet.ownerName = '爱心用户';
    });

    this.savePets(samplePets);
    this.saveComments(sampleComments);
  }
};

// 初始化
DataService.init();
