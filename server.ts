import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import Parser from "rss-parser";
import axios from "axios";
import * as cheerio from "cheerio";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  const parser = new Parser();

  // Helper to extract text from HTML while preserving links for AI
  function extractText(html: string) {
    const $ = cheerio.load(html);
    // Remove scripts, styles, nav, footer to get cleaner content
    $('script, style, nav, footer, header, aside, .sidebar, .menu, .nav').remove();
    
    // Preserve links by converting them to [text](href) format
    $('a').each((i, el) => {
      const $el = $(el);
      const text = $el.text().replace(/\s+/g, ' ').trim();
      const href = $el.attr('href');
      if (text && href && href !== '#' && !href.startsWith('javascript:')) {
        $el.replaceWith(` [${text}](${href}) `);
      }
    });

    return $('body').text().replace(/\s+/g, ' ').trim();
  }

  // API: Fetch Source (RSS or Blog)
  app.post("/api/fetch-source", async (req, res) => {
    if (!req.body || Object.keys(req.body).length === 0) {
      console.error("[FetchSource] Empty request body");
      return res.status(400).json({ error: "Request body is required" });
    }
    let { url } = req.body;
    console.log(`[FetchSource] Request for URL: ${url}`);

    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: "A valid URL string is required" });
    }

    // Basic URL normalization
    url = url.trim();
    if (!url.startsWith('http')) {
      url = 'https://' + url;
    }

    let targetUrl;
    try {
      targetUrl = new URL(url); // Validate format
    } catch (e) {
      return res.status(400).json({ error: "Invalid URL format" });
    }

    try {
      let response = await axios.get(targetUrl.toString(), {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Cache-Control': 'no-cache'
        },
        timeout: 25000,
        maxRedirects: 10,
        validateStatus: (status) => status < 500
      });

      // If blocked or bad request, try one more time with a "GoogleBot" identity
      if (response.status === 400 || response.status === 403 || response.status === 401) {
        console.log(`[FetchSource] Retrying ${url} with GoogleBot identity (Status: ${response.status}) after 1s delay`);
        await new Promise(resolve => setTimeout(resolve, 1000));
        response = await axios.get(targetUrl.toString(), {
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
            'Accept': '*/*'
          },
          timeout: 20000,
          maxRedirects: 5,
          validateStatus: (status) => status < 500
        });
      }

      if (response.status >= 400) {
        const urlLower = url.toLowerCase();
        const isSocial = urlLower.includes('facebook.com') || 
                         urlLower.includes('instagram.com') || 
                         urlLower.includes('twitter.com') || 
                         urlLower.includes('x.com') ||
                         urlLower.includes('linkedin.com') ||
                         urlLower.includes('tiktok.com');

        return res.status(response.status).json({ 
          error: `The website returned an error (${response.status})`, 
          details: isSocial 
            ? `Las redes sociales (FB, IG, LinkedIn) bloquean el acceso automatizado por seguridad. RECOMENDACIÓN: Usa un servicio de "RSS Bridge" para obtener un feed público de esta cuenta.` 
            : `Status: ${response.statusText}. Es posible que este sitio esté bloqueando lectores automáticos. Intenta con la URL de su feed RSS si está disponible.` 
        });
      }

      let data = response.data;
      if (typeof data !== 'string') {
        data = JSON.stringify(data);
      }
      
      const isXml = data.trim().startsWith('<') && (data.includes('<rss') || data.includes('<feed') || data.includes('<xml'));

      if (isXml) {
        try {
          const feed = await parser.parseString(data);
          return res.json({
            type: 'rss',
            sourceTitle: feed.title || "RSS Feed",
            items: (feed.items || []).slice(0, 10).map(item => ({
              title: item.title,
              link: item.link,
              contentSnippet: item.contentSnippet || item.content,
              pubDate: item.pubDate
            }))
          });
        } catch (e) {
          console.warn("Failed to parse as RSS, falling back to HTML scraping", e);
        }
      }

      // Fallback to HTML scraping
      const cleanText = extractText(data);
      const $ = cheerio.load(data);
      const sourceTitle = $('title').text() || url;

      res.json({
        type: 'html',
        sourceTitle,
        content: cleanText.substring(0, 15000) // Send a bit more to the client for AI extraction
      });

    } catch (error: any) {
      console.error("Source Fetch Error:", error);
      let errorMessage = "Failed to reach the website";
      let statusCode = 500;
      
      if (error.code === 'ECONNABORTED') {
        errorMessage = "The request timed out (the site is taking too long to respond)";
        statusCode = 504;
      } else if (error.response) {
        statusCode = error.response.status;
        if (statusCode === 403) errorMessage = "Access denied (this site blocks automated readers)";
        else if (statusCode === 404) errorMessage = "The page was not found";
        else errorMessage = `The website returned an error (${statusCode})`;
      } else if (error.request) {
        errorMessage = "No response from the website (it might be down or blocking the connection)";
        statusCode = 502;
      }

      res.status(statusCode).json({ 
        error: errorMessage, 
        details: error.message 
      });
    }
  });

  // API: Discord Webhook
  app.post("/api/notify-discord", async (req, res) => {
    const { webhookUrl, article } = req.body;
    try {
      await axios.post(webhookUrl, {
        embeds: [{
          title: article.title,
          description: article.aiInsight,
          url: article.link,
          color: 0x4452b3,
          fields: [
            { name: "Relevance", value: `${article.relevance}%`, inline: true },
            { name: "Source", value: article.source, inline: true },
            { name: "Key Takeaway", value: article.keyTakeaway }
          ],
          footer: { text: "Curated by The Curator AI" }
        }]
      });
      res.json({ success: true });
    } catch (error) {
      console.error("Discord Notification Error:", error);
      res.status(500).json({ error: "Failed to send Discord notification" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
