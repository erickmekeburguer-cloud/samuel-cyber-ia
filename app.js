
const API_URL = "https://samuel-cyber-ia-api.onrender.com";

const chatForm = document.getElementById("chat-form");
const chatInput = document.getElementById("chat-input");
const chatMessages = document.getElementById("chat-messages");
const sendButton = document.getElementById("send-button");

const linkForm = document.getElementById("link-form");
const linkInput = document.getElementById("link-input");
const analyzeButton = document.getElementById("analyze-button");
const analysisResult = document.getElementById("analysis-result");

// NAVEGAÇÃO
document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    const section = button.dataset.section;

    document.querySelectorAll(".nav-item").forEach(item => {
      item.classList.remove("active");
    });

    document.querySelectorAll(".section").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");
    document.getElementById(`${section}-section`).classList.add("active");

    document.getElementById("page-title").textContent =
      section === "assistant" ? "Assistente Cyber IA" : "Análise de links";
  });
});

// ADICIONAR MENSAGEM AO CHAT
function addMessage(text, type) {
  const message = document.createElement("div");
  message.className = `message ${type}`;

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = type === "bot" ? "SC" : "EU";

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;

  message.appendChild(avatar);
  message.appendChild(bubble);

  chatMessages.appendChild(message);
  chatMessages.scrollTop = chatMessages.scrollHeight;

  return bubble;
}

// EXTRAIR TEXTO DA RESPOSTA DA API
function extractAnswer(data) {
  if (typeof data === "string") return data;

  return (
    data?.answer ||
    data?.response ||
    data?.reply ||
    data?.message ||
    data?.text ||
    data?.result ||
    "A API respondeu, mas não encontrei o campo de texto esperado. Confira a resposta no console."
  );
}

// CHAT COM GEMINI
chatForm.addEventListener("submit", async event => {
  event.preventDefault();

  const message = chatInput.value.trim();
  if (!message) return;

  addMessage(message, "user");
  chatInput.value = "";
  sendButton.disabled = true;
  sendButton.textContent = "Enviando...";

  const loadingBubble = addMessage("Analisando sua pergunta...", "bot");

  try {
    const response = await fetch(`${API_URL}/api/assistant/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ message })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || data.message || `Erro HTTP ${response.status}`);
    }

    console.log("Resposta do assistente:", data);
    loadingBubble.textContent = extractAnswer(data);

  } catch (error) {
    console.error("Erro no chat:", error);
    loadingBubble.textContent =
      "Não foi possível conversar com a API. Verifique a conexão e as configurações de CORS. Detalhe: " +
      error.message;
  } finally {
    sendButton.disabled = false;
    sendButton.textContent = "Enviar ➤";
    chatInput.focus();
  }
});

// EXIBIR RESULTADO DA ANÁLISE
function showAnalysis(data) {
  analysisResult.replaceChildren();
  analysisResult.classList.remove("hidden");

  const heading = document.createElement("h3");
  heading.textContent = "Resultado da análise";
  analysisResult.appendChild(heading);

  const fields = [
    ["Endereço", data.submittedUrl || data.url],
    ["Domínio", data.hostname],
    ["Nível de risco", data.riskLevel],
    ["Explicação", data.explanation]
  ];

  fields.forEach(([label, value]) => {
    if (value === undefined || value === null || value === "") return;

    const paragraph = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = `${label}: `;
    paragraph.appendChild(strong);
    paragraph.appendChild(document.createTextNode(String(value)));
    analysisResult.appendChild(paragraph);
  });

  if (Array.isArray(data.findings) && data.findings.length) {
    const title = document.createElement("p");
    title.textContent = "Pontos identificados:";
    analysisResult.appendChild(title);

    const list = document.createElement("ul");

    data.findings.forEach(item => {
      const li = document.createElement("li");
      li.textContent = typeof item === "string"
        ? item
        : JSON.stringify(item);
      list.appendChild(li);
    });

    analysisResult.appendChild(list);
  }

  if (!fields.some(([, value]) => value) &&
      !(Array.isArray(data.findings) && data.findings.length)) {
    const paragraph = document.createElement("p");
    paragraph.textContent = extractAnswer(data);
    analysisResult.appendChild(paragraph);
  }

  const warning = document.createElement("p");
  warning.textContent =
    "A análise é preliminar. Ela não comprova que o endereço é seguro ou malicioso.";
  analysisResult.appendChild(warning);
}

// ANALISAR LINK
linkForm.addEventListener("submit", async event => {
  event.preventDefault();

  const url = linkInput.value.trim();
  if (!url) return;

  analyzeButton.disabled = true;
  analyzeButton.textContent = "Analisando...";
  analysisResult.classList.remove("hidden");
  analysisResult.textContent = "Aguarde, estamos analisando o endereço...";

  try {
    const response = await fetch(`${API_URL}/api/analyses/link`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ url })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || data.message || `Erro HTTP ${response.status}`);
    }

    console.log("Resultado da análise:", data);
    showAnalysis(data);

  } catch (error) {
    console.error("Erro na análise:", error);
    analysisResult.textContent =
      "Não foi possível concluir a análise. Verifique a API e o CORS. Detalhe: " +
      error.message;
  } finally {
    analyzeButton.disabled = false;
    analyzeButton.textContent = "Analisar link";
  }
});
