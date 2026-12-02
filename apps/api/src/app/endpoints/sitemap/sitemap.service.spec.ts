import { ConfigurationService } from '@ghostfolio/api/services/configuration/configuration.service';
import { I18nService } from '@ghostfolio/api/services/i18n/i18n.service';

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { SitemapService } from './sitemap.service';

describe('SitemapService', () => {
  let sitemapService: SitemapService;

  beforeEach(() => {
    const configurationService = {
      get: jest.fn((key: string) => {
        return key === 'ROOT_URL' ? 'https://ghostfol.io' : undefined;
      })
    } as unknown as ConfigurationService;

    sitemapService = new SitemapService(
      configurationService,
      {} as I18nService
    );
  });

  it('generates sitemap URLs from the VitePress pages.json manifest', () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'ghostfolio-docs-sitemap-'));
    const manifestPath = join(tempDir, 'pages.json');

    try {
      writeFileSync(
        manifestPath,
        JSON.stringify(['', 'self-hosting/deployment'])
      );

      const xml = sitemapService.getDocsRoutes({
        manifestPath,
        currentDate: '2026-12-03'
      });

      expect(xml).toContain('<loc>https://ghostfol.io/docs</loc>');
      expect(xml).toContain(
        '<loc>https://ghostfol.io/docs/self-hosting/deployment</loc>'
      );
      expect(xml).toContain('<lastmod>2026-12-03T00:00:00+00:00</lastmod>');
    } finally {
      rmSync(tempDir, { force: true, recursive: true });
    }
  });

  it('returns an empty string when pages.json does not exist', () => {
    expect(
      sitemapService.getDocsRoutes({
        currentDate: '2026-12-03',
        manifestPath: '/non-existent-ghostfolio-docs-pages.json'
      })
    ).toBe('');
  });
});
