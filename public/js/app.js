/**
 * 彼念宠物纪念平台 - 前端通用脚本
 */

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
  updateNav();
});

// 处理"我的纪念"按钮
async function handleMyMemorial(e) {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user) {
    e.preventDefault();
    // 如果页面有 showLoginGuide 则使用它，否则跳转到登录页
    if (typeof showLoginGuide === 'function') {
      showLoginGuide();
    } else {
      location.href = 'login.html';
    }
    return false;
  }

  // 检查用户是否有已创建的纪念
  try {
    const pets = await DataService.getUserPets(user.id);
    if (pets && pets.length > 0) {
      // 已有纪念，跳转到第一个宠物的纪念页
      e.preventDefault();
      location.href = `pet-profile.html?id=${pets[0]._id}`;
      return false;
    }
  } catch (error) {
    console.error('检查用户纪念失败:', error);
  }

  // 没有纪念或出错，允许跳转到创建页面
  return true;
}

// 验证Session - 通过API验证Token有效性
async function validateSession() {
  const token = localStorage.getItem('bn_token');
  if (!token) return null;

  try {
    const user = await DataService.getCurrentUser();
    return user;
  } catch (error) {
    // Token无效，清除登录状态
    DataService.logout();
    return null;
  }
}

// 更新导航栏用户状态
async function updateNav() {
  const user = await validateSession();
  const userNavItem = document.getElementById('userNavItem');

  if (userNavItem) {
    if (user) {
      // 获取未读提醒数
      const unreadCount = typeof ReminderService !== 'undefined'
        ? ReminderService.getUnreadCount(user.id)
        : 0;

      const badge = unreadCount > 0
        ? `<span style="background:var(--color-accent);color:white;font-size:0.65rem;padding:1px 5px;border-radius:10px;margin-left:2px;">${unreadCount}</span>`
        : '';

      // 获取用户头像（支持默认头像）
      const avatarHtml = user.avatar
        ? `<img src="${user.avatar}" alt="${user.username}" class="nav-avatar">`
        : `<span class="nav-avatar-default">👤</span>`;

      userNavItem.innerHTML = `
        <div class="user-menu" style="display:flex;gap:var(--spacing-md);align-items:center;">
          <a href="notifications.html" style="color:var(--color-text-light);position:relative;" title="消息中心">
            🔔${badge}
          </a>
          <a href="profile.html" class="nav-user-link" title="${user.username}">
            ${avatarHtml}
            <span class="nav-username">${user.username}</span>
          </a>
          <a href="#" onclick="logout(); return false;" style="color:var(--color-text-light);font-size:0.85rem;">
            退出
          </a>
        </div>
      `;

      // 初始化提醒服务
      if (typeof ReminderService !== 'undefined') {
        await ReminderService.initUserReminders(user.id);
      }
    } else {
      userNavItem.innerHTML = '<a href="login.html">登录</a>';
    }
  }
}

// 退出登录
function logout() {
  DataService.logout();
  showToast('已退出登录', 'success');
  setTimeout(() => {
    location.href = 'index.html';
  }, 1000);
}

// Toast 提示
function showToast(message, type = 'info') {
  // 移除已有的 toast
  const existingToast = document.querySelector('.toast');
  if (existingToast) {
    existingToast.remove();
  }

  // 创建新的 toast
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  // 触发动画
  requestAnimationFrame(() => {
    toast.classList.add('show');
  });

  // 自动隐藏
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// 检查用户是否登录
async function checkLogin() {
  const user = await validateSession();
  if (!user) {
    showToast('请先登录', 'error');
    setTimeout(() => location.href = 'login.html', 1500);
    return null;
  }
  return user;
}

// 格式化日期
function formatDate(dateStr) {
  if (!dateStr) return '未知';
  const date = new Date(dateStr);
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

// 格式化相对时间
function timeAgo(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now - date;

  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`;
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`;

  return formatDate(dateStr);
}

// 防抖函数
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// 节流函数
function throttle(func, limit) {
  let inThrottle;
  return function(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

// 图片懒加载
function initLazyLoad() {
  const images = document.querySelectorAll('img[loading="lazy"]');

  if ('IntersectionObserver' in window) {
    const imageObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.src = img.dataset.src || img.src;
          img.classList.remove('lazy');
          imageObserver.unobserve(img);
        }
      });
    });

    images.forEach(img => imageObserver.observe(img));
  }
}

// 平滑滚动到元素
function scrollToElement(selector) {
  const element = document.querySelector(selector);
  if (element) {
    element.scrollIntoView({ behavior: 'smooth' });
  }
}

// 确认对话框
function confirmDialog(message) {
  return new Promise((resolve) => {
    const result = window.confirm(message);
    resolve(result);
  });
}

// API 请求封装
async function apiRequest(url, options = {}) {
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  const mergedOptions = {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...options.headers,
    },
  };

  try {
    const response = await fetch(url, mergedOptions);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || '请求失败');
    }

    return data;
  } catch (error) {
    console.error('API请求错误:', error);
    throw error;
  }
}

// 获取当前页面名称
function getCurrentPage() {
  const path = window.location.pathname;
  const page = path.split('/').pop() || 'index.html';
  return page;
}

// 高亮当前导航项
function highlightCurrentNav() {
  const currentPage = getCurrentPage();
  const navLinks = document.querySelectorAll('.nav-menu a');

  navLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPage) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
}

// 页面加载动画
function addPageLoadAnimation() {
  document.body.style.opacity = '0';
  document.body.style.transition = 'opacity 0.3s ease';

  window.addEventListener('load', () => {
    document.body.style.opacity = '1';
  });
}

// 触摸设备检测
function isTouchDevice() {
  return window.matchMedia('(pointer: coarse)').matches;
}

// 添加触摸设备样式
function addTouchStyles() {
  if (isTouchDevice()) {
    document.body.classList.add('touch-device');
  }
}

// ========================================
// 触摸涟漪效果 (P0)
// ========================================

function createRipple(event, target) {
  if (!target) target = event.currentTarget;
  
  // 如果元素已经有 overflow:hidden 的 ripple-container 类，或者本身是可点击的
  const isContainer = target.classList.contains('ripple-container');
  
  // 获取元素尺寸
  const rect = target.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  
  // 计算点击位置相对于元素的偏移
  let x, y;
  if (event.clientX && event.clientY) {
    x = event.clientX - rect.left - size / 2;
    y = event.clientY - rect.top - size / 2;
  } else {
    // 键盘触发或无坐标事件，居中
    x = rect.width / 2 - size / 2;
    y = rect.height / 2 - size / 2;
  }

  // 创建涟漪元素
  const ripple = document.createElement('span');
  ripple.className = 'ripple';
  ripple.style.cssText = `
    width: ${size}px;
    height: ${size}px;
    left: ${x}px;
    top: ${y}px;
  `;

  // 清除旧涟漪
  const oldRipple = target.querySelector('.ripple');
  if (oldRipple) oldRipple.remove();

  // 确保容器可截断溢出
  if (!isContainer) {
    target.style.position = 'relative';
    target.style.overflow = 'hidden';
  }

  target.appendChild(ripple);

  // 动画结束后自动移除
  ripple.addEventListener('animationend', () => {
    ripple.remove();
  });
}

// 全局绑定涟漪效果（事件委托）
document.addEventListener('click', (e) => {
  // 查找可点击元素
  const target = e.target.closest(
    'button, a, .btn, .feature-card, .pet-card, .action-btn, .ripple-container, [role="button"]'
  );
  
  if (target && !target.disabled && !target.classList.contains('ripple')) {
    createRipple(e, target);
  }
});

// ========================================
// 献花/点烛交互处理
// ========================================

// 防抖标记：记录每个宠物每种互动上次触发时间
const interactionCooldown = {};

/**
 * 献花交互
 * @param {string} petId
 * @param {string} petName
 * @param {HTMLElement} buttonEl 点击的按钮元素（用于定位粒子）
 */
async function handleGiveFlower(petId, petName, buttonEl) {
  // 检查登录
  const user = await validateSession();
  if (!user) {
    showToast('请先登录后再献花', 'error');
    return;
  }

  // 防抖：800ms 内不可重复
  const key = `flower_${petId}`;
  const now = Date.now();
  if (interactionCooldown[key] && now - interactionCooldown[key] < 800) {
    return;
  }
  interactionCooldown[key] = now;

  // 找到鲜花数量显示元素
  const countEl = buttonEl.querySelector('.tribute-count');
  const petCard = buttonEl.closest('.pet-card');

  // 涟漪效果（已有 ripple-container 类，全局事件委托会处理）
  // 花瓣粒子（仅桌面端）
  if (!isTouchDevice()) {
    createPetalParticles(buttonEl);
  }

  // 乐观更新数字
  if (countEl) {
    const oldVal = parseInt(countEl.textContent) || 0;
    countEl.textContent = oldVal + 1;
    countEl.classList.remove('count-pop');
    void countEl.offsetWidth; // 强制重绘
    countEl.classList.add('count-pop');
  }

  // 按钮缩放反馈
  buttonEl.classList.add('btn-bounce');
  setTimeout(() => buttonEl.classList.remove('btn-bounce'), 400);

  try {
    const newCount = await DataService.giveFlower(petId);
    showToast(`已为 ${petName} 献上一朵花 🌸`, 'success');
  } catch (error) {
    console.error('献花失败:', error);
    // 回滚数字
    if (countEl) {
      const val = parseInt(countEl.textContent) || 1;
      countEl.textContent = Math.max(0, val - 1);
    }
    showToast('献花失败，请重试', 'error');
  }
}

/**
 * 点烛交互
 * @param {string} petId
 * @param {string} petName
 * @param {HTMLElement} buttonEl
 */
async function handleGiveCandle(petId, petName, buttonEl) {
  const user = await validateSession();
  if (!user) {
    showToast('请先登录后再点烛', 'error');
    return;
  }

  const key = `candle_${petId}`;
  const now = Date.now();
  if (interactionCooldown[key] && now - interactionCooldown[key] < 800) {
    return;
  }
  interactionCooldown[key] = now;

  const countEl = buttonEl.querySelector('.tribute-count');

  if (countEl) {
    const oldVal = parseInt(countEl.textContent) || 0;
    countEl.textContent = oldVal + 1;
    countEl.classList.remove('count-pop');
    void countEl.offsetWidth;
    countEl.classList.add('count-pop');
  }

  buttonEl.classList.add('btn-bounce');
  setTimeout(() => buttonEl.classList.remove('btn-bounce'), 400);

  try {
    const newCount = await DataService.lightCandle(petId);
    showToast(`已为 ${petName} 点燃一支蜡烛 🕯️`, 'success');
  } catch (error) {
    console.error('点烛失败:', error);
    if (countEl) {
      const val = parseInt(countEl.textContent) || 1;
      countEl.textContent = Math.max(0, val - 1);
    }
    showToast('点烛失败，请重试', 'error');
  }
}

/**
 * 创建花瓣粒子特效
 * @param {HTMLElement} anchor 锚点元素
 */
function createPetalParticles(anchor) {
  const rect = anchor.getBoundingClientRect();
  const petalCount = 5;
  const colors = ['#f5c6d0', '#e8b4bc', '#d4a0a8', '#f0d4d8', '#eac4c8'];

  for (let i = 0; i < petalCount; i++) {
    const petal = document.createElement('div');
    petal.className = 'petal-particle';

    // 随机水平偏移
    const tx = (Math.random() - 0.5) * 80;
    const delay = i * 80;
    const size = 6 + Math.random() * 6;

    petal.style.cssText = `
      position: fixed;
      left: ${rect.left + rect.width / 2}px;
      top: ${rect.top}px;
      width: ${size}px;
      height: ${size}px;
      background: ${colors[i % colors.length]};
      border-radius: 50% 0 50% 50%;
      pointer-events: none;
      z-index: 9999;
      --tx: ${tx}px;
      animation-delay: ${delay}ms;
    `;

    document.body.appendChild(petal);

    // 动画结束后移除
    setTimeout(() => petal.remove(), 1200 + delay);
  }
}

// ========================================
// SVG 图标系统 - 核心图标定义 (P0)
// ========================================

const SVG_ICONS = {
  // Logo / 爪印
  paw: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="none" class="icon">
    <path d="M12 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm12 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-6-6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-3 12c-2.2 0-4 1.8-4 4 0 1.7 1 3.2 2.5 3.9-.4.8-.6 1.7-.6 2.6 0 .8.2 1.6.5 2.3.5-.8 1.2-1.4 2-1.8.8.4 1.5 1 2 1.8.3-.7.5-1.5.5-2.3 0-.9-.2-1.8-.6-2.6 1.5-.7 2.5-2.2 2.5-3.9 0-2.2-1.8-4-4-4z"/>
  </svg>`,

  // 献花
  flower: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="icon">
    <circle cx="12" cy="12" r="3"/>
    <path d="M12 2a3 3 0 0 0 0 6 3 3 0 0 0 0-6z"/>
    <path d="M12 16a3 3 0 0 0 0 6 3 3 0 0 0 0-6z"/>
    <path d="M2 12a3 3 0 0 0 6 0 3 3 0 0 0-6 0z"/>
    <path d="M16 12a3 3 0 0 0 6 0 3 3 0 0 0-6 0z"/>
    <path d="M4.93 4.93a3 3 0 0 0 4.24 4.24 3 3 0 0 0-4.24-4.24z"/>
    <path d="M14.83 14.83a3 3 0 0 0 4.24 4.24 3 3 0 0 0-4.24-4.24z"/>
    <path d="M14.83 4.93a3 3 0 0 0 4.24-4.24 3 3 0 0 0-4.24 4.24z"/>
    <path d="M4.93 14.83a3 3 0 0 0 4.24-4.24 3 3 0 0 0-4.24 4.24z"/>
  </svg>`,

  // 点烛
  candle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="icon">
    <rect x="8" y="10" width="8" height="12" rx="1" fill="rgba(255,208,128,0.15)" stroke="currentColor"/>
    <path d="M12 10V6"/>
    <path d="M12 6c0-2 1.5-3 2-4" stroke-width="1.2"/>
    <path d="M12 6c0-2-1.5-3-2-4" stroke-width="1.2"/>
    <ellipse cx="12" cy="4" rx="1.5" ry="2" fill="#FFD080" stroke="none"/>
    <path d="M10 22h4" stroke-width="2"/>
  </svg>`,

  // 祈福 / 星光
  blessing: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="icon">
    <path d="M12 2v4"/>
    <path d="M12 18v4"/>
    <path d="M4.93 4.93l2.83 2.83"/>
    <path d="M16.24 16.24l2.83 2.83"/>
    <path d="M2 12h4"/>
    <path d="M18 12h4"/>
    <path d="M4.93 19.07l2.83-2.83"/>
    <path d="M16.24 7.76l2.83-2.83"/>
    <circle cx="12" cy="12" r="3" fill="rgba(255,245,224,0.3)"/>
  </svg>`,

  // 悼词 / 信封
  message: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="icon">
    <rect x="2" y="4" width="20" height="16" rx="2"/>
    <path d="M2 6l10 7 10-7"/>
  </svg>`,

  // 献歌 / 音符
  music: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="icon">
    <path d="M9 18V5l12-2v13"/>
    <circle cx="6" cy="18" r="3" fill="rgba(184,149,106,0.2)"/>
    <circle cx="18" cy="16" r="3" fill="rgba(184,149,106,0.2)"/>
  </svg>`,

  // 编辑 / 铅笔
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="icon">
    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
    <path d="M15 5l4 4"/>
  </svg>`,

  // 删除 / 垃圾桶
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="icon">
    <path d="M3 6h18"/>
    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
    <line x1="10" y1="11" x2="10" y2="17"/>
    <line x1="14" y1="11" x2="14" y2="17"/>
  </svg>`,

  // 分享
  share: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="icon">
    <circle cx="18" cy="5" r="3"/>
    <circle cx="6" cy="12" r="3"/>
    <circle cx="18" cy="19" r="3"/>
    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
  </svg>`,

  // 浏览 / 用户
  user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="icon">
    <circle cx="12" cy="8" r="4"/>
    <path d="M4 20c0-4 4-6 8-6s8 2 8 6"/>
  </svg>`,

  // 相册 / 照片
  photo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="icon">
    <rect x="3" y="3" width="18" height="18" rx="2"/>
    <circle cx="8.5" cy="8.5" r="1.5"/>
    <path d="M21 15l-5-5L5 21"/>
  </svg>`,

  // 搜索
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="icon">
    <circle cx="11" cy="11" r="7"/>
    <line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>`,

  // 关闭
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="icon">
    <line x1="18" y1="6" x2="6" y2="18"/>
    <line x1="6" y1="6" x2="18" y2="18"/>
  </svg>`,

  // 箭头
  arrow: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="icon">
    <line x1="5" y1="12" x2="19" y2="12"/>
    <polyline points="12 5 19 12 12 19"/>
  </svg>`,

  // 提醒
  reminder: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="icon">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
    <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
  </svg>`,

  // 星星
  star: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="icon">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="rgba(255,245,224,0.3)"/>
  </svg>`,
};

// 替换页面中的 emoji 图标为 SVG
function replaceEmojisWithSVG() {
  const emojiMap = {
    '🐾': 'paw',
    '🌸': 'flower',
    '🕯️': 'candle',
    '🕯': 'candle',
    '✨': 'blessing',
    '💌': 'message',
    '🎵': 'music',
    '✏️': 'edit',
    '🗑️': 'trash',
    '📤': 'share',
    '👤': 'user',
    '📸': 'photo',
    '🔍': 'search',
    '🔔': 'reminder',
    '⭐': 'star',
  };

  // 遍历所有文本节点
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    null,
    false
  );

  const nodesToReplace = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    for (const [emoji, iconName] of Object.entries(emojiMap)) {
      if (node.textContent.includes(emoji)) {
        nodesToReplace.push({ node, emoji, iconName });
        break;
      }
    }
  }

  nodesToReplace.forEach(({ node, emoji, iconName }) => {
    const text = node.textContent;
    const icon = SVG_ICONS[iconName];
    if (!icon) return;

    // 替换 emoji 为 span 包含的 SVG
    const regex = new RegExp(emoji, 'g');
    if (text.trim() === emoji) {
      // 整个节点就是 emoji
      const wrapper = document.createElement('span');
      wrapper.className = 'icon-wrapper';
      wrapper.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;width:1.5em;height:1.5em;';
      wrapper.innerHTML = icon;
      node.parentNode.replaceChild(wrapper, node);
    } else {
      // 部分匹配，保留文本
      node.textContent = text.replace(regex, '');
      const span = document.createElement('span');
      span.className = 'icon-wrapper';
      span.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;width:1.5em;height:1.5em;margin:0 0.1em;';
      span.innerHTML = icon;
      node.parentNode.insertBefore(span, node.nextSibling);
    }
  });
}

// 初始化
(function init() {
  highlightCurrentNav();
  addTouchStyles();

  // 非登录页面不需要淡出效果
  if (!document.querySelector('.auth-page')) {
    addPageLoadAnimation();
  }

  // 初始化涟漪效果（稍后执行，确保 DOM 加载完毕）
  if (document.readyState === 'complete') {
    replaceEmojisWithSVG();
  } else {
    window.addEventListener('load', replaceEmojisWithSVG);
  }
})();
