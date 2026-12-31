export interface RateLimitRequestLike {
  ip?: string;
  socket?: {
    remoteAddress?: string;
  };
}

/**
 * Derive a rate-limiter client key using Express's trusted `req.ip`
 * (honoring `app.set('trust proxy', 1)` rather than trusting raw, spoofable
 * `x-forwarded-for` headers directly).
 */
export function resolveClientRateLimitKey(req: RateLimitRequestLike): string {
  const ip = typeof req.ip === 'string' ? req.ip.trim() : '';
  if (ip) return ip;
  const remote = typeof req.socket?.remoteAddress === 'string' ? req.socket.remoteAddress.trim() : '';
  return remote || 'unknown';
}

function stripMarkdownCodeFence(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fenced ? fenced[1].trim() : trimmed;
}

/**
 * Scan for the first balanced JSON block starting with `openChar` (`[` or `{`)
 * and ending with `closeChar` (`]` or `}`), respecting quoted strings and escapes.
 */
function findBalancedJsonBlock(text: string, openChar: '[' | '{', closeChar: ']' | '}'): string | null {
  let start = -1;
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      continue;
    }

    if (ch === openChar) {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === closeChar && depth > 0) {
      depth--;
      if (depth === 0 && start !== -1) {
        return text.slice(start, i + 1);
      }
    }
  }
  return null;
}

export function extractJsonArray(rawText: string): unknown {
  const candidate = stripMarkdownCodeFence(rawText);
  try {
    const direct = JSON.parse(candidate);
    if (Array.isArray(direct)) return direct;
  } catch {
    // Fall through to balanced block extraction
  }

  const balanced = findBalancedJsonBlock(candidate, '[', ']');
  if (balanced) {
    return JSON.parse(balanced);
  }
  throw new Error('AI response is not valid JSON.');
}

export function extractJsonObject(rawText: string): unknown {
  const candidate = stripMarkdownCodeFence(rawText);
  try {
    const direct = JSON.parse(candidate);
    if (direct && typeof direct === 'object' && !Array.isArray(direct)) return direct;
  } catch {
    // Fall through to balanced block extraction
  }

  const balanced = findBalancedJsonBlock(candidate, '{', '}');
  if (balanced) {
    return JSON.parse(balanced);
  }
  throw new Error('AI response is not valid JSON object.');
}
