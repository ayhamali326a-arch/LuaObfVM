const statusEl = document.getElementById("status");
const inputEl = document.getElementById("input");
const outputEl = document.getElementById("output");
const fileInputEl = document.getElementById("fileInput");
const useMinifyEl = document.getElementById("useMinify");

function setStatus(msg, isErr = false) {
  statusEl.style.color = isErr ? "#f85149" : "#3fb950";
  statusEl.textContent = msg;
}

function loadFile(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    inputEl.value = String(reader.result || "");
    setStatus("تم تحميل الملف: " + file.name);
  };
  reader.onerror = () => {
    setStatus("تعذّر قراءة الملف.", true);
  };
  reader.readAsText(file);
}

function stripCommentsSimple(code) {
  return code
    .replace(/--\[\[[\s\S]*?\]\]/g, "")
    .replace(/--.*$/gm, "")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}

function randomName(len = 8) {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let out = "_";
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function obfuscate() {
  let src = inputEl.value;
  if (!src || !src.trim()) {
    setStatus("اكتب أو ارفع كود Lua أولاً.", true);
    return;
  }

  if (useMinifyEl.checked) {
    src = stripCommentsSimple(src);
  }

  const encoder = new TextEncoder();
  const bytes = encoder.encode(src);
  const key = Math.floor(Math.random() * 200) + 31;

  const encBytes = Array.from(bytes).map(
    (b, i) => (b ^ ((key + i * 7) % 256)) & 255
  );

  const vArr = randomName();
  const vKey = randomName();
  const vOut = randomName();
  const vIdx = randomName();
  const vFn = randomName();
  const vLoad = randomName();

  const wrapper =
    `local ${vArr}={${encBytes.join(",")}}\n` +
    `local ${vKey}=${key}\n` +
    `local ${vOut}={}\n` +
    `local ${vFn}=(bit32 and bit32.bxor) or function(a,b) local r,p=0,1 while a>0 or b>0 do local ra,rb=a%2,b%2 if ra~=rb then r=r+p end a=(a-ra)/2 b=(b-rb)/2 p=p*2 end return r end\n` +
    `for ${vIdx}=1,#${vArr} do\n` +
    `  ${vOut}[${vIdx}]=string.char(${vFn}(${vArr}[${vIdx}],(${vKey}+(${vIdx}-1)*7)%256))\n` +
    `end\n` +
    `local ${vLoad}=loadstring or load\n` +
    `return ${vLoad}(table.concat(${vOut}))()`;

  outputEl.value = wrapper;
  setStatus("تم التشفير بنجاح.");
}

async function copyOutput() {
  if (!outputEl.value) {
    setStatus("ماكو كود مشفّر للنسخ.", true);
    return;
  }
  try {
    await navigator.clipboard.writeText(outputEl.value);
    setStatus("تم نسخ الكود.");
  } catch {
    outputEl.select();
    document.execCommand("copy");
    setStatus("تم نسخ الكود.");
  }
}

function downloadOutput() {
  if (!outputEl.value) {
    setStatus("ماكو كود مشفّر للتحميل.", true);
    return;
  }
  const blob = new Blob([outputEl.value], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(urlOrEmpty(blob));
  const a = document.createElement("a");
  a.href = url;
  a.download = "obfuscated.lua";
  a.click();
  URL.revokeObjectURL(url);
  setStatus("تم تحميل obfuscated.lua");
}

function urlOrEmpty(blob) {
  return blob;
}

function clearAll() {
  inputEl.value = "";
  outputEl.value = "";
  fileInputEl.value = "";
  setStatus("");
}

document.getElementById("obfBtn").addEventListener("click", obfuscate);
document.getElementById("copyBtn").addEventListener("click", copyOutput);
document.getElementById("downloadBtn").addEventListener("click", downloadOutput);
document.getElementById("clearBtn").addEventListener("click", clearAll);
fileInputEl.addEventListener("change", loadFile);
