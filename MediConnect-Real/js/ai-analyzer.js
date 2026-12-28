const AIAnalyzer = {
  recognition: null,

  async extractFromPDF(file) {
    if (!window.pdfjsLib) throw new Error('PDF.js library not loaded.');
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      fullText += content.items.map(item => item.str).join(' ') + '\n';
    }
    return fullText.trim();
  },

  async extractFromImage(file, onProgress) {
    if (!window.Tesseract) throw new Error('Tesseract.js library not loaded.');
    const result = await Tesseract.recognize(file, 'eng', {
      logger: m => {
        if (m.status === 'recognizing text' && onProgress) {
          onProgress(Math.round(m.progress * 100));
        }
      }
    });
    return result.data.text.trim();
  },

  async explainReport({ reportText, question, language }) {
    const prompt = `You are a helpful medical report assistant for MediConnect.
Explain the following medical report in simple, patient-friendly ${language}.
Highlight any values that look abnormal, summarize key takeaways, and include a brief reminder to consult a licensed doctor.
${question ? `Patient Question: ${question}` : ''}

Medical Report Text:
${reportText}`;

    const res = await fetch('/api/explain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Failed to reach /api/explain. Run this project with "vercel dev" and set GEMINI_API_KEY in .env.local.');
    }
    return data.explanation;
  },

  startVoiceInput(langCode, onResult, onError) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      onError?.('Web Speech API is not supported in this browser. Use Chrome or Edge.');
      return;
    }
    this.recognition = new SpeechRec();
    this.recognition.lang = langCode;
    this.recognition.interimResults = false;
    this.recognition.onresult = (e) => onResult?.(e.results[0][0].transcript);
    this.recognition.onerror = (e) => onError?.(e.error || 'Voice input failed.');
    this.recognition.start();
  },

  speakText(text, langCode) {
    if (!('speechSynthesis' in window)) {
      UI.toast('Voice output is not supported in this browser.', 'warning');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = langCode;
    utter.rate = 0.98;
    window.speechSynthesis.speak(utter);
  },

  stopSpeaking() {
    window.speechSynthesis?.cancel();
  }
};
