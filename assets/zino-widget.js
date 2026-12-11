(() => {
  "use strict";
  if (document.getElementById("zino-widget")) return;
  const API = "https://zino-ai-api.colonyus666.workers.dev/v1/chat";
  const SITE_ID = "colony-digital";
  const SESSION_KEY = "zino_colony_digital_session_v1";
  const HISTORY_KEY = "zino_colony_digital_history_v1";
  function getLanguageCopy() {
    const lang = (document.documentElement.lang || "en").toLowerCase();
    if (lang.startsWith("ar")) return {lang:"ar",dir:"rtl",status:"مساعد COLONY DIGITAL",welcome:"مرحباً! أنا زينو، مساعد COLONY DIGITAL. كيف نقدر نعاونك؟",placeholder:"اكتب رسالتك هنا...",send:"إرسال",foot:"ZINO AI by COLONY",error:"تعذر الاتصال حالياً. تحقق من اتصالك وحاول مجدداً.",failed:"لم أتمكن من الحصول على إجابة.",busy:"زينو يكتب..."};
    if (lang.startsWith("fr")) return {lang:"fr",dir:"ltr",status:"Assistant COLONY DIGITAL",welcome:"Bonjour ! Je suis Zino, l’assistant de COLONY DIGITAL. Comment puis-je vous aider ?",placeholder:"Écrivez votre message...",send:"Envoyer",foot:"ZINO AI by COLONY",error:"Connexion impossible pour le moment. Vérifiez votre connexion puis réessayez.",failed:"Je n’ai pas pu obtenir de réponse.",busy:"Zino écrit..."};
    return {lang:"en",dir:"ltr",status:"COLONY DIGITAL assistant",welcome:"Hello! I'm Zino, the COLONY DIGITAL assistant. How can I help you?",placeholder:"Type your message...",send:"Send",foot:"ZINO AI by COLONY",error:"Connection unavailable. Please try again shortly.",failed:"I couldn't get a reply.",busy:"Zino is typing..."};
  }
  let copy = getLanguageCopy();
  let sessionId = sessionStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    sessionId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "zd-" + Date.now() + "-" + Math.random().toString(36).slice(2);
    sessionStorage.setItem(SESSION_KEY, sessionId);
  }
  let history = [];
  try { const saved = JSON.parse(sessionStorage.getItem(HISTORY_KEY) || "[]"); if (Array.isArray(saved)) history = saved.slice(-20); } catch (_) {}
  const root = document.createElement("div");
  root.id = "zino-widget";
  root.innerHTML =
    '<button id="zino-launcher" type="button" aria-label="Open Zino AI" aria-expanded="false">' +
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5 29 9h8v7l5 6-4 7v8H29l-5 5-5-5h-8v-8l-4-7 5-6V9h8z" fill="#17120b" stroke="#9a6b1d" stroke-width="1.5"/><rect x="12" y="15" width="24" height="18" rx="7" fill="#f6edda" stroke="#b58a3b" stroke-width="1.5"/><circle cx="19" cy="23" r="2.4" fill="#17120b"/><circle cx="29" cy="23" r="2.4" fill="#17120b"/><path d="M19 28q5 4 10 0" fill="none" stroke="#9b712e" stroke-width="1.8" stroke-linecap="round"/><path d="M24 5V2m-3 0h6" stroke="#b58a3b" stroke-width="2" stroke-linecap="round"/></svg></button>' +
    '<section id="zino-panel" role="dialog" aria-label="Zino AI chat" aria-modal="false">' +
    '<header class="zino-head"><div class="zino-avatar" aria-hidden="true">C</div><div class="zino-headcopy"><strong>ZINO AI <span style="font-size:10px;color:#c8a45a">by COLONY</span></strong><small>' + copy.status + '</small></div><button id="zino-close" type="button" aria-label="Close chat">×</button></header>' +
    '<div id="zino-messages" aria-live="polite"></div>' +
    '<form class="zino-compose" id="zino-form"><textarea id="zino-input" rows="1" maxlength="2000" placeholder="' + copy.placeholder + '" aria-label="' + copy.placeholder + '"></textarea><button id="zino-send" type="submit" aria-label="' + copy.send + '">➤</button></form>' +
    '<div class="zino-footnote">' + copy.foot + '</div></section>';
  document.body.appendChild(root);
  const launcher = root.querySelector("#zino-launcher"), panel = root.querySelector("#zino-panel");
  const close = root.querySelector("#zino-close"), messages = root.querySelector("#zino-messages");
  const form = root.querySelector("#zino-form"), input = root.querySelector("#zino-input"), send = root.querySelector("#zino-send");
  function appendInlineText(parent, value) {
    const pattern = /(\\*\\*[^*]+\\*\\*|`[^`]+`|\\[[^\\]]+\\]\\(https:\\/\\/[^)\\s]+\\))/g;
    let last = 0;
    for (const match of value.matchAll(pattern)) {
      if (match.index > last) parent.appendChild(document.createTextNode(value.slice(last, match.index)));
      const token = match[0];
      if (token.startsWith("**")) {
        const strong = document.createElement("strong");
        strong.textContent = token.slice(2, -2);
        parent.appendChild(strong);
      } else if (token.startsWith("`")) {
        const code = document.createElement("code");
        code.textContent = token.slice(1, -1);
        parent.appendChild(code);
      } else {
        const parsed = token.match(/^\\[([^\\]]+)\\]\\((https:\\/\\/[^)\\s]+)\\)$/);
        if (parsed) {
          const link = document.createElement("a");
          link.textContent = parsed[1];
          link.href = parsed[2];
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          parent.appendChild(link);
        } else parent.appendChild(document.createTextNode(token));
      }
      last = match.index + token.length;
    }
    if (last < value.length) parent.appendChild(document.createTextNode(value.slice(last)));
  }
  function addMessage(role, text, extraClass) {
    const item = document.createElement("div");
    item.className = "zino-message " + (role === "user" ? "user" : "bot") + (extraClass ? " " + extraClass : "");
    if (role !== "user" && !extraClass) {
      const lines = String(text).split(/\\r?\\n/);
      let list = null;
      for (const line of lines) {
        const bullet = line.match(/^\\s*[-*]\\s+(.+)$/);
        if (bullet) {
          if (!list) { list = document.createElement("ul"); item.appendChild(list); }
          const li = document.createElement("li");
          appendInlineText(li, bullet[1]);
          list.appendChild(li);
        } else {
          list = null;
          const paragraph = document.createElement("div");
          if (line) appendInlineText(paragraph, line);
          else paragraph.appendChild(document.createElement("br"));
          item.appendChild(paragraph);
        }
      }
    } else item.textContent = text;
    messages.appendChild(item); messages.scrollTop = messages.scrollHeight; return item;
  }
  function saveHistory() { try { sessionStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-20))); } catch (_) {} }
  if (history.length) history.forEach(item => addMessage(item.role, item.content)); else addMessage("assistant", copy.welcome);
  function openPanel() { panel.classList.add("zino-open"); launcher.style.display = "none"; launcher.setAttribute("aria-expanded", "true"); input.focus(); }
  function closePanel() { panel.classList.remove("zino-open"); launcher.style.display = "grid"; launcher.setAttribute("aria-expanded", "false"); }
  launcher.addEventListener("click", openPanel); close.addEventListener("click", closePanel);
  function syncLanguage() {
    const next = getLanguageCopy(); copy = next; root.lang = next.lang; root.dir = next.dir;
    const status = root.querySelector(".zino-headcopy small"); if (status) status.textContent = next.status;
    input.placeholder = next.placeholder; input.setAttribute("aria-label", next.placeholder); send.setAttribute("aria-label", next.send);
    root.querySelector(".zino-footnote").textContent = next.foot;
    if (history.length === 0 && messages.children.length === 1) messages.firstElementChild.textContent = next.welcome;
  }
  new MutationObserver(syncLanguage).observe(document.documentElement, {attributes:true, attributeFilter:["lang","dir"]});
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const message = input.value.trim(); if (!message || send.disabled) return;
    addMessage("user", message); history.push({role:"user",content:message}); saveHistory();
    input.value = ""; send.disabled = true; const pending = addMessage("assistant", copy.busy, "pending");
    try {
      const response = await fetch(API, {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({siteId:SITE_ID,sessionId,message,history:history.slice(-12)})});
      const result = await response.json(); pending.remove();
      if (!response.ok || !result.success || typeof result.reply !== "string") { const code = result && typeof result.error === "string" ? result.error : "http_" + response.status; addMessage("assistant", copy.failed + " (" + code + ")"); return; }
      addMessage("assistant", result.reply); history.push({role:"assistant",content:result.reply}); saveHistory();
    } catch (_) { pending.remove(); addMessage("assistant", copy.error); }
    finally { send.disabled = false; input.focus(); }
  });
  input.addEventListener("input", () => {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 100) + "px";
  });
  if (window.visualViewport) {
    const fitMobileChat = () => {
      if (window.matchMedia("(max-width: 640px)").matches && panel.classList.contains("zino-open")) {
        panel.style.height = window.visualViewport.height + "px";
        panel.style.top = window.visualViewport.offsetTop + "px";
        messages.scrollTop = messages.scrollHeight;
      } else {
        panel.style.height = "";
        panel.style.top = "";
      }
    };
    window.visualViewport.addEventListener("resize", fitMobileChat);
    window.visualViewport.addEventListener("scroll", fitMobileChat);
    window.addEventListener("orientationchange", fitMobileChat);
    input.addEventListener("focus", () => requestAnimationFrame(fitMobileChat));
  }
  input.addEventListener("keydown", event => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); form.requestSubmit(); } });
})();