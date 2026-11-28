## Public page inventory and browser audit

The crawler utilities under `tools/` can inventory public Gemini pages to guide page-by-page implementation. They are intentionally limited to `www.gemini.com`, obey `robots.txt`, use a minimum one-second delay, avoid login/account/checkout paths, and do not bypass access controls or submit forms. The TypeScript Playwright audit consumes only URLs approved and recorded by the Python crawler. It reads rendered page text and headings through Playwright locators; **it does not inject scripts into Gemini pages**.

Python 3.10+:

```bash
python3 -m venv .venv
. .venv/bin/activate  # Windows: .venv\\Scripts\\activate
python -m pip install -r tools/requirements.txt
python tools/crawl_public_pages.py --max-pages 80 --delay 1.5 --output tools/crawl-results.json
```

Optional browser-rendered inventory (Node.js 20+):

```bash
cd tools/typescript
npm install
npx playwright install chromium
npm run audit -- ../crawl-results.json ../browser-audit.json
```

The generated JSON is research output and should not be committed unless intentionally needed. A robots policy can change; rerun the crawler before each audit. Use extracted public content only to create an independent, clearly identified educational reproduction. Product details and page availability can vary by region and change over time.
