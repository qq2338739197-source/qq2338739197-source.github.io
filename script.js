const langBtn = document.getElementById("langBtn");
const newsList = document.getElementById("newsList");
const newsStatus = document.getElementById("newsStatus");
const newsToolbar = document.getElementById("newsToolbar");
const newsCategoryFilters = document.getElementById("newsCategoryFilters");
const newsYearWrap = document.getElementById("newsYearWrap");
const newsYearFilter = document.getElementById("newsYearFilter");
const newsArchiveFooter = document.getElementById("newsArchiveFooter");
const newsLoadMore = document.getElementById("newsLoadMore");
const newsCount = document.getElementById("newsCount");
const newsModal = document.getElementById("newsModal");
const newsModalClose = document.getElementById("newsModalClose");
const newsModalCategory = document.getElementById("newsModalCategory");
const newsModalDate = document.getElementById("newsModalDate");
const newsModalTitle = document.getElementById("newsModalTitle");
const newsModalSummary = document.getElementById("newsModalSummary");
const newsModalContent = document.getElementById("newsModalContent");
const newsModalSource = document.getElementById("newsModalSource");
const newsModalLink = document.getElementById("newsModalLink");
const newsPlaceholder = newsList.querySelector(".news-card");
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

const NEWS_CATEGORIES = {
  ai: { zh: "人工智能", en: "AI" },
  frontier: { zh: "前沿科技", en: "Frontier Tech" },
  internet: { zh: "互联网产业", en: "Internet Industry" },
  environment: { zh: "环境设计与建筑设计", en: "Environment & Architecture" },
  global: { zh: "全球重大科技事件", en: "Global Tech Events" }
};

const NEWS_PAGE_SIZE = 6;

let currentLang = "zh";
let newsData = null;
let newsActiveCategory = "all";
let newsActiveYear = "all";
let newsVisibleCount = NEWS_PAGE_SIZE;
let activeNewsId = null;
let lastNewsId = null;
let portfolioData = null;
let activeWorkId = null;
let lastWorkId = null;

function applyLanguageTo(root) {
  root.querySelectorAll("[data-zh][data-en]").forEach(el => {
    el.innerHTML = el.dataset[currentLang];
  });
}

function applyLanguage() {
  document.documentElement.lang = currentLang === "zh" ? "zh-CN" : "en";
  applyLanguageTo(document);
}

// 新闻仅显示人工审核并放入 news.json 的内容。
function setNewsStatus(zh, en) {
  newsStatus.textContent = `${zh} / ${en}`;
}

function restoreNewsPlaceholder() {
  if (!newsPlaceholder) return;

  if (newsPlaceholder.parentNode !== newsList) {
    newsList.replaceChildren(newsPlaceholder);
  }

  applyLanguageTo(newsPlaceholder);
}

function getNewsCategory(key) {
  const name = typeof key === "string" ? key.trim() : "";

  if (Object.prototype.hasOwnProperty.call(NEWS_CATEGORIES, name)) {
    return NEWS_CATEGORIES[name];
  }

  return {
    zh: name || "资讯",
    en: name ? name.toUpperCase() : "NEWS"
  };
}

function formatNewsCategory(key) {
  const category = getNewsCategory(key);
  return `${category.en.toUpperCase()} / ${category.zh}`;
}

function getNewsTime(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return -Infinity;
  }

  const time = Date.parse(value + "T00:00:00");
  return Number.isNaN(time) ? -Infinity : time;
}

function getNewsYear(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? value.slice(0, 4)
    : "";
}

function isSafeNewsUrl(url) {
  if (typeof url !== "string" || !url.trim()) return false;

  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch (error) {
    return false;
  }
}

function getVisibleNews() {
  if (!Array.isArray(newsData)) return [];

  const seen = new Set();
  const list = [];

  newsData.forEach((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return;

    const rawId = typeof item.id === "string" ? item.id.trim() : "";
    const baseId = rawId || `news-auto-${index + 1}`;
    let id = baseId;
    let suffix = 2;

    while (seen.has(id)) {
      id = `${baseId}-${suffix}`;
      suffix += 1;
    }

    seen.add(id);

    const date = typeof item.date === "string" ? item.date.trim() : "";
    const time = getNewsTime(date);

    list.push({
      ...item,
      id,
      _newsDate: date,
      _newsTime: time,
      _newsOrder: index
    });
  });

  list.sort((a, b) => {
    if (a._newsTime !== b._newsTime) return b._newsTime - a._newsTime;
    return a._newsOrder - b._newsOrder;
  });

  return list;
}

function renderNewsControls(allNews) {
  if (
    newsActiveCategory !== "all" &&
    !Object.prototype.hasOwnProperty.call(NEWS_CATEGORIES, newsActiveCategory)
  ) {
    newsActiveCategory = "all";
  }

  newsCategoryFilters.replaceChildren();
  ["all", ...Object.keys(NEWS_CATEGORIES)].forEach(key => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "news-filter-btn";
    button.dataset.newsCategory = key;
    button.setAttribute("aria-pressed", String(newsActiveCategory === key));
    button.textContent = key === "all"
      ? (currentLang === "zh" ? "全部" : "All")
      : NEWS_CATEGORIES[key][currentLang];
    newsCategoryFilters.append(button);
  });
  newsCategoryFilters.setAttribute(
    "aria-label",
    currentLang === "zh" ? "新闻分类筛选" : "Filter news by category"
  );

  const years = Array.from(new Set(
    allNews.map(item => getNewsYear(item._newsDate)).filter(Boolean)
  )).sort().reverse();

  if (!years.includes(newsActiveYear)) {
    newsActiveYear = "all";
  }

  newsYearFilter.replaceChildren();
  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.textContent = currentLang === "zh" ? "全部年份" : "All years";
  newsYearFilter.append(allOption);

  years.forEach(year => {
    const option = document.createElement("option");
    option.value = year;
    option.textContent = year;
    newsYearFilter.append(option);
  });

  newsYearFilter.value = newsActiveYear;
  newsYearWrap.hidden = years.length === 0;
  newsToolbar.hidden = false;
}

function createNewsCard(item) {
  const article = document.createElement("article");
  article.className = "news-card";

  const meta = document.createElement("div");
  meta.className = "news-meta";

  const tag = document.createElement("p");
  tag.className = "tag news-tag";
  tag.textContent = formatNewsCategory(item.category);
  meta.append(tag);

  if (item._newsDate) {
    const date = document.createElement("time");
    date.className = "news-date";
    if (item._newsTime !== -Infinity) date.dateTime = item._newsDate;
    date.textContent = item._newsDate;
    meta.append(date);
  }

  const title = document.createElement("h3");
  title.textContent = pickText(item, "title") ||
    (currentLang === "zh" ? "未命名资讯" : "Untitled story");

  const summaryText = pickText(item, "summary");

  const footer = document.createElement("div");
  footer.className = "news-footer";

  const sourceText = pickText(item, "source");
  if (sourceText) {
    const source = document.createElement("span");
    source.className = "news-source";
    source.textContent =
      (currentLang === "zh" ? "来源：" : "Source: ") + sourceText;
    footer.append(source);
  }

  const actions = document.createElement("div");
  actions.className = "news-actions";

  const detailButton = document.createElement("button");
  detailButton.type = "button";
  detailButton.className = "news-detail-btn";
  detailButton.dataset.newsId = item.id;
  detailButton.textContent = currentLang === "zh" ? "查看详情" : "Read more";
  detailButton.setAttribute(
    "aria-label",
    currentLang === "zh"
      ? `查看详情：${title.textContent}`
      : `Read more: ${title.textContent}`
  );
  actions.append(detailButton);

  const url = typeof item.url === "string" ? item.url.trim() : "";
  if (isSafeNewsUrl(url)) {
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "news-link";
    link.textContent = currentLang === "zh" ? "阅读原文 ↗" : "Read original ↗";
    actions.append(link);
  }

  footer.append(actions);
  article.append(meta, title);

  if (summaryText) {
    const summary = document.createElement("p");
    summary.className = "news-summary";
    summary.textContent = summaryText;
    article.append(summary);
  }

  article.append(footer);
  return article;
}

function renderNews() {
  if (!Array.isArray(newsData)) return;

  if (newsData.length === 0) {
    restoreNewsPlaceholder();
    newsToolbar.hidden = true;
    newsArchiveFooter.hidden = true;
    setNewsStatus("暂无已发布资讯", "No published stories yet.");
    return;
  }

  const allNews = getVisibleNews();

  if (allNews.length === 0) {
    restoreNewsPlaceholder();
    newsToolbar.hidden = true;
    newsArchiveFooter.hidden = true;
    setNewsStatus("新闻数据格式异常，暂无法显示", "Unable to display news: invalid data.");
    return;
  }

  renderNewsControls(allNews);
  newsStatus.textContent = "";

  const filteredNews = allNews.filter(item => {
    const categoryKey = typeof item.category === "string" ? item.category.trim() : "";
    const matchesCategory = newsActiveCategory === "all" || categoryKey === newsActiveCategory;
    const matchesYear = newsActiveYear === "all" || getNewsYear(item._newsDate) === newsActiveYear;
    return matchesCategory && matchesYear;
  });

  if (filteredNews.length === 0) {
    const emptyCard = document.createElement("article");
    emptyCard.className = "news-card news-empty-card";

    const message = document.createElement("p");
    message.textContent = currentLang === "zh"
      ? "当前筛选条件下暂无资讯。"
      : "No stories match the current filters.";
    emptyCard.append(message);
    newsList.replaceChildren(emptyCard);
    newsArchiveFooter.hidden = true;
    return;
  }

  const shown = Math.min(newsVisibleCount, filteredNews.length);
  newsList.replaceChildren();

  filteredNews.slice(0, shown).forEach(item => {
    newsList.append(createNewsCard(item));
  });

  newsArchiveFooter.hidden = false;
  newsCount.textContent = currentLang === "zh"
    ? `已显示 ${shown} / ${filteredNews.length} 条`
    : `Showing ${shown} of ${filteredNews.length}`;
  newsLoadMore.hidden = shown >= filteredNews.length;
  newsLoadMore.textContent = currentLang === "zh" ? "加载更多" : "Load more";
}

function fillNewsModal(item) {
  newsModalCategory.textContent = formatNewsCategory(item.category);

  if (item._newsDate) {
    newsModalDate.hidden = false;
    if (item._newsTime !== -Infinity) {
      newsModalDate.dateTime = item._newsDate;
    } else {
      newsModalDate.removeAttribute("datetime");
    }
    newsModalDate.textContent = item._newsDate;
  } else {
    newsModalDate.hidden = true;
    newsModalDate.removeAttribute("datetime");
    newsModalDate.textContent = "";
  }

  const title = pickText(item, "title") ||
    (currentLang === "zh" ? "未命名资讯" : "Untitled story");
  newsModalTitle.textContent = title;

  const summaryText = pickText(item, "summary");
  newsModalSummary.textContent = summaryText;
  newsModalSummary.hidden = !summaryText;

  const paragraphs = pickParagraphs(item, "content");
  newsModalContent.replaceChildren();

  if (paragraphs.length > 0) {
    paragraphs.forEach(text => {
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      newsModalContent.append(paragraph);
    });
    newsModalContent.hidden = false;
  } else {
    newsModalContent.hidden = true;
  }

  const sourceText = pickText(item, "source");
  if (sourceText) {
    newsModalSource.textContent =
      (currentLang === "zh" ? "来源：" : "Source: ") + sourceText;
    newsModalSource.hidden = false;
  } else {
    newsModalSource.textContent = "";
    newsModalSource.hidden = true;
  }

  const url = typeof item.url === "string" ? item.url.trim() : "";
  if (isSafeNewsUrl(url)) {
    newsModalLink.href = url;
    newsModalLink.textContent = currentLang === "zh" ? "阅读原文 ↗" : "Read original ↗";
    newsModalLink.hidden = false;
  } else {
    newsModalLink.removeAttribute("href");
    newsModalLink.textContent = "";
    newsModalLink.hidden = true;
  }
}

function openNews(id) {
  const item = getVisibleNews().find(news => news.id === id);
  if (!item || typeof newsModal.showModal !== "function") return;

  activeNewsId = id;
  lastNewsId = id;
  fillNewsModal(item);

  if (!newsModal.open) {
    newsModal.showModal();
  }

  document.body.classList.add("modal-open");
}

async function loadNews() {
  setNewsStatus("新闻加载中", "Loading news...");

  try {
    const response = await fetch("./news.json?time=" + Date.now());
    if (!response.ok) throw new Error("News file not found");

    const data = await response.json();

    if (!Array.isArray(data)) {
      newsData = null;
      restoreNewsPlaceholder();
      newsToolbar.hidden = true;
      newsArchiveFooter.hidden = true;
      setNewsStatus("新闻数据格式异常，暂无法显示", "Unable to display news: invalid data.");
      return;
    }

    newsData = data;
    renderNews();
  } catch (error) {
    newsData = null;
    restoreNewsPlaceholder();
    newsToolbar.hidden = true;
    newsArchiveFooter.hidden = true;
    setNewsStatus("新闻加载失败，请稍后再试", "Unable to load news. Please try again later.");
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

function pickParagraphs(item, field) {
  const toParagraphs = value => {
    if (Array.isArray(value)) {
      return value
        .filter(part => typeof part === "string" && part.trim())
        .map(part => part.trim());
    }

    if (typeof value === "string" && value.trim()) {
      return value
        .split(/\n\s*\n/)
        .map(part => part.trim())
        .filter(Boolean);
    }

    return [];
  };

  const generic = toParagraphs(item[field]);
  const zh = toParagraphs(item[`${field}_zh`]);
  const en = toParagraphs(item[`${field}_en`]);
  const resolvedZh = zh.length ? zh : (generic.length ? generic : en);
  const resolvedEn = en.length ? en : (generic.length ? generic : zh);

  return currentLang === "zh" ? resolvedZh : resolvedEn;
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

  if (newsModal.open && activeNewsId) {
    const item = getVisibleNews().find(news => news.id === activeNewsId);
    if (item) fillNewsModal(item);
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

newsCategoryFilters.addEventListener("click", event => {
  const button = event.target.closest("[data-news-category]");
  if (!button) return;

  newsActiveCategory = button.dataset.newsCategory;
  newsVisibleCount = NEWS_PAGE_SIZE;
  renderNews();

  const activeButton = newsCategoryFilters.querySelector('[aria-pressed="true"]');
  if (activeButton) activeButton.focus();
});

newsYearFilter.addEventListener("change", () => {
  newsActiveYear = newsYearFilter.value || "all";
  newsVisibleCount = NEWS_PAGE_SIZE;
  renderNews();
});

newsLoadMore.addEventListener("click", () => {
  newsVisibleCount += NEWS_PAGE_SIZE;
  renderNews();
});

newsList.addEventListener("click", event => {
  const trigger = event.target.closest(".news-detail-btn");
  if (!trigger) return;
  openNews(trigger.dataset.newsId);
});

newsModalClose.addEventListener("click", () => {
  newsModal.close();
});

newsModal.addEventListener("click", event => {
  if (event.target !== newsModal) return;

  const rect = newsModal.getBoundingClientRect();
  const outside =
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom;

  if (outside) newsModal.close();
});

newsModal.addEventListener("close", () => {
  document.body.classList.remove("modal-open");
  activeNewsId = null;

  const trigger = Array.from(newsList.querySelectorAll(".news-detail-btn"))
    .find(button => button.dataset.newsId === lastNewsId);

  if (trigger) trigger.focus();
});

loadNews();
loadPortfolio();
