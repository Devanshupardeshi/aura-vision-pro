// AURA Vision Pro - Cinematic Motion Engine

// 1. Lenis Smooth Scroll Initialization
const lenis = new Lenis({
  duration: 1.4,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  direction: 'vertical',
  gestureDirection: 'vertical',
  smooth: true,
  mouseMultiplier: 1,
  smoothTouch: false,
  touchMultiplier: 2,
  infinite: false,
});

function raf(time) {
  lenis.raf(time);
  requestAnimationFrame(raf);
}
requestAnimationFrame(raf);

// Register ScrollTrigger with GSAP
gsap.registerPlugin(ScrollTrigger);

// Connect Lenis to ScrollTrigger
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => {
  lenis.raf(time * 1000);
});
gsap.ticker.lagSmoothing(0);

// 2. Navigation Auto-Hide on Scroll
let lastScrollY = 0;
const navbar = document.getElementById('main-nav');
lenis.on('scroll', (e) => {
  const currentScrollY = window.scrollY;
  if (currentScrollY > 100) {
    navbar.style.backgroundColor = 'rgba(11, 11, 11, 0.85)';
    if (currentScrollY > lastScrollY) {
      navbar.classList.add('nav-hidden');
    } else {
      navbar.classList.remove('nav-hidden');
    }
  } else {
    navbar.style.backgroundColor = 'rgba(11, 11, 11, 0.65)';
    navbar.classList.remove('nav-hidden');
  }
  lastScrollY = currentScrollY;
});

// 3. Hero Animations (SplitType character flip-in)
// Splitting title manually to avoid package dependency issues or CDN delays
const titleElement = document.querySelector('.hero-title');
if (titleElement) {
  const text = titleElement.textContent;
  titleElement.innerHTML = '';

  // Highlight part mapping
  const words = text.split(' ');
  words.forEach((word, wordIdx) => {
    const wordSpan = document.createElement('span');
    wordSpan.style.display = 'inline-block';
    wordSpan.style.whiteSpace = 'nowrap';

    // Check if this word belongs to the highlight span (already here)
    // The original text ends with "already here"
    const isHighlight = wordIdx >= words.length - 2;
    if (isHighlight) {
      wordSpan.style.color = 'var(--accent-color)';
      wordSpan.style.fontFamily = 'var(--font-serif)';
      wordSpan.style.fontStyle = 'italic';
      wordSpan.style.fontWeight = '600';
    }

    const chars = word.split('');
    chars.forEach((char) => {
      const charSpan = document.createElement('span');
      charSpan.textContent = char;
      charSpan.className = 'title-char';
      charSpan.style.display = 'inline-block';
      wordSpan.appendChild(charSpan);
    });

    titleElement.appendChild(wordSpan);
    if (wordIdx < words.length - 1) {
      titleElement.appendChild(document.createTextNode(' '));
    }
  });

  gsap.from('.title-char', {
    y: 120,
    rotateX: -90,
    opacity: 0,
    filter: 'blur(15px)',
    stagger: 0.03,
    duration: 1.2,
    ease: 'power4.out',
    delay: 0.3
  });
}

gsap.from('.hero-eyebrow, .hero-subtitle, .hero-cta-group', {
  opacity: 0,
  y: 40,
  stagger: 0.2,
  duration: 1.0,
  ease: 'power3.out',
  delay: 1.0
});

// 4. Interactive Canvas Scrubbing Engine
const canvas = document.getElementById('hero-3d-sequence');
const ctx = canvas.getContext('2d');

// Load assets
const imgStart = new Image();
imgStart.src = '/assets/headset_start.png';

const imgExploded = new Image();
imgExploded.src = '/assets/headset_exploded.png';

let assetsLoaded = 0;
const onAssetLoad = () => {
  assetsLoaded++;
  if (assetsLoaded === 2) {
    renderCanvas(0);
  }
};
imgStart.onload = onAssetLoad;
imgExploded.onload = onAssetLoad;

const sequence = { frame: 0 };
const maxFrames = 150;

// Animate the virtual frame sequence via GSAP ScrollTrigger
gsap.to(sequence, {
  frame: maxFrames - 1,
  snap: 'frame',
  ease: 'none',
  scrollTrigger: {
    trigger: '.canvas-container',
    start: 'top top',
    end: 'bottom bottom',
    scrub: 0.5,
    pin: '.canvas-sticky',
    onUpdate: () => renderCanvas(sequence.frame)
  }
});

// Canvas coordinates for exploded components
// Fixed inside a 1920x1080 logical coordinate space
const points = {
  visor: { x: 740, y: 530, targetX: 200, targetY: 300, label: 'Visor' },
  displays: { x: 920, y: 510, targetX: 1720, targetY: 400, label: 'displays' },
  audio: { x: 1120, y: 490, targetX: 200, targetY: 600, label: 'audio' }
};

function renderCanvas(frame) {
  if (assetsLoaded < 2) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const w = canvas.width;
  const h = canvas.height;

  // Let's implement the camera staging:
  if (frame <= 50) {
    // Phase 1: Front view Zoom & scan
    const progress = frame / 50; // 0 to 1
    const scale = 0.95 + progress * 0.45; // zoom in
    const opacity = 1;

    // Draw front image centered
    drawCenteredImage(ctx, imgStart, scale, 0, 0, opacity);

    // Draw tech circular scanning indicator centered on visor (width/2, height/2)
    drawTechScanningIndicator(ctx, w / 2, h / 2 - 20, progress);

  } else if (frame > 50 && frame <= 85) {
    // Phase 2: Glitch and laser crossfade to side profile
    const progress = (frame - 50) / 35; // 0 to 1

    // Crossfade draw
    // Start image fades out and scales further
    drawCenteredImage(ctx, imgStart, 1.4 + progress * 0.2, 0, 0, 1 - progress);

    // Exploded side view fades in
    drawCenteredImage(ctx, imgExploded, 0.95 + progress * 0.1, 0, 0, progress);

    // Dynamic laser sweep effect
    drawLaserSweep(ctx, progress);

  } else {
    // Phase 3: Exploded view pan & HUD connection reveal
    const progress = (frame - 85) / 65; // 0 to 1
    const scale = 1.05 + Math.sin(progress * Math.PI) * 0.02; // micro scale bounce

    // Subtle hover/float effect
    const floatY = Math.sin(progress * Math.PI * 2) * 10;

    drawCenteredImage(ctx, imgExploded, scale, 0, floatY, 1);

    // Draw connection lines to HUD elements
    // HUD visor: active between frames 85-110
    if (frame >= 85 && frame <= 112) {
      const pVisor = (frame - 85) / 27;
      drawHUDConnection(ctx, points.visor, pVisor, floatY);
    }

    // HUD displays: active between frames 105-132
    if (frame >= 105 && frame <= 132) {
      const pDisplays = (frame - 105) / 27;
      drawHUDConnection(ctx, points.displays, pDisplays, floatY);
    }

    // HUD audio: active between frames 125-150
    if (frame >= 125) {
      const pAudio = (frame - 125) / 25;
      drawHUDConnection(ctx, points.audio, pAudio, floatY);
    }
  }
}

// Draw image helper with scale & offset
function drawCenteredImage(ctx, img, scale, dx, dy, opacity) {
  ctx.save();
  ctx.globalAlpha = opacity;

  // Calculate destination sizes
  const aspect = img.width / img.height;
  let drawW = canvas.width * scale;
  let drawH = drawW / aspect;

  if (drawH < canvas.height * scale) {
    drawH = canvas.height * scale;
    drawW = drawH * aspect;
  }

  const x = (canvas.width - drawW) / 2 + dx;
  const y = (canvas.height - drawH) / 2 + dy;

  ctx.drawImage(img, x, y, drawW, drawH);
  ctx.restore();
}

// High-tech scanning circle
function drawTechScanningIndicator(ctx, cx, cy, progress) {
  ctx.save();

  // Rotating dashed rings
  const angle = progress * Math.PI * 2;
  const ringSize = 160 + progress * 40;

  ctx.strokeStyle = 'rgba(99, 102, 241, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([15, 10]);

  ctx.beginPath();
  ctx.arc(cx, cy, ringSize, angle, angle + Math.PI * 2);
  ctx.stroke();

  // Reverse rotation inner ring
  ctx.strokeStyle = 'rgba(212, 175, 122, 0.5)';
  ctx.setLineDash([5, 12]);
  ctx.beginPath();
  ctx.arc(cx, cy, ringSize - 25, -angle * 1.5, -angle * 1.5 + Math.PI * 2);
  ctx.stroke();

  // Core tracking reticle
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.setLineDash([]);
  ctx.lineWidth = 2;

  // Crosshairs
  const length = 12;
  ctx.beginPath();
  // top
  ctx.moveTo(cx, cy - 10); ctx.lineTo(cx, cy - 10 - length);
  // bottom
  ctx.moveTo(cx, cy + 10); ctx.lineTo(cx, cy + 10 + length);
  // left
  ctx.moveTo(cx - 10, cy); ctx.lineTo(cx - 10 - length);
  // right
  ctx.moveTo(cx + 10, cy); ctx.lineTo(cx + 10 + length);
  ctx.stroke();

  // Glow dots
  ctx.fillStyle = 'rgba(99, 102, 241, 0.9)';
  ctx.beginPath();
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// Laser line sweeps
function drawLaserSweep(ctx, progress) {
  ctx.save();
  const y = progress * canvas.height;

  // Laser line
  const gradient = ctx.createLinearGradient(0, y - 15, 0, y + 15);
  gradient.addColorStop(0, 'transparent');
  gradient.addColorStop(0.5, 'rgba(99, 102, 241, 0.9)');
  gradient.addColorStop(1, 'transparent');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, y - 15, canvas.width, 30);

  // Glow spark
  ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(99, 102, 241, 0.9)';
  ctx.shadowBlur = 20;
  ctx.fillRect(0, y - 1, canvas.width, 2);

  ctx.restore();
}

// Draw connection lines to HUD text
function drawHUDConnection(ctx, point, progress, floatY) {
  const currentY = point.y + floatY;
  ctx.save();

  // Pulse dot at component location
  ctx.beginPath();
  ctx.arc(point.x, currentY, 5, 0, Math.PI * 2);
  ctx.fillStyle = 'var(--accent-color)';
  ctx.fill();

  // Pulse outer shell
  ctx.beginPath();
  ctx.arc(point.x, currentY, 12 + Math.sin(Date.now() * 0.01) * 3, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(212, 175, 122, 0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Draw line to target card coordinates
  // Animate the line drawing based on progress
  ctx.strokeStyle = 'rgba(212, 175, 122, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);

  const dx = point.targetX - point.x;
  const dy = point.targetY - currentY;

  ctx.beginPath();
  ctx.moveTo(point.x, currentY);

  // Intermediate horizontal routing for premium technical look
  const midX = point.x + dx * 0.5 * Math.min(progress * 2, 1);
  ctx.lineTo(midX, currentY);

  if (progress > 0.5) {
    const verticalProgress = (progress - 0.5) * 2;
    ctx.lineTo(midX, currentY + dy * verticalProgress);
    ctx.lineTo(point.targetX * verticalProgress + midX * (1 - verticalProgress), point.targetY);
  }

  ctx.stroke();
  ctx.restore();
}

// 5. Choreograph HUD card reveals
// Visor card: trigger
gsap.to('#hud-visor', {
  scrollTrigger: {
    trigger: '.canvas-container',
    start: '15% top',
    end: '33% top',
    onEnter: () => document.getElementById('hud-visor').classList.add('hud-visible'),
    onLeave: () => document.getElementById('hud-visor').classList.remove('hud-visible'),
    onEnterBack: () => document.getElementById('hud-visor').classList.add('hud-visible'),
    onLeaveBack: () => document.getElementById('hud-visor').classList.remove('hud-visible'),
  }
});

// Displays card: trigger
gsap.to('#hud-displays', {
  scrollTrigger: {
    trigger: '.canvas-container',
    start: '38% top',
    end: '58% top',
    onEnter: () => document.getElementById('hud-displays').classList.add('hud-visible'),
    onLeave: () => document.getElementById('hud-displays').classList.remove('hud-visible'),
    onEnterBack: () => document.getElementById('hud-displays').classList.add('hud-visible'),
    onLeaveBack: () => document.getElementById('hud-displays').classList.remove('hud-visible'),
  }
});

// Audio card: trigger
gsap.to('#hud-audio', {
  scrollTrigger: {
    trigger: '.canvas-container',
    start: '65% top',
    end: '85% top',
    onEnter: () => document.getElementById('hud-audio').classList.add('hud-visible'),
    onLeave: () => document.getElementById('hud-audio').classList.remove('hud-visible'),
    onEnterBack: () => document.getElementById('hud-audio').classList.add('hud-visible'),
    onLeaveBack: () => document.getElementById('hud-audio').classList.remove('hud-visible'),
  }
});

// 6. Horizontal Audio Panels Scroll
const track = document.querySelector('.horizontal-scroll-track');
gsap.to(track, {
  x: () => -(track.scrollWidth - window.innerWidth),
  ease: 'none',
  scrollTrigger: {
    trigger: '.horizontal-container',
    pin: true,
    scrub: 1,
    start: 'top top',
    end: () => `+=${track.scrollWidth - window.innerWidth}`,
    invalidateOnRefresh: true
  }
});

// 7. Staggered Technical Cards Stagger-Up
gsap.from('.spec-card', {
  scrollTrigger: {
    trigger: '.specs-grid',
    start: 'top 85%',
    toggleActions: 'play none none none'
  },
  y: 80,
  opacity: 0,
  rotateX: -15,
  stagger: 0.15,
  duration: 0.8,
  ease: 'power3.out'
});

// Parallax background video and text on Preorder CTA
gsap.to('.cta-bg-video', {
  y: -100,
  ease: 'none',
  scrollTrigger: {
    trigger: '.cta-section',
    start: 'top bottom',
    end: 'bottom top',
    scrub: true
  }
});
