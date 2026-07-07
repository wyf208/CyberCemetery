/**
 * 彼念 - SPA 路由系统
 * 实现无刷新页面切换，保持音乐播放不间断
 * @version 2.0 - 智能适配现有页面
 */

(function() {
  'use strict';

  // SPA Router 配置
  const SPARouter = {
    // 是否已初始化
    initialized: false,

    // 当前页面路径
    currentPath: window.location.pathname,

    // 缓存的页面内容
    cache: new Map(),

    // 已加载的脚本集合（防止重复加载）
    loadedScripts: new Set(),

    // 正在加载中的脚本
    loadingScripts: new Map(),

    // 正在导航中
    navigating: false,

    // 音乐播放器状态保存
    musicState: {
      wasPlaying: false,
      currentTime: 0,
      volume: 0.3
    },

    // 初始化
    init() {
      if (this.initialized) return;
      this.initialized = true;

      // 拦截所有链接点击
      document.addEventListener('click', (e) => this.handleClick(e), true);

      // 监听浏览器前进后退
      window.addEventListener('popstate', (e) => this.handlePopState(e));

      // 标记当前导航链接
      this.highlightCurrentNav();

      console.log('[SPA] 路由系统已激活 - 音乐将保持播放');
    },

    // 处理点击事件
    handleClick(e) {
      const link = e.target.closest('a');
      if (!link) return;

      const href = link.getAttribute('href');
      if (!href) return;

      // 跳过外部链接
      if (href.startsWith('http') || href.startsWith('//')) return;

      // 跳过锚点链接
      if (href.startsWith('#')) return;

      // 跳过下载链接
      if (link.hasAttribute('download')) return;

      // 跳过新窗口链接
      if (link.target === '_blank') return;

      // 跳过 JavaScript 链接
      if (href.startsWith('javascript:')) return;

      // 处理相对路径
      let targetPath = href;
      if (!href.startsWith('/')) {
        const currentDir = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1);
        targetPath = currentDir + href;
      }

      // 规范化路径
      targetPath = this.normalizePath(targetPath);

      // 如果是同一页面，只处理查询参数变化
      if (targetPath === this.currentPath) {
        // 允许正常的查询参数变化（如 pet-profile.html?id=xxx 到 pet-profile.html?id=yyy）
        const currentQuery = window.location.search;
        const newQuery = href.includes('?') ? href.substring(href.indexOf('?')) : '';

        if (currentQuery !== newQuery) {
          // 这是查询参数变化，也使用 SPA 导航
          e.preventDefault();
          this.navigate(href, targetPath);
        }
        return;
      }

      // 检查是否为同域页面
      if (!this.isSameDomainPage(targetPath)) return;

      e.preventDefault();
      this.navigate(href, targetPath);
    },

    // 规范化路径
    normalizePath(path) {
      // 移除查询参数和哈希
      const queryIndex = path.indexOf('?');
      const hashIndex = path.indexOf('#');
      let cleanPath = path;

      if (queryIndex > -1) cleanPath = cleanPath.substring(0, queryIndex);
      if (hashIndex > -1) cleanPath = cleanPath.substring(0, hashIndex);

      return cleanPath;
    },

    // 检查是否为同域页面
    isSameDomainPage(path) {
      // 获取文件名
      const filename = path.substring(path.lastIndexOf('/') + 1);
      if (!filename) return false;

      // 检查是否为 HTML 文件
      return filename.endsWith('.html') || filename === '';
    },

    // 导航到指定页面
    async navigate(href, targetPath) {
      if (this.navigating) return;
      this.navigating = true;

      // 保存音乐状态
      this.saveMusicState();

      // 显示加载动画
      this.showLoading();

      try {
        // 获取目标页面内容
        const content = await this.fetchPage(href);

        // 保存音乐播放器元素
        const musicPlayer = this.preserveMusicPlayer();

        // 更新页面内容（异步，等待脚本执行完成）
        await this.updatePage(content, href);

        // 恢复音乐播放器
        this.restoreMusicPlayer(musicPlayer);

        // 更新 URL
        history.pushState({ path: targetPath, href: href }, '', href);

        // 更新当前路径
        this.currentPath = this.normalizePath(targetPath);

        // 更新导航高亮
        this.highlightCurrentNav();

        // 滚动到顶部
        window.scrollTo(0, 0);

        // 触发页面加载事件
        this.dispatchPageLoad();

      } catch (error) {
        console.error('[SPA] 导航失败:', error);
        // 失败时使用传统跳转
        window.location.href = href;
      } finally {
        this.hideLoading();
        this.navigating = false;
      }
    },

    // 获取页面内容
    async fetchPage(href) {
      // 检查缓存
      if (this.cache.has(href)) {
        return this.cache.get(href);
      }

      const response = await fetch(href, {
        headers: { 'X-Requested-With': 'XMLHttpRequest' }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const html = await response.text();

      // 缓存内容（限制缓存大小）
      if (this.cache.size > 20) {
        const firstKey = this.cache.keys().next().value;
        this.cache.delete(firstKey);
      }
      this.cache.set(href, html);

      return html;
    },

    // 保存音乐状态
    saveMusicState() {
      if (window.MusicPlayer && window.MusicPlayer.audio) {
        this.musicState.wasPlaying = window.MusicPlayer.isPlaying;
        this.musicState.currentTime = window.MusicPlayer.audio.currentTime || 0;
        this.musicState.volume = window.MusicPlayer.volume || 0.3;
      }
    },

    // 保留音乐播放器元素
    preserveMusicPlayer() {
      // 查找音乐播放器相关的 DOM 元素
      const musicWidgets = document.querySelectorAll('.music-widget, .music-player-container, .music-controls');
      const preserved = [];

      musicWidgets.forEach(el => {
        preserved.push({
          parent: el.parentNode,
          element: el,
          nextSibling: el.nextSibling
        });
      });

      // 分离音频元素（这是关键！）
      if (window.MusicPlayer && window.MusicPlayer.audio) {
        const audio = window.MusicPlayer.audio;
        // 从 DOM 中移除但不销毁
        if (audio.parentNode) {
          audio.parentNode.removeChild(audio);
        }
        preserved.push({ type: 'audio', audio: audio });
      }

      return preserved;
    },

    // 恢复音乐播放器
    restoreMusicPlayer(preserved) {
      // 恢复音频元素
      const audioData = preserved.find(p => p.type === 'audio');
      if (audioData && window.MusicPlayer) {
        // 重新附加音频元素
        document.body.appendChild(audioData.audio);
        window.MusicPlayer.audio = audioData.audio;

        // 恢复播放状态
        if (this.musicState.wasPlaying) {
          audioData.audio.play().catch(() => {
            // 自动播放可能被阻止，这是正常的
          });
        }
      }
    },

    // 更新页面内容
    async updatePage(html, href) {
      const parser = new DOMParser();
      const newDoc = parser.parseFromString(html, 'text/html');

      // 更新标题
      if (newDoc.title) {
        document.title = newDoc.title;
      }

      // 加载新页面的 CSS（如果尚未加载）
      await this.loadStyles(newDoc, href);

      // 获取当前和新的 body 内容
      const currentBody = document.body;
      const newBody = newDoc.body;

      // 策略：保留导航栏和页脚，只替换主要内容区域
      // 首先尝试找到主要内容区域
      const currentMain = currentBody.querySelector('main, .main-content, .page-content');
      const newMain = newBody.querySelector('main, .main-content, .page-content');

      if (currentMain && newMain) {
        // 平滑过渡：先淡出
        currentMain.style.opacity = '0';
        currentMain.style.transition = 'opacity 0.2s ease';

        // 等待过渡动画完成并执行脚本
        await new Promise(resolve => {
          setTimeout(async () => {
            // 替换内容
            currentMain.innerHTML = newMain.innerHTML;

            // 淡入
            requestAnimationFrame(() => {
              currentMain.style.opacity = '1';
            });

            // 在DOM替换完成后执行脚本
            await this.executeScripts(newBody);
            resolve();
          }, 200);
        });
      } else {
        // 回退：智能替换 body 内容
        // 保留音乐播放器相关元素
        const musicSelectors = ['.music-widget', '.music-player-container', '.music-controls'];
        const preservedElements = [];

        musicSelectors.forEach(selector => {
          const el = currentBody.querySelector(selector);
          if (el) {
            preservedElements.push({
              selector: selector,
              html: el.outerHTML
            });
          }
        });

        // 执行替换
        currentBody.innerHTML = newBody.innerHTML;

        // 恢复被保留的元素（如果新页面没有它们）
        preservedElements.forEach(({ selector, html }) => {
          if (!currentBody.querySelector(selector)) {
            const temp = document.createElement('div');
            temp.innerHTML = html;
            const el = temp.firstElementChild;
            currentBody.appendChild(el);
          }
        });

        // 在DOM替换完成后执行脚本
        await this.executeScripts(newBody);
      }
    },

    // 执行脚本
    async executeScripts(container) {
      // 先加载外部脚本（按顺序逐个加载，保证依赖关系）
      const externalScripts = container.querySelectorAll('script[src]');

      for (const script of externalScripts) {
        const src = script.getAttribute('src');
        if (!src) continue;

        // 提取基础URL（去除查询参数和哈希）
        const baseSrc = src.split('?')[0].split('#')[0];

        // 检查是否已经加载过（使用内存中的 Set，比查询 DOM 更可靠）
        if (this.loadedScripts.has(baseSrc)) {
          console.log('[SPA] 脚本已加载，跳过:', baseSrc);
          continue;
        }

        // 检查是否正在加载中
        if (this.loadingScripts.has(baseSrc)) {
          console.log('[SPA] 脚本正在加载中，等待:', baseSrc);
          await this.loadingScripts.get(baseSrc);
          continue;
        }

        // 检查 DOM 中是否已存在（兼容性检查）
        const existingScript = Array.from(document.querySelectorAll('script[src]')).find(s => {
          const existingSrc = s.getAttribute('src');
          if (!existingSrc) return false;
          const existingBase = existingSrc.split('?')[0].split('#')[0];
          return existingBase === baseSrc;
        });

        if (existingScript) {
          this.loadedScripts.add(baseSrc);
          continue;
        }

        // 创建加载 Promise 并记录到 loadingScripts
        const loadPromise = new Promise((resolve) => {
          const newScript = document.createElement('script');
          newScript.src = src;
          newScript.onload = () => {
            this.loadedScripts.add(baseSrc);
            this.loadingScripts.delete(baseSrc);
            resolve();
          };
          newScript.onerror = () => {
            console.warn('[SPA] 脚本加载失败:', src);
            this.loadingScripts.delete(baseSrc);
            resolve(); // 继续执行，不阻塞
          };
          document.body.appendChild(newScript);
        });

        this.loadingScripts.set(baseSrc, loadPromise);
        await loadPromise;
      }

      // 执行内联脚本
      const scripts = container.querySelectorAll('script:not([src])');

      for (const script of scripts) {
        try {
          // 将脚本包装在 IIFE 中，避免变量重复声明错误
          const wrappedCode = `(function() {\n${script.textContent}\n})();`;
          const newScript = document.createElement('script');
          newScript.textContent = wrappedCode;
          document.body.appendChild(newScript);
          document.body.removeChild(newScript);
        } catch (e) {
          console.error('[SPA] 脚本执行失败:', e);
        }
      }
    },

    // 加载新页面的 CSS 样式
    async loadStyles(newDoc, href) {
      // 移除旧页面的 SPA 内联样式（避免样式冲突）
      document.querySelectorAll('style[id^="spa-inline-style-"]').forEach(style => {
        style.remove();
      });

      // 加载外部样式表
      const newStyles = newDoc.querySelectorAll('link[rel="stylesheet"]');
      const loadPromises = [];

      for (const style of newStyles) {
        const href = style.getAttribute('href');
        if (!href) continue;

        // 提取基础 URL（去除查询参数）
        const baseHref = href.split('?')[0].split('#')[0];

        // 检查是否已经加载过相同的基础样式
        const existingStyle = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).find(s => {
          const existingHref = s.getAttribute('href');
          if (!existingHref) return false;
          const existingBase = existingHref.split('?')[0].split('#')[0];
          return existingBase === baseHref;
        });

        if (!existingStyle) {
          console.log('[SPA] 加载样式:', href);
          const promise = new Promise((resolve) => {
            const newLink = document.createElement('link');
            newLink.rel = 'stylesheet';
            newLink.href = href;
            newLink.onload = resolve;
            newLink.onerror = () => {
              console.warn('[SPA] 样式加载失败:', href);
              resolve();
            };
            document.head.appendChild(newLink);
          });
          loadPromises.push(promise);
        }
      }

      // 等待所有外部样式加载完成
      if (loadPromises.length > 0) {
        await Promise.all(loadPromises);
      }

      // 加载内联样式（页面特定的样式）
      const inlineStyles = newDoc.querySelectorAll('style');
      const targetPath = new URL(href, window.location.origin).pathname;
      const pageId = targetPath.replace(/[^a-zA-Z0-9]/g, '-') || 'index';

      inlineStyles.forEach((style, index) => {
        // 检查是否已经存在相同页面来源的内联样式
        const styleId = `spa-inline-style-${pageId}-${index}`;

        // 移除旧的同页面样式（避免重复）
        const oldStyle = document.getElementById(styleId);
        if (oldStyle) {
          oldStyle.remove();
        }

        // 添加新的内联样式
        const newStyle = document.createElement('style');
        newStyle.id = styleId;
        newStyle.textContent = style.textContent;
        document.head.appendChild(newStyle);
      });
    },

    // 处理浏览器前进后退
    handlePopState(e) {
      if (e.state && e.state.href) {
        this.navigate(e.state.href, this.normalizePath(e.state.path));
      }
    },

    // 高亮当前导航
    highlightCurrentNav() {
      const currentPath = window.location.pathname;
      const currentPage = currentPath.substring(currentPath.lastIndexOf('/') + 1) || 'index.html';

      document.querySelectorAll('.nav-menu a, .footer-links a').forEach(link => {
        const href = link.getAttribute('href');
        if (!href) return;

        const linkPage = href.substring(href.lastIndexOf('/') + 1) || 'index.html';

        if (linkPage === currentPage) {
          link.classList.add('active');
        } else {
          link.classList.remove('active');
        }
      });
    },

    // 显示加载动画
    showLoading() {
      let loading = document.getElementById('spa-loading-indicator');
      if (!loading) {
        loading = document.createElement('div');
        loading.id = 'spa-loading-indicator';
        loading.innerHTML = `
          <div class="spa-loader">
            <div class="spa-spinner"></div>
          </div>
        `;
        loading.style.cssText = `
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          z-index: 99999;
          background: transparent;
        `;

        const style = document.createElement('style');
        style.textContent = `
          .spa-loader {
            width: 100%;
            height: 100%;
            background: rgba(139, 115, 85, 0.1);
            overflow: hidden;
          }
          .spa-spinner {
            width: 30%;
            height: 100%;
            background: linear-gradient(90deg, transparent, #8b7355, transparent);
            animation: spa-loading 1s ease-in-out infinite;
          }
          @keyframes spa-loading {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(400%); }
          }
        `;
        document.head.appendChild(style);
        document.body.appendChild(loading);
      }

      loading.style.display = 'block';
    },

    // 隐藏加载动画
    hideLoading() {
      const loading = document.getElementById('spa-loading-indicator');
      if (loading) {
        loading.style.display = 'none';
      }
    },

    // 触发页面加载事件
    dispatchPageLoad() {
      // 触发自定义事件
      const event = new CustomEvent('spa:pageload', {
        detail: { path: this.currentPath }
      });
      document.dispatchEvent(event);

      // 触发 DOMContentLoaded 以便兼容旧代码
      document.dispatchEvent(new Event('DOMContentLoaded'));

      // 触发 resize 以确保布局正确
      window.dispatchEvent(new Event('resize'));
    }
  };

  // 自动初始化（在 DOM 加载完成后）
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => SPARouter.init());
  } else {
    SPARouter.init();
  }

  // 暴露到全局
  window.SPARouter = SPARouter;
})();
