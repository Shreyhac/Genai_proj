
const header = document.getElementById("header");
const hamburger = document.getElementById("hamburger");
const navMenu = document.getElementById("navMenu");

window.addEventListener("scroll", () => {
  header.classList.toggle("scrolled", window.scrollY > 20);
});

hamburger.addEventListener("click", () => {
  const isOpen = navMenu.classList.toggle("open");
  hamburger.classList.toggle("active", isOpen);
  hamburger.setAttribute("aria-expanded", isOpen);
});

document.querySelectorAll("a[href^='#']").forEach(anchor => {
  anchor.addEventListener("click", (e) => {
    const target = document.querySelector(anchor.getAttribute("href"));
    if (target) {
      e.preventDefault();
      navMenu.classList.remove("open");
      hamburger.classList.remove("active");
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
});

const progTabs = document.querySelectorAll(".prog-tab");
const progCards = document.querySelectorAll(".prog-card");
progTabs.forEach(tab => {
  tab.addEventListener("click", () => {
    progTabs.forEach(t => t.classList.remove("active"));
    progCards.forEach(c => c.classList.remove("active"));
    tab.classList.add("active");
    const card = document.getElementById("prog-" + tab.dataset.prog);
    if (card) card.classList.add("active");
  });
});

const navItems = document.querySelectorAll(".nav-item.has-dropdown");
navItems.forEach(item => {
  const dropdown = item.querySelector(".dropdown");
  if (!dropdown) return;
  item.addEventListener("mouseenter", () => { dropdown.style.display = "block"; });
  item.addEventListener("mouseleave", () => { dropdown.style.display = ""; });
});

const svThumb = document.getElementById("svThumb");
const svIframe = document.getElementById("svIframe");
const svIframeEl = document.getElementById("svIframeEl");
if (svThumb) {
  svThumb.addEventListener("click", () => {
    svThumb.style.display = "none";
    svIframe.style.display = "block";
    svIframeEl.src = "https://www.youtube.com/embed/SskjXcsbQLg?autoplay=1&rel=0";
  });
}

function playPod(thumb, videoId) {
  const img = thumb.querySelector("img");
  const play = thumb.querySelector(".pod-play");
  const wrap = thumb.querySelector(".pod-iframe-wrap");
  if (img) img.style.display = "none";
  if (play) play.style.display = "none";
  wrap.style.display = "block";
  wrap.innerHTML = '<iframe src="https://www.youtube.com/embed/' + videoId + '?autoplay=1&rel=0" allowfullscreen loading="lazy"></iframe>';
  wrap.querySelector("iframe").style.cssText = "width:100%;height:100%;border:none;position:absolute;inset:0";
}

function animateCount(el) {
  const target = parseInt(el.dataset.target, 10);
  const duration = 2000;
  const step = target / (duration / 16);
  let current = 0;
  const timer = setInterval(() => {
    current += step;
    if (current >= target) {
      el.textContent = target.toLocaleString();
      clearInterval(timer);
    } else {
      el.textContent = Math.floor(current).toLocaleString();
    }
  }, 16);
}

const observerOpts = { threshold: 0.15, rootMargin: "0px 0px -60px 0px" };

const fadeObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) entry.target.classList.add("visible");
  });
}, observerOpts);

document.querySelectorAll(".fade-up, .scroll-reveal").forEach(el => fadeObserver.observe(el));

document.querySelectorAll(".fade-up").forEach((el, i) => {
  el.style.transitionDelay = i * 0.1 + "s";
});

document.querySelectorAll(".scroll-reveal").forEach(el => {
  const siblings = el.parentElement.querySelectorAll(".scroll-reveal");
  const index = Array.from(siblings).indexOf(el);
  el.style.transitionDelay = index * 0.08 + "s";
});

const countObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.querySelectorAll(".countup").forEach(animateCount);
      countObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.3 });

document.querySelectorAll(".proof-grid, .hero-stats").forEach(section => countObserver.observe(section));

const snavLinks = document.querySelectorAll(".snav-link");
const sections = document.querySelectorAll("section[id]");
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const id = entry.target.getAttribute("id");
      snavLinks.forEach(link => {
        link.classList.toggle("active", link.getAttribute("href") === "#" + id);
      });
    }
  });
}, { threshold: 0.3 });
sections.forEach(s => sectionObserver.observe(s));
