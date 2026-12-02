import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vitepress';

export default defineConfig({
  base: '/docs/',
  title: 'Ghostfolio Docs',
  description:
    'Technical documentation for self-hosting, configuring, integrating, and developing Ghostfolio.',
  outDir: '../../dist/apps/docs',
  cleanUrls: true,
  lastUpdated: true,
  buildEnd(siteConfig) {
    const pages = siteConfig.pages
      .map((page) => page.replace(/\.md$/, '').replace(/(^|\/)index$/, ''))
      .sort();

    writeFileSync(join(siteConfig.outDir, 'pages.json'), JSON.stringify(pages));
  },
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/docs/favicon.svg' }]
  ],

  themeConfig: {
    logo: {
      light: '/logo-light.svg',
      dark: '/logo-dark.svg',
      alt: 'Ghostfolio'
    },
    siteTitle: 'Ghostfolio Docs',

    nav: [
      { text: 'Self-Hosting', link: '/self-hosting/deployment' },
      { text: 'Market Data', link: '/market-data/data-providers' },
      { text: 'Integrations', link: '/integrations/mcp' },
      { text: 'Development', link: '/development/architecture' },
      { text: 'Back to App', link: '/../', target: '_self' }
    ],

    sidebar: [
      {
        text: 'Self-Hosting & Operations',
        items: [
          { text: 'Deployment & Probes', link: '/self-hosting/deployment' },
          {
            text: 'Environment Variables',
            link: '/self-hosting/configuration'
          },
          {
            text: 'Admin Properties',
            link: '/self-hosting/admin-properties'
          },
          {
            text: 'Queues, Cron & Caching',
            link: '/self-hosting/queues-and-caching'
          }
        ]
      },
      {
        text: 'Authentication & Security',
        items: [
          { text: 'Auth, OIDC & Security', link: '/auth/oidc-and-security' },
          {
            text: 'Access, Sharing & View Modes',
            link: '/auth/access-and-sharing'
          }
        ]
      },
      {
        text: 'Market Data & Portfolio',
        items: [
          { text: 'Data Providers', link: '/market-data/data-providers' },
          {
            text: 'Currencies & Troubleshooting',
            link: '/market-data/currencies-and-troubleshooting'
          },
          {
            text: 'Performance & Accounting',
            link: '/market-data/performance-calculations'
          },
          {
            text: 'Benchmarks & Portfolio X-Ray',
            link: '/market-data/benchmarks-and-xray'
          }
        ]
      },
      {
        text: 'Integrations',
        items: [
          { text: 'Model Context Protocol (MCP)', link: '/integrations/mcp' },
          { text: 'Ghostfolio AI (OpenRouter)', link: '/integrations/ai' },
          { text: 'Public REST API', link: '/integrations/public-api' }
        ]
      },
      {
        text: 'Development',
        items: [
          { text: 'Architecture & Workflow', link: '/development/architecture' }
        ]
      }
    ],

    search: {
      provider: 'local'
    },

    outline: {
      level: [2, 3]
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/ghostfolio/ghostfolio' }
    ]
  }
});
