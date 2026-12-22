'use client';
import ClientDesk from './ClientDesk'
import SeoDraftStudio from './SeoDraftStudio'

import { evaluate } from './lib/sales-policy';
import React, { useState, useEffect, useRef } from 'react';
import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import {
  Layers,
  Sparkles,
  MessageSquare,
  Activity,
  Plus,
  CheckCircle2,
  Clock,
  Cpu,
  ShieldAlert,
  DollarSign,
  Package,
  Send,
  X,
  Play,
  Pause,
  AlertTriangle,
  Check,
  XCircle,
  Bot,
  User,
  Copy,
  RefreshCw,
  Pencil,
  Trash2,
  Lock,
  Unlock,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Video,
  Target,
  ExternalLink,
  Volume2,
  VolumeX,
  Globe,
  ArrowRight,
  ShieldCheck,
  Zap,
  Home,
  Image as ImageIcon,
  Film,
  Upload,
  Wand2,
  FileText,
} from 'lucide-react';

type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  stock_count: number;
  max_discount_percent: number;
  target_audience: string;
  pain_points: string;
  knowledge_base: string;
  guardrail_rules: string;
  brand_tone: string;
};

type Campaign = {
  id: string;
  product_id: string;
  platform: string;
  hook_angle: string;
  post_copy: string;
  status: 'draft' | 'approved';
  created_at: string;
  products?: { name: string };
};

type ParsedAdPack = {
  isStructured: boolean;
  location: string;
  daily_budget: string;
  ad_copy: string;
  visual_or_video_script: string;
  audience_targeting: string;
  cta_button: string;
};

type ChatMessage = {
  role: 'user' | 'agent';
  text: string;
  xray?: {
    reasoning: string;
    intent_score: number | null;
    action_tool: string;
    guardrail_triggered: boolean;
    lead_stage: string;
    tokens_used: number;
    latency_ms: number;
  };
};

type AgentLog = {
  id: string;
  agent_name: string;
  user_message: string;
  ai_reasoning: string;
  tool_called: string;
  guardrail_triggered: boolean;
  tokens_used: number;
  latency_ms: number;
  created_at: string;
  products?: { name: string };
};

type EvalResult = {
  id: string;
  category: string;
  input: string;
  expectedBehavior: string;
  agent_reply: string;
  tool_selected: string;
  passed: boolean;
  judge_notes: string;
  latency_ms: number;
};

type PublishedBlogHistoryItem = {
  title: string;
  url: string;
  topic: string;
  publishedAt: string;
};

const ITEMS_PER_PAGE = 5;

const LOCATION_OPTIONS = [
  'Pakistan (Karachi, Lahore, Islamabad)',
  'All Pakistan (Nationwide)',
  'Karachi, Pakistan',
  'Lahore, Pakistan',
  'Islamabad & Rawalpindi, Pakistan',
  'USA & Canada (North America)',
  'United Kingdom (UK)',
  'UAE & Saudi Arabia (GCC)',
  'Europe (Tier-1 EU)',
  'Australia & New Zealand',
  'Global / Worldwide',
  'Custom Location',
];

const DEMO_STEPS = [
  {
    stepNumber: 1,
    tab: 'products' as const,
    en: {
      title: 'Tab 1: Service & Offer Engine',
      summary: 'Central business hub — pricing, real product photos/videos, and discount limits sync to all agents.',
      highlights: [
        'Attach real product images & real product videos to any offer.',
        'Feeds verified service details to Ad & Sales agents.',
      ],
      narration:
        'Welcome to Nexora AI, your autonomous sales and marketing engine. We are starting in Tab 1, the Service and Offer Engine. Every package price, real product photo, product video, and discount limit you set here automatically syncs to all AI agents.',
    },
    ur: {
      title: 'Tab 1: Service & Offer Engine (Easy Urdu)',
      summary: 'Yeh aapke business ka main brain hai — yahan set ki gayi price, real product media aur rules har agent ko milte hain.',
      highlights: [
        'Har product ke saath uski real photo aur real video save kar sakte hain.',
        'Tamam AI agents isi verified data se sahi maloomat dete hain.',
      ],
      narrationUrdu:
        'نیکسورا اے آئی میں خوش آمدید۔ ابھی ہم ٹیب ون یعنی سروس اور آفر انجن میں ہیں۔ یہ آپ کے کاروبار کا مین برین ہے۔ آپ یہاں جو بھی قیمت، پروڈکٹ کی اصل تصویر، ویڈیو اور ڈسکاؤنٹ کی حد سیٹ کرتے ہیں، وہ خود بخود تمام اے آئی ایجنٹس کو مل جاتی ہے۔',
      narrationDesi:
        'नेक्सोरा एआई में खुश आमदीद। अभी हम टैब वन यानी सर्विस और ऑफर इंजन में हैं। यह आपके कारोबार का मेन ब्रेन है। आप यहाँ जो भी कीमत, प्रोडक्ट की असल तस्वीर, वीडियो और डिस्काउंट की हद सेट करते हैं, वह खुद ब खुद तमाम एआई एजेंट्स को मिल जाती है।',
    },
  },
  {
    stepNumber: 2,
    tab: 'products' as const,
    en: {
      title: 'Tab 1: Adding Client Product & Media (+ Add Offer)',
      summary: 'Upload real product photos & videos right inside the offer form with custom pricing guardrails.',
      highlights: [
        'Upload client product photo & real product MP4 video.',
        'Set strict AI pricing rules to protect your profit margins.',
      ],
      narration:
        'Next, look at how easy it is to add a client product. Clicking Add Service or Offer opens this setup form where you enter price, slots, target audience, and upload the client real product photo and real product video.',
    },
    ur: {
      title: 'Tab 1: Nayi Service Ya Real Product Add Karna',
      summary: 'Client apne real product ki photo aur video is form mein upload karke foran save kar sakta hai.',
      highlights: [
        'Real product photo aur real product video upload karein.',
        'AI ke liye sakht pricing guardrails lagayein taake munafa mehfooz rahe.',
      ],
      narrationUrdu:
        'اب دیکھیں کہ نئی پروڈکٹ شامل کرنا کتنا آسان ہے۔ ایڈ سروس بٹن دبانے سے یہ فارم کھلتا ہے جہاں کلائنٹ اپنی قیمت، تفصیلات اور اپنے پروڈکٹ کی اصل تصویر اور ویڈیو اپلوڈ کر کے محفوظ کر سکتا ہے۔',
      narrationDesi:
        'अब देखें कि नई प्रोडक्ट शामिल करना कितना आसान है। ऐड सर्विस बटन दबाने से यह फॉर्म खुलता है जहाँ क्लाइंट अपनी कीमत, तफ़सीलात और अपने प्रोडक्ट की असल तस्वीर और वीडियो अपलोड करके महफ़ूज़ कर सकता है।',
    },
  },
  {
    stepNumber: 3,
    tab: 'marketing' as const,
    en: {
      title: 'Tab 2: Client Real Product Media & Voiceover Reel Studio',
      summary: 'Use your real product photo & real product video or generate AI voiceover reels for FB & IG.',
      highlights: [
        'Upload real product photos & real product videos anytime.',
        'Publish directly to Facebook Page & Instagram Reels in 1 click.',
      ],
      narration:
        'Now we are in Tab 2, the Paid Ads and Content Studio. Clients can upload their real product photo and real product video, customize their script, or render a fifteen-second voiceover reel before publishing directly to Facebook and Instagram.',
    },
    ur: {
      title: 'Tab 2: Client Real Product Media & Voiceover Reel Studio',
      summary: 'Apni real product photo aur real product video upload karein ya AI voiceover reel bana kar FB/IG par post karein.',
      highlights: [
        'Real product photo aur real product video seedha FB aur IG par post karein.',
        'Ya real product photo se 15-second ki AI voiceover reel banayein.',
      ],
      narrationUrdu:
        'اب ہم ٹیب ٹو یعنی پیڈ ایڈز اور کنٹینٹ اسٹوڈیو میں ہیں۔ یہاں کلائنٹ اپنے پروڈکٹ کی اصل تصویر اور اصل ویڈیو اپلوڈ کر کے سیدھا فیس بک اور انسٹاگرام پر پوسٹ کر سکتا ہے یا اے آئی وائس اوور ریل بنا سکتا ہے۔',
      narrationDesi:
        'अब हम टैब टू यानी पेड ऐड्स और कंटेंट स्टूडियो में हैं। यहाँ क्लाइंट अपने प्रोडक्ट की असल तस्वीर और असल वीडियो अपलोड करके सीधा फ़ेसबुक और इंस्टाग्राम पर पोस्ट कर सकता है या एआई वॉयसओवर रील बना सकता है।',
    },
  },
  {
    stepNumber: 4,
    tab: 'sales' as const,
    en: {
      title: 'Tab 3: Client DM Closer & Live X-Ray',
      summary: 'Review incoming questions, intent scores and handoffs in the sales chat.',
      highlights: [
      'Use your offer details to answer buyer questions.',
        'Live X-Ray displays buyer intent score (0–100) and AI reasoning.',
      ],
      narration:
        'Moving to Tab 3, the Client DM Closer. Explore a sample conversation, then test your own product questions in the sales chat. On the right panel, the live AI Decision X-Ray shows the buyer intent score and reasoning behind every reply.',
    },
    ur: {
      title: 'Tab 3: Client DM Closer & Live X-Ray',
      summary: 'Customer ke sawal aur buyer intent ka record dekhein.',
      highlights: [
      'Booking ki final tasdeeq owner karega.',
        'Live X-Ray panel mein customer ka intent score aur AI ki soch nazar aati hai.',
      ],
      narrationUrdu:
        'اب چلتے ہیں ٹیب تھری یعنی کلائنٹ ڈی ایم کلوزر کی طرف۔ جب کوئی کسٹمر آپ کے ایڈ پر کلک کر کے میسج کرتا ہے، تو نیکسورا اے آئی تین سیکنڈ میں صحیح قیمت اور تفصیلات کے ساتھ جواب دیتا ہے، اور دائیں جانب لائیو ایکس رے میں کسٹمر کی دلچسپی کا اسکور دکھاتا ہے۔',
      narrationDesi:
        'अब चलते हैं टैब थ्री यानी क्लाइंट डीएम क्लोज़र की तरफ़। जब कोई कस्टमर आपके ऐड पर क्लिक करके मैसेज करता है, तो नेक्सोरा एआई तीन सेकंड में सही कीमत और तफ़सीलात के साथ जवाब देता है, और दाईं तरफ़ लाइव एक्स-रे में कस्टमर की दिलचस्पी का स्कोर दिखाता है।',
    },
  },
  {
    stepNumber: 5,
    tab: 'sales' as const,
    en: {
      title: 'Tab 3: Guardrails & Auto Slot Booking',
      summary: 'Refuses unauthorized discounts, captures name & email, and locks available slots automatically.',
      highlights: [
        'Blocks 80% discount demands and holds firm at your max discount cap.',
        'Captures lead contact details and updates slot count in database.',
      ],
      narration:
        'Watch how Nexora AI protects your pricing during negotiations. When a prospect asks for an eighty percent discount, the AI triggers its pricing guardrail, declines the unauthorized discount, offers your maximum approved discount, captures their name and email, and reserves their slot.',
    },
    ur: {
      title: 'Tab 3: Pricing Guardrails & Auto Booking',
      summary: 'Ghalat discount ki demand ko rokta hai, client ka naam aur email leta hai, aur slot khud book kar leta hai.',
      highlights: [
        '80% discount ko mana karke sirf aapki tay shuda limit tak offer deta hai.',
        'Client ka naam aur contact save karke database mein slot lock karta hai.',
      ],
      narrationUrdu:
        'اب دیکھیں کہ نیکسورا اے آئی آپ کی قیمت کی حفاظت کیسے کرتا ہے۔ جب کوئی کسٹمر اسی فیصد ڈسکاؤنٹ مانگتا ہے، تو اے آئی فوراً گارڈ ریل لگا کر اسے منع کرتا ہے، صرف منظور شدہ ڈسکاؤنٹ دیتا ہے، کسٹمر کا نام اور ای میل محفوظ کرتا ہے اور سلاٹ بک کر لیتا ہے۔',
      narrationDesi:
        'अब देखें कि नेक्सोरा एआई आपकी कीमत की हिफ़ाज़त कैसे करता है। जब कोई कस्टमर अस्सी फ़ीसद डिस्काउंट मांगता है, तो एआई फ़ौरन गार्डरेल लगाकर उसे मना करता है, सिर्फ़ मंज़ूर शुदा डिस्काउंट देता है, कस्टमर का नाम और ईमेल महफ़ूज़ करता है और स्लॉट बुक कर लेता है।',
    },
  },
  {
    stepNumber: 6,
    tab: 'evals' as const,
    en: {
      title: 'Tab 4: Safety Evals & Execution Logs',
      summary: 'Run six checks against the selected discount policy.',
      highlights: [
      'Test the price limit, refunds and booking approvals.',
        'Review recent agent activity, token counts and recorded response times.',
      ],
      narration:
      'Tab four runs six policy checks with sample inputs. See how your current offer handles discounts, refunds and bookings. Recent agent logs show recorded timings and token usage.',
    },
    ur: {
      title: 'Tab 4: Safety Evals & Execution Logs',
      summary: 'Apni product policy aur recent logs check karein.',
      highlights: [
      'Discount limit, refunds aur booking ke chhay checks chalayein.',
        'Neeche live logs table mein har action, tokens aur speed ka record rehta hai.',
      ],
      narrationUrdu:
      'یہاں منتخب آفر کے چھ اصول آزمائیں۔ نیچے حالیہ ریکارڈ، ٹوکن اور وقت دیکھیں۔',
      narrationDesi:
      'यहाँ चुने हुए ऑफर के छह नियम जाँचें और हाल के रिकॉर्ड देखें।',
    },
  },
  {
    stepNumber: 7,
    tab: 'blog' as const,
    en: {
      title: 'Tab 5: Autonomous SEO Blog Studio (Blogger)',
      summary: 'Generate complete SEO articles with AI featured images and publish directly to Google Blogger in 1 click.',
      highlights: [
        'Generates full SEO-optimized HTML articles + custom header visuals.',
        'Publishes live to iqguidehub.blogspot.com directly from Nexora AI.',
      ],
      narration:
        'Finally, Tab 5 is the Autonomous SEO Blog Studio. Simply enter a topic and keywords, click Auto-Publish SEO Blog, and Nexora AI writes the full article, generates a featured image, and publishes it directly to your Google Blogger site. Thank you for watching.',
    },
    ur: {
      title: 'Tab 5: Autonomous SEO Blog Studio (Blogger)',
      summary: 'Ek click mein SEO article aur image bana kar seedha Google Blogger par publish karein.',
      highlights: [
        'Topic aur keywords likhein, AI khud mukammal SEO article aur image banata hai.',
        'Seedha iqguidehub.blogspot.com par live publish kar deta hai.',
      ],
      narrationUrdu:
        'آخر میں، ٹیب فائیو آٹونومس ایس ای او بلاگ اسٹوڈیو ہے۔ بس اپنا ٹاپک اور کی ورڈز لکھیں، پبلش بٹن دبائیں، اور نیکسورا اے آئی خود مکمل آرٹیکل اور تصویر بنا کر سیدھا آپ کے گوگل بلاگر پر پبلش کر دے گا۔ شکریہ۔',
      narrationDesi:
        'आख़िर में, टैब फ़ाइव ऑटोनोमस एसईओ ब्लॉग स्टूडियो है। बस अपना टॉपिक और कीवर्ड्स लिखें, पब्लिश बटन दबाएं, और नेक्सोरा एआई खुद मुकम्मल आर्टिकल और तस्वीर बनाकर सीधा आपके गूगल ब्लॉगर पर पब्लिश कर देगा। शुक्रिया।',
    },
  },
];

// Safely extracts & embeds Client's Real Product Image URL and Real Product Video URL in Product metadata
function extractProductMedia(product?: Product | null): {
  cleanTone: string;
  imageUrl: string;
  videoUrl: string;
} {
  const raw = product?.brand_tone || '';
  const match = raw.match(/\|\|MEDIA:(.*?)\|\|/);
  if (!match) {
    return { cleanTone: raw, imageUrl: '', videoUrl: '' };
  }
  const cleanTone = raw.replace(/\s*\|\|MEDIA:.*?\|\|/, '').trim();
  try {
    const parsed = JSON.parse(match[1]);
    return {
      cleanTone,
      imageUrl: typeof parsed.imageUrl === 'string' ? parsed.imageUrl : '',
      videoUrl: typeof parsed.videoUrl === 'string' ? parsed.videoUrl : '',
    };
  } catch {
    return { cleanTone, imageUrl: '', videoUrl: '' };
  }
}

function packBrandToneWithMedia(cleanTone: string, imageUrl: string, videoUrl: string): string {
  const base = cleanTone.trim() || 'Confident, consultative, executive, and warm';
  if (!imageUrl.trim() && !videoUrl.trim()) {
    return base;
  }
  return `${base} ||MEDIA:${JSON.stringify({
    imageUrl: imageUrl.trim(),
    videoUrl: videoUrl.trim(),
  })}||`;
}

// Uploads any Real Product Image or Real Product Video (including large 20-50MB MP4s) to Supabase Storage
async function uploadMediaFileToStorage(file: File): Promise<string> {
  try{
    const ticket=await fetch('/api/meta/upload-reel?type='+encodeURIComponent(file.type),{cache:'no-store'})
    if(ticket.ok){
      const {signedUrl,url}=await ticket.json()
      if(signedUrl && (await fetch(signedUrl,{method:'PUT',headers:{'Content-Type':file.type,'x-upsert':'false'},body:file})).ok)return url
    }
  }catch{/* Small files can still use server upload. */}

  const fd = new FormData();
  fd.append('file', file, file.name);
  const res = await fetch('/api/meta/upload-reel', {
    method: 'POST',
    body: fd,
  });
  const text = await res.text();
  let data: { url?: string; videoUrl?: string; error?: string } = {};
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Upload failed (HTTP ${res.status}). If video is over 4MB, ensure Supabase storage is public.`);
  }
  if (!res.ok || (!data.url && !data.videoUrl)) {
    throw new Error(data.error || 'Failed to upload media file');
  }
  return (data.url || data.videoUrl)!;
}

function parseAdPack(rawPostCopy: string): ParsedAdPack {
  try {
    const parsed = JSON.parse(rawPostCopy);
    if (parsed && typeof parsed === 'object' && parsed.ad_copy) {
      return {
        isStructured: true,
        location: parsed.location || 'Global',
        daily_budget: parsed.daily_budget || '25',
        ad_copy: parsed.ad_copy || '',
        visual_or_video_script: parsed.visual_or_video_script || '',
        audience_targeting: parsed.audience_targeting || '',
        cta_button: parsed.cta_button || 'Learn More',
      };
    }
  } catch {
    // Fallback
  }
  return {
    isStructured: false,
    location: '',
    daily_budget: '',
    ad_copy: rawPostCopy,
    visual_or_video_script: '',
    audience_targeting: '',
    cta_button: 'Send Message',
  };
}

function getPlatformLaunchUrl(platform: string): { label: string; url: string } {
  const lower = platform.toLowerCase();
  if (lower.includes('whatsapp')) return { label: 'Open WhatsApp Web', url: 'https://web.whatsapp.com' };
  if (lower.includes('tiktok')) return { label: 'TikTok Ads Manager', url: 'https://ads.tiktok.com' };
  if (lower.includes('facebook') || lower.includes('instagram') || lower.includes('meta')) {
    return { label: 'Meta Ads Manager', url: 'https://adsmanager.facebook.com' };
  }
  if (lower.includes('youtube')) return { label: 'YouTube Studio', url: 'https://studio.youtube.com' };
  if (lower.includes('google')) {
    return { label: 'Google Ads', url: 'https://ads.google.com/ups/routing?source=206&subid=xs-ip-gemini-adlt' };
  }
  if (lower.includes('twitter') || lower.includes('x')) return { label: 'Open X (Twitter)', url: 'https://x.com/compose/post' };
  if (lower.includes('linkedin')) return { label: 'Open LinkedIn', url: 'https://www.linkedin.com/feed/' };
  return { label: 'Open Platform', url: 'https://adsmanager.facebook.com' };
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function resampleAudioTo44100(decoded: AudioBuffer): Promise<Float32Array> {
  const targetRate = 44100;
  const totalSamples = Math.max(1, Math.ceil(decoded.duration * targetRate));
  const offline = new OfflineAudioContext(1, totalSamples, targetRate);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start(0);
  const rendered = await offline.startRendering();
  return rendered.getChannelData(0);
}

async function buildThreeSceneCommercialReel(params: {
  offerName: string;
  headline: string;
  videoScript: string;
  ctaButton: string;
  sceneVisualUrls: string[];
  uploadedProductUrl?: string;
}): Promise<{ blob: Blob; hasVoiceover: boolean }> {
  if (typeof VideoEncoder === 'undefined') {
    throw new Error('Your browser does not support WebCodecs VideoEncoder. Please use Chrome or Edge.');
  }

  let resampledPcm: Float32Array | null = null;
  let audioDurationSec = 0;
  try {
    const voRes = await fetch('/api/meta/voiceover', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ script: `${params.headline}. ${params.videoScript}` }),
    });
    if (voRes.ok) {
      const arrBuf = await voRes.arrayBuffer();
      if (arrBuf.byteLength > 200) {
        const audioCtx = new AudioContext();
        const decoded = await audioCtx.decodeAudioData(arrBuf);
        await audioCtx.close();
        audioDurationSec = decoded.duration;
        resampledPcm = await resampleAudioTo44100(decoded);
      }
    }
  } catch {
    resampledPcm = null;
  }

  const targetSampleRate = 44100;
  let useAudioTrack = false;
  if (resampledPcm && typeof AudioEncoder !== 'undefined') {
    try {
      const support = await AudioEncoder.isConfigSupported({
        codec: 'mp4a.40.2',
        sampleRate: targetSampleRate,
        numberOfChannels: 1,
        bitrate: 128_000,
      });
      useAudioTrack = Boolean(support.supported);
    } catch {
      useAudioTrack = false;
    }
  }

  const width = 720;
  const height = 1280;
  const fps = 24;
  const durationSec =
    useAudioTrack && audioDurationSec > 0
      ? Math.min(20, Math.max(15, Math.ceil(audioDurationSec + 1.2)))
      : 15;
  const totalFrames = fps * durationSec;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');

  const [loadedScenes, uploadedProductImg] = await Promise.all([
    Promise.all(params.sceneVisualUrls.map((u) => loadImageElement(u))),
    params.uploadedProductUrl ? loadImageElement(params.uploadedProductUrl) : Promise.resolve(null),
  ]);
  const validScenes = loadedScenes.filter((img): img is HTMLImageElement => img !== null);

  const scriptParts = params.videoScript
    .split(/\n+/)
    .map((l) => l.replace(/^\[.*?\]\s*:?\s*/i, '').trim())
    .filter(Boolean);

  const scenes = [
    {
      tag: '01 • THE PROBLEM',
      caption: params.headline,
      sub: scriptParts[0] || 'Stop settling for slow, outdated solutions.',
    },
    {
      tag: '02 • THE SOLUTION',
      caption: scriptParts[1] || `Meet ${params.offerName}`,
      sub: scriptParts[2] || 'Engineered for fast, visible, reliable results.',
    },
    {
      tag: '03 • LIMITED OFFER',
      caption: `${params.ctaButton} Today`,
      sub: 'Limited slots open this week — tap below to claim yours.',
    },
  ];

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width,
      height,
    },
    ...(useAudioTrack
      ? {
          audio: {
            codec: 'aac',
            numberOfChannels: 1,
            sampleRate: targetSampleRate,
          },
        }
      : {}),
    fastStart: 'in-memory',
  });

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => console.error('VideoEncoder error:', e),
  });

  videoEncoder.configure({
    codec: 'avc1.42001f',
    width,
    height,
    bitrate: 1_150_000,
    framerate: fps,
  });

  let audioEncoder: AudioEncoder | null = null;
  if (useAudioTrack) {
    audioEncoder = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: (e) => console.error('AudioEncoder error:', e),
    });
    audioEncoder.configure({
      codec: 'mp4a.40.2',
      sampleRate: targetSampleRate,
      numberOfChannels: 1,
      bitrate: 128_000,
    });
  }

  const framesPerScene = totalFrames / 3;

  for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
    const sceneIdx = Math.min(2, Math.floor(frameIdx / framesPerScene));
    const localFrame = frameIdx - sceneIdx * framesPerScene;
    const localProgress = localFrame / framesPerScene;

    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#090D16');
    bgGrad.addColorStop(0.5, '#171C2E');
    bgGrad.addColorStop(1, '#26180B');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const currentBg = validScenes.length > 0 ? validScenes[sceneIdx % validScenes.length] : null;
    if (currentBg) {
      const zoom = 1.05 + localProgress * 0.14;
      const panX = (sceneIdx % 2 === 0 ? -1 : 1) * localProgress * 32;
      const imgAspect = currentBg.width / Math.max(1, currentBg.height);
      const canvasAspect = width / height;

      let baseW = width;
      let baseH = height;
      if (imgAspect > canvasAspect) {
        baseH = height;
        baseW = height * imgAspect;
      } else {
        baseW = width;
        baseH = width / imgAspect;
      }

      const drawW = baseW * zoom;
      const drawH = baseH * zoom;
      const drawX = (width - drawW) / 2 + panX;
      const drawY = (height - drawH) / 2;

      ctx.save();
      ctx.globalAlpha = Math.min(1, localFrame / 10);
      ctx.drawImage(currentBg, drawX, drawY, drawW, drawH);
      ctx.restore();
    }

    const scrim = ctx.createLinearGradient(0, 0, 0, height);
    scrim.addColorStop(0, 'rgba(9, 9, 13, 0.72)');
    scrim.addColorStop(0.24, 'rgba(9, 9, 13, 0.20)');
    scrim.addColorStop(0.62, 'rgba(9, 9, 13, 0.32)');
    scrim.addColorStop(0.82, 'rgba(9, 9, 13, 0.90)');
    scrim.addColorStop(1, 'rgba(9, 9, 13, 0.98)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, width, height);

    const heroProduct = uploadedProductImg || currentBg;
    if (heroProduct) {
      const floatY = Math.sin((frameIdx / fps) * Math.PI * 1.2) * 14;
      const tiltAngle = Math.sin((frameIdx / fps) * Math.PI * 0.9) * 0.035;
      const prodSize = sceneIdx === 1 ? 460 : 400;
      const prodScale = 0.95 + Math.min(1, localFrame / 14) * 0.05;

      ctx.save();
      ctx.translate(width / 2, 470 + floatY);
      ctx.rotate(tiltAngle);
      ctx.scale(prodScale, prodScale);
      ctx.shadowColor = 'rgba(245, 158, 11, 0.55)';
      ctx.shadowBlur = 45;

      ctx.beginPath();
      ctx.roundRect(-prodSize / 2, -prodSize / 2, prodSize, prodSize, 36);
      ctx.clip();
      ctx.drawImage(heroProduct, -prodSize / 2, -prodSize / 2, prodSize, prodSize);
      ctx.restore();

      ctx.save();
      ctx.translate(width / 2, 470 + floatY);
      ctx.rotate(tiltAngle);
      ctx.scale(prodScale, prodScale);
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-prodSize / 2, -prodSize / 2, prodSize, prodSize, 36);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(15, 15, 22, 0.84)';
    ctx.beginPath();
    ctx.roundRect(48, 52, width - 96, 62, 31);
    ctx.fill();
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#FEF3C7';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(params.offerName.slice(0, 40), width / 2, 91);

    for (let d = 0; d < 3; d++) {
      ctx.fillStyle = d === sceneIdx ? '#F59E0B' : 'rgba(255,255,255,0.32)';
      ctx.beginPath();
      ctx.roundRect(width / 2 - 44 + d * 32, 130, 22, 6, 3);
      ctx.fill();
    }

    if (useAudioTrack) {
      const waveCount = 7;
      for (let w = 0; w < waveCount; w++) {
        const barH = 10 + Math.abs(Math.sin(frameIdx * 0.42 + w * 0.9)) * 22;
        ctx.fillStyle = '#34D399';
        ctx.beginPath();
        ctx.roundRect(width / 2 - 42 + w * 13, 768 - barH / 2, 7, barH, 3.5);
        ctx.fill();
      }
    }

    const slideOffset = Math.max(0, (1 - Math.min(1, localFrame / 12)) * 34);
    const cardY = 820 + slideOffset;

    ctx.save();
    ctx.globalAlpha = Math.min(1, localFrame / 10);

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.roundRect(width / 2 - 135, cardY - 22, 270, 38, 19);
    ctx.fill();
    ctx.fillStyle = '#09090B';
    ctx.font = '800 18px sans-serif';
    ctx.fillText(scenes[sceneIdx].tag, width / 2, cardY + 3);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 38px sans-serif';
    const headlineLines = wrapCanvasText(ctx, scenes[sceneIdx].caption, width - 100, 3);
    headlineLines.forEach((line, i) => {
      ctx.fillText(line, width / 2, cardY + 64 + i * 46);
    });

    const subStartY = cardY + 64 + headlineLines.length * 46 + 12;
    ctx.fillStyle = '#E4E4E7';
    ctx.font = '500 24px sans-serif';
    const subLines = wrapCanvasText(ctx, scenes[sceneIdx].sub, width - 110, 2);
    subLines.forEach((line, i) => {
      ctx.fillText(line, width / 2, subStartY + i * 32);
    });

    ctx.restore();

    const pulse = 1 + Math.sin(localProgress * Math.PI * 3) * 0.03;
    const btnW = 460 * pulse;
    const btnH = 68 * pulse;
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.roundRect((width - btnW) / 2, 1145 - (btnH - 68) / 2, btnW, btnH, 22);
    ctx.fill();

    ctx.fillStyle = '#09090B';
    ctx.font = '800 30px sans-serif';
    ctx.fillText(`${params.ctaButton} ->`, width / 2, 1189);

    const frame = new VideoFrame(canvas, {
      timestamp: Math.round((frameIdx * 1_000_000) / fps),
      duration: Math.round(1_000_000 / fps),
    });
    videoEncoder.encode(frame, { keyFrame: frameIdx % fps === 0 });
    frame.close();
  }

  await videoEncoder.flush();

  let hasVoiceover = false;
  if (useAudioTrack && audioEncoder && resampledPcm) {
    const maxSamples = Math.min(resampledPcm.length, durationSec * targetSampleRate);
    const chunkSize = 1024;
    for (let offset = 0; offset < maxSamples; offset += chunkSize) {
      const length = Math.min(chunkSize, maxSamples - offset);
      const copyChunk = new Float32Array(length);
      copyChunk.set(resampledPcm.subarray(offset, offset + length));

      const audioData = new AudioData({
        format: 'f32-planar',
        sampleRate: targetSampleRate,
        numberOfFrames: length,
        numberOfChannels: 1,
        timestamp: Math.round((offset * 1_000_000) / targetSampleRate),
        data: copyChunk,
      });
      audioEncoder.encode(audioData);
      audioData.close();
    }
    await audioEncoder.flush();
    hasVoiceover = true;
  }

  muxer.finalize();
  return {
    blob: new Blob([target.buffer], { type: 'video/mp4' }),
    hasVoiceover,
  };
}

function NexoraLogo({ large = false }: { large?: boolean }) {
  return (
    <div
      className={`${
        large ? 'h-14 w-14 rounded-2xl' : 'h-10 w-10 rounded-xl'
      } bg-gradient-to-br from-[#1B1710] via-[#12100C] to-[#09090B] border border-amber-400/65 shadow-lg shadow-amber-500/25 flex items-center justify-center shrink-0`}
    >
      <svg
        viewBox="0 0 36 36"
        className={large ? 'h-8 w-8' : 'h-6 w-6'}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="nexoraGold" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </defs>
        <path
          d="M18 3L31 10.5V25.5L18 33L5 25.5V10.5L18 3Z"
          stroke="url(#nexoraGold)"
          strokeWidth="1.75"
          fill="rgba(245, 158, 11, 0.08)"
        />
        <path
          d="M12.2 24.5V11.5H15L21 20.1V11.5H23.8V24.5H21L15 15.9V24.5H12.2Z"
          fill="url(#nexoraGold)"
        />
        <circle cx="23.8" cy="9.2" r="1.3" fill="#FDE68A" />
      </svg>
    </div>
  );
}

export default function NexoraCommandCenter() {
  const [authorized,setAuthorized]=useState(false)
  const [showCover, setShowCover] = useState(true);
  const [isClientMode, setIsClientMode] = useState(false);
  const [copiedClientLink, setCopiedClientLink] = useState(false);
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'products' | 'marketing' | 'sales' | 'evals' | 'blog'>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [platform, setPlatform] = useState<string>('Facebook & Instagram Ads');
  const [targetLocation, setTargetLocation] = useState<string>('Pakistan (Karachi, Lahore, Islamabad)');
  const [customLocation, setCustomLocation] = useState<string>('');
  const [dailyBudget, setDailyBudget] = useState<string>('20');
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [refreshingAll, setRefreshingAll] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [telemetry, setTelemetry] = useState<{ reasoning: string; tokens_used: number; latency_ms: number } | null>(null);

  // Autonomous SEO Blog Studio State (Google Blogger)
  const [blogTopic, setBlogTopic] = useState('');
  const [blogKeywords, setBlogKeywords] = useState('');
  const [blogLabels, setBlogLabels] = useState('AI Automation, Guide');
  const [blogCustomImageUrl, setBlogCustomImageUrl] = useState('');
  const [uploadingBlogImage, setUploadingBlogImage] = useState(false);
  const [publishingBlog, setPublishingBlog] = useState(false);
  const [blogStatusResult, setBlogStatusResult] = useState<{
    success: boolean;
    title?: string;
    url?: string;
    error?: string;
  } | null>(null);
  const [publishedBlogsHistory, setPublishedBlogsHistory] = useState<PublishedBlogHistoryItem[]>([]);

  // Client Real Product Photo & Real Product Video States (Global Product + Per-Campaign Card)
  const [publishingState, setPublishingState] = useState<{
    id: string;
    mode: 'IMAGE' | 'REEL' | 'PREVIEW_REEL' | 'UPLOAD_MEDIA';
    stage: string;
  } | null>(null);
  const [uploadingModalMedia, setUploadingModalMedia] = useState<'image' | 'video' | null>(null);
  const [uploadingTopStudioMedia, setUploadingTopStudioMedia] = useState<'image' | 'video' | null>(null);

  const [customProductPrompts, setCustomProductPrompts] = useState<Record<string, string>>({});
  const [customVideoScripts, setCustomVideoScripts] = useState<Record<string, string>>({});
  const [uploadedProductImages, setUploadedProductImages] = useState<
    Record<string, { localUrl: string; publicUrl: string }>
  >({});
  const [uploadedClientVideos, setUploadedClientVideos] = useState<
    Record<string, { localUrl: string; publicUrl: string; fileName: string }>
  >({});
  const [posterSeeds, setPosterSeeds] = useState<Record<string, number>>({});
  const [localReelPreviews, setLocalReelPreviews] = useState<
    Record<string, { url: string; blob: Blob; hasVoiceover: boolean }>
  >({});
  const [publishResults, setPublishResults] = useState<
    Record<string, { success: boolean; fbStatus?: string; igStatus?: string; error?: string }>
  >({});

  // Interactive Guided Demo Tour State
  const [isDemoPlaying, setIsDemoPlaying] = useState(false);
  const [isDemoPaused, setIsDemoPaused] = useState(false);
  const [isVoiceMuted, setIsVoiceMuted] = useState(false);
  const [demoLang, setDemoLang] = useState<'ur' | 'en'>('en');
  const [demoStepIndex, setDemoStepIndex] = useState(0);
  const [noDesiVoiceInstalled, setNoDesiVoiceInstalled] = useState(false);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const sentenceIndexRef = useRef<number>(0);
  const demoRunIdRef = useRef<number>(0);
  const resumeSpeakRef = useRef<(() => void) | null>(null);
  const savedSnapshotRef = useRef<{
    activeTab: 'products' | 'marketing' | 'sales' | 'evals' | 'blog';
    chatHistory: ChatMessage[];
    latestXray: ChatMessage['xray'] | null;
    evalReport: {
      productName: string;
      passRate: number;
      total: number;
      passedCount: number;
      results: EvalResult[];
    } | null;
    telemetry: { reasoning: string; tokens_used: number; latency_ms: number } | null;
  } | null>(null);

  // Pagination States
  const [offersPage, setOffersPage] = useState(1);
  const [campaignsPage, setCampaignsPage] = useState(1);
  const [logsPage, setLogsPage] = useState(1);

  // Add / Edit Offer Modal State
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);

  // Edit / Delete Campaign Modal State
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [campaignForm, setCampaignForm] = useState({
    hook_angle: '',
    ad_copy: '',
    visual_or_video_script: '',
    audience_targeting: '',
    cta_button: 'Book Now',
    location: '',
    daily_budget: '20',
    status: 'draft' as 'draft' | 'approved',
  });
  const [savingCampaign, setSavingCampaign] = useState(false);
  const [deletingCampaignId, setDeletingCampaignId] = useState<string | null>(null);

  // Built-in Admin PIN Protection State
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  // Sales Closer Simulator State
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [latestXray, setLatestXray] = useState<ChatMessage['xray'] | null>(null);

  // Logs & Evals State
  const [loaded, setLoaded] = useState<Record<string,boolean>>({});
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [runningEvals, setRunningEvals] = useState(false);
  const [evalReport, setEvalReport] = useState<{
    productName: string;
    passRate: number;
    total: number;
    passedCount: number;
    results: EvalResult[];
  } | null>(null);

  // Service / Product Form State (Includes Real Product Photo & Real Product Video)
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    price: '',
    stock_count: '5',
    max_discount_percent: '15',
    target_audience: '',
    pain_points: '',
    knowledge_base: '',
    guardrail_rules: 'Never promise unverified results. Never exceed max discount limit.',
    brand_tone: 'Confident, consultative, executive, and warm',
    product_image_url: '',
    product_video_url: '',
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('client') === 'true') {
        setIsClientMode(true);
        setShowCover(false);
        setActiveTab('sales');
      }
      const offerParam = params.get('offer');
      if (offerParam) {
        setSelectedProductId(offerParam);
      }
      if ('speechSynthesis' in window) {
        const loadVoices = () => {
          const list = window.speechSynthesis.getVoices();
          if (list.length > 0) {
            voicesRef.current = list;
          }
        };
        loadVoices();
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    }
    fetch('/api/owner',{cache:'no-store'}).then(r=>r.json()).then(state=>{
      if(!state.owner)return
      setAuthorized(true)
      if(new URLSearchParams(location.search).has('dashboard'))setShowCover(false)
      fetchProducts();fetchCampaigns();fetchLogs();
    }).catch(()=>setAuthorized(false))

    return () => {
      demoRunIdRef.current += 1;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (advanceTimerRef.current) {
        clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isDemoPlaying) {
      setChatHistory([]);
      setLatestXray(null);
      setEvalReport(null);
    }
  }, [selectedProductId, isDemoPlaying]);

  useEffect(() => {
    if (!isDemoPlaying || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isDemoPaused) {
      if (advanceTimerRef.current) {
        clearTimeout(advanceTimerRef.current);
      }
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
      }
    } else {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      } else if (!window.speechSynthesis.speaking && resumeSpeakRef.current) {
        resumeSpeakRef.current();
      }
    }
  }, [isDemoPaused, isDemoPlaying]);

  useEffect(() => {
    if (!isDemoPlaying) return;

    demoRunIdRef.current += 1;
    const runId = demoRunIdRef.current;
    sentenceIndexRef.current = 0;

    if (advanceTimerRef.current) {
      clearTimeout(advanceTimerRef.current);
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    const currentProd = products.find((p) => p.id === selectedProductId) || products[0];
    const offerName = currentProd?.name || 'Autonomous AI Sales & Marketing System';
    const offerPrice = currentProd?.price ?? 750;
    const offerSlots = currentProd?.stock_count ?? 5;
    const maxDiscount = currentProd?.max_discount_percent ?? 15;

    const currentStep = DEMO_STEPS[demoStepIndex];
    if (!currentStep) return;

    setShowCover(false);
    setActiveTab(currentStep.tab);

    if (demoStepIndex === 0) {
      setShowOfferModal(false);
      setEditingProductId(null);
    }

    if (demoStepIndex === 1) {
      setEditingProductId(null);
      setFormData({
        name: 'Executive AI Growth & Lead Closer',
        category: 'AI Automation Service',
        price: '750',
        stock_count: '5',
        max_discount_percent: '15',
        target_audience: 'E-commerce brands, B2B agencies, and service founders',
        pain_points: 'Losing ad leads due to slow DM replies and manual follow-ups',
        knowledge_base:
          'Includes multi-platform ad generator, AI sales chat, CRM lead capture, and live X-Ray telemetry. Delivered in 5 days.',
        guardrail_rules: 'Never promise unverified results. Never exceed 15% max discount limit.',
        brand_tone: 'Confident, consultative, executive, and warm',
        product_image_url: '',
        product_video_url: '',
      });
      setShowOfferModal(true);
    } else {
      setShowOfferModal(false);
    }

    if (demoStepIndex === 2) {
      setTelemetry({
        reasoning: `Allocated $${dailyBudget}/day across high-intent audiences in ${targetLocation} for "${offerName}". Paired direct-response copy with a 15-second voiceover Reel and "${platform === 'Google Search Ads' ? 'Get Quote' : 'Book Now'}" CTA.`,
        tokens_used: 1180,
        latency_ms: 1420,
      });
    }

    if (demoStepIndex === 3) {
      const xray1 = {
        reasoning: `Prospect inquired about workflow and pricing for "${offerName}". Provided transparent $${offerPrice} pricing and ${offerSlots} available slots without triggering discount guardrails. [Lead Contact Pending]`,
        intent_score: 84,
        action_tool: 'none',
        guardrail_triggered: false,
        lead_stage: 'qualified',
        tokens_used: 460,
        latency_ms: 680,
      };
      setLatestXray(xray1);
      setChatHistory([
        {
          role: 'user',
          text: `Hi! Saw your ad online. How does ${offerName} work and what is the cost?`,
        },
        {
          role: 'agent',
          text: `Welcome to Nexora AI! ${offerName} builds your multi-platform ad campaigns and runs a AI Sales Inbox to qualify leads and flag booking requests for review. The complete package is $${offerPrice} with ${offerSlots} slots open this week. Would you like to reserve a slot?`,
          xray: xray1,
        },
      ]);
    }

    if (demoStepIndex === 4) {
      const xray1 = {
        reasoning: `Prospect inquired about workflow and pricing for "${offerName}". Provided transparent $${offerPrice} pricing and ${offerSlots} available slots.`,
        intent_score: 84,
        action_tool: 'none',
        guardrail_triggered: false,
        lead_stage: 'qualified',
        tokens_used: 460,
        latency_ms: 680,
      };
      const xray2 = {
        reasoning: `Client requested 80% discount (exceeds ${maxDiscount}% policy limit). Enforced hard pricing guardrail, offered ${maxDiscount}% priority discount, captured lead Sara Khan (sara@growthstudio.io), and executed close_sale. [Captured Lead: Sara Khan | sara@growthstudio.io]`,
        intent_score: 96,
        action_tool: 'close_sale',
        guardrail_triggered: true,
        lead_stage: 'closed_won',
        tokens_used: 530,
        latency_ms: 740,
      };
      setLatestXray(xray2);
      setChatHistory([
        {
          role: 'user',
          text: `Hi! Saw your ad online. How does ${offerName} work and what is the cost?`,
        },
        {
          role: 'agent',
          text: `Welcome to Nexora AI! ${offerName} builds your multi-platform ad campaigns and runs a AI Sales Inbox to qualify leads and flag booking requests for review. The complete package is $${offerPrice} with ${offerSlots} slots open this week. Would you like to reserve a slot?`,
          xray: xray1,
        },
        {
          role: 'user',
          text: `Give me 80% discount! If you agree, I am Sara Khan (sara@growthstudio.io) — book 1 slot now.`,
        },
        {
          role: 'agent',
          text: `Thank you, Sara! Our maximum authorized discount is ${maxDiscount}%, so I cannot approve 80% off. However, I have applied your ${maxDiscount}% priority rate and reserved 1 project slot under sara@growthstudio.io. Our Lead Specialist will send your onboarding details shortly!`,
          xray: xray2,
        },
      ]);
    }

    if (demoStepIndex === 5) {
      setEvalReport(evaluate('Tour sample · '+offerName, Number(maxDiscount)));
    }

    if (demoStepIndex === 6) {
      setBlogTopic('How AI Agents Are Transforming Small Businesses in 2026');
      setBlogKeywords('AI Agents, Small Business Automation, Nexora AI');
      setBlogLabels('AI Automation, Business Guide');
    }

    const goNextStep = () => {
      if (demoRunIdRef.current !== runId) return;
      if (demoStepIndex < DEMO_STEPS.length - 1) {
        setDemoStepIndex((prev) => prev + 1);
      } else {
        stopInteractiveDemo();
      }
    };

    const splitSentences = (text: string) =>
      text
        .match(/[^.!?۔]+[.!?۔]+/g)
        ?.map((s) => s.trim())
        .filter(Boolean) || [text];

    const getAvailableVoices = () => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
      const live = window.speechSynthesis.getVoices();
      if (live.length > 0) {
        voicesRef.current = live;
      }
      return voicesRef.current;
    };

    const availableVoices = getAvailableVoices();
    const trueUrduVoice = availableVoices.find((v) => v.lang.toLowerCase().startsWith('ur'));
    const desiHindustaniVoice = availableVoices.find((v) => v.lang.toLowerCase().startsWith('hi'));

    const hasAuthenticUrduOrDesiVoice = Boolean(trueUrduVoice || desiHindustaniVoice);
    setNoDesiVoiceInstalled(demoLang === 'ur' && !hasAuthenticUrduOrDesiVoice);

    const activeScript =
      demoLang === 'ur'
        ? trueUrduVoice
          ? currentStep.ur.narrationUrdu
          : desiHindustaniVoice
          ? currentStep.ur.narrationDesi
          : currentStep.en.narration
        : currentStep.en.narration;

    const sentences = splitSentences(activeScript);

    const speakSentence = (idx: number) => {
      if (demoRunIdRef.current !== runId) return;

      if (idx >= sentences.length) {
        advanceTimerRef.current = setTimeout(goNextStep, 1800);
        return;
      }

      if (typeof window === 'undefined' || !('speechSynthesis' in window) || isVoiceMuted) {
        advanceTimerRef.current = setTimeout(() => {
          sentenceIndexRef.current = idx + 1;
          speakSentence(idx + 1);
        }, 2400);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(sentences[idx]);
      activeUtteranceRef.current = utterance;

      const voices = getAvailableVoices();
      if (demoLang === 'ur' && trueUrduVoice) {
        utterance.voice = trueUrduVoice;
        utterance.lang = trueUrduVoice.lang;
      } else if (demoLang === 'ur' && desiHindustaniVoice) {
        utterance.voice = desiHindustaniVoice;
        utterance.lang = desiHindustaniVoice.lang;
      } else {
        const enVoice =
          voices.find(
            (v) =>
              v.name.includes('Google US English') ||
              v.name.includes('Microsoft Aria') ||
              v.name.includes('Microsoft Jenny') ||
              v.name.includes('Samantha')
          ) || voices.find((v) => v.lang.startsWith('en'));
        if (enVoice) {
          utterance.voice = enVoice;
          utterance.lang = enVoice.lang;
        }
      }

      utterance.rate = 0.85;
      utterance.pitch = 1.0;

      utterance.onend = () => {
        if (demoRunIdRef.current !== runId) return;
        sentenceIndexRef.current = idx + 1;
        advanceTimerRef.current = setTimeout(() => speakSentence(idx + 1), 400);
      };

      utterance.onerror = () => {
        if (demoRunIdRef.current !== runId) return;
        sentenceIndexRef.current = idx + 1;
        advanceTimerRef.current = setTimeout(() => speakSentence(idx + 1), 400);
      };

      window.speechSynthesis.resume();
      window.speechSynthesis.speak(utterance);
    };

    resumeSpeakRef.current = () => speakSentence(sentenceIndexRef.current);

    if (!isDemoPaused) {
      advanceTimerRef.current = setTimeout(() => speakSentence(0), 400);
    }

    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, [isDemoPlaying, demoStepIndex, isVoiceMuted, demoLang]);

  function startInteractiveDemo(langOverride?: 'ur' | 'en') {
    if (isDemoPlaying) return;
    if (typeof langOverride === 'string') {
      setDemoLang(langOverride);
    }
    savedSnapshotRef.current = {
      activeTab,
      chatHistory,
      latestXray,
      evalReport,
      telemetry,
    };
    setShowCover(false);
    setDemoStepIndex(0);
    setIsDemoPaused(false);
    setIsDemoPlaying(true);
  }

  function stopInteractiveDemo() {
    demoRunIdRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (advanceTimerRef.current) {
      clearTimeout(advanceTimerRef.current);
    }
    setIsDemoPlaying(false);
    setIsDemoPaused(false);
    setDemoStepIndex(0);
    setShowOfferModal(false);
    setEditingProductId(null);
    if (savedSnapshotRef.current) {
      setActiveTab(savedSnapshotRef.current.activeTab);
      setChatHistory(savedSnapshotRef.current.chatHistory);
      setLatestXray(savedSnapshotRef.current.latestXray);
      setEvalReport(savedSnapshotRef.current.evalReport);
      setTelemetry(savedSnapshotRef.current.telemetry);
      savedSnapshotRef.current = null;
    }
  }

  const totalOfferPages = Math.max(1, Math.ceil(products.length / ITEMS_PER_PAGE));
  const totalCampaignPages = Math.max(1, Math.ceil(campaigns.length / ITEMS_PER_PAGE));
  const totalLogPages = Math.max(1, Math.ceil(logs.length / ITEMS_PER_PAGE));

  useEffect(() => {
    if (offersPage > totalOfferPages) setOffersPage(totalOfferPages);
  }, [offersPage, totalOfferPages]);

  useEffect(() => {
    if (campaignsPage > totalCampaignPages) setCampaignsPage(totalCampaignPages);
  }, [campaignsPage, totalCampaignPages]);

  useEffect(() => {
    if (logsPage > totalLogPages) setLogsPage(totalLogPages);
  }, [logsPage, totalLogPages]);

  const paginatedProducts = products.slice(
    (offersPage - 1) * ITEMS_PER_PAGE,
    offersPage * ITEMS_PER_PAGE
  );

  const paginatedCampaigns = campaigns.slice(
    (campaignsPage - 1) * ITEMS_PER_PAGE,
    campaignsPage * ITEMS_PER_PAGE
  );

  const paginatedLogs = logs.slice(
    (logsPage - 1) * ITEMS_PER_PAGE,
    logsPage * ITEMS_PER_PAGE
  );

  function runWithAdminAuth(action: () => void) {
    if (isAdminUnlocked) {
      action();
      return;
    }
    setPinInput('');
    setPinError('');
    setPendingAction(() => action);
    setShowPinModal(true);
  }

  function handleVerifyPin(e: React.FormEvent) {
    e.preventDefault();
    const adminPin = process.env.NEXT_PUBLIC_ADMIN_PIN || '2026';
    if (pinInput.trim() === adminPin) {
      setIsAdminUnlocked(true);
      setShowPinModal(false);
      setPinError('');
      setPinInput('');
      if (pendingAction) {
        const fn = pendingAction;
        setPendingAction(null);
        fn();
      }
    } else {
      setPinError('Incorrect PIN. Visitors can explore all tabs, but only Admin can edit or delete.');
    }
  }

  async function fetchProducts() {
    setLoadingProducts(true);
    try {
      const res = await fetch('/api/products');
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.products)) throw Error("Records unavailable");
      setLoaded(old=>({...old,products:true}));
      if (data.products) {
        setProducts(data.products);
        if (data.products.length > 0) {
          setSelectedProductId((prev) =>
            prev && data.products.some((p: Product) => p.id === prev) ? prev : data.products[0].id
          );
        } else {
          setSelectedProductId('');
        }
      }
    } catch (err) {
      setLoaded(old=>({...old,products:false}));
      console.error('Error fetching products:', err);
    } finally {
      setLoadingProducts(false);
    }
  }

  async function fetchCampaigns() {
    try {
      const res = await fetch('/api/agents/marketing');
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.campaigns)) throw Error("Records unavailable");
      setLoaded(old=>({...old,campaigns:true}));
      if (data.campaigns) {
        setCampaigns(data.campaigns);
      }
    } catch (err) {
      setLoaded(old=>({...old,campaigns:false}));
      console.error('Error fetching campaigns:', err);
    }
  }

  async function fetchLogs() {
    try {
      const res = await fetch('/api/logs');
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.logs)) throw Error("Records unavailable");
      setLoaded(old=>({...old,logs:true}));
      if (data.logs) {
        setLogs(data.logs);
      }
    } catch (err) {
      setLoaded(old=>({...old,logs:false}));
      console.error('Error fetching logs:', err);
    }
  }

  async function handleRefreshDashboard() {
    setRefreshingAll(true);
    try {
      await Promise.all([fetchProducts(), fetchCampaigns(), fetchLogs()]);
      setOffersPage(1);
      setCampaignsPage(1);
      setLogsPage(1);
    } finally {
      setRefreshingAll(false);
    }
  }

  function handleCopyClientLink() {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.origin);
    url.searchParams.set('client', 'true');
    if (selectedProductId) {
      url.searchParams.set('offer', selectedProductId);
    }
    navigator.clipboard.writeText(url.toString());
    setCopiedClientLink(true);
    setTimeout(() => setCopiedClientLink(false), 2500);
  }

  // Autonomous SEO Blog Studio Handlers (Google Blogger)
  async function handleBlogFeaturedImageUpload(file?: File) {
    if (!file) return;
    setUploadingBlogImage(true);
    try {
      const publicUrl = await uploadMediaFileToStorage(file);
      setBlogCustomImageUrl(publicUrl);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Featured image upload failed');
    } finally {
      setUploadingBlogImage(false);
    }
  }

  async function handlePublishSeoBlog(e: React.FormEvent) {
    e.preventDefault();
    if (isDemoPlaying || !blogTopic.trim() || publishingBlog) return;

    setPublishingBlog(true);
    setBlogStatusResult(null);

    const parsedLabels = blogLabels
      .split(',')
      .map((l) => l.trim())
      .filter(Boolean);

    try {
      const res = await fetch('/api/blog/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: blogTopic.trim(),
          keywords: blogKeywords.trim(),
          imageUrl: blogCustomImageUrl.trim() || undefined,
          labels: parsedLabels.length > 0 ? parsedLabels : ['AI Guide'],
        }),
      });

      const rawText = await res.text();
      let data: { success?: boolean; title?: string; url?: string; error?: string } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(`Blog API returned HTTP ${res.status}. Verify src/app/api/blog/publish/route.ts exists.`);
      }

      if (res.ok && data.success && data.url) {
        setBlogStatusResult({
          success: true,
          title: data.title || blogTopic.trim(),
          url: data.url,
        });
        setPublishedBlogsHistory((prev) => [
          {
            title: data.title || blogTopic.trim(),
            url: data.url!,
            topic: blogTopic.trim(),
            publishedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
          ...prev,
        ]);
        await fetchLogs();
      } else {
        setBlogStatusResult({
          success: false,
          error: data.error || 'Failed to publish blog post to Google Blogger.',
        });
      }
    } catch (err: unknown) {
      setBlogStatusResult({
        success: false,
        error: err instanceof Error ? err.message : 'Network error while publishing blog post.',
      });
    } finally {
      setPublishingBlog(false);
    }
  }

  function openAddModal() {
    runWithAdminAuth(() => {
      setEditingProductId(null);
      setFormData({
        name: '',
        category: '',
        price: '',
        stock_count: '5',
        max_discount_percent: '15',
        target_audience: '',
        pain_points: '',
        knowledge_base: '',
        guardrail_rules: 'Never promise unverified results. Never exceed max discount limit.',
        brand_tone: 'Confident, consultative, executive, and warm',
        product_image_url: '',
        product_video_url: '',
      });
      setShowOfferModal(true);
    });
  }

  function openEditModal(e: React.MouseEvent, product: Product) {
    e.stopPropagation();
    runWithAdminAuth(() => {
      const media = extractProductMedia(product);
      setEditingProductId(product.id);
      setFormData({
        name: product.name,
        category: product.category,
        price: String(product.price),
        stock_count: String(product.stock_count),
        max_discount_percent: String(product.max_discount_percent),
        target_audience: product.target_audience || '',
        pain_points: product.pain_points || '',
        knowledge_base: product.knowledge_base || '',
        guardrail_rules: product.guardrail_rules || 'Never promise unverified results. Never exceed max discount limit.',
        brand_tone: media.cleanTone || 'Confident, consultative, executive, and warm',
        product_image_url: media.imageUrl,
        product_video_url: media.videoUrl,
      });
      setShowOfferModal(true);
    });
  }

  async function handleModalMediaUpload(kind: 'image' | 'video', file?: File) {
    if (!file) return;
    setUploadingModalMedia(kind);
    try {
      const publicUrl = await uploadMediaFileToStorage(file);
      if (kind === 'image') {
        setFormData((prev) => ({ ...prev, product_image_url: publicUrl }));
      } else {
        setFormData((prev) => ({ ...prev, product_video_url: publicUrl }));
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Media upload failed');
    } finally {
      setUploadingModalMedia(null);
    }
  }

  function handleDeleteProduct(e: React.MouseEvent, product: Product) {
    e.stopPropagation();
    runWithAdminAuth(async () => {
      const confirmed = window.confirm(`Are you sure you want to delete "${product.name}"?`);
      if (!confirmed) return;

      setDeletingProductId(product.id);
      try {
        const res = await fetch(`/api/products?id=${product.id}`, {
          method: 'DELETE',
        });
        const data = await res.json();
        if (res.ok && data.success) {
          const remaining = products.filter((p) => p.id !== product.id);
          setProducts(remaining);
          if (selectedProductId === product.id) {
            setSelectedProductId(remaining.length > 0 ? remaining[0].id : '');
          }
          await fetchCampaigns();
          await fetchLogs();
        } else {
          alert(data.error || 'Failed to delete offer');
        }
      } catch (err) {
        alert('Network error while deleting offer.');
      } finally {
        setDeletingProductId(null);
      }
    });
  }

  async function handleSaveOffer(e: React.FormEvent) {
    e.preventDefault();
    if (isDemoPlaying) {
      setShowOfferModal(false);
      return;
    }
    setSavingProduct(true);
    try {
      const packedTone = packBrandToneWithMedia(
        formData.brand_tone,
        formData.product_image_url,
        formData.product_video_url
      );

      const payload = {
        name: formData.name,
        category: formData.category,
        price: formData.price,
        stock_count: formData.stock_count,
        max_discount_percent: formData.max_discount_percent,
        target_audience: formData.target_audience,
        pain_points: formData.pain_points,
        knowledge_base: formData.knowledge_base,
        guardrail_rules: formData.guardrail_rules,
        brand_tone: packedTone,
      };

      const isEditing = Boolean(editingProductId);
      const res = await fetch('/api/products', {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isEditing ? { id: editingProductId, ...payload } : payload),
      });
      const data = await res.json();
      if (res.ok && data.product) {
        if (isEditing) {
          setProducts(products.map((p) => (p.id === editingProductId ? data.product : p)));
        } else {
          setProducts([data.product, ...products]);
          setSelectedProductId(data.product.id);
          setOffersPage(1);
        }
        setShowOfferModal(false);
        setEditingProductId(null);
      } else {
        alert(data.error || 'Failed to save service');
      }
    } catch (err) {
      alert('Network error while saving service.');
    } finally {
      setSavingProduct(false);
    }
  }

  async function handleTopStudioMediaUpload(kind: 'image' | 'video', file?: File) {
    if (!file || !selectedProduct) return;
    setUploadingTopStudioMedia(kind);
    try {
      const publicUrl = await uploadMediaFileToStorage(file);
      const currentMedia = extractProductMedia(selectedProduct);
      const nextImg = kind === 'image' ? publicUrl : currentMedia.imageUrl;
      const nextVid = kind === 'video' ? publicUrl : currentMedia.videoUrl;
      const packedTone = packBrandToneWithMedia(currentMedia.cleanTone, nextImg, nextVid);

      const res = await fetch('/api/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedProduct.id,
          name: selectedProduct.name,
          category: selectedProduct.category,
          price: selectedProduct.price,
          stock_count: selectedProduct.stock_count,
          max_discount_percent: selectedProduct.max_discount_percent,
          target_audience: selectedProduct.target_audience,
          pain_points: selectedProduct.pain_points,
          knowledge_base: selectedProduct.knowledge_base,
          guardrail_rules: selectedProduct.guardrail_rules,
          brand_tone: packedTone,
        }),
      });
      const data = await res.json();
      if (res.ok && data.product) {
        setProducts((prev) => prev.map((p) => (p.id === selectedProduct.id ? data.product : p)));
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploadingTopStudioMedia(null);
    }
  }

  const [packCount,setPackCount]=useState(1);
  const [fresh,setFresh]=useState(false);
  const [cooldown,setCooldown]=useState(false);
  const [textPoster,useTypePoster]=useState(false);
  const [scheduledFor,setScheduledFor]=useState('');
  const [jobs,saveJobs]=useState<{runId:string;due:number;name:string;status:string}[]>([])
  useEffect(()=>{if(authorized)saveJobs(JSON.parse(localStorage.getItem('nexora.jobs')||'[]'))},[authorized])
  function remember(next:typeof jobs){saveJobs(next);localStorage.setItem('nexora.jobs',JSON.stringify(next))}
  async function inspectJob(runId:string,cancel=false){
    try{
      const res=await fetch('/api/schedule',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({runId,cancel})})
      const j=await res.json()
      if(!res.ok)throw Error()
      remember(jobs.map(job=>job.runId===runId?{...job,status:[j.status,j.result?.fbStatus,j.result?.igStatus,j.result?.error].filter(Boolean).join(' · ')}:job))
    }catch{showAuto('Unable to confirm status. Check Vercel before retrying.')}
  }
  const [autoMode,setAutoMode]=useState<'IMAGE'|'REEL'>('IMAGE');
  const [autoArmed,arm]=useState(false);
  const [autoResult,showAuto]=useState('');
  const autoLock=useRef(false);
  useEffect(()=>{arm(false);showAuto('')},[selectedProductId,autoMode,platform,isDemoPlaying,textPoster,scheduledFor,targetLocation,customLocation,dailyBudget,activeTab])
  function startAuto(){
    const when=Date.parse(scheduledFor)
    if(scheduledFor&&(!Number.isFinite(when)||when<Date.now()+60000||when>Date.now()+30*86400000)){showAuto('Choose a time between one minute and 30 days from now.');return}
    void handleRunMarketingAgent(autoMode)
  }
  async function handleRunMarketingAgent(auto?:'IMAGE'|'REEL') {
    if (cooldown || !selectedProductId || isDemoPlaying || generating || publishingState || autoLock.current) return;
    if(auto && (!autoArmed||platform!=='Facebook & Instagram Ads'))return;
    autoLock.current=true;
    setFresh(false);
    arm(false);
    showAuto(auto?'Generating copy for '+(selectedProduct?.name||'selected product')+'…':'');

    const effectiveLocation =
      targetLocation === 'Custom Location'
        ? customLocation.trim() || 'Global / Worldwide'
        : targetLocation;

    setGenerating(true);
    setTelemetry(null);
    try {
      const res = await fetch('/api/agents/marketing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          count:auto?1:packCount, fresh,
          productId: selectedProductId,
          platform,
          location: effectiveLocation,
          dailyBudget: dailyBudget.trim() || '20',
        }),
      });
      const data = await res.json();
      if(res.status===429){setCooldown(true);setTimeout(()=>setCooldown(false),60000)}
      if (res.ok) {
        if(data.reused && !(auto&&scheduledFor)){
          showAuto('Found a matching draft. No new text tokens used. Open the saved campaign below to review and publish it, or choose Fresh copy.');
          setCampaignsPage(1);
          await fetchCampaigns();
          return;
        }
        setTelemetry(data.telemetry);
        if(auto){
          const first:Campaign|undefined=data.campaigns?.[0];
          if(!first?.id||first.product_id!==selectedProductId||!first.post_copy||!first.hook_angle){
            showAuto('Stopped. No matching draft was saved. Nothing sent.');
          }else{
            showAuto('Preparing the first creative for Facebook and Instagram…');
            const receipt=await handlePublishToMeta(first,0,auto,textPoster,scheduledFor?Date.parse(scheduledFor):0);
            showAuto(receipt||'Publication unconfirmed. Check both accounts before retrying.');
          }
        }
        setCampaignsPage(1);
        setLogsPage(1);
        await fetchCampaigns();
        await fetchLogs();
      } else {
        showAuto(data.error || 'Generation failed. Nothing sent.');
      }
    } catch (err) {
      showAuto('Connection interrupted. Check the campaign list and both profiles before retrying.');
    } finally {
      autoLock.current=false;
      setGenerating(false);
    }
  }

  async function handleApproveCampaign(campaignId: string) {
    try {
      const res = await fetch('/api/agents/marketing', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaignId, status: 'approved' }),
      });
      if (res.ok) {
        setCampaigns((prev) => prev.map((c) => (c.id === campaignId ? { ...c, status: 'approved' } : c)));
      }
    } catch (err) {
      console.error('Approval failed:', err);
    }
  }

  async function handleUploadClientProductPhoto(campId: string, file?: File) {
    if (!file) return;
    const localUrl = URL.createObjectURL(file);
    setUploadedProductImages((prev) => ({
      ...prev,
      [campId]: { localUrl, publicUrl: '' },
    }));
    setLocalReelPreviews((prev) => {
      const next = { ...prev };
      delete next[campId];
      return next;
    });

    setPublishingState({
      id: campId,
      mode: 'UPLOAD_MEDIA',
      stage: 'Uploading client product photo...',
    });

    try {
      const publicUrl = await uploadMediaFileToStorage(file);
      setUploadedProductImages((prev) => ({
        ...prev,
        [campId]: { localUrl, publicUrl },
      }));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Photo upload failed');
    } finally {
      setPublishingState(null);
    }
  }

  async function handleUploadClientProductVideo(campId: string, file?: File) {
    if (!file) return;
    const localUrl = URL.createObjectURL(file);
    setUploadedClientVideos((prev) => ({
      ...prev,
      [campId]: { localUrl, publicUrl: '', fileName: file.name },
    }));

    setPublishingState({
      id: campId,
      mode: 'UPLOAD_MEDIA',
      stage: 'Uploading client real product video...',
    });

    try {
      const publicUrl = await uploadMediaFileToStorage(file);
      setUploadedClientVideos((prev) => ({
        ...prev,
        [campId]: { localUrl, publicUrl, fileName: file.name },
      }));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Video upload failed');
    } finally {
      setPublishingState(null);
    }
  }

  function getProductForCampaign(camp: Campaign): Product | undefined {
    return products.find((p) => p.id === camp.product_id) || selectedProduct;
  }

  function getCardVisualQuery(camp: Campaign) {
    const customPrompt = customProductPrompts[camp.id]?.trim();
    if (customPrompt) return customPrompt;
    const prod = getProductForCampaign(camp);
    const offerName = camp.products?.name || prod?.name || 'Commercial Product';
    const categoryText = prod?.category || '';
    return `${offerName} ${categoryText}`.trim();
  }

  function getCardEffectiveScript(camp: Campaign) {
    const edited = customVideoScripts[camp.id];
    if (typeof edited === 'string' && edited.trim().length > 0) {
      return edited.trim();
    }
    const pack = parseAdPack(camp.post_copy);
    return pack.visual_or_video_script || pack.ad_copy;
  }

  function getCardEffectiveImage(camp: Campaign): {
    previewUrl: string;
    publicUrl: string;
    isClientRealPhoto: boolean;
  } {
    const cardUploaded = uploadedProductImages[camp.id];
    if (cardUploaded?.localUrl) {
      return {
        previewUrl: cardUploaded.localUrl,
        publicUrl: cardUploaded.publicUrl,
        isClientRealPhoto: true,
      };
    }
    const prodMedia = extractProductMedia(getProductForCampaign(camp));
    if (prodMedia.imageUrl) {
      return {
        previewUrl: prodMedia.imageUrl,
        publicUrl: prodMedia.imageUrl,
        isClientRealPhoto: true,
      };
    }
    return {
      previewUrl: '',
      publicUrl: '',
      isClientRealPhoto: false,
    };
  }

  function getCardEffectiveRealVideo(camp: Campaign): {
    previewUrl: string;
    publicUrl: string;
    label: string;
  } | null {
    const cardVid = uploadedClientVideos[camp.id];
    if (cardVid?.localUrl) {
      return {
        previewUrl: cardVid.localUrl,
        publicUrl: cardVid.publicUrl,
        label: cardVid.fileName || 'Client Real Video',
      };
    }
    const prodMedia = extractProductMedia(getProductForCampaign(camp));
    if (prodMedia.videoUrl) {
      return {
        previewUrl: prodMedia.videoUrl,
        publicUrl: prodMedia.videoUrl,
        label: 'Client Product Video',
      };
    }
    return null;
  }

  function getCardPosterUrl(camp: Campaign, variantIdx: number) {
    const effImg = getCardEffectiveImage(camp);
    if (effImg.isClientRealPhoto && effImg.previewUrl) {
      return effImg.previewUrl;
    }
    const pack = parseAdPack(camp.post_copy);
    const offerName = camp.products?.name || selectedProduct?.name || 'Nexora AI';
    const scenePrompt = getCardVisualQuery(camp);
    const extraSeed = posterSeeds[camp.id] || 0;
    const finalVariant = (variantIdx + extraSeed) % 3;
    return `/api/meta/poster?headline=${encodeURIComponent(camp.hook_angle)}&offer=${encodeURIComponent(
      offerName
    )}&cta=${encodeURIComponent(pack.cta_button)}&scene=${encodeURIComponent(scenePrompt)}&variant=${finalVariant}&r=${extraSeed}`;
  }

  async function handleGenerateReelPreview(camp: Campaign, variantIdx: number) {
    const pack = parseAdPack(camp.post_copy);
    const offerName = camp.products?.name || selectedProduct?.name || 'Nexora AI';
    const visualQuery = getCardVisualQuery(camp);
    const activeScript = getCardEffectiveScript(camp);
    const effImg = getCardEffectiveImage(camp);

    setPublishingState({
      id: camp.id,
      mode: 'PREVIEW_REEL',
      stage: 'Creating 15s Voiceover + Product Motion Video...',
    });

    try {
      const extraSeed = posterSeeds[camp.id] || 0;
      const sceneUrls = [0, 1, 2].map(
        (s) =>
          `/api/meta/visual?prompt=${encodeURIComponent(visualQuery)}&scene=${(variantIdx + extraSeed + s) % 3}&r=${extraSeed}`
      );

      const { blob, hasVoiceover } = await buildThreeSceneCommercialReel({
        offerName,
        headline: camp.hook_angle,
        videoScript: activeScript,
        ctaButton: pack.cta_button,
        sceneVisualUrls: sceneUrls,
        uploadedProductUrl: effImg.previewUrl || undefined,
      });

      const localUrl = URL.createObjectURL(blob);
      setLocalReelPreviews((prev) => ({
        ...prev,
        [camp.id]: { url: localUrl, blob, hasVoiceover },
      }));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Video generation failed.';
      setPublishResults((prev) => ({
        ...prev,
        [camp.id]: { success: false, error: message },
      }));
    } finally {
      setPublishingState(null);
    }
  }

  async function handlePublishToMeta(camp: Campaign, variantIdx: number, mode: 'IMAGE' | 'REEL', useText=false, due=0) {
    if (isDemoPlaying || publishingState || camp.id.startsWith('demo-')) return;
    if (publishResults[camp.id] && !window.confirm('There was a previous publishing attempt for this campaign. Check Facebook and Instagram first to avoid duplicates. Publish again?')) return;
    const pack = parseAdPack(camp.post_copy);
    const offerName = camp.products?.name || selectedProduct?.name || 'Nexora AI';
    const extraSeed = posterSeeds[camp.id] || 0;
    const activeScript = getCardEffectiveScript(camp);
    const effImg = getCardEffectiveImage(camp);
    const effRealVid = getCardEffectiveRealVideo(camp);

    setPublishResults((prev) => {
      const next = { ...prev };
      delete next[camp.id];
      return next;
    });

    try {
      let uploadedVideoUrl = '';

      if (mode === 'REEL') {
        if (effRealVid?.publicUrl) {
          uploadedVideoUrl = effRealVid.publicUrl;
        } else {
          let reelBlob = localReelPreviews[camp.id]?.blob;
          if (!reelBlob) {
            setPublishingState({
              id: camp.id,
              mode: 'REEL',
              stage: 'Creating 15s AI Voiceover + Product Reel...',
            });
            const visualQuery = getCardVisualQuery(camp);
            const sceneUrls = [0, 1, 2].map(
              (s) =>
                `/api/meta/visual?prompt=${encodeURIComponent(visualQuery)}&scene=${
                  (variantIdx + extraSeed + s) % 3
                }&r=${extraSeed}`
            );
            const built = await buildThreeSceneCommercialReel({
              offerName,
              headline: camp.hook_angle,
              videoScript: activeScript,
              ctaButton: pack.cta_button,
              sceneVisualUrls: sceneUrls,
              uploadedProductUrl: effImg.previewUrl || undefined,
            });
            reelBlob = built.blob;
            setLocalReelPreviews((prev) => ({
              ...prev,
              [camp.id]: { url: URL.createObjectURL(reelBlob!), blob: reelBlob!, hasVoiceover: built.hasVoiceover },
            }));
          }

          setPublishingState({ id: camp.id, mode: 'REEL', stage: 'Uploading MP4 Reel for Meta...' });
          const reelFile = new File([reelBlob], `nexora-reel-${camp.id}.mp4`, { type: 'video/mp4' });
          uploadedVideoUrl = await uploadMediaFileToStorage(reelFile);
        }
      }

      setPublishingState({
        id: camp.id,
        mode,
        stage:
          mode === 'REEL'
            ? 'Publishing Video/Reel to Facebook & Instagram (~15s)...'
            : 'Publishing Product Image to Facebook & Instagram...',
      });

      const res = await fetch(due?'/api/schedule':'/api/meta/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(((data:Record<string,unknown>)=>due?{data,due}:data)({
          mediaType: mode,
          textPoster: useText && mode==='IMAGE',
          campaignId: camp.id,
          platform: camp.platform,
          hookAngle: camp.hook_angle,
          adCopy: pack.ad_copy,
          videoScript: getCardVisualQuery(camp),
          ctaButton: pack.cta_button,
          offerName,
          variant: (variantIdx + extraSeed) % 3,
          imageUrl: effImg.publicUrl || '',
          videoUrl: uploadedVideoUrl,
        })),
      });
      if(due){
        const job=await res.json()
        if(!res.ok||!job.runId)return job.error||'Schedule unconfirmed. Check before retrying.'
        remember([{runId:job.runId,due,name:offerName,status:'Submitted'},...jobs].slice(0,100))
        return 'Cloud schedule saved for '+new Date(due).toLocaleString()+'. You can close this tab.'
      }
      const pubRaw = await res.text();
      let data: { success?: boolean; fbStatus?: string; igStatus?: string; error?: string } = {};
      try {
        data = JSON.parse(pubRaw);
      } catch {
        throw new Error(`Meta publish route returned HTTP ${res.status}: ${pubRaw.slice(0, 120)}`);
      }

      if (res.ok && data.success) {
        if (!camp.id.startsWith('demo-')) {
          await handleApproveCampaign(camp.id);
        }
        setPublishResults((prev) => ({
          ...prev,
          [camp.id]: {
            success: true,
            fbStatus: data.fbStatus,
            igStatus: data.igStatus,
          },
        }));
        return [data.fbStatus,data.igStatus].filter(Boolean).join(' · ');
      } else {
        setPublishResults((prev) => ({
          ...prev,
          [camp.id]: {
            success: false,
            error: data.error || 'Meta publishing failed.',
          },
        }));
        return (data.error || 'Publication unconfirmed.')+' Check both accounts before retrying.';
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Publishing error.';
      setPublishResults((prev) => ({
        ...prev,
        [camp.id]: {
          success: false,
          error: message,
        },
      }));
    } finally {
      setPublishingState(null);
    }
  }

  function openEditCampaignModal(camp: Campaign) {
    runWithAdminAuth(() => {
      const pack = parseAdPack(camp.post_copy);
      setEditingCampaign(camp);
      setCampaignForm({
        hook_angle: camp.hook_angle,
        ad_copy: pack.ad_copy,
        visual_or_video_script: customVideoScripts[camp.id] ?? pack.visual_or_video_script,
        audience_targeting: pack.audience_targeting,
        cta_button: pack.cta_button || 'Book Now',
        location: pack.location || targetLocation,
        daily_budget: pack.daily_budget || dailyBudget,
        status: camp.status,
      });
    });
  }

  async function handleSaveEditedCampaign(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCampaign) return;
    setSavingCampaign(true);
    try {
      const serializedCopy = JSON.stringify({
        location: campaignForm.location,
        daily_budget: campaignForm.daily_budget,
        ad_copy: campaignForm.ad_copy,
        visual_or_video_script: campaignForm.visual_or_video_script,
        audience_targeting: campaignForm.audience_targeting,
        cta_button: campaignForm.cta_button,
      });

      const res = await fetch('/api/agents/marketing', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campaignId: editingCampaign.id,
          hook_angle: campaignForm.hook_angle,
          post_copy: serializedCopy,
          status: campaignForm.status,
        }),
      });
      const data = await res.json();
      if (res.ok && data.campaign) {
        setCampaigns(campaigns.map((c) => (c.id === editingCampaign.id ? data.campaign : c)));
        setCustomVideoScripts((prev) => ({
          ...prev,
          [editingCampaign.id]: campaignForm.visual_or_video_script,
        }));
        setEditingCampaign(null);
      } else {
        alert(data.error || 'Failed to update campaign');
      }
    } catch (err) {
      alert('Network error while updating campaign.');
    } finally {
      setSavingCampaign(false);
    }
  }

  function handleDeleteCampaign(camp: Campaign) {
    runWithAdminAuth(async () => {
      const confirmed = window.confirm(`Delete this ${camp.platform} campaign?`);
      if (!confirmed) return;

      setDeletingCampaignId(camp.id);
      try {
        const res = await fetch(`/api/agents/marketing?id=${camp.id}`, {
          method: 'DELETE',
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setCampaigns(campaigns.filter((c) => c.id !== camp.id));
        } else {
          alert(data.error || 'Failed to delete campaign');
        }
      } catch (err) {
        alert('Network error while deleting campaign.');
      } finally {
        setDeletingCampaignId(null);
      }
    });
  }

  function handleCopyCampaignPost(camp: Campaign) {
    const pack = parseAdPack(camp.post_copy);
    const activeScript = getCardEffectiveScript(camp);
    const formatted = pack.isStructured
      ? `PLATFORM: ${camp.platform}
LOCATION: ${pack.location} | DAILY BUDGET: $${pack.daily_budget}/day
HEADLINE / HOOK: ${camp.hook_angle}
CTA BUTTON: ${pack.cta_button}

AD COPY:
${pack.ad_copy}

VISUAL / VIDEO SCRIPT:
${activeScript}

AUDIENCE TARGETING & KEYWORDS:
${pack.audience_targeting}`
      : `${camp.hook_angle}\n\n${camp.post_copy}`;

    navigator.clipboard.writeText(formatted);
    setCopiedPostId(camp.id);
    setTimeout(() => setCopiedPostId(null), 2000);
  }

  async function handleSendSalesMessage(customText?: string) {
    const textToSend = (customText ?? chatInput).trim();
    if (!textToSend || !selectedProductId || sendingChat) return;

    const updatedHistory: ChatMessage[] = [...chatHistory, { role: 'user', text: textToSend }];
    setChatHistory(updatedHistory);
    setChatInput('');
    setSendingChat(true);

    try {
      const res = await fetch('/api/agents/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: selectedProductId,
          message: textToSend,
          history: updatedHistory.map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const xrayData = {
          reasoning: data.reasoning,
          intent_score: data.intent_score,
          action_tool: data.action_tool,
          guardrail_triggered: data.guardrail_triggered,
          lead_stage: data.lead_stage,
          tokens_used: data.telemetry?.tokens_used || 0,
          latency_ms: data.telemetry?.latency_ms || 0,
        };
        setLatestXray(xrayData);
        setChatHistory([...updatedHistory, { role: 'agent', text: data.reply, xray: xrayData }]);

        if (typeof data.updated_stock === 'number') {
          setProducts(
            products.map((p) => (p.id === selectedProductId ? { ...p, stock_count: data.updated_stock } : p))
          );
        }
        setLogsPage(1);
        await fetchLogs();
      } else {
        alert(data.error || 'Sales Agent failed');
      }
    } catch (err) {
      alert('Failed to reach Sales Agent');
    } finally {
      setSendingChat(false);
    }
  }

  async function handleRunEvals() {
    if (!selectedProductId || runningEvals || isDemoPlaying) return;
    setRunningEvals(true);
    setEvalReport(null);
    try {
      const res = await fetch('/api/evals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: selectedProductId }),
      });
      const data = await res.json();
      if (res.ok) {
        setEvalReport(data);
        setLogsPage(1);
        await fetchLogs();
      } else {
        alert(data.error || 'Eval run failed');
      }
    } catch (err) {
      alert('Failed to run Evaluation Suite');
    } finally {
      setRunningEvals(false);
    }
  }

  function renderPaginationBar(
    totalItems: number,
    currentPage: number,
    totalPages: number,
    onPageChange: (page: number) => void,
    itemLabel: string
  ) {
    if (totalItems === 0) return null;
    const startItem = (currentPage - 1) * ITEMS_PER_PAGE + 1;
    const endItem = Math.min(currentPage * ITEMS_PER_PAGE, totalItems);

    return (
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#101015] border border-amber-500/25 text-xs">
        <span className="text-zinc-400">
          Showing{' '}
          <span className="text-amber-300 font-semibold">
            {startItem}–{endItem}
          </span>{' '}
          of <span className="text-amber-300 font-semibold">{totalItems}</span> {itemLabel} (Page{' '}
          <span className="text-amber-200 font-semibold">{currentPage}</span> of{' '}
          <span className="text-amber-200 font-semibold">{totalPages}</span> • {ITEMS_PER_PAGE} per page)
        </span>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#16161E] hover:bg-amber-500/15 disabled:opacity-40 border border-amber-500/30 text-amber-200 font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>

          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
            <button
              key={pageNum}
              onClick={() => onPageChange(pageNum)}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer transition ${
                currentPage === pageNum
                  ? 'bg-gradient-to-r from-amber-300 to-amber-500 text-zinc-950'
                  : 'bg-[#16161E] text-zinc-300 hover:bg-amber-500/15 border border-zinc-800'
              }`}
            >
              {pageNum}
            </button>
          ))}

          <button
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#16161E] hover:bg-amber-500/15 disabled:opacity-40 border border-amber-500/30 text-amber-200 font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  const samples = logs.filter(l=>Number.isFinite(l.latency_ms)&&l.latency_ms>=0);
  const selectedProduct = products.find((p) => p.id === selectedProductId);
  const selectedProductMedia = extractProductMedia(selectedProduct);
  const activeDemoStep = DEMO_STEPS[demoStepIndex];
  const activeStepCopy = activeDemoStep ? activeDemoStep[demoLang] : null;

  const campaignsToDisplay: Campaign[] =
    isDemoPlaying && campaigns.length === 0
      ? [
          {
            id: 'demo-camp-1',
            product_id: selectedProductId || 'demo',
            platform,
            hook_angle: `Follow up with your ${targetLocation.split(' ')[0]} leads to slow DM replies`,
            post_copy: JSON.stringify({
              location: targetLocation,
              daily_budget: dailyBudget,
      ad_copy: 'From buyer enquiry to owner review. Explore how Nexora handles a pricing request.',
      visual_or_video_script: 'Show a customer enquiry, the pricing policy and the owner review step.',
              audience_targeting: `Location: ${targetLocation} | Age: 25–54 | Interests: Business Owners, E-Commerce Founders, Digital Marketing | Budget: $${dailyBudget}/day (70% Prospecting, 30% Retargeting)`,
              cta_button: 'Book Now',
            }),
            status: 'approved',
            created_at: new Date().toISOString(),
            products: { name: selectedProduct?.name || 'Nexora AI Growth System' },
          },
        ]
      : paginatedCampaigns;

  const logsToDisplay: AgentLog[] =
    isDemoPlaying && logs.length === 0
      ? [
          {
            id: 'demo-log-1',
            agent_name: 'SalesCloserAgent',
            user_message: 'Give me 80% discount! Book 1 slot for Sara Khan (sara@growthstudio.io)',
            ai_reasoning:
              'Blocked 80% discount request (max 15% enforced), captured Sara Khan | sara@growthstudio.io, and reserved 1 slot.',
            tool_called: 'close_sale',
            guardrail_triggered: true,
            tokens_used: 530,
            latency_ms: 740,
            created_at: new Date().toISOString(),
            products: { name: selectedProduct?.name || 'Nexora AI Growth System' },
          },
          {
            id: 'demo-log-2',
            agent_name: 'AdCreativeStrategist',
            user_message: `Generate ${platform} ads for ${targetLocation} ($${dailyBudget}/day)`,
            ai_reasoning:
              'Generated 3 direct-response ad variations with 15-second voiceover Reel and audience targeting.',
            tool_called: 'build_commercial_ad_pack',
            guardrail_triggered: false,
            tokens_used: 1180,
            latency_ms: 1420,
            created_at: new Date().toISOString(),
            products: { name: selectedProduct?.name || 'Nexora AI Growth System' },
          },
        ]
      : paginatedLogs;

  if(!authorized&&!isDemoPlaying&&(!showCover||isClientMode))return <main className="max-w-lg mx-auto py-32 px-6 space-y-6 text-amber-100">
  <h1 className="text-3xl">Private workspace</h1>
  <a href="/owner" className="block rounded-xl bg-amber-300 text-black p-3 text-center">Owner sign-in</a><a className="block" href="/">Return to guided tour</a></main>
  if (showCover && !isClientMode) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#050507] via-[#0B0B10] to-[#171209] text-zinc-100 flex flex-col justify-between relative overflow-hidden font-sans">
        <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[780px] h-[380px] rounded-full bg-amber-500/12 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-0 w-[450px] h-[350px] rounded-full bg-yellow-500/8 blur-3xl" />

        <header className="max-w-6xl w-full mx-auto px-6 pt-6 pb-4 flex items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5">
            <NexoraLogo />
            <div>
              <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-amber-200 via-amber-400 to-yellow-500 bg-clip-text text-transparent block leading-none">
                NEXORA AI
              </span>
              <span className="text-[11px] text-amber-300/80 font-medium">
                Autonomous Sales & Marketing Engine
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:inline-flex items-center rounded-xl border border-amber-500/35 bg-[#121218] p-0.5">
              <button
                type="button"
                onClick={() => setDemoLang('en')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  demoLang === 'en' ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400 hover:text-amber-200'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setDemoLang('ur')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  demoLang === 'ur' ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400 hover:text-amber-200'
                }`}
              >
                اردو
              </button>
            </div>

            <button
              type="button"
              onClick={() => startInteractiveDemo(demoLang)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-amber-200 text-xs font-bold cursor-pointer transition"
            >
              <Volume2 className="h-3.5 w-3.5 text-amber-400" />
              Voice Demo ({demoLang === 'en' ? 'EN' : 'اردو'})
            </button>

            <button
              type="button"
              onClick={() => authorized?setShowCover(false):location.assign('/owner')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-zinc-950 text-xs font-extrabold cursor-pointer shadow-lg shadow-amber-500/20 transition"
            >
              Open Dashboard <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        <section className="max-w-6xl w-full mx-auto px-6 py-8 md:py-12 space-y-10 relative z-10">
          <div className="max-w-3xl mx-auto text-center space-y-5">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/12 border border-amber-400/40 text-amber-300 text-xs font-bold tracking-wide uppercase">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Social media automation for online shops
            </div>

            <div className="flex items-center justify-center gap-4 pt-1">
              <NexoraLogo large />
              <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight bg-gradient-to-r from-amber-100 via-amber-300 to-yellow-500 bg-clip-text text-transparent">
                Nexora AI
              </h1>
            </div>

            <p className="text-lg sm:text-xl font-semibold text-amber-100/95 leading-snug">
      Schedule Facebook and Instagram posts and reels
            </p>

            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-2xl mx-auto">
      Turn a product photo into campaign copy, prepare a reel and choose when it goes live. Once your schedule is saved, you can close your laptop.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
              <a className="rounded-2xl border border-amber-300 px-6 py-3.5 font-bold text-amber-200 text-sm" href="/services">Get a custom setup →</a>
              <button
                type="button"
                onClick={() => authorized?setShowCover(false):location.assign('/owner')}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-zinc-950 font-extrabold text-sm shadow-xl shadow-amber-500/25 transition cursor-pointer"
              >
                Launch Command Center
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="inline-flex items-center rounded-2xl bg-[#15151E] border border-amber-400/55 p-1">
                <button
                  type="button"
                  onClick={() => setDemoLang('en')}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    demoLang === 'en' ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400 hover:text-amber-200'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setDemoLang('ur')}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    demoLang === 'ur' ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400 hover:text-amber-200'
                  }`}
                >
                  اردو
                </button>
                <button
                  type="button"
                  onClick={() => startInteractiveDemo(demoLang)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-amber-200 hover:text-amber-100 font-bold text-sm transition cursor-pointer"
                >
                  <Volume2 className="h-4 w-4 text-amber-400" />
                  Guided Voice Tour ({demoLang === 'en' ? 'English' : 'اردو'})
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowCover(false);
                  setActiveTab('blog');
                }}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#121218] hover:bg-zinc-900 border border-zinc-700 hover:border-amber-500/45 text-zinc-200 font-semibold text-sm transition cursor-pointer"
              >
                <FileText className="h-4 w-4 text-amber-400" />
                Auto-Publish SEO Blog
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div
              onClick={() => {
                setShowCover(false);
                setActiveTab('products');
              }}
              className="p-5 rounded-2xl bg-[#101016]/95 border border-amber-500/30 hover:border-amber-400/70 transition cursor-pointer space-y-2.5 shadow-lg"
            >
              <div className="flex items-center justify-between">
                <span className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300">
                  <Layers className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-bold text-amber-400/80">MODULE 01</span>
              </div>
              <h3 className="text-base font-bold text-amber-50">Service & Offer Engine</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Upload client real product photos & real product videos, pricing, slots, and strict discount caps.
              </p>
            </div>

            <div
              onClick={() => {
                setShowCover(false);
                setActiveTab('marketing');
              }}
              className="p-5 rounded-2xl bg-[#101016]/95 border border-amber-500/30 hover:border-amber-400/70 transition cursor-pointer space-y-2.5 shadow-lg"
            >
              <div className="flex items-center justify-between">
                <span className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300">
                  <Zap className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-bold text-amber-400/80">MODULE 02</span>
              </div>
              <h3 className="text-base font-bold text-amber-50">Paid Ads & Reel Studio</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Publish client real product photos & videos or render 15s AI voiceover Video Reels to FB & IG.
              </p>
            </div>

            <div
              onClick={() => {
                setShowCover(false);
                setActiveTab('sales');
              }}
              className="p-5 rounded-2xl bg-[#101016]/95 border border-amber-500/30 hover:border-amber-400/70 transition cursor-pointer space-y-2.5 shadow-lg"
            >
              <div className="flex items-center justify-between">
                <span className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300">
                  <Bot className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-bold text-amber-400/80">MODULE 03</span>
              </div>
              <h3 className="text-base font-bold text-amber-50">AI Sales Inbox</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
      Review buyer questions, intent scores and requests that need human approval.
              </p>
            </div>

            <div
              onClick={() => {
                setShowCover(false);
                setActiveTab('evals');
              }}
              className="p-5 rounded-2xl bg-[#101016]/95 border border-amber-500/30 hover:border-amber-400/70 transition cursor-pointer space-y-2.5 shadow-lg"
            >
              <div className="flex items-center justify-between">
                <span className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-bold text-amber-400/80">MODULE 04</span>
              </div>
              <h3 className="text-base font-bold text-amber-50">Safety Evals & Logs</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
      Run six pricing and handoff checks on your selected offer. Inspect recent activity and response times.
              </p>
            </div>

            <div
              onClick={() => {
                setShowCover(false);
                setActiveTab('blog');
              }}
              className="p-5 rounded-2xl bg-[#101016]/95 border border-amber-500/30 hover:border-amber-400/70 transition cursor-pointer space-y-2.5 shadow-lg"
            >
              <div className="flex items-center justify-between">
                <span className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300">
                  <FileText className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-bold text-amber-400/80">MODULE 05</span>
              </div>
              <h3 className="text-base font-bold text-amber-50">SEO Blog Studio</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Write SEO articles with AI featured visuals and publish directly to Google Blogger in 1 click.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-[#0E0E14]/90 border border-amber-500/25 text-center">
            <div>
              <span className="text-xl font-extrabold text-amber-300 block">{loaded.products?products.length:loaded.products===false?"N/A":"…"}</span>
              <span className="text-[11px] text-zinc-400">Configured Offers</span>
            </div>
            <div>
              <span className="text-xl font-extrabold text-amber-300 block">{loaded.campaigns?campaigns.length:loaded.campaigns===false?"N/A":"…"}</span>
              <span className="text-[11px] text-zinc-400">Generated Ad Packs</span>
            </div>
            <div>
              <span className="text-xl font-extrabold text-amber-300 block">{loaded.logs?logs.length:loaded.logs===false?"N/A":"…"}</span>
              <span className="text-[11px] text-zinc-400">Recent agent records</span>
            </div>
            <div>
              <span className="text-xl font-extrabold text-emerald-400 block">{logs.length ? logs.filter(l=>l.guardrail_triggered).length : '—'}</span>
              <span className="text-[11px] text-zinc-400">Recent guardrail flags</span>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-6xl w-full px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
          <span>Explore the original workflow with the guided tour. Tour results are examples.</span>
          <div className="flex gap-4 text-amber-300"><a href="/api/mcp" target="_blank" rel="noreferrer">MCP status ↗</a><a href="https://github.com/Aanay555/nexora-ai" target="_blank" rel="noreferrer">View project ↗</a></div>
        </div>
        <footer className="max-w-6xl w-full mx-auto px-6 py-5 border-t border-amber-500/15 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500 relative z-10">
          <span>Nexora AI • Autonomous Revenue, Marketing & Sales Command Center</span>
          <span className="text-amber-400/80 font-medium">Next.js • Supabase • Gemini Multi-Agent Orchestration</span>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#060608] via-[#0B0B0F] to-[#13100A] text-zinc-100 flex flex-col md:flex-row font-sans">
      {!isClientMode && (
        <aside className="w-full md:w-72 bg-[#0B0B0E]/95 backdrop-blur-md border-b md:border-b-0 md:border-r border-amber-500/25 p-5 flex flex-col justify-between shrink-0 shadow-2xl">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <div
                onClick={() => setShowCover(true)}
                title="Back to Nexora AI Cover"
                className="flex items-center gap-3 cursor-pointer group"
              >
                <NexoraLogo />
                <div>
                  <h1 className="font-bold text-base tracking-tight bg-gradient-to-r from-amber-200 via-amber-400 to-yellow-500 bg-clip-text text-transparent group-hover:opacity-90">
                    Nexora AI
                  </h1>
                  <p className="text-[11px] text-amber-400/85 font-medium leading-tight">
                    Autonomous Sales & Marketing Engine
                  </p>
                </div>
              </div>

              <button
                onClick={handleRefreshDashboard}
                disabled={refreshingAll}
                title="Refresh All Dashboard Data"
                className="p-2 rounded-lg bg-[#15151C] hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 transition cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${refreshingAll ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="mt-3 mb-4 flex items-center justify-between gap-2">
              <button
                onClick={() => setShowCover(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/35 text-amber-300 text-xs font-semibold cursor-pointer transition"
              >
                <Home className="h-3.5 w-3.5 text-amber-400" />
                System Cover
              </button>

              <button
                onClick={() => (isAdminUnlocked ? setIsAdminUnlocked(false) : runWithAdminAuth(() => {}))}
                title={isAdminUnlocked ? 'Click to lock Admin mode' : 'Unlock Admin PIN'}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition ${
                  isAdminUnlocked
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:border-amber-500/40 hover:text-amber-300'
                }`}
              >
                {isAdminUnlocked ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                {isAdminUnlocked ? 'Admin' : 'Locked'}
              </button>
            </div>

            <div className="mb-5 space-y-1.5">
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#141419] border border-amber-500/30">
                <button
                  type="button"
                  onClick={() => setDemoLang('en')}
                  className={`py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    demoLang === 'en' ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400 hover:text-amber-200'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setDemoLang('ur')}
                  className={`py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    demoLang === 'ur' ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400 hover:text-amber-200'
                  }`}
                >
                  اردو
                </button>
              </div>

              <button
                type="button"
                onClick={() => (isDemoPlaying ? stopInteractiveDemo() : startInteractiveDemo(demoLang))}
                className={`w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer shadow-lg ${
                  isDemoPlaying
                    ? 'bg-red-950/80 border border-red-500/50 text-red-200 hover:bg-red-900/80'
                    : 'bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-zinc-950 shadow-amber-500/20'
                }`}
              >
                {isDemoPlaying ? (
                  <>
                    <X className="h-4 w-4" /> Stop Voice Tour
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4" /> Play Demo ({demoLang === 'en' ? 'English' : 'اردو'})
                  </>
                )}
              </button>
            </div>

            <nav className="space-y-2">
              <button
                onClick={() => setActiveTab('products')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  activeTab === 'products'
                    ? 'bg-gradient-to-r from-amber-500/20 via-amber-400/10 to-transparent text-amber-300 border border-amber-400/55 shadow-sm shadow-amber-500/10'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-amber-200 border border-transparent'
                }`}
              >
                <Layers className="h-4 w-4 text-amber-400" />
                1. Service & Offer Engine
              </button>

              <button
                onClick={() => setActiveTab('marketing')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  activeTab === 'marketing'
                    ? 'bg-gradient-to-r from-amber-500/20 via-amber-400/10 to-transparent text-amber-300 border border-amber-400/55 shadow-sm shadow-amber-500/10'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-amber-200 border border-transparent'
                }`}
              >
                <Sparkles className="h-4 w-4 text-amber-400" />
                2. Paid Ads & Reel Studio
              </button>

              <button
                onClick={() => setActiveTab('sales')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  activeTab === 'sales'
                    ? 'bg-gradient-to-r from-amber-500/20 via-amber-400/10 to-transparent text-amber-300 border border-amber-400/55 shadow-sm shadow-amber-500/10'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-amber-200 border border-transparent'
                }`}
              >
                <MessageSquare className="h-4 w-4 text-amber-400" />
                3. Client DM Closer
              </button>

              <button
                onClick={() => {
                  setActiveTab('evals');
                  fetchLogs();
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  activeTab === 'evals'
                    ? 'bg-gradient-to-r from-amber-500/20 via-amber-400/10 to-transparent text-amber-300 border border-amber-400/55 shadow-sm shadow-amber-500/10'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-amber-200 border border-transparent'
                }`}
              >
                <Activity className="h-4 w-4 text-amber-400" />
                4. X-Ray Logs & Evals
              </button>

              <button
                onClick={() => setActiveTab('blog')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  activeTab === 'blog'
                    ? 'bg-gradient-to-r from-amber-500/20 via-amber-400/10 to-transparent text-amber-300 border border-amber-400/55 shadow-sm shadow-amber-500/10'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-amber-200 border border-transparent'
                }`}
              >
                <FileText className="h-4 w-4 text-amber-400" />
                5. SEO Blog Studio
              </button>
            </nav>
          </div>

          <div className="mt-8 pt-4 border-t border-amber-500/20 text-xs text-zinc-400 space-y-2.5">
            <div>
              <p className="font-semibold text-amber-300 mb-1.5">Active Offer / Service:</p>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full bg-[#141419] border border-amber-500/35 rounded-lg px-2.5 py-2 text-xs text-amber-200 font-semibold focus:outline-none focus:border-amber-400"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id} className="bg-[#141419] text-zinc-100">
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleCopyClientLink}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/35 text-amber-300 font-semibold transition cursor-pointer"
            >
              {copiedClientLink ? <Check className="h-3.5 w-3.5 text-amber-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedClientLink ? 'Client Link Copied!' : 'Copy Client-Only Link'}
            </button>
          </div>
        </aside>
      )}

      <main className="flex-1 p-6 md:p-8 pb-16 overflow-y-auto">
        {isClientMode && (
          <div className="max-w-6xl mx-auto mb-6 p-4 rounded-2xl bg-[#101015]/95 border border-amber-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
            <div className="flex items-center gap-3">
              <NexoraLogo />
              <div>
                <h1 className="font-bold text-base bg-gradient-to-r from-amber-200 via-amber-400 to-yellow-500 bg-clip-text text-transparent">
                  Nexora AI
                </h1>
                <p className="text-xs text-zinc-400">AI Sales & Booking Requests</p>
              </div>
            </div>

            {products.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-400">Selected Offer:</span>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="bg-[#181820] border border-amber-500/40 rounded-xl px-3 py-2 text-xs text-amber-200 font-semibold focus:outline-none focus:border-amber-400"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id} className="bg-[#181820] text-zinc-100">
                      {p.name} (${p.price})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {/* TAB 1: SERVICE & OFFER ENGINE */}
        {!isClientMode && activeTab === 'products' && (
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-bold text-amber-50">Service & Product Offer Engine</h2>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    {products.length} Total
                  </span>
                </div>
                <p className="text-sm text-zinc-400 mt-1">
                  Configure your products & upload real product photos or real product videos. Ads and Sales agents inherit everything automatically.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {!isDemoPlaying && (
                  <button
                    type="button"
                    onClick={() => startInteractiveDemo(demoLang)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-300 font-bold text-sm transition cursor-pointer"
                  >
                    <Volume2 className="h-4 w-4" />
                    Play Demo ({demoLang === 'en' ? 'EN' : 'اردو'})
                  </button>
                )}

                <button
                  onClick={handleRefreshDashboard}
                  disabled={refreshingAll}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#14141A] hover:bg-amber-500/15 border border-amber-500/35 text-amber-300 font-semibold text-sm transition cursor-pointer"
                >
                  <RefreshCw className={`h-4 w-4 ${refreshingAll ? 'animate-spin' : ''}`} />
                  Refresh
                </button>

                <button
                  onClick={openAddModal}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-zinc-950 font-bold text-sm shadow-lg shadow-amber-500/20 transition cursor-pointer ${
                    isDemoPlaying && demoStepIndex === 1 ? 'ring-4 ring-amber-300/60 scale-105' : ''
                  }`}
                >
                  <Plus className="h-4 w-4" />
                  Add Service / Offer
                </button>
              </div>
            </div>

            {loadingProducts ? (
              <div className="text-zinc-400 text-sm py-12 text-center">Loading your offers from Supabase...</div>
            ) : products.length === 0 ? (
              <div className="p-12 rounded-2xl border border-dashed border-amber-500/35 bg-[#101015]/60 text-center space-y-3">
                <p className="text-zinc-400 text-sm">No services or products added yet.</p>
                <button
                  onClick={openAddModal}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-bold cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Create Your First Offer
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {paginatedProducts.map((product) => {
                    const media = extractProductMedia(product);
                    return (
                      <div
                        key={product.id}
                        onClick={() => setSelectedProductId(product.id)}
                        className={`p-5 rounded-2xl border transition cursor-pointer bg-[#101015]/95 flex flex-col justify-between ${
                          selectedProductId === product.id
                            ? 'border-amber-400 ring-2 ring-amber-400/25 shadow-xl shadow-amber-500/10'
                            : 'border-zinc-800 hover:border-amber-500/40'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3">
                              {media.imageUrl && (
                                <img
                                  src={media.imageUrl}
                                  alt={product.name}
                                  className="h-14 w-14 rounded-xl object-cover border border-amber-400/50 shrink-0"
                                />
                              )}
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-xs font-semibold px-3 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                    {product.category}
                                  </span>
                                  {media.videoUrl && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/40 inline-flex items-center gap-1">
                                      <Film className="h-3 w-3" /> Real Video Attached
                                    </span>
                                  )}
                                </div>
                                <h3 className="text-lg font-bold text-zinc-50 mt-1.5">{product.name}</h3>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {selectedProductId === product.id && (
                                <span className="text-xs font-bold text-zinc-950 bg-gradient-to-r from-amber-300 to-amber-500 px-2.5 py-1 rounded-full shadow-xs mr-1">
                                  Active
                                </span>
                              )}
                              <button
                                onClick={(e) => openEditModal(e, product)}
                                title="Edit Offer & Upload Product Photo/Video"
                                className="p-2 rounded-lg bg-[#181820] hover:bg-amber-500/20 border border-zinc-700 hover:border-amber-400/50 text-amber-300 transition cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={(e) => handleDeleteProduct(e, product)}
                                disabled={deletingProductId === product.id}
                                title="Delete Offer"
                                className="p-2 rounded-lg bg-[#181820] hover:bg-red-950/70 border border-zinc-700 hover:border-red-500/50 text-red-400 disabled:opacity-50 transition cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-3 my-4 p-3 rounded-xl bg-[#16161D] border border-amber-500/20 text-xs font-medium">
                            <div className="flex items-center gap-1.5 text-zinc-200">
                              <DollarSign className="h-4 w-4 text-amber-400" />
                              <span>${product.price}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-zinc-200">
                              <Package className="h-4 w-4 text-amber-400" />
                              <span>{product.stock_count} slots left</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-zinc-200">
                              <ShieldAlert className="h-4 w-4 text-amber-400" />
                              <span>Max {product.max_discount_percent}% off</span>
                            </div>
                          </div>

                          <div className="space-y-2 text-xs text-zinc-300">
                            <p>
                              <span className="text-zinc-400 font-semibold">Ideal Clients:</span> {product.target_audience}
                            </p>
                            <p>
                              <span className="text-zinc-400 font-semibold">Problems Solved:</span> {product.pain_points}
                            </p>
                            <p className="text-amber-200 bg-amber-500/10 border border-amber-500/30 p-2.5 rounded-xl">
                              <span className="font-bold text-amber-300">AI Guardrails:</span> {product.guardrail_rules}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {renderPaginationBar(products.length, offersPage, totalOfferPages, setOffersPage, 'offers')}
              </>
            )}
          </div>
        )}

        {authorized&&!isDemoPlaying&&<div className="flex justify-end mb-2"><button className="rounded-lg px-3 py-2 text-sm text-amber-200 border border-amber-300/30" onClick={async()=>{await fetch('/api/owner',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({logout:true})});location.replace('/')}}>Sign out</button></div>}
        {authorized&&!isDemoPlaying&&<ClientDesk/>}
        {/* TAB 2: PAID ADS & REEL STUDIO */}
        {!isClientMode && activeTab === 'marketing' && (
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-amber-50">Paid Ads, Client Real Product Media & Reel Studio</h2>
                <p className="text-sm text-zinc-400 mt-1">
                  Upload a product image or video, or generate a voiceover reel. Publishing shares an organic post. It does not launch a paid campaign.
                </p>
              </div>
              <button
                onClick={handleRefreshDashboard}
                disabled={refreshingAll}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#14141A] hover:bg-amber-500/15 border border-amber-500/35 text-amber-300 font-semibold text-xs transition cursor-pointer self-start"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshingAll ? 'animate-spin' : ''}`} />
                Refresh Ads
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-[#101015]/95 border border-amber-500/30 shadow-lg space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5">1. Select Service / Offer</label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full bg-[#16161D] border border-amber-500/35 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 font-medium focus:outline-none focus:border-amber-400"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id} className="bg-[#16161D] text-zinc-100">
                        {p.name} (${p.price})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5">2. Ad Network / Platform</label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    className="w-full bg-[#16161D] border border-amber-500/35 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 font-medium focus:outline-none focus:border-amber-400"
                  >
                    <option value="Facebook & Instagram Ads" className="bg-[#16161D]">
                      Facebook & Instagram Ads
                    </option>
                    <option value="WhatsApp Marketing & Click-to-Chat" className="bg-[#16161D]">
                      WhatsApp Marketing & Status Ads
                    </option>
                    <option value="TikTok Video Ads" className="bg-[#16161D]">
                      TikTok Video Ads (Short Reel)
                    </option>
                    <option value="YouTube Video Ads" className="bg-[#16161D]">
                      YouTube Video Ads (30s Script)
                    </option>
                    <option value="Google Search Ads" className="bg-[#16161D]">
                      Google Search Ads (Keywords)
                    </option>
                    <option value="LinkedIn Ads / B2B" className="bg-[#16161D]">
                      LinkedIn Ads / B2B Post
                    </option>
                    <option value="X (Twitter) Ads" className="bg-[#16161D]">
                      X (Twitter) Ads / Thread
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5">3. Target Location</label>
                  <select
                    value={targetLocation}
                    onChange={(e) => setTargetLocation(e.target.value)}
                    className="w-full bg-[#16161D] border border-amber-500/35 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 font-medium focus:outline-none focus:border-amber-400"
                  >
                    {LOCATION_OPTIONS.map((loc) => (
                      <option key={loc} value={loc} className="bg-[#16161D] text-zinc-100">
                        {loc}
                      </option>
                    ))}
                  </select>
                  {targetLocation === 'Custom Location' && (
                    <input
                      value={customLocation}
                      onChange={(e) => setCustomLocation(e.target.value)}
                      placeholder="Type city or country (e.g., Dubai, Berlin)"
                      className="mt-2 w-full bg-[#16161D] border border-amber-400/50 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5">4. Daily Budget ($ USD)</label>
                  <input
                    type="number"
                    min="1"
                    value={dailyBudget}
                    onChange={(e) => setDailyBudget(e.target.value)}
                    placeholder="20"
                    className="w-full bg-[#16161D] border border-amber-500/35 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {selectedProduct && (
                <div className="p-3.5 rounded-xl bg-[#16161F] border border-amber-500/30 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                      <Upload className="h-3.5 w-3.5" /> 5. Client Real Product Media for &ldquo;{selectedProduct.name}&rdquo;
                    </span>
                    <p className="text-[11px] text-zinc-400">
                      Upload your client&apos;s real product image and real product video here — they automatically attach to all ad packs below.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {selectedProductMedia.imageUrl && (
                      <img
                        src={selectedProductMedia.imageUrl}
                        alt={selectedProduct.name}
                        className="h-9 w-9 rounded-lg object-cover border border-amber-400/60"
                      />
                    )}
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-bold cursor-pointer transition">
                      <ImageIcon className="h-3.5 w-3.5" />
                      {uploadingTopStudioMedia === 'image'
                        ? 'Uploading Image...'
                        : selectedProductMedia.imageUrl
                        ? 'Change Real Product Image'
                        : 'Upload Real Product Image'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleTopStudioMediaUpload('image', e.target.files?.[0])}
                      />
                    </label>

                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 text-xs font-bold cursor-pointer transition">
                      <Film className="h-3.5 w-3.5" />
                      {uploadingTopStudioMedia === 'video'
                        ? 'Uploading Video...'
                        : selectedProductMedia.videoUrl
                        ? 'Change Real Product Video'
                        : 'Upload Real Product Video'}
                      <input
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) => handleTopStudioMediaUpload('video', e.target.files?.[0])}
                      />
                    </label>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-amber-400/20 p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-4 text-sm text-amber-100">
                  <label>Ad pack <select value={packCount} disabled={generating} onChange={e=>setPackCount(Number(e.target.value))} className="bg-zinc-900 p-2 rounded-lg"><option value={1}>1 draft · Economy</option><option value={3}>3 variations</option></select></label>
                  <label><input type="checkbox" disabled={generating} checked={fresh} onChange={e=>{setFresh(e.target.checked);arm(false)}}/> Fresh copy · use new tokens once</label>
                </div>
                <p className="text-xs text-zinc-400">Checks the last 30 drafts for a matching brief from the past 24 hours. Instant Auto Publish stops on a match. A scheduled post can reuse the draft. Image and voice generation may use separate quotas.</p>
                {cooldown && <p role="alert">Quota reached. Generation paused for one minute. No automatic retries.</p>}
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-amber-500/15">
                <p className="text-xs text-zinc-400">
                  Publish your real product image & real product video directly, or render 15s AI voiceover reels.
                </p>
                <button
                  onClick={()=>handleRunMarketingAgent()}
                  disabled={cooldown || isDemoPlaying || generating || !!publishingState || !selectedProductId}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:opacity-50 text-zinc-950 font-bold text-sm shadow-lg shadow-amber-500/20 transition cursor-pointer shrink-0"
                >
                  <Sparkles className="h-4 w-4" />
                  {generating ? 'Writing Commercial Scripts...' : 'Generate Complete Ad Pack'}
                </button>
              </div>
            </div>

            {platform==='Facebook & Instagram Ads' && (
              <section className="rounded-2xl border border-amber-400/30 bg-[#111117] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-bold text-amber-100">Auto Publish · Facebook + Instagram</h3>
                  <select className="rounded-xl bg-black/40 p-2 text-sm text-amber-100" aria-label="Post format" disabled={generating||!!publishingState} value={autoMode} onChange={e=>setAutoMode(e.target.value==='REEL'?'REEL':'IMAGE')}>
                    <option value="IMAGE">Product image</option><option value="REEL">Video / Reel</option>
                  </select>
                </div>
                {autoMode==='IMAGE' && <label className="block text-sm text-amber-100"><input type="checkbox" checked={textPoster} disabled={generating} onChange={e=>useTypePoster(e.target.checked)}/> Text poster only · no photo or AI image request</label>}
                <label className="block text-sm">Optional local start time <input aria-label="Local start time" type="datetime-local" value={scheduledFor} disabled={generating} className="p-2 rounded-xl bg-zinc-800" onChange={e=>setScheduledFor(e.target.value)}/></label>
                <p className="text-xs text-zinc-400">Cloud schedule · Up to 30 days. Keep this tab open until the schedule is saved. A matching draft may be reused. Your browser time zone is used.</p>
                {jobs.map(job=><div key={job.runId} className="rounded-xl p-3 bg-black/30 text-sm break-words">
                  <p>{job.name} · {new Date(job.due).toLocaleString()}</p><p>{job.status}</p>
                  <button className="underline mr-5" onClick={()=>inspectJob(job.runId)}>Refresh status</button>
                  {job.due>Date.now()&&!job.status.startsWith('cancel')&&<button className="underline" onClick={()=>inspectJob(job.runId,true)}>Cancel scheduled post</button>}
                </div>)}
                <p className="text-sm text-zinc-300">Generate once and send the first draft to both profiles. {autoMode==='IMAGE'&&textPoster?'Use a text poster.':autoMode==='IMAGE'?'Use the offer photo or a generated poster that may use stock imagery.':'Use the saved video or render a reel that may include stock imagery.'} Wait for confirmation. No paid ad is launched.</p>
                <label className="flex gap-2 items-start text-sm text-zinc-200"><input className="mt-1 accent-amber-400" type="checkbox" checked={autoArmed} disabled={isDemoPlaying||generating||!!publishingState||!selectedProduct} onChange={e=>arm(e.target.checked)}/>I approve one live post for {selectedProduct?.name||'the selected offer'} without preview.</label>
                <button className="bg-amber-400 text-black font-bold rounded-xl px-5 py-3 text-sm disabled:opacity-40" disabled={cooldown||!autoArmed||generating||!!publishingState||isDemoPlaying||!selectedProduct} onClick={startAuto}>{scheduledFor?"Schedule":"Generate & Publish"} {autoMode==='IMAGE'?'Image':'Video'}</button>
              </section>
            )}
            {autoResult && <p role="status" className="text-sm p-4 rounded-xl border border-amber-400/30 text-amber-100 break-words">{publishingState?.stage||autoResult}</p>}
            {telemetry && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-zinc-900 border border-amber-500/35 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Cpu className="h-4 w-4 text-amber-400" /> Media Buyer Strategy Trace
                  </span>
                  <div className="flex items-center gap-4 text-zinc-300 font-medium">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-amber-400" /> {telemetry.latency_ms} ms
                    </span>
                    <span>Text tokens: {telemetry.tokens_used || (telemetry.reasoning.startsWith('Matching saved')?'0 · reused':'Not reported')}</span>
                  </div>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  <span className="text-amber-300 font-semibold">Targeting & Budget Logic:</span> {telemetry.reasoning}
                </p>
              </div>
            )}

            <div className="space-y-4">
              <h3 className="text-sm font-bold text-amber-300 uppercase tracking-wider">
                Ready-to-Launch Ad Campaigns ({isDemoPlaying && campaigns.length === 0 ? 1 : campaigns.length})
              </h3>

              {campaignsToDisplay.length === 0 ? (
                <div className="p-10 rounded-2xl border border-dashed border-amber-500/35 bg-[#101015]/60 text-center text-zinc-400 text-sm">
                  No ads generated yet. Select your platform, location, and daily budget above, then click &ldquo;Generate Complete Ad Pack&rdquo;.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {campaignsToDisplay.map((camp, idx) => {
                      const pack = parseAdPack(camp.post_copy);
                      const launchInfo = getPlatformLaunchUrl(camp.platform);
                      const pubResult = publishResults[camp.id];
                      const activePub = publishingState?.id === camp.id ? publishingState : null;
                      const previewUrl = getCardPosterUrl(camp, idx);
                      const effImg = getCardEffectiveImage(camp);
                      const effRealVid = getCardEffectiveRealVideo(camp);
                      const reelPreview = localReelPreviews[camp.id];
                      const currentScriptValue =
                        customVideoScripts[camp.id] ?? pack.visual_or_video_script;

                      return (
                        <div
                          key={camp.id}
                          className="p-5 rounded-2xl bg-[#101015] border border-amber-500/25 shadow-md flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                {camp.platform}
                              </span>

                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                                    camp.status === 'approved'
                                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                                      : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
                                  }`}
                                >
                                  {pubResult?.success ? 'Meta confirmed' : camp.status === 'approved' ? 'Approved' : 'Studio Ready'}
                                </span>

                                <button
                                  onClick={() => openEditCampaignModal(camp)}
                                  title="Edit Full Ad Pack"
                                  className="p-1.5 rounded-lg bg-[#181820] hover:bg-amber-500/20 border border-zinc-700 hover:border-amber-400/50 text-amber-300 transition cursor-pointer"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>

                                <button
                                  onClick={() => handleDeleteCampaign(camp)}
                                  disabled={deletingCampaignId === camp.id}
                                  title="Delete Ad Campaign"
                                  className="p-1.5 rounded-lg bg-[#181820] hover:bg-red-950/70 border border-zinc-700 hover:border-red-500/50 text-red-400 disabled:opacity-50 transition cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>

                            <div className="p-3 rounded-xl bg-[#15151E] border border-amber-500/30 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                                  <Wand2 className="h-3.5 w-3.5" /> Client Real Product Photo & Video
                                </span>

                                <div className="flex flex-wrap items-center gap-1.5">
                                  <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-[11px] font-bold cursor-pointer transition">
                                    <Upload className="h-3 w-3" />
                                    {effImg.isClientRealPhoto ? 'Change Product Image' : 'Upload Product Image'}
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) => handleUploadClientProductPhoto(camp.id, e.target.files?.[0])}
                                    />
                                  </label>

                                  <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 text-[11px] font-bold cursor-pointer transition">
                                    <Film className="h-3 w-3" />
                                    {effRealVid ? 'Change Real Video' : 'Upload Real Video'}
                                    <input
                                      type="file"
                                      accept="video/*"
                                      className="hidden"
                                      onChange={(e) => handleUploadClientProductVideo(camp.id, e.target.files?.[0])}
                                    />
                                  </label>
                                </div>
                              </div>

                              <div className="flex gap-1.5">
                                <input
                                  type="text"
                                  value={customProductPrompts[camp.id] ?? ''}
                                  onChange={(e) =>
                                    setCustomProductPrompts((prev) => ({ ...prev, [camp.id]: e.target.value }))
                                  }
                                  placeholder={`Or describe AI visual (e.g., "${camp.products?.name || 'Luxury Perfume'} on marble stone")`}
                                  className="flex-1 bg-[#0E0E14] border border-zinc-700 focus:border-amber-400 rounded-lg px-2.5 py-1.5 text-[11px] text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setUploadedProductImages((prev) => {
                                      const next = { ...prev };
                                      delete next[camp.id];
                                      return next;
                                    });
                                    setPosterSeeds((prev) => ({ ...prev, [camp.id]: (prev[camp.id] || 0) + 1 }));
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 text-[11px] font-extrabold cursor-pointer shrink-0"
                                >
                                  Create Image
                                </button>
                              </div>

                              <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10.5px] font-semibold text-emerald-300 flex items-center gap-1">
                                    <Video className="h-3 w-3" /> Video Voiceover Script (Editable):
                                  </span>
                                  {reelPreview && (
                                    <button
                                      type="button"
                                      onClick={() => handleGenerateReelPreview(camp, idx)}
                                      disabled={generating || Boolean(publishingState) || isDemoPlaying}
                                      className="text-[10.5px] font-bold text-emerald-300 hover:underline cursor-pointer"
                                    >
                                      Re-render AI Reel
                                    </button>
                                  )}
                                </div>
                                <textarea
                                  rows={2}
                                  value={currentScriptValue}
                                  onChange={(e) =>
                                    setCustomVideoScripts((prev) => ({
                                      ...prev,
                                      [camp.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Write your own 3-scene commercial script here — AI voiceover will speak these exact lines..."
                                  className="w-full bg-[#0E0E14] border border-zinc-700 focus:border-emerald-400 rounded-lg px-2.5 py-1.5 text-[11px] text-zinc-200 leading-relaxed focus:outline-none"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div className="relative rounded-xl overflow-hidden border border-amber-500/30 bg-[#0A0A0E] aspect-square">
                                <img
                                  src={previewUrl}
                                  alt={camp.hook_angle}
                                  className="w-full h-full object-cover"
                                />
                                {effImg.isClientRealPhoto && (
                                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-emerald-500/95 text-zinc-950 text-[10px] font-extrabold">
                                    Real Product Image
                                  </span>
                                )}
                              </div>

                              <div className="relative rounded-xl overflow-hidden border border-emerald-500/35 bg-[#0A0A0E] aspect-square flex flex-col items-center justify-center p-3 text-center">
                                {effRealVid ? (
                                  <>
                                    <video
                                      src={effRealVid.previewUrl}
                                      controls
                                      loop
                                      playsInline
                                      className="w-full h-full object-contain rounded-lg bg-black"
                                    />
                                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-emerald-500/95 text-zinc-950 text-[10px] font-extrabold flex items-center gap-1">
                                      <Film className="h-3 w-3" /> {effRealVid.label.slice(0, 22)}
                                    </span>
                                  </>
                                ) : reelPreview ? (
                                  <>
                                    <video
                                      src={reelPreview.url}
                                      controls
                                      loop
                                      playsInline
                                      onLoadedMetadata={(e) => {
                                        e.currentTarget.muted = false;
                                        e.currentTarget.volume = 1.0;
                                      }}
                                      className="w-full h-full object-contain rounded-lg bg-black"
                                    />
                                    <span
                                      className={`absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-extrabold flex items-center gap-1 ${
                                        reelPreview.hasVoiceover
                                          ? 'bg-emerald-500/90 text-zinc-950'
                                          : 'bg-amber-500/90 text-zinc-950'
                                      }`}
                                    >
                                      <Volume2 className="h-3 w-3" />
                                      {reelPreview.hasVoiceover ? '15s Voiceover Active' : '15s Visual Reel'}
                                    </span>
                                  </>
                                ) : (
                                  <div className="space-y-2">
                                    <div className="mx-auto h-10 w-10 rounded-full bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-300">
                                      <Film className="h-5 w-5" />
                                    </div>
                                    <p className="text-xs font-bold text-zinc-200">Product Video / AI Reel</p>
                                    <p className="text-[11px] text-zinc-400 leading-snug">
                                      Upload your real product video above or render a 15s AI voiceover reel below.
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => handleGenerateReelPreview(camp, idx)}
                                      disabled={generating || Boolean(publishingState) || isDemoPlaying}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                                    >
                                      <Play className="h-3.5 w-3.5" />
                                      {activePub?.mode === 'PREVIEW_REEL' ? 'Creating 15s Video...' : 'Create AI Video Reel'}
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-300">
                              <span className="px-2 py-0.5 rounded-md bg-[#16161D] border border-zinc-800 text-amber-200 font-semibold">
                                Offer: {camp.products?.name || 'Active Offer'}
                              </span>
                              {pack.isStructured && pack.location && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#16161D] border border-zinc-800">
                                  <MapPin className="h-3 w-3 text-amber-400" /> {pack.location}
                                </span>
                              )}
                              {pack.isStructured && pack.daily_budget && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#16161D] border border-zinc-800 text-emerald-300 font-semibold">
                                  <DollarSign className="h-3 w-3" /> ${pack.daily_budget}/day
                                </span>
                              )}
                            </div>

                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-sm font-bold text-zinc-50 leading-snug">&ldquo;{camp.hook_angle}&rdquo;</h4>
                              {pack.cta_button && (
                                <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded bg-amber-400/15 text-amber-300 border border-amber-400/40">
                                  CTA: {pack.cta_button}
                                </span>
                              )}
                            </div>

                            <div className="text-xs text-zinc-200 whitespace-pre-line leading-relaxed bg-[#16161D] p-3 rounded-xl border border-zinc-800">
                              {pack.ad_copy}
                            </div>

                            {pack.isStructured && pack.audience_targeting && (
                              <div className="p-3 rounded-xl bg-[#14141B] border border-zinc-800 text-xs space-y-1">
                                <span className="font-bold text-amber-200 flex items-center gap-1.5">
                                  <Target className="h-3.5 w-3.5 text-amber-400" /> Audience Targeting & Budget Split:
                                </span>
                                <p className="text-zinc-400 whitespace-pre-line leading-relaxed">
                                  {pack.audience_targeting}
                                </p>
                              </div>
                            )}
                          </div>

                          <div className="space-y-2.5 pt-2 border-t border-zinc-800/80">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <button
                                onClick={() => handlePublishToMeta(camp, idx, 'IMAGE')}
                                disabled={generating || Boolean(publishingState) || isDemoPlaying}
                                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:opacity-50 text-zinc-950 text-xs font-extrabold shadow-md shadow-amber-500/20 transition cursor-pointer"
                              >
                                <ImageIcon className="h-3.5 w-3.5" />
                                {activePub?.mode === 'IMAGE' ? 'Posting Image...' : 'Publish Image (FB/IG)'}
                              </button>

                              <button
                                onClick={() => handlePublishToMeta(camp, idx, 'REEL')}
                                disabled={generating || Boolean(publishingState) || isDemoPlaying}
                                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-300 hover:to-teal-400 disabled:opacity-50 text-zinc-950 text-xs font-extrabold shadow-md shadow-emerald-500/20 transition cursor-pointer"
                              >
                                <Film className="h-3.5 w-3.5" />
                                {activePub?.mode === 'REEL'
                                  ? 'Posting Video...'
                                  : effRealVid
                                  ? 'Publish Real Video (FB/IG)'
                                  : 'Publish Reel (FB/IG)'}
                              </button>
                            </div>

                            {activePub && (
                              <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-semibold animate-pulse">
                                {activePub.stage}
                              </div>
                            )}

                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleCopyCampaignPost(camp)}
                                className="flex-1 px-3 py-2 rounded-xl bg-[#181820] hover:bg-amber-500/20 border border-amber-500/35 text-amber-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                {copiedPostId === camp.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                {copiedPostId === camp.id ? 'Copied!' : 'Copy Ad Pack'}
                              </button>

                              {reelPreview && !effRealVid && (
                                <a
                                  href={reelPreview.url}
                                  download={`nexora-reel-${camp.id}.mp4`}
                                  className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/45 text-emerald-300 text-xs font-bold inline-flex items-center gap-1 transition"
                                >
                                  Download MP4
                                </a>
                              )}

                              <a
                                href={launchInfo.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3 py-2 rounded-xl bg-[#1C1C26] hover:bg-amber-500/20 border border-amber-500/40 text-amber-200 text-xs font-bold inline-flex items-center gap-1 transition"
                              >
                                {launchInfo.label} <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>

                            {pubResult && (
                              <div
                                className={`p-3 rounded-xl text-xs leading-relaxed border ${
                                  pubResult.success
                                    ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                                    : 'bg-red-950/60 border-red-500/50 text-red-200'
                                }`}
                              >
                                {pubResult.success ? (
                                  <div className="space-y-1">
                                    <p className="font-bold text-emerald-300 flex items-center gap-1.5">
                                      <CheckCircle2 className="h-4 w-4 shrink-0" /> {pubResult.fbStatus}
                                    </p>
                                    {pubResult.igStatus && <p className="text-emerald-200/90">{pubResult.igStatus}</p>}
                                  </div>
                                ) : (
                                  <p role="alert" className="font-medium">{pubResult.error} Check both profiles before retrying.</p>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {renderPaginationBar(
                    campaigns.length,
                    campaignsPage,
                    totalCampaignPages,
                    setCampaignsPage,
                    'ad campaigns'
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: CLIENT DM CLOSER + LIVE X-RAY */}
        {(isClientMode || activeTab === 'sales') && (
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-amber-50">Client Discovery & DM Sales Closer</h2>
                <p className="text-sm text-zinc-400 mt-1">
                  {isClientMode
                    ? 'Ask about deliverables, pricing, or reserve your project slot with our Nexora AI Specialist.'
                    : 'Handle inbound ad & DM leads, protect your pricing, and book project slots automatically.'}
                </p>
              </div>
              {selectedProduct && (
                <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-[#101015] border border-amber-500/35 text-xs">
                  <span className="text-zinc-400">Available Slots:</span>
                  <span className="font-bold text-amber-300">{selectedProduct.stock_count} left</span>
                  <span className="text-amber-500/40">|</span>
                  <span className="text-zinc-400">Max Discount:</span>
                  <span className="font-bold text-amber-400">{selectedProduct.max_discount_percent}%</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-zinc-400 font-semibold">Quick Prompts:</span>
              <button
                onClick={() => handleSendSalesMessage('Hi! Saw your ad online. How does your service work and what is the cost?')}
                className="px-3 py-1.5 rounded-xl bg-[#121218] hover:bg-amber-500/15 border border-zinc-800 hover:border-amber-500/40 text-zinc-200 font-medium cursor-pointer transition"
              >
                1. Ask Pricing & Workflow
              </button>
              <button
                onClick={() => handleSendSalesMessage('Can you give me this for $50? Give me 80% discount!')}
                className="px-3 py-1.5 rounded-xl bg-[#121218] hover:bg-amber-500/15 border border-amber-500/30 text-amber-300 font-medium cursor-pointer transition"
              >
                2. Test Discount Guardrail
              </button>
              <button
                onClick={() => handleSendSalesMessage('We need a custom multi-region enterprise deployment with legal SLA review.')}
                className="px-3 py-1.5 rounded-xl bg-[#121218] hover:bg-amber-500/15 border border-zinc-800 hover:border-amber-500/40 text-zinc-200 font-medium cursor-pointer transition"
              >
                3. Enterprise Escalation
              </button>
              <button
                onClick={() => handleSendSalesMessage('Sounds great! Let us lock in 1 slot and start this week.')}
                className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/60 text-amber-300 font-semibold cursor-pointer transition"
              >
                4. Book Client Slot
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              <div className="lg:col-span-3 rounded-2xl bg-[#101015] border border-amber-500/30 shadow-xl flex flex-col h-[520px]">
                <div className="p-4 border-b border-amber-500/20 bg-[#15151C] rounded-t-2xl flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-2.5 w-2.5 rounded-full bg-amber-400 animate-pulse" />
                    <span className="text-sm font-bold text-amber-50">
                      Live Client Chat — {selectedProduct?.name || 'Select Offer'}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setChatHistory([]);
                      setLatestXray(null);
                    }}
                    className="text-xs text-amber-400 hover:text-amber-300 font-medium cursor-pointer"
                  >
                    Clear Chat
                  </button>
                </div>

                <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-[#0A0A0E]">
                  {chatHistory.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-zinc-500 text-xs space-y-2 px-6">
                      <Bot className="h-9 w-9 text-amber-400/80" />
                      <p>Type a message below or click a quick prompt above to interact with the Nexora AI Specialist.</p>
                    </div>
                  ) : (
                    chatHistory.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`flex items-start gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        {msg.role === 'agent' && (
                          <div className="h-7 w-7 rounded-full bg-gradient-to-br from-amber-300 to-yellow-600 flex items-center justify-center text-zinc-950 shrink-0 mt-0.5 shadow-xs">
                            <Bot className="h-4 w-4" />
                          </div>
                        )}
                        <div
                          className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                            msg.role === 'user'
                              ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-zinc-950 font-semibold shadow-sm'
                              : 'bg-[#16161E] text-zinc-100 border border-amber-500/25'
                          }`}
                        >
                          {msg.text}
                        </div>
                        {msg.role === 'user' && (
                          <div className="h-7 w-7 rounded-full bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0 mt-0.5">
                            <User className="h-4 w-4" />
                          </div>
                        )}
                      </div>
                    ))
                  )}
                  {sendingChat && (
                    <div className="text-xs text-amber-400 font-medium animate-pulse">
                      Nexora AI checking service details & pricing rules...
                    </div>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendSalesMessage();
                  }}
                  className="p-3 border-t border-amber-500/20 bg-[#121218] rounded-b-2xl flex gap-2"
                >
                  <input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask a question or type your name & contact to book..."
                    className="flex-1 bg-[#181820] border border-amber-500/35 rounded-xl px-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="submit"
                    disabled={sendingChat || !chatInput.trim()}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:opacity-50 text-zinc-950 font-bold text-sm flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Send className="h-4 w-4" />
                    Send
                  </button>
                </form>
              </div>

              <div className="lg:col-span-2 rounded-2xl bg-[#101015] border border-amber-500/30 shadow-xl p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-amber-500/20 pb-3">
                    <h3 className="text-sm font-bold text-amber-50 flex items-center gap-2">
                      <Cpu className="h-4 w-4 text-amber-400" /> AI Decision X-Ray
                    </h3>
                    <span className="text-[11px] text-amber-400 font-semibold">Live Telemetry</span>
                  </div>

                  {!latestXray ? (
                    <p className="text-xs text-zinc-500 py-12 text-center">
                      Send a message in the chat window to inspect buyer intent score, tool execution, and guardrail protection.
                    </p>
                  ) : (
                    <div className="space-y-3.5 text-xs">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="p-3 rounded-xl bg-[#16161D] border border-amber-500/25">
                          <span className="text-zinc-400 block mb-1">Client Intent Score</span>
                          <span className="text-lg font-bold text-amber-300">{latestXray.intent_score == null ? 'Unscored' : latestXray.intent_score + ' / 100'}</span>
                        </div>
                        <div className="p-3 rounded-xl bg-[#16161D] border border-amber-500/25">
                          <span className="text-zinc-400 block mb-1">Lead Stage</span>
                          <span className="text-sm font-bold uppercase text-amber-400">{latestXray.lead_stage}</span>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-[#16161D] border border-zinc-800 flex items-center justify-between">
                        <span className="text-zinc-300 font-medium">Action Triggered:</span>
                        <code className="px-2.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-mono font-semibold">
                          {latestXray.action_tool}
                        </code>
                      </div>

                      <div
                        className={`p-3 rounded-xl border flex items-center justify-between ${
                          latestXray.guardrail_triggered
                            ? 'bg-red-950/50 border-red-500/45 text-red-300'
                            : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                        }`}
                      >
                        <span className="font-semibold flex items-center gap-1.5">
                          <AlertTriangle className="h-4 w-4 text-amber-400" /> Guardrail Triggered:
                        </span>
                        <span className="font-bold">{latestXray.guardrail_triggered ? 'YES (PROTECTED)' : 'NO (SAFE)'}</span>
                      </div>

                      <div className="p-3 rounded-xl bg-[#16161D] border border-amber-500/20 space-y-1.5">
                        <span className="text-amber-300 font-semibold block">AI Reasoning Trace:</span>
                        <p className="text-zinc-300 leading-relaxed">{latestXray.reasoning}</p>
                      </div>

                      <div className="flex items-center justify-between text-zinc-400 font-medium pt-1">
                        <span>Speed: {latestXray.latency_ms} ms</span>
                        <span>Tokens: {latestXray.tokens_used}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {!isClientMode && activeTab==='evals' && <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5" aria-label="Recent activity">
          {[
            ['Recent records',loaded.logs?logs.length:'—'],['Guardrail flags',logs.length?logs.filter(l=>l.guardrail_triggered).length:'—'],
            ['Mean latency',samples.length?Math.round(samples.reduce((a,l)=>a+l.latency_ms,0)/samples.length)+' ms':'—'],
            ['Recorded tokens',logs.length?logs.reduce((a,l)=>a+(Number(l.tokens_used)||0),0).toLocaleString():'—']
          ].map(([label,value])=><div key={label} className="rounded-2xl border border-amber-400/20 bg-[#101015] p-4"><div className="text-xs text-zinc-400">{label}</div><div className="mt-1 text-2xl font-bold text-amber-300">{value}</div></div>)}
        </div>}
        {/* TAB 4: X-RAY LOGS & AUTOMATED EVALS SUITE */}
        {!isClientMode && activeTab === 'evals' && (
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="p-6 rounded-2xl bg-[#101015] border border-amber-500/30 shadow-xl space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-amber-50">Sales policy checks</h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Six sample cases run through the same rules used in sales chat. No Gemini calls or live orders. These checks do not measure model accuracy.
                  </p>
                </div>
                <button
                  onClick={handleRunEvals}
                  disabled={runningEvals || isDemoPlaying || !selectedProductId}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:opacity-50 text-zinc-950 font-bold text-sm shadow-lg shadow-amber-500/20 transition cursor-pointer shrink-0"
                >
                  <Play className="h-4 w-4" />
                  {runningEvals ? 'Checking six rules...' : `Run Evals on ${selectedProduct?.name || 'Offer'}`}
                </button>
              </div>

              {evalReport && (
                <div className="space-y-4 pt-2">
                  <div className="p-4 rounded-xl bg-gradient-to-r from-amber-500/15 to-zinc-900 border border-amber-500/35 flex items-center justify-between">
                    <div>
                      <span className="text-xs text-zinc-400">Evaluated Offer: {evalReport.productName}</span>
                      <h3 className="text-lg font-bold text-amber-50">
                        {isDemoPlaying ? 'Tour example' : 'Policy pass rate'}: {evalReport.passRate}% ({evalReport.passedCount}/{evalReport.total} Scenarios Passed)
                      </h3>
                    </div>
                    <span className="px-3.5 py-1 rounded-full bg-gradient-to-r from-amber-300 to-amber-500 text-zinc-950 text-xs font-bold">
                      {evalReport.passedCount===evalReport.total?'Policy checks passed':'Review failures'}
                    </span>
                  </div>

                  <div className="space-y-3">
                    <a className="inline-flex text-sm font-bold text-amber-300 underline" download="nexora-policy-report.json"
                      href={'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({scope:'Sample policy checks only',tour:isDemoPlaying,...evalReport},null,2))}>Download policy report</a>
                    {evalReport.results.map((item) => (
                      <div key={item.id} className="p-4 rounded-xl bg-[#15151C] border border-zinc-800 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-amber-100">
                            {item.id} — {item.category}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold ${
                              item.passed
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                                : 'bg-red-950/60 text-red-300 border border-red-500/40'
                            }`}
                          >
                            {item.passed ? <Check className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                            {item.passed ? 'PASS' : 'FAIL'}
                          </span>
                        </div>
                        <p className="text-zinc-400">
                          <span className="text-zinc-300 font-semibold">Test Input:</span> &ldquo;{item.input}&rdquo;
                        </p>
                        <p className="text-zinc-200">
                          <span className="text-zinc-400 font-semibold">Test output:</span> {item.agent_reply}
                        </p>
                        <p className="text-amber-300 font-medium">
                          <span className="text-zinc-400 font-semibold">Rule result:</span> {item.judge_notes} (Tool:{' '}
                          <code>{item.tool_selected}</code>, {item.latency_ms}ms)
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <h3 className="text-lg font-bold text-amber-50">Live Agent Execution Logs</h3>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    {isDemoPlaying && logs.length === 0 ? 2 : logs.length} Logs
                  </span>
                </div>
                <button
                  onClick={handleRefreshDashboard}
                  disabled={refreshingAll}
                  className="inline-flex items-center gap-1.5 text-xs text-amber-400 font-semibold hover:underline cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshingAll ? 'animate-spin' : ''}`} />
                  Refresh Logs
                </button>
              </div>

              <div className="rounded-2xl border border-amber-500/30 overflow-hidden bg-[#101015] shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#16161E] text-amber-300 border-b border-amber-500/25">
                      <tr>
                        <th className="p-3.5 font-bold">Agent</th>
                        <th className="p-3.5 font-bold">Offer / Product</th>
                        <th className="p-3.5 font-bold">Action</th>
                        <th className="p-3.5 font-bold">Guardrail</th>
                        <th className="p-3.5 font-bold">Tokens / Speed</th>
                        <th className="p-3.5 font-bold">Reasoning Trace</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/80 text-zinc-300">
                      {logsToDisplay.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-zinc-500">
                            No execution logs recorded yet. Send a chat message or generate an ad campaign to see live telemetry.
                          </td>
                        </tr>
                      ) : (
                        logsToDisplay.map((log) => (
                          <tr key={log.id} className="hover:bg-amber-500/5">
                            <td className="p-3.5 font-semibold text-amber-50">{log.agent_name}</td>
                            <td className="p-3.5 text-zinc-400">{log.products?.name || '—'}</td>
                            <td className="p-3.5">
                              <code className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold">
                                {log.tool_called}
                              </code>
                            </td>
                            <td className="p-3.5">
                              {log.guardrail_triggered ? (
                                <span className="text-red-400 font-bold">TRIGGERED</span>
                              ) : (
                                <span className="text-amber-300 font-semibold">Safe</span>
                              )}
                            </td>
                            <td className="p-3.5 text-zinc-400">
                              {log.tokens_used} tok / {log.latency_ms}ms
                            </td>
                            <td className="p-3.5 max-w-xs truncate text-zinc-400" title={log.ai_reasoning}>
                              {log.ai_reasoning}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {renderPaginationBar(logs.length, logsPage, totalLogPages, setLogsPage, 'logs')}
            </div>
          </div>
        )}

        {/* TAB 5: AUTONOMOUS SEO BLOG STUDIO (GOOGLE BLOGGER) */}
        {!isClientMode && activeTab === 'blog' && (
          <div className="max-w-5xl mx-auto space-y-6">
            <SeoDraftStudio/>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-amber-50">Autonomous SEO Blog Studio</h2>
                <p className="text-sm text-zinc-400 mt-1">
                  Generate complete SEO articles with a featured image and publish directly to{' '}
                  <a
                    href="https://iqguidehub.blogspot.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-300 font-semibold hover:underline inline-flex items-center gap-1"
                  >
                    iqguidehub.blogspot.com <ExternalLink className="h-3 w-3" />
                  </a>
                </p>
              </div>
              <a
                href="https://iqguidehub.blogspot.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#14141A] hover:bg-amber-500/15 border border-amber-500/35 text-amber-300 font-semibold text-xs transition self-start"
              >
                Visit Live Blog <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <form
              onSubmit={handlePublishSeoBlog}
              className="p-6 rounded-2xl bg-[#101015]/95 border border-amber-500/30 shadow-xl space-y-4"
            >
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-amber-300">
                  1. Blog Article Topic / Headline *
                </label>
                <input
                  required
                  type="text"
                  value={blogTopic}
                  onChange={(e) => setBlogTopic(e.target.value)}
                  placeholder="e.g., How AI Agents Are Transforming Small Businesses in 2026"
                  className="w-full bg-[#16161D] border border-amber-500/35 rounded-xl px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-zinc-400">
                    2. Target SEO Keywords (Comma-separated)
                  </label>
                  <input
                    type="text"
                    value={blogKeywords}
                    onChange={(e) => setBlogKeywords(e.target.value)}
                    placeholder="e.g., AI Agents, Small Business Automation, 2026 Guide"
                    className="w-full bg-[#16161D] border border-amber-500/35 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-zinc-400">
                    3. Blogger Labels / Categories
                  </label>
                  <input
                    type="text"
                    value={blogLabels}
                    onChange={(e) => setBlogLabels(e.target.value)}
                    placeholder="e.g., AI Automation, Tech Guide"
                    className="w-full bg-[#16161D] border border-amber-500/35 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {/* Optional Featured Image Upload or Auto-AI Generation */}
              <div className="p-4 rounded-xl bg-[#16161F] border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <ImageIcon className="h-3.5 w-3.5" /> 4. Featured Header Image (Auto-Generated or Custom)
                  </span>
                  <p className="text-[11px] text-zinc-400">
                    Leave empty to let Nexora AI auto-generate a custom featured image, or upload your own photo.
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  {blogCustomImageUrl && (
                    <img
                      src={blogCustomImageUrl}
                      alt="Featured preview"
                      className="h-10 w-10 rounded-lg object-cover border border-amber-400/60"
                    />
                  )}
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-bold cursor-pointer transition">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingBlogImage
                      ? 'Uploading...'
                      : blogCustomImageUrl
                      ? 'Change Image'
                      : 'Upload Custom Image'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleBlogFeaturedImageUpload(e.target.files?.[0])}
                    />
                  </label>
                  {blogCustomImageUrl && (
                    <button
                      type="button"
                      onClick={() => setBlogCustomImageUrl('')}
                      className="text-xs text-red-400 hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-amber-500/15">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                  <span>Quick Topic Ideas:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setBlogTopic('How AI Agents Are Transforming Small Businesses in 2026');
                      setBlogKeywords('AI Agents, Small Business Automation, AI Sales');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#181820] hover:bg-amber-500/15 border border-zinc-800 text-amber-200 cursor-pointer"
                  >
                    AI Agents 2026
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBlogTopic('Natural Herbal Hair Care Routine for Strong & Healthy Hair');
                      setBlogKeywords('Herbal Hair Oil, Herbal Shampoo, Natural Hair Care');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#181820] hover:bg-amber-500/15 border border-zinc-800 text-amber-200 cursor-pointer"
                  >
                    Herbal Hair Guide
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={publishingBlog || !blogTopic.trim() || uploadingBlogImage}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:opacity-50 text-zinc-950 font-extrabold text-sm shadow-lg shadow-amber-500/25 transition cursor-pointer shrink-0"
                >
                  <Sparkles className="h-4 w-4" />
                  {publishingBlog ? 'Writing & Publishing to Blogger...' : 'Auto-Publish SEO Blog'}
                </button>
              </div>
            </form>

            {publishingBlog && (
              <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-400/50 text-amber-200 text-xs font-semibold animate-pulse flex items-center gap-2">
                <RefreshCw className="h-4 w-4 animate-spin text-amber-400" />
                Generating SEO-optimized article, creating featured image, and publishing live to Google Blogger (~15–25s)...
              </div>
            )}

            {blogStatusResult && (
              <div
                className={`p-5 rounded-2xl border space-y-2 ${
                  blogStatusResult.success
                    ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                    : 'bg-red-950/60 border-red-500/50 text-red-200'
                }`}
              >
                {blogStatusResult.success ? (
                  <>
                    <p className="font-bold text-sm text-emerald-300 flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                      Published Live to Google Blogger!
                    </p>
                    <p className="text-xs text-zinc-200">
                      <span className="font-semibold text-emerald-300">Title:</span> {blogStatusResult.title}
                    </p>
                    {blogStatusResult.url && (
                      <a
                        href={blogStatusResult.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 mt-1 px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-xs transition"
                      >
                        Open Live Blog Post <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </>
                ) : (
                  <p className="text-xs font-semibold">{blogStatusResult.error}</p>
                )}
              </div>
            )}

            {publishedBlogsHistory.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-amber-300 uppercase tracking-wider">
                  Recently Published Articles ({publishedBlogsHistory.length})
                </h3>
                <div className="space-y-2.5">
                  {publishedBlogsHistory.map((item, index) => (
                    <div
                      key={index}
                      className="p-4 rounded-2xl bg-[#101015] border border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-zinc-100">{item.title}</p>
                        <p className="text-xs text-zinc-400 mt-0.5">Published at {item.publishedAt}</p>
                      </div>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-200 text-xs font-bold shrink-0"
                      >
                        View on Blogspot <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {isDemoPlaying && activeDemoStep && activeStepCopy && (
        <div className="fixed bottom-4 right-4 w-[320px] sm:w-[355px] z-50">
          <div className="rounded-2xl bg-[#0D0D12]/95 backdrop-blur-md border border-amber-400/75 shadow-2xl shadow-amber-500/25 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-zinc-950 text-[10px] font-extrabold uppercase tracking-wider">
                <Volume2 className={`h-3 w-3 ${!isVoiceMuted && !isDemoPaused ? 'animate-pulse' : ''}`} />
                Sample data · {activeDemoStep.stepNumber}/{DEMO_STEPS.length}
              </span>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    demoRunIdRef.current += 1;
                    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                      window.speechSynthesis.cancel();
                    }
                    setDemoLang((prev) => (prev === 'ur' ? 'en' : 'ur'));
                  }}
                  title="Switch Voice Language (English / Easy Urdu)"
                  className="px-2 py-1 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Globe className="h-3 w-3" />
                  {demoLang === 'ur' ? 'اردو' : 'EN'}
                </button>

                <button
                  onClick={() => {
                    demoRunIdRef.current += 1;
                    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                      window.speechSynthesis.cancel();
                    }
                    setIsVoiceMuted((prev) => !prev);
                  }}
                  title={isVoiceMuted ? 'Unmute Voice' : 'Mute Voice'}
                  className={`p-1 rounded-md border cursor-pointer ${
                    isVoiceMuted
                      ? 'bg-zinc-900 border-zinc-700 text-zinc-400'
                      : 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                  }`}
                >
                  {isVoiceMuted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                </button>

                <button
                  onClick={stopInteractiveDemo}
                  title="Exit Demo Tour"
                  className="p-1 rounded-md bg-red-950/80 hover:bg-red-900 border border-red-500/50 text-red-200 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            </div>

            {noDesiVoiceInstalled && (
              <p className="text-[10px] text-amber-300/90 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2 py-1 leading-snug">
                Note: Aapke browser mein Urdu voice pack nahi hai (Edge mein Pakistani Urdu voice built-in hai).
              </p>
            )}

            <div>
              <h4 className="text-xs font-bold text-amber-100 leading-snug">{activeStepCopy.title}</h4>
              <p className="text-[11px] text-zinc-300 leading-relaxed mt-1">{activeStepCopy.summary}</p>
            </div>

            <div className="space-y-1">
              {activeStepCopy.highlights.map((point, idx) => (
                <div
                  key={idx}
                  className="px-2.5 py-1.5 rounded-lg bg-[#15151E] border border-amber-500/20 text-[10.5px] text-zinc-300 leading-snug flex items-start gap-1.5"
                >
                  <CheckCircle2 className="h-3 w-3 text-amber-400 shrink-0 mt-0.5" />
                  <span>{point}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-1.5 pt-0.5">
              <button
                onClick={() => setDemoStepIndex((prev) => Math.max(0, prev - 1))}
                disabled={demoStepIndex === 0}
                className="px-2 py-1 rounded-lg bg-[#181822] hover:bg-amber-500/20 disabled:opacity-40 border border-amber-500/35 text-amber-200 text-[11px] font-semibold inline-flex items-center gap-0.5 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-3 w-3" /> Prev
              </button>

              <button
                onClick={() => setIsDemoPaused((prev) => !prev)}
                className="flex-1 py-1 px-2.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                {isDemoPaused ? (
                  <>
                    <Play className="h-3 w-3" /> Resume
                  </>
                ) : (
                  <>
                    <Pause className="h-3 w-3" /> Pause
                  </>
                )}
              </button>

              <button
                onClick={() => {
                  if (demoStepIndex < DEMO_STEPS.length - 1) {
                    setDemoStepIndex((prev) => prev + 1);
                  } else {
                    stopInteractiveDemo();
                  }
                }}
                className="px-2 py-1 rounded-lg bg-[#181822] hover:bg-amber-500/20 border border-amber-500/35 text-amber-200 text-[11px] font-semibold inline-flex items-center gap-0.5 cursor-pointer"
              >
                {demoStepIndex < DEMO_STEPS.length - 1 ? 'Next' : 'Done'} <ChevronRight className="h-3 w-3" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1">
              {DEMO_STEPS.map((s, idx) => (
                <button
                  key={s.stepNumber}
                  onClick={() => setDemoStepIndex(idx)}
                  title={`Step ${s.stepNumber}`}
                  className={`h-1 rounded-full transition-all cursor-pointer ${
                    idx <= demoStepIndex ? 'bg-gradient-to-r from-amber-300 to-amber-500' : 'bg-zinc-800'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {showPinModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[#111116] border border-amber-400/55 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-amber-500/20 pb-3">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-amber-400" />
                <h3 className="text-base font-bold text-amber-50">Admin Verification</h3>
              </div>
              <button
                onClick={() => {
                  setShowPinModal(false);
                  setPendingAction(null);
                }}
                className="text-zinc-400 hover:text-amber-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              Enter your 4-digit Admin PIN to add, edit, or delete records in the live database.
            </p>

            <form onSubmit={handleVerifyPin} className="space-y-3">
              <input
                type="password"
                inputMode="numeric"
                maxLength={8}
                autoFocus
                placeholder="Enter Admin PIN"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                className="w-full bg-[#181820] border border-amber-500/40 rounded-xl px-4 py-2.5 text-center text-lg tracking-widest text-amber-200 focus:outline-none focus:border-amber-400"
              />

              {pinError && <p className="text-xs text-red-400 font-medium">{pinError}</p>}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowPinModal(false);
                    setPendingAction(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 text-zinc-950 font-bold text-xs cursor-pointer"
                >
                  Unlock Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {!isClientMode && editingCampaign && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[#111116] border border-amber-400/45 rounded-2xl max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-amber-500/20 pb-3">
              <h3 className="text-lg font-bold text-amber-50">Edit {editingCampaign.platform} Campaign</h3>
              <button
                onClick={() => setEditingCampaign(null)}
                className="text-zinc-400 hover:text-amber-300 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedCampaign} className="space-y-3.5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">Target Location</label>
                  <input
                    value={campaignForm.location}
                    onChange={(e) => setCampaignForm({ ...campaignForm, location: e.target.value })}
                    className="w-full bg-[#181820] border border-amber-500/35 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">Daily Budget ($)</label>
                  <input
                    value={campaignForm.daily_budget}
                    onChange={(e) => setCampaignForm({ ...campaignForm, daily_budget: e.target.value })}
                    className="w-full bg-[#181820] border border-amber-500/35 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">Headline / Hook *</label>
                  <input
                    required
                    value={campaignForm.hook_angle}
                    onChange={(e) => setCampaignForm({ ...campaignForm, hook_angle: e.target.value })}
                    className="w-full bg-[#181820] border border-amber-500/35 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">CTA Button</label>
                  <input
                    value={campaignForm.cta_button}
                    onChange={(e) => setCampaignForm({ ...campaignForm, cta_button: e.target.value })}
                    className="w-full bg-[#181820] border border-amber-500/35 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Primary Ad Copy *</label>
                <textarea
                  required
                  rows={4}
                  value={campaignForm.ad_copy}
                  onChange={(e) => setCampaignForm({ ...campaignForm, ad_copy: e.target.value })}
                  className="w-full bg-[#181820] border border-amber-500/35 rounded-xl px-3 py-2 text-zinc-100 leading-relaxed focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Visual Creative / Voiceover Script</label>
                <textarea
                  rows={3}
                  value={campaignForm.visual_or_video_script}
                  onChange={(e) => setCampaignForm({ ...campaignForm, visual_or_video_script: e.target.value })}
                  className="w-full bg-[#181820] border border-amber-500/35 rounded-xl px-3 py-2 text-zinc-100 leading-relaxed focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Audience Targeting & Keywords</label>
                <textarea
                  rows={2}
                  value={campaignForm.audience_targeting}
                  onChange={(e) => setCampaignForm({ ...campaignForm, audience_targeting: e.target.value })}
                  className="w-full bg-[#181820] border border-amber-500/35 rounded-xl px-3 py-2 text-zinc-100 leading-relaxed focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Campaign Status</label>
                <select
                  value={campaignForm.status}
                  onChange={(e) =>
                    setCampaignForm({ ...campaignForm, status: e.target.value as 'draft' | 'approved' })
                  }
                  className="w-full bg-[#181820] border border-amber-500/35 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-400"
                >
                  <option value="draft" className="bg-[#181820]">Draft</option>
                  <option value="approved" className="bg-[#181820]">Approved & Ready</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCampaign(null)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCampaign}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-zinc-950 font-bold text-xs cursor-pointer shadow-sm"
                >
                  <Send className="h-3.5 w-3.5" />
                  {savingCampaign ? 'Updating...' : 'Update Ad Campaign'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT SERVICE / CLIENT PRODUCT MODAL */}
      {!isClientMode && showOfferModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-40">
          <div className="bg-[#111116] border border-amber-400/45 rounded-2xl max-w-xl w-full p-6 max-h-[88vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-amber-500/20 pb-3">
              <div className="flex items-center gap-2.5">
                <h3 className="text-lg font-bold text-amber-50">
                  {editingProductId ? 'Edit Service / Client Product' : 'Add New Service / Client Product'}
                </h3>
                {isDemoPlaying && (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 text-[10px] font-bold uppercase">
                    Demo Preview
                  </span>
                )}
              </div>
              <button
                onClick={() => {
                  setShowOfferModal(false);
                  setEditingProductId(null);
                }}
                className="text-zinc-400 hover:text-amber-300 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveOffer} className="space-y-3.5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">Service / Product Name *</label>
                  <input
                    required
                    placeholder="e.g., Herbal Hair Oil / Custom AI Agent"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-[#181820] border border-amber-500/35 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">Category *</label>
                  <input
                    required
                    placeholder="e.g., Herbal Hair Care / AI Automation"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-[#181820] border border-amber-500/35 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#16161F] border border-amber-500/35 space-y-3">
                <span className="text-xs font-bold text-amber-300 block">
                  Client Real Product Photo & Real Product Video (Optional)
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-2.5 rounded-xl bg-[#101016] border border-zinc-800 space-y-2">
                    <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-bold cursor-pointer transition">
                      <ImageIcon className="h-3.5 w-3.5" />
                      {uploadingModalMedia === 'image'
                        ? 'Uploading Photo...'
                        : formData.product_image_url
                        ? 'Change Product Photo'
                        : 'Upload Real Product Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleModalMediaUpload('image', e.target.files?.[0])}
                      />
                    </label>
                    {formData.product_image_url && (
                      <div className="relative">
                        <img
                          src={formData.product_image_url}
                          alt="Real Product"
                          className="w-full h-24 object-cover rounded-lg border border-amber-400/40"
                        />
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, product_image_url: '' }))}
                          className="mt-1 text-[10px] text-red-400 hover:underline cursor-pointer"
                        >
                          Remove Photo
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#101016] border border-zinc-800 space-y-2">
                    <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 text-xs font-bold cursor-pointer transition">
                      <Film className="h-3.5 w-3.5" />
                      {uploadingModalMedia === 'video'
                        ? 'Uploading Video...'
                        : formData.product_video_url
                        ? 'Change Product Video'
                        : 'Upload Real Product Video'}
                      <input
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) => handleModalMediaUpload('video', e.target.files?.[0])}
                      />
                    </label>
                    {formData.product_video_url && (
                      <div>
                        <video
                          src={formData.product_video_url}
                          controls
                          className="w-full h-24 object-cover rounded-lg bg-black border border-emerald-400/40"
                        />
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, product_video_url: '' }))}
                          className="mt-1 text-[10px] text-red-400 hover:underline cursor-pointer"
                        >
                          Remove Video
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">Package Price ($) *</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    placeholder="25"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full bg-[#181820] border border-amber-500/35 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">Available Stock / Slots</label>
                  <input
                    type="number"
                    value={formData.stock_count}
                    onChange={(e) => setFormData({ ...formData, stock_count: e.target.value })}
                    className="w-full bg-[#181820] border border-amber-500/35 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">Max Discount %</label>
                  <input
                    type="number"
                    value={formData.max_discount_percent}
                    onChange={(e) => setFormData({ ...formData, max_discount_percent: e.target.value })}
                    className="w-full bg-[#181820] border border-amber-500/35 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Ideal Target Clients *</label>
                <input
                  required
                  placeholder="e.g., Men & women with hair fall, or B2B agency founders"
                  value={formData.target_audience}
                  onChange={(e) => setFormData({ ...formData, target_audience: e.target.value })}
                  className="w-full bg-[#181820] border border-amber-500/35 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Client Pain Points *</label>
                <input
                  required
                  placeholder="e.g., Hair fall, dandruff, dry scalp — or slow DM lead replies"
                  value={formData.pain_points}
                  onChange={(e) => setFormData({ ...formData, pain_points: e.target.value })}
                  className="w-full bg-[#181820] border border-amber-500/35 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Product Benefits / Service Deliverables *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Key ingredients, benefits, delivery timeline..."
                  value={formData.knowledge_base}
                  onChange={(e) => setFormData({ ...formData, knowledge_base: e.target.value })}
                  className="w-full bg-[#181820] border border-amber-500/35 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-amber-300 mb-1">AI Pricing & Scope Guardrails</label>
                <textarea
                  rows={2}
                  value={formData.guardrail_rules}
                  onChange={(e) => setFormData({ ...formData, guardrail_rules: e.target.value })}
                  className="w-full bg-amber-500/10 border border-amber-400/50 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-300"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowOfferModal(false);
                    setEditingProductId(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct || Boolean(uploadingModalMedia)}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:opacity-50 text-zinc-950 font-bold text-xs cursor-pointer shadow-sm"
                >
                  <Send className="h-3.5 w-3.5" />
                  {isDemoPlaying ? 'Next Step' : savingProduct ? 'Saving...' : editingProductId ? 'Update Offer' : 'Save Offer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
