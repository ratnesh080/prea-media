const statusEl = document.getElementById("status");
const textResult = document.getElementById("textResult");
const toneEl = document.getElementById("tone");
const intentEl = document.getElementById("intent");
const enhancedPromptEl = document.getElementById("enhancedPrompt");
const generatedImageWrap = document.getElementById("generatedImageWrap");
const imageAnalysisEl = document.getElementById("imageAnalysis");
const variationWrap = document.getElementById("variationWrap");

function setStatus(message) {
  statusEl.textContent = message;
}

function addImage(container, src, alt) {
  const img = document.createElement("img");
  img.src = src;
  img.alt = alt;
  container.appendChild(img);
}

document.getElementById("enhanceBtn").addEventListener("click", async () => {
  const prompt = document.getElementById("textPrompt").value.trim();
  if (!prompt) {
    setStatus("Please enter a text prompt.");
    return;
  }

  setStatus("Enhancing prompt...");
  generatedImageWrap.innerHTML = "";

  try {
    const res = await fetch("/api/text/enhance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Enhancement failed");

    toneEl.textContent = data.tone;
    intentEl.textContent = data.intent;
    enhancedPromptEl.value = data.enhancedPrompt;
    textResult.classList.remove("hidden");
    setStatus(`Prompt enhanced using ${data.provider}.`);
  } catch (error) {
    setStatus(error.message);
  }
});

document.getElementById("approveGenerateBtn").addEventListener("click", async () => {
  const approvedPrompt = enhancedPromptEl.value.trim();
  if (!approvedPrompt) {
    setStatus("Enhanced prompt cannot be empty.");
    return;
  }

  setStatus("Generating image from approved prompt...");
  generatedImageWrap.innerHTML = "";

  try {
    const res = await fetch("/api/text/generate-image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approvedPrompt }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Generation failed");

    addImage(generatedImageWrap, data.imageUrl, "Generated image");
    setStatus(`Generated image using ${data.provider}.`);
  } catch (error) {
    setStatus(error.message);
  }
});

document.getElementById("analyzeImageBtn").addEventListener("click", async () => {
  const file = document.getElementById("imageInput").files[0];
  if (!file) {
    setStatus("Please upload an image first.");
    return;
  }

  setStatus("Analyzing uploaded image...");
  imageAnalysisEl.textContent = "";

  const form = new FormData();
  form.append("image", file);

  try {
    const res = await fetch("/api/image/analyze", {
      method: "POST",
      body: form,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Image analysis failed");

    imageAnalysisEl.textContent = JSON.stringify(data.analysis, null, 2);
    setStatus(`Image analyzed using ${data.provider}.`);
  } catch (error) {
    setStatus(error.message);
  }
});

document.getElementById("variationBtn").addEventListener("click", async () => {
  const file = document.getElementById("imageInput").files[0];
  const themeHint = document.getElementById("themeHint").value.trim();
  if (!file) {
    setStatus("Please upload an image first.");
    return;
  }

  setStatus("Generating image variations...");
  variationWrap.innerHTML = "";

  const form = new FormData();
  form.append("image", file);
  form.append("themeHint", themeHint);

  try {
    const res = await fetch("/api/image/variations", {
      method: "POST",
      body: form,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Variation generation failed");

    (data.variations || []).forEach((src, idx) => {
      addImage(variationWrap, src, `Variation ${idx + 1}`);
    });
    setStatus(`Generated ${data.variations.length} variation(s) using ${data.provider}.`);
  } catch (error) {
    setStatus(error.message);
  }
});
