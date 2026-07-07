/**
 * 彼念 - 默认头像选择器
 * 提供8款温馨可爱的默认头像供用户选择
 * @version 1.0
 */

// 防止重复声明
if (typeof window.AvatarSelector !== 'undefined') {
  console.warn('[AvatarSelector] 已经存在，跳过重复定义');
} else {

// 使用 window.AvatarSelector 避免 const 重复声明问题
window.AvatarSelector = {
  // 8款默认头像配置
  avatars: [
    { id: 'default-a1-dog', name: '暖棕小狗', type: 'pet', emoji: '🐕' },
    { id: 'default-a2-cat', name: '橘色小猫', type: 'pet', emoji: '🐈' },
    { id: 'default-a3-chinchilla', name: '灰蓝龙猫', type: 'pet', emoji: '🐭' },
    { id: 'default-a4-rabbit', name: '花斑兔子', type: 'pet', emoji: '🐰' },
    { id: 'default-b1-paw', name: '爱心爪印', type: 'symbol', emoji: '🐾' },
    { id: 'default-b2-rainbow', name: '彩虹桥', type: 'symbol', emoji: '🌈' },
    { id: 'default-b3-flower', name: '暖阳花朵', type: 'symbol', emoji: '🌻' },
    { id: 'default-b4-star', name: '守护星星', type: 'symbol', emoji: '⭐' }
  ],

  // 当前选中的头像
  selectedAvatar: null,

  // 回调函数
  onSelect: null,

  /**
   * 初始化头像选择器
   * @param {Object} options - 配置选项
   * @param {string} options.containerId - 容器元素ID
   * @param {string} options.selectedAvatar - 当前选中的头像ID
   * @param {Function} options.onSelect - 选择回调函数
   */
  init(options = {}) {
    this.containerId = options.containerId || 'avatarSelector';
    this.selectedAvatar = options.selectedAvatar || 'default-b1-paw';
    this.onSelect = options.onSelect || (() => {});

    this.render();
    this.bindEvents();
  },

  /**
   * 渲染头像选择器
   */
  render() {
    const container = document.getElementById(this.containerId);
    if (!container) {
      console.warn(`[AvatarSelector] 容器元素 #${this.containerId} 不存在`);
      return;
    }

    container.innerHTML = `
      <div class="avatar-selector">
        <div class="avatar-selector__section">
          <h4 class="avatar-selector__title">宠物系列</h4>
          <div class="avatar-selector__grid">
            ${this.avatars.filter(a => a.type === 'pet').map(avatar => this.createAvatarItem(avatar)).join('')}
          </div>
        </div>
        <div class="avatar-selector__section">
          <h4 class="avatar-selector__title">符号系列</h4>
          <div class="avatar-selector__grid">
            ${this.avatars.filter(a => a.type === 'symbol').map(avatar => this.createAvatarItem(avatar)).join('')}
          </div>
        </div>
      </div>
    `;

    // 更新选中状态
    this.updateSelection();
  },

  /**
   * 创建单个头像元素
   */
  createAvatarItem(avatar) {
    const isSelected = this.selectedAvatar === avatar.id;
    return `
      <div class="avatar-option ${isSelected ? 'selected' : ''}"
           data-avatar-id="${avatar.id}"
           title="${avatar.name}">
        <img src="/images/avatars/${avatar.id}.svg"
             alt="${avatar.name}"
             loading="lazy">
        <span class="avatar-option__emoji">${avatar.emoji}</span>
      </div>
    `;
  },

  /**
   * 绑定事件
   */
  bindEvents() {
    const container = document.getElementById(this.containerId);
    if (!container) return;

    container.addEventListener('click', (e) => {
      const option = e.target.closest('.avatar-option');
      if (option) {
        const avatarId = option.dataset.avatarId;
        this.selectAvatar(avatarId);
      }
    });
  },

  /**
   * 选择头像
   */
  selectAvatar(avatarId) {
    this.selectedAvatar = avatarId;
    this.updateSelection();

    const avatar = this.avatars.find(a => a.id === avatarId);
    if (this.onSelect && avatar) {
      this.onSelect({
        id: avatar.id,
        name: avatar.name,
        path: `/images/avatars/${avatar.id}.svg`
      });
    }
  },

  /**
   * 更新选中状态显示
   */
  updateSelection() {
    const container = document.getElementById(this.containerId);
    if (!container) return;

    const options = container.querySelectorAll('.avatar-option');
    options.forEach(option => {
      const avatarId = option.dataset.avatarId;
      if (avatarId === this.selectedAvatar) {
        option.classList.add('selected');
      } else {
        option.classList.remove('selected');
      }
    });
  },

  /**
   * 获取当前选中的头像路径
   */
  getSelectedAvatarPath() {
    if (!this.selectedAvatar) return null;
    return `/images/avatars/${this.selectedAvatar}.svg`;
  },

  /**
   * 获取默认头像路径（用于新用户）
   */
  getDefaultAvatarPath() {
    return '/images/avatars/default-b1-paw.svg';
  },

  /**
   * 根据宠物类型推荐头像
   */
  getRecommendedAvatar(petType) {
    const mapping = {
      '狗狗': 'default-a1-dog',
      '猫咪': 'default-a2-cat',
      '兔子': 'default-a4-rabbit',
      '仓鼠': 'default-a3-chinchilla',
      '龙猫': 'default-a3-chinchilla',
      '其他': 'default-b1-paw'
    };
    return mapping[petType] || 'default-b1-paw';
  },

  /**
   * 渲染头像预览（用于显示当前头像）
   */
  renderAvatarPreview(containerId, avatarPath, size = 'medium') {
    const container = document.getElementById(containerId);
    if (!container) return;

    const sizeClass = `avatar-preview--${size}`;
    const path = avatarPath || this.getDefaultAvatarPath();

    container.innerHTML = `
      <div class="avatar-preview ${sizeClass}">
        <img src="${path}" alt="用户头像">
      </div>
    `;
  }
};

// 导出模块（用于 CommonJS 环境）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = window.AvatarSelector;
}

} // 结束重复声明检查

/**
 * 头像选择器弹窗控制
 * 用于个人主页头像设置弹窗
 */
if (typeof window.AvatarSelectorModal !== 'undefined') {
  console.warn('[AvatarSelectorModal] 已经存在，跳过重复定义');
} else {
  window.AvatarSelectorModal = {
    // 当前选中的头像
    selectedAvatar: null,

    // 初始化头像选择器
    init() {
      // 初始化 AvatarSelector
      if (typeof AvatarSelector !== 'undefined') {
        AvatarSelector.init({
          containerId: 'avatarSelector',
          selectedAvatar: this.selectedAvatar || 'default-b1-paw',
          onSelect: (avatar) => {
            this.selectedAvatar = avatar.id;
            // 更新预览图
            const previewImg = document.querySelector('#modalAvatarPreview img');
            if (previewImg) {
              previewImg.src = avatar.path;
            }
          }
        });
      }
    },

    // 打开弹窗
    open() {
      const modal = document.getElementById('avatarSelectorModal');
      if (modal) {
        // 获取当前用户头像作为默认选中
        const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
        if (currentUser.avatar) {
          // 从路径中提取头像ID
          const match = currentUser.avatar.match(/default-[^/]+\.svg/);
          if (match) {
            this.selectedAvatar = match[0].replace('.svg', '');
          }
        }

        // 初始化选择器
        this.init();

        // 更新预览图
        const previewImg = document.querySelector('#modalAvatarPreview img');
        if (previewImg && this.selectedAvatar) {
          previewImg.src = `/images/avatars/${this.selectedAvatar}.svg`;
        }

        // 显示弹窗
        modal.classList.add('show');
      }
    },

    // 关闭弹窗
    close() {
      const modal = document.getElementById('avatarSelectorModal');
      if (modal) {
        modal.classList.remove('show');
      }
    },

    // 确认选择
    async confirm() {
      if (!this.selectedAvatar) {
        showToast('请选择一个头像', 'error');
        return;
      }

      const avatarPath = `/images/avatars/${this.selectedAvatar}.svg`;

      try {
        // 获取当前用户
        const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
        if (!currentUser.id) {
          showToast('请先登录', 'error');
          return;
        }

        // 更新用户头像
        const users = DataService.getUsers();
        const userIndex = users.findIndex(u => u.id === currentUser.id);

        if (userIndex !== -1) {
          users[userIndex].avatar = avatarPath;
          DataService.saveUsers(users);

          // 更新 localStorage
          currentUser.avatar = avatarPath;
          localStorage.setItem('user', JSON.stringify(currentUser));

          // 更新页面显示 - 调用页面中的 updateAvatarPreview 函数
          if (typeof updateAvatarPreview === 'function') {
            updateAvatarPreview(avatarPath);
          } else {
            // 如果函数不存在，直接操作 DOM
            const avatarImage = document.getElementById('avatarImage');
            const avatarPlaceholder = document.getElementById('avatarPlaceholder');
            if (avatarImage) {
              avatarImage.src = avatarPath;
              avatarImage.style.display = 'block';
            }
            if (avatarPlaceholder) {
              avatarPlaceholder.style.display = 'none';
            }
          }

          // 同时更新顶部用户卡片头像
          const userAvatarEl = document.getElementById('userAvatar');
          if (userAvatarEl) {
            userAvatarEl.innerHTML = `<img src="${avatarPath}" alt="用户头像" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
          }

          showToast('头像更新成功', 'success');
        }

        this.close();
      } catch (error) {
        console.error('[AvatarSelectorModal] 更新头像失败:', error);
        showToast('更新失败，请重试', 'error');
      }
    }
  };
}
