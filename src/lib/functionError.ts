// Utility to extract meaningful messages from Lovable Cloud function invoke errors
// (Supabase FunctionsHttpError often wraps the JSON body into `message`)

export async function getFunctionErrorMessage(
  err: any,
  fallback: string,
): Promise<string> {
  if (!err) return fallback;

  // 1) Best case: error has `context.body`
  try {
    const body = err?.context?.body;
    if (body) {
      let bodyText: string;

      if (typeof body === "string") {
        bodyText = body;
      } else {
        // `body` can be a ReadableStream or other object depending on runtime
        bodyText = await new Response(body as BodyInit).text();
      }

      try {
        const parsed = JSON.parse(bodyText);
        return parsed?.error || parsed?.message || fallback;
      } catch {
        // Not JSON
        return bodyText || fallback;
      }
    }
  } catch {
    // ignore
  }

  // 2) Fallback: parse JSON embedded in `message`
  const message = typeof err?.message === "string" ? err.message : "";
  if (message) {
    const jsonStart = message.indexOf("{");
    if (jsonStart !== -1) {
      const maybeJson = message.slice(jsonStart);
      try {
        const parsed = JSON.parse(maybeJson);
        return parsed?.error || parsed?.message || message;
      } catch {
        // ignore
      }
    }
    return message;
  }

  return fallback;
}
