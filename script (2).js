const langBtn = document.getElementById("langBtn");
const newsList = document.getElementById("newsList");
const newsStatus = document.getElementById("newsStatus");
const worksGrid = document.getElementById("worksGrid");
const worksNote = document.getElementById("worksNote");
const workModal = document.getElementById("workModal");
const workModalClose = document.getElementById("workModalClose");
const workModalImage = document.getElementById("workModalImage");
const workModalFallback = document.getElementById("workModalFallback");
const workModalCategory = document.getElementById("workModalCategory");
const workModalTitle = document.getElementById("workModalTitle");
const workModalDate = document.getElementById("workModalDate");
const workModalDesc = document.getElementById("workModalDesc");

const CATEGORIES = {
  drawing: { zh: "绘画", en: "Drawing" },
  environment: { zh: "环境设计", en: "Environmental Design" },
  graphic: { zh: "平面设计", en: "Graphic Design" },
  modeling: { zh: "3D建模", en: "3D Modeling" },
  tech: { zh: "技术项目", en: "Tech Project" }
};

let currentLang = "zh";
let newsData = null;
let portfolioData = null;
let activeWorkId = null;
let lastWorkId = null;

function applyLanguage() {
  document.documentElement.lang = currentLang === "zh" ? "zh-CN" : "en";

  document.querySelectorAll("[data-zh][data-en]").forEach(el => {
    el.innerHTML = el.dataset[currentLang];
  });
}

// 新闻仅显示已经审核并放入 news.json 的内容。
function renderNews() {
  if (!Array.isArray(newsData)) return;

  if (newsData.length === 0) {
    newsStatus.textContent = "暂无已审核新闻 / No approved stories yet.";
    return;
  }

  newsList.replaceChildren();
  newsStatus.textContent = "";

  newsData.forEach(item => {
    const article = document.createElement("article");
    article.className = "news-card";

    const tag = document.createElement("p");
    tag.className = "tag";
    tag.textContent = item.category || "DESIGN / TECH";

    const title = document.createElement("h3");
    title.textContent = currentLang === "zh"
      ? (item.title_zh || item.title || "")
      : (item.title_en || item.title || item.title_zh || "");

    const summary = document.createElement("p");
    summary.textContent = currentLang === "zh"
      ? (item.summary_zh || item.summary || "")
      : (item.summary_en || item.summary || item.summary_zh || "");

    article.append(tag, title, summary);

    if (item.url && /^https?:\/\//i.test(item.url)) {
      const link = document.createElement("a");
      link.href = item.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.className = "news-link";
      link.textContent = currentLang === "zh"
        ? "阅读原文 ↗" : "Read source ↗";
      article.append(link);
    }

    newsList.append(article);
  });
}

async function loadNews() {
  try {
    const response = await fetch("./news.json?time=" + Date.now());
    if (!response.ok) throw new Error("News file not found");

    const data = await response.json();
    newsData = Array.isArray(data) ? data : [];
    renderNews();
  } catch (error) {
    newsStatus.textContent =
      "新闻加载失败，请稍后再试 / Unable to load news. Please try again later.";
  }
}

function pickText(item, field) {
  const generic = typeof item[field] === "string" ? item[field].trim() : "";
  const zh = (typeof item[`${field}_zh`] === "string"
    ? item[`${field}_zh`].trim()
    : "") || generic;
  const en = (typeof item[`${field}_en`] === "string"
    ? item[`${field}_en`].trim()
    : "") || generic;
  return currentLang === "zh" ? (zh || en) : (en || zh);
}

function hasCategory(key) {
  return Object.prototype.hasOwnProperty.call(CATEGORIES, key);
}

function getCategory(key) {
  const name = typeof key === "string" ? key.trim() : "";

  if (hasCategory(name)) return CATEGORIES[name];

  return {
    zh: name || "作品",
    en: name ? name.toUpperCase() : "WORK"
  };
}

function isSafeCoverPath(path) {
  return typeof path === "string" &&
    /^images\/[^/\\?#%\u0000-\u001F]+\.(jpe?g|png|webp|gif)$/i.test(path);
}

function getVisibleWorks() {
  if (!Array.isArray(portfolioData)) return [];

  const seen = new Set();

  return portfolioData.filter(item => {
    if (!item || typeof item !== "object") return false;

    const id = typeof item.id === "string" ? item.id.trim() : "";
    if (!id || seen.has(id)) return false;

    seen.add(id);
    return true;
  });
}

// 作品数据为空时，保留 HTML 中的三个占位卡片。
function renderPortfolio() {
  const works = getVisibleWorks();

  if (works.length === 0) {
    worksNote.hidden = false;
    return;
  }

  worksNote.hidden = true;
  worksGrid.replaceChildren();

  works.forEach((item, index) => {
    const workId = item.id.trim();
    const categoryKey = typeof item.category === "string" ? item.category.trim() : "";
    const category = getCategory(categoryKey);
    const categoryClass = hasCategory(categoryKey) ? `work-${categoryKey}` : "work-tech";
    const title = pickText(item, "title") ||
      (currentLang === "zh" ? "未命名作品" : "Untitled");
    const description = pickText(item, "description");
    const date = typeof item.date === "string" && item.date.trim()
      ? item.date.trim()
      : "—";
    const cover = typeof item.cover === "string" ? item.cover.trim() : "";

    const article = document.createElement("article");
    article.className = "work-card";

    const imageWrap = document.createElement("div");
    imageWrap.className = `work-image ${categoryClass}`;

    const number = document.createElement("span");
    number.textContent = String(index + 1).padStart(2, "0");

    const fallback = document.createElement("div");
    fallback.className = "placeholder-art";
    fallback.textContent = title;
    fallback.hidden = true;

    if (isSafeCoverPath(cover)) {
      const img = document.createElement("img");
      img.alt = title;
      img.loading = "lazy";
      img.decoding = "async";
      img.addEventListener("load", () => {
        img.hidden = false;
        fallback.hidden = true;
      });
      img.addEventListener("error", () => {
        img.hidden = true;
        fallback.hidden = false;
      });
      img.src = cover;

      if (img.complete && img.naturalWidth === 0) {
        img.hidden = true;
        fallback.hidden = false;
      }

      imageWrap.append(img);
    } else {
      fallback.hidden = false;
    }

    imageWrap.append(fallback, number);

    const info = document.createElement("div");
    info.className = "work-info";

    const tag = document.createElement("p");
    tag.className = "tag";
    tag.textContent = `${category.en.toUpperCase()} / ${category.zh}`;

    const heading = document.createElement("h3");
    heading.textContent = title;

    info.append(tag, heading);

    if (description) {
      const desc = document.createElement("p");
      desc.className = "work-desc";
      desc.textContent = description;
      info.append(desc);
    }

    const dateEl = document.createElement("p");
    dateEl.className = "work-date";
    dateEl.textContent = `DATE / ${date}`;
    info.append(dateEl);

    const openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.className = "work-open";
    openBtn.dataset.id = workId;
    openBtn.setAttribute(
      "aria-label",
      currentLang === "zh" ? `查看作品：${title}` : `View work: ${title}`
    );

    article.append(imageWrap, info, openBtn);
    worksGrid.append(article);
  });
}

function fillWorkModal(item) {
  const category = getCategory(item.category);
  const title = pickText(item, "title") ||
    (currentLang === "zh" ? "未命名作品" : "Untitled");
  const description = pickText(item, "description");
  const date = typeof item.date === "string" && item.date.trim()
    ? item.date.trim()
    : "—";
  const cover = typeof item.cover === "string" ? item.cover.trim() : "";

  workModalCategory.textContent = `${category.en.toUpperCase()} / ${category.zh}`;
  workModalTitle.textContent = title;
  workModalDate.textContent =
    (currentLang === "zh" ? "创作时间 / " : "DATE / ") + date;
  workModalDesc.textContent = description;
  workModalDesc.hidden = !description;
  workModalFallback.textContent = title;

  if (isSafeCoverPath(cover)) {
    workModalImage.src = cover;
    workModalImage.alt = title;

    if (workModalImage.complete && workModalImage.naturalWidth === 0) {
      workModalImage.hidden = true;
      workModalFallback.hidden = false;
    } else {
      workModalImage.hidden = false;
      workModalFallback.hidden = true;
    }
  } else {
    workModalImage.removeAttribute("src");
    workModalImage.alt = "";
    workModalImage.hidden = true;
    workModalFallback.hidden = false;
  }
}

function openWork(id) {
  const item = getVisibleWorks().find(work => work.id.trim() === id);
  if (!item || typeof workModal.showModal !== "function") return;

  activeWorkId = id;
  lastWorkId = id;
  fillWorkModal(item);

  if (!workModal.open) {
    workModal.showModal();
  }

  document.body.classList.add("modal-open");
}

async function loadPortfolio() {
  try {
    const response = await fetch("./portfolio.json?time=" + Date.now());
    if (!response.ok) throw new Error("Portfolio file not found");

    const data = await response.json();
    portfolioData = Array.isArray(data) ? data : [];
    renderPortfolio();
  } catch (error) {
    portfolioData = [];
    renderPortfolio();
  }
}

langBtn.addEventListener("click", () => {
  currentLang = currentLang === "zh" ? "en" : "zh";
  applyLanguage();
  renderNews();
  renderPortfolio();

  if (workModal.open && activeWorkId) {
    const item = getVisibleWorks().find(work => work.id.trim() === activeWorkId);
    if (item) fillWorkModal(item);
  }
});

worksGrid.addEventListener("click", event => {
  const trigger = event.target.closest(".work-open");
  if (!trigger) return;
  openWork(trigger.dataset.id);
});

workModalClose.addEventListener("click", () => {
  workModal.close();
});

workModal.addEventListener("click", event => {
  if (event.target !== workModal) return;

  const rect = workModal.getBoundingClientRect();
  const outside =
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom;

  if (outside) workModal.close();
});

workModal.addEventListener("close", () => {
  document.body.classList.remove("modal-open");
  activeWorkId = null;

  const trigger = Array.from(worksGrid.querySelectorAll(".work-open"))
    .find(button => button.dataset.id === lastWorkId);

  if (trigger) trigger.focus();
});

workModalImage.addEventListener("load", () => {
  workModalImage.hidden = false;
  workModalFallback.hidden = true;
});

workModalImage.addEventListener("error", () => {
  workModalImage.hidden = true;
  workModalFallback.hidden = false;
});

loadNews();
loadPortfolio();
