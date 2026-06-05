(() => {
  "use strict";

  /* ============================================
     CONFIGURATION
     ============================================ */
  const FRAME_COUNT = 230;
  const FRAME_DIR = "ezgif-2bf435e5895e0bc4-jpg";
  const LERP_SPEED = 0.08;
  const PARTICLE_COUNT = 50;

  /* ============================================
     DOM REFERENCES
     ============================================ */
  const canvas = document.getElementById("frameCanvas");
  const ctx = canvas.getContext("2d");
  const particleCanvas = document.getElementById("particleCanvas");
  const pCtx = particleCanvas.getContext("2d");
  const preloader = document.getElementById("preloader");
  const preloaderBar = document.getElementById("preloaderBar");
  const preloaderText = document.getElementById("preloaderText");
  const scrollProgress = document.getElementById("scrollProgress");
  const scrollHint = document.getElementById("scrollHint");
  const heroOverlay = document.getElementById("heroOverlay");
  const heroSubtitle = document.getElementById("heroSubtitle");
  const cursorDot = document.getElementById("cursorDot");
  const cursorOutline = document.getElementById("cursorOutline");

  /* ============================================
     STATE
     ============================================ */
  let targetFrame = 0;
  let displayFrame = 0;
  let currentFrame = 0;
  let allLoaded = false;
  let mouseX = -100;
  let mouseY = -100;
  let cursorX = -100;
  let cursorY = -100;
  let outlineX = -100;
  let outlineY = -100;

  /* ============================================
     UTILITIES
     ============================================ */
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  /* ============================================
     FRAME LOADING
     ============================================ */
  const images = [];
  let loadedCount = 0;

  function framePath(index) {
    const num = String(index).padStart(3, "0");
    return `${FRAME_DIR}/ezgif-frame-${num}.jpg`;
  }

  function preloadImages() {
    return new Promise((resolve) => {
      for (let i = 1; i <= FRAME_COUNT; i++) {
        const img = new Image();
        img.src = framePath(i);
        img.onload = img.onerror = () => {
          loadedCount++;
          const pct = Math.round((loadedCount / FRAME_COUNT) * 100);
          preloaderBar.style.width = pct + "%";
          preloaderText.textContent = `Loading experience\u2026 ${pct}%`;
          if (loadedCount === FRAME_COUNT) {
            allLoaded = true;
            resolve();
          }
        };
        images.push(img);
      }
    });
  }

  /* ============================================
     CANVAS RENDERING
     ============================================ */
  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    particleCanvas.width = window.innerWidth;
    particleCanvas.height = window.innerHeight;
  }

  function drawFrame(index) {
    const img = images[index];
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const cw = canvas.width;
    const ch = canvas.height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    // Cover fit
    const scale = Math.max(cw / iw, ch / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) / 2;
    const dy = (ch - dh) / 2;

    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(img, dx, dy, dw, dh);

    // Cinematic vignette
    const gradient = ctx.createRadialGradient(
      cw / 2, ch / 2, cw * 0.25,
      cw / 2, ch / 2, cw * 0.7
    );
    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(1, "rgba(0,0,0,0.35)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, cw, ch);
  }

  /* ============================================
     PARTICLE SYSTEM
     ============================================ */
  class Particle {
    constructor() {
      this.reset();
    }

    reset() {
      this.x = Math.random() * particleCanvas.width;
      this.y = Math.random() * particleCanvas.height;
      this.size = Math.random() * 2 + 0.5;
      this.speedX = (Math.random() - 0.5) * 0.3;
      this.speedY = (Math.random() - 0.5) * 0.3 - 0.1;
      this.opacity = Math.random() * 0.35 + 0.1;
      this.fadeSpeed = Math.random() * 0.003 + 0.001;
      this.isRose = Math.random() > 0.5;
      this.life = 1;
    }

    update() {
      this.x += this.speedX;
      this.y += this.speedY;
      this.life -= this.fadeSpeed;

      if (
        this.life <= 0 ||
        this.x < 0 || this.x > particleCanvas.width ||
        this.y < 0 || this.y > particleCanvas.height
      ) {
        this.reset();
        this.life = 1;
      }
    }

    draw(context) {
      const alpha = this.opacity * this.life;
      if (alpha <= 0) return;

      context.save();
      context.globalAlpha = alpha;
      context.fillStyle = this.isRose
        ? "hsl(350, 85%, 65%)"
        : "hsl(40, 95%, 60%)";
      context.shadowBlur = 12;
      context.shadowColor = this.isRose
        ? "rgba(244, 63, 94, 0.25)"
        : "rgba(251, 191, 36, 0.25)";
      context.beginPath();
      context.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
  }

  const particles = [];

  function initParticles() {
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push(new Particle());
    }
  }

  function updateParticles() {
    pCtx.clearRect(0, 0, particleCanvas.width, particleCanvas.height);

    const framePct = displayFrame / (FRAME_COUNT - 1);
    const particleOpacity =
      framePct < 0.1 ? framePct / 0.1 :
      framePct > 0.8 ? (1 - framePct) / 0.2 : 1;

    pCtx.save();
    pCtx.globalAlpha = clamp(particleOpacity * 0.5, 0, 1);
    particles.forEach((p) => {
      p.update();
      p.draw(pCtx);
    });
    pCtx.restore();
  }

  /* ============================================
     CUSTOM CURSOR
     ============================================ */
  function updateCursor() {
    cursorX = lerp(cursorX, mouseX, 0.2);
    cursorY = lerp(cursorY, mouseY, 0.2);
    outlineX = lerp(outlineX, mouseX, 0.08);
    outlineY = lerp(outlineY, mouseY, 0.08);

    cursorDot.style.left = cursorX + "px";
    cursorDot.style.top = cursorY + "px";
    cursorOutline.style.left = outlineX + "px";
    cursorOutline.style.top = outlineY + "px";
  }

  function setupCursor() {
    document.addEventListener("mousemove", (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    });

    const hoverTargets = document.querySelectorAll("a, button");
    hoverTargets.forEach((el) => {
      el.addEventListener("mouseenter", () => {
        cursorDot.classList.add("hovering");
        cursorOutline.classList.add("hovering");
      });
      el.addEventListener("mouseleave", () => {
        cursorDot.classList.remove("hovering");
        cursorOutline.classList.remove("hovering");
      });
    });
  }

  /* ============================================
     PROGRESS BAR
     ============================================ */
  function updateProgressBar() {
    const framePct = displayFrame / (FRAME_COUNT - 1);
    scrollProgress.style.width = (framePct * 100) + "%";
  }

  /* ============================================
     HERO TEXT
     ============================================ */
  function updateHeroText() {
    const frac = displayFrame / (FRAME_COUNT - 1);
    const titleLines = document.querySelectorAll(".title-line");

    titleLines.forEach((line) => {
      const appear = parseFloat(line.dataset.appear) || 0;
      if (frac >= appear && frac < 0.25) {
        line.classList.add("visible");
        line.classList.remove("fade-out");
      } else if (frac >= 0.25) {
        line.classList.remove("visible");
        line.classList.add("fade-out");
      } else {
        line.classList.remove("visible");
        line.classList.remove("fade-out");
      }
    });

    // Subtitle
    if (frac >= 0 && frac < 0.25) {
      heroSubtitle.classList.add("visible");
      heroSubtitle.classList.remove("fade-out");
    } else if (frac >= 0.25) {
      heroSubtitle.classList.remove("visible");
      heroSubtitle.classList.add("fade-out");
    } else {
      heroSubtitle.classList.remove("visible");
      heroSubtitle.classList.remove("fade-out");
    }
  }

  /* ============================================
     SMOOTH ANIMATION LOOP (core)
     ============================================ */
  function mainLoop() {
    // Lerp-based smooth frame interpolation
    displayFrame = lerp(displayFrame, targetFrame, LERP_SPEED);

    // Snap when very close to avoid endless micro-updates
    if (Math.abs(displayFrame - targetFrame) < 0.1) {
      displayFrame = targetFrame;
    }

    const frameIndex = clamp(Math.round(displayFrame), 0, FRAME_COUNT - 1);
    if (frameIndex !== currentFrame) {
      currentFrame = frameIndex;
      drawFrame(currentFrame);
    }

    updateHeroText();
    updateProgressBar();
    updateParticles();
    updateCursor();

    requestAnimationFrame(mainLoop);
  }

  /* ============================================
     WHEEL HANDLER — scroll-jack logic
     ============================================ */
  function onWheel(e) {
    if (!allLoaded) return;

    const isAtEnd = targetFrame === FRAME_COUNT - 1;
    const isAtStart = targetFrame === 0;

    if (window.scrollY === 0) {
      if (e.deltaY > 0) {
        // Scrolling DOWN → advance frames
        if (!isAtEnd) {
          e.preventDefault();
          const step = Math.max(1, Math.ceil(Math.abs(e.deltaY) / 30));
          targetFrame = Math.min(FRAME_COUNT - 1, targetFrame + step);

          if (targetFrame > 5) {
            scrollHint.classList.add("fade-out");
          }
        }
      } else if (e.deltaY < 0) {
        // Scrolling UP → retreat frames if we are scrolled to the top
        if (!isAtStart) {
          e.preventDefault();
          const step = Math.max(1, Math.ceil(Math.abs(e.deltaY) / 30));
          targetFrame = Math.max(0, targetFrame - step);

          if (targetFrame <= 5) {
            scrollHint.classList.remove("fade-out");
          }
        }
      }
    }
  }

  /* ============================================
     TOUCH SUPPORT (mobile)
     ============================================ */
  let touchStartY = 0;

  function onTouchStart(e) {
    touchStartY = e.touches[0].clientY;
  }

  function onTouchMove(e) {
    if (!allLoaded) return;

    const touchY = e.touches[0].clientY;
    const deltaY = touchStartY - touchY; // positive = scroll down
    touchStartY = touchY;

    const isAtEnd = targetFrame === FRAME_COUNT - 1;
    const isAtStart = targetFrame === 0;

    const step = Math.max(1, Math.ceil(Math.abs(deltaY) / 12));
    if (window.scrollY === 0) {
      if (deltaY > 0) {
        if (!isAtEnd) {
          if (e.cancelable) e.preventDefault();
          targetFrame = Math.min(FRAME_COUNT - 1, targetFrame + step);
        }
      } else if (deltaY < 0) {
        if (!isAtStart) {
          if (e.cancelable) e.preventDefault();
          targetFrame = Math.max(0, targetFrame - step);
        }
      }
    }

    if (targetFrame > 5) {
      scrollHint.classList.add("fade-out");
    } else {
      scrollHint.classList.remove("fade-out");
    }
  }

  /* ============================================
     CONTENT PARTICLE SYSTEM & INTERSECTION OBSERVER
     ============================================ */
  function initContentParticles() {
    const particleContainer = document.getElementById('particle-container');
    if (!particleContainer) return;

    const particleTypes = ['filter_vintage', 'water_drop'];
    
    function createParticle() {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      
      const particle = document.createElement('span');
      const type = particleTypes[Math.floor(Math.random() * particleTypes.length)];
      
      particle.className = 'material-symbols-outlined particle';
      particle.textContent = type;
      
      const size = Math.random() * 20 + 10;
      const startX = Math.random() * window.innerWidth;
      const startY = -50;
      const drift = (Math.random() - 0.5) * 200;
      const duration = Math.random() * 10000 + 10000;
      const rotation = Math.random() * 360;
      
      particle.style.fontSize = `${size}px`;
      particle.style.left = `${startX}px`;
      particle.style.top = `${startY}px`;
      particle.style.color = type === 'filter_vintage' ? '#8c4b55' : '#ffffff';
      particle.style.opacity = Math.random() * 0.4 + 0.1;
      
      particleContainer.appendChild(particle);
      
      const animation = particle.animate([
        { transform: `translate(0, 0) rotate(0deg)`, opacity: 0 },
        { transform: `translate(${drift/2}px, ${window.innerHeight/2}px) rotate(${rotation}deg)`, opacity: particle.style.opacity },
        { transform: `translate(${drift}px, ${window.innerHeight + 100}px) rotate(${rotation * 2}deg)`, opacity: 0 }
      ], {
        duration: duration,
        easing: 'linear'
      });
      
      animation.onfinish = () => particle.remove();
    }

    setInterval(createParticle, 1000);
  }

  function initRevealObserver() {
    const observerOptions = {
      threshold: 0.1,
      rootMargin: '0px 0px -50px 0px'
    };
    
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
        }
      });
    }, observerOptions);
    
    document.querySelectorAll('.reveal-element').forEach(el => revealObserver.observe(el));
  }

  function setupSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', function (e) {
        const href = this.getAttribute('href');
        if (href === '#' || !href) return;
        
        e.preventDefault();
        const target = document.querySelector(href);
        if (target) {
          target.scrollIntoView({
            behavior: 'smooth'
          });
        }
      });
    });
  }

  /* ============================================
     INIT
     ============================================ */
  async function init() {
    resizeCanvas();
    window.addEventListener("resize", () => {
      resizeCanvas();
      drawFrame(currentFrame);
    });

    await preloadImages();

    // Hide preloader with slight delay for smooth transition
    setTimeout(() => {
      preloader.classList.add("hidden");
    }, 300);

    // Draw first frame
    drawFrame(0);

    // Show scroll hint
    setTimeout(() => scrollHint.classList.add("visible"), 1000);

    // Initialize systems
    initParticles();
    setupCursor();
    initContentParticles();
    initRevealObserver();
    setupSmoothScroll();

    // Dynamic Navbar Background & Scroll Frame Update
    const navbar = document.getElementById("navbar");
    window.addEventListener("scroll", () => {
      if (window.scrollY > 0) {
        targetFrame = FRAME_COUNT - 1;
      }
      
      if (navbar) {
        if (window.scrollY > 50) {
          navbar.classList.remove("bg-transparent");
          navbar.classList.add("bg-[#0a0507]/60", "backdrop-blur-md", "border-b", "border-white/5");
        } else {
          navbar.classList.add("bg-transparent");
          navbar.classList.remove("bg-[#0a0507]/60", "backdrop-blur-md", "border-b", "border-white/5");
        }
      }
    });

    // Mobile Navigation Menu Toggle
    const mobileMenuBtn = document.getElementById("mobileMenuBtn");
    const mobileMenu = document.getElementById("mobileMenu");
    const mobileNavLinks = document.querySelectorAll(".mobile-nav-link");

    if (mobileMenuBtn && mobileMenu) {
      mobileMenuBtn.addEventListener("click", () => {
        mobileMenu.classList.toggle("hidden");
        const icon = mobileMenuBtn.querySelector("span");
        if (icon) {
          icon.textContent = mobileMenu.classList.contains("hidden") ? "menu" : "close";
        }
      });

      mobileNavLinks.forEach(link => {
        link.addEventListener("click", () => {
          mobileMenu.classList.add("hidden");
          const icon = mobileMenuBtn.querySelector("span");
          if (icon) icon.textContent = "menu";
        });
      });
    }

    // Start the main animation loop
    mainLoop();

    // Event listeners
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
  }

  init();
})();
