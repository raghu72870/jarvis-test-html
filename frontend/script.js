// ===== 1. API KEY =====
let API_KEY = localStorage.getItem('jarvis_key');
if(!API_KEY){
  API_KEY = prompt('Enter your Gemini API Key:');
  if(API_KEY) localStorage.setItem('jarvis_key', API_KEY);
}

// ===== 2. MODELS (fail ayithe next try) =====
const MODELS = ["gemini-3.6-flash", "gemini-flash-latest"];

const chat = document.getElementById('chat');
const input = document.getElementById('msg');
const micBtn = document.getElementById('mic-btn');

// ===== 3. CONVERSATION HISTORY =====
const history = [];

// ===== 4. GEMINI BRAIN =====
async function callGemini(){
  let lastErr;
  for(const m of MODELS){
    try{
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${API_KEY}`,
        {
          method: "POST",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({contents: history})
        }
      );
      const data = await res.json();

      if(data.error){
        lastErr = new Error(data.error.message);
        if(/high demand|temporary|quota|rate|unavailable|no longer available|deprecated/i.test(data.error.message)) continue;
        throw lastErr;
      }

      const cand = data.candidates?.[0];
      if(!cand?.content) throw new Error(data.promptFeedback?.blockReason || 'No response');
      return cand.content.parts.map(p => p.text).join('');
    }catch(e){
      lastErr = e;
    }
  }
  throw lastErr;
}

async function askGemini(p){
  history.push({role: 'user', parts: [{text: p}]});
  const placeholder = add('J.A.R.V.I.S: Thinking...', 'ai');
  try{
    const reply = await callGemini();
    history.push({role: 'model', parts: [{text: reply}]});
    placeholder.innerText = 'J.A.R.V.I.S: ' + reply;
    speak(reply);
  }catch(e){
    history.pop(); // failed question ni history nundi teeseyyi
    placeholder.innerText = 'J.A.R.V.I.S: ERROR - ' + e.message;
  }
}

// ===== 5. SPEECH RECOGNITION =====
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const rec = new SR();
rec.lang = 'en-US'; // Telugu kosam 'te-IN'
let listening = false;

rec.onresult = (e) => {
  const t = e.results[0][0].transcript;
  add('YOU: ' + t, 'user');
  askGemini(t);
};
rec.onend = () => {
  listening = false;
  micBtn.innerText = '🎤';
};
micBtn.onclick = () => {
  if(listening) return;
  try{
    rec.start();
    listening = true;
    micBtn.innerText = 'LISTENING...';
  }catch(e){
    console.error(e);
  }
};

// ===== 6. TEXT-TO-SPEECH =====
let voices = [];
function loadVoices(){ voices = speechSynthesis.getVoices(); }
loadVoices();
speechSynthesis.onvoiceschanged = loadVoices;

function speak(t){
  speechSynthesis.cancel(); // ippude matladuthunte aapi new reply matladuthundi
  const u = new SpeechSynthesisUtterance(t);
  u.rate = 1.05;
  u.pitch = 0.85;
  const v = voices.find(v => v.lang.startsWith('en'));
  if(v) u.voice = v;
  speechSynthesis.speak(u);
}

// ===== 7. TEXT SEND BUTTON =====
document.getElementById('send').onclick = () => {
  const t = input.value.trim();
  if(!t) return;
  add('YOU: ' + t, 'user');
  input.value = '';
  askGemini(t);
};

function add(t, w){
  const d = document.createElement('div');
  d.className = 'msg ' + w;
  d.innerText = t;
  chat.appendChild(d);
  chat.scrollTop = chat.scrollHeight;
  return d; // placeholder update cheyyadaniki element ni return chestundi
}
