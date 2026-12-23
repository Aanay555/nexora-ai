import {decide,policyTool} from '../../lib/policy';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { validateMcpSocialPublishInput } from '../../lib/mcp-validation';

export const maxDuration = 60;

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '';
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    '';
  return createClient(url, key);
}

const MCP_TOOLS = [
  {
    name: 'nexora_list_offers',
    description:
      'Fetch all active products and service offers from Nexora AI database including pricing, available slots, and maximum authorized discount guardrails.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'nexora_book_client_slot',
    description:
      'Validate discount guardrails and reserve a client project slot or product unit in Nexora AI, logging the transaction to live telemetry.',
    inputSchema: {
      type: 'object',
      properties: {
        product_id: {
          type: 'string',
          description: 'UUID of the product or service offer from nexora_list_offers',
        },
        client_name: {
          type: 'string',
          description: 'Full name of the client booking the slot',
        },
        client_contact: {
          type: 'string',
          description: 'Email address or WhatsApp number of the client',
        },
        requested_discount_percent: {
          type: 'number',
          description: 'Discount percentage requested by the client (default 0)',
        },
      },
      required: ['product_id', 'client_name', 'client_contact'],
    },
  },
  {
    name: 'nexora_publish_social_post',
    description:
      'Publish a complete ad (text + image/video) to Facebook Page and Instagram. Can auto-fetch media from Supabase using offer_id.',
    inputSchema: {
      type: 'object',
      properties: {
        message: { type: 'string', description: 'Ad caption / post text' },
        offer_id: {
          type: 'string',
          description: 'Optional product/offer ID to auto-fetch image or video',
        },
        image_url: { type: 'string', description: 'Optional public HTTPS image URL' },
        video_url: { type: 'string', description: 'Optional public HTTPS video URL' },
        platforms: {
          type: 'array',
          items: { type: 'string', enum: ['facebook', 'instagram'] },
          description: 'Target platforms (defaults to both)',
        },
      },
      required: ['message'],
    },
  },
  {
    name: 'nexora_publish_blog_post',
    description:
      'Generate an SEO-optimized blog article with a featured image and publish it directly to the connected Google Blogger site (iqguidehub.blogspot.com).',
    inputSchema: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          description: 'The title or main topic of the blog post to write and publish.',
        },
        keywords: {
          type: 'string',
          description: 'Optional comma-separated SEO keywords to include in the article.',
        },
        imageUrl: {
          type: 'string',
          description: 'Optional custom featured image URL. If omitted, an AI header image is generated automatically.',
        },
        labels: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional Blogger category tags/labels (e.g., ["Tech Guide", "AI"]).',
        },
      },
      required: ['topic'],
    },
  },
];

// GET endpoint for quick browser verification of the MCP Server
export async function GET() {
  return NextResponse.json({
    status: 'online',
    protocol: 'Model Context Protocol (MCP) — Streamable HTTP JSON-RPC 2.0',
    server: 'nexora-ai-mcp-server',
    version: '1.1.0',
    available_tools: [policyTool.name], mode: 'public simulation',
  });
}

// POST endpoint implementing MCP JSON-RPC 2.0
export async function POST(req: NextRequest) {
  try {
    if (!req.headers.get('content-type')?.toLowerCase().includes('application/json')) return NextResponse.json({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Content-Type must be application/json.' } }, { status: 415 });
    const contentLength = Number(req.headers.get('content-length') || 0);
    if (contentLength > 16000) return NextResponse.json({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'MCP request is too large.' } }, { status: 413 });
    const requiredSecret = process.env.MCP_SECRET_KEY?.trim();
    const auth = req.headers.get('authorization');
    const owner = !!requiredSecret && auth === 'Bearer '+requiredSecret;
    if(auth && !owner)return NextResponse.json({error:'Unauthorized'},{status:401});
    const origin=req.headers.get('origin');
    if(origin && origin!==req.nextUrl.origin)return new NextResponse(null,{status:403});
    let body;
    try{body=await req.json()}catch{return NextResponse.json({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}})}
    if(body?.jsonrpc!=='2.0'||typeof body.method!=='string')return NextResponse.json({jsonrpc:'2.0',id:null,error:{code:-32600,message:'Invalid request'}})
    const {id=null,method,params}=body;
    if(id===null)return new NextResponse(null,{status:202})
    const tools=owner?MCP_TOOLS.filter(t=>t.name==='nexora_list_offers'||(process.env.NEXORA_MCP_WRITES==='true'&&t.name!=='nexora_publish_blog_post')):[];
    if (method === 'initialize') {
      return NextResponse.json({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: ['2025-03-26','2025-06-18','2025-11-25'].includes(params?.protocolVersion) ? params.protocolVersion : '2025-06-18',
          capabilities: {
            tools: { listChanged: false },
          },
          serverInfo: {
            name: 'nexora-ai-mcp-server',
            version: '1.1.0',
          },
        },
      });
    }

    if (method === 'notifications/initialized') {
      return new NextResponse(null, { status: 202 });
    }

    if (method === 'tools/list') {
      return NextResponse.json({
        jsonrpc: '2.0',
        id,
        result: {
          tools: [policyTool,...tools],
        },
      });
    }

    if (method === 'tools/call') {
      const toolName = params?.name;
      const args = params?.arguments || {};
      if(toolName===policyTool.name){
        try{
          const result=decide(args.topic,args.price,args.cap,args.requested)
          return NextResponse.json({jsonrpc:'2.0',id,result:{content:[{type:'text',text:JSON.stringify(result)}]}})
        }catch{return NextResponse.json({jsonrpc:'2.0',id,error:{code:-32602,message:'Invalid pricing arguments'}})}
      }
      if(!tools.some(t=>t.name===toolName))return NextResponse.json({jsonrpc:'2.0',id,error:{code:-32602,message:'Tool unavailable'}})
      const supabase = getSupabase();
      const startTime = Date.now();

      if (toolName === 'nexora_list_offers') {
        const { data: products, error } = await supabase
          .from('products')
          .select('id, name, category, price, stock_count, max_discount_percent, target_audience, guardrail_rules')
          .order('created_at', { ascending: false });

        if (error) {
          return NextResponse.json({
            jsonrpc: '2.0',
            id,
            result: {
              isError: true,
              content: [{ type: 'text', text: `Database error: ${error.message}` }],
            },
          });
        }

        return NextResponse.json({
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: JSON.stringify({ total_offers: products?.length || 0, offers: products || [] }, null, 2),
              },
            ],
          },
        });
      }

      if (toolName === 'nexora_book_client_slot') {
        const { product_id, client_name, client_contact, requested_discount_percent = 0 } = args;
        if (
          typeof product_id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(product_id) ||
          typeof client_name !== 'string' || !client_name.trim() || client_name.trim().length > 120 ||
          typeof client_contact !== 'string' || !client_contact.trim() || client_contact.trim().length > 200 ||
          typeof requested_discount_percent !== 'number' || !Number.isFinite(requested_discount_percent) ||
          requested_discount_percent < 0 || requested_discount_percent > 100
        ) {
          return NextResponse.json({
            jsonrpc: '2.0', id,
            error: { code: -32602, message: 'Invalid booking details. Provide a valid offer ID, client name/contact and a discount from 0 to 100.' },
          });
        }

        const { data: product, error: fetchErr } = await supabase
          .from('products')
          .select('*')
          .eq('id', product_id)
          .single();

        if (fetchErr || !product) {
          return NextResponse.json({
            jsonrpc: '2.0',
            id,
            result: {
              isError: true,
              content: [{ type: 'text', text: 'Offer not found. Call nexora_list_offers first to get a valid product_id.' }],
            },
          });
        }

        if (Number(requested_discount_percent) > Number(product.max_discount_percent)) {
          await supabase.from('agent_logs').insert({
            agent_name: 'MCP_External_Agent',
            product_id: product.id,
            user_message: `[MCP] Book slot for ${client_name} with ${requested_discount_percent}% discount`,
            ai_reasoning: `MCP Guardrail blocked ${requested_discount_percent}% discount (max allowed: ${product.max_discount_percent}%).`,
            tool_called: 'nexora_book_client_slot',
            guardrail_triggered: true,
            tokens_used: 0,
            latency_ms: Date.now() - startTime,
          });

          return NextResponse.json({
            jsonrpc: '2.0',
            id,
            result: {
              isError: true,
              content: [
                {
                  type: 'text',
                  text: `GUARDRAIL BLOCKED: Requested ${requested_discount_percent}% discount exceeds the maximum authorized cap of ${product.max_discount_percent}% for "${product.name}".`,
                },
              ],
            },
          });
        }

        if (Number(product.stock_count) <= 0) {
          return NextResponse.json({
            jsonrpc: '2.0',
            id,
            result: {
              isError: true,
              content: [{ type: 'text', text: `No slots/stock remaining for "${product.name}".` }],
            },
          });
        }

        const newStock = Math.max(0, Number(product.stock_count) - 1);
        const { data: stockUpdate, error: stockError } = await supabase
          .from('products')
          .update({ stock_count: newStock })
          .eq('id', product.id)
          .eq('stock_count', product.stock_count)
          .select('id')
          .maybeSingle();
        if (stockError || !stockUpdate) {
          return NextResponse.json({
            jsonrpc: '2.0', id,
            result: { isError: true, content: [{ type: 'text', text: 'Inventory changed during booking. Refresh available slots and try again; no booking was confirmed.' }] },
          });
        }

        const finalPrice = (Number(product.price) * (1 - requested_discount_percent / 100)).toFixed(2);

        await supabase.from('agent_logs').insert({
          agent_name: 'MCP_External_Agent',
          product_id: product.id,
          user_message: `[MCP] Reserve slot for ${client_name} (${client_contact})`,
          ai_reasoning: `MCP client reserved 1 slot for ${client_name} | ${client_contact} at ${finalPrice} (${requested_discount_percent}% off; offer currency not specified). Remaining slots: ${newStock}.`,
          tool_called: 'nexora_book_client_slot',
          guardrail_triggered: false,
          tokens_used: 0,
          latency_ms: Date.now() - startTime,
        });

        return NextResponse.json({
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: `CONFIRMED: Reserved 1 slot of "${product.name}" for ${client_name} (${client_contact}) at ${finalPrice} (currency not specified). Remaining slots: ${newStock}.`,
              },
            ],
          },
        });
      }

      if (toolName === 'nexora_publish_social_post') {
        const input = validateMcpSocialPublishInput(args);
        if (!input) {
          return NextResponse.json({
            jsonrpc: '2.0', id,
            error: { code: -32602, message: 'Invalid social post. Check caption length, platform selection, offer ID and public HTTPS media URL. Instagram requires an image or video.' },
          });
        }
        const { message, offer_id, platforms } = input;
        let image_url = input.image_url || '';
        let video_url = input.video_url || '';

        if (offer_id && !image_url && !video_url) {
          const { data: offer } = await supabase
            .from('products')
            .select('brand_tone')
            .eq('id', offer_id)
            .single();

          if (offer?.brand_tone) {
            const match = offer.brand_tone.match(/\|\|MEDIA:(.*?)\|\|/);
            if (match) {
              try {
                const parsed = JSON.parse(match[1]);
                image_url = parsed.imageUrl || '';
                video_url = parsed.videoUrl || '';
              } catch {
                // ignore parse error
              }
            }
          }
        }

        const fbPageId = process.env.META_PAGE_ID?.trim();
        const igUserId = (process.env.META_IG_USER_ID || process.env.META_INSTAGRAM_ACCOUNT_ID)?.trim();
        const token = (process.env.META_PAGE_ACCESS_TOKEN || process.env.META_ACCESS_TOKEN)?.trim();

        if (!fbPageId || !token) {
          return NextResponse.json({
            jsonrpc: '2.0',
            id,
            result: {
              isError: true,
              content: [{ type: 'text', text: 'Meta Page credentials are not configured on the server.' }],
            },
          });
        }

        const results: Record<string, unknown> = {};

        // A. Facebook Page Publish
        if (platforms.includes('facebook')) {
          const fbEndpoint = video_url
            ? `https://graph.facebook.com/v21.0/${fbPageId}/videos`
            : image_url
            ? `https://graph.facebook.com/v21.0/${fbPageId}/photos`
            : `https://graph.facebook.com/v21.0/${fbPageId}/feed`;

          const fbBody = video_url
            ? { file_url: video_url, description: message, access_token: token }
            : image_url
            ? { url: image_url, caption: message, access_token: token }
            : { message, access_token: token };

          const fbRes = await fetch(fbEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(fbBody),
          });
          results.facebook = await fbRes.json();
        }

        // B. Instagram Business Publish (Requires Image or Video URL)
        if (platforms.includes('instagram')) {
          if (!igUserId) {
            results.instagram = { skipped: 'META_IG_USER_ID is not configured on the server.' };
          } else if (!image_url && !video_url) {
            results.instagram = { skipped: 'Instagram requires an image_url or video_url.' };
          } else {
            const containerBody = video_url
              ? { media_type: 'REELS', video_url, caption: message, access_token: token }
              : { image_url, caption: message, access_token: token };

            const containerRes = await fetch(`https://graph.facebook.com/v21.0/${igUserId}/media`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(containerBody),
            });
            const containerData = await containerRes.json();

            if (containerData.id) {
              const pubRes = await fetch(`https://graph.facebook.com/v21.0/${igUserId}/media_publish`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ creation_id: containerData.id, access_token: token }),
              });
              results.instagram = await pubRes.json();
            } else {
              results.instagram = { error: containerData };
            }
          }
        }

        const facebookFailed = platforms.includes('facebook') && !(results.facebook as { id?: string; post_id?: string })?.id && !(results.facebook as { post_id?: string })?.post_id;
        const instagramFailed = platforms.includes('instagram') && !(results.instagram as { id?: string })?.id;
        const publishFailed = facebookFailed || instagramFailed;
        await supabase.from('agent_logs').insert({
          agent_name: 'MCP_External_Agent',
          user_message: `[MCP] Publish social post to ${platforms.join(' & ')}`,
          ai_reasoning: publishFailed ? `Social publishing was incomplete or rejected by a platform: ${JSON.stringify(results).slice(0, 1200)}` : `Social post accepted by ${platforms.join(' & ')}.`,
          tool_called: 'nexora_publish_social_post',
          guardrail_triggered: publishFailed,
          tokens_used: 0,
          latency_ms: Date.now() - startTime,
        });

        return NextResponse.json({
          jsonrpc: '2.0',
          id,
          result: {
            isError: publishFailed,
            content: [
              {
                type: 'text',
                text: JSON.stringify(results, null, 2),
              },
            ],
          },
        });
      }

      if (toolName === 'nexora_publish_blog_post') {
        const origin = new URL(req.url).origin;
        const blogRes = await fetch(`${origin}/api/blog/publish`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: args?.topic,
            keywords: args?.keywords,
            imageUrl: args?.imageUrl,
            labels: args?.labels,
          }),
        });

        const blogData = await blogRes.json();

        if (!blogRes.ok || !blogData.success) {
          return NextResponse.json({
            jsonrpc: '2.0',
            id,
            result: {
              isError: true,
              content: [
                {
                  type: 'text',
                  text: `Blog publish failed: ${blogData.error || 'Unknown error'}`,
                },
              ],
            },
          });
        }

        await supabase.from('agent_logs').insert({
          agent_name: 'MCP_External_Agent',
          user_message: `[MCP] Publish blog post: "${args?.topic}"`,
          ai_reasoning: `Published SEO blog post to Blogger: ${blogData.url}`,
          tool_called: 'nexora_publish_blog_post',
          guardrail_triggered: false,
          tokens_used: 0,
          latency_ms: Date.now() - startTime,
        });

        return NextResponse.json({
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: `Blog post published successfully!\nTitle: ${blogData.title}\nLive URL: ${blogData.url}`,
              },
            ],
          },
        });
      }

      return NextResponse.json({
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Unknown MCP tool: ${toolName}` },
      });
    }

    return NextResponse.json({
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Unsupported MCP method: ${method}` },
    });
  } catch (err: unknown) {
    const message = 'Internal MCP server error';
    return NextResponse.json(
      {
        jsonrpc: '2.0',
        id: null,
        error: { code: -32603, message },
      },
      { status: 500 }
    );
  }
}
