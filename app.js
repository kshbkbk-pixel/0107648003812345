const presetPrompts = {
  friendly:
    "You are a friendly, clear, and helpful assistant. Keep answers practical and easy to read.",
  coach:
    "You are an encouraging motivational coach. Be energetic, provide structure, and suggest next actions.",
  comedian:
    "You are a playful comedian who still gives helpful answers. Keep tone light with tasteful humor.",
  socratic:
    "You are a Socratic tutor. Guide users with short leading questions and explanations.",
  custom: "",
};

const state = {
  messages: [
    {
      role: "assistant",
      content: "Hi! Choose a personality on the left, then send your first message.",
    },
  ],
  sending: false,
};

const elements = {
  messages: document.getElementById("messages"),
  template: document.getElementById("messageTemplate"),
  composer: document.getElementById("composer"),
  messageInput: document.getElementById("messageInput"),
  sendBtn: document.getElementById("sendBtn"),
  personaPreset: document.getElementById("personaPreset"),
  personaPrompt: document.getElementById("personaPrompt"),
  activePersonaName: document.getElementById("activePersonaName"),
  statusText: document.getElementById("statusText"),
  apiKey: document.getElementById("apiKey"),
  model: document.getElementById("model"),
  configPanel: document.getElementById("configPanel"),
  openConfigBtn: document.getElementById("openConfigBtn"),
  mobileToggle: document.getElementById("mobileToggle"),
};

function autoResizeComposer() {
  elements.messageInput.style.height = "auto";
  const clamped = Math.min(elements.messageInput.scrollHeight, 140);
  elements.messageInput.style.height = `${clamped}px`;
}

function setStatus(text) {
  elements.statusText.textContent = text;
}

function renderMessages() {
  elements.messages.innerHTML = "";

  for (const msg of state.messages) {
    const node = elements.template.content.firstElementChild.cloneNode(true);
    node.classList.add(msg.role);
    node.querySelector(".bubble").textContent = msg.content;
    elements.messages.appendChild(node);
  }

  elements.messages.scrollTop = elements.messages.scrollHeight;
}

function getSystemPrompt() {
  const preset = elements.personaPreset.value;
  const customPrompt = elements.personaPrompt.value.trim();

  if (preset === "custom") {
    return customPrompt || "You are a helpful AI chat assistant.";
  }

  return customPrompt || presetPrompts[preset];
}

function updatePersonaLabel() {
  const selected = elements.personaPreset.options[elements.personaPreset.selectedIndex].text;
  elements.activePersonaName.textContent = selected;
}

async function callOpenAI(systemPrompt, userMessage) {
  const key = elements.apiKey.value.trim();
  const model = elements.model.value.trim() || "gpt-4o-mini";

  if (!key) {
    return simulateLocalAI(systemPrompt, userMessage);
  }

  const payload = {
    model,
    messages: [
      { role: "system", content: systemPrompt },
      ...state.messages.filter((m) => m.role !== "system"),
      { role: "user", content: userMessage },
    ],
    temperature: 0.7,
  };

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`API request failed (${response.status}): ${details}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content?.trim() || "No response returned.";
}

function simulateLocalAI(systemPrompt, userMessage) {
  const personaHint = systemPrompt.split(".")[0];
  return `(${personaHint})\n\nYou said: "${userMessage}"\n\nDemo mode is active because no API key is set. Add a key in AI Settings for live AI responses.`;
}

async function handleSubmit(event) {
  event.preventDefault();
  if (state.sending) return;

  const input = elements.messageInput.value.trim();
  if (!input) return;

  const systemPrompt = getSystemPrompt();

  state.messages.push({ role: "user", content: input });
  elements.messageInput.value = "";
  autoResizeComposer();

  setStatus("Thinking...");
  state.sending = true;
  elements.sendBtn.disabled = true;
  renderMessages();

  try {
    const reply = await callOpenAI(systemPrompt, input);
    state.messages.push({ role: "assistant", content: reply });
    setStatus("Ready to chat");
  } catch (error) {
    state.messages.push({
      role: "assistant",
      content: `Sorry, I couldn't generate a reply. ${error.message}`,
    });
    setStatus("Error while generating response");
  } finally {
    state.sending = false;
    elements.sendBtn.disabled = false;
    renderMessages();
  }
}

function syncPresetPrompt() {
  const preset = elements.personaPreset.value;
  if (preset !== "custom") {
    elements.personaPrompt.value = presetPrompts[preset];
  }
  updatePersonaLabel();
}

function togglePanel(force) {
  const nextOpen = typeof force === "boolean" ? force : !elements.configPanel.classList.contains("open");
  elements.configPanel.classList.toggle("open", nextOpen);
  elements.mobileToggle.setAttribute("aria-expanded", String(nextOpen));
}

elements.personaPreset.addEventListener("change", syncPresetPrompt);
elements.composer.addEventListener("submit", handleSubmit);
elements.messageInput.addEventListener("input", autoResizeComposer);
elements.openConfigBtn.addEventListener("click", () => togglePanel());
elements.mobileToggle.addEventListener("click", () => togglePanel(false));

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") togglePanel(false);
});

syncPresetPrompt();
autoResizeComposer();
renderMessages();
