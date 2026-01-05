
import { GoogleGenAI, Type, Modality, GenerateContentResponse, LiveServerMessage } from "@google/genai";
import { AIAnalysisResult, IncidentCategory, Severity, Location, AspectRatio } from "../types";

/**
 * Creates a fresh instance of the AI client to ensure 
 * the latest API key from process.env.API_KEY is used.
 */
const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Basic Incident Analysis (Gemini 3 Flash)
 */
export const analyzeIncident = async (
  description: string, 
  imageBase64?: string, 
  audioBase64?: string,
  location?: Location
): Promise<AIAnalysisResult> => {
  const ai = getAI();
  const prompt = `
    Analyze the following safety incident report. 
    Context:
    - Text: ${description || "N/A"}
    ${location ? `- Location Coordinates: Lat ${location.lat}, Lng ${location.lng}` : ''}
    
    TASK:
    1. Classify into: Medical Emergency, Security Threat, Infrastructure Hazard, Harassment/Safety, or Other.
    2. Determine Severity: Critical, High, Medium, or Low.
    3. Provide a concise summary and 3 immediate recommended actions.
  `;

  const parts: any[] = [{ text: prompt }];
  if (imageBase64) parts.push({ inlineData: { mimeType: "image/jpeg", data: imageBase64.split(',')[1] || imageBase64 } });
  if (audioBase64) parts.push({ inlineData: { mimeType: "audio/webm", data: audioBase64.split(',')[1] || audioBase64 } });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            category: { type: Type.STRING },
            severity: { type: Type.STRING },
            summary: { type: Type.STRING },
            actions: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["category", "severity", "summary", "actions"]
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return {
      category: result.category as IncidentCategory,
      severity: result.severity as Severity,
      summary: result.summary,
      actions: result.actions
    };
  } catch (error) {
    console.error("AI Analysis failed:", error);
    return { category: IncidentCategory.OTHER, severity: Severity.MEDIUM, summary: "Manual review required.", actions: ["Verify status"] };
  }
};

/**
 * Image Generation (Gemini 3 Pro Image)
 */
export const generateImage = async (prompt: string, aspectRatio: AspectRatio): Promise<string> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: { parts: [{ text: prompt }] },
    config: {
      imageConfig: { aspectRatio: aspectRatio as any, imageSize: "1K" }
    },
  });

  for (const part of response.candidates![0].content.parts) {
    if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
  }
  throw new Error("No image generated");
};

/**
 * Image Editing (Gemini 2.5 Flash Image)
 */
export const editImage = async (prompt: string, imageBase64: string): Promise<string> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        { inlineData: { data: imageBase64.split(',')[1], mimeType: 'image/png' } },
        { text: prompt }
      ],
    },
  });

  for (const part of response.candidates![0].content.parts) {
    if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
  }
  throw new Error("No edited image generated");
};

/**
 * Video Generation (Veo 3.1 Fast)
 */
export const generateVideo = async (prompt: string, aspectRatio: '16:9' | '9:16', startImageBase64?: string): Promise<string> => {
  const ai = getAI();
  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt,
    ...(startImageBase64 ? { image: { imageBytes: startImageBase64.split(',')[1], mimeType: 'image/png' } } : {}),
    config: { numberOfVideos: 1, resolution: '720p', aspectRatio }
  });

  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 10000)); // Veo polling interval recommended 10s
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  const res = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
  const blob = await res.blob();
  return URL.createObjectURL(blob);
};

/**
 * Search Grounding (Gemini 3 Flash)
 */
export const searchSafetyInfo = async (query: string): Promise<{ text: string, links: any[] }> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: query,
    config: { tools: [{ googleSearch: {} }] },
  });
  return {
    text: response.text || "",
    links: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
  };
};

/**
 * Maps Grounding (Gemini 2.5 Flash)
 */
export const findNearbySafety = async (query: string, location?: Location): Promise<{ text: string, links: any[] }> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: query,
    config: {
      tools: [{ googleMaps: {} }],
      toolConfig: {
        retrievalConfig: {
          latLng: location ? { latitude: location.lat, longitude: location.lng } : undefined
        }
      }
    },
  });
  return {
    text: response.text || "",
    links: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
  };
};

/**
 * Complex Task Analysis (Gemini 3 Pro with Thinking)
 */
export const performComplexAnalysis = async (query: string): Promise<string> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: query,
    config: {
      thinkingConfig: { thinkingBudget: 32768 }
    },
  });
  return response.text || "";
};

/**
 * Audio Transcription (Gemini 3 Flash)
 */
export const transcribeAudio = async (audioBase64: string): Promise<string> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        { text: "Transcribe this audio exactly as heard." },
        { inlineData: { data: audioBase64.split(',')[1], mimeType: 'audio/webm' } }
      ]
    },
  });
  return response.text || "";
};

/**
 * Generate Speech (Gemini 2.5 Flash TTS)
 */
export const textToSpeech = async (text: string, voice: string = 'Kore'): Promise<AudioBuffer> => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("No audio returned");

  const ctx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  const bytes = decodeBase64(base64Audio);
  return await decodeAudioData(bytes, ctx, 24000, 1);
};

/**
 * Utility: Audio Decoding
 */
function decodeBase64(base64: string) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
}

async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}
