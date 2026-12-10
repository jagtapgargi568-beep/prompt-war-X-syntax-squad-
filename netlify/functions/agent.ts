import handler, { type ServerRes } from '../../api/agent';

/**
 * Netlify Functions adapter mirroring Vercel's `/api/agent` endpoint so Netlify deployments
 * execute the exact same Zod validation, rate limiting, and Gemini/OpenAI proxy logic.
 */
export default async function netlifyHandler(request: Request): Promise<Response> {
  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });

  let bodyText: string | undefined;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    bodyText = await request.text();
  }

  let statusCode = 200;
  const responseHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  let responseBody: unknown = null;

  const resAdapter: ServerRes = {
    status(code: number) {
      statusCode = code;
      return resAdapter;
    },
    setHeader(name: string, value: string) {
      responseHeaders[name] = value;
    },
    json(payload: unknown) {
      responseBody = payload;
    },
  };

  await handler(
    {
      method: request.method,
      headers,
      body: bodyText,
    },
    resAdapter
  );

  return new Response(JSON.stringify(responseBody), {
    status: statusCode,
    headers: responseHeaders,
  });
}
