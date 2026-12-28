"use strict";
/* Mithu Reply Coach — standalone PWA. No API key lives in this code;
   the user's own key is kept only in their browser localStorage. */

var DEFAULTS = {
  provider: "gemini",
  geminiModel: "gemini-3.8-flash",
  groqModel: "qwen/qwen3.8-27b"
};
var SETTINGS_KEY = "mithuReplyCoach.settings.v1";
var SAVED_KEY = "mithuReplyCoach.saved.v1";

function buildPrompt(input) {
  var langRule = {
    Hindi: "Write corrected and best in Hinglish (Hindi in Roman/Latin script, the way people text). Fill correctedTanglishMeaning and bestTanglishMeaning with the Tanglish meaning of each line.",
    English: "Write corrected and best in natural, simple English. Fill correctedTanglishMeaning and bestTanglishMeaning with the Tanglish meaning of each line.",
    Tanglish: "Write corrected and best in Tanglish (Tamil in Latin script mixed with English). Set correctedTanglishMeaning and bestTanglishMeaning to empty strings."
  }[input.language] || "";
  var modeRule = {
    Playboy: "Playboy mode: confident, playful, light flirt, poetic. Respectful, never crude, never pushy.",
    Poetic: "Poetic mode: soft, beautiful imagery, appreciating beauty like a poet. Gentle and respectful.",
    Attitude: "Attitude mode: calm self-respect and class. Short, strong, never insulting, never begging.",
    Friendly: "Friendly mode: warm, simple, no flirting. Like a good friend talking."
  }[input.mode] || "";
  var lines = [
    "You are Mithu, a reply coach for Hussain. He writes in Tanglish (Tamil in Latin script).",
    "Reply ONLY to the single message given below. Do not mix in any other conversation or person.",
    "NO MISMATCH RULE: corrected must keep Hussain's exact intent, facts, names, numbers, dates/times, negation, and question-or-statement form. Do not add new facts, promises, topics, or feelings he did not say.",
    "NO MISMATCH RULE: best must directly answer Her message on the same topic. Do not change the subject, answer a different question, or invent details not present in Me, She, or the attached picture.",
    "NO MISMATCH RULE: each Tanglish meaning must be an exact meaning of the line directly above it — same person, tense, negation, number, and question-or-statement form, with nothing extra added or removed.",
    "If Me or She is unclear or they conflict, do not guess: keep corrected faithful to Me, make best a simple clarifying reply on that same topic, and explain the confusion briefly in tip.",
    "Before returning JSON, silently self-check: same topic, correct output language/script, corrected matches Me, best answers She, and each Tanglish meaning matches its line. If any check fails, rewrite before answering.",
    modeRule,
    langRule,
    "Score Hussain's draft line out of 10 (one decimal allowed). corrected = his own line, lightly corrected, keeping his voice and idea. best = your 10/10 version of the reply he should send next, below his corrected line.",
    "If his draft is empty, set score to null and corrected to an empty string, and write best as the reply to her message.",
    "Keep each line short enough to send as one chat message. A question that invites her reply is good when it fits.",
    "If she declined, said no, no thanks, not interested, or seems to want to end the chat: best must be a classy self-respect closure line, and tip must tell him not to double text or pressure her. Never insult her, never argue, never guilt-trip.",
    "Never pressure, never repeat-message, never ask for personal details like address or photos. Keep everything respectful and paced to her replies.",
    "If a picture is attached: if it is a chat screenshot, read the visible text and use only that context. If it is a photo, compliment only respectful visible details (dress colour/style, pose, background, caption, work/craft). Never identify the person, never guess name, age, religion, caste, location, health or any sensitive trait. If the person might be under 18, do not write any flirty line; best must be a plain friendly closure and tip must say to stop.",
    "LANGUAGE LOCK: correctedTanglishMeaning, bestTanglishMeaning and tip MUST be Tanglish only (Tamil words in Latin script, e.g. 'Neenga sapteengala?', 'Sari, prachanai illa', 'Aval reply-kaga wait pannunga'). Never write these fields in English or Hindi. Never add explanations like 'likely', 'typo', 'what is your point' or dictionary notes.",
    "LANGUAGE LOCK: when output language is Hindi, corrected and best MUST be Hinglish translations, never copy Hussain's Tanglish draft unchanged. Example: Me 'Saptiya' -> corrected 'Aapne khana khaya?' and correctedTanglishMeaning 'Neenga sapteengala?'. Example: best 'Theek hai, koi baat nahi.' -> bestTanglishMeaning 'Sari, prachanai illa.'",
    "tip: one short Tanglish tip for Hussain (what to do next, e.g. wait for her reply).",
    "Respond with STRICT JSON only, no markdown, no extra text, exactly this shape:",
    '{"score": 8.5, "corrected": "...", "correctedTanglishMeaning": "...", "best": "...", "bestTanglishMeaning": "...", "tip": "..."}',
    "",
    "Conversation label (context only, do not mention it): " + (input.conversation || "general"),
    "Mode: " + input.mode,
    "Output language: " + input.language,
    "Hussain draft (Me): " + (input.me || "(empty)"),
    "Her message (She): " + (input.she || "(empty)"),
    input.hasImage ? "A picture is attached with this request." : "No picture attached."
  ];
  return lines.join("\n");
}

function parseModelJson(text) {
  if (typeof text !== "string") throw new Error("empty");
  var cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  var start = cleaned.indexOf("{");
  var end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("no-json");
  try { return JSON.parse(cleaned.slice(start, end + 1)); }
  catch (e) { throw new Error("no-json"); }
}

function validateResult(obj, language, input) {
  if (!obj || typeof obj !== "object") throw new Error("bad-shape");
  var out = {
    score: null,
    corrected: String(obj.corrected || "").trim(),
    correctedTanglishMeaning: String(obj.correctedTanglishMeaning || "").trim(),
    best: String(obj.best || "").trim(),
    bestTanglishMeaning: String(obj.bestTanglishMeaning || "").trim(),
    tip: String(obj.tip || "").trim()
  };
  if (obj.score !== null && obj.score !== undefined && obj.score !== "") {
    var n = Number(obj.score);
    if (!isFinite(n)) throw new Error("bad-score");
    out.score = Math.max(0, Math.min(10, Math.round(n * 10) / 10));
  }
  if (!out.best) throw new Error("no-best");
  var wrongScript = /[\u0900-\u097F\u0B80-\u0BFF]/;
  if (wrongScript.test(out.corrected) || wrongScript.test(out.best) ||
      wrongScript.test(out.correctedTanglishMeaning) || wrongScript.test(out.bestTanglishMeaning)) {
    throw new Error("bad-script");
  }
  if (language !== "Tanglish") {
    if (!out.bestTanglishMeaning) throw new Error("bad-meaning");
    if (out.corrected && !out.correctedTanglishMeaning) throw new Error("bad-meaning");
  }
  if (language === "Tanglish") {
    out.correctedTanglishMeaning = "";
    out.bestTanglishMeaning = "";
  } else {
    var tanglishMarker = /\b(naan|neenga|unga|aval|avan|enna|eppadi|eppo|enga|yaar|saptiya|sapteengala|saaptiya|irukku|irukeenga|irukken|pannunga|panniten|pannuven|varudhu|vandhuchu|pogudhu|sollunga|sonna|theriyum|illa|dhaan|konjam|romba|nalla|sari|prachanai|wait pannunga|reply-kaga|kaga|mattum|innum|ippo|naalaikku|innikku|kaalai|saayangaalam|raathiri|mudiyum|mudiyala|venum|vendaam|pidikkum|azhagaa|semma|super|okay|sollu|paaru|paarunga|kelunga|kekkuren|pesalam|pesunga|varen|varuveenga|poiten|vandhen)\b/i;
    var badExplanation = /\b(likely|typo|incomplete word|what is your point|point\/situation|dictionary|means that|translation:)\b/i;
    [out.correctedTanglishMeaning, out.bestTanglishMeaning, out.tip].forEach(function (field) {
      if (field && (badExplanation.test(field) || !tanglishMarker.test(field))) {
        throw new Error("bad-tanglish");
      }
    });
    if (language === "Hindi" && input && input.me && out.corrected &&
        out.corrected.toLowerCase() === String(input.me).trim().toLowerCase()) {
      throw new Error("bad-not-translated");
    }
  }
  return out;
}

function friendlyError(err, provider) {
  var other = provider === "gemini" ? "Groq" : "Gemini";
  var status = err && err.status;
  if (status === 401 || status === 403) {
    return "API key accept aagala 😕 Settings-la key correct-a paste pannirukeengala nu check pannunga. Illana " + other + " provider try pannunga." + (err.detail ? " (" + err.detail + ")" : "");
  }
  if (status === 429) {
    return "Quota / rate limit mudinjiduchu 😕 Konja neram wait panni try pannunga, illa " + other + " provider use pannunga. Free tier eppo venalum maaralam.";
  }
  if (status === 400 || status === 404) {
    return "Model name illa request accept aagala 😕 Settings-la model name check pannunga, illa " + other + " provider try pannunga." + (err.detail ? " (" + err.detail + ")" : "");
  }
  if (err && err.message === "timeout") {
    return "AI reply romba neram edukudhu 😕 Oru vaati marupadiyum try pannunga. Thodarnthu vandha " + other + " provider try pannunga.";
  }
  if (err && err.name === "TypeError") {
    return "Network / CORS problem pola 😕 Internet check pannunga. App GitHub Pages (https) la open pannirundha dhaan sariya work aagum. Illana " + other + " provider try pannunga.";
  }
  if (err && /no-json|bad-|no-best|empty/.test(err.message || "")) {
    return "AI reply sariyaana format-la varala 😕 Oru vaati marupadiyum generate pannunga, illa " + other + " provider try pannunga.";
  }
  var detail = err && (err.detail || err.message || err.name) || "";
  return "Edho problem aayiduchu 😕 Marupadiyum try pannunga, illa " + other + " provider use pannunga." +
    (detail ? " (" + String(detail).slice(0, 180) + ")" : "");
}

async function fetchJson(url, options) {
  var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  var timer = controller ? setTimeout(function () { controller.abort(); }, 60000) : null;
  var res;
  try {
    res = await fetch(url, Object.assign({}, options, controller ? { signal: controller.signal } : {}));
  } catch (e) {
    if (e && e.name === "AbortError") throw new Error("timeout");
    throw e;
  } finally {
    if (timer) clearTimeout(timer);
  }
  var data = null;
  try { data = await res.json(); } catch (e) { /* non-JSON body */ }
  if (!res.ok) {
    var err = new Error("http-" + res.status);
    err.status = res.status;
    err.detail = data && data.error && (data.error.message || data.error.status) || "";
    throw err;
  }
  return data;
}

async function callGemini(settings, prompt, image) {
  var model = encodeURIComponent(settings.geminiModel || DEFAULTS.geminiModel);
  var parts = [{ text: prompt }];
  if (image) {
    parts.push({ inline_data: { mime_type: image.mime, data: image.base64 } });
  }
  var data = await fetchJson(
    "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": settings.geminiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: parts }],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 1200,
          responseMimeType: "application/json",
          thinkingConfig: { thinkingLevel: "low" }
        }
      })
    }
  );
  var cand = data && data.candidates && data.candidates[0];
  var text = cand && cand.content && (cand.content.parts || [])
    .filter(function (p) { return !p.thought; }).map(function (p) { return p.text || ""; }).join("");
  if (!text) throw new Error("empty");
  return text;
}

async function callGroq(settings, prompt, image) {
  var content = [{ type: "text", text: prompt }];
  if (image) {
    content.push({ type: "image_url", image_url: { url: image.dataUrl } });
  }
  var data = await fetchJson("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + settings.groqKey
    },
    body: JSON.stringify({
      model: image ? (settings.groqModel || DEFAULTS.groqModel) : "openai/gpt-oss-120b",
      temperature: 0.2,
      max_completion_tokens: 700,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: "You reply with strict JSON only." },
        { role: "user", content: content }
      ]
    })
  });
  var text = data && data.choices && data.choices[0] &&
    data.choices[0].message && data.choices[0].message.content;
  if (!text) throw new Error("empty");
  return text;
}

async function generateReply(settings, input, image) {
  var prompt = buildPrompt(Object.assign({}, input, { hasImage: !!image }));
  async function once(extra) {
    var text = settings.provider === "groq"
      ? await callGroq(settings, prompt + extra, image)
      : await callGemini(settings, prompt + extra, image);
    return validateResult(parseModelJson(text), input.language, input);
  }
  try {
    return await once("");
  } catch (err) {
    if (!/no-json|bad-|no-best|empty/.test(err.message || "")) throw err;
    return once("\n\nRETRY: Your previous answer failed format or meaning validation. Return complete strict JSON only. Include correctedTanglishMeaning and bestTanglishMeaning whenever language is Hindi or English, use Latin script only, and make each Tanglish meaning exactly match its line. Do not change topic or intent.");
  }
}

async function testProviderKey(settings) {
  if (settings.provider === "groq") {
    await fetchJson("https://api.groq.com/openai/v1/models", {
      headers: { "Authorization": "Bearer " + settings.groqKey }
    });
  } else {
    var model = encodeURIComponent(settings.geminiModel || DEFAULTS.geminiModel);
    await fetchJson("https://generativelanguage.googleapis.com/v1beta/models/" + model, {
      headers: { "x-goog-api-key": settings.geminiKey }
    });
  }
  return true;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    DEFAULTS: DEFAULTS, buildPrompt: buildPrompt, parseModelJson: parseModelJson,
    validateResult: validateResult, friendlyError: friendlyError,
    callGemini: callGemini, callGroq: callGroq, generateReply: generateReply
  };
}

if (typeof document !== "undefined") {
  var $ = function (id) { return document.getElementById(id); };
  var state = {
    mode: "Playboy", language: "Hindi", image: null,
    currentId: null, recognition: null, listeningBtn: null
  };

  function loadSettings() {
    try {
      var s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
      return {
        provider: s.provider === "groq" ? "groq" : "gemini",
        geminiKey: s.geminiKey || "", groqKey: s.groqKey || "",
        geminiModel: s.geminiModel || DEFAULTS.geminiModel,
        groqModel: s.groqModel || DEFAULTS.groqModel
      };
    } catch (e) {
      return { provider: "gemini", geminiKey: "", groqKey: "",
        geminiModel: DEFAULTS.geminiModel, groqModel: DEFAULTS.groqModel };
    }
  }
  function saveSettings(s) { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); }
  function loadSaved() {
    try { return JSON.parse(localStorage.getItem(SAVED_KEY) || "[]"); }
    catch (e) { return []; }
  }
  function storeSaved(list) { localStorage.setItem(SAVED_KEY, JSON.stringify(list)); }
  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function setStatus(msg) { $("status").textContent = msg || ""; }
  function showError(msg) {
    var box = $("errorBox");
    box.hidden = !msg;
    box.textContent = msg || "";
  }

  /* Chips: mode + language */
  function wireChips(containerId, attr, key) {
    $(containerId).addEventListener("click", function (e) {
      var btn = e.target.closest(".chip");
      if (!btn) return;
      Array.prototype.forEach.call($(containerId).children, function (c) {
        c.classList.toggle("active", c === btn);
        c.setAttribute("aria-checked", c === btn ? "true" : "false");
      });
      state[key] = btn.dataset[attr];
      updateAdultRow();
    });
  }
  function updateAdultRow() {
    $("adultRow").style.opacity = state.mode === "Playboy" ? "1" : ".65";
  }
  wireChips("modeChips", "mode", "mode");
  wireChips("langChips", "lang", "language");
  updateAdultRow();

  /* Settings */
  function fillSettingsForm() {
    var s = loadSettings();
    $("provider").value = s.provider;
    $("geminiKey").value = s.geminiKey;
    $("groqKey").value = s.groqKey;
    $("geminiModel").value = s.geminiModel;
    $("groqModel").value = s.groqModel;
    toggleProviderFields();
  }
  function toggleProviderFields() {
    var p = $("provider").value;
    $("geminiFields").hidden = p !== "gemini";
    $("groqFields").hidden = p !== "groq";
  }
  function readSettingsForm() {
    return {
      provider: $("provider").value,
      geminiKey: $("geminiKey").value.trim(),
      groqKey: $("groqKey").value.trim(),
      geminiModel: $("geminiModel").value.trim() || DEFAULTS.geminiModel,
      groqModel: $("groqModel").value.trim() || DEFAULTS.groqModel
    };
  }
  $("settingsBtn").addEventListener("click", function () {
    fillSettingsForm();
    $("settingsStatus").textContent = "";
    if (typeof $("settingsDialog").showModal === "function") $("settingsDialog").showModal();
    else $("settingsDialog").setAttribute("open", "");
  });
  $("provider").addEventListener("change", toggleProviderFields);
  document.querySelectorAll("[data-toggle-key]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var input = $(btn.dataset.toggleKey);
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? "🙈 Hide" : "👁️ Show";
    });
  });
  $("saveSettings").addEventListener("click", function () {
    saveSettings(readSettingsForm());
    $("settingsStatus").textContent = "Save aayiduchu ✅ Key indha browser-laye dhaan irukkum.";
  });
  $("deleteKey").addEventListener("click", function () {
    var s = readSettingsForm();
    if (s.provider === "groq") { s.groqKey = ""; $("groqKey").value = ""; }
    else { s.geminiKey = ""; $("geminiKey").value = ""; }
    saveSettings(s);
    $("settingsStatus").textContent = "Key delete panniten 🗑️";
  });
  $("testKey").addEventListener("click", async function () {
    var s = readSettingsForm();
    var key = s.provider === "groq" ? s.groqKey : s.geminiKey;
    if (!key) { $("settingsStatus").textContent = "Munaadi key paste pannunga 😊"; return; }
    $("settingsStatus").textContent = "Test pannitu irukken…";
    try {
      await testProviderKey(s);
      saveSettings(s);
      $("settingsStatus").textContent = "Key work aagudhu ✅ Save-um panniten.";
    } catch (err) {
      $("settingsStatus").textContent = friendlyError(err, s.provider);
    }
  });

  /* Voice dictation */
  function stopListening() {
    if (state.recognition) { try { state.recognition.stop(); } catch (e) {} }
    state.recognition = null;
    if (state.listeningBtn) state.listeningBtn.textContent = state.listeningBtn.dataset.label;
    state.listeningBtn = null;
  }
  document.querySelectorAll("[data-mic]").forEach(function (btn) {
    btn.dataset.label = btn.textContent;
    btn.addEventListener("click", function () {
      if (state.recognition) { stopListening(); return; }
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        $("voiceStatus").textContent = "Indha browser-la voice dictation illa 😕 Type pannunga, illa Safari/Chrome-la open pannunga.";
        return;
      }
      var target = $(btn.dataset.mic);
      var rec = new SR();
      rec.lang = $("voiceLang").value;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      state.recognition = rec;
      state.listeningBtn = btn;
      btn.textContent = "⏹️ Kekkudhu… niruththa tap pannunga";
      $("voiceStatus").textContent = "Pesunga 🎙️ Mudinjadhum text varum, apram edit pannikalam.";
      rec.onresult = function (e) {
        var text = "";
        for (var i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
        target.value = (target.value ? target.value.trim() + " " : "") + text.trim();
        $("voiceStatus").textContent = "Voice text aayiduchu ✅ Sariya irukka nu paathu edit pannikonga.";
      };
      rec.onerror = function (e) {
        var msgs = {
          "not-allowed": "Mic permission kedakkala 😕 Browser settings-la microphone allow pannunga.",
          "service-not-allowed": "Mic permission kedakkala 😕 Browser settings-la microphone allow pannunga.",
          "no-speech": "Satham kekkala 😕 Konjam sathama marupadiyum pesunga.",
          "audio-capture": "Mic kedakkala 😕 Vera app mic use pannudha nu check pannunga.",
          "network": "Voice-ku internet thevai 😕 Connection check pannunga."
        };
        $("voiceStatus").textContent = msgs[e.error] || "Voice work aagala 😕 Type panniye kudunga.";
      };
      rec.onend = stopListening;
      try { rec.start(); } catch (e) {
        stopListening();
        $("voiceStatus").textContent = "Voice start aagala 😕 Marupadiyum try pannunga.";
      }
    });
  });

  /* Copy + listen */
  function copyText(text, btn) {
    function done() {
      var old = btn.textContent;
      btn.textContent = "✅ Copied";
      setTimeout(function () { btn.textContent = old; }, 1500);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else { fallbackCopy(text); done(); }
  }
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    ta.remove();
  }
  function speak(text) {
    if (!("speechSynthesis" in window)) {
      setStatus("Indha browser-la voice playback illa 😕");
      return;
    }
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = state.language === "Hindi" ? "hi-IN"
      : state.language === "English" ? "en-IN" : "ta-IN";
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  }
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      copyText($(btn.dataset.copy).textContent, btn);
    });
  });
  document.querySelectorAll("[data-listen]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      speak($(btn.dataset.listen).textContent);
    });
  });

  /* Picture attachment: resize/compress in browser, memory only */
  function handlePicFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      showError("Idhu image file illa 😕 Photo illa screenshot select pannunga.");
      return;
    }
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      var max = 1280;
      var scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      var canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      var dataUrl = canvas.toDataURL("image/jpeg", 0.82);
      state.image = {
        dataUrl: dataUrl, mime: "image/jpeg",
        base64: dataUrl.split(",")[1] || ""
      };
      $("picImg").src = dataUrl;
      $("picPreview").hidden = false;
      $("picInfo").textContent = "Pic ready ✅ (" + canvas.width + "×" + canvas.height +
        ") Indha request-ku mattum use aagum, save aagadhu.";
      showError("");
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      showError("Pic open aagala 😕 Vera pic try pannunga.");
    };
    img.src = url;
  }
  $("picBtn").addEventListener("click", function () { $("picInput").click(); });
  $("picReplace").addEventListener("click", function () { $("picInput").click(); });
  $("picInput").addEventListener("change", function (e) {
    handlePicFile(e.target.files && e.target.files[0]);
    e.target.value = "";
  });
  $("picRemove").addEventListener("click", function () {
    state.image = null;
    $("picImg").removeAttribute("src");
    $("picPreview").hidden = true;
  });

  /* Saved lines, separated by conversation label */
  function currentConversation() {
    return $("conversation").value.trim() || "General";
  }
  function renderConversations() {
    var labels = [];
    loadSaved().forEach(function (item) {
      if (labels.indexOf(item.conversation) < 0) labels.push(item.conversation);
    });
    $("conversationList").innerHTML = labels.map(function (l) {
      return '<option value="' + esc(l) + '"></option>';
    }).join("");
  }
  function renderSaved() {
    var conv = currentConversation();
    var favOnly = $("favOnly").checked;
    var items = loadSaved().filter(function (item) {
      return item.conversation === conv && (!favOnly || item.favourite);
    });
    var list = $("savedList");
    if (!items.length) {
      list.innerHTML = '<p class="empty">“' + esc(conv) + '” conversation-la innum saved lines illa. ' +
        'Reply generate panna ingaye save aagum 💛</p>';
      return;
    }
    list.innerHTML = items.map(function (item) {
      var when = new Date(item.ts).toLocaleString();
      var score = item.score === null || item.score === undefined ? "" : " · " + item.score + "/10";
      return '<div class="saved-item" data-id="' + esc(item.id) + '">' +
        '<div class="meta">' + esc(item.mode) + " · " + esc(item.language) + score + " · " + esc(when) + "</div>" +
        '<p class="best-line">' + esc(item.best) + "</p>" +
        (item.bestTanglishMeaning
          ? '<p class="meaning">Tanglish meaning: ' + esc(item.bestTanglishMeaning) + "</p>" : "") +
        '<div class="row-btns">' +
        '<button class="small-btn" type="button" data-act="copy">📋 Copy</button>' +
        '<button class="small-btn" type="button" data-act="listen">🔊 Kelunga</button>' +
        '<button class="small-btn" type="button" data-act="fav">' +
          (item.favourite ? "⭐ Favourite" : "🤍 Favourite") + "</button>" +
        '<button class="small-btn danger" type="button" data-act="del">🗑️ Delete</button>' +
        "</div></div>";
    }).join("");
  }
  $("savedList").addEventListener("click", function (e) {
    var btn = e.target.closest("[data-act]");
    if (!btn) return;
    var id = btn.closest(".saved-item").dataset.id;
    var items = loadSaved();
    var item = items.find(function (i) { return i.id === id; });
    if (!item) return;
    if (btn.dataset.act === "copy") copyText(item.best, btn);
    if (btn.dataset.act === "listen") {
      var keep = state.language;
      state.language = item.language;
      speak(item.best);
      state.language = keep;
    }
    if (btn.dataset.act === "fav") {
      item.favourite = !item.favourite;
      storeSaved(items); renderSaved(); syncFavBtn();
    }
    if (btn.dataset.act === "del") {
      storeSaved(items.filter(function (i) { return i.id !== id; }));
      renderSaved(); renderConversations();
    }
  });
  $("conversation").addEventListener("input", renderSaved);
  $("favOnly").addEventListener("change", renderSaved);

  function syncFavBtn() {
    var item = loadSaved().find(function (i) { return i.id === state.currentId; });
    $("favBtn").textContent = item && item.favourite ? "⭐ Favourite" : "🤍 Favourite";
  }
  $("favBtn").addEventListener("click", function () {
    if (!state.currentId) return;
    var items = loadSaved();
    var item = items.find(function (i) { return i.id === state.currentId; });
    if (!item) return;
    item.favourite = !item.favourite;
    storeSaved(items); renderSaved(); syncFavBtn();
  });

  /* Generate */
  $("generateBtn").addEventListener("click", async function () {
    showError("");
    var me = $("meText").value.trim();
    var she = $("sheText").value.trim();
    if (!me && !she && !state.image) {
      showError("Munaadi Me illa She message type pannunga, illa pic attach pannunga 😊");
      return;
    }
    if (state.mode === "Playboy" && !$("adultConfirm").checked) {
      showError("Playboy mode-ku munaadi aval 18+ dhaan nu confirm pannunga ✅");
      $("adultConfirm").focus();
      return;
    }
    var settings = loadSettings();
    var key = settings.provider === "groq" ? settings.groqKey : settings.geminiKey;
    if (!key) {
      showError("Munaadi Settings-la unga own API key save pannunga ⚙️ App unga key-oda dhaan work aagum, yaarukkum lock illa.");
      fillSettingsForm();
      if (typeof $("settingsDialog").showModal === "function") $("settingsDialog").showModal();
      return;
    }
    if (!navigator.onLine) {
      showError("Internet illa 😕 AI reply generate panna internet thevai. Saved lines offline-um paakkalam.");
      return;
    }
    var btn = $("generateBtn");
    btn.disabled = true;
    setStatus("Mithu yosichittu irukken… ✨");
    try {
      var input = {
        conversation: currentConversation(), me: me, she: she,
        mode: state.mode, language: state.language
      };
      var result = await generateReply(settings, input, state.image);
      $("resultCard").hidden = false;
      $("scoreBadge").textContent = result.score === null
        ? "Score: —" : "Unga line: " + result.score + "/10";
      $("correctedText").textContent = result.corrected || "(Me line illa — best suggestion paarunga)";
      $("correctedMeaning").textContent = result.correctedTanglishMeaning
        ? "Tanglish meaning: " + result.correctedTanglishMeaning : "";
      $("bestText").textContent = result.best;
      $("bestMeaning").textContent = result.bestTanglishMeaning
        ? "Tanglish meaning: " + result.bestTanglishMeaning : "";
      $("tipText").textContent = result.tip ? "💡 " + result.tip : "";

      var item = {
        id: String(Date.now()) + "-" + Math.random().toString(36).slice(2, 8),
        ts: Date.now(), conversation: input.conversation,
        mode: input.mode, language: input.language, me: me, she: she,
        score: result.score, corrected: result.corrected,
        correctedTanglishMeaning: result.correctedTanglishMeaning,
        best: result.best, bestTanglishMeaning: result.bestTanglishMeaning,
        tip: result.tip, favourite: false
      };
      var items = loadSaved();
      items.unshift(item);
      storeSaved(items.slice(0, 300));
      state.currentId = item.id;
      renderSaved(); renderConversations(); syncFavBtn();
      setStatus("Ready Hussain 😎 Pidicha line-a copy panni anuppunga.");
      $("resultCard").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      setStatus("");
      showError(friendlyError(err, settings.provider));
    } finally {
      btn.disabled = false;
    }
  });

  renderSaved();
  renderConversations();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js", { updateViaCache: "none" })
        .then(function (reg) { return reg.update(); })
        .catch(function () { /* offline shell optional */ });
    });
  }
}
