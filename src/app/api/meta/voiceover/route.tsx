import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 60;

function wrapPcmInWav(pcmBuffer: Buffer, sampleRate = 24000): Uint8Array<ArrayBuffer> {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;

  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);
  const out = new Uint8Array(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      out[offset + i] = str.charCodeAt(i);
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  out.set(new Uint8Array(pcmBuffer), 44);
  return out;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawScript = String(body?.script || '').trim();
    const geminiKey = process.env.GEMINI_API_KEY?.trim();

    if (!rawScript || !geminiKey) {
      return new NextResponse(null, { status: 204 });
    }

    const spokenText = rawScript
      .replace(/\[.*?\]\s*:?\s*/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 420);

    const ttsRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Read the following commercial advertisement script out loud in a warm, energetic, confident commercial announcer voice. Speak clearly and naturally with zero extra commentary:\n\n${spokenText}`,
                },
              ],
            },
          ],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: 'Aoede',
                },
              },
            },
          },
        }),
      }
    );

    if (!ttsRes.ok) {
      return new NextResponse(null, { status: 204 });
    }

    const data = await ttsRes.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    for (const part of parts) {
      const b64 = part?.inlineData?.data;
      const mime: string = part?.inlineData?.mimeType || '';
      if (b64 && mime.startsWith('audio/')) {
        const rawBuffer = Buffer.from(b64, 'base64');
        if (mime.includes('wav')) {
          const rawBytes = new Uint8Array(rawBuffer.length);
          rawBytes.set(rawBuffer);
          return new NextResponse(rawBytes, {
            status: 200,
            headers: { 'Content-Type': 'audio/wav' },
          });
        }
        const rateMatch = mime.match(/rate=(\d+)/);
        const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
        const wavBytes = wrapPcmInWav(rawBuffer, sampleRate);
        return new NextResponse(wavBytes, {
          status: 200,
          headers: { 'Content-Type': 'audio/wav' },
        });
      }
    }

    return new NextResponse(null, { status: 204 });
  } catch {
    return new NextResponse(null, { status: 204 });
  }
}
