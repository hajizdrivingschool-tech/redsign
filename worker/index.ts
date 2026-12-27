type Env = { ASSETS: Fetcher };

// Only the home page passes here. WhatsApp and Google need full addresses, and the site does not know its own
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const page = await env.ASSETS.fetch(request);
    const { origin } = new URL(request.url);
    const full = (name: string) => ({
      element: (tag: Element) => void tag.setAttribute(name, origin + tag.getAttribute(name)),
    });
    return new HTMLRewriter()
      .on('meta[property="og:url"], meta[property="og:image"]', full('content'))
      .on('link[rel="canonical"]', full('href'))
      .transform(page);
  },
};
