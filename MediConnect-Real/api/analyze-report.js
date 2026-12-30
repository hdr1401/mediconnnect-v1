export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not configured on Vercel.' });
  }

  const { fileBase64, mimeType } = req.body || {};
  if (!fileBase64 || !mimeType) {
    return res.status(400).json({ error: 'Report file is required.' });
  }

  const prompt = `You are a helpful medical report analyzer for patients and doctors.
Analyze the uploaded lab/medical report and return ONLY valid JSON with this exact structure:
{
  "reportType": "e.g. Complete Blood Count (CBC) / Lipid Profile",
  "summary": "2-3 sentence simple explanation of overall health status",
  "findings": [
    {
      "parameter": "e.g. Hemoglobin",
      "value": "e.g. 11.2 g/dL",
      "status": "Normal" | "High" | "Low" | "Attention",
      "note": "Short 1-line meaning"
    }
  ],
  "recommendations": ["Short actionable point 1", "Point 2", "Point 3"],
  "disclaimer": "This AI analysis is for informational purposes only and not a medical diagnosis. Please consult a qualified doctor."
}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType, data: fileBase64 } }
              ]
            }
          ],
          generationConfig: {
            responseMimeType: 'application/json'
          }
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.error?.message || 'Gemini API request failed');
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    const parsed = JSON.parse(rawText);
    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
