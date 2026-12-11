const langBtn = document.getElementById("langBtn");
const newsList = document.getElementById("newsList");
const newsStatus = document.getElementById("newsStatus");

let currentLang = "zh";
let newsData = null;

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

langBtn.addEventListener("click", () => {
  currentLang = currentLang === "zh" ? "en" : "zh";
  applyLanguage();
  renderNews();
});

loadNews();
