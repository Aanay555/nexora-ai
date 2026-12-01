import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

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
// 1. Tool Definition (tools/list mein)
{
  name: "nexora_publish_social_post",
  description: "Publish a complete ad (text + image/video) to Facebook Page and Instagram. Can auto-fetch media from Supabase using offer_id.",
  inputSchema: {
    type: "object",
    properties: {
      message: { type: "string", description: "Ad caption / post text" },
      offer_id: { type: "string", description: "Optional product/offer ID to auto-fetch image or video" },
      image_url: { type: "string", description: "Optional public HTTPS image URL" },
      video_url: { type: "string", description: "Optional public HTTPS video URL" },
      platforms: {
        type: "array",
        items: { type: "string", enum: ["facebook", "instagram"] },
        description: "Target platforms (defaults to both)"
      }
    },
    required: ["message"]
  }
}
];

// GET endpoint for quick browser verification of the MCP Server
export async function GET() {
  return NextResponse.json({
    status: 'online',
    protocol: 'Model Context Protocol (MCP) — Streamable HTTP JSON-RPC 2.0',
    server: 'nexora-ai-mcp-server',
    version: '1.0.0',
    available_tools: MCP_TOOLS.map((t) => t.name),
  });
}

// POST endpoint implementing MCP JSON-RPC 2.0
export async function POST(req: NextRequest) {
  try {
    // Optional Bearer token protection if MCP_SECRET_KEY is configured in environment variables
    const requiredSecret = process.env.MCP_SECRET_KEY?.trim();
    if (requiredSecret) {
      const authHeader = req.headers.get('authorization') || '';
      const token = authHeader.replace(/^Bearer\s+/i, '').trim();
      if (token !== requiredSecret) {
        return NextResponse.json(
          {
            jsonrpc: '2.0',
            id: null,
            error: { code: -32001, message: 'Unauthorized: Invalid MCP Bearer Token' },
          },
          { status: 401 }
        );
      }
    }

    const body = await req.json();
    const { id = null, method, params } = body;

    // 1. MCP Handshake: initialize
    if (method === 'initialize') {
      return NextResponse.json({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: {
            tools: { listChanged: false },
          },
          serverInfo: {
            name: 'nexora-ai-mcp-server',
            version: '1.0.0',
          },
        },
      });
    }

    // 2. MCP Handshake notification
    if (method === 'notifications/initialized') {
      return new NextResponse(null, { status: 202 });
    }

    // 3. List available Nexora AI tools
    if (method === 'tools/list') {
      return NextResponse.json({
        jsonrpc: '2.0',
        id,
        result: {
          tools: MCP_TOOLS,
        },
      });
    }

    // 4. Execute a Nexora AI tool
    if (method === 'tools/call') {
      const toolName = params?.name;
      const args = params?.arguments || {};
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

        // Enforce Pricing Guardrail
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
        await supabase.from('products').update({ stock_count: newStock }).eq('id', product.id);

        const finalPrice = (Number(product.price) * (1 - Number(requested_discount_percent) / 100)).toFixed(2);

        await supabase.from('agent_logs').insert({
          agent_name: 'MCP_External_Agent',
          product_id: product.id,
          user_message: `[MCP] Reserve slot for ${client_name} (${client_contact})`,
          ai_reasoning: `MCP client reserved 1 slot for ${client_name} | ${client_contact} at $${finalPrice} (${requested_discount_percent}% off). Remaining slots: ${newStock}.`,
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
                text: `CONFIRMED: Reserved 1 slot of "${product.name}" for ${client_name} (${client_contact}) at $${finalPrice}. Remaining slots: ${newStock}.`,
              },
            ],
          },
        });
      }

      if (toolName === 'nexora_publish_social_post') {
        const { headline = '', post_copy = '' } = args;
        const pageId = process.env.META_PAGE_ID?.trim();
        const accessToken = process.env.META_PAGE_ACCESS_TOKEN?.trim();

        if (!pageId || !accessToken) {
          return NextResponse.json({
            jsonrpc: '2.0',
            id,
            result: {
              isError: true,
              content: [{ type: 'text', text: 'Meta Page credentials are not configured on the server.' }],
            },
          });
        }

        const message = `${headline}\n\n${post_copy}`.trim();
        const fbRes = await fetch(`https://graph.facebook.com/v21.0/${pageId}/feed`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message, access_token: accessToken }),
        });
        const fbData = await fbRes.json();

        if (!fbRes.ok || fbData.error) {
          return NextResponse.json({
            jsonrpc: '2.0',
            id,
            result: {
              isError: true,
              content: [{ type: 'text', text: `Facebook API Error: ${fbData.error?.message || 'Publish failed'}` }],
            },
          });
        }

        await supabase.from('agent_logs').insert({
          agent_name: 'MCP_External_Agent',
          user_message: `[MCP] Publish social post: ${headline}`,
          ai_reasoning: `Published post to Facebook Page via MCP tool call (Post ID: ${fbData.id}).`,
          tool_called: 'nexora_publish_social_post',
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
                text: `PUBLISHED TO FACEBOOK: Post ID ${fbData.id}`,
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
    const message = err instanceof Error ? err.message : 'Internal MCP server error';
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
