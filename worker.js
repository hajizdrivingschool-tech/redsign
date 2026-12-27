// Only the home page passes here. WhatsApp and Google need full addresses, and the site does not know its own
export default {
  async fetch(request, env) {
    const page = await env.ASSETS.fetch(request);
    const { origin, hostname } = new URL(request.url);
    const full = (name) => ({ element: (tag) => tag.setAttribute(name, origin + tag.getAttribute(name)) });
    const answer = new HTMLRewriter()
      .on('meta[property="og:url"], meta[property="og:image"]', full('content'))
      .on('link[rel="canonical"]', full('href'))
      .transform(page);
    // The trial copy stays out of Google, so it does not compete with the real site
    if (hostname.startsWith('asilat-siyaqa-new.')) answer.headers.set('X-Robots-Tag', 'noindex');
    return answer;
  },
};
