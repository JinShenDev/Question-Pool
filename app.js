const state = {
  data: null,
  filters: {
    level: "全部",
    direction: "全部",
    query: "",
  },
  likedIds: new Set(),
  selectedIds: new Set(),
  factories: [],
  activeFactoryId: "",
  comparisonFactoryIds: new Set(),
  activeMapChip: "",
  mapSelectionKey: "",
  thinkingScores: {},
  thinkingAssistantOpen: false,
  thinkingCurrentId: "",
  thinkingFinished: false,
};

const MAX_SELECTED_QUESTIONS = 5;
const FACTORY_STORAGE_KEY = "ewb-question-pool-v3-factories";
const levelOrder = ["L4", "L3", "L2", "L1"];
const foundationOrder = ["F-HS", "F-GR", "F-PAY"];
const levelNames = {
  "F-HS": "基柱-健康与安全",
  "F-GR": "基柱-公平与申诉",
  "F-PAY": "基柱-薪酬水平",
  L1: "基础需求",
  L2: "被赋能与支持",
  L3: "归属与尊重",
  L4: "成长与未来感",
};

const palette = {
  "F-HS": { bg: "#EDEAE3", fg: "#44423C" },
  "F-GR": { bg: "#EDEAE3", fg: "#44423C" },
  "F-PAY": { bg: "#EDEAE3", fg: "#44423C" },
  L1: { bg: "#E6F1FB", fg: "#0C447C" },
  L2: { bg: "#E1F5EE", fg: "#0F6E56" },
  L3: { bg: "#FAEEDA", fg: "#854F0B" },
  L4: { bg: "#FBEAF0", fg: "#993556" },
};

const measurementQuestions = [
  { qid: "Q2", intent: "工厂持续改进感知", level: "L4" },
  { qid: "Q3", intent: "技能成长价值认同", level: "L4" },
  { qid: "Q10", intent: "工作中有好工友", level: "L3" },
  { qid: "Q12", intent: "可以提出改进建议", level: "L3" },
  { qid: "Q14", intent: "感受到公平与尊重", level: "L3" },
  { qid: "Q20", intent: "意见建议被重视", level: "L3" },
  { qid: "Q4", intent: "主管协助解决难题", level: "L2" },
  { qid: "Q5", intent: "管理层现场可见度", level: "L2" },
  { qid: "Q13", intent: "及时收到改进反馈", level: "L2" },
  { qid: "Q6", intent: "工作压力可接受", level: "L1" },
  { qid: "Q15", intent: "清楚主管的期望", level: "L1" },
  { qid: "Q7", intent: "员工很少生病", level: "F-HS", direction: "健康与安全" },
  { qid: "Q8", intent: "工作场所不损健康", level: "F-HS", direction: "健康与安全" },
  { qid: "Q9", intent: "心理健康资源可及", level: "F-HS", direction: "健康与安全" },
  { qid: "Q11", intent: "主管每日谈安全", level: "F-HS", direction: "健康与安全" },
  { qid: "Q16", intent: "性骚扰事件感知", level: "F-GR", direction: "公平与申诉" },
  { qid: "Q17", intent: "知道如何申诉", level: "F-GR", direction: "公平与申诉" },
  { qid: "Q18", intent: "申诉流程公平可信", level: "F-GR", direction: "公平与申诉" },
  { qid: "Q19", intent: "申诉身份受保密", level: "F-GR", direction: "公平与申诉" },
  { qid: "Q21", intent: "基本需求无需加班", level: "F-PAY", direction: "薪酬水平" },
  { qid: "Q22", intent: "薪酬具竞争力", level: "F-PAY", direction: "薪酬水平" },
  { qid: "Q23", intent: "了解薪酬计算方式", level: "F-PAY", direction: "薪酬水平" },
  { qid: "Q1", intent: "了解EWB上次结果", level: "OTHER" },
];

const measurementLevelMeta = {
  L4: { name: "Level 4  成长与发展", desc: "我能在这里成长吗？学习机会、技能积累、个人价值实现", bg: "#FBEAF0", fg: "#993556", chip: "#D4537E" },
  L3: { name: "Level 3  归属与尊重", desc: "我在这里有归属感吗？意见被倾听、公平对待、团队连结", bg: "#FAEEDA", fg: "#854F0B", chip: "#C97A2A" },
  L2: { name: "Level 2  被赋能与支持", desc: "我能（被赋能）做出贡献吗？主管支持、认可反馈、协作顺畅", bg: "#E6F1FB", fg: "#185FA5", chip: "#2B7CD3" },
  L1: { name: "Level 1  基础需求", desc: "我知道做什么吗？我有资源吗？期望清晰、工作条件保障", bg: "#E1F5EE", fg: "#0F6E56", chip: "#1D9E75" },
  F: { name: "基柱 Foundation", desc: "保健因素底线——缺失时员工产生不满，满足时员工“没有不满意”，但不会因此产生敬业度", bg: "#F0EFED", fg: "#44423C", chip: "#6B6860" },
};

const els = {
  statQuestionCount: document.querySelector("#statQuestionCount"),
  statDirectionCount: document.querySelector("#statDirectionCount"),
  searchInput: document.querySelector("#searchInput"),
  resetFilters: document.querySelector("#resetFilters"),
  levelFilters: document.querySelector("#levelFilters"),
  directionFilters: document.querySelector("#directionFilters"),
  directionGroups: document.querySelector("#directionGroups"),
  activeSummary: document.querySelector("#activeSummary"),
  cardsView: document.querySelector("#cardsView"),
  pyramidView: document.querySelector("#pyramidView"),
  questionTray: document.querySelector("#questionTray"),
  thinkingAssistant: document.querySelector("#thinkingAssistant"),
  measurementMap: document.querySelector("#measurementMap"),
  clearSelection: document.querySelector("#clearSelection"),
  dialog: document.querySelector("#questionDialog"),
  dialogContent: document.querySelector("#dialogContent"),
  closeDialog: document.querySelector("#closeDialog"),
};

init();

async function init() {
  state.data = window.EWB_DATA;
  if (!state.data) {
    els.directionGroups.innerHTML = `<div class="empty-state">数据文件未加载，请确认 data/ewb-data.js 与 index.html 位于同一项目文件夹。</div>`;
    return;
  }
  restoreFactories();
  bindEvents();
  renderAll();
}

function bindEvents() {
  els.searchInput.addEventListener("input", (event) => {
    state.filters.query = event.target.value.trim();
    renderCards();
    renderActiveSummary();
  });

  els.resetFilters.addEventListener("click", () => {
    state.filters = { level: "全部", direction: "全部", query: "" };
    els.searchInput.value = "";
    renderFilters();
    renderCards();
    renderActiveSummary();
  });

  els.clearSelection.addEventListener("click", () => {
    state.likedIds.clear();
    state.selectedIds.clear();
    renderCards();
    renderPyramid();
  });

  els.closeDialog.addEventListener("click", () => els.dialog.close());
  els.dialog.addEventListener("click", (event) => {
    if (event.target === els.dialog) els.dialog.close();
  });

  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((item) => item.classList.remove("is-active"));
      tab.classList.add("is-active");
      const view = tab.dataset.view;
      els.cardsView.classList.toggle("is-active", view === "cards");
      els.pyramidView.classList.toggle("is-active", view === "pyramid");
    });
  });
}

function renderAll() {
  const confirmedAndCandidate = state.data.customQuestions.length;
  const directionCount = state.data.directions.length;
  els.statQuestionCount.textContent = confirmedAndCandidate;
  els.statDirectionCount.textContent = directionCount;
  renderFilters();
  renderCards();
  renderActiveSummary();
  renderPyramid();
}

function renderFilters() {
  const levels = ["全部", ...foundationOrder, "L1", "L2", "L3", "L4"];
  els.levelFilters.innerHTML = levels
    .map((level) => {
      const active = state.filters.level === level ? " is-active" : "";
      const label = level.startsWith("F-") ? level.replace("F-", "F·") : level;
      return `<button class="chip${active}" type="button" data-level="${escapeHtml(level)}">${escapeHtml(label)}</button>`;
    })
    .join("");

  els.levelFilters.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      state.filters.level = button.dataset.level;
      renderFilters();
      renderCards();
      renderActiveSummary();
    });
  });

  const directions = ["全部", ...state.data.directions.map((item) => item["方向名称"])];
  els.directionFilters.innerHTML = directions
    .map((directionName) => {
      const direction = state.data.directions.find((item) => item["方向名称"] === directionName);
      const active = state.filters.direction === directionName ? " is-active" : "";
      const count = direction ? `${direction["题目数量"]}题` : `${state.data.customQuestions.length}题`;
      const vote = direction ? direction["NIKE LC调研投票占比"] : "全部方向";
      return `
        <button class="direction-filter${active}" type="button" data-direction="${escapeAttr(directionName)}">
          <strong>${escapeHtml(directionName)}</strong>
          <small>${escapeHtml(count)}</small>
          <span>${escapeHtml(vote)}</span>
        </button>
      `;
    })
    .join("");

  els.directionFilters.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      state.filters.direction = button.dataset.direction;
      renderFilters();
      renderCards();
      renderActiveSummary();
    });
  });
}

function renderCards() {
  const filtered = getFilteredQuestions();
  const grouped = groupByDirection(filtered);

  if (!filtered.length) {
    const selectedDirection = state.data.directions.find((item) => item["方向名称"] === state.filters.direction);
    if (selectedDirection) {
      els.directionGroups.innerHTML = renderDirectionGroup(selectedDirection["方向名称"], []);
      return;
    }
    els.directionGroups.innerHTML = `<div class="empty-state">没有匹配的题目。可以放宽筛选条件再看。</div>`;
    return;
  }

  els.directionGroups.innerHTML = grouped
    .map(([directionName, questions]) => renderDirectionGroup(directionName, questions))
    .join("");

  els.directionGroups.querySelectorAll("[data-open-question]").forEach((button) => {
    button.addEventListener("click", () => openQuestion(button.dataset.openQuestion));
  });

  els.directionGroups.querySelectorAll("[data-toggle-like]").forEach((button) => {
    button.addEventListener("click", () => toggleLike(button.dataset.toggleLike));
  });
}

function renderDirectionGroup(directionName, questions) {
  const direction = state.data.directions.find((item) => item["方向名称"] === directionName);
  const level = direction?.["所属层级"] || questions[0]?.["层级"] || "";
  const color = palette[level] || { bg: "#eef2f5", fg: "#344054" };
  const vote = String(direction?.["NIKE LC调研投票占比"] || "");
  const percent = parseInt(vote, 10);
  const meter = Number.isFinite(percent)
    ? `<div class="meter-track"><div class="meter-fill" style="width:${percent}%"></div></div>`
    : `<div class="meter-track"><div class="meter-fill" style="width:0"></div></div>`;

  return `
    <article class="direction-group">
      <div class="direction-head" style="border-left-color:${color.fg}">
        <div>
          <div class="meta-row">
            <span class="badge ${level.toLowerCase()}">${escapeHtml(getLevelLabel(level, direction))}</span>
            <span class="meta-pill">${escapeHtml(direction?.["题目数量"] ?? questions.length)}题</span>
          </div>
          <h2>${escapeHtml(directionName)}</h2>
          <p>${escapeHtml(direction?.["方向定位说明"] || "暂无方向说明")}</p>
        </div>
        <div class="vote-meter">
          <span>NIKE LC 调研投票：${escapeHtml(vote || "暂无")}</span>
          ${meter}
        </div>
      </div>
      <div class="question-grid">
        ${
          questions.length
            ? questions.map(renderQuestionCard).join("")
            : `<div class="empty-state">${escapeHtml(direction?.["包含题号"] || "（待设计）")}：该方向暂无已录入题目，按原始数据保留待定状态。</div>`
        }
      </div>
    </article>
  `;
}

function renderQuestionCard(question) {
  const level = question["层级"];
  const relation = question["与EWB7关系类型"] || "待补充";
  const status = question["设计状态"] || "待定";
  const candidate = status === "候选" ? " is-candidate" : "";
  const liked = state.likedIds.has(question["题目编号"]);
  const likeClass = liked ? " is-liked" : "";
  const title = liked ? "取消喜欢" : "点亮喜欢";
  return `
    <article class="question-card${candidate}">
      <div class="card-top">
        <span class="badge ${level.toLowerCase()}">${escapeHtml(question["题目编号"])}</span>
        <button class="heart-button${likeClass}" type="button" data-toggle-like="${escapeAttr(question["题目编号"])}" aria-pressed="${liked}" title="${escapeAttr(title)}">
          <span aria-hidden="true">❤️</span>
        </button>
      </div>
      <blockquote>${escapeHtml(question["题目内容"])}</blockquote>
      <p class="intent-line">${escapeHtml(question["问题意图"] || "问题意图待补充")}</p>
      <div class="meta-row">
        <span class="meta-pill">${escapeHtml(question["题型"])}</span>
        <span class="meta-pill">${escapeHtml(relation)}</span>
        <span class="meta-pill ${question["适用被调对象"] === "仅Team Member" ? "audience-limited" : ""}">${escapeHtml(question["适用被调对象"] || "适用对象待补充")}</span>
        ${question["关联EWB7题号"] ? `<span class="meta-pill">关联 ${escapeHtml(question["关联EWB7题号"])}</span>` : ""}
      </div>
      <p>${escapeHtml(question["出题场景"])}</p>
      <button class="card-action" type="button" data-open-question="${escapeAttr(question["题目编号"])}">查看诊断逻辑</button>
    </article>
  `;
}

function toggleLike(id) {
  if (state.likedIds.has(id)) {
    state.likedIds.delete(id);
    state.selectedIds.delete(id);
  } else {
    state.likedIds.add(id);
  }
  renderCards();
  renderPyramid();
}

function renderActiveSummary() {
  const count = getFilteredQuestions().length;
  const level = state.filters.level === "全部" ? "全部层级" : getLevelLabel(state.filters.level);
  const direction = state.filters.direction === "全部" ? "全部方向" : state.filters.direction;
  els.activeSummary.innerHTML = `
    <strong>${count} 道题</strong>
    <span>${escapeHtml(level)} · ${escapeHtml(direction)}</span>
  `;
}

function openQuestion(id) {
  const question = getQuestion(id);
  if (!question) return;

  const relatedQuestions = question["同方向关联题号列表"].map(getQuestion).filter(Boolean);
  const ewbQuestions = question["关联EWB7题号列表"].map((qid) => state.data.ewb7QuestionMap[qid]).filter(Boolean);
  const isMulti = question["题型"].includes("多选");
  const color = palette[question["层级"]] || { bg: "#eef2f5", fg: "#344054" };

  els.dialogContent.innerHTML = `
    <div class="dialog-hero" style="background:${color.fg}">
      <div class="meta-row">
        <span class="badge" style="background:${color.bg};color:${color.fg}">${escapeHtml(question["题目编号"])}</span>
        <span class="badge" style="background:rgba(255,255,255,.18);color:#fff">${escapeHtml(getLevelLabel(question["层级"], question))}</span>
        <span class="badge" style="background:rgba(255,255,255,.18);color:#fff">${escapeHtml(question["题型"])}</span>
        <span class="badge" style="background:rgba(255,255,255,.18);color:#fff">${escapeHtml(question["适用被调对象"] || "适用对象待补充")}</span>
        <span class="badge" style="background:rgba(255,255,255,.18);color:#fff">${escapeHtml(question["方向名称"])}</span>
      </div>
      <h2>${escapeHtml(question["题目内容"])}</h2>
    </div>
    <div class="dialog-body">
      <div class="detail-grid">
        <section class="detail-block">
          <h3>问题意图</h3>
          <p>${escapeHtml(question["问题意图"] || "问题意图待补充")}</p>
        </section>
        <section class="detail-block ${question["适用被调对象"] === "仅Team Member" ? "audience-warning" : ""}">
          <h3>适用被调对象</h3>
          <p>${escapeHtml(question["适用被调对象"] || "适用对象待补充")}</p>
        </section>
        <section class="detail-block">
          <h3>出题场景</h3>
          <p>${escapeHtml(question["出题场景"])}</p>
        </section>
        <section class="detail-block">
          <h3>低分归因维度</h3>
          <p>${formatPipes(question["低分归因维度"])}</p>
        </section>
        <section class="detail-block full">
          <h3>低分时指向的可管理行为</h3>
          <p>${escapeHtml(question["低分行动建议"])}</p>
        </section>
        <section class="detail-block full">
          <h3>与 EWB7 的关联关系</h3>
          ${renderEwbRelation(question, ewbQuestions)}
        </section>
        ${isMulti ? renderMultiSelectOptions(question["题目编号"]) : ""}
        <section class="detail-block full">
          <h3>同方向关联</h3>
          ${renderRelated(relatedQuestions)}
        </section>
        ${question["备注"] ? `<section class="detail-block full"><h3>备注</h3><p>${escapeHtml(question["备注"])}</p></section>` : ""}
      </div>
      <p class="source-note">数据来自 EWB_Custom_Question_Pool.xlsx 与 ewb7_original_23_questions.json。当前“已确认”表示结构/构念逻辑确认，文字仍可替换。</p>
    </div>
  `;

  els.dialog.showModal();
}

function renderEwbRelation(question, ewbQuestions) {
  const relationText = `<p><strong>${escapeHtml(question["与EWB7关系类型"])}</strong>：${escapeHtml(question["关联说明"] || "暂无关联说明")}</p>`;
  if (!question["关联EWB7题号列表"].length) {
    return `${relationText}<p class="source-note">该题未填写具体关联题号，按原始数据呈现。</p>`;
  }
  const list = ewbQuestions.length
    ? `<div class="ewb-list">${ewbQuestions
        .map(
          (item) => `
            <div class="ewb-item">
              <strong>${escapeHtml(item["题号"])} · ${escapeHtml(item["层级归属"])}</strong>
              <p><b>问题意图：</b>${escapeHtml(item["问题意图"] || "未提供")}</p>
              <p>${escapeHtml(item["题目"])}</p>
            </div>
          `,
        )
        .join("")}</div>`
    : `<p class="source-note">关联题号未在 EWB7 原题 JSON 中找到，按缺失状态呈现。</p>`;
  return `${relationText}${list}`;
}

function renderMultiSelectOptions(questionId) {
  const options = state.data.multiSelectOptions.filter((option) => option["题目编号"] === questionId);
  const grouped = groupBy(options, (option) => option["所属维度"]);
  return `
    <section class="detail-block full">
      <h3>多选项分类与责任方</h3>
      <div class="option-groups">
        ${Array.from(grouped.entries())
          .map(([dimension, items]) => {
            const owner = items[0]?.["维度责任方"] || "";
            return `
              <div class="option-group">
                <strong>${escapeHtml(dimension)} · ${escapeHtml(owner)}</strong>
                <div class="option-grid">
                  ${items
                    .map(
                      (item) => `
                        <div class="option-item">
                          <strong>${escapeHtml(item["选项编号"])}</strong>
                          <span>${escapeHtml(item["选项内容"])}</span>
                        </div>
                      `,
                    )
                    .join("")}
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    </section>
  `;
}

function renderRelated(relatedQuestions) {
  if (!relatedQuestions.length) {
    return `<p>无同方向关联题，按原始数据呈现。</p>`;
  }
  return `
    <div class="related-list">
      ${relatedQuestions
        .map(
          (item) => `
            <button class="related-item" type="button" onclick="window.__openQuestion('${escapeAttr(item["题目编号"])}')">
              <strong>${escapeHtml(item["题目编号"])} · ${escapeHtml(item["方向名称"])}</strong>
              <p>${escapeHtml(item["题目内容"])}</p>
            </button>
          `,
        )
        .join("")}
    </div>
  `;
}

window.__openQuestion = (id) => {
  els.dialog.close();
  requestAnimationFrame(() => openQuestion(id));
};

function renderPyramid() {
  renderQuestionTray();
  renderThinkingAssistant();
  renderMeasurementMap();
}

function attachDropHandlers(root) {
  root.querySelectorAll("[data-drop-level], [data-zone-level]").forEach((zone) => {
    zone.addEventListener("dragover", (event) => {
      event.preventDefault();
      zone.classList.add("is-over");
    });
    zone.addEventListener("dragleave", () => zone.classList.remove("is-over"));
    zone.addEventListener("drop", (event) => {
      event.preventDefault();
      zone.classList.remove("is-over");
      const id = event.dataTransfer.getData("text/plain");
      const question = getQuestion(id);
      const targetLevel = zone.dataset.dropLevel || zone.dataset.zoneLevel;
      if (question?.["层级"] === targetLevel) {
        trySelectQuestion(id);
        renderPyramid();
      }
    });
  });
}

function renderQuestionTray() {
  const likedQuestions = getLikedQuestions();
  const atLimit = state.selectedIds.size >= MAX_SELECTED_QUESTIONS;
  const items = likedQuestions
    .map((question) => renderTrayItem(question, atLimit))
    .join("");

  els.questionTray.innerHTML = `
    ${likedQuestions.length ? `<div class="tray-status"><span>已点亮 ${likedQuestions.length} 道</span><strong>已加入 ${state.selectedIds.size} / ${MAX_SELECTED_QUESTIONS}</strong></div>` : ""}
    ${items || `
      <div class="empty-liked">
        <strong>还没有点亮题目</strong>
        <p>在单题卡片中点击 ❤️ 后，题目会出现在这里。</p>
      </div>
    `}
  `;

  els.questionTray.querySelectorAll("[data-tray-id]").forEach((item) => {
    item.addEventListener("click", () => {
      const id = item.dataset.trayId;
      if (item.classList.contains("is-blocked")) return;
      if (state.selectedIds.has(id)) state.selectedIds.delete(id);
      else trySelectQuestion(id);
      renderPyramid();
    });
  });

  els.questionTray.querySelectorAll("[data-tray-id]").forEach((item) => {
    item.addEventListener("dragstart", (event) => {
      event.dataTransfer.setData("text/plain", item.dataset.trayId);
    });
  });
}

function renderTrayItem(question, atLimit) {
  const qid = question["题目编号"];
  const isSelected = state.selectedIds.has(qid);
  const blocked = atLimit && !isSelected;
  return `
    <article class="tray-item${isSelected ? " is-selected" : ""}${blocked ? " is-blocked" : ""}" data-tray-id="${escapeAttr(qid)}" draggable="${!blocked}" aria-disabled="${blocked}">
      <strong>${escapeHtml(qid)} · ${escapeHtml(question["方向名称"])}</strong>
      <span>${escapeHtml(question["题目内容"])}</span>
      <small>${isSelected ? "已加入测量地图；再次点击可移除" : blocked ? "已达到 5 道题上限" : "点击加入测量地图，或拖入对应层级"}</small>
    </article>
  `;
}

const THINKING_DIMENSIONS = [
  { key: "d1", label: "可管理性", prompt: "得分低了，我们知道接下来该做些什么吗？" },
  { key: "d2", label: "业务优先级", prompt: "今年公司业务的核心关注是什么？有没有资源用于改善？" },
  { key: "d3", label: "个人共鸣度", prompt: "感同身受，这个问题对于现场员工的日常工作体验影响大吗？" },
];

function renderThinkingAssistant() {
  const root = els.thinkingAssistant;
  const likedQuestions = getLikedQuestions();
  if (!root) return;
  if (!likedQuestions.length) {
    root.innerHTML = "";
    state.thinkingCurrentId = "";
    state.thinkingFinished = false;
    return;
  }

  const likedIds = new Set(likedQuestions.map((question) => question["题目编号"]));
  Object.keys(state.thinkingScores).forEach((qid) => {
    if (!likedIds.has(qid)) delete state.thinkingScores[qid];
  });
  if (!likedIds.has(state.thinkingCurrentId)) state.thinkingCurrentId = likedQuestions[0]["题目编号"];

  const completedCount = likedQuestions.filter((question) => hasThinkingScore(question["题目编号"])).length;
  const currentQuestion = likedQuestions.find((question) => question["题目编号"] === state.thinkingCurrentId) || likedQuestions[0];
  const currentIndex = likedQuestions.findIndex((question) => question["题目编号"] === currentQuestion["题目编号"]);
  const activeId = currentQuestion["题目编号"];
  const sortedQuestions = getThinkingSortedQuestions(likedQuestions);

  root.innerHTML = `
    <div class="thinking-assistant-shell${state.thinkingAssistantOpen ? " is-open" : ""}">
      <button class="thinking-assistant-toggle" type="button" data-thinking-toggle aria-expanded="${state.thinkingAssistantOpen}">
        <span class="thinking-assistant-title"><span class="thinking-assistant-icon" aria-hidden="true">⚖︎</span><strong>选题思考助手</strong><b>${completedCount}/${likedQuestions.length} 已打分</b></span>
        <span class="thinking-assistant-toggle-label">${state.thinkingAssistantOpen ? "收起" : "展开"} <span aria-hidden="true">${state.thinkingAssistantOpen ? "▴" : "▾"}</span></span>
      </button>
      <div class="thinking-assistant-body">
        <div class="thinking-assistant-heading">
          <div>
            <h3>选题思考助手</h3>
            <p>对已点亮的题目逐一回答三个问题，帮自己想清楚。分数只有你自己能看到。</p>
          </div>
          <button class="thinking-collapse" type="button" data-thinking-toggle>收起 <span aria-hidden="true">▴</span></button>
        </div>
        <div class="thinking-stepper" role="tablist" aria-label="题目进度">
          ${likedQuestions.map((question, index) => renderThinkingStep(question, index, activeId, state.thinkingFinished)).join("")}
        </div>
        <div class="thinking-question-card">
          <span>${escapeHtml(currentQuestion["题目编号"])} · ${escapeHtml(currentQuestion["方向名称"])} · 第 ${currentIndex + 1}/${likedQuestions.length} 题</span>
          <strong>${escapeHtml(currentQuestion["题目内容"])}</strong>
        </div>
        <div class="thinking-dimensions">
          ${THINKING_DIMENSIONS.map((dimension) => renderThinkingDimension(currentQuestion, dimension)).join("")}
        </div>
        <div class="thinking-navigation">
          <button class="thinking-nav-button" type="button" data-thinking-prev${currentIndex === 0 ? " hidden" : ""}>← 上一题</button>
          <button class="thinking-skip" type="button" data-thinking-skip>跳过这题</button>
          <button class="thinking-nav-button" type="button" data-thinking-next>${currentIndex === likedQuestions.length - 1 ? "完成" : "下一题 →"}</button>
        </div>
        <section class="thinking-ranking" aria-label="目前的排序">
          <div class="thinking-ranking-heading"><span>目前的排序</span><small>分数只对你自己可见</small></div>
          <div class="thinking-ranking-list">
            ${sortedQuestions.map((question, index) => renderThinkingRankingRow(question, index, activeId, state.thinkingFinished)).join("")}
          </div>
        </section>
      </div>
    </div>
  `;

  root.querySelectorAll("[data-thinking-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      state.thinkingAssistantOpen = !state.thinkingAssistantOpen;
      renderThinkingAssistant();
    });
  });

  root.querySelectorAll("[data-thinking-step]").forEach((button) => {
    button.addEventListener("click", () => {
      state.thinkingCurrentId = button.dataset.thinkingStep;
      state.thinkingFinished = false;
      state.thinkingAssistantOpen = true;
      renderThinkingAssistant();
    });
  });

  root.querySelectorAll("[data-thinking-score]").forEach((button) => {
    button.addEventListener("click", () => {
      const { qid, dimension } = button.dataset;
      const value = Number(button.dataset.value);
      const scores = state.thinkingScores[qid] || { d1: null, d2: null, d3: null };
      scores[dimension] = scores[dimension] === value ? null : value;
      if (scores.d1 === null && scores.d2 === null && scores.d3 === null) delete state.thinkingScores[qid];
      else state.thinkingScores[qid] = scores;
      renderThinkingAssistant();
    });
  });

  root.querySelector("[data-thinking-prev]")?.addEventListener("click", () => {
    if (currentIndex <= 0) return;
    state.thinkingCurrentId = likedQuestions[currentIndex - 1]["题目编号"];
    state.thinkingFinished = false;
    renderThinkingAssistant();
  });

  const goNext = () => {
    if (currentIndex >= likedQuestions.length - 1) {
      state.thinkingFinished = true;
      renderThinkingAssistant();
      requestAnimationFrame(() => root.querySelector(".thinking-ranking")?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
      return;
    }
    state.thinkingCurrentId = likedQuestions[currentIndex + 1]["题目编号"];
    state.thinkingFinished = false;
    renderThinkingAssistant();
  };

  root.querySelector("[data-thinking-next]")?.addEventListener("click", goNext);
  root.querySelector("[data-thinking-skip]")?.addEventListener("click", goNext);
}

function renderThinkingStep(question, index, activeId, finished) {
  const qid = question["题目编号"];
  const completed = finished || hasThinkingScore(qid);
  return `<button class="thinking-step${qid === activeId ? " is-current" : ""}${completed ? " is-complete" : ""}" type="button" role="tab" data-thinking-step="${escapeAttr(qid)}" aria-selected="${qid === activeId}">${escapeHtml(qid)}${completed ? " ✓" : ""}</button>`;
}

function renderThinkingDimension(question, dimension) {
  const qid = question["题目编号"];
  const scores = state.thinkingScores[qid] || {};
  return `
    <div class="thinking-dimension">
      <strong>${dimension.label}</strong>
      <span>${dimension.prompt}</span>
      <div class="thinking-score-buttons" role="group" aria-label="${dimension.label}评分">
        ${[1, 2, 3, 4, 5].map((value) => `<button class="thinking-score-button${scores[dimension.key] === value ? " is-active" : ""}" type="button" data-thinking-score data-qid="${escapeAttr(qid)}" data-dimension="${dimension.key}" data-value="${value}" aria-pressed="${scores[dimension.key] === value}">${value}</button>`).join("")}
      </div>
    </div>
  `;
}

function getThinkingSortedQuestions(questions) {
  return [...questions].sort((a, b) => {
    const scoreA = getThinkingAverage(a["题目编号"]);
    const scoreB = getThinkingAverage(b["题目编号"]);
    if (scoreA === null && scoreB === null) return 0;
    if (scoreA === null) return 1;
    if (scoreB === null) return -1;
    return scoreB - scoreA;
  });
}

function renderThinkingRankingRow(question, sortedIndex, activeId, finished) {
  const qid = question["题目编号"];
  const score = getThinkingAverage(qid);
  const current = !finished && qid === activeId;
  const scoredQuestions = getThinkingSortedQuestions(getLikedQuestions()).filter((item) => getThinkingAverage(item["题目编号"]) !== null);
  const rank = current || score === null ? "—" : scoredQuestions.findIndex((item) => item["题目编号"] === qid) + 1;
  const display = current ? "打分中…" : score === null ? "未打分" : `${score.toFixed(1)}`;
  const width = score === null ? 0 : Math.max(0, Math.min(100, (score / 5) * 100));
  const isTop = rank === 1;
  return `
    <div class="thinking-ranking-row${isTop ? " is-top" : ""}${current ? " is-current" : ""}" data-ranking-qid="${escapeAttr(qid)}">
      <b class="thinking-ranking-rank">${rank}</b>
      <strong class="thinking-ranking-qid">${escapeHtml(qid)}</strong>
      <span class="thinking-ranking-track"><i style="width:${width}%"></i></span>
      <span class="thinking-ranking-score">${display}</span>
    </div>
  `;
}

function hasThinkingScore(qid) {
  const scores = state.thinkingScores[qid];
  return Boolean(scores && [scores.d1, scores.d2, scores.d3].some((value) => Number.isFinite(value)));
}

function getThinkingAverage(qid) {
  const scores = state.thinkingScores[qid];
  if (!scores) return null;
  const values = [scores.d1, scores.d2, scores.d3].filter((value) => Number.isFinite(value));
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function trySelectQuestion(id) {
  if (state.selectedIds.has(id)) return true;
  if (state.selectedIds.size >= MAX_SELECTED_QUESTIONS) return false;
  state.selectedIds.add(id);
  return true;
}

function renderFactorySelector() {
  const questions = getEwb7Questions();
  const activeFactory = getActiveFactory();
  const comparedFactories = getComparedFactories();
  els.factorySelector.innerHTML = `
    <div class="factory-panel">
      <div class="factory-head">
        <strong>输入B：FY26 EWB7 23题得分</strong>
        <span>${comparedFactories.length ? `${comparedFactories.length} 个工厂参与检验` : "尚未选择工厂"}</span>
      </div>
      <p>新增并命名工厂后，逐题手动录入0-100分。勾选多个工厂时，系统按题号计算简单平均值，不按参与人数加权。</p>
      <form class="factory-create" data-factory-form>
        <input type="text" maxlength="24" placeholder="输入工厂名称，如 XC" aria-label="工厂名称" data-factory-name />
        <button class="factory-add" type="submit">＋ 新增工厂</button>
      </form>
      ${renderFactoryList()}
      ${
        activeFactory
          ? `
            <div class="score-editor-head">
              <div>
                <strong>正在录入：${escapeHtml(activeFactory.name)}</strong>
                <small data-active-progress>${getCompletedScoreCount(activeFactory)}/23 已完成</small>
              </div>
              <button class="factory-clear" type="button" data-clear-active>清空分数</button>
            </div>
            <div class="score-grid">
              ${questions
                .map((question) => {
                  const value = activeFactory.scores[question.qid] ?? "";
                  return `
                    <label class="score-input">
                      <span><b>${escapeHtml(question.qid)}</b> ${escapeHtml(question.intent)}</span>
                      <input type="number" min="0" max="100" step="0.1" value="${escapeAttr(value)}" data-score-qid="${escapeAttr(question.qid)}" />
                    </label>
                  `;
                })
                .join("")}
            </div>
          `
          : `<div class="factory-empty"><strong>还没有工厂</strong><p>先输入工厂名称，再录入该工厂的23题得分。</p></div>`
      }
    </div>
  `;

  const form = els.factorySelector.querySelector("[data-factory-form]");
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = form.querySelector("[data-factory-name]");
    addFactory(input.value);
  });

  els.factorySelector.querySelectorAll("[data-edit-factory]").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeFactoryId = button.dataset.editFactory;
      saveFactories();
      renderPyramid();
    });
  });

  els.factorySelector.querySelectorAll("[data-compare-factory]").forEach((input) => {
    input.addEventListener("change", () => {
      if (input.checked) state.comparisonFactoryIds.add(input.dataset.compareFactory);
      else state.comparisonFactoryIds.delete(input.dataset.compareFactory);
      saveFactories();
      renderPyramid();
    });
  });

  els.factorySelector.querySelectorAll("[data-delete-factory]").forEach((button) => {
    button.addEventListener("click", () => deleteFactory(button.dataset.deleteFactory));
  });

  els.factorySelector.querySelector("[data-clear-active]")?.addEventListener("click", () => {
    const factory = getActiveFactory();
    if (!factory) return;
    factory.scores = {};
    saveFactories();
    renderPyramid();
  });

  els.factorySelector.querySelectorAll("[data-score-qid]").forEach((input) => {
    input.addEventListener("input", () => {
      const factory = getActiveFactory();
      if (!factory) return;
      const value = input.value === "" ? "" : Number(input.value);
      if (value === "" || !Number.isFinite(value)) delete factory.scores[input.dataset.scoreQid];
      else factory.scores[input.dataset.scoreQid] = Math.max(0, Math.min(100, value));
      saveFactories();
      renderNarrative();
      const progress = els.factorySelector.querySelector("[data-active-progress]");
      if (progress) progress.textContent = `${getCompletedScoreCount(factory)}/23 已完成`;
    });
  });
}

function renderFactoryList() {
  if (!state.factories.length) return "";
  return `
    <div class="factory-list">
      ${state.factories
        .map((factory) => {
          const active = factory.id === state.activeFactoryId ? " is-active" : "";
          const checked = state.comparisonFactoryIds.has(factory.id) ? " checked" : "";
          return `
            <div class="factory-row${active}">
              <label class="factory-compare" title="纳入匹配检验">
                <input type="checkbox" data-compare-factory="${escapeAttr(factory.id)}"${checked} />
                <span>比较</span>
              </label>
              <button class="factory-edit" type="button" data-edit-factory="${escapeAttr(factory.id)}">
                <strong>${escapeHtml(factory.name)}</strong>
                <small>${getCompletedScoreCount(factory)}/23</small>
              </button>
              <button class="factory-delete" type="button" data-delete-factory="${escapeAttr(factory.id)}" aria-label="删除 ${escapeAttr(factory.name)}" title="删除工厂">×</button>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderNarrative() {
  const selected = getSelectedQuestions();
  const directionNames = new Set(selected.map((item) => item["方向名称"]));
  const focus = getFocusAssessment(selected);

  const summaryCards = [
    renderNarrativeCard(
      `输入A：已选 ${selected.length} 道定制题`,
      directionNames.size
        ? `<p>覆盖 ${escapeHtml(String(directionNames.size))} 个方向：${escapeHtml(Array.from(directionNames).join("、"))}。</p>`
        : "<p>从喜欢清单中加入题目后，这里会显示选题聚焦度。</p>",
    ),
    renderNarrativeCard(`聚焦度评估：${focus.title}`, `<p>${escapeHtml(focus.body)}</p>`),
  ];
  els.coverageNarrative.innerHTML = summaryCards.join("");

  const matchCards = [];

  if (!hasCompleteFy26Scores()) {
    const compared = getComparedFactories();
    const incompleteNames = compared.filter((factory) => getCompletedScoreCount(factory) < 23).map((factory) => factory.name);
    const prompt = !compared.length
      ? "请先新增工厂、完整录入FY26 EWB7 23题得分，并勾选参与检验的工厂，以获得匹配检验结果。"
      : `请先完整输入${incompleteNames.length ? `工厂“${incompleteNames.join("、")}”的` : "所选工厂的"}FY26 EWB7 23题得分，以获得匹配检验结果。`;
    matchCards.push(
      renderNarrativeCard(
        "匹配检验",
        `<p>${escapeHtml(prompt)}聚焦度评估可独立于FY26得分展示。</p>`,
      ),
    );
    els.matchNarrative.innerHTML = renderMatchSection(matchCards);
    return;
  }

  const weakness = getWeaknessAssessment();
  const associations = getSelectedAssociations(selected);
  const match = getCrossMatch(weakness.weakItems, associations);
  const conclusions = getDirectionConclusions(selected, associations, weakness.weakItems);

  matchCards.push(
    renderNarrativeCard(
      "第一步：FY26弱项清单",
      `<p>${escapeHtml(getComparisonDescription())}</p><p>${escapeHtml(weakness.note)}</p>${renderScoreList(weakness.items)}`,
    ),
    renderNarrativeCard(
      "第二步：已选题关联EWB7题号",
      `${renderAssociationList(associations)}${renderBlindSpotList(selected)}`,
    ),
    renderNarrativeCard("第三步：交叉匹配", renderMatchList(match)),
    renderNarrativeCard("第四步：匹配结论", renderConclusionList(conclusions)),
  );

  els.matchNarrative.innerHTML = renderMatchSection(matchCards);
}

function renderMatchSection(cards) {
  return `
    <div class="match-heading">
      <p>Input B · FY26 EWB7</p>
      <h2>匹配检验</h2>
    </div>
    <div class="match-grid">${cards.join("")}</div>
  `;
}

function renderMeasurementMap() {
  const selected = getSelectedQuestions();
  const selectionKey = selected.map((item) => item["题目编号"]).sort().join("|");
  const entering = selectionKey && selectionKey !== state.mapSelectionKey ? " is-entering" : "";
  els.measurementMap.hidden = false;
  els.measurementMap.innerHTML = `
    <div class="measurement-heading">
      <p>Complete Measurement Map</p>
      <h2>加入这 ${selected.length} 道题之后，你的调查模型现在长这样</h2>
      <span>EWB7 原有 23 题 + 你新加的 ${selected.length} 题，合并呈现</span>
    </div>
    <div class="measurement-pyramid${entering}">
      ${levelOrder.map((level) => renderMeasurementLevel(level, selected)).join("")}
      ${renderMeasurementFoundation(selected)}
    </div>
    <div class="measurement-other">
      <span>独立沟通类指标</span>
      ${renderMeasurementChip(measurementQuestions.find((item) => item.qid === "Q1"), "ewb")}
      <p>Q1（EWB结果沟通）独立于金字塔结构之外。</p>
    </div>
    <p class="measurement-legend">灰色标签 = EWB7原有测量&nbsp;&nbsp;·&nbsp;&nbsp;彩色标签 = 你新加的测量&nbsp;&nbsp;·&nbsp;&nbsp;虚线框 = 此层级暂无定制题</p>
  `;
  state.mapSelectionKey = selectionKey;

  els.measurementMap.querySelectorAll("[data-map-chip]").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeMapChip = state.activeMapChip === button.dataset.mapChip ? "" : button.dataset.mapChip;
      renderMeasurementMap();
    });
  });
  attachDropHandlers(els.measurementMap);
}

function renderMeasurementLevel(level, selected) {
  const meta = measurementLevelMeta[level];
  const ewbItems = measurementQuestions.filter((item) => item.level === level);
  const customItems = selected.filter((item) => item["层级"] === level);
  return `
    <section class="measurement-level measurement-level-${level.toLowerCase()}" data-drop-level="${escapeAttr(level)}" style="--map-bg:${meta.bg};--map-fg:${meta.fg};--map-chip:${meta.chip}">
      <header>
        <div>
          <h3>${escapeHtml(meta.name)}</h3>
          <p>${escapeHtml(meta.desc)}</p>
        </div>
        <strong>${ewbItems.length + customItems.length} 题</strong>
      </header>
      <div class="measurement-columns">
        <div class="measurement-ewb">
          <small>EWB7 已测</small>
          <div class="measurement-chips">${ewbItems.map((item) => renderMeasurementChip(item, "ewb")).join("")}</div>
        </div>
        <div class="measurement-custom">
          <small>新增定制题</small>
          ${customItems.length ? renderCustomDirectionGroups(customItems) : `<div class="measurement-empty">此层级暂无定制题</div>`}
        </div>
      </div>
    </section>
  `;
}

function renderMeasurementFoundation(selected) {
  const meta = measurementLevelMeta.F;
  const columns = [
    { level: "F-HS", name: "健康与安全" },
    { level: "F-GR", name: "公平与申诉" },
    { level: "F-PAY", name: "薪酬水平" },
  ];
  return `
    <section class="measurement-foundation" style="--map-bg:${meta.bg};--map-fg:${meta.fg};--map-chip:${meta.chip}">
      <header>
        <div>
          <h3>${escapeHtml(meta.name)}</h3>
          <p>${escapeHtml(meta.desc)}</p>
        </div>
        <strong>${measurementQuestions.filter((item) => item.level.startsWith("F-")).length + selected.filter((item) => item["层级"].startsWith("F-")).length} 题</strong>
      </header>
      <div class="foundation-map-grid">
        ${columns
          .map(({ level, name }) => {
            const ewbItems = measurementQuestions.filter((item) => item.level === level);
            const customItems = selected.filter((item) => item["层级"] === level);
            return `
              <div class="foundation-map-column" data-drop-level="${escapeAttr(level)}">
                <h4>${escapeHtml(name)}</h4>
                <div class="measurement-chips">${ewbItems.map((item) => renderMeasurementChip(item, "ewb")).join("")}</div>
                ${customItems.length ? `<div class="foundation-custom">${customItems.map((item) => renderMeasurementChip(item, "custom")).join("")}</div>` : ""}
              </div>
            `;
          })
          .join("")}
      </div>
    </section>
  `;
}

function renderCustomDirectionGroups(items) {
  const grouped = groupBy(items, (item) => item["方向名称"]);
  return `
    <div class="measurement-direction-groups">
      ${Array.from(grouped.entries())
        .map(
          ([direction, questions]) => `
            <div class="measurement-direction">
              <span>${escapeHtml(direction)}</span>
              <div class="measurement-chips">${questions.map((item) => renderMeasurementChip(item, "custom")).join("")}</div>
            </div>
          `,
        )
        .join("")}
    </div>
  `;
}

function renderMeasurementChip(item, type) {
  if (!item) return "";
  const custom = type === "custom";
  const qid = custom ? item["题目编号"] : item.qid;
  const intent = custom ? truncateIntent(item["问题意图"] || "") : item.intent;
  const key = `${type}:${qid}`;
  const active = state.activeMapChip === key;
  return `
    <div class="map-chip-wrap${active ? " is-open" : ""}">
      <button class="map-chip ${custom ? "map-chip-custom" : "map-chip-ewb"}" type="button" data-map-chip="${escapeAttr(key)}" aria-expanded="${active}">
        ${custom ? `<i>✦</i>` : ""}<strong>${escapeHtml(qid)}</strong><span>${escapeHtml(intent)}</span>
      </button>
      ${active ? renderMeasurementTooltip(item, type) : ""}
    </div>
  `;
}

function renderMeasurementTooltip(item, type) {
  const custom = type === "custom";
  const qid = custom ? item["题目编号"] : item.qid;
  const text = custom ? item["题目内容"] : state.data.ewb7QuestionMap[qid]?.["题目"] || "暂无题目原文";
  return `
    <div class="map-tooltip" role="status">
      <strong>${escapeHtml(qid)}${custom ? ` · ${escapeHtml(item["方向名称"])}方向` : ""}</strong>
      <p>${escapeHtml(text)}</p>
      ${custom && item["低分行动建议"] ? `<small><b>低分行动建议：</b>${escapeHtml(item["低分行动建议"])}</small>` : ""}
      <em>${custom ? "新增定制" : "EWB7 原题"}</em>
    </div>
  `;
}

function truncateIntent(value) {
  const characters = Array.from(String(value || ""));
  return characters.length > 12 ? `${characters.slice(0, 12).join("")}…` : characters.join("");
}

function renderNarrativeCard(title, bodyHtml) {
  return `
    <div class="narrative-card">
      <strong>${escapeHtml(title)}</strong>
      ${bodyHtml}
    </div>
  `;
}

function renderScoreList(items) {
  if (!items.length) return `<p class="chain-empty">无低于75分的题目。</p>`;
  return `
    <ul class="chain-list">
      ${items
        .map(
          (item) => `
            <li>
              <span>${escapeHtml(item.qid)} · ${escapeHtml(item.intent)}</span>
              <b>${formatScore(item.score)}</b>
              <em>${escapeHtml(item.band)}</em>
            </li>
          `,
        )
        .join("")}
    </ul>
  `;
}

function renderAssociationList(associations) {
  if (!associations.length) return `<p class="chain-empty">已选题目没有可用于匹配检验的关联EWB7题号。</p>`;
  return `
    <ul class="chain-list">
      ${associations
        .map(
          (item) => `
            <li>
              <span>${escapeHtml(item.qid)} · ${escapeHtml(item.intent)}<br /><small>来自：${escapeHtml(item.sources.join("、"))}</small></span>
              <em>${escapeHtml(item.relationTypes.join(" / "))}</em>
            </li>
          `,
        )
        .join("")}
    </ul>
  `;
}

function renderBlindSpotList(selected) {
  const blindSpots = selected.filter((question) => !question["关联EWB7题号列表"].length && question["与EWB7关系类型"] === "未覆盖");
  if (!blindSpots.length) return "";
  return `
    <p class="chain-note">以下题目对应EWB7没有测量的盲区，无法用FY26单题分数做匹配检验：</p>
    <ul class="chain-list">
      ${blindSpots
        .map(
          (question) => `
            <li>
              <span>${escapeHtml(question["题目编号"])} · ${escapeHtml(question["问题意图"] || question["题目内容"])}</span>
              <em>未覆盖盲区</em>
            </li>
          `,
        )
        .join("")}
    </ul>
  `;
}

function renderMatchList(matches) {
  if (!matches.length) return `<p class="chain-empty">没有关联题号可交叉匹配。</p>`;
  return `
    <ul class="chain-list">
      ${matches
        .map((item) => {
          const status = getAssociationStatus(item);
          return `
            <li>
              <span>${escapeHtml(item.qid)} · ${escapeHtml(item.intent)}<br /><small>来自：${escapeHtml(item.sources.join("、"))}</small></span>
              <b>${formatScore(item.score)}</b>
              <em>${escapeHtml(status)}</em>
            </li>
          `;
        })
        .join("")}
    </ul>
  `;
}

function renderConclusionList(conclusions) {
  if (!conclusions.length) return `<p class="chain-empty">请先从喜欢清单中加入定制题。</p>`;
  return `
    <div class="conclusion-list">
      ${conclusions
        .map((direction) => {
          const associatedText = direction.associated
            .map((item) => {
              const status = item.status === "命中弱项" ? "命中弱项" : item.relationTypes.includes("未覆盖") ? "属于未覆盖盲区" : "基础健康";
              const suggestion =
                item.status === "命中弱项"
                  ? "客户的选择精准对应了工厂已知的真实痛点。"
                  : item.relationTypes.includes("未覆盖")
                    ? "FY26数据无法验证这个问题是否存在，这个方向提供的是开拓性价值。"
                    : "关联题得分处于良好及以上，这个方向的定制题结果更可能反映该体验本身。";
              return `${item.qid}（${formatScore(item.score)}，${status}），因此${suggestion}`;
            })
            .join(" ");
          const blindText = direction.blindSpots.length
            ? ` 其中${direction.blindSpots.map((question) => question["题目编号"]).join("、")}是EWB7完全没有测量的盲区，FY26数据测不出问题是否存在，这部分体现开拓性价值。`
            : "";
          const body = associatedText
            ? `这个方向关联到${associatedText}${blindText}`
            : `这个方向没有关联EWB7题号，无法做验证性匹配。${blindText}`;
          return `
            <section class="conclusion-item">
              <h4>${escapeHtml(direction.directionName)}</h4>
              <p>${escapeHtml(body)}</p>
            </section>
          `;
        })
        .join("")}
    </div>
  `;
}

function formatScore(score) {
  return Number.isFinite(score) ? `${score.toFixed(1)}分` : "无分数";
}

function getAssociationStatus(item) {
  if (item.status === "命中弱项") return "命中弱项";
  if (item.relationTypes?.includes("未覆盖")) return "未覆盖盲区";
  return "基础健康";
}

function getFilteredQuestions() {
  const query = state.filters.query.toLowerCase();
  return state.data.customQuestions.filter((question) => {
    const levelMatch = state.filters.level === "全部" || question["层级"] === state.filters.level;
    const directionMatch = state.filters.direction === "全部" || question["方向名称"] === state.filters.direction;
    const haystack = Object.values(question).join(" ").toLowerCase();
    const queryMatch = !query || haystack.includes(query);
    return levelMatch && directionMatch && queryMatch;
  });
}

function getSelectedQuestions() {
  return Array.from(state.selectedIds).map(getQuestion).filter(Boolean);
}

function getLikedQuestions() {
  return Array.from(state.likedIds).map(getQuestion).filter(Boolean);
}

function getFocusAssessment(selected) {
  if (!selected.length) {
    return {
      title: "待选择",
      body: "点亮并加入题目后，这里会根据题目集中在几个方向来评估聚焦度。",
    };
  }
  const directionCount = new Set(selected.map((item) => item["方向名称"])).size;
  if (directionCount <= 1) {
    return {
      title: "精准聚焦",
      body: "选择集中在1个方向，符合“优先选1个最痛方向，把该方向题目整组拿走”的方法论。",
    };
  }
  if (directionCount === 2) {
    return {
      title: "相对聚焦",
      body: "选择集中在2个方向，适合作为主方向之外的补充。建议优先保留每个方向中价值最高、尤其是“未覆盖”类型的题目。",
    };
  }
  return {
    title: "较为分散",
    body: "当前选择分散在多个方向。选题方法论建议：精准比全覆盖更有价值，不建议为了凑满5题而跨3-4个方向各选1题。",
  };
}

function addFactory(rawName) {
  const name = String(rawName || "").trim();
  if (!name) {
    window.alert("请先输入工厂名称。");
    return;
  }
  if (state.factories.some((factory) => factory.name.toLowerCase() === name.toLowerCase())) {
    window.alert("该工厂名称已存在，请换一个名称。");
    return;
  }
  const id = `factory-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  state.factories.push({ id, name, scores: {} });
  state.activeFactoryId = id;
  state.comparisonFactoryIds.add(id);
  saveFactories();
  renderPyramid();
}

function deleteFactory(id) {
  const factory = state.factories.find((item) => item.id === id);
  if (!factory || !window.confirm(`确认删除工厂“${factory.name}”及其已录入分数吗？`)) return;
  state.factories = state.factories.filter((item) => item.id !== id);
  state.comparisonFactoryIds.delete(id);
  if (state.activeFactoryId === id) state.activeFactoryId = state.factories[0]?.id || "";
  saveFactories();
  renderPyramid();
}

function getActiveFactory() {
  return state.factories.find((factory) => factory.id === state.activeFactoryId) || null;
}

function getComparedFactories() {
  return state.factories.filter((factory) => state.comparisonFactoryIds.has(factory.id));
}

function getComparisonScores() {
  const factories = getComparedFactories();
  if (!factories.length) return {};
  return Object.fromEntries(
    getEwb7Questions().map((question) => {
      const values = factories.map((factory) => Number(factory.scores[question.qid])).filter(Number.isFinite);
      const score = values.length === factories.length ? values.reduce((sum, value) => sum + value, 0) / values.length : NaN;
      return [question.qid, score];
    }),
  );
}

function getComparisonDescription() {
  const factories = getComparedFactories();
  if (factories.length === 1) return `当前结果基于工厂“${factories[0].name}”的原始单题分数。`;
  return `当前结果横向比较${factories.map((factory) => `“${factory.name}”`).join("、")}，每道题取所选工厂的简单平均值。`;
}

function restoreFactories() {
  try {
    const saved = JSON.parse(localStorage.getItem(FACTORY_STORAGE_KEY) || "null");
    if (!saved || !Array.isArray(saved.factories)) return;
    state.factories = saved.factories
      .filter((factory) => factory && typeof factory.id === "string" && typeof factory.name === "string")
      .map((factory) => ({ id: factory.id, name: factory.name, scores: factory.scores || {} }));
    state.activeFactoryId = state.factories.some((factory) => factory.id === saved.activeFactoryId)
      ? saved.activeFactoryId
      : state.factories[0]?.id || "";
    const availableIds = new Set(state.factories.map((factory) => factory.id));
    state.comparisonFactoryIds = new Set((saved.comparisonFactoryIds || []).filter((id) => availableIds.has(id)));
  } catch (error) {
    state.factories = [];
    state.activeFactoryId = "";
    state.comparisonFactoryIds = new Set();
  }
}

function saveFactories() {
  try {
    localStorage.setItem(
      FACTORY_STORAGE_KEY,
      JSON.stringify({
        factories: state.factories,
        activeFactoryId: state.activeFactoryId,
        comparisonFactoryIds: Array.from(state.comparisonFactoryIds),
      }),
    );
  } catch (error) {
    // The app remains usable when browser storage is unavailable.
  }
}

function getEwb7Questions() {
  const guideRows = state.data.factoryScores?.rows || [];
  return guideRows
    .filter((row) => /^Q\d+$/.test(row["题号"]))
    .map((row) => ({ qid: row["题号"], intent: row["问题意图"] || "" }));
}

function getCompletedScoreCount(factory = getActiveFactory()) {
  if (!factory) return 0;
  return getEwb7Questions().filter((question) => Number.isFinite(Number(factory.scores[question.qid]))).length;
}

function hasCompleteFy26Scores() {
  const factories = getComparedFactories();
  return factories.length > 0 && factories.every((factory) => getCompletedScoreCount(factory) === 23);
}

function getScoreLevel(score) {
  if (score < 75) return "未达良好";
  if (score < 83.3) return "良好";
  if (score <= 92) return "好";
  return "非常好";
}

function getScoreItems() {
  const scores = getComparisonScores();
  return getEwb7Questions()
    .map((question) => ({
      qid: question.qid,
      intent: question.intent,
      score: Number(scores[question.qid]),
      band: getScoreLevel(Number(scores[question.qid])),
    }))
    .filter((item) => Number.isFinite(item.score));
}

function getWeaknessAssessment() {
  const items = getScoreItems().sort((a, b) => a.score - b.score);
  const weak = items.filter((item) => item.score < 75);
  const high = items.filter((item) => item.score > 83.3);
  if (weak.length > 15) {
    return {
      note: "23题中多数低于75分。为避免信息过载，这里展示相对最低的5道题。",
      items: items.slice(0, 5),
      weakItems: weak,
    };
  }
  if (high.length > 15) {
    return {
      note: "23题中多数高于83.3分。为避免信息过载，这里展示相对最低的5道题。",
      items: items.slice(0, 5),
      weakItems: weak,
    };
  }
  return {
    note: weak.length ? "低于75分的FY26弱项如下。" : "没有低于75分的FY26弱项。",
    items: weak,
    weakItems: weak,
  };
}

function getSelectedAssociations(selected) {
  const associationMap = new Map();
  selected.forEach((question) => {
    question["关联EWB7题号列表"].forEach((qid) => {
      if (!associationMap.has(qid)) {
        associationMap.set(qid, {
          qid,
          intent: state.data.ewb7QuestionMap[qid]?.["问题意图"] || "",
          sources: [],
          relationTypes: new Set(),
        });
      }
      const entry = associationMap.get(qid);
      entry.sources.push(question["题目编号"]);
      entry.relationTypes.add(question["与EWB7关系类型"]);
    });
  });
  return Array.from(associationMap.values()).map((item) => ({
    ...item,
    relationTypes: Array.from(item.relationTypes),
  }));
}

function getCrossMatch(weakItems, associations) {
  const weakMap = new Map(weakItems.map((item) => [item.qid, item]));
  const scores = getComparisonScores();
  return associations.map((item) => {
    const score = Number(scores[item.qid]);
    const weak = weakMap.get(item.qid);
    return {
      ...item,
      score,
      status: weak ? "命中弱项" : item.relationTypes.includes("未覆盖") ? "未覆盖盲区" : "关联题基础健康",
      band: Number.isFinite(score) ? getScoreLevel(score) : "无分数",
    };
  });
}

function getDirectionConclusions(selected, associations, weakItems) {
  const weakMap = new Map(weakItems.map((item) => [item.qid, item]));
  const scores = getComparisonScores();
  const associationBySource = new Map();
  associations.forEach((association) => {
    association.sources.forEach((source) => {
      if (!associationBySource.has(source)) associationBySource.set(source, []);
      associationBySource.get(source).push(association);
    });
  });
  const byDirection = groupBy(selected, (question) => question["方向名称"]);
  return Array.from(byDirection.entries()).map(([directionName, questions]) => {
    const associated = questions.flatMap((question) => associationBySource.get(question["题目编号"]) || []);
    const uniqueAssociated = Array.from(new Map(associated.map((item) => [item.qid, item])).values());
    const blindSpots = questions.filter((question) => !question["关联EWB7题号列表"].length || question["与EWB7关系类型"] === "未覆盖");
    return {
      directionName,
      associated: uniqueAssociated.map((item) => {
        const score = Number(scores[item.qid]);
        return {
          ...item,
          score,
          status: weakMap.has(item.qid) ? "命中弱项" : "基础健康",
        };
      }),
      blindSpots,
    };
  });
}

function getQuestion(id) {
  return state.data.customQuestions.find((question) => question["题目编号"] === id);
}

function getLevelLabel(level, item = {}) {
  if (level === "F-HS") return "F-HS 健康与安全";
  if (level === "F-GR") return "F-GR 公平与申诉";
  if (level === "F-PAY") return "F-PAY 薪酬水平";
  return `${level} ${levelNames[level] || ""}`.trim();
}

function groupByDirection(questions) {
  const grouped = groupBy(questions, (question) => question["方向名称"]);
  const order = state.data.directions.map((direction) => direction["方向名称"]);
  return Array.from(grouped.entries()).sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
}

function groupBy(items, getKey) {
  const map = new Map();
  items.forEach((item) => {
    const key = getKey(item) || "未分组";
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  });
  return map;
}

function formatPipes(text) {
  return escapeHtml(text || "").replaceAll("｜", "<br />");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("`", "&#096;");
}
