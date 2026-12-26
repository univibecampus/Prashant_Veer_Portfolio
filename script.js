document.addEventListener('DOMContentLoaded', () => {
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const navbar = document.getElementById('navbar');
  const handleNavbarScroll = () => {
    if (!navbar) return;
    navbar.classList.toggle('scrolled', window.scrollY > 40);
  };
  window.addEventListener('scroll', handleNavbarScroll, { passive: true });
  handleNavbarScroll();

  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('navLinks');
  const navLinkItems = document.querySelectorAll('.nav-link');

  const closeMenu = () => {
    if (!hamburger || !navLinks) return;
    hamburger.classList.remove('open');
    navLinks.classList.remove('active');
    hamburger.setAttribute('aria-expanded', 'false');
  };

  if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('active');
      hamburger.classList.toggle('open', isOpen);
      hamburger.setAttribute('aria-expanded', String(isOpen));
    });
    navLinkItems.forEach((link) => link.addEventListener('click', closeMenu));
    document.addEventListener('click', (e) => {
      if (!navLinks.contains(e.target) && !hamburger.contains(e.target)) closeMenu();
    });
  }

  const sections = document.querySelectorAll('section[id]');
  const updateActiveLink = () => {
    const scrollPos = window.scrollY + 130;
    sections.forEach((section) => {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      const id = section.getAttribute('id');
      const link = document.querySelector(`.nav-link[href="#${id}"]`);
      if (link && scrollPos >= top && scrollPos < top + height) {
        navLinkItems.forEach((item) => item.classList.remove('active'));
        link.classList.add('active');
      }
    });
  };
  window.addEventListener('scroll', updateActiveLink, { passive: true });

  const revealElements = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    revealElements.forEach((el) => observer.observe(el));
  } else {
    revealElements.forEach((el) => el.classList.add('visible'));
  }

  const backToTopBtn = document.getElementById('backToTop');
  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  // Pre-fill Project Type from CTA buttons (e.g., White-Label Agency Partnership)
  const subjectSelect = document.getElementById('subject');
  document.querySelectorAll('[data-preset-subject]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const preset = trigger.getAttribute('data-preset-subject');
      if (subjectSelect && preset) {
        subjectSelect.value = preset;
      }
    });
  });

  // Contact Form Submission (Resend via Vercel API + mailto fallback)
  const contactForm = document.getElementById('contactForm');
  const formStatus = document.getElementById('formStatus');
  const submitBtn = document.getElementById('submitBtn');
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const defaultBtnHtml = '<i class="fa-solid fa-paper-plane"></i> Send Inquiry';

  function toReadableError(value, fallback = 'Could not send message.') {
    if (!value) return fallback;
    if (typeof value === 'string') {
      const trimmed = value.trim();
      return trimmed && trimmed !== '[object Object]' ? trimmed : fallback;
    }
    if (typeof value === 'object') {
      if (typeof value.message === 'string' && value.message.trim()) return value.message.trim();
      if (typeof value.error === 'string' && value.error.trim()) return value.error.trim();
    }
    return fallback;
  }

  function buildMailtoHref({ name, email, subject, message }) {
    const bodyLines = [
      `Name: ${name}`,
      `Email: ${email}`,
      `Project Type: ${subject}`,
      '',
      message
    ];
    return `mailto:prashantveersingh0001@gmail.com?subject=${encodeURIComponent(
      `[Portfolio Inquiry] ${subject}`
    )}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
  }

  if (contactForm && formStatus && submitBtn) {
    let isSubmitting = false;

    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isSubmitting) return;

      const nameInput = document.getElementById('name');
      const emailInput = document.getElementById('email');
      const subjectInput = document.getElementById('subject');
      const messageInput = document.getElementById('message');
      const honeyInput = contactForm.querySelector('input[name="_honey"]');

      const name = (nameInput?.value || '').trim();
      const email = (emailInput?.value || '').trim();
      const subject = (subjectInput?.value || '').trim();
      const message = (messageInput?.value || '').trim();
      const honey = (honeyInput?.value || '').trim();

      formStatus.className = 'form-status';

      if (!name || !email || !subject || !message) {
        formStatus.className = 'form-status error';
        formStatus.textContent = 'Please fill out Name, Email, Project Type, and Message.';
        if (!name) nameInput?.focus();
        else if (!email) emailInput?.focus();
        else if (!subject) subjectInput?.focus();
        else messageInput?.focus();
        return;
      }

      if (!emailRegex.test(email)) {
        formStatus.className = 'form-status error';
        formStatus.textContent = 'Please enter a valid email address.';
        emailInput?.focus();
        return;
      }

      isSubmitting = true;
      submitBtn.disabled = true;
      submitBtn.setAttribute('aria-busy', 'true');
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sending...';
      formStatus.textContent = '';

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      try {
        const endpoint = contactForm.getAttribute('action') || '/api/contact';
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ name, email, subject, message, _honey: honey }),
          signal: controller.signal
        });

        const rawText = await response.text().catch(() => '');
        let data = {};
        try {
          data = rawText ? JSON.parse(rawText) : {};
        } catch {
          data = { error: rawText };
        }

        if (!response.ok || !data?.ok) {
          const serverMsg = toReadableError(
            data?.error ?? data?.message ?? data,
            `Request failed (${response.status}).`
          );
          throw new Error(serverMsg);
        }

        formStatus.className = 'form-status success';
        formStatus.textContent = 'Inquiry sent successfully. I will reply via email soon.';
        contactForm.reset();
      } catch (err) {
        formStatus.className = 'form-status error';
        const detail =
          err?.name === 'AbortError'
            ? 'Request timed out.'
            : toReadableError(err?.message, 'Could not send message via API.');
        const mailtoHref = buildMailtoHref({ name, email, subject, message });
        formStatus.innerHTML = `${detail} <a href="${mailtoHref}" style="text-decoration:underline;">Open pre-filled email</a> or email <a href="mailto:prashantveersingh0001@gmail.com" style="text-decoration:underline;">prashantveersingh0001@gmail.com</a>.`;
      } finally {
        clearTimeout(timeoutId);
        isSubmitting = false;
        submitBtn.disabled = false;
        submitBtn.removeAttribute('aria-busy');
        submitBtn.innerHTML = defaultBtnHtml;
      }
    });
  }
});
