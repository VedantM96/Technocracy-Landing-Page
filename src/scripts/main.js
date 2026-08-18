/**
 * ==========================================================================
 * TEAM TECHNOCRACY - NIT RAIPUR
 * Pure Vanilla JavaScript Controller
 * ==========================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  initQuantumCanvas();
  initStatsObserver();
  initFAQAccordion();
  initTeamFilters();
  initModalSystem();
  initMobileNav();
});

/* ---------------- 1. Quantum Canvas Particle System with Gravity Well & Density Controls ---------------- */
let setQuantumDensityGlobal = null;

function initQuantumCanvas() {
  const canvas = document.getElementById('quantum-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  let currentDensity = localStorage.getItem('technocracy_particle_density') || 'medium';
  if (!['low', 'medium', 'high'].includes(currentDensity)) currentDensity = 'medium';

  let particles = [];
  let connectionDistance = 115;
  let maxGravityDistance = 110;

  // Mouse Gravity Well State
  const mouse = {
    x: -1000,
    y: -1000,
    targetX: -1000,
    targetY: -1000,
    radius: 220,
    active: false,
  };

  function calculateParticleCount(density) {
    if (density === 'low') {
      connectionDistance = 85;
      maxGravityDistance = 85;
      return Math.max(18, Math.min(Math.floor((width * height) / 28000), 35));
    }
    if (density === 'high') {
      connectionDistance = 125;
      maxGravityDistance = 120;
      return Math.min(Math.floor((width * height) / 6800), 150);
    }
    // medium default
    connectionDistance = 115;
    maxGravityDistance = 105;
    return Math.min(Math.floor((width * height) / 13000), 80);
  }

  function spawnParticles(density) {
    const count = calculateParticleCount(density);
    particles = [];
    for (let i = 0; i < count; i++) {
      particles.push(new Particle());
    }
    return count;
  }

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    spawnParticles(currentDensity);
  });

  window.addEventListener('mousemove', (e) => {
    mouse.targetX = e.clientX;
    mouse.targetY = e.clientY;
    mouse.active = true;
  });

  window.addEventListener('mouseleave', () => {
    mouse.active = false;
    mouse.targetX = -1000;
    mouse.targetY = -1000;
  });

  class Particle {
    constructor() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.baseRadius = Math.random() * 1.6 + 0.8;
      this.radius = this.baseRadius;
      this.vx = (Math.random() - 0.5) * 0.45;
      this.vy = (Math.random() - 0.5) * 0.45;
      this.phase = Math.random() * Math.PI * 2;
      this.hue = 185; // Initial cyan base
      this.energy = 0;
      this.speed = 0;
    }

    update(time) {
      this.phase += 0.02;
      
      // Default ambient oscillation
      const ambientX = Math.sin(this.phase) * 0.15;
      const ambientY = Math.cos(this.phase) * 0.15;

      // Gravity Well Interaction
      if (mouse.active && mouse.x > 0 && mouse.y > 0) {
        const dx = mouse.x - this.x;
        const dy = mouse.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < mouse.radius && dist > 1) {
          const normDist = dist / mouse.radius;
          const pullIntensity = Math.pow(1 - normDist, 1.8);
          const nx = dx / dist;
          const ny = dy / dist;

          // Tangential orbital swirl component (adds vortex rotation around cursor)
          const tangentX = -ny * 0.35 * (1 - normDist);
          const tangentY = nx * 0.35 * (1 - normDist);

          if (dist > 30) {
            // Attract smoothly toward gravity well center
            this.vx += nx * pullIntensity * 0.38 + tangentX;
            this.vy += ny * pullIntensity * 0.38 + tangentY;
          } else {
            // Orbital cushion when close to event horizon
            this.vx -= nx * 0.25;
            this.vy -= ny * 0.25;
          }

          // Gentle friction to stabilize particle speeds
          this.vx *= 0.95;
          this.vy *= 0.95;

          // Energy excited by gravity well
          this.energy = Math.min(1, this.energy + 0.05);
          this.radius = this.baseRadius * (1 + (1 - normDist) * 1.2);
        } else {
          this.energy = Math.max(0, this.energy - 0.02);
          this.radius = this.baseRadius;
        }
      } else {
        this.energy = Math.max(0, this.energy - 0.02);
        this.radius = this.baseRadius;
        this.vx *= 0.99;
        this.vy *= 0.99;
      }

      // Calculate dynamic speed and velocity vector
      const totalVx = this.vx + ambientX;
      const totalVy = this.vy + ambientY;
      this.speed = Math.sqrt(totalVx * totalVx + totalVy * totalVy);

      // Dynamic Color Shifting based on Velocity:
      // Low velocity (~0.2-0.4): Cyan (Hue ~185°)
      // High velocity (~1.5-3.0+): Electric Purple / Violet (Hue ~280°-295°)
      const velocityRatio = Math.min(1, Math.max(0, (this.speed - 0.25) / 1.7));
      const harmonicPulse = Math.sin(time * 2.5 + this.phase) * 10;
      const targetHue = 185 + (95 * velocityRatio) + harmonicPulse;

      // Smooth chromatic interpolation
      this.hue += (targetHue - this.hue) * 0.12;

      // Apply velocity and wrap boundaries
      this.x += totalVx;
      this.y += totalVy;

      if (this.x < -20) this.x = width + 20;
      if (this.x > width + 20) this.x = -20;
      if (this.y < -20) this.y = height + 20;
      if (this.y > height + 20) this.y = -20;
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      
      const alpha = 0.5 + this.energy * 0.45;
      const lightness = Math.min(85, 60 + this.energy * 15 + this.speed * 6);
      ctx.fillStyle = `hsla(${this.hue}, 95%, ${lightness}%, ${alpha})`;
      ctx.shadowBlur = 6 + this.energy * 10 + this.speed * 4;
      ctx.shadowColor = `hsla(${this.hue}, 95%, 65%, 0.9)`;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  // Spawn initial set
  spawnParticles(currentDensity);

  let time = 0;

  function animate() {
    time += 0.015;
    ctx.clearRect(0, 0, width, height);

    // Smooth mouse interpolation
    mouse.x += (mouse.targetX - mouse.x) * 0.12;
    mouse.y += (mouse.targetY - mouse.y) * 0.12;

    // Draw Gravity Well Singularity Horizon Aura when active
    if (mouse.active && mouse.x > 0 && mouse.y > 0) {
      const wellPulse = Math.sin(time * 3) * 4;

      // Soft Gravity Well Field Radial Glow
      const grad = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 90);
      grad.addColorStop(0, 'rgba(0, 240, 255, 0.18)');
      grad.addColorStop(0.4, 'rgba(168, 85, 247, 0.08)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, 90, 0, Math.PI * 2);
      ctx.fill();

      // Pulsating Event Horizon Ring
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, 22 + wellPulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Particle Entanglement Links & Gravity Threads
    for (let i = 0; i < particles.length; i++) {
      const p1 = particles[i];

      // Gravity thread to mouse well if close
      if (mouse.active && mouse.x > 0 && mouse.y > 0) {
        const dWellX = mouse.x - p1.x;
        const dWellY = mouse.y - p1.y;
        const dWell = Math.sqrt(dWellX * dWellX + dWellY * dWellY);
        if (dWell < maxGravityDistance) {
          const beamAlpha = (1 - dWell / maxGravityDistance) * 0.3;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.strokeStyle = `rgba(0, 240, 255, ${beamAlpha})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }

      // Inter-particle quantum entanglement lines
      for (let j = i + 1; j < particles.length; j++) {
        const p2 = particles[j];
        const dx = p1.x - p2.x;
        const dy = p1.y - p2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < connectionDistance) {
          const alpha = (1 - dist / connectionDistance) * 0.22;
          const avgHue = (p1.hue + p2.hue) * 0.5;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = `hsla(${avgHue}, 90%, 65%, ${alpha})`;
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }
    }

    particles.forEach((p) => {
      p.update(time);
      p.draw();
    });

    requestAnimationFrame(animate);
  }

  animate();

  // Expose density setter function
  setQuantumDensityGlobal = function(newDensity, showToast = true) {
    if (!['low', 'medium', 'high'].includes(newDensity)) return;
    currentDensity = newDensity;
    localStorage.setItem('technocracy_particle_density', newDensity);
    const count = spawnParticles(newDensity);

    // Update UI chips
    const chips = document.querySelectorAll('.density-chip');
    chips.forEach((c) => {
      if (c.getAttribute('data-density') === newDensity) {
        c.classList.add('active');
      } else {
        c.classList.remove('active');
      }
    });

    // Show Toast Notification
    if (showToast) {
      displayDensityToast(newDensity, count);
    }
  };

  initDensityControlsUI(currentDensity);
}

/* ---------------- Density Controls UI & Toast Handler ---------------- */
let toastTimeout = null;

function displayDensityToast(density, count) {
  let toast = document.getElementById('quantum-density-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'quantum-density-toast';
    toast.className = 'quantum-density-toast';
    document.body.appendChild(toast);
  }

  const densityMeta = {
    low: { label: 'LOW', desc: 'Battery / Performance Mode', color: '#00f0ff' },
    medium: { label: 'MEDIUM', desc: 'Balanced Quantum Field', color: '#a855f7' },
    high: { label: 'HIGH', desc: 'Ultra High Fidelity', color: '#ec4899' },
  };

  const info = densityMeta[density] || densityMeta.medium;
  toast.innerHTML = `
    <div style="width: 8px; height: 8px; border-radius: 50%; background: ${info.color}; box-shadow: 0 0 10px ${info.color};"></div>
    <div>
      <span style="font-weight: bold; color: #ffffff;">PARTICLE DENSITY: ${info.label}</span>
      <span style="color: #71717a; margin-left: 0.35rem; font-size: 0.65rem;">(${count} nodes · ${info.desc})</span>
    </div>
  `;

  toast.classList.add('show');

  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove('show');
  }, 2200);
}

function initDensityControlsUI(initialDensity) {
  // Sync initial active chip state
  const chips = document.querySelectorAll('.density-chip');
  chips.forEach((chip) => {
    if (chip.getAttribute('data-density') === initialDensity) {
      chip.classList.add('active');
    } else {
      chip.classList.remove('active');
    }

    chip.addEventListener('click', () => {
      const density = chip.getAttribute('data-density');
      if (setQuantumDensityGlobal) {
        setQuantumDensityGlobal(density, true);
      }
    });
  });

  // Header click cycles density
  const header = document.querySelector('.density-widget-header');
  if (header) {
    header.addEventListener('click', cycleDensity);
  }

  // Keyboard shortcut listener: 'd' or 'D' or 'p' or 'P' to cycle density
  window.addEventListener('keydown', (e) => {
    // Avoid triggering when user is typing in an input or textarea
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      return;
    }

    if (e.key === 'd' || e.key === 'D' || e.key === 'p' || e.key === 'P') {
      cycleDensity();
    }
  });

  function cycleDensity() {
    const current = localStorage.getItem('technocracy_particle_density') || 'medium';
    const order = ['low', 'medium', 'high'];
    const currentIndex = order.indexOf(current);
    const nextDensity = order[(currentIndex + 1) % order.length];
    if (setQuantumDensityGlobal) {
      setQuantumDensityGlobal(nextDensity, true);
    }
  }
}

/* ---------------- 2. Animated Impact Metrics Count-Up ---------------- */
function initStatsObserver() {
  const statElements = document.querySelectorAll('.stat-count');
  if (!statElements.length) return;

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const targetVal = parseInt(el.getAttribute('data-target'), 10);
          const suffix = el.getAttribute('data-suffix') || '';
          animateNumber(el, targetVal, suffix);
          obs.unobserve(el);
        }
      });
    },
    { threshold: 0.3 }
  );

  statElements.forEach((el) => observer.observe(el));
}

function animateNumber(element, target, suffix) {
  let start = 0;
  const duration = 1600;
  const steps = 40;
  const increment = target / steps;
  const stepInterval = duration / steps;

  const timer = setInterval(() => {
    start += increment;
    if (start >= target) {
      element.textContent = (target >= 1000 ? target.toLocaleString() : target) + suffix;
      clearInterval(timer);
    } else {
      const current = Math.floor(start);
      element.textContent = (current >= 1000 ? current.toLocaleString() : current) + suffix;
    }
  }, stepInterval);
}

/* ---------------- 3. FAQ Accordion ---------------- */
function initFAQAccordion() {
  const faqItems = document.querySelectorAll('.faq-item');

  faqItems.forEach((item) => {
    const header = item.querySelector('.faq-header');
    if (!header) return;

    header.addEventListener('click', () => {
      const isOpen = item.classList.contains('active');

      // Close all
      faqItems.forEach((other) => {
        other.classList.remove('active');
        const icon = other.querySelector('.faq-icon');
        if (icon) icon.textContent = '+';
      });

      if (!isOpen) {
        item.classList.add('active');
        const icon = item.querySelector('.faq-icon');
        if (icon) icon.textContent = '−';
      }
    });
  });
}

/* ---------------- 4. Team Domain Filters ---------------- */
function initTeamFilters() {
  const tabButtons = document.querySelectorAll('.team-tab-btn');
  const teamCards = document.querySelectorAll('.team-card');

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      tabButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.getAttribute('data-filter');

      teamCards.forEach((card) => {
        const category = card.getAttribute('data-category');
        if (filter === 'all' || category === filter) {
          card.style.display = 'flex';
        } else {
          card.style.display = 'none';
        }
      });
    });
  });
}

/* ---------------- 5. Modal System ---------------- */
const modalData = {
  vigyaan: {
    title: 'VIGYAAN 2026',
    subtitle: 'National Level Science & Technology Exhibition',
    badge: 'FLAGSHIP SCIENCE EXHIBITION',
    description:
      'Vigyaan is Central India’s most revered science competition and working prototype showcase. Student teams present tangible research projects, sustainable tech prototypes, robotics systems, and green energy models assessed by premier academicians and tech founders.',
    tracks: [
      'Clean Energy & Environmental Sustainability',
      'Robotics, Autonomous Systems & Drones',
      'AI/ML, Healthcare & Biotech Solutions',
      'Smart Agriculture & IoT Automation',
      'Open Innovation & Frontier Physics',
    ],
    eligibility:
      'Open to all enrolled undergraduate (B.Tech / B.Sc / B.E.) and postgraduate students across all recognized colleges and universities in India. Teams of 2 to 4 members.',
    timeline: [
      { phase: 'Phase 1: Abstract Submission', date: 'Deadline Announced Soon' },
      { phase: 'Phase 2: Prototype Video Screening', date: 'Two weeks post Abstract' },
      { phase: 'Phase 3: Grand Finale at NIT Raipur', date: 'During Aavartan Fest Days' },
    ],
    prizes: '₹2,00,000+ Total Cash Pool + Incubation Support & Certificates of Excellence',
  },
  ignite: {
    title: 'IGNITE 2026',
    subtitle: 'Intra-NIT Raipur Technical Induction & Skill Crucible',
    badge: 'FRESHMAN INDUCTION',
    description:
      'Ignite is specifically engineered for newly admitted first-year and second-year students of NIT Raipur. It introduces hands-on development, algorithm challenges, CAD 3D modeling, circuit debugging, and robotics in a collaborative mentorship environment.',
    tracks: [
      'Algorithmic Problem Solving & Competitive Coding',
      'Full-Stack Web & Mobile App Sprints',
      '3D CAD Modeling & Prototyping Challenge',
      'Line Follower & Microcontroller Arena',
      'Design UI/UX & Graphic Motion Sprint',
    ],
    eligibility:
      'Exclusively for enrolled 1st and 2nd year students of National Institute of Technology, Raipur across all branches and academic departments.',
    timeline: [
      { phase: 'Orientation & Masterclass Series', date: 'Day 1 to Day 3' },
      { phase: 'Domain Sprints & Problem Releases', date: 'Day 4 to Day 6' },
      { phase: 'Evaluation, Demos & Awards Gala', date: 'Day 7' },
    ],
    prizes: '₹1,00,000+ in Gadgets, Tool Credits, Merchandise & Direct Committee Fast-Track',
  },
  aavartan: {
    title: 'AAVARTAN 2026',
    subtitle: "Central India's Pinnacle Technical Festival",
    badge: 'ANNUAL TECHFEST',
    description:
      'Aavartan is the annual techfest of NIT Raipur, uniting thousands of passionate engineers and scientists. Featuring national hackathons, robotic combat arenas, eminent guest lectures, tech expos, esports tournaments, and cultural tech synthesis.',
    tracks: [
      'Central India Hackathon (36-Hour Sprint)',
      'RoboWars & Speed Drone Arena',
      'Techno-Management & Case Study Competitions',
      'National Level Coding Contests',
      'Tech Expo & Drone Light Symphony',
    ],
    eligibility:
      'Open to college students, researchers, developers, and tech enthusiasts nationwide.',
    timeline: [
      { phase: 'Pre-Fest Workshops & Campus Outreach', date: 'Month Prior' },
      { phase: 'Vigyaan Grand Exhibition', date: 'Day 1 of Aavartan' },
      { phase: 'Flagship Competitions & Celebrity Keynotes', date: 'Day 2 of Aavartan' },
    ],
    prizes: '₹6,00,000+ Overall Fest Prize Pool & National Recognition',
  },
};

function initModalSystem() {
  const modalBackdrop = document.getElementById('detail-modal');
  const closeBtn = document.getElementById('modal-close-btn');
  const modalTriggers = document.querySelectorAll('[data-open-modal]');

  if (!modalBackdrop) return;

  function openModal(type) {
    const data = modalData[type];
    if (!data) return;

    document.getElementById('modal-badge').textContent = data.badge;
    document.getElementById('modal-title').textContent = data.title;
    document.getElementById('modal-subtitle').textContent = data.subtitle;
    document.getElementById('modal-desc').textContent = data.description;
    document.getElementById('modal-eligibility').textContent = data.eligibility;
    document.getElementById('modal-prizes').textContent = '🏆 ' + data.prizes;

    // Populate Tracks
    const tracksContainer = document.getElementById('modal-tracks');
    tracksContainer.innerHTML = data.tracks
      .map(
        (t) => `
      <div style="padding: 0.65rem 0.85rem; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; font-size: 0.75rem; color: #e4e4e7;">
        ✓ ${t}
      </div>`
      )
      .join('');

    // Populate Timeline
    const timelineContainer = document.getElementById('modal-timeline');
    timelineContainer.innerHTML = data.timeline
      .map(
        (tl) => `
      <div style="margin-bottom: 0.5rem; font-size: 0.75rem;">
        <div style="font-weight: bold; color: #ffffff;">${tl.phase}</div>
        <div style="font-family: monospace; font-size: 0.7rem; color: #71717a;">${tl.date}</div>
      </div>`
      )
      .join('');

    // Reset Form
    const form = document.getElementById('modal-interest-form');
    const msg = document.getElementById('modal-form-success');
    if (form) form.style.display = 'grid';
    if (msg) msg.style.display = 'none';

    modalBackdrop.classList.add('open');
  }

  function closeModal() {
    modalBackdrop.classList.remove('open');
  }

  modalTriggers.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const type = btn.getAttribute('data-open-modal');
      openModal(type);
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', closeModal);

  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  // Handle Interest Registration Form
  const interestForm = document.getElementById('modal-interest-form');
  if (interestForm) {
    interestForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('modal-email-input').value;
      interestForm.style.display = 'none';
      const msg = document.getElementById('modal-form-success');
      if (msg) {
        msg.textContent = `Thank you! Your interest has been logged. We will notify ${email} once portal registrations open.`;
        msg.style.display = 'block';
      }
    });
  }
}

/* ---------------- 6. Mobile Nav ---------------- */
function initMobileNav() {
  const header = document.querySelector('.site-header');
  const toggleBtn = document.querySelector('.btn-mobile-toggle');
  const navLinks = document.querySelectorAll('.nav-link');

  if (!toggleBtn || !header) return;

  toggleBtn.addEventListener('click', () => {
    header.classList.toggle('mobile-open');
  });

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      header.classList.remove('mobile-open');
    });
  });
}
