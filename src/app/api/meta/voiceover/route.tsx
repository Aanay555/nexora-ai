import { NextRequest, NextResponse } from 'next/server';
import { owner } from '../../../lib/owner';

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

function splitTextForFallbackTts(text: string, maxLen = 175): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const chunks: string[] = [];
  let current = '';
  for (const w of words) {
    const next = current ? `${current} ${w}` : w;
    if (next.length <= maxLen) {
      current = next;
    } else {
      if (current) chunks.push(current);
      current = w;
    }
  }
  if (current) chunks.push(current);
  return chunks.slice(0, 5);
}

export async function POST(req: NextRequest) {
  if (!owner(req)) return NextResponse.json({ error: 'Owner sign-in required.' }, { status: 401 });
  if (req.headers.get('origin') !== req.nextUrl.origin) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  try {
    const body = await req.json();
    const rawScript = String(body?.script || '').trim();
    const geminiKey = process.env.GEMINI_API_KEY?.trim();

    if (!rawScript) {
      return NextResponse.json({ error: 'No script provided' }, { status: 400 });
    }

    const spokenText = rawScript
      .replace(/\[.*?\]\s*:?\s*/g, ' ')
      .replace(/[*#_"`]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 650);

    if (geminiKey) {
      try {
        const ttsRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${geminiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: spokenText }] }],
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

        if (ttsRes.ok) {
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
        }
      } catch {
        // Fall through to reliable MP3 TTS backup
      }
    }

    const chunks = splitTextForFallbackTts(spokenText);
    const mp3Buffers: Buffer[] = [];

    for (const chunk of chunks) {
      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q=${encodeURIComponent(
        chunk
      )}`;
      const res = await fetch(ttsUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        },
      });
      if (res.ok) {
        const arr = await res.arrayBuffer();
        if (arr.byteLength > 200) {
          mp3Buffers.push(Buffer.from(arr));
        }
      }
    }

    if (mp3Buffers.length > 0) {
      const combined = Buffer.concat(mp3Buffers);
      const outBytes = new Uint8Array(combined.length);
      outBytes.set(combined);
      return new NextResponse(outBytes, {
        status: 200,
        headers: { 'Content-Type': 'audio/mpeg' },
      });
    }

    return NextResponse.json({ error: 'Voice synthesis unavailable' }, { status: 502 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Voiceover error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
